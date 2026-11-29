#!/usr/bin/env python3
"""©Han Jiao
Block4Palm: editable PALM static driver generator.
Install: python -m pip install numpy scipy
Optional: pip install netCDF4 (writes NetCDF4 instead of classic)
Run:     python create_static.py [output.nc]
All geometry is embedded below. Change SCENE fields before write_static().
A source is a ground line, with flux in ppm m s-1 for gases.
Passive scalar mode or catalogued PALM 25.04 chemistry. In chemistry mode ssws is
zero; chemistry emissions use the separate _emis_generic driver.
Volume materials cannot overlap. Emissions are boundary conditions on ground tiles.
"""
import json
import sys
from datetime import datetime, timezone
import numpy as np
try:
    from netCDF4 import Dataset
except ImportError:
    Dataset = None
    from scipy.io import netcdf_file

APP_VERSION = "__APP_VERSION__"
SCENE = json.loads(__SCENE_JSON__)
CHEMISTRY_SPEC = json.loads(__CHEMISTRY_SPEC_JSON__)


def normalize_envelope(value):
    if value is None:
        return None
    defaults = dict(window_fraction_wall=0, window_fraction_roof=0,
        window_transmissivity_wall=.6, window_transmissivity_roof=.6, window_emissivity=.9,
        wall_thickness=[.05,.1,.1,.05], roof_thickness=[.05,.1,.1,.05],
        wall_conductivity=[1.4]*4, roof_conductivity=[1.4]*4,
        wall_heat_capacity=[2000000]*4, roof_heat_capacity=[2000000]*4)
    if not isinstance(value,dict):
        raise ValueError('Invalid building envelope')
    result = {}
    for key,default in defaults.items():
        v=value.get(key,default)
        if v is None: v=default
        values=v if isinstance(default,list) else [v]
        if isinstance(default,list) and (not isinstance(v,list) or len(v)!=4):
            raise ValueError('Envelope requires four layers: '+key)
        if any(type(x) not in (int,float) or not np.isfinite(x) or (x<=0 if isinstance(default,list) else x<0 or x>1) for x in values):
            raise ValueError('Invalid envelope value: '+key)
        result[key]=list(v) if isinstance(default,list) else v
    return result


