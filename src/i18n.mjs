export const LANGUAGES = {
  zh: "中文",
  en: "English",
  ja: "日本語",
  de: "Deutsch",
  es: "Español",
  fr: "Français",
};
// Every row is Chinese | English | Japanese | German | Spanish | French.
const rows = {
  studio:
    "PALM 场景与算例编辑器|PALM scene & case editor|PALM シーン・ケースエディター|PALM Szenen- und Falleditor|Editor de escenas y casos PALM|Éditeur de scènes et de cas PALM",
  open: "打开场景|Open scene|シーンを開く|Szene öffnen|Abrir escena|Ouvrir une scène",
  save: "保存场景|Save scene|シーンを保存|Szene speichern|Guardar escena|Enregistrer la scène",
  export:
    "导出 static|Export static|static を出力|Static exportieren|Exportar static|Exporter static",
  scene: "场景|Scene|シーン|Szene|Escena|Scène",
  p3d: "P3D 参数|P3D parameters|P3D パラメーター|P3D-Parameter|Parámetros P3D|Paramètres P3D",
  objects:
    "场景对象|Scene objects|シーン内のオブジェクト|Szenenobjekte|Objetos de escena|Objets de la scène",
  building:
    "建筑积木|Building block|建物ブロック|Baublock|Bloque de edificio|Bloc de bâtiment",
  tree: "乔木|Tree|樹木|Baum|Árbol|Arbre",
  hedge:
    "冠层方块|Canopy block|樹冠ブロック|Kronenblock|Bloque de vegetación|Bloc de végétation",
  source:
    "污染源线|Source line|排出源ライン|Emissionslinie|Línea de emisión|Ligne d’émission",
  select:
    "选择 / 移动|Select / move|選択 / 移動|Auswählen / bewegen|Seleccionar / mover|Sélectionner / déplacer",
  orbit: "旋转视角|Orbit|視点を回転|Ansicht drehen|Girar vista|Faire pivoter",
  erase:
    "删除积木|Erase block|ブロックを削除|Block löschen|Borrar bloque|Effacer un bloc",
  brush:
    "积木工具|Block brush|ブロックツール|Blockwerkzeug|Herramienta de bloques|Outil de blocs",
  width:
    "宽度 X / m|Width X / m|幅 X / m|Breite X / m|Ancho X / m|Largeur X / m",
  depth:
    "深度 Y / m|Depth Y / m|奥行き Y / m|Tiefe Y / m|Fondo Y / m|Profondeur Y / m",
  height:
    "积木厚度 / m|Block height / m|ブロックの高さ / m|Blockhöhe / m|Altura del bloque / m|Hauteur du bloc / m",
  plane:
    "放置平面 Z / m|Placement plane Z / m|配置面 Z / m|Platzierungsebene Z / m|Plano de colocación Z / m|Plan de pose Z / m",
  top: "顶部高度 / m|Top elevation / m|上端の高さ / m|Oberkante / m|Cota superior / m|Altitude du sommet / m",
  base: "底部高度 / m|Base elevation / m|下端の高さ / m|Unterkante / m|Cota inferior / m|Altitude de la base / m",
  name: "名称|Name|名前|Name|Nombre|Nom",
  group:
    "建筑 ID（同栋共享）|Building ID (shared)|建物 ID（同じ建物で共有）|Gebäude-ID (gemeinsam)|ID de edificio (compartido)|ID de bâtiment (commun)",
  properties:
    "对象属性|Object properties|オブジェクトの属性|Objekteigenschaften|Propiedades del objeto|Propriétés de l’objet",
  duplicate: "复制对象|Duplicate|複製|Duplizieren|Duplicar|Dupliquer",
  delete: "删除|Delete|削除|Löschen|Eliminar|Supprimer",
  domain:
    "计算域与网格|Domain & grid|計算領域と格子|Gebiet und Gitter|Dominio y malla|Domaine et maillage",
  length:
    "域长 X / m|Domain X / m|領域 X / m|Gebiet X / m|Dominio X / m|Domaine X / m",
  domainWidth:
    "域宽 Y / m|Domain Y / m|領域 Y / m|Gebiet Y / m|Dominio Y / m|Domaine Y / m",
  grid: "网格|Grid|格子|Gitter|Malla|Maillage",
  reset:
    "重置视角|Reset view|視点をリセット|Ansicht zurücksetzen|Restablecer vista|Réinitialiser la vue",
  undo: "撤销|Undo|元に戻す|Rückgängig|Deshacer|Annuler",
  redo: "重做|Redo|やり直す|Wiederholen|Rehacer|Rétablir",
  topView: "俯视|Top view|上面|Draufsicht|Vista superior|Vue de dessus",
  threeD: "三维|3D|3D|3D|3D|3D",
  hintSelect:
    "拖动对象移动 · 右键拖动旋转 · 滚轮缩放|Drag objects to move · Right-drag to orbit · Scroll to zoom|ドラッグで移動 · 右ドラッグで回転 · ホイールで拡大縮小|Objekte ziehen · Rechts ziehen: drehen · Mausrad: Zoom|Arrastrar: mover · Botón derecho: girar · Rueda: zoom|Glisser : déplacer · Glisser à droite : pivoter · Molette : zoom",
  hintBuilding:
    "点击地面、屋顶或侧面补一块 · 橙色预览为待放置积木|Click ground, roof or wall to add a block · Orange shows placement|地面・屋根・壁をクリックして追加 · オレンジ色は配置プレビュー|Boden, Dach oder Wand anklicken · Orange zeigt die Platzierung|Haz clic en suelo, techo o pared · Naranja: vista previa|Cliquer sur sol, toit ou mur · Orange : aperçu de pose",
  hintSource:
    "在地面按住并拖动，绘制污染源线 · 端点对齐格心|Drag on the ground to draw a source line · Ends snap to cell centers|地面上をドラッグして排出源を描画 · 端点は格子中心に整列|Am Boden ziehen: Emissionslinie · Enden rasten an Zellmitten ein|Arrastra en el suelo para dibujar una fuente · Extremos en centros de celda|Glisser au sol pour tracer une source · Extrémités au centre des cellules",
  hintErase:
    "点击删除整个对象 / 积木 · 可撤销|Click to remove a whole object / block · Undo available|クリックでオブジェクト全体を削除 · 元に戻せます|Klicken löscht das ganze Objekt / den Block · Rückgängig möglich|Clic para borrar un objeto o bloque completo · Se puede deshacer|Cliquer pour supprimer un objet ou bloc entier · Annulation possible",
  hintOrbit:
    "拖动旋转 · 滚轮缩放|Drag to orbit · Scroll to zoom|ドラッグで回転 · ホイールで拡大縮小|Ziehen: drehen · Mausrad: Zoom|Arrastra para girar · Rueda para ampliar|Glisser pour pivoter · Molette pour zoomer",
  pollutant:
    "污染物标签|Pollutant label|汚染物質ラベル|Schadstoffbezeichnung|Etiqueta de contaminante|Libellé du polluant",
  flux: "源通量|Source flux|排出フラックス|Quellfluss|Flujo de emisión|Flux d’émission",
  lineWidth:
    "线宽 / m|Line width / m|線幅 / m|Linienbreite / m|Ancho de línea / m|Largeur de ligne / m",
  passiveNote:
    "每个算例只有一个被动标量 s。污染物标签不启用化学反应；当前源位于地面。CO 通量单位为 ppm·m/s，数值请按你的算例核实。|Each case has one passive scalar s. Labels do not enable chemistry; sources are at ground level. CO flux is in ppm·m/s; verify values for your case.|各ケースは受動スカラー s を1種類使用します。ラベルは化学反応を有効にしません。排出源は地表です。CO の単位は ppm·m/s です。|Ein passiver Skalar s pro Fall. Bezeichnungen aktivieren keine Chemie; Quellen liegen am Boden. CO-Fluss in ppm·m/s; Werte prüfen.|Cada caso usa un escalar pasivo s. Las etiquetas no activan química; las fuentes están en el suelo. Flujo de CO en ppm·m/s; verifica los valores.|Un seul scalaire passif s par cas. Les libellés n’activent aucune chimie ; les sources sont au sol. Flux de CO en ppm·m/s ; vérifier les valeurs.",
  sourceSettings:
    "污染源设置|Source settings|排出源の設定|Quelleneinstellungen|Ajustes de emisión|Réglages des sources",
  empty:
    "选择一个对象来修改属性。|Select an object to edit its properties.|属性を編集するオブジェクトを選択してください。|Objekt zum Bearbeiten auswählen.|Selecciona un objeto para editarlo.|Sélectionnez un objet à modifier.",
  preset:
    "载入你的街谷示例|Load your canyon example|街路峡谷のサンプルを読み込む|Straßenschlucht-Beispiel laden|Cargar tu ejemplo de cañón urbano|Charger votre exemple de canyon urbain",
  clear:
    "新建空场景|New empty scene|空のシーンを作成|Neue leere Szene|Nueva escena vacía|Nouvelle scène vide",
  replaceConfirm:
    "替换当前场景？未保存的修改会丢失。|Replace the current scene? Unsaved edits will be lost.|現在のシーンを置き換えますか？未保存の変更は失われます。|Aktuelle Szene ersetzen? Ungespeicherte Änderungen gehen verloren.|¿Reemplazar la escena? Se perderán los cambios sin guardar.|Remplacer la scène ? Les modifications non enregistrées seront perdues.",
  yes: "继续|Continue|続行|Fortfahren|Continuar|Continuer",
  cancel: "取消|Cancel|キャンセル|Abbrechen|Cancelar|Annuler",
  close: "关闭|Close|閉じる|Schließen|Cerrar|Fermer",
  saved: "已保存。|Saved.|保存しました。|Gespeichert.|Guardado.|Enregistré.",
  loaded: "已载入。|Loaded.|読み込みました。|Geladen.|Cargado.|Chargé.",
  copied: "已复制。|Copied.|コピーしました。|Kopiert.|Copiado.|Copié.",
  working:
    "正在生成…|Generating…|生成中…|Wird erstellt…|Generando…|Génération…",
  check:
    "导出检查|Export review|出力の確認|Exportprüfung|Revisión de exportación|Vérification de l’export",
  exportNote:
    "建筑同时导出二维顶高和三维占据。PALM 优先读取 buildings_3d。地面源写入 ssws；非源区域为零。|Exports top heights and 3D occupancy. PALM prioritizes buildings_3d. Ground sources go into ssws; background is zero.|建物の上端高度と3D占有配列を出力します。PALM は buildings_3d を優先します。地表排出は ssws、背景はゼロです。|Höhen und 3D-Belegung werden exportiert. PALM bevorzugt buildings_3d. Bodenquellen stehen in ssws; Hintergrund ist null.|Exporta alturas y ocupación 3D. PALM prioriza buildings_3d. Fuentes en ssws; fondo cero.|Exporte les hauteurs et l’occupation 3D. PALM privilégie buildings_3d. Sources dans ssws ; fond nul.",
  noWarnings:
    "网格化检查通过。|Rasterization checks passed.|格子化チェックに合格しました。|Rasterprüfung bestanden.|Comprobaciones de malla superadas.|Vérifications de discrétisation réussies.",
  notRun:
    "已生成输入文件；本软件不执行 PALM 求解。首次运行请检查版本、入口风场和输出变量。|Input files only; this app does not run PALM. Check version, inflow and output variables before the first run.|入力ファイルを生成します。PALM の計算は実行しません。初回はバージョン・流入・出力変数を確認してください。|Nur Eingabedateien; PALM wird nicht ausgeführt. Version, Einströmung und Ausgabevariablen vor dem ersten Lauf prüfen.|Solo archivos de entrada; la app no ejecuta PALM. Revisa versión, entrada y variables de salida.|Fichiers d’entrée uniquement ; l’application n’exécute pas PALM. Vérifier version, entrée et variables de sortie.",
  downloadNc:
    "保存 NetCDF|Save NetCDF|NetCDF を保存|NetCDF speichern|Guardar NetCDF|Enregistrer NetCDF",
  downloadP3d:
    "保存 P3D|Save P3D|P3D を保存|P3D speichern|Guardar P3D|Enregistrer P3D",
  downloadPy:
    "保存 create.py|Save create.py|create.py を保存|create.py speichern|Guardar create.py|Enregistrer create.py",
  report:
    "保存检查报告|Save review report|確認レポートを保存|Prüfbericht speichern|Guardar informe|Enregistrer le rapport",
  georef:
    "地理坐标|Georeferencing|地理座標|Georeferenzierung|Georreferenciación|Géoréférencement",
  caseName:
    "算例文件名前缀|Case filename prefix|ケースのファイル名接頭辞|Dateinamenpräfix|Prefijo de archivos|Préfixe des fichiers",
  runControls:
    "运行与边界条件|Run & boundary conditions|実行・境界条件|Lauf- und Randbedingungen|Ejecución y condiciones de contorno|Exécution et conditions aux limites",
  inflow:
    "启用湍流入口段|Include turbulent inflow|乱流流入設定を含める|Turbulente Einströmung|Incluir entrada turbulenta|Inclure l’entrée turbulente",
  p3dNote:
    "网格、污染物模式和冠层设置与场景同步。导入 P3D 会更新表单；非托管参数保留在高级设置中。|Grid, pollutant mode and canopy settings follow the scene. Import P3D to update the form; unmanaged parameters are kept in advanced settings.|格子・汚染物質モード・樹冠設定はシーンに同期します。P3D 読み込みでフォームを更新し、その他のパラメーターは詳細設定に保持します。|Gitter, Schadstoffmodus und Kronen folgen der Szene. P3D-Import aktualisiert das Formular; weitere Parameter bleiben in den erweiterten Einstellungen.|Malla, modo de contaminantes y vegetación siguen la escena. Importa P3D para actualizar el formulario; los otros parámetros se conservan en ajustes avanzados.|Maillage, mode des polluants et végétation suivent la scène. L’import P3D actualise le formulaire ; les autres paramètres sont conservés dans les réglages avancés.",
  importP3d:
    "导入 P3D 文本|Import P3D text|P3D テキストを読み込む|P3D-Text importieren|Importar texto P3D|Importer le texte P3D",
  importFile:
    "选择文件|Choose file|ファイルを選択|Datei auswählen|Elegir archivo|Choisir un fichier",
  apply: "应用|Apply|適用|Anwenden|Aplicar|Appliquer",
  advanced:
    "高级：附加 namelist 参数|Advanced: extra namelist parameters|詳細：追加 namelist パラメーター|Erweitert: zusätzliche Namelist-Parameter|Avanzado: parámetros namelist adicionales|Avancé : paramètres namelist supplémentaires",
  advancedNote:
    "填写完整 &组名 … / 段。表单管理的参数始终优先；修改它们请使用表单。|Enter complete &group … / sections. Form-managed values take priority; edit them in the form.|完全な &group … / セクションを入力してください。フォームの設定が優先されます。|Vollständige &group … / Abschnitte eingeben. Formularwerte haben Vorrang.|Introduce secciones &grupo … / completas. Los valores del formulario tienen prioridad.|Saisir des sections &groupe … / complètes. Les valeurs du formulaire sont prioritaires.",
  preview:
    "生成预览|Generated preview|生成プレビュー|Erzeugte Vorschau|Vista previa generada|Aperçu généré",
  profile:
    "当前使用高度 LAD 曲线；编辑 LAD 数值会改为均匀分布。|A height-dependent LAD profile is active; editing LAD switches to a uniform value.|高さ別 LAD 分布を使用中。LAD 値を編集すると一様分布になります。|Höhenabhängiges LAD-Profil aktiv; LAD-Eingabe wechselt zu konstantem Wert.|Perfil LAD por altura activo; editar LAD aplica un valor uniforme.|Profil LAD selon la hauteur actif ; modifier LAD applique une valeur uniforme.",
  ai: "AI 场景导入|AI scene import|AI シーン読み込み|KI-Szenenimport|Importar escena con IA|Import de scène IA",
  aiNote:
    "复制提示词，连同俯视图片发给 ChatGPT，再粘贴返回的 JSON。软件目前不直接调用识别 API。|Copy the prompt and send it with an overhead image to ChatGPT, then paste the returned JSON. No image-recognition API is called by this app.|プロンプトと上面画像を ChatGPT に送り、返された JSON を貼り付けます。このアプリは画像認識 API を呼び出しません。|Prompt mit Draufsicht an ChatGPT senden, dann JSON einfügen. Die App ruft keine Bilderkennungs-API auf.|Envía el texto y una vista aérea a ChatGPT, luego pega el JSON. La app no llama a una API de reconocimiento.|Envoyez le texte et une vue aérienne à ChatGPT, puis collez le JSON. L’application n’appelle aucune API de reconnaissance.",
  copyPrompt:
    "复制识别提示词|Copy recognition prompt|認識プロンプトをコピー|Erkennungs-Prompt kopieren|Copiar instrucciones|Copier les instructions",
  importJson:
    "导入 JSON|Import JSON|JSON を読み込む|JSON importieren|Importar JSON|Importer JSON",
  image:
    "导入参考图|Import reference image|参考画像を読み込む|Referenzbild importieren|Importar imagen de referencia|Importer une image de référence",
  imageNote:
    "图片映射到整个计算域；请先核实比例与方向。|Image maps to the entire domain; verify scale and orientation.|画像は領域全体に対応します。縮尺と方向を確認してください。|Bild wird auf das ganze Gebiet abgebildet; Maßstab und Richtung prüfen.|La imagen cubre todo el dominio; verifica escala y orientación.|L’image couvre tout le domaine ; vérifier échelle et orientation.",
  removeImage:
    "移除参考图|Remove image|画像を削除|Bild entfernen|Quitar imagen|Retirer l’image",
  opacity:
    "图片透明度|Image opacity|画像の不透明度|Bilddeckkraft|Opacidad de imagen|Opacité de l’image",
  username: "用户名|Username|ユーザー名|Benutzername|Usuario|Identifiant",
  password: "密码|Password|パスワード|Passwort|Contraseña|Mot de passe",
  login: "登录|Sign in|ログイン|Anmelden|Iniciar sesión|Se connecter",
  createAccount:
    "创建账号|Create account|アカウント作成|Konto erstellen|Crear cuenta|Créer un compte",
  exportCase:
    "导出整套算例|Export complete case|算例一式を出力|Gesamten Fall exportieren|Exportar caso completo|Exporter le cas complet",
  caseExportNote:
    "选择父文件夹，软件会新建算例子文件夹，保存工程、NC、P3D、Python、检查报告及文件校验清单。|Choose a parent folder. A new case subfolder will contain the project, NC, P3D, Python, report and file checksums.|親フォルダーを選択すると、新しい算例フォルダーにプロジェクト、NC、P3D、Python、検査報告と検証用ハッシュを保存します。|Übergeordneten Ordner wählen. Ein neuer Fallordner enthält Projekt, NC, P3D, Python, Bericht und Prüfsummen.|Elige una carpeta principal. Se creará una subcarpeta con el proyecto, NC, P3D, Python, informe y sumas de verificación.|Choisissez un dossier parent. Un sous-dossier contiendra projet, NC, P3D, Python, rapport et sommes de contrôle.",
  caseExported:
    "算例已保存到子文件夹：|Case saved in subfolder:|算例を保存しました：|Fall im Unterordner gespeichert:|Caso guardado en la subcarpeta:|Cas enregistré dans le sous-dossier :",
  usernameRule:
    "用户名为1至64个字母、数字、下划线或短横线。|Use 1–64 letters, numbers, underscores or hyphens.|1〜64文字の英字・漢字等、数字、_、-を使用。|1–64 Buchstaben, Ziffern, Unterstriche oder Bindestriche verwenden.|Usa de 1 a 64 letras, números, guiones bajos o guiones.|Utilisez 1 à 64 lettres, chiffres, tirets bas ou tirets.",
  confirmPassword:
    "确认密码|Confirm password|パスワードを確認|Passwort bestätigen|Confirmar contraseña|Confirmer le mot de passe",
  passwordMismatch:
    "两次输入的密码不一致。|The passwords do not match.|パスワードが一致しません。|Die Passwörter stimmen nicht überein.|Las contraseñas no coinciden.|Les mots de passe ne correspondent pas.",
  setupClosed:
    "本机已有账号，请使用已有账号登录。|An account already exists on this computer. Sign in with it.|このPCには既存のアカウントがあります。ログインしてください。|Auf diesem Computer besteht bereits ein Konto. Bitte anmelden.|Ya hay una cuenta en este equipo. Inicia sesión con ella.|Un compte existe déjà sur cet ordinateur. Connectez-vous avec celui-ci.",
  invalidLogin:
    "用户名或密码不正确。|Incorrect username or password.|ユーザー名またはパスワードが違います。|Benutzername oder Passwort falsch.|Usuario o contraseña incorrectos.|Identifiant ou mot de passe incorrect.",
  account: "账号|Account|アカウント|Konto|Cuenta|Compte",
  logout: "退出登录|Sign out|ログアウト|Abmelden|Cerrar sesión|Se déconnecter",
  changePassword:
    "修改密码|Change password|パスワード変更|Passwort ändern|Cambiar contraseña|Changer le mot de passe",
  oldPassword:
    "当前密码|Current password|現在のパスワード|Aktuelles Passwort|Contraseña actual|Mot de passe actuel",
  newPassword:
    "新密码|New password|新しいパスワード|Neues Passwort|Nueva contraseña|Nouveau mot de passe",
  passwordChanged:
    "密码已修改。|Password changed.|パスワードを変更しました。|Passwort geändert.|Contraseña cambiada.|Mot de passe modifié.",
  passwordRule:
    "密码长度为6至1024个字符。|Use 6–1024 characters.|6〜1024文字にしてください。|6–1024 Zeichen verwenden.|Usa de 6 a 1024 caracteres.|Utilisez 6 à 1024 caractères.",
  unsaved:
    "场景有未保存的修改。|The scene has unsaved changes.|シーンに未保存の変更があります。|Die Szene hat ungespeicherte Änderungen.|Hay cambios sin guardar.|La scène contient des modifications non enregistrées.",
  error:
    "操作失败|Operation failed|操作に失敗しました|Vorgang fehlgeschlagen|La operación falló|Échec de l’opération",
  invalidScene:
    "场景需包含 domain 和 objects。|Scene must contain domain and objects.|domain と objects が必要です。|Szene benötigt domain und objects.|La escena requiere domain y objects.|La scène doit contenir domain et objects.",
  invalidNumber:
    "请输入有限数值|Enter a finite number|有限の数値を入力してください|Endliche Zahl eingeben|Introduce un número finito|Saisir un nombre fini",
  positive:
    "数值必须大于零|Value must be positive|正の値が必要です|Wert muss positiv sein|El valor debe ser positivo|La valeur doit être positive",
  invalidGrid:
    "域尺寸必须是网格间距的整数倍；水平至少 2 格，nz 至少 4。|Domain lengths must be exact grid multiples; at least 2 horizontal cells and nz ≥ 4.|領域長は格子間隔の整数倍、水平2セル以上、nz ≥ 4 が必要です。|Gebietslängen müssen Gittervielfache sein; horizontal mindestens 2 Zellen, nz ≥ 4.|Dimensiones múltiplos de la malla; mínimo 2 celdas horizontales y nz ≥ 4.|Dimensions multiples du pas ; au moins 2 cellules horizontales et nz ≥ 4.",
  invalidGeo:
    "经纬度超出范围。|Latitude or longitude out of range.|緯度または経度が範囲外です。|Breiten- oder Längengrad außerhalb des Bereichs.|Latitud o longitud fuera de rango.|Latitude ou longitude hors limites.",
  invalidTime:
    "时间格式：YYYY-MM-DD HH:MM:SS +00|Time format: YYYY-MM-DD HH:MM:SS +00|時刻形式：YYYY-MM-DD HH:MM:SS +00|Zeitformat: YYYY-MM-DD HH:MM:SS +00|Formato: YYYY-MM-DD HH:MM:SS +00|Format : YYYY-MM-DD HH:MM:SS +00",
  tooMany:
    "最多 3000 个对象。|Maximum 3000 objects.|最大3000オブジェクトです。|Maximal 3000 Objekte.|Máximo 3000 objetos.|Maximum 3000 objets.",
  invalidType:
    "对象类型不支持。|Unsupported object type.|未対応のオブジェクト型です。|Objekttyp nicht unterstützt.|Tipo de objeto no compatible.|Type d’objet non pris en charge.",
  invalidId:
    "对象 ID 必须为唯一正整数；建筑 ID 必须为正整数。|Object IDs must be unique positive integers; building IDs must be positive integers.|オブジェクト ID は一意の正整数、建物 ID は正整数が必要です。|Objekt-IDs müssen eindeutige positive Ganzzahlen sein; Gebäude-IDs positiv.|IDs de objeto: enteros positivos únicos; IDs de edificio: enteros positivos.|ID d’objet : entier positif unique ; ID de bâtiment : entier positif.",
  bounds:
    "对象超出计算域，或顶部/底部/尺寸不合法|Object outside domain, or invalid top/base/size|領域外、または上端・下端・寸法が不正です|Objekt außerhalb des Gebiets oder ungültige Höhe/Größe|Objeto fuera del dominio o altura/tamaño inválidos|Objet hors domaine ou hauteur/taille non valide",
  invalidSource:
    "污染源端点、线宽或通量不合法。|Invalid source endpoints, width or flux.|排出源の端点・幅・フラックスが不正です。|Ungültige Quellendpunkte, Breite oder Fluss.|Extremos, ancho o flujo de fuente inválidos.|Extrémités, largeur ou flux de source non valides.",
  invalidLad:
    "LAD 必须为 0–100；曲线高度需递增。|LAD must be 0–100; profile heights must increase.|LAD は0–100、分布の高さは昇順が必要です。|LAD muss 0–100 sein; Profilhöhen müssen steigen.|LAD entre 0 y 100; alturas del perfil crecientes.|LAD entre 0 et 100 ; hauteurs du profil croissantes.",
  invalidSpecies:
    "污染物标签不支持。|Unsupported pollutant label.|未対応の汚染物質ラベルです。|Schadstoffbezeichnung nicht unterstützt.|Etiqueta de contaminante no compatible.|Libellé de polluant non pris en charge.",
  invalidRun:
    "运行参数不合法。|Invalid run parameters.|実行パラメーターが不正です。|Ungültige Laufparameter.|Parámetros de ejecución inválidos.|Paramètres d’exécution non valides.",
  gridTooLarge:
    "网格超出内存限制，请增大间距或减小计算域。|Grid exceeds memory limits; increase spacing or reduce domain.|格子がメモリ制限を超えます。間隔を広げるか領域を縮小してください。|Gitter überschreitet Speicherlimit; Abstand erhöhen oder Gebiet verkleinern.|La malla excede el límite; aumenta el paso o reduce el dominio.|Maillage trop volumineux ; augmenter le pas ou réduire le domaine.",
  invalidP3d:
    "P3D 语法无法解析，请检查 &组名、参数、引号和结束斜线。|Cannot parse P3D; check &groups, assignments, quotes and closing slashes.|P3D を解析できません。&グループ、代入、引用符、終了スラッシュを確認してください。|P3D nicht lesbar; Gruppen, Zuweisungen, Anführungszeichen und Schrägstriche prüfen.|No se puede leer P3D; revisa grupos, asignaciones, comillas y barras de cierre.|P3D illisible ; vérifier groupes, affectations, guillemets et barres finales.",
  chemUnsupported:
    "此版本生成被动标量算例，不支持导入 chemistry_parameters。|This version generates passive-scalar cases; chemistry_parameters is unsupported.|この版は受動スカラー用です。chemistry_parameters は未対応です。|Diese Version erzeugt passive Skalarfälle; chemistry_parameters nicht unterstützt.|Esta versión genera casos de escalar pasivo; chemistry_parameters no es compatible.|Cette version génère des cas de scalaire passif ; chemistry_parameters non pris en charge.",
  emptyRaster:
    "未占据有效格点|No occupied grid cells|有効な格子セルがありません|Keine belegten Gitterzellen|Sin celdas ocupadas|Aucune cellule occupée",
  idConflict:
    "同一水平列出现多个建筑 ID；采用最高块的 ID|Multiple building IDs in a column; highest block ID used|同じ列に複数の建物 ID：最上部の ID を使用|Mehrere Gebäude-IDs in einer Spalte; oberste Block-ID verwendet|Varios IDs en una columna; se usa el del bloque más alto|Plusieurs ID dans une colonne ; ID du bloc le plus haut utilisé",
  canopyRemoved:
    "已去除与建筑相交的冠层体素|Canopy voxels inside buildings removed|建物内部の樹冠ボクセルを除去しました|Kronenvoxel innerhalb von Gebäuden entfernt|Vóxeles de vegetación dentro de edificios eliminados|Voxels de végétation dans les bâtiments supprimés",
  sourceBlocked:
    "建筑覆盖列中的地面源格点已屏蔽|Ground source cells under building columns masked|建物の列内の地表排出セルを除外しました|Bodenquellen unter Gebäudespalten maskiert|Celdas de emisión bajo edificios excluidas|Cellules d’émission sous les bâtiments masquées",
  fileLarge:
    "文件过大。JSON 限制 5 MB，图片 20 MB，P3D 100 KB。|File too large. Limits: JSON 5 MB, image 20 MB, P3D 100 KB.|ファイルが大きすぎます。上限：JSON 5 MB、画像20 MB、P3D 100 KB。|Datei zu groß. Limits: JSON 5 MB, Bild 20 MB, P3D 100 KB.|Archivo demasiado grande. Límites: JSON 5 MB, imagen 20 MB, P3D 100 KB.|Fichier trop volumineux. Limites : JSON 5 Mo, image 20 Mo, P3D 100 Ko.",
  browserOnly:
    "请使用桌面程序登录。|Please sign in using the desktop app.|デスクトップアプリでログインしてください。|Bitte über die Desktop-App anmelden.|Inicia sesión con la aplicación de escritorio.|Connectez-vous avec l’application de bureau.",
};
Object.assign(rows, {
  invalidCylinder:
    "圆柱的 X/Y 直径必须相同。|Cylinder X/Y diameters must match.|円柱の X/Y 直径は同じにしてください。|X/Y-Durchmesser des Zylinders müssen gleich sein.|Los diámetros X/Y deben coincidir.|Les diamètres X/Y du cylindre doivent être égaux。",
  pan: "平移视野|Pan view|視点を平行移動|Ansicht verschieben|Desplazar vista|Déplacer la vue",
  cylinder: "圆柱体|Cylinder|円柱|Zylinder|Cilindro|Cylindre",
  diameter:
    "直径 / m|Diameter / m|直径 / m|Durchmesser / m|Diámetro / m|Diamètre / m",
  drawRegion:
    "拖画区域|Drag region|領域をドラッグ|Bereich ziehen|Dibujar área|Tracer une zone",
  stampBlock:
    "点击补块|Stamp block|クリックで追加|Block setzen|Añadir bloque|Poser un bloc",
  workPlane:
    "三维工作平面|3D work plane|3D 作業平面|3D-Arbeitsebene|Plano de trabajo 3D|Plan de travail 3D",
  planeGrid:
    "工作网格|Working grid|作業グリッド|Arbeitsgitter|Malla de trabajo|Grille de travail",
  useTop:
    "将顶部设为工作平面|Use top as work plane|上端を作業平面に設定|Oberkante als Arbeitsebene|Usar cima como plano|Utiliser le sommet comme plan",
  useBase:
    "将底部设为工作平面|Use base as work plane|下端を作業平面に設定|Unterkante als Arbeitsebene|Usar base como plano|Utiliser la base comme plan",
  moveObject:
    "移动对象|Move object|オブジェクトを移動|Objekt verschieben|Mover objeto|Déplacer l’objet",
  widthCells:
    "源宽 / 格数|Source width / cells|排出源の幅 / セル数|Quellbreite / Zellen|Ancho de fuente / celdas|Largeur de source / cellules",
  direction:
    "绘制方向|Drawing direction|描画方向|Zeichenrichtung|Dirección del trazo|Direction du tracé",
  autoAxis:
    "自动锁定 X/Y|Auto-lock X/Y|X/Y を自動固定|X/Y automatisch sperren|Bloquear X/Y automáticamente|Verrouiller X/Y automatiquement",
  sourceSnap:
    "源线沿 X/Y 方向锁定。橙色区域是实际写入 ssws 的完整格子；宽度取整数格。|Sources lock to X/Y. Orange shows complete cells written to ssws; width is an integer number of cells.|排出源は X/Y に固定。オレンジは ssws に出力する完全なセルです。幅は整数セルです。|Quellen rasten an X/Y ein. Orange zeigt vollständige ssws-Zellen; Breite in ganzen Zellen.|Fuentes alineadas con X/Y. Naranja: celdas completas en ssws; ancho en celdas enteras.|Sources alignées sur X/Y. Orange : cellules entières dans ssws ; largeur en cellules entières.",
  legacySource:
    "旧版斜线按原有完整格点保留；可选择 X/Y 重新对齐|Legacy diagonal preserved as whole cells; choose X/Y to realign|旧版の斜線を完全なセルで保持。X/Y で再整列できます|Alte Diagonale als ganze Zellen erhalten; mit X/Y neu ausrichten|Diagonal antigua conservada como celdas; elige X/Y para alinear|Ancienne diagonale conservée en cellules ; choisir X/Y pour réaligner",
  alignX: "对齐 X|Align X|X に整列|An X ausrichten|Alinear X|Aligner sur X",
  alignY: "对齐 Y|Align Y|Y に整列|An Y ausrichten|Alinear Y|Aligner sur Y",
  verticalLad:
    "垂直 LAD 分布|Vertical LAD profile|鉛直 LAD 分布|Vertikales LAD-Profil|Perfil vertical LAD|Profil vertical LAD",
  uniformLad:
    "改为均匀 LAD|Use uniform LAD|一様 LAD に変更|Konstantes LAD verwenden|Usar LAD uniforme|Utiliser une LAD uniforme",
  profileHeight:
    "距地面高度 z / m|Height above ground z / m|地表からの高さ z / m|Höhe über Boden z / m|Altura sobre el suelo z / m|Hauteur au-dessus du sol z / m",
  profileNote:
    "每行是高度与 LAD。相邻高度之间线性插值，曲线范围外为 0；超出冠层的部分不导出。移动冠层高度时，曲线同步移动。|Each row is height and LAD. Linear interpolation; zero outside the profile; clipped to canopy bounds. Vertical moves shift the profile too.|各行は高さと LAD。線形補間、範囲外は0、樹冠外は除外。鉛直移動で分布も移動します。|Jede Zeile: Höhe und LAD. Linear interpoliert; außerhalb null; auf Krone begrenzt. Vertikales Verschieben bewegt auch das Profil.|Cada fila: altura y LAD. Interpolación lineal; cero fuera del perfil; limitado a la vegetación. El perfil se mueve con la altura.|Chaque ligne : hauteur et LAD. Interpolation linéaire ; zéro hors profil ; limité à la végétation. Le profil suit les déplacements verticaux.",
  addLevel:
    "增加一层|Add level|層を追加|Ebene hinzufügen|Añadir nivel|Ajouter un niveau",
  removeLevel:
    "删除这一层|Remove level|この層を削除|Ebene entfernen|Eliminar nivel|Supprimer ce niveau",
  pasteProfile:
    "粘贴 LAD 数值|Paste LAD values|LAD 値を貼り付け|LAD-Werte einfügen|Pegar valores LAD|Coller les valeurs LAD",
  pasteNote:
    "支持两列 z,LAD，或 JSON 数组。单列 LAD 从当前冠底的第一个 PALM 格点开始，按 Δz 排列。|Accepts two columns z,LAD or JSON arrays. Single-column LAD starts at the first PALM level at the canopy base, spaced by Δz.|z,LAD の2列または JSON 配列。1列の場合は樹冠下端の最初の PALM 格子から Δz 間隔で配置。|Zwei Spalten z,LAD oder JSON. Eine LAD-Spalte beginnt an der ersten PALM-Ebene der Kronenbasis, mit Abstand Δz.|Dos columnas z,LAD o JSON. Una columna empieza en el primer nivel PALM de la base, con paso Δz.|Deux colonnes z,LAD ou JSON. Une colonne commence au premier niveau PALM de la base, avec un pas Δz.",
  loadCurve:
    "读取粘贴数值|Read pasted values|貼り付け値を読み込む|Eingefügte Werte lesen|Leer valores pegados|Lire les valeurs collées",
  referenceCurve:
    "使用你的参考曲线（按高度缩放）|Use your reference curve (scale height)|参考分布を使用（高さを調整）|Referenzprofil nutzen (Höhe skalieren)|Usar perfil de referencia (escalar altura)|Utiliser le profil de référence (adapter la hauteur)",
  colorNote:
    "颜色区分尺寸、高程与 LAD 参数组合；同参数同颜色。|Colors distinguish size, elevation and LAD settings; equal parameters share a color.|寸法・高さ・LAD の設定で色分け。同じ設定は同じ色です。|Farben unterscheiden Größe, Höhe und LAD; gleiche Parameter, gleiche Farbe.|Colores según tamaño, altura y LAD; mismos parámetros, mismo color.|Couleurs selon dimensions, altitude et LAD ; mêmes paramètres, même couleur.",
  hintPan:
    "拖动平移视野 · 中键或空格+拖动也可以平移|Drag to pan · Middle button or Space+drag also pans|ドラッグで平行移動 · 中ボタンまたはスペース+ドラッグも可能|Ziehen zum Verschieben · Auch mittlere Taste oder Leertaste+Ziehen|Arrastra para desplazar · También botón central o Espacio+arrastrar|Glisser pour déplacer · Aussi bouton central ou Espace+glisser",
  hintDraw:
    "在工作网格上拖画 · Z 决定底部高度 · Shift+拖动可升降选中对象|Drag on the work grid · Z sets the base · Shift+drag raises/lowers selected objects|作業グリッド上でドラッグ · Z は下端高度 · Shift+ドラッグで選択物を上下移動|Auf Arbeitsgitter ziehen · Z ist die Unterkante · Umschalt+Ziehen bewegt Auswahl vertikal|Dibuja en la malla · Z fija la base · Mayús+arrastrar mueve la selección verticalmente|Tracer sur la grille · Z fixe la base · Maj+glisser déplace la sélection verticalement",
  hintSelect:
    "拖动对象移动 · Shift+拖动升降 · 拖动空白处平移 · 右键旋转|Drag objects to move · Shift+drag: elevation · Drag empty space: pan · Right-drag: orbit|ドラッグで移動 · Shift+ドラッグで上下移動 · 空白をドラッグで平行移動 · 右ドラッグで回転|Objekte ziehen · Umschalt: Höhe · Leerraum ziehen: Ansicht verschieben · Rechts: drehen|Arrastra objetos · Mayús: altura · Espacio vacío: desplazar vista · Botón derecho: girar|Glisser les objets · Maj : altitude · Glisser le vide : déplacer la vue · Bouton droit : pivoter",
  hintSource:
    "按住拖画直线源 · 自动锁定 X/Y · 整格吸附 · 污染源位于地面|Drag a straight source · X/Y lock · Whole-cell snapping · Ground level|直線の排出源をドラッグ · X/Y 固定 · セルに整列 · 地表面|Gerade Quelle ziehen · X/Y-Sperre · Ganze Zellen · Bodenhöhe|Dibuja una fuente recta · Bloqueo X/Y · Celdas enteras · A nivel del suelo|Tracer une source droite · Verrouillage X/Y · Cellules entières · Au sol",
  hintOrbit:
    "左右拖动旋转 · 上下拖动俯仰 · 中键平移 · 滚轮缩放|Drag horizontally to orbit, vertically to tilt · Middle button pans · Wheel zooms|横ドラッグで回転、縦で傾斜 · 中ボタンで平行移動 · ホイールで拡大縮小|Horizontal ziehen: drehen · Vertikal: neigen · Mitte: verschieben · Rad: Zoom|Arrastra horizontal: girar · Vertical: inclinar · Botón central: desplazar · Rueda: zoom|Glisser horizontalement : pivoter · Verticalement : incliner · Bouton central : déplacer · Molette : zoom",
  cylinderNote:
    "圆柱通过 buildings_3d 整格离散；圆周边界随网格分辨率呈阶梯状。|Cylinders use whole cells in buildings_3d; their circular boundary is stepped at grid resolution.|円柱は buildings_3d の完全なセルで表現。円周は格子解像度で階段状になります。|Zylinder verwenden ganze buildings_3d-Zellen; die Rundung ist gitterbedingt gestuft.|Cilindros con celdas completas en buildings_3d; contorno escalonado según la malla.|Cylindres en cellules entières dans buildings_3d ; contour en escalier selon le maillage.",
  bridgeExample:
    "载入高架桥示例|Load elevated bridge example|高架橋の例を読み込む|Hochbrücken-Beispiel laden|Cargar ejemplo de puente elevado|Charger un exemple de pont surélevé",
});
Object.assign(rows, {
  heightEdit:
    "拉伸高度|Drag height|高さを伸縮|Höhe ziehen|Estirar altura|Étirer la hauteur",
  pavement: "铺装地表|Pavement|舗装面|Pflasterfläche|Pavimento|Revêtement",
  vegetation:
    "植被地表|Vegetation surface|植生地表面|Vegetationsfläche|Superficie vegetal|Surface végétalisée",
  soil: "裸土地表|Bare soil|裸地|Offener Boden|Suelo desnudo|Sol nu",
  water:
    "水面|Water surface|水面|Wasserfläche|Superficie de agua|Surface d’eau",
  surfaceClass:
    "地表材料类型|Surface material type|地表材料の種類|Oberflächentyp|Tipo de superficie|Type de surface",
  soilClass: "土壤类型|Soil type|土壌の種類|Bodentyp|Tipo de suelo|Type de sol",
  buildingClass:
    "建筑类型（PALM 默认材料）|Building type (PALM material defaults)|建物種類（PALM既定材料）|Gebäudetyp (PALM-Material)|Tipo de edificio (material PALM)|Type de bâtiment (matériau PALM)",
  waterTemperature:
    "水温 / K|Water temperature / K|水温 / K|Wassertemperatur / K|Temperatura del agua / K|Température de l’eau / K",
  z0_wall:
    "墙面 z₀ / m|Wall z₀ / m|壁面 z₀ / m|Wand z₀ / m|Pared z₀ / m|Mur z₀ / m",
  z0_roof:
    "屋顶 z₀ / m|Roof z₀ / m|屋根 z₀ / m|Dach z₀ / m|Techo z₀ / m|Toit z₀ / m",
  z0h_wall:
    "墙面 z₀h / m|Wall z₀h / m|壁面 z₀h / m|Wand z₀h / m|Pared z₀h / m|Mur z₀h / m",
  z0h_roof:
    "屋顶 z₀h / m|Roof z₀h / m|屋根 z₀h / m|Dach z₀h / m|Techo z₀h / m|Toit z₀h / m",
  emissivity_wall:
    "墙面发射率 ε|Wall emissivity ε|壁面放射率 ε|Wandemissivität ε|Emisividad de pared ε|Émissivité du mur ε",
  emissivity_roof:
    "屋顶发射率 ε|Roof emissivity ε|屋根放射率 ε|Dachemissivität ε|Emisividad de techo ε|Émissivité du toit ε",
  thermal:
    "表面物理 / 加热面|Surface physics / heating|表面物理・加熱|Oberflächenphysik / Heizung|Física de superficie / calor|Physique de surface / chauffage",
  surfaceMode:
    "表面计算模式|Surface model|表面計算モード|Oberflächenmodell|Modelo de superficie|Modèle de surface",
  defaultMode:
    "默认表面：指定热通量|Default surfaces: prescribed heat flux|既定表面：指定熱フラックス|Standardflächen: Wärmefluss|Superficie básica: flujo de calor|Surfaces par défaut : flux imposé",
  energyMode:
    "能量平衡：LSM + USM|Energy balance: LSM + USM|エネルギー収支：LSM + USM|Energiebilanz: LSM + USM|Balance energético: LSM + USM|Bilan énergétique : LSM + USM",
  enableEnergy:
    "启用能量平衡地表模式|Enable energy balance surfaces|地表エネルギー収支を有効化|Energiebilanz aktivieren|Activar balance energético|Activer le bilan énergétique",
  groundHeat:
    "地面热通量 / K m s⁻¹|Ground heat flux / K m s⁻¹|地面熱フラックス / K m s⁻¹|Bodenwärmefluss / K m s⁻¹|Flujo de calor del suelo / K m s⁻¹|Flux thermique au sol / K m s⁻¹",
  heatFace0:
    "屋顶 / 向上面热通量|Roof / upward heat flux|屋根・上面の熱フラックス|Dach / Wärmefluss nach oben|Techo / flujo hacia arriba|Toit / flux vers le haut",
  heatFace1:
    "朝西面热通量|West-facing heat flux|西向き面の熱フラックス|Wärmefluss Westfläche|Flujo cara oeste|Flux de la face ouest",
  heatFace2:
    "朝东面热通量|East-facing heat flux|東向き面の熱フラックス|Wärmefluss Ostfläche|Flujo cara este|Flux de la face est",
  heatFace3:
    "朝南面热通量|South-facing heat flux|南向き面の熱フラックス|Wärmefluss Südfläche|Flujo cara sur|Flux de la face sud",
  heatFace4:
    "朝北面热通量|North-facing heat flux|北向き面の熱フラックス|Wärmefluss Nordfläche|Flujo cara norte|Flux de la face nord",
  heatFace5:
    "底面 / 向下面热通量|Underside / downward heat flux|底面・下面の熱フラックス|Unterseite / Wärmefluss|Base / flujo hacia abajo|Dessous / flux vers le bas",
  pt_surface:
    "初始地面位温 / K|Initial surface potential temperature / K|初期地表温位 / K|Anfängliche Bodentemperatur / K|Temperatura potencial inicial / K|Température potentielle initiale / K",
  q_surface:
    "初始比湿 / kg kg⁻¹|Initial specific humidity / kg kg⁻¹|初期比湿 / kg kg⁻¹|Anfängliche spezifische Feuchte / kg kg⁻¹|Humedad específica inicial / kg kg⁻¹|Humidité spécifique initiale / kg kg⁻¹",
  soil_temperature:
    "初始土壤温度（8层） / K|Initial soil temperature (8 layers) / K|初期土壌温度（8層） / K|Anfangstemperatur Boden (8 Schichten) / K|Temperatura inicial del suelo (8 capas) / K|Température initiale du sol (8 couches) / K",
  soil_moisture:
    "初始土壤含水量（8层） / m³ m⁻³|Initial soil moisture (8 layers) / m³ m⁻³|初期土壌水分（8層） / m³ m⁻³|Anfängliche Bodenfeuchte (8 Schichten) / m³ m⁻³|Humedad inicial del suelo (8 capas) / m³ m⁻³|Humidité initiale du sol (8 couches) / m³ m⁻³",
  overlap:
    "格子已被占用|Grid cells already occupied|セルは使用済みです|Gitterzellen bereits belegt|Celdas ya ocupadas|Cellules déjà occupées",
  noSpace:
    "没有足够空位放置副本|No free space for a copy|複製用の空間がありません|Kein Platz für Kopie|No hay espacio para copiar|Aucun espace pour une copie",
  invalidMaterial:
    "材料参数或类型不合法|Invalid material parameters or type|材料設定が無効です|Ungültige Materialparameter|Parámetros de material inválidos|Paramètres de matériau invalides",
  roughnessGrid:
    "粗糙度不能超过相应法向网格间距的 1/4|Roughness must not exceed one quarter of normal grid spacing|粗度は法線方向格子幅の1/4以下にしてください|Rauigkeit höchstens ein Viertel des normalen Gitterabstands|Rugosidad máxima: un cuarto del paso normal|Rugosité maximale : un quart du pas normal",
  materialColumn:
    "同一 XY 建筑列须使用相同材料和建筑编号|Buildings in one XY column need matching materials and group IDs|同一XY建物列の材料とIDを統一してください|Gleiche Materialien und IDs pro XY-Gebäudesäule|Una columna XY requiere igual material e ID|Même matériau et identifiant par colonne XY",
  heatModeConflict:
    "指定加热需要非中性默认表面模式，请先清零热通量再切换能量平衡模式|Prescribed heating requires non-neutral default surfaces; clear heat fluxes before switching to energy balance|指定加熱には非中性の既定表面が必要です。収支モードへ切替前に熱フラックスをゼロにしてください|Vorgegebene Heizung benötigt nicht-neutrale Standardflächen; Wärmeflüsse vor Moduswechsel nullsetzen|El calor impuesto requiere superficies básicas no neutras; pon los flujos a cero antes de cambiar|Le chauffage imposé exige des surfaces par défaut non neutres ; annulez les flux avant de changer",
  energyNeutral:
    "能量平衡模式需要 neutral = false|Energy balance requires neutral = false|収支モードには neutral = false が必要|Energiebilanz benötigt neutral = false|El balance requiere neutral = false|Le bilan exige neutral = false",
  energyRequired:
    "请先启用能量平衡地表模式，再绘制此类地表|Enable energy balance surfaces before drawing these tiles|この地表を描く前にエネルギー収支を有効にしてください|Vor dem Zeichnen Energiebilanz aktivieren|Activa el balance energético antes de dibujar|Activez le bilan énergétique avant de tracer",
  surfaceExtraConflict:
    "请在表面物理面板启用地表模型，避免高级 P3D 设置与场景不一致|Enable surface models in Surface physics to keep P3D synchronized|表面物理パネルでモデルを有効にしてください|Oberflächenmodelle im Physikdialog aktivieren|Activa los modelos en Física de superficie|Activez les modèles dans Physique de surface",
  edgeView:
    "当前网格正好侧对视线，请稍微转动后绘制|The grid is edge-on; rotate slightly before drawing|格子が真横です。少し回転して描いてください|Gitter in Kantenansicht; vor Zeichnen leicht drehen|Malla de canto; gira un poco para dibujar|Grille vue de côté ; pivotez légèrement pour tracer",
  hintHeight:
    "拖动金色手柄或选中积木上下拉伸 · 整格吸附 · 右键自由旋转|Drag the gold handle or block vertically to resize · Grid snapping · Right-drag orbits|金色ハンドルまたはブロックを上下に伸縮 · 格子に整列 · 右ドラッグで回転|Goldenen Griff oder Block vertikal ziehen · Gitterfang · Rechts drehen|Arrastra el asa dorada o bloque para estirar · Ajuste a malla · Derecha gira|Tirer la poignée dorée ou le bloc verticalement · Grille · Clic droit pour pivoter",
  colorNote:
    "相同物理参数使用同一基色；位置、尺寸、编号不影响颜色。明暗仅表示朝向和 LAD 分布。|Same physics, same base colour. Position, dimensions and IDs do not affect colour; shading shows orientation and LAD.|物理パラメーターが同じなら同色。位置・寸法・IDは色に影響しません。陰影は向きとLADを表示。|Gleiche Physik, gleiche Grundfarbe. Lage, Größe und ID ändern sie nicht; Schattierung zeigt Orientierung und LAD.|Misma física, mismo color base. Posición, tamaño e ID no cambian el color; sombreado indica orientación y LAD.|Même physique, même couleur de base. Position, taille et ID sans effet ; ombrage selon orientation et LAD.",
  heatNote:
    "各面通量单位均为 K m s⁻¹。这里的 wall_heatflux 按朝向作用于所有建筑，不是单栋指定面。非零加热自动关闭 neutral。单栋任意面定热通量需要 PALM user code，本版未生成。|All face fluxes use K m s⁻¹. wall_heatflux applies by orientation to every building, not one selected face. Nonzero heating disables neutral. Individual-face imposed flux requires PALM user code, not generated here.|単位は K m s⁻¹。wall_heatflux は全建物の各方位面に適用。非ゼロ加熱で neutral を解除。個別面の指定熱流はPALMユーザーコードが必要で、本版では生成しません。|Alle Flüsse in K m s⁻¹. wall_heatflux gilt je Orientierung für alle Gebäude. Heizung deaktiviert neutral. Individuelle Flüsse benötigen PALM-Benutzercode; hier nicht erzeugt.|Flujos en K m s⁻¹. wall_heatflux afecta a todos los edificios según orientación. Calor no nulo desactiva neutral. Flujo por cara individual requiere código PALM no generado aquí.|Flux en K m s⁻¹. wall_heatflux s’applique à tous les bâtiments selon orientation. Chauffage non nul désactive neutral. Un flux par face individuelle exige du code PALM non généré ici.",
  energyNote:
    "此模式启用 LSM、USM 和晴空辐射，neutral=false。初始位温、湿度和土壤条件可编辑。未绘制地表默认为裸土；地表类型自带粗糙度允许 PALM 按网格限幅。请按实际算例核对时间、地理位置与初始条件。|Enables LSM, USM and clear-sky radiation; neutral=false. Edit initial temperature, humidity and soil conditions. Unpainted ground is bare soil. PALM may limit surface-type roughness to grid size. Review time, location and initial conditions.|LSM・USM・晴天放射を有効化、neutral=false。温位・湿度・土壌条件を編集可能。未描画面は裸地。粗度は格子に応じ制限。日時・位置・初期条件を確認。|Aktiviert LSM, USM und Klarhimmelstrahlung; neutral=false. Anfangswerte für Temperatur, Feuchte und Boden editierbar. Unbemalter Boden ist offen. Rauigkeit wird gitterabhängig begrenzt. Zeit, Ort und Anfangswerte prüfen.|Activa LSM, USM y radiación de cielo despejado; neutral=false. Edita condiciones iniciales de temperatura, humedad y suelo. Zonas sin pintar: suelo desnudo. PALM puede limitar rugosidad por malla. Revisa fecha y ubicación.|Active LSM, USM et rayonnement de ciel clair ; neutral=false. Conditions initiales modifiables. Sol non tracé : sol nu. PALM peut limiter la rugosité selon la grille. Vérifiez date, lieu et conditions initiales.",
  materialNote:
    "材料修改同步到同一建筑编号的积木。z₀ 为动量粗糙度，z₀h 为热和湿度粗糙度；墙面和屋顶分别导出。其余材料参数沿用所选 PALM 建筑类型。|Material edits apply to blocks sharing the building group. z₀ is momentum roughness; z₀h is heat/moisture roughness. Walls and roofs export separately. Other material properties use the chosen PALM building type.|同じ建物IDのブロックへ材料を同期。z₀は運動量、z₀hは熱・水分粗度。壁と屋根を別出力。他の材料はPALM建物種類の既定値。|Materialänderungen für alle Blöcke derselben Gebäude-ID. z₀: Impuls; z₀h: Wärme/Feuchte. Wände und Dächer getrennt. Andere Eigenschaften aus PALM-Gebäudetyp.|Material aplicado a bloques del mismo ID. z₀: momento; z₀h: calor/humedad. Pared y techo se exportan por separado. El resto usa el tipo PALM.|Modifications appliquées au même identifiant de bâtiment. z₀ : quantité de mouvement ; z₀h : chaleur/humidité. Murs et toit séparés. Autres propriétés selon le type PALM.",
  defaultMaterial:
    "当前使用全局 roughness_length。打开“表面物理”并选择能量平衡模式，可编辑建筑类型、墙面/屋顶粗糙度和发射率。|Using global roughness_length. Open Surface physics and choose energy balance to edit building type, wall/roof roughness and emissivity.|現在は全域 roughness_length。表面物理で収支モードにすると建物種類・壁と屋根の粗度・放射率を編集可能。|Globale roughness_length aktiv. Im Physikdialog Energiebilanz wählen für Gebäudetyp, Rauigkeit und Emissivität.|Se usa roughness_length global. Abre Física y elige balance energético para editar tipo, rugosidad y emisividad.|roughness_length globale utilisée. Choisissez le bilan énergétique pour modifier type, rugosité et émissivité.",
  surfaceNote:
    "在地面拖画整格区域，选中后修改材料类型。这些是地表边界，不是悬空实体；同一地表格只能有一种材料。冠层体积和地面排放可以位于地表上。|Drag whole-cell regions at ground level, then select material types. These are ground boundaries, not floating solids; one material per ground cell. Canopy volumes and emissions may lie above them.|地面に整列領域を描き、材料を選択。浮遊体ではなく地表境界。1セル1材料。樹冠体積や排出はその上に配置可能。|Ganze Bodenzellen zeichnen und Material wählen. Bodenränder, keine schwebenden Körper; ein Material je Zelle. Kronenvolumen und Emissionen dürfen darüber liegen.|Dibuja celdas en el suelo y elige material. Son límites del suelo, no sólidos flotantes; un material por celda. Vegetación volumétrica y emisiones pueden superponerse al suelo.|Tracez des cellules au sol puis choisissez le matériau. Limites de surface, pas des solides flottants ; un matériau par cellule. Canopée et émissions peuvent se situer au-dessus.",
  importOverlap:
    "旧场景存在重叠。可保留对象列表中较早的完整对象，删除后面与其冲突的整个对象后导入；原文件不变。不希望删除时请选择取消。|Legacy scene has overlaps. Import can keep earlier objects and remove entire later conflicting objects; the original file stays unchanged. Cancel to retain all objects.|旧シーンに重複。先の物体を保持し、衝突する後の物体全体を削除して読込可能。原本は変更なし。削除しない場合は取消。|Alte Szene enthält Überschneidungen. Frühere Objekte behalten, spätere kollidierende Objekte ganz entfernen; Original unverändert. Sonst abbrechen.|Escena antigua con solapamientos. Conserva objetos anteriores y elimina enteros los posteriores en conflicto; archivo original intacto. Cancela para conservar todo.|Ancienne scène avec chevauchements. Garder les premiers objets et supprimer entièrement les suivants en conflit ; original inchangé. Annulez pour tout conserver.",
  repairImport:
    "删除后面的冲突对象并导入|Remove later conflicts and import|後の衝突物体を削除して読込|Spätere Konflikte entfernen und importieren|Eliminar conflictos posteriores e importar|Supprimer les conflits suivants et importer",
  repairDone:
    "已移除冲突对象|Removed conflicting objects|衝突物体を削除しました|Konfliktobjekte entfernt|Objetos en conflicto eliminados|Objets en conflit supprimés",
  pavement_1:
    "沥青/混凝土混合|Asphalt/concrete mix|アスファルト・コンクリート混合|Asphalt-Beton-Mischung|Mezcla asfalto/hormigón|Mélange asphalte/béton",
  pavement_2: "沥青|Asphalt|アスファルト|Asphalt|Asfalto|Asphalte",
  pavement_3: "混凝土|Concrete|コンクリート|Beton|Hormigón|Béton",
  pavement_4: "条石|Sett|石畳|Steinpflaster|Adoquín labrado|Pavés taillés",
  pavement_5: "铺路砖|Paving stones|舗装ブロック|Pflastersteine|Losetas|Pavés",
  pavement_6:
    "鹅卵石铺装|Cobblestone|玉石舗装|Kopfsteinpflaster|Adoquines|Pavage de galets",
  pavement_7: "金属|Metal|金属|Metall|Metal|Métal",
  pavement_8: "木材|Wood|木材|Holz|Madera|Bois",
  pavement_9: "砾石|Gravel|砂利|Kies|Grava|Gravier",
  pavement_10: "细砾石|Fine gravel|細砂利|Feinkies|Grava fina|Gravier fin",
  pavement_11: "卵石|Pebblestone|小石|Kiesel|Guijarros|Galets",
  pavement_12: "木屑|Woodchips|木片|Holzschnitzel|Astillas|Copeaux",
  pavement_13:
    "塑胶跑道|Tartan track|陸上トラック|Tartanbahn|Pista sintética|Piste synthétique",
  pavement_14:
    "人工草坪|Artificial turf|人工芝|Kunstrasen|Césped artificial|Gazon synthétique",
  pavement_15:
    "运动场黏土|Sports clay|クレーコート|Sportplatz-Lehm|Arcilla deportiva|Terre battue",
  water_1: "湖泊|Lake|湖|See|Lago|Lac",
  water_2: "河流|River|河川|Fluss|Río|Rivière",
  soil_1: "裸土|Bare soil|裸地|Offener Boden|Suelo desnudo|Sol nu",
  soilClass_1: "粗质土|Coarse|粗粒|Grob|Grueso|Grossier",
  soilClass_2: "中质土|Medium|中粒|Mittel|Medio|Moyen",
  soilClass_3: "中细质土|Medium-fine|中細粒|Mittelfein|Medio-fino|Moyen-fin",
  soilClass_4: "细质土|Fine|細粒|Fein|Fino|Fin",
  soilClass_5: "极细质土|Very fine|極細粒|Sehr fein|Muy fino|Très fin",
  soilClass_6: "有机土|Organic|有機質|Organisch|Orgánico|Organique",
  buildingClass_1:
    "1950年前住宅|Residential before 1950|1950年以前の住宅|Wohnhaus vor 1950|Residencial antes de 1950|Résidentiel avant 1950",
  buildingClass_2:
    "1950–2000年住宅|Residential 1950–2000|1950–2000年の住宅|Wohnhaus 1950–2000|Residencial 1950–2000|Résidentiel 1950–2000",
  buildingClass_3:
    "2000年后住宅|Residential after 2000|2000年以降の住宅|Wohnhaus nach 2000|Residencial después de 2000|Résidentiel après 2000",
  buildingClass_4:
    "1950年前非住宅|Non-residential before 1950|1950年以前の非住宅|Nichtwohngebäude vor 1950|No residencial antes de 1950|Non résidentiel avant 1950",
  buildingClass_5:
    "1950–2000年非住宅|Non-residential 1950–2000|1950–2000年の非住宅|Nichtwohngebäude 1950–2000|No residencial 1950–2000|Non résidentiel 1950–2000",
  buildingClass_6:
    "2000年后非住宅|Non-residential after 2000|2000年以降の非住宅|Nichtwohngebäude nach 2000|No residencial después de 2000|Non résidentiel après 2000",
  vegetation_1: "裸土|Bare soil|裸地|Offener Boden|Suelo desnudo|Sol nu",
  vegetation_2:
    "农作物/混合农田|Crops / mixed farming|農作物・混合農地|Acker / Mischanbau|Cultivos mixtos|Cultures mixtes",
  vegetation_3: "矮草|Short grass|短い草|Kurzes Gras|Hierba baja|Herbe courte",
  vegetation_4:
    "常绿针叶植被|Evergreen needleleaf|常緑針葉|Immergrüne Nadelbäume|Coníferas perennes|Conifères persistants",
  vegetation_5:
    "落叶针叶植被|Deciduous needleleaf|落葉針葉|Laubabwerfende Nadelbäume|Coníferas caducas|Conifères caducs",
  vegetation_6:
    "常绿阔叶植被|Evergreen broadleaf|常緑広葉|Immergrüne Laubbäume|Hoja ancha perenne|Feuillus persistants",
  vegetation_7:
    "落叶阔叶植被|Deciduous broadleaf|落葉広葉|Laubabwerfende Laubbäume|Hoja ancha caduca|Feuillus caducs",
  vegetation_8: "高草|Tall grass|背の高い草|Hohes Gras|Hierba alta|Herbe haute",
  vegetation_9: "沙漠|Desert|砂漠|Wüste|Desierto|Désert",
  vegetation_10: "苔原|Tundra|ツンドラ|Tundra|Tundra|Toundra",
  vegetation_11:
    "灌溉农作物|Irrigated crops|灌漑農地|Bewässerter Acker|Cultivos irrigados|Cultures irriguées",
  vegetation_12: "半荒漠|Semidesert|半砂漠|Halbwüste|Semidesierto|Semi-désert",
  vegetation_13:
    "未实现|Not implemented|未実装|Nicht implementiert|No implementado|Non implémenté",
  vegetation_14:
    "沼泽/湿地|Bogs / marshes|沼沢地|Moore / Sümpfe|Pantanos|Marais",
  vegetation_15:
    "常绿灌木|Evergreen shrubs|常緑低木|Immergrüne Sträucher|Arbustos perennes|Arbustes persistants",
  vegetation_16:
    "落叶灌木|Deciduous shrubs|落葉低木|Laubabwerfende Sträucher|Arbustos caducos|Arbustes caducs",
  vegetation_17:
    "混合林地表|Mixed forest surface|混交林地表|Mischwaldboden|Superficie de bosque mixto|Surface de forêt mixte",
  vegetation_18:
    "间断林地表|Interrupted forest surface|疎林地表|Lichter Waldboden|Superficie de bosque discontinuo|Surface de forêt clairsemée",
});
Object.assign(rows, {
  heatUnitsUnsupported:
    "P3D 热通量为 dynamic 单位，请换算为 K m s⁻¹ 后导入|P3D heat flux uses dynamic units; convert to K m s⁻¹ before importing|熱流量を K m s⁻¹ に変換してから読み込んでください|Wärmefluss vor Import in K m s⁻¹ umrechnen|Convierte el flujo a K m s⁻¹ antes de importar|Convertissez le flux en K m s⁻¹ avant import",
  soilProfileUnsupported:
    "当前土壤面板支持8层均匀初值；此 P3D 的非均匀剖面需要手动保留在最终 P3D 中|The soil editor supports 8 uniform initial layers; retain a nonuniform profile manually in the final P3D|土壌エディターは8層均一初値をサポート。不均一分布は最終P3Dで保持してください|Bodeneditor unterstützt 8 einheitliche Anfangsschichten; ungleichmäßiges Profil im P3D behalten|Editor: 8 capas uniformes; conserva el perfil no uniforme en el P3D final|Éditeur : 8 couches uniformes ; conservez le profil non uniforme dans le P3D final",
  hintDraw:
    "拖出底面后，拖动金色手柄拉高 · Z 为底部高度 · 重叠区域无法放置|Drag a footprint, then pull the gold handle for height · Z sets the base · Occupied cells are blocked|底面を描き、金色ハンドルで高さ調整 · Zは下端 · 重複は不可|Grundfläche ziehen, dann goldenen Griff für Höhe · Z ist Unterkante · Keine Überlappung|Dibuja la base y estira el asa dorada · Z fija la base · Sin solapamientos|Tracer la base puis tirer la poignée dorée · Z fixe la base · Sans chevauchement",
});
Object.assign(rows, {
  voxelMaterials:
    "方格材质|Voxel materials|ボクセル材質|Voxel-Materialien|Materiales de vóxeles|Matériaux voxel",
  emissions:
    "排放动画|Emission animation|排出アニメーション|Emissionsanimation|Animación de emisión|Animation des émissions",
  emissionDemo:
    "排放示意 · 非模拟结果|Emission illustration · not simulation output|排出の模式表示 · 計算結果ではありません|Emissionsdarstellung · kein Simulationsergebnis|Emisión ilustrativa · no es una simulación|Émissions illustratives · hors simulation",
  emissionReduced:
    "系统减少动态效果已开启 · 动画已暂停|Reduced motion is enabled · animation paused|動きを減らす設定 · アニメーション停止中|Reduzierte Bewegung aktiv · Animation pausiert|Movimiento reducido · animación en pausa|Mouvements réduits · animation en pause",
});
Object.assign(rows, {
  materialLibrary:
    "材质库|Material library|マテリアルライブラリ|Materialbibliothek|Biblioteca de materiales|Bibliothèque de matériaux",
  allMaterials:
    "浏览全部材质|Browse all materials|すべての材質|Alle Materialien|Todos los materiales|Tous les matériaux",
  paletteHint:
    "选择材质后，在地面拖画。图案是显示细节，不会额外创建地形或障碍物。|Choose a material, then drag on the ground. Markings are visual details, not additional terrain or obstacles.|材質を選び、地面をドラッグ。模様は表示のみで地形や障害物を追加しません。|Material wählen, dann am Boden ziehen. Muster erzeugen keine zusätzliche Geometrie.|Elige un material y dibuja en el suelo. Los patrones no añaden terreno ni obstáculos.|Choisir un matériau puis tracer au sol. Les motifs ne créent ni terrain ni obstacles.",
  surfacePattern:
    "地面图案（仅显示）|Surface markings (display only)|地表模様（表示のみ）|Bodenmuster (nur Anzeige)|Patrón del suelo (visual)|Motif du sol (affichage)",
  pattern_auto:
    "跟随材料|Follow material|材質に合わせる|Nach Material|Según material|Selon matériau",
  pattern_plain:
    "无划线|No markings|ラインなし|Ohne Linien|Sin marcas|Sans marquage",
  pattern_road:
    "道路分道线|Road lanes|道路車線|Fahrbahnmarkierung|Carriles viales|Voies routières",
  pattern_track:
    "田径跑道|Running track|陸上トラック|Laufbahn|Pista de atletismo|Piste d’athlétisme",
  pattern_pitch:
    "球场线|Pitch markings|フィールドライン|Spielfeldlinien|Campo deportivo|Lignes de terrain",
  pattern_tennis:
    "网球场线|Tennis court|テニスコート|Tennisplatz|Pista de tenis|Court de tennis",
  buildingBasics:
    "建筑基础物理参数|Building fundamentals|建物の基本物理設定|Grundlegende Gebäudephysik|Parámetros físicos básicos|Paramètres physiques de base",
  buildingBase:
    "参数基底（未覆盖的参数）|Base type for remaining parameters|未指定パラメータの基準タイプ|Basistyp für übrige Parameter|Tipo base para otros parámetros|Type de base pour les autres paramètres",
  editBasics:
    "编辑基础参数与墙层|Edit envelope and wall layers|基本設定・壁層を編集|Hülle und Wandschichten bearbeiten|Editar envolvente y capas|Modifier enveloppe et couches",
  basicSolid:
    "使用基础实体初值|Use basic solid values|基本ソリッド初期値|Grundwerte für Vollkörper|Valores de sólido básico|Valeurs de solide simple",
  inheritEnvelope:
    "围护结构恢复类型默认|Use type envelope defaults|外皮をタイプ既定値に戻す|Hülle auf Typvorgaben zurücksetzen|Restaurar envolvente del tipo|Enveloppe selon le type",
  customEnvelope:
    "直接设置围护结构参数|Explicit envelope settings|外皮パラメータを直接設定|Explizite Hüllparameter|Envolvente personalizada|Paramètres d’enveloppe explicites",
  inheritNote:
    "建筑类型提供默认值；可使用基础实体，再逐项修改围护结构。|Building types provide defaults. Start with a basic solid to edit the envelope directly.|建物タイプは既定値です。基本ソリッドから外皮を直接編集できます。|Gebäudetypen liefern Vorgaben. Vollkörper wählen, um die Hülle direkt zu bearbeiten.|Los tipos aportan valores iniciales. Usa un sólido básico para editarlos.|Les types fournissent des valeurs initiales. Utiliser un solide simple pour les modifier.",
  envelopeIntro:
    "类型是参数预设，不是只能选择的外观。基础实体初值为无窗、无绿化的均质墙与屋顶；可调整为你的算例。|A type is a parameter preset. Basic solid starts with homogeneous walls and roof, without windows or greenery; adapt it to your case.|タイプはパラメータのプリセットです。基本ソリッドは窓・緑化のない均質壁と屋根。ケースに合わせて調整してください。|Ein Typ ist eine Parametervorlage. Der Grundkörper hat homogene Wände und Dach ohne Fenster oder Begrünung; anpassen.|El tipo es un preajuste. El sólido básico tiene paredes y techo homogéneos, sin ventanas ni vegetación; adáptalo.|Le type est un préréglage. Le solide simple a des murs et un toit homogènes sans fenêtres ni végétation ; à adapter.",
  roughnessSettings:
    "粗糙度：墙面与屋顶|Roughness: walls and roof|粗度：壁面・屋根|Rauigkeit: Wand und Dach|Rugosidad: pared y techo|Rugosité : murs et toit",
  window_fraction_wall:
    "墙面窗面积比例 / 0–1|Wall window fraction / 0–1|壁面の窓割合 / 0–1|Fensteranteil Wand / 0–1|Fracción de ventanas en pared / 0–1|Fraction de fenêtres du mur / 0–1",
  window_fraction_roof:
    "屋顶窗面积比例 / 0–1|Roof window fraction / 0–1|屋根の窓割合 / 0–1|Fensteranteil Dach / 0–1|Fracción de ventanas en techo / 0–1|Fraction de fenêtres du toit / 0–1",
  window_transmissivity_wall:
    "墙面窗透射率 / 0–1|Wall window transmissivity / 0–1|壁面窓の透過率 / 0–1|Transmission Wandfenster / 0–1|Transmitancia de ventanas de pared / 0–1|Transmissivité des fenêtres murales / 0–1",
  window_transmissivity_roof:
    "屋顶窗透射率 / 0–1|Roof window transmissivity / 0–1|天窓の透過率 / 0–1|Transmission Dachfenster / 0–1|Transmitancia de ventanas del techo / 0–1|Transmissivité des fenêtres du toit / 0–1",
  window_emissivity:
    "窗面发射率 / 0–1|Window emissivity / 0–1|窓面の放射率 / 0–1|Fensteremissionsgrad / 0–1|Emisividad de ventana / 0–1|Émissivité des fenêtres / 0–1",
  wallLayers:
    "墙体四层|Four wall layers|壁の4層|Vier Wandschichten|Cuatro capas de pared|Quatre couches de mur",
  roofLayers:
    "屋顶四层|Four roof layers|屋根の4層|Vier Dachschichten|Cuatro capas de techo|Quatre couches de toit",
  layer: "层|Layer|層|Schicht|Capa|Couche",
  layerThickness: "厚度|Thickness|厚さ|Dicke|Espesor|Épaisseur",
  conductivity:
    "导热率|Conductivity|熱伝導率|Wärmeleitfähigkeit|Conductividad|Conductivité",
  heatCapacity:
    "体积热容量|Volumetric heat capacity|体積熱容量|Volumetrische Wärmekapazität|Capacidad térmica volumétrica|Capacité thermique volumique",
  layerHint:
    "第1层在室外侧，第4层在室内侧。墙面和屋顶分别设置，参数写入 static driver；绿色表面比例设为0。|Layer 1 is outdoors; layer 4 is indoors. Walls and roof are separate. Values are exported to the static driver; green fractions are zero.|第1層は室外側、第4層は室内側。壁と屋根は別設定。static driverに出力し緑化割合は0。|Schicht 1 außen, 4 innen. Wand und Dach getrennt. Export im Static Driver; Grünanteile sind 0.|Capa 1 exterior, 4 interior. Pared y techo separados. Se exporta al static driver; fracción verde 0.|Couche 1 extérieure, 4 intérieure. Mur et toit séparés. Export dans le static driver ; fractions végétales nulles.",
  groupNote:
    "同一建筑 group 的积木共享物理参数；修改会同步到整组。|Blocks in the same building group share physical parameters; edits apply to the group.|同じ建物groupのブロックに物理設定を共有します。|Blöcke derselben Gebäudegruppe teilen physikalische Parameter.|Los bloques del mismo grupo comparten parámetros físicos.|Les blocs du même groupe partagent les paramètres physiques.",
  invalidEnvelope:
    "围护结构参数无效：比例须在0–1，四层厚度、导热率和热容量须为正数。|Invalid envelope: fractions must be 0–1; all four layers need positive thickness, conductivity and heat capacity.|外皮設定が無効：割合0–1、4層の厚さ・伝導率・熱容量は正の数。|Ungültige Hülle: Anteile 0–1; Dicke, Leitfähigkeit und Wärmekapazität aller vier Schichten positiv.|Envolvente inválida: fracciones 0–1 y propiedades positivas en las cuatro capas.|Enveloppe invalide : fractions 0–1 et propriétés positives pour les quatre couches.",
  resizeAxes:
    "拉伸方向|Resize axis|サイズ変更軸|Skalierungsachse|Eje de tamaño|Axe de dimension",
  handleHint:
    "红色X · 蓝色Y · 金色Z，按格吸附|Red X · blue Y · gold Z; grid snapped|赤X・青Y・金Z、格子にスナップ|Rot X · Blau Y · Gold Z; Rasterfang|X rojo · Y azul · Z dorado; ajuste a rejilla|X rouge · Y bleu · Z doré ; alignement grille",
  heightEdit:
    "拉伸积木|Resize block|ブロック寸法|Blockgröße|Tamaño del bloque|Dimension du bloc",
  hintHeight:
    "拖动 X/Y/Z 手柄拉伸；也可先选方向，再拖动物体。相邻面保持固定，按网格吸附。|Drag an X/Y/Z handle, or select an axis and drag the block. The opposite face stays fixed; sizes snap to the grid.|X/Y/Zハンドル、または軸を選んでブロックをドラッグ。反対面は固定、格子にスナップ。|X/Y/Z-Griff ziehen oder Achse wählen und Block ziehen. Gegenfläche bleibt fest; Rasterfang.|Arrastra un asa X/Y/Z, o elige eje y arrastra el bloque. Cara opuesta fija; ajuste a rejilla.|Tirer une poignée X/Y/Z, ou choisir un axe et tirer le bloc. Face opposée fixe ; grille respectée.",
  preferences:
    "偏好设置|Preferences|環境設定|Einstellungen|Preferencias|Préférences",
  introTagline:
    "把科学，搭成一座城市。|Build a city. Explore the science.|科学を、街のかたちに。|Eine Stadt bauen. Wissenschaft entdecken.|Construye una ciudad. Explora la ciencia.|Construire une ville. Explorer la science.",
  skipIntro:
    "进入工作室|Enter studio|スタジオへ|Studio öffnen|Entrar al estudio|Entrer dans le studio",
  introSetting:
    "启动时播放积木动画|Play block animation on launch|起動時にブロック動画を再生|Blockanimation beim Start|Animación al iniciar|Animation au démarrage",
  replayIntro:
    "重播启动动画|Replay intro|起動アニメを再生|Intro erneut abspielen|Repetir introducción|Rejouer l’introduction",
  shortcuts: "快捷操作|Shortcuts|ショートカット|Tastenkürzel|Atajos|Raccourcis",
  focusSelection:
    "聚焦选中对象|Focus selection|選択対象にフォーカス|Auswahl fokussieren|Centrar selección|Centrer la sélection",
  axisShortcut:
    "选择拉伸轴|Choose resize axis|寸法変更軸を選択|Skalierungsachse wählen|Elegir eje de tamaño|Choisir l’axe de dimension",
  searchObjects:
    "搜索名称或编号…|Search name or ID…|名前・IDで検索…|Name oder ID suchen…|Buscar nombre o ID…|Rechercher nom ou ID…",
  displayOnly:
    "材质图案、动画和相机仅影响显示。科研输入以导出的网格和物理参数为准。|Markings, animation and camera affect display only. Research inputs use exported grids and physical parameters.|模様・動画・カメラは表示のみ。計算入力は出力格子と物理設定です。|Muster, Animation und Kamera betreffen nur die Anzeige. Modelle nutzen exportierte Gitter und Parameter.|Patrones, animación y cámara son visuales. El modelo usa mallas y parámetros exportados.|Motifs, animation et caméra sont visuels. Le modèle utilise la grille et les paramètres exportés.",
});

