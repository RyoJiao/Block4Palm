// Input-handler unit tests use a minimal DOM/canvas double, not a browser or Windows UI.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
function harness(options = {}) {
  const raf = new Map(),
    timers = new Map(),
    storage = new Map();
  let timerId = 0;
  let frameId = 0;
  const motion = {
    matches: false,
    addEventListener(k, fn) {
      this.changed = fn;
    },
  };
  const elements = new Map(),
    docEvents = new Map();
  const paint = new Proxy(
    {},
    { get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => ((o[k] = v), true) },
  );
  class Element {
    constructor() {
      this.innerHTML = "";
      this.value = "";
      this.dataset = {};
      this.open = false;
      this.events = new Map();
      this.classList = { toggle() {}, add() {}, remove() {} };
      this.style = {};
      this.attributes = {};
      this.raster = null;
    }
    setAttribute(k, v) {
      this.attributes[k] = v;
    }
    get width() {
      return this.raster?.width ?? this._width ?? 0;
    }
    set width(v) {
      if (this.raster) this.raster.width = v;
      else this._width = v;
    }
    get height() {
      return this.raster?.height ?? this._height ?? 0;
    }
    set height(v) {
      if (this.raster) this.raster.height = v;
      else this._height = v;
    }
    addEventListener(k, fn) {
      this.events.set(k, fn);
    }
    removeEventListener(k) {
      this.events.delete(k);
    }
    getBoundingClientRect() {
      return {
        left: 0,
        top: 0,
        width: options.width || 900,
        height: options.height || 650,
      };
    }
    getContext() {
      if (!this.raster && options.createCanvas)
        this.raster = options.createCanvas(
          this._width || options.width || 900,
          this._height || options.height || 650,
        );
      if (!this.raster) return paint;
      const native = this.raster.getContext("2d");
      return new Proxy(native, {
        get(o, k) {
          if (k === "drawImage")
            return (c, ...args) => o.drawImage(c.raster || c, ...args);
          const v = o[k];
          return typeof v === "function" ? v.bind(o) : v;
        },
        set(o, k, v) {
          o[k] = v;
          return true;
        },
      });
    }
    toBlob(callback) {
      const bytes = this.raster.toBuffer("image/png");
      callback({
        arrayBuffer: async () =>
          bytes.buffer.slice(
            bytes.byteOffset,
            bytes.byteOffset + bytes.byteLength,
          ),
      });
    }
    setPointerCapture() {}
    hasPointerCapture() {
      return false;
    }
    releasePointerCapture() {}
    showModal() {
      this.open = true;
    }
    close() {
      this.open = false;
    }
    querySelector() {
      return new Element();
    }
  }
  const doc = {
    documentElement: {},
    createElement: () => new Element(),
    querySelector: (k) => {
      if (!elements.has(k)) elements.set(k, new Element());
      return elements.get(k);
    },
    querySelectorAll: () => [],
    addEventListener: (k, fn) => docEvents.set(k, fn),
  };
  const context = {
    console,
    savedFiles: [],
    TextEncoder,
    Uint8Array,
    Int8Array,
    Int32Array,
    Float32Array,
    Float64Array,
    DataView,
    ArrayBuffer,
    Map,
    Set,
    Math,
    JSON,
    Number,
    Date,
    Error,
    document: doc,
    localStorage: {
      getItem: (k) =>
        storage.get(k) ?? (k === "aeroblock-language" ? "en" : null),
      setItem(k, v) {
        storage.set(k, v);
      },
    },
    ResizeObserver: class {
      observe() {}
      disconnect() {}
    },
    setTimeout: (fn, delay) => {
      fn.delay = delay;
      const id = ++timerId;
      timers.set(id, fn);
      return id;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
    window: {
      devicePixelRatio: 1,
      matchMedia: () => motion,
      requestAnimationFrame(fn) {
        const id = ++frameId;
        raf.set(id, fn);
        return id;
      },
      cancelAnimationFrame(id) {
        raf.delete(id);
      },
      addEventListener() {},
      aeroblockDesktop: {
        setLanguage: async () => true,
        logout: async () => true,
        saveFile: async (payload) => {
          context.savedFiles.push(payload);
          return { saved: true };
        },
        ...options.desktop,
      },
    },
  };
  const code = fs.readFileSync(
    path.resolve(__dirname, "../ui/bundle.js"),
    "utf8",
  );
  const pos = code.lastIndexOf("})();");
  const expose = `
 globalThis.__test = {
  start(raw){hideIntro();probe=null;presentation=false;selected=null;scene=validateScene(raw);user={username:'test'};mode='building';brush={w:1,d:1,height:1,plane:0,lad:.8};history=[];future=[];dirty=false;pointer=null;ghost=null;resetCamera();mountEditor();},
  getScene:()=>JSON.parse(JSON.stringify(scene)), getCamera:()=>({...camera}),
  getPointer:()=>pointer?.kind, world:(x,y,z=0)=>projection.project(x,y,z),
  setMode(value){mode=value;refresh();}, setPlane(value){setWorkPlane(value);refresh();},
  select(id){selected=id;mode='select';refresh();}, undo, action, openProfile,
  profile:()=>profileDraft, setProfile(points){profileDraft.points=points;},
  bridgeExample, handle:()=>heightHandle, getMode:()=>mode,
  setCamera(pitch,yaw=angle){camera.pitch=pitch;angle=yaw;render();},
  setView(v){view=v;refresh();},
  getGhost:()=>ghost,
  setTab(v){tab=v;refresh();}, setLanguage,
  paintEmissions, emissionActive, refresh,
  renderOptions:()=>({showMaterials,showEmissions,dirty,revision}),
  getFaces:()=>faces, projection:()=>projection,
  staticResult:()=>exportStatic(scene),

  handles:()=>resizeHandles, beginResize, choosePalette, changeEnvelope,
  intro:()=>introActive, showIntro,hideIntro,openPreferences,focusSelection,
  setResizeAxis(a){resizeAxis=a;mode='heightEdit';refresh();},
  commit, getHistory:()=>history.length,
  selectProbe,probe:()=>probe, loadShowcase,openGallery,openSceneCheck,captureScene,
  togglePresentation, presentation:()=>presentation, markClean(){dirty=false;},
  setInspectorPage(value){inspectorPage=value;updateDetails();}
  ,setSection(axis,index){sectionState={axis,index};paintSection();},
  getSection:()=>currentSection,sectionPlot:()=>sectionPlot,pickSectionCell,
  updateArrayPreview,flushDraft
 };
 `;
  vm.runInNewContext(code.slice(0, pos) + expose + code.slice(pos), context, {
    timeout: 10000,
  });
  const api = context.__test,
    canvas = doc.querySelector("#canvas");
  const pointer = (kind, point, extras = {}) =>
    canvas.events.get(kind)({
      clientX: point[0],
      clientY: point[1],
      pointerId: 1,
      button: 0,
      altKey: false,
      shiftKey: false,
      ...extras,
    });
  return {
    api,
    pointer,
    doc,
    elements,
    docEvents,
    raf,
    storage,
    savedFiles: context.savedFiles,
    timers,
    finishTimers() {
      const q = [...timers.values()];
      timers.clear();
      q.forEach((fn) => fn());
    },
    tick(ms) {
      const queued = [...raf.values()];
      raf.clear();
      queued.forEach((fn) => fn(ms));
    },
    reduceMotion(value) {
      motion.matches = value;
      motion.changed?.();
    },
  };
}
module.exports = { harness };