def write_static(scene, filename):
    d = scene['domain']
    chemistry = scene.get('chemistry', {})
    if not isinstance(chemistry, dict):
        raise ValueError('Invalid chemistry setup')
    chemistry_enabled = chemistry.get('enabled', False)
    if type(chemistry_enabled) is not bool:
        raise ValueError('Invalid chemistry switch')
    if chemistry_enabled:
        if chemistry.get('mechanism') != CHEMISTRY_SPEC['id']:
            raise ValueError('Regenerate this program in Block4Palm after changing the chemistry mechanism')
        if chemistry.get('photolysisScheme') not in ('constant','custom_constant'):
            raise ValueError('Unsupported photolysis configuration')
        initial = chemistry.get('initialPpb', {})
        if set(initial) != set(CHEMISTRY_SPEC['gasSpecies']) or any(type(v) not in (int,float) or not np.isfinite(v) or v<0 for v in initial.values()):
            raise ValueError('Invalid chemistry initial concentrations')
        mass_initial = chemistry.get('initialMassUgM3', {})
        if set(mass_initial) != set(CHEMISTRY_SPEC['massSpecies']) or any(type(v) not in (int,float) or not np.isfinite(v) or v<0 for v in mass_initial.values()):
            raise ValueError('Invalid particle initial concentrations')
        if scene['run']['neutral']:
            raise ValueError('The chemistry preset requires non-neutral thermal settings')
    nx, ny, nz = round(d['lx']/d['dx']), round(d['ly']/d['dy']), d['nz']+1
    x = ((np.arange(nx)+.5)*d['dx']).astype('f4')
    y = ((np.arange(ny)+.5)*d['dy']).astype('f4')
    z_exact = np.r_[0., (np.arange(1, nz)-.5)*d['dz']]
    z = z_exact.astype('f4')
    # Use double cell centers for the same boundary decisions as the editor.
    xx, yy = np.meshgrid((np.arange(nx)+.5)*d['dx'], (np.arange(ny)+.5)*d['dy'])
    buildings = np.full((ny,nx), -9999, dtype='f4')
    ids = np.full((ny,nx), -9999, dtype='i4')
    solid = np.zeros((nz,ny,nx), dtype='i1')
    flux = np.zeros((ny,nx), dtype='f4')
    emission_owned = np.zeros((ny,nx),dtype=bool)
    counts = {o['id']:0 for o in scene['objects']}
    warnings = []
    def vertical_layers(o):
        # Match editor grid-index bounds, before rounding coordinates to float32.
        first = 0 if o['base'] == 0 else int(np.ceil(o['base']/d['dz']+.5-1e-9))
        stop = int(np.ceil(o['h']/d['dz']+.5-1e-9))
        return (np.arange(nz) >= first) & (np.arange(nz) < stop)
    def footprint(o):
        if o['type'] in ('tree','cylinder'):
            return ((xx-o['x']-o['w']/2)/(o['w']/2))**2 + ((yy-o['y']-o['d']/2)/(o['d']/2))**2 <= 1
        return (xx>=o['x']) & (xx<o['x']+o['w']) & (yy>=o['y']) & (yy<o['y']+o['d'])
    surface_types = ('pavement','vegetation','soil','water')
    energy = scene['run'].get('surface_mode','default') == 'energy'
    heated = any(scene['run'].get(k,0) != 0 for k in ['surface_heatflux']+[f'wall_heatflux_{i}' for i in range(6)])
    if heated and (energy or scene['run']['neutral']):
        raise ValueError('Prescribed heating requires non-neutral default surfaces')
    if energy and scene['run']['neutral']:
        raise ValueError('Energy balance requires neutral=False')
    occupied = np.zeros((nz,ny,nx),dtype=bool)
    ground_owned = np.zeros((ny,nx),dtype=bool)
    columns = np.zeros((ny,nx),dtype=bool)
    material_columns = {}
    material_defaults = dict(building_type=1,z0_wall=.01,z0_roof=.01,z0h_wall=.001,z0h_roof=.001,emissivity_wall=.9,emissivity_roof=.9)
    custom = any(o.get('envelope') is not None and o['type'] in ('building','cylinder') for o in scene['objects'])
    for o in scene['objects']:
        if not energy and o['type'] in ('building','cylinder') and (o.get('envelope') is not None or any(o.get(k,v)!=v for k,v in material_defaults.items())):
            raise ValueError('Custom building material requires energy surface mode')
        if o['type']=='source':
            continue
        if not (o['w']>0 and o['d']>0 and o['x']>=0 and o['y']>=0 and o['x']+o['w']<=d['lx']+1e-8 and o['y']+o['d']<=d['ly']+1e-8):
            raise ValueError('Geometry outside domain: '+o['name'])
        mask=footprint(o)
        if o['type'] in surface_types:
            if not energy:
                raise ValueError('Ground tiles require energy surface mode')
            if (ground_owned & mask).any():
                raise ValueError('Overlapping ground materials: '+o['name'])
            ground_owned |= mask
        else:
            if o['base']<0 or o['h']<=o['base'] or o['h']>(d['nz']-.5)*d['dz']:
                raise ValueError('Invalid height: '+o['name'])
            layers=vertical_layers(o)
            volume=layers[:,None,None]&mask[None,:,:]
            if (occupied & volume).any():
                raise ValueError('Overlapping volume materials: '+o['name'])
            occupied |= volume
            if o['type'] in ('building','cylinder'):
                columns |= mask
                if energy:
                    values={k:o.get(k,v) for k,v in material_defaults.items()}
                    if max(values['z0_wall'],values['z0h_wall'])>min(d['dx'],d['dy'])/4 or max(values['z0_roof'],values['z0h_roof'])>d['dz']/4:
                        raise ValueError('Building roughness exceeds normal grid spacing / 4')
                    key=tuple(values.values())+(o['group'],json.dumps(normalize_envelope(o.get('envelope')),sort_keys=True))
                    for j,i in zip(*np.where(mask)):
                        if (j,i) in material_columns and material_columns[j,i]!=key:
                            raise ValueError('Conflicting building materials in one XY column')
                        material_columns[j,i]=key
    if (ground_owned & columns).any():
        raise ValueError('Ground tile overlaps a building column')
    for o in scene['objects']:
        if o['type'] not in ('building','cylinder'):
            continue
        mask = footprint(o)
        layers = vertical_layers(o)
        if not layers.any():
            continue
        solid[layers] |= mask.astype('i1')[None,:,:]
        top = mask & (o['h'] > buildings.astype('f8'))
        buildings[top] = o['h']
        ids[top] = o['group']
        counts[o['id']] = int(mask.sum())
    plants = [o for o in scene['objects'] if o['type'] in ('tree','hedge')]
    height = max([o['h'] for o in plants], default=0)
    nlad = min(nz, int(np.ceil(height/d['dz']+.5-1e-9))) if height else 0
    lad = np.full((nlad,ny,nx), -9999, dtype='f4')
    for o in plants:
        mask = footprint(o)
        layers = vertical_layers(o)
        for k, zz in enumerate(z_exact[:nlad]):
            if not layers[k] or (k == 0 and 'profile' not in o):
                continue
            value = o['lad']
            if 'profile' in o:
                profile = np.asarray(o['profile'])
                value = np.interp(float(zz), profile[:,0], profile[:,1], left=0, right=0)
            if value <= 0 and 'profile' not in o:
                continue
            active = mask.copy()
            if o['type'] in ('tree','cylinder'):
                active &= ((xx-o['x']-o['w']/2)/(o['w']/2))**2 + ((yy-o['y']-o['d']/2)/(o['d']/2))**2 + ((float(zz)-(o['h']+o['base'])/2)/((o['h']-o['base'])/2))**2 <= 1
            active &= solid[k] == 0
            lad[k,active] = np.maximum(lad[k,active], value)
            counts[o['id']] += int(active.sum())
    for o in scene['objects']:
        if o['type'] != 'source':
            continue
        chemical_flux = o.get('chemistryFlux', {})
        if not isinstance(chemical_flux,dict) or not set(chemical_flux).issubset(CHEMISTRY_SPEC['gasSpecies']) or any(type(v) not in (int,float) or not np.isfinite(v) or v<0 for v in chemical_flux.values()):
            raise ValueError('Invalid per-species chemistry flux')
        mass_flux = o.get('chemistryMassFlux', {})
        if not isinstance(mass_flux,dict) or not set(mass_flux).issubset(CHEMISTRY_SPEC['massSpecies']) or any(type(v) not in (int,float) or not np.isfinite(v) or v<0 for v in mass_flux.values()):
            raise ValueError('Invalid per-species particle mass flux')
        vx, vy = o['x2']-o['x'], o['y2']-o['y']
        if abs(vy)<1e-8 or abs(vx)<1e-8:
            axis = 'y' if abs(vx)<1e-8 and (abs(vy)>=1e-8 or o.get('axis')=='y') else 'x'
            i0 = max(0,min(nx-1,int(np.floor(o['x']/d['dx']+1e-9))))
            i1 = max(0,min(nx-1,int(np.floor(o['x2']/d['dx']+1e-9))))
            j0 = max(0,min(ny-1,int(np.floor(o['y']/d['dy']+1e-9))))
            j1 = max(0,min(ny-1,int(np.floor(o['y2']/d['dy']+1e-9))))
            width = max(1,int(np.floor(o['width']/(d['dy'] if axis=='x' else d['dx'])+.5)))
            half = (width-1)//2
            if axis=='x':
                lo_i, hi_i = min(i0,i1), max(i0,i1)+1
                lo_j, hi_j = j0-half, j0-half+width
            else:
                lo_i, hi_i = i0-half, i0-half+width
                lo_j, hi_j = min(j0,j1), max(j0,j1)+1
            ii, jj = np.meshgrid(np.arange(nx),np.arange(ny))
            mask = (ii>=lo_i)&(ii<hi_i)&(jj>=lo_j)&(jj<hi_j)
        else:
            # Legacy diagonal input: preserve its cells, never partial cells.
            den = vx*vx+vy*vy
            t = np.clip(((xx-o['x'])*vx+(yy-o['y'])*vy)/den,0,1)
            mask = np.hypot(xx-o['x']-t*vx, yy-o['y']-t*vy) <= o['width']/2+1e-9
        blocked = int((mask & (ids > 0)).sum())
        if blocked:
            raise ValueError('Source overlaps building columns: '+o['name'])
        if (emission_owned & mask).any():
            raise ValueError('Overlapping sources: '+o['name'])
        emission_owned |= mask
        mask &= ids < 0
        if not chemistry_enabled:
            flux[mask] = flux[mask].astype('f8') + o['flux']
        counts[o['id']] = int(mask.sum())
    with (Dataset(filename, 'w', format='NETCDF4') if Dataset else netcdf_file(filename, 'w', version=1)) as ds:
        for name, size in [('x',nx),('y',ny),('z',nz)]:
            ds.createDimension(name,size)
        attributes = {'title':scene['name'], 'Conventions':'CF-1.7', 'version':np.int32(1),
                     'source':f'Block4Palm {APP_VERSION}', 'author':'Han Jiao', 'copyright':'©Han Jiao', 'origin_time':d['origin_time'],
                     'scalar_species':'none' if chemistry_enabled else scene['species'],
                     'scalar_mode':f"PALM chemistry {chemistry['mechanism']}; passive scalar disabled" if chemistry_enabled else 'single passive scalar; no chemical reactions',
                     'history':datetime.now(timezone.utc).isoformat()}
        for key, value in attributes.items():
            setattr(ds, key, value.encode('utf-8') if not Dataset and isinstance(value,str) else value)
        for key in ['origin_lat','origin_lon','origin_x','origin_y','origin_z','rotation_angle']:
            setattr(ds, key, np.float64(d[key]))
        def var(name,dtype,dimensions,data,units,fill=None,lod=None):
            opts = {} if fill is None else {'fill_value':fill}
            v = ds.createVariable(name,dtype,dimensions,**opts) if Dataset else ds.createVariable(name,dtype,dimensions)
            if not Dataset and fill is not None:
                v._FillValue = np.asarray(fill, dtype=dtype)[()]
            v.units = units
            if lod is not None:
                v.lod = np.int32(lod)
            v[:] = data
        var('x','f4',('x',),x,'m')
        var('y','f4',('y',),y,'m')
        var('z','f4',('z',),z,'m')
        var('zt','f4',('y','x'),np.zeros((ny,nx)),'m',-9999)
        var('buildings_2d','f4',('y','x'),buildings,'m',-9999,1)
        var('building_id','i4',('y','x'),ids,'1',-9999)
        var('buildings_3d','i1',('z','y','x'),solid,'1',-127,2)
        var('ssws','f4',('y','x'),flux,'kg m-2 s-1' if scene['species']=='PM2.5' else 'ppm m s-1',-9999,1)
        if energy:
            for name,size in [('nbuilding_surface_level',3),('nbuilding_surface_type',9),('nwater_pars',7)]:
                ds.createDimension(name,size)
            bt=np.full((ny,nx),-127,dtype='i1')
            vt=bt.copy();pt=bt.copy();wt=bt.copy();st=bt.copy()
            vt[ids<0]=1;st[ids<0]=3
            br=np.full((3,ny,nx),-9999,dtype='f4');bh=br.copy()
            be=np.full((9,ny,nx),-9999,dtype='f4');wp=np.full((7,ny,nx),-9999,dtype='f4')
            if custom:
                ds.createDimension('nbuilding_surface_layer',4)
                bf=np.full((9,ny,nx),-9999,dtype='f4');tr=np.full((3,ny,nx),-9999,dtype='f4')
                thick=np.full((9,4,ny,nx),-9999,dtype='f4');cond=thick.copy();cap=thick.copy()
            for o in scene['objects']:
                mask=footprint(o) if o['type']!='source' else None
                if o['type'] in ('building','cylinder'):
                    mask &= ids>0
                    v={k:o.get(k,default) for k,default in material_defaults.items()}
                    bt[mask]=v['building_type']
                    for level in range(3):
                        roof=level==2
                        br[level,mask]=v['z0_roof' if roof else 'z0_wall']
                        bh[level,mask]=v['z0h_roof' if roof else 'z0h_wall']
                        be[level,mask]=v['emissivity_roof' if roof else 'emissivity_wall']
                        envelope=normalize_envelope(o.get('envelope'))
                        if envelope is not None:
                            side='roof' if roof else 'wall';win=envelope['window_fraction_'+side]
                            bf[level,mask]=1-win;bf[level+3,mask]=win;bf[level+6,mask]=0
                            tr[level,mask]=envelope['window_transmissivity_'+side]
                            be[level+3,mask]=envelope['window_emissivity']
                            for layer in range(4):
                                thick[level,layer,mask]=envelope[side+'_thickness'][layer]
                                cond[level,layer,mask]=envelope[side+'_conductivity'][layer]
                                cap[level,layer,mask]=envelope[side+'_heat_capacity'][layer]
                elif o['type'] in surface_types:
                    vt[mask]=pt[mask]=wt[mask]=st[mask]=-127
                    if o['type']=='water':
                        wt[mask]=o['surface_type'];wp[0,mask]=o['water_temperature']
                    else:
                        st[mask]=o['soil_type']
                        if o['type']=='pavement': pt[mask]=o['surface_type']
                        else: vt[mask]=1 if o['type']=='soil' else o['surface_type']
                    counts[o['id']]=int(mask.sum())
            for name,data in [('building_type',bt),('vegetation_type',vt),('pavement_type',pt),('water_type',wt),('soil_type',st)]:
                var(name,'i1',('y','x'),data,'1',-127,1 if name=='soil_type' else None)
            var('building_roughness_length','f4',('nbuilding_surface_level','y','x'),br,'m',-9999)
            var('building_roughness_length_qh','f4',('nbuilding_surface_level','y','x'),bh,'m',-9999)
            var('building_emissivity','f4',('nbuilding_surface_type','y','x'),be,'1',-9999)
            var('water_pars','f4',('nwater_pars','y','x'),wp,'mixed',-9999)
            if custom:
                var('building_fraction','f4',('nbuilding_surface_type','y','x'),bf,'1',-9999)
                var('building_transmissivity','f4',('nbuilding_surface_level','y','x'),tr,'1',-9999)
                for name,data,units in [('building_thickness',thick,'m'),('building_heat_conductivity',cond,'W m-1 K-1'),('building_heat_capacity',cap,'J m-3 K-1')]:
                    var(name,'f4',('nbuilding_surface_type','nbuilding_surface_layer','y','x'),data,units,-9999)
        if nlad:
            ds.createDimension('zlad',nlad)
            var('zlad','f4',('zlad',),z[:nlad],'m')
            var('lad','f4',('zlad','y','x'),lad,'m2 m-3',-9999)
    for o in scene['objects']:
        if not counts[o['id']]:
            warnings.append(f"{o['name']}: no occupied grid cells")
    print(f"Saved {filename}: x={nx}, y={ny}, z={nz}, zlad={nlad}")
    for warning in warnings:
        print('Warning:', warning)


if __name__ == '__main__':
    write_static(SCENE, sys.argv[1] if len(sys.argv)>1 else SCENE['caseName']+'_static')