Object.assign(rows, {
  newerScene:
    "场景格式较新或版本无效，请使用匹配的软件版本|Scene format is newer or invalid; use a matching editor version|シーン形式が新しいか無効です。対応するバージョンを使用してください|Szenenformat neuer oder ungültig; passende Version verwenden|Formato de escena nuevo o inválido; usa una versión compatible|Format de scène plus récent ou invalide ; utiliser une version compatible",
});
Object.assign(rows, {
  newScene: "新建|New|新規|Neu|Nuevo|Nouveau",
  sceneGallery:
    "场景展厅|Scene gallery|シーン展示室|Szenengalerie|Galería de escenas|Galerie de scènes",
  sceneCheck:
    "场景检查|Scene check|シーン確認|Szenenprüfung|Revisar escena|Vérifier la scène",
  inspect:
    "检查网格|Inspect cell|セルを調べる|Zelle prüfen|Inspeccionar celda|Inspecter la cellule",
  details:
    "网格与对象详情|Cell & object details|セルと対象の詳細|Zell- und Objektdetails|Detalles de celda y objeto|Détails de cellule et objet",
  editParameters:
    "编辑参数|Edit parameters|パラメータ編集|Parameter bearbeiten|Editar parámetros|Modifier les paramètres",
  emptyCanvasTitle:
    "从一块积木开始|Start with one block|ひとつのブロックから|Mit einem Block beginnen|Empieza con un bloque|Commencez par un bloc",
  emptyCanvasHint:
    "选择建筑、冠层或污染源开始绘制，也可以打开场景展厅。|Choose a building, canopy or source tool, or open the scene gallery.|建物・樹冠・排出源を選ぶか、展示室を開いてください。|Gebäude, Vegetation oder Quelle wählen oder Galerie öffnen.|Elige edificios, vegetación o fuentes, o abre la galería.|Choisissez bâtiments, végétation ou sources, ou ouvrez la galerie.",
  groundBoundary:
    "地表边界样本（k=0），不是有厚度的体素|Ground boundary sample (k=0), not a volume voxel|地表境界サンプル（k=0）、体積セルではありません|Bodenrandwert (k=0), keine Volumenzelle|Muestra del límite del suelo (k=0), sin volumen|Échantillon de frontière au sol (k=0), sans volume",
  volumeCell:
    "三维体素；索引从0开始|3D voxel; indices start at zero|3Dセル・添字は0から|3D-Voxel; Indizes beginnen bei null|Vóxel 3D; índices desde cero|Voxel 3D ; indices à partir de zéro",
  cellInput:
    "该格导出值|Exported cell values|セルの出力値|Exportierte Zellwerte|Valores exportados|Valeurs exportées",
  nullMeansMissing:
    "null 表示缺测或未赋值；0 是实际零值。|null means missing or unset; 0 is an actual zero.|nullは欠損・未設定、0は実際のゼロです。|null bedeutet fehlend; 0 ist ein echter Nullwert.|null indica ausencia; 0 es un valor real.|null signifie absent ; 0 est une valeur réelle.",
  inspectHint:
    "点击可见方格查看；“检查网格”工具不会移动对象。空处按当前工作平面取样。|Click a visible cell. Inspect does not move objects; empty space is sampled at the work plane.|セルをクリック。検査では移動せず、空間は作業平面で採取します。|Sichtbare Zelle anklicken. Prüfen bewegt nichts; freier Raum wird an der Arbeitsebene erfasst.|Pulsa una celda. Inspeccionar no mueve objetos; el espacio vacío usa el plano de trabajo.|Cliquez sur une cellule. Inspection ne déplace rien ; espace vide échantillonné au plan de travail.",
  formulas:
    "派生量与公式|Derived values & formulas|派生量と数式|Abgeleitete Werte und Formeln|Valores y fórmulas|Valeurs dérivées et formules",
  footprintArea:
    "底面面积|Footprint area|底面積|Grundfläche|Área de base|Emprise au sol",
  blockVolume:
    "几何体积|Geometric volume|幾何体積|Geometrisches Volumen|Volumen geométrico|Volume géométrique",
  integratedLai:
    "垂直积分 LAI|Integrated LAI|鉛直積分 LAI|Integrierter LAI|LAI integrado|LAI intégré",
  sourceCellCount:
    "排放格数量|Emitting cells|排出セル数|Emittierende Zellen|Celdas emisoras|Cellules émettrices",
  emittingArea:
    "排放面积|Emitting area|排出面積|Emissionsfläche|Área emisora|Surface émettrice",
  integratedSource:
    "面积积分源强|Area-integrated source|面積積分排出量|Flächenintegrierte Quelle|Fuente integrada en área|Source intégrée sur la surface",
  wallResistance:
    "实体墙层热阻|Opaque wall resistance|壁体層の熱抵抗|Wandschicht-Widerstand|Resistencia de capas de pared|Résistance des couches de mur",
  roofResistance:
    "实体屋顶层热阻|Opaque roof resistance|屋根層の熱抵抗|Dachschicht-Widerstand|Resistencia de capas de techo|Résistance des couches de toit",
  wallCapacity:
    "墙层面热容量|Wall areal heat capacity|壁の面積熱容量|Flächenwärmekapazität der Wand|Capacidad térmica areal de pared|Capacité thermique surfacique du mur",
  roofCapacity:
    "屋顶面热容量|Roof areal heat capacity|屋根の面積熱容量|Flächenwärmekapazität des Dachs|Capacidad térmica areal de techo|Capacité thermique surfacique du toit",
  layerFormulaNote:
    "仅实体材料层，不含表面换热阻、窗户或整栋动态能量平衡。|Opaque layers only; excludes air films, windows and whole-building dynamic energy balance.|実体層のみ。表面抵抗・窓・建物全体の動的熱収支を含みません。|Nur massive Schichten; ohne Luftfilme, Fenster und dynamische Gesamtbilanz.|Solo capas opacas; excluye películas de aire, ventanas y balance dinámico completo.|Couches opaques seules ; hors films d’air, fenêtres et bilan dynamique global.",
  sourceIntegralNote:
    "气体的 ppm m³/s 是被动标量通量的面积积分，不是 kg/s；未使用密度或摩尔质量换算。|Gas ppm m³/s is an area integral of passive-scalar flux, not kg/s; no density or molar-mass conversion.|気体のppm m³/sは受動スカラー束の面積積分で、kg/sではありません。|ppm m³/s ist das Flächenintegral des Skalarflusses, keine Massenrate in kg/s.|ppm m³/s integra el flujo escalar; no es kg/s ni aplica densidad o masa molar.|ppm m³/s intègre le flux scalaire ; ce n’est pas kg/s, sans conversion de masse.",
  allObjectParameters:
    "全部对象参数|All object parameters|対象の全パラメータ|Alle Objektparameter|Todos los parámetros|Tous les paramètres de l’objet",
  allRunParameters:
    "运行参数与污染物|Run parameters & scalar|実行設定とスカラー|Laufparameter und Skalar|Parámetros de ejecución y escalar|Paramètres d’exécution et scalaire",
  gridFormula:
    "网格公式与计算域|Grid formulas & domain|格子式と計算領域|Gitterformeln und Gebiet|Fórmulas de malla y dominio|Formules de grille et domaine",
  gridIndexNote:
    "x/y为格心，z使用PALM错列高度；k=0是地面边界。|x/y are cell centres; z uses PALM staggered heights. k=0 is the ground boundary.|x/yはセル中心、zはPALMのずれ格子高さ。k=0は地表境界。|x/y sind Zellmitten; z nutzt PALM-Versatzhöhen. k=0 ist die Bodengrenze.|x/y son centros; z usa alturas escalonadas PALM. k=0 es el suelo.|x/y sont les centres ; z suit les hauteurs décalées PALM. k=0 est le sol.",
  inputScope:
    "汇总编辑器中已设置的参数；PALM类型内部默认值没有在这里展开。公式结果不是流场、温度或浓度预测。|Shows editor inputs, not resolved PALM type defaults. Derived values are not flow, temperature or concentration predictions.|編集入力を表示し、PALM型の内部既定値は展開しません。流れ・温度・濃度の予測ではありません。|Zeigt Editor-Eingaben, keine aufgelösten PALM-Typvorgaben oder Ergebnisprognosen.|Muestra entradas, no valores internos PALM ni predicciones de flujo, temperatura o concentración.|Affiche les entrées, sans valeurs internes PALM ni prévisions de flux, température ou concentration.",
  exportDetails:
    "导出详情 JSON|Export details JSON|詳細JSONを出力|Details als JSON|Exportar detalles JSON|Exporter les détails JSON",
  presentation:
    "展示模式|Presentation|展示モード|Präsentation|Presentación|Présentation",
  saveImage:
    "导出图片|Save image|画像出力|Bild speichern|Guardar imagen|Enregistrer l’image",
  captureNote:
    "输入场景示意 · 非模拟结果|Input scene illustration · not simulation results|入力シーン図・計算結果ではありません|Eingabeszenenbild · keine Simulationsergebnisse|Escena de entrada · no resultados|Scène d’entrée · pas des résultats",
  galleryNote:
    "按真实城市布局设计的理想化示例，非实地测绘。载入后可自由修改；地理和运行参数是示例初值，尚未运行PALM。|Idealized city-inspired examples, not surveyed sites. Editable; geographic and run settings are initial examples, not PALM-validated cases.|都市を参考にした理想化例で、実測ではありません。設定は例示でPALM未検証です。|Idealisierte Stadtbeispiele, keine Vermessung. Geografie und Laufwerte sind unvalidierte Startwerte.|Ejemplos urbanos idealizados, no levantamientos. Editables; ajustes iniciales sin validar en PALM.|Exemples urbains idéalisés, sans relevé. Modifiables ; paramètres initiaux non validés dans PALM.",
  riversideTitle:
    "滨水科研街区|Riverside research quarter|水辺の研究街区|Forschungsquartier am Fluss|Barrio científico ribereño|Quartier scientifique riverain",
  riversideDescription:
    "河道、步道、塔楼、跑道、网球场、冠层与交通源。|River, promenade, towers, track, tennis, canopy and traffic sources.|川・遊歩道・研究塔・運動場・樹冠・交通排出。|Fluss, Promenade, Türme, Sportflächen, Vegetation und Quellen.|Río, paseo, torres, pistas, vegetación y fuentes de tráfico.|Rivière, promenade, tours, terrains, végétation et trafic.",
  campusTitle:
    "花园校园与空中步廊|Garden campus & skywalk|庭園キャンパスと空中歩廊|Gartencampus und Skywalk|Campus jardín y pasarela|Campus jardin et passerelle",
  campusDescription:
    "阶梯实验楼、架空连廊、体育场、生态园与景观水池。|Stepped laboratories, elevated walkway, sports grounds, ecology garden and pool.|段状研究棟・空中歩廊・運動場・生態園・池。|Gestufte Labore, Hochweg, Sportanlagen, Garten und Wasserbecken.|Laboratorios escalonados, pasarela elevada, deportes, jardín y estanque.|Laboratoires en gradins, passerelle, sports, jardin et bassin.",
  terracesTitle:
    "台阶街谷与绿色大道|Terraced urban boulevard|段状街谷と緑の大通り|Terrassenquartier und Boulevard|Bulevar urbano escalonado|Boulevard urbain en gradins",
  terracesDescription:
    "错落楼群、双向街道、社区广场、植被带与多条CO源。|Stepped blocks, intersecting streets, community plazas, green strips and CO sources.|段状街区・交差道路・広場・緑地・CO排出源。|Gestufte Bauten, Straßenkreuzungen, Plätze, Grünstreifen und CO-Quellen.|Bloques escalonados, calles, plazas, franjas verdes y fuentes de CO.|Bâtiments en gradins, rues, places, bandes vertes et sources CO.",
  openScene:
    "载入场景|Open scene|シーンを開く|Szene öffnen|Abrir escena|Ouvrir la scène",
  geometryCheckPassed:
    "参数、范围和占用规则检查通过|Parameters, bounds and occupancy rules passed|設定・範囲・占有ルールに適合|Parameter, Grenzen und Belegung geprüft|Parámetros, límites y ocupación correctos|Paramètres, limites et occupation vérifiés",
  gridSamples:
    "三维网格样本数|3D grid samples|3D格子サンプル数|3D-Gitterpunkte|Muestras 3D|Échantillons 3D",
  checkScope:
    "检查输入合法性；不证明网格独立性、求解稳定性或边界条件的物理适用性。|Checks input validity, not grid independence, solver stability or physical suitability of boundaries.|入力の妥当性のみ。格子独立性・安定性・境界の物理適合性は保証しません。|Prüft Eingaben, nicht Gitterunabhängigkeit, Stabilität oder physikalische Randbedingungen.|Revisa entradas, no independencia de malla, estabilidad ni validez física de contornos.|Vérifie les entrées, pas l’indépendance du maillage, la stabilité ou les conditions physiques.",
  thinBuildingNote:
    "存在横向不足3格的建筑，仅提示几何分辨率；请按研究目标开展网格检验。|Some buildings are fewer than 3 cells wide; review resolution for your study.|幅3セル未満の建物があります。研究目的に応じて格子を検討してください。|Einige Bauten sind unter 3 Zellen breit; Auflösung prüfen.|Hay edificios de menos de 3 celdas de ancho; revisa la resolución.|Certains bâtiments font moins de 3 cellules de large ; vérifier la résolution.",
  handleHint:
    "X/Y 两端都可拉；对面固定，按格吸附|Drag either X/Y end; opposite face stays fixed; grid snap|X/Yの両端をドラッグ。反対面は固定、格子に吸着|Beide X/Y-Enden ziehen; Gegenseite fix, Gitterfang|Arrastra ambos extremos X/Y; cara opuesta fija|Tirez chaque extrémité X/Y ; face opposée fixe",
});
Object.assign(rows, {
  relatedCellObjects:
    "同格的地表与排放参数|Ground and source in this cell|同セルの地表と排出源|Boden und Quelle dieser Zelle|Suelo y fuente de esta celda|Sol et source de cette cellule",
  legacySource:
    "旧版斜线按完整格子保留；重新绘制时自动锁定X/Y|Legacy diagonal kept as full cells; redrawing locks to X/Y|旧斜線は完全セルで保持。再描画はX/Y固定|Alte Diagonale als Zellen erhalten; Neuzeichnen sperrt X/Y|Diagonal antigua en celdas; al redibujar se fija X/Y|Ancienne diagonale en cellules ; nouveau tracé aligné X/Y",
});
Object.assign(rows, {
  sections:
    "网格剖面|Grid sections|格子断面|Gitterschnitte|Cortes de malla|Coupes du maillage",
  researchMetrics:
    "建模统计|Scene analytics|モデル統計|Szenenstatistik|Estadísticas del modelo|Statistiques du modèle",
  layoutArray:
    "阵列复制|Layout array|配列コピー|Anordnung kopieren|Copiar en matriz|Copier en réseau",
  recoverDraft:
    "恢复草稿|Recover draft|下書き復元|Entwurf wiederherstellen|Recuperar borrador|Récupérer le brouillon",
  restoreDraft:
    "载入此草稿|Load this draft|この下書きを開く|Diesen Entwurf laden|Cargar este borrador|Charger ce brouillon",
  autoSaveOn:
    "修改后自动保存草稿|Draft saved after edits|変更後に下書きを保存|Entwurf nach Änderungen speichern|Borrador tras cada cambio|Brouillon après modification",
  draftSaved:
    "草稿已保存|Draft saved|下書きを保存しました|Entwurf gespeichert|Borrador guardado|Brouillon enregistré",
  draftFailed:
    "草稿保存失败，请手动保存 JSON|Draft save failed; save JSON manually|下書き保存に失敗。JSONを保存してください|Entwurf fehlgeschlagen; JSON manuell speichern|Error del borrador; guarda JSON manualmente|Échec du brouillon ; enregistrer le JSON",
  noDraft:
    "此账号还没有恢复草稿|No recovery draft for this account|このアカウントに下書きはありません|Kein Entwurf für dieses Konto|No hay borrador de esta cuenta|Aucun brouillon pour ce compte",
  recoveryNote:
    "恢复后仍可撤销。草稿保存模型参数，不包含图片底图；仍建议手动保存工程JSON。|Recovery can be undone. Drafts store model parameters, not background images; also save a project JSON.|復元は取り消せます。下書きはモデル設定のみ。背景画像は含みません。JSONも保存してください。|Wiederherstellung ist umkehrbar. Entwürfe enthalten Modellparameter ohne Hintergrundbilder; JSON zusätzlich speichern.|La recuperación se puede deshacer. Guarda parámetros, sin imagen de fondo; guarda también el JSON.|Restauration annulable. Paramètres sans image de fond ; enregistrer aussi le projet JSON.",
  air: "空气／未分类|Air / unclassified|空気／未分類|Luft / unklassifiziert|Aire / sin clasificar|Air / non classé",
  layerIndex:
    "层索引|Layer index|層番号|Schichtindex|Índice de capa|Indice de couche",
  sectionClick:
    "点击剖面中的格子，查看其坐标、实体与LAD等实际输入值。|Click a cell for coordinates, occupancy and LAD input values.|セルをクリックし、座標・占有・LAD入力値を確認。|Zelle für Koordinaten, Belegung und LAD anklicken.|Pulsa una celda para ver coordenadas, ocupación y LAD.|Cliquer une cellule pour ses coordonnées, son occupation et son LAD.",
  sectionNote:
    "剖面来自static栅格化数组。坐标轴标注索引；k=0为无厚度的地表边界，以一行显示。细网格会稀疏显示格线，仍可逐格取样。|Sections use static raster arrays. Axes show indices; k=0 is a zero-thickness boundary displayed as one row. Fine grid lines are thinned, but every cell can be sampled.|static配列による断面。軸は番号。k=0は厚さ0の境界を1行で表示。細かい格線は間引いても全セルを選択可能。|Schnitte aus Static-Rasterdaten. Achsen zeigen Indizes; k=0 ist eine Randzeile ohne Dicke. Feine Linien werden ausgedünnt, alle Zellen bleiben wählbar.|Cortes de matrices static. Ejes en índices; k=0 es un contorno sin espesor, mostrado como una fila. Se reducen líneas finas, no las celdas seleccionables.|Coupes des tableaux static. Axes en indices ; k=0 est une limite sans épaisseur affichée sur une ligne. Traits fins espacés, cellules toutes sélectionnables.",
  sectionBoundary:
    "k=0：地表边界样本，不计入体积|k=0: ground boundary; excluded from volume|k=0：地表境界、体積には含まれません|k=0: Bodenrand, ohne Volumen|k=0: contorno del suelo, sin volumen|k=0 : limite au sol, sans volume",
  sectionSelected:
    "右侧详情已同步，关闭剖面后可编辑此对象。|Inspector updated; close the section to edit this object.|詳細を更新。断面を閉じて編集できます。|Details aktualisiert; Schnitt schließen zum Bearbeiten.|Detalles actualizados; cierra el corte para editar.|Détails actualisés ; fermer la coupe pour modifier.",
  saveSection:
    "导出剖面数据|Export section data|断面データ出力|Schnittdaten exportieren|Exportar datos del corte|Exporter les données de coupe",
  planFraction:
    "建筑投影覆盖率|Building plan fraction|建物投影面積率|Gebäudegrundflächenanteil|Fracción proyectada de edificios|Fraction projetée des bâtiments",
  meanBuildingTop:
    "投影区平均顶部高度|Mean column top|平均柱上端高さ|Mittlere Säulenoberkante|Altura media por columna|Hauteur moyenne par colonne",
  voxelVolume:
    "建筑体素体积|Building voxel volume|建物ボクセル体積|Gebäudevoxelvolumen|Volumen de vóxeles sólidos|Volume des voxels bâtis",
  domainLai:
    "全域平均叶面积指数|Domain leaf area index|領域平均葉面積指数|Blattflächenindex im Gebiet|Índice foliar del dominio|Indice foliaire du domaine",
  integratedSource:
    "面积积分排放通量|Area-integrated source flux|面積積分排出フラックス|Flächenintegrierter Quellfluss|Flujo de emisión integrado|Flux de source intégré",
  metricsIntro:
    "从当前网格输入计算，便于比较不同城市布局。|Computed from the current grid inputs to compare city layouts.|現在の格子入力から計算し、都市配置を比較。|Aus aktuellen Gittereingaben zum Vergleich von Stadtlayouts.|Calculado con la malla actual para comparar diseños urbanos.|Calculé sur le maillage actuel pour comparer les configurations.",
  metricsNote:
    "建筑投影含架空结构，顶部高度取每列最高建筑。叶面积使用LAD格心求和，与连续剖面积分可能不同。面积统计中的地表仅计显式绘制分类；这些是输入统计，不是流场或浓度结果。|Building projections include elevated structures and use the highest top per column. Leaf area sums sampled LAD and may differ from continuous integration. Ground areas count explicit classifications only. These are input metrics, not flow or concentration results.|架空構造を含み、各柱の最高建物を使用。葉面積はLAD格子値の総和で連続積分とは異なる場合があります。地表面積は明示分類のみ。流れや濃度の結果ではありません。|Projektion umfasst Hochbauten und höchste Oberkante je Säule. Blattfläche summiert LAD-Stützwerte; Abweichung vom Integral möglich. Bodenflächen nur explizit klassifiziert. Keine Strömungs- oder Konzentrationsergebnisse.|Proyección incluye estructuras elevadas y la máxima altura por columna. Área foliar suma LAD muestreado; puede diferir de la integral. Suelo solo explícitamente clasificado. No son resultados de flujo o concentración.|Projection incluant les structures surélevées et le sommet maximal par colonne. Surface foliaire par somme du LAD échantillonné, parfois différente de l’intégrale. Sol uniquement classé explicitement. Aucun résultat de vent ou concentration.",
  groundAreas:
    "已绘制地表面积|Drawn ground areas|描画した地表面積|Gezeichnete Bodenflächen|Superficies dibujadas|Surfaces au sol dessinées",
  coreMemory:
    "主要栅格数组存储量|Core raster storage|主要配列の容量|Speicher der Kernraster|Tamaño de matrices principales|Taille des tableaux principaux",
  memoryNote:
    "不包含辅助数组、导出缓冲、界面和撤销记录，也不是PALM运行内存估计。|Excludes auxiliary arrays, export buffers, UI and undo history; not PALM runtime memory.|補助配列・出力バッファ・UI・履歴を含みません。PALM実行メモリではありません。|Ohne Hilfsarrays, Exportpuffer, UI und Verlauf; kein PALM-Laufzeitbedarf.|Excluye matrices auxiliares, búferes, interfaz e historial; no estima memoria de PALM.|Hors tableaux auxiliaires, tampons, interface et historique ; pas la mémoire de PALM.",
  saveCsv:
    "导出统计 CSV|Export metrics CSV|統計CSV出力|Statistik-CSV exportieren|Exportar CSV estadístico|Exporter le CSV statistique",
  arrayColumns:
    "X方向数量（含原件）|X count (including original)|X個数（元を含む）|X-Anzahl (inkl. Original)|Cantidad X (incluye original)|Nombre X (original inclus)",
  arrayRows:
    "Y方向数量（含原件）|Y count (including original)|Y個数（元を含む）|Y-Anzahl (inkl. Original)|Cantidad Y (incluye original)|Nombre Y (original inclus)",
  arrayStepX:
    "X重复间距 / m|X repeat spacing / m|X繰り返し間隔 / m|X-Wiederholabstand / m|Separación X / m|Espacement X / m",
  arrayStepY:
    "Y重复间距 / m|Y repeat spacing / m|Y繰り返し間隔 / m|Y-Wiederholabstand / m|Separación Y / m|Espacement Y / m",
  arrayGroup:
    "复制同组全部建筑块|Copy all building blocks in the group|同じグループの建物全体をコピー|Alle Baublöcke der Gruppe kopieren|Copiar todos los bloques del grupo|Copier tous les blocs du groupe",
  arrayNote:
    "重复间距是对应原点之间的位移，允许负数；必须为网格间距的整数倍。新增建筑使用独立组号，保留材料和LAD参数。最多100个阵列单元，一次应用可一次撤销。|Spacing is displacement between origins, allows negatives and must be a grid multiple. Copies retain materials and LAD; buildings get independent group IDs. Up to 100 array instances, one undo step.|間隔は原点間の移動量。負値可、格子間隔の整数倍。材料とLADを保持し建物に独立グループを付与。最大100配置、1回で取消。|Abstand zwischen Ursprüngen, negativ erlaubt, als Gittervielfaches. Material und LAD bleiben erhalten, Gebäude erhalten eigene Gruppen. Maximal 100 Instanzen, ein Rückgängig-Schritt.|Desplazamiento entre orígenes, admite negativos y múltiplos de malla. Conserva material y LAD, con grupos independientes. Hasta 100 instancias, un paso de deshacer.|Déplacement entre origines, négatif permis et multiple du pas. Matériaux et LAD conservés, groupes indépendants. Jusqu’à 100 instances, annulation en une fois.",
  arrayReady:
    "检查通过，点击应用后添加|Valid preview; Apply to add|検査済み。適用で追加|Vorschau gültig; Anwenden zum Hinzufügen|Vista válida; aplica para añadir|Aperçu valide ; appliquer pour ajouter",
  arrayCount:
    "阵列总数量必须为2至100的整数|Array count must be an integer from 2 to 100|配列数は2〜100の整数|Anzahl muss ganzzahlig von 2 bis 100 sein|Cantidad entera entre 2 y 100|Nombre entier entre 2 et 100",
  arraySnap:
    "重复间距必须与dx/dy对齐|Repeat spacing must align with dx/dy|間隔をdx/dyに合わせてください|Abstand muss zu dx/dy passen|Separación alineada con dx/dy|Espacement aligné sur dx/dy",
  arraySpacing:
    "有多个副本的方向，重复间距不能为0|Repeated directions require nonzero spacing|繰り返す方向の間隔は0不可|Wiederholrichtung benötigt Abstand ungleich 0|La dirección repetida necesita separación distinta de 0|La direction répétée nécessite un espacement non nul",
  selectFirst:
    "请先选中一个对象|Select an object first|先に対象を選択|Zuerst ein Objekt auswählen|Primero selecciona un objeto|Sélectionner d’abord un objet",
});
Object.assign(rows, {
  sectionFit:
    "聚焦建模高度（JSON仍导出全部层）|Fit model height (JSON exports all layers)|モデル高さに合わせる（JSONは全層）|Modellhöhe einpassen (JSON mit allen Schichten)|Ajustar altura (JSON incluye todas las capas)|Ajuster la hauteur (JSON contient toutes les couches)",
});
Object.assign(rows, {
  chemistrySettings: "化学设置|Chemistry settings|化学設定|Chemie-Einstellungen|Ajustes de química|Réglages chimiques",
  chemistryExportReview: "化学模式导出建筑和冠层静态输入，排放写入独立的 emis_generic 文件。请使用“导出整套算例”保存全部化学文件。|Chemistry exports static geometry and separate emis_generic emissions. Use complete case export for all chemistry files.|化学モードは静的形状とemis_generic排出を別々に出力します。全化学ファイルは一式出力で保存します。|Chemie exportiert statische Geometrie und getrennte emis_generic-Emissionen. Für alle Dateien den vollständigen Export verwenden.|La química exporta geometría y emisiones emis_generic separadas. Usa la exportación completa.|La chimie exporte la géométrie et les émissions emis_generic séparément. Utilisez l’export complet.",
  chemistryMode: "污染物计算方式|Pollutant mode|汚染物質モード|Schadstoffmodus|Modo de contaminantes|Mode des polluants",
  chemistryIntro: "选择计算方式，再填写初始浓度和需要输出的污染物。|Choose a mode, then set initial concentrations and output species.|モードを選び、初期濃度と出力種を設定します。|Modus wählen, dann Anfangskonzentrationen und Ausgabestoffe festlegen.|Elige el modo, las concentraciones iniciales y las especies de salida.|Choisissez le mode, les concentrations initiales et les espèces de sortie.",
  chemistryPassive: "单被动标量（不反应）|Single passive scalar (no reactions)|単一受動スカラー（反応なし）|Ein passiver Skalar (ohne Reaktionen)|Un escalar pasivo (sin reacciones)|Un scalaire passif (sans réactions)",
  chemistryPhstatp: "NO–NO₂–O₃ 化学（phstatp）|NO–NO₂–O₃ chemistry (phstatp)|NO–NO₂–O₃ 化学（phstatp）|NO–NO₂–O₃-Chemie (phstatp)|Química NO–NO₂–O₃ (phstatp)|Chimie NO–NO₂–O₃ (phstatp)",
  chemistryActive: "已启用化学配置。热力设置使用 neutral=false。|Chemistry is enabled with neutral=false.|化学を有効化しました。neutral=falseを使用します。|Chemie aktiviert mit neutral=false.|Química activada con neutral=false.|Chimie activée avec neutral=false.",
  chemistryPassiveNote: "当前使用原有单标量设置。下面的化学配置会保留，启用化学后才参与导出。|The current mode uses the original passive scalar. Chemistry settings below are retained until chemistry is enabled.|現在は受動スカラーを使用します。下の化学設定は保持し、有効化後に出力へ使用します。|Aktuell gilt der passive Skalar. Chemiewerte bleiben gespeichert und werden erst nach Aktivierung exportiert.|Se usa el escalar pasivo. Los ajustes químicos se conservan y se exportan al activar la química.|Le scalaire passif est utilisé. Les réglages chimiques sont conservés pour leur activation.",
  chemistryOutput: "输出物种|Output species|出力する化学種|Ausgabestoffe|Especies de salida|Espèces de sortie",
  chemistryInitial: "初始浓度|Initial concentration|初期濃度|Anfangskonzentration|Concentración inicial|Concentration initiale",
  chemistrySpeciesNote: "至少选择一个输出物种。NO、NO₂和O₃始终一起参与完整反应机制；取消勾选只关闭该物种的输出。|Choose at least one output species. NO, NO₂ and O₃ remain in the full mechanism; unchecking only removes an output.|出力種を1つ以上選びます。NO、NO₂、O₃は機構に残り、解除は出力だけを止めます。|Mindestens einen Ausgabestoff wählen. NO, NO₂ und O₃ bleiben im Mechanismus; Abwählen entfernt nur die Ausgabe.|Elige al menos una salida. NO, NO₂ y O₃ siguen en el mecanismo; desmarcar solo quita la salida.|Choisissez au moins une sortie. NO, NO₂ et O₃ restent dans le mécanisme ; décocher retire seulement la sortie.",
  chemistryReactions: "启用气相反应（关闭后仅输运这些物种）|Enable gas-phase reactions (otherwise transport only)|気相反応を有効化（無効時は輸送のみ）|Gasphasenreaktionen aktivieren (sonst nur Transport)|Activar reacciones gaseosas (si no, solo transporte)|Activer les réactions gazeuses (sinon transport seul)",
  chemistryPhotolysis: "光解使用与之前箱式核验相同的 constant 方案。本版不提供任意光解率输入。|Photolysis uses the constant scheme from the box check. Arbitrary photolysis rates are not exposed.|光解離は検証したconstant方式です。任意の光解離率は入力できません。|Photolyse verwendet das geprüfte constant-Schema. Freie Photolyseraten sind nicht verfügbar.|La fotólisis usa el esquema constant verificado. No se admiten tasas arbitrarias.|La photolyse utilise le schéma constant vérifié. Les taux libres ne sont pas proposés.",
  chemistryFluxNote: "选择或绘制源线后，可分别填写三种气体的排放通量。原单标量通量不会自动换算为化学排放。|Select or draw a source to set each gas flux. Passive-scalar fluxes are not automatically converted.|排出源を選択・描画し、各気体のフラックスを入力します。受動スカラー値は自動変換しません。|Quelle wählen oder zeichnen und Gasflüsse eingeben. Passive Skalarflüsse werden nicht automatisch umgerechnet.|Selecciona o dibuja una fuente y define cada flujo. El flujo pasivo no se convierte automáticamente.|Sélectionnez ou dessinez une source pour régler chaque flux. Les flux passifs ne sont pas convertis.",
  chemistrySourceNote: "化学模式使用以下独立通量，旧单标量通量仍保留。0表示该源不排放此气体。|Chemistry uses these independent fluxes; the old passive flux is retained. Zero means no emission of that gas.|化学では下の独立フラックスを使用し、旧値も保持します。0はその気体の排出なしです。|Chemie nutzt diese getrennten Flüsse; der passive Wert bleibt gespeichert. Null bedeutet keine Emission des Gases.|La química usa estos flujos independientes y conserva el valor pasivo. Cero significa sin emisión de ese gas.|La chimie utilise ces flux distincts et conserve le flux passif. Zéro signifie aucune émission du gaz.",
  chemistryExportNote: "整套导出会附上对应的化学代码和参数。需要在 PALM 25.04 中编译运行。CO、VOC和颗粒物化学尚未接入。|Complete case export includes chemistry code and parameters for compilation with PALM 25.04. CO, VOC and aerosol chemistry are not supported yet.|一式出力に化学コードと設定を含みます。PALM 25.04でコンパイル・実行します。CO、VOC、粒子化学は未対応です。|Der Fallexport enthält Chemiecode und Parameter für PALM 25.04. CO-, VOC- und Aerosolchemie werden noch nicht unterstützt.|La exportación completa incluye código y parámetros para PALM 25.04. La química de CO, COV y aerosoles aún no está disponible.|L’export complet contient le code et les paramètres pour PALM 25.04. La chimie du CO, des COV et des aérosols reste indisponible.",
  chemistryFluxInvalid: "化学排放通量必须为大于或等于0的有限数值。|Chemical emission flux must be finite and nonnegative.|化学排出フラックスは有限の0以上の値です。|Chemiefluss muss endlich und nichtnegativ sein.|El flujo químico debe ser finito y no negativo.|Le flux chimique doit être fini et positif ou nul.",
  chemistryNeutral: "本版化学配置需要 neutral=false，请在化学设置中启用。|This chemistry setup requires neutral=false; enable it in Chemistry settings.|この化学設定はneutral=falseが必要です。化学設定で有効にしてください。|Diese Chemiekonfiguration benötigt neutral=false; unter Chemie aktivieren.|Esta configuración necesita neutral=false; actívala en los ajustes químicos.|Cette configuration nécessite neutral=false ; activez-la dans les réglages chimiques.",
  chemistryInvalid: "化学配置格式无效。|Invalid chemistry configuration.|化学設定が無効です。|Ungültige Chemiekonfiguration.|Configuración química no válida.|Configuration chimique invalide.",
  chemistryMechanismUnsupported: "本版仅支持 phstatp 的 NO–NO₂–O₃ 机制。|Only the phstatp NO–NO₂–O₃ mechanism is supported.|phstatpのNO–NO₂–O₃機構のみ対応しています。|Nur der phstatp-Mechanismus für NO–NO₂–O₃ wird unterstützt.|Solo se admite el mecanismo phstatp de NO–NO₂–O₃.|Seul le mécanisme phstatp NO–NO₂–O₃ est pris en charge.",
  chemistryPhotolysisUnsupported: "本版仅支持 constant 光解方案。|Only constant photolysis is supported in this version.|この版はconstant光解離方式のみ対応です。|Diese Version unterstützt nur constant-Photolyse.|Esta versión solo admite fotólisis constant.|Cette version ne prend en charge que la photolyse constant.",
  chemistrySpeciesInvalid: "请至少选择 NO、NO₂、O₃ 中的一种作为输出。|Choose at least one of NO, NO₂ or O₃ for output.|NO、NO₂、O₃から出力を1つ以上選びます。|Mindestens NO, NO₂ oder O₃ als Ausgabe wählen.|Elige al menos NO, NO₂ u O₃ como salida.|Choisissez au moins NO, NO₂ ou O₃ en sortie.",
  chemistryInitialInvalid: "三种气体初始浓度必须为大于或等于0的有限数值（ppb）。|All three initial gas concentrations must be finite and nonnegative (ppb).|3種の初期濃度は有限の0以上の値（ppb）が必要です。|Alle drei Anfangskonzentrationen müssen endlich und nichtnegativ sein (ppb).|Las tres concentraciones deben ser finitas y no negativas (ppb).|Les trois concentrations initiales doivent être finies et positives ou nulles (ppb).",
  chemistryImportUnsupported: "该 P3D 包含本版尚不支持的化学配置，请检查机制和参数。|This P3D contains unsupported chemistry settings; check its mechanism and parameters.|このP3Dには未対応の化学設定があります。機構と設定を確認してください。|Diese P3D enthält nicht unterstützte Chemiewerte; Mechanismus und Parameter prüfen.|El P3D contiene ajustes químicos no admitidos; revisa el mecanismo y los parámetros.|Ce P3D contient des réglages chimiques non pris en charge ; vérifiez le mécanisme et les paramètres.",
  chemistryDriverRequired: "化学排放需要整套导出中的 emis_generic 文件，请使用“导出整套算例”。|Chemical emissions require the emis_generic file; use complete case export.|化学排出にはemis_genericが必要です。一式出力を使ってください。|Chemieemissionen benötigen emis_generic; vollständigen Fallexport verwenden.|Las emisiones necesitan emis_generic; usa la exportación completa.|Les émissions nécessitent emis_generic ; utilisez l’export complet.",
  chemistryEmissionConflict: "P3D 额外参数与当前化学排放配置冲突。|Extra P3D parameters conflict with the chemistry emission setup.|P3D追加設定が化学排出設定と競合しています。|Zusätzliche P3D-Werte widersprechen den Chemieemissionen.|Los parámetros P3D adicionales entran en conflicto con las emisiones químicas.|Les paramètres P3D supplémentaires sont incompatibles avec les émissions chimiques.",
  chemistryManagedConflict: "化学参数请在“化学设置”中修改，不要在额外 P3D 文本中重复配置。|Edit chemistry in Chemistry settings, not in extra P3D text.|化学パラメーターは化学設定で編集し、追加P3Dに重複して指定しないでください。|Chemie unter Chemie-Einstellungen ändern, nicht im zusätzlichen P3D-Text.|Edita la química en sus ajustes, no la dupliques en el texto P3D adicional.|Modifiez la chimie dans ses réglages, sans la répéter dans le texte P3D supplémentaire.",
  chemistryTimestampUnsupported: "化学模式的时间请使用整小时时区，例如 +00 或 +08；暂不支持分钟时差。|Use a whole-hour timezone such as +00 or +08 for chemistry; minute offsets are unsupported.|化学では+00や+08など整数時間のタイムゾーンを使用します。分単位は未対応です。|Für Chemie volle Zeitzonenstunden wie +00 oder +08 verwenden; Minutenoffsets werden nicht unterstützt.|Usa una zona horaria entera como +00 o +08; no se admiten minutos.|Utilisez un fuseau horaire entier comme +00 ou +08 ; les décalages en minutes ne sont pas pris en charge.",
});
Object.assign(rows, {
  "chemistryMultipleMode": "化学 / 多物种输运|Chemistry / multispecies transport|化学・多成分輸送|Chemie / Mehrstofftransport|Química / transporte multiespecie|Chimie / transport multiespèce",
  "chemistryMechanism": "KPP 机制|KPP mechanism|KPP機構|KPP-Mechanismus|Mecanismo KPP|Mécanisme KPP",
  "chemistryExtraModules": "需要额外模块|Extra modules required|追加モジュールが必要|Zusatzmodule erforderlich|Requiere módulos adicionales|Modules supplémentaires requis",
  "chemistryGases": "气体|Gases|気体|Gase|Gases|Gaz",
  "chemistryParticles": "颗粒物|Particles|粒子|Partikel|Partículas|Particules",
  "chemistryReactionCount": "个化学反应|chemical reactions|化学反応|chemische Reaktionen|reacciones químicas|réactions chimiques",
  "chemistryTransportOnly": "只输运，不发生化学反应|Transport only; no chemical reactions|輸送のみ・化学反応なし|Nur Transport; keine chemischen Reaktionen|Solo transporte, sin reacciones químicas|Transport seul, sans réactions chimiques",
  "chemistryMechanismNote": "物种与反应数量来自对应的原始机制代码。需要额外模块的专用机制只展示，不直接生成。|Species and reaction counts follow the upstream mechanism. Specialized mechanisms requiring extra modules are listed but not generated.|化学種と反応数は元の機構に基づきます。追加モジュールが必要な機構は表示のみです。|Stoffe und Reaktionszahlen stammen aus dem Originalmechanismus. Spezialmechanismen werden nur angezeigt.|Las especies y reacciones siguen el mecanismo original. Los mecanismos especiales solo se muestran.|Espèces et réactions suivent le mécanisme original. Les mécanismes spécialisés sont affichés uniquement.",
  "chemistrySearch": "搜索物种|Search species|化学種を検索|Stoffe suchen|Buscar especies|Rechercher des espèces",
  "chemistryFilter": "显示范围|Show|表示対象|Anzeigen|Mostrar|Afficher",
  "chemistryAll": "全部|All|すべて|Alle|Todas|Toutes",
  "chemistrySelected": "已选输出|Selected outputs|選択した出力|Gewählte Ausgaben|Salidas seleccionadas|Sorties sélectionnées",
  "chemistryNonzero": "初值非零|Nonzero initial values|初期値が非ゼロ|Anfangswert ungleich null|Valores iniciales no nulos|Valeurs initiales non nulles",
  "chemistryNoMatches": "没有匹配的物种。|No matching species.|一致する化学種がありません。|Keine passenden Stoffe.|No hay especies coincidentes.|Aucune espèce correspondante.",
  "chemistryShowAllSources": "显示全部可排放物种|Show all emission species|全排出種を表示|Alle Emissionsstoffe anzeigen|Mostrar todas las especies emisoras|Afficher toutes les espèces émises",
  "chemistrySourceSelectionNote": "默认显示已选输出和已有非零排放。搜索可找到其他物种，气体和颗粒物分别填写。|Shows selected outputs and nonzero emissions by default. Search finds other species; gas and particle units stay separate.|通常は選択出力と非ゼロ排出を表示します。検索で他の種を表示。気体・粒子の単位は別です。|Standardmäßig gewählte Ausgaben und nichtleere Emissionen. Suche findet weitere Stoffe; Einheiten bleiben getrennt.|Muestra salidas y emisiones no nulas. Busca otras especies; las unidades de gases y partículas se separan.|Affiche les sorties choisies et émissions non nulles. Recherchez les autres espèces ; unités distinctes.",
  "chemistryPhotolysisMode": "光解设置|Photolysis setup|光解離設定|Photolyse-Einstellungen|Ajustes de fotólisis|Réglages de photolyse",
  "chemistryStockPhotolysis": "PALM 固定光解方案|PALM constant scheme|PALM固定光解離|PALM-Konstantschema|Esquema constante PALM|Schéma constant PALM",
  "chemistryCustomPhotolysis": "逐项填写固定 J 值|Enter constant J values|固定J値を個別入力|Konstante J-Werte eingeben|Introducir valores J constantes|Saisir des valeurs J constantes",
  "chemistryJNote": "请填写此机制的全部 J 值（s⁻¹）。空白会阻止导出；明确填0表示无该项光解。CBM4 的9项需全部确认。|Fill every J value (s⁻¹). Blank values block export; explicit zero disables that photolysis. CBM4 needs all nine values.|全J値（s⁻¹）を入力します。空欄では出力不可、0は光解離なし。CBM4は9項すべて必要です。|Alle J-Werte (s⁻¹) eingeben. Leerwerte blockieren den Export; null deaktiviert die Photolyse. CBM4 benötigt alle neun.|Completa cada J (s⁻¹). Los vacíos bloquean la exportación; cero desactiva la fotólisis. CBM4 necesita los nueve.|Renseignez tous les J (s⁻¹). Les champs vides bloquent l’export ; zéro désactive la photolyse. CBM4 exige les neuf.",
  "chemistryDark": "全部 J 设为0（暗反应）|Set all J to zero (dark conditions)|全Jを0（暗条件）|Alle J auf null (Dunkelheit)|Todos los J a cero (oscuridad)|Tous les J à zéro (obscurité)",
  "chemistryNoPhotolysis": "此机制没有光解反应。|This mechanism has no photolysis reactions.|この機構には光解離反応がありません。|Dieser Mechanismus hat keine Photolyse.|Este mecanismo no tiene fotólisis.|Ce mécanisme ne contient pas de photolyse.",
  "chemistrySwitchTitle": "确认切换机制|Confirm mechanism change|機構変更を確認|Mechanismuswechsel bestätigen|Confirmar cambio de mecanismo|Confirmer le changement de mécanisme",
  "chemistrySwitchNote": "以下非零输入不属于新机制，切换后会移除。共有物种和同类单位的数值会保留，新增物种初值和排放为0。整次切换可撤销。|These nonzero inputs do not exist in the new mechanism and will be removed. Shared species keep values in the same units; new species start at zero. One undo restores the change.|以下の非ゼロ入力は新機構にないため削除します。共通種は同じ単位で保持、新種は0。変更全体を取り消せます。|Diese nichtleeren Eingaben fehlen im neuen Mechanismus und werden entfernt. Gemeinsame Stoffe bleiben in denselben Einheiten; neue beginnen bei null. Rückgängig möglich.|Estas entradas no nulas no existen en el nuevo mecanismo. Se conservan especies y unidades comunes; las nuevas empiezan en cero. Se puede deshacer.|Ces entrées non nulles seront retirées. Les espèces communes conservent leurs unités ; les nouvelles commencent à zéro. Annulation possible.",
  "chemistrySwitchApply": "移除以上输入并切换|Remove these inputs and switch|削除して切り替える|Eingaben entfernen und wechseln|Eliminar entradas y cambiar|Retirer ces entrées et changer",
  "chemistrySpeciesNote": "至少选择一个输出物种。勾选控制输出，完整机制中的其他物种仍一起计算；固定背景物种不作为可排放物种。|Choose at least one output. Checkboxes control output only; the full mechanism is still solved. Fixed background species are not emission species.|出力を1つ以上選びます。選択は出力のみを制御し、機構全体を計算します。固定種は排出対象外です。|Mindestens eine Ausgabe wählen. Das gesamte Reaktionssystem bleibt aktiv; feste Hintergrundstoffe sind keine Emissionsstoffe.|Elige al menos una salida. Se calcula todo el mecanismo; las especies fijas no son emisoras.|Choisissez au moins une sortie. Le mécanisme complet est calculé ; les espèces fixes ne sont pas émises.",
  "chemistryFluxNote": "源线按各物种独立设置。气体通量用µmol m⁻² s⁻¹，颗粒物用µg m⁻² s⁻¹；不会在两类单位之间换算。|Set each source species independently. Gas flux uses µmol m⁻² s⁻¹ and particle flux µg m⁻² s⁻¹; the two units are not interchanged.|排出種ごとに設定します。気体はµmol m⁻² s⁻¹、粒子はµg m⁻² s⁻¹。両単位を混在させません。|Gasflüsse in µmol m⁻² s⁻¹, Partikel in µg m⁻² s⁻¹ getrennt einstellen.|Configura gases en µmol m⁻² s⁻¹ y partículas en µg m⁻² s⁻¹ por separado.|Réglez séparément les gaz en µmol m⁻² s⁻¹ et particules en µg m⁻² s⁻¹.",
  "chemistrySourceNote": "每个物种使用独立通量。旧单标量通量保留；0表示该源不排放此物种。|Each species has its own flux. The passive scalar value is retained; zero means no emission.|化学種ごとに独立したフラックスです。受動値は保持し、0は排出なしです。|Jeder Stoff hat einen eigenen Fluss. Der passive Wert bleibt erhalten; null bedeutet keine Emission.|Cada especie tiene su flujo. El valor pasivo se conserva; cero significa sin emisión.|Chaque espèce a son flux. La valeur passive est conservée ; zéro signifie aucune émission.",
  "chemistryExportNote": "整套导出包含所选机制的完整代码、P3D和排放文件。需在匹配的PALM版本中编译运行。专用SALSA/花粉机制还需要额外模块。|Complete export includes the selected mechanism code, P3D and emissions for a matching PALM build. Specialized SALSA/pollen mechanisms need extra modules.|一式出力には機構コード、P3D、排出を含みます。対応PALMでコンパイルします。SALSA・花粉は追加モジュールが必要です。|Vollständiger Export enthält Mechanismus, P3D und Emissionen für PALM. SALSA/Pollen benötigen Zusatzmodule.|La exportación incluye mecanismo, P3D y emisiones para PALM. SALSA y polen necesitan módulos adicionales.|L’export contient le mécanisme, P3D et émissions pour PALM. SALSA/pollen nécessitent des modules supplémentaires.",
  "chemistryPhotolysis": "constant沿用PALM的固定光解值，并非根据本场景太阳位置计算的实时光解率。|The constant scheme uses PALM fixed photolysis values, not solar-position-dependent rates.|constantはPALM固定値で、現在の太陽位置に依存しません。|constant nutzt feste PALM-Werte, keine sonnenstandsabhängigen Raten.|constant usa valores fijos PALM, no tasas según el sol.|constant utilise les valeurs fixes PALM, sans dépendance à la position solaire.",
  "chemistryMechanismUnsupported": "所选KPP机制不在当前目录中。|The selected KPP mechanism is not in this catalog.|選択したKPP機構は一覧にありません。|Der KPP-Mechanismus fehlt im Katalog.|El mecanismo no está en el catálogo.|Le mécanisme est absent du catalogue.",
  "chemistryMechanismUnavailable": "此机制需要额外PALM模块，目前只展示信息。|This mechanism needs extra PALM modules and is informational only.|この機構は追加PALMモジュールが必要で、情報表示のみです。|Dieser Mechanismus benötigt Zusatzmodule und dient nur zur Information.|Este mecanismo necesita módulos adicionales y es solo informativo.|Ce mécanisme nécessite des modules supplémentaires et est affiché à titre informatif.",
  "chemistrySpeciesInvalid": "请至少选择当前机制中的一个输出物种。|Choose at least one output species from the current mechanism.|現在の機構から出力を1つ以上選んでください。|Mindestens einen Stoff des Mechanismus als Ausgabe wählen.|Elige al menos una especie del mecanismo como salida.|Choisissez au moins une espèce du mécanisme en sortie.",
  "chemistryInitialInvalid": "气体初值必须为非负有限数值（ppb）。|Gas initial values must be finite and nonnegative (ppb).|気体初期値は有限の非負値（ppb）です。|Gasanfangswerte müssen endlich und nichtnegativ sein (ppb).|Las concentraciones gaseosas deben ser finitas y no negativas (ppb).|Les valeurs gazeuses doivent être finies et positives ou nulles (ppb).",
  "chemistryInitialMassInvalid": "颗粒物初值必须为非负有限数值（µg m⁻³）。|Particle initial values must be finite and nonnegative (µg m⁻³).|粒子初期値は有限の非負値（µg m⁻³）です。|Partikelanfangswerte müssen endlich und nichtnegativ sein (µg m⁻³).|Las partículas deben tener valores finitos no negativos (µg m⁻³).|Les valeurs particulaires doivent être finies et positives ou nulles (µg m⁻³).",
  "chemistryMassFluxInvalid": "颗粒物通量必须为非负有限数值（µg m⁻² s⁻¹）。|Particle flux must be finite and nonnegative (µg m⁻² s⁻¹).|粒子フラックスは有限の非負値です。|Partikelfluss muss endlich und nichtnegativ sein.|El flujo de partículas debe ser finito y no negativo.|Le flux particulaire doit être fini et positif ou nul.",
  "chemistryPhotolysisInvalid": "J值必须为空白或非负有限数值（s⁻¹）。|J must be blank or finite and nonnegative (s⁻¹).|J値は空欄または有限の非負値です。|J muss leer oder endlich und nichtnegativ sein.|J debe estar vacío o ser finito y no negativo.|J doit être vide ou fini et positif ou nul.",
  "chemistryPhotolysisIncomplete": "请填写此机制的全部光解J值后再导出。|Fill every photolysis J value before export.|出力前に全光解離J値を入力してください。|Vor Export alle Photolyse-J-Werte ausfüllen.|Completa todos los J antes de exportar.|Renseignez tous les J avant l’export.",
  "chemistryPhotolysisUnsupported": "此机制需要使用支持的光解方案；CBM4需逐项填写J值。|Use a supported photolysis scheme; CBM4 requires explicit J values.|対応する光解離方式を選んでください。CBM4はJ値が必要です。|Unterstütztes Schema wählen; CBM4 braucht explizite J-Werte.|Elige un esquema compatible; CBM4 necesita J explícitos.|Utilisez un schéma pris en charge ; CBM4 exige des J explicites."
});
Object.assign(rows, {
  "chemistryPhotolysisSourceRequired": "导入此P3D前，请先打开包含完整J值的原工程JSON，并保留匹配的光解源码。|Open the original project JSON with complete J values before importing this P3D, and retain its matching photolysis source.|このP3Dの読み込み前に、全J値を含む元JSONを開き、対応する光解離コードを保持してください。|Vor diesem P3D-Import das Original-JSON mit allen J-Werten öffnen und den passenden Photolysecode behalten.|Abre el JSON original con todos los J antes de importar y conserva el código de fotólisis.|Ouvrez le JSON original avec tous les J avant l’import et conservez le code de photolyse associé.",
  "chemistrySpeciesLimit": "此机制的物种数量超过当前PALM输入上限。|This mechanism exceeds the supported PALM species limit.|機構の化学種数がPALM入力上限を超えています。|Dieser Mechanismus überschreitet das PALM-Stofflimit.|El mecanismo supera el límite de especies PALM.|Ce mécanisme dépasse la limite d’espèces PALM."
});
export const translations = Object.fromEntries(
  Object.entries(rows).map(([k, v]) => [k, v.split("|")]),
);
export function translate(key, lang = "en") {
  return translations[key]?.[Object.keys(LANGUAGES).indexOf(lang)] ?? key;
}
