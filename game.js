// ANTARCTIC EXPRESS: RUMO A EUROPA - Motor 3D e Lógica Completa

const STAGES = [
  { id: 1, name: "SETOR 1: ESTAÇÃO MCMURDO", tracks: true, boss: "URSO POLAR CIBERNÉTICO", sky: 0x1e3a5f, fog: 0x93c5fd, ground: 0xe2e8f0 },
  { id: 2, name: "SETOR 2: PLANÍCIE DE ROSS", tracks: true, boss: "ENXAME DE DRONES GLACIAIS", sky: 0x1d4ed8, fog: 0xbfdbfe, ground: 0xf1f5f9 },
  { id: 3, name: "SETOR 3: MONTES TRANSANTÁRTICOS", tracks: true, boss: "TITÃ DE GRANITO CONGELADO", sky: 0x0f172a, fog: 0x64748b, ground: 0xcbd5e1 },
  { id: 4, name: "SETOR 4: ABISMO VOSTOK", tracks: true, boss: "VERME DO LAGO SUBGLACIAL", sky: 0x090d16, fog: 0x334155, ground: 0x94a3b8 },
  { id: 5, name: "SETOR 5: AURORA MAGNÉTICA", tracks: true, boss: "SENTINELA AURORA-X", sky: 0x064e3b, fog: 0x34d399, ground: 0xd1fae5 },
  { id: 6, name: "SETOR 6: CÂNION DO FIM DO MUNDO", tracks: true, boss: "GUARDIÃO DO ÚLTIMO CARRIL", sky: 0x31102f, fog: 0xf472b6, ground: 0xe2e8f0 },
  { id: 7, name: "SETOR 7: PONTE DE GELO INTERPLANETÁRIA", tracks: false, boss: "COLOSSO DA PONTE ORBITAL", sky: 0x1e1b4b, fog: 0x818cf8, ground: 0xa5f3fc },
  { id: 8, name: "SETOR 8: MAR CONGELADO DE JÚPITER", tracks: false, boss: "ARRAIA CÓSMICA DE GELO", sky: 0x451a03, fog: 0xfb923c, ground: 0xfed7aa },
  { id: 9, name: "SETOR 9: CROSTA EXTERIOR DE EUROPA", tracks: false, boss: "COLOSSO DE EUROPA", sky: 0x172554, fog: 0x38bdf8, ground: 0xbae6fd },
  { id: 10, name: "SETOR 10: TÚNEL ABISSAL DE EUROPA", tracks: false, boss: "LEVIATÃ DO NÚCLEO DE EUROPA", sky: 0x020617, fog: 0x0ea5e9, ground: 0x0f172a, tunnel: true }
];

// Estado Global do Utilizador e Definições
let currentUser = null;
let authMode = 'login';
let settings = {
  sound: true,
  controls: 'auto',
  gameMode: 'campaign',
  sensitivity: 5
};

let avatarConfig = {
  head: '#f5cd30',
  torso: '#0d69ac',
  arms: '#f5cd30',
  legs: '#4b974b',
  hat: 'ushanka'
};

// Estado Multijogador
let activeRoom = null;
let mockRooms = [
  { code: '104928', name: 'Expresso Luso-Polar', diff: 'normal', pvp: 'off', mod: 'standard', players: ['CapitãoTuga', 'GeloMan'] },
  { code: '774120', name: 'Caçadores de Europa', diff: 'hard', pvp: 'on', mod: 'blizzard', players: ['ProRobloxPT'] }
];

// Variáveis 3D e Gameplay
let scene, camera, renderer, clock;
let previewScene, previewCamera, previewRenderer, previewAvatarMesh;
let editorScene, editorCamera, editorRenderer, editorAvatarMesh;

let gameState = {
  running: false,
  paused: false,
  mode: 'solo',
  stageIndex: 0,
  stageProgress: 0,
  trainSpeed: 28,
  trainHp: 100,
  maxTrainHp: 100,
  coalFuel: 75,
  playerHp: 100,
  coalItems: 4,
  scrapItems: 3,
  weaponIndex: 0,
  weaponLevel: 1,
  kills: 0,
  blizzard: false,
  bossActive: false,
  boss: null,
  enemies: [],
  pickups: [],
  projectiles: [],
  teammates: []
};

// Controlos Jogador
const player = {
  pos: new THREE.Vector3(0, 2.3, 2),
  vel: new THREE.Vector3(),
  yaw: 0,
  pitch: 0,
  onGround: true,
  keys: {},
  joyX: 0,
  joyY: 0,
  firing: false,
  fireCooldown: 0
};

let trainGroup, furnaceMesh, wheelMeshes = [], trackMeshes = [], tunnelGroup;
let jupiterBackdrop;
let snowPoints, snowVelocities, headlampLight, furnaceLight, auroraMesh;
let groundGeo, groundBaseY = [];

// ==================== AUTENTICAÇÃO E PERSISTÊNCIA ====================
function switchAuthTab(mode) {
  authMode = mode;
  document.getElementById('tab-login').classList.toggle('active', mode === 'login');
  document.getElementById('tab-register').classList.toggle('active', mode === 'register');
  document.getElementById('auth-error').textContent = '';
}

function handleAuthSubmit() {
  const user = document.getElementById('auth-username').value.trim();
  const pass = document.getElementById('auth-password').value.trim();
  const err = document.getElementById('auth-error');

  if (user.length < 3 || pass.length < 3) {
    err.textContent = 'O nome e a palavra-passe precisam de pelo menos 3 caracteres!';
    return;
  }

  const db = JSON.parse(localStorage.getItem('ae_users') || '{}');
  if (authMode === 'register') {
    if (db[user]) {
      err.textContent = 'Esse nome de maquinista já existe!';
      return;
    }
    db[user] = { pass, avatar: avatarConfig };
    localStorage.setItem('ae_users', JSON.stringify(db));
  } else {
    if (!db[user] || db[user].pass !== pass) {
      err.textContent = 'Conta não encontrada ou palavra-passe incorreta!';
      return;
    }
    if (db[user].avatar) avatarConfig = db[user].avatar;
  }

  loginSuccess(user);
}

function quickGuestLogin() {
  const guestName = 'Maquinista_' + Math.floor(100 + Math.random() * 899);
  loginSuccess(guestName);
}

function loginSuccess(username) {
  currentUser = username;
  document.getElementById('display-username').textContent = username;
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('main-menu').classList.remove('hidden');
  window.soundFX.init();
  initAvatarPreviews();
}

function logoutUser() {
  currentUser = null;
  document.getElementById('main-menu').classList.add('hidden');
  document.getElementById('auth-screen').classList.remove('hidden');
}

// ==================== CONSTRUTOR DE AVATAR ESTILO ROBLOX R6 ====================
function buildBlockyAvatar(cfg, nameTag = '') {
  const group = new THREE.Group();

  const matHead = new THREE.MeshStandardMaterial({ color: cfg.head, roughness: 0.4 });
  const matTorso = new THREE.MeshStandardMaterial({ color: cfg.torso, roughness: 0.5 });
  const matArms = new THREE.MeshStandardMaterial({ color: cfg.arms, roughness: 0.45 });
  const matLegs = new THREE.MeshStandardMaterial({ color: cfg.legs, roughness: 0.6 });

  // Pernas
  const legGeo = new THREE.BoxGeometry(0.45, 0.9, 0.45);
  const leftLeg = new THREE.Mesh(legGeo, matLegs);
  leftLeg.position.set(-0.24, 0.45, 0);
  const rightLeg = new THREE.Mesh(legGeo, matLegs);
  rightLeg.position.set(0.24, 0.45, 0);

  // Tronco
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.48), matTorso);
  torso.position.set(0, 1.38, 0);

  // Braços
  const armGeo = new THREE.BoxGeometry(0.42, 0.9, 0.42);
  const leftArm = new THREE.Mesh(armGeo, matArms);
  leftArm.position.set(-0.72, 1.38, 0);
  const rightArm = new THREE.Mesh(armGeo, matArms);
  rightArm.position.set(0.72, 1.38, 0);

  // Cabeça clássica cilíndrica/bloco
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.58, 0.58), matHead);
  head.position.set(0, 2.18, 0);

  // Olhos e Sorriso Clássico Roblox
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.04), eyeMat);
  eyeL.position.set(-0.13, 2.23, 0.3);
  const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.04), eyeMat);
  eyeR.position.set(0.13, 2.23, 0.3);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.04), eyeMat);
  mouth.position.set(0, 2.06, 0.3);

  group.add(leftLeg, rightLeg, torso, leftArm, rightArm, head, eyeL, eyeR, mouth);

  // Chapéus
  if (cfg.hat === 'ushanka') {
    const hat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.35, 0.68), new THREE.MeshStandardMaterial({ color: 0x475569 }));
    hat.position.set(0, 2.48, 0);
    group.add(hat);
  } else if (cfg.hat === 'conductor') {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.25, 0.66), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    cap.position.set(0, 2.5, 0);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.06, 0.3), new THREE.MeshStandardMaterial({ color: 0x020617 }));
    brim.position.set(0, 2.38, 0.35);
    group.add(cap, brim);
  } else if (cfg.hat === 'visor') {
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.16, 0.15), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7 }));
    visor.position.set(0, 2.23, 0.28);
    group.add(visor);
  }

  group.traverse(obj => { if (obj.isMesh) obj.castShadow = true; });
  return group;
}

function initAvatarPreviews() {
  const menuContainer = document.getElementById('avatar-preview-container');
  if (!previewRenderer && menuContainer) {
    previewScene = new THREE.Scene();
    previewCamera = new THREE.PerspectiveCamera(45, menuContainer.clientWidth / 240, 0.1, 50);
    previewCamera.position.set(0, 1.5, 3.6);
    previewRenderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    previewRenderer.setSize(menuContainer.clientWidth || 280, 240);
    menuContainer.innerHTML = '';
    menuContainer.appendChild(previewRenderer.domElement);

    const light = new THREE.DirectionalLight(0xffffff, 1.3);
    light.position.set(2, 4, 3);
    previewScene.add(light, new THREE.AmbientLight(0x94a3b8, 0.8));
  }
  refreshAvatarMeshes();
}

function refreshAvatarMeshes() {
  if (previewScene) {
    if (previewAvatarMesh) previewScene.remove(previewAvatarMesh);
    previewAvatarMesh = buildBlockyAvatar(avatarConfig);
    previewScene.add(previewAvatarMesh);
  }
  if (editorScene) {
    if (editorAvatarMesh) editorScene.remove(editorAvatarMesh);
    editorAvatarMesh = buildBlockyAvatar(avatarConfig);
    editorScene.add(editorAvatarMesh);
  }
}

function openAvatarModal() {
  document.getElementById('avatar-modal').classList.remove('hidden');
  document.getElementById('av-head').value = avatarConfig.head;
  document.getElementById('av-torso').value = avatarConfig.torso;
  document.getElementById('av-arms').value = avatarConfig.arms;
  document.getElementById('av-legs').value = avatarConfig.legs;
  document.getElementById('av-hat').value = avatarConfig.hat;

  const box = document.getElementById('avatar-editor-preview');
  if (!editorRenderer) {
    editorScene = new THREE.Scene();
    editorCamera = new THREE.PerspectiveCamera(45, (box.clientWidth || 260) / 240, 0.1, 50);
    editorCamera.position.set(0, 1.5, 3.6);
    editorRenderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    editorRenderer.setSize(box.clientWidth || 260, 240);
    box.innerHTML = '';
    box.appendChild(editorRenderer.domElement);

    const light = new THREE.DirectionalLight(0xffffff, 1.4);
    light.position.set(2, 4, 3);
    editorScene.add(light, new THREE.AmbientLight(0x94a3b8, 0.8));
  }
  refreshAvatarMeshes();
}

function updateAvatarColors() {
  avatarConfig.head = document.getElementById('av-head').value;
  avatarConfig.torso = document.getElementById('av-torso').value;
  avatarConfig.arms = document.getElementById('av-arms').value;
  avatarConfig.legs = document.getElementById('av-legs').value;
  avatarConfig.hat = document.getElementById('av-hat').value;
  refreshAvatarMeshes();
}

function saveAvatarAndClose() {
  const db = JSON.parse(localStorage.getItem('ae_users') || '{}');
  if (currentUser && db[currentUser]) {
    db[currentUser].avatar = avatarConfig;
    localStorage.setItem('ae_users', JSON.stringify(db));
  }
  closeAllModals();
}

// ==================== MENUS E MULTIJOGADOR ====================
function closeAllModals() {
  ['play-modal', 'mp-hub-modal', 'mp-lobby-modal', 'avatar-modal', 'settings-modal', 'howto-modal'].forEach(id => {
    document.getElementById(id).classList.add('hidden');
  });
}

function openPlayModal() {
  closeAllModals();
  document.getElementById('play-modal').classList.remove('hidden');
}

function openHowToModal() {
  closeAllModals();
  document.getElementById('howto-modal').classList.remove('hidden');
}

let settingsReturnTarget = 'menu';
function openSettingsModal(from) {
  settingsReturnTarget = from;
  closeAllModals();
  document.getElementById('settings-modal').classList.remove('hidden');
}

function closeSettingsModal() {
  document.getElementById('settings-modal').classList.add('hidden');
}

function applySettings() {
  settings.sound = document.getElementById('set-sound').checked;
  settings.controls = document.getElementById('set-controls').value;
  settings.gameMode = document.getElementById('set-gamemode').value;
  settings.sensitivity = parseInt(document.getElementById('set-sens').value, 10);
  window.soundFX.setEnabled(settings.sound);
  updateControlVisibility();
}

function updateControlVisibility() {
  const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  const showMobile = settings.controls === 'mobile' || (settings.controls === 'auto' && isTouch);
  const mobEl = document.getElementById('mobile-controls');
  if (gameState.running && showMobile) {
    mobEl.classList.remove('hidden');
  } else {
    mobEl.classList.add('hidden');
  }
}

function openMultiplayerHub() {
  closeAllModals();
  document.getElementById('mp-hub-modal').classList.remove('hidden');
  renderRoomList();
}

function switchMpTab(tab) {
  ['create', 'find', 'code'].forEach(t => {
    document.getElementById('mp-tab-' + t).classList.toggle('active', t === tab);
    document.getElementById('mp-panel-' + t).classList.toggle('hidden', t !== tab);
  });
  if (tab === 'find') renderRoomList();
}

function renderRoomList() {
  const container = document.getElementById('room-list-container');
  container.innerHTML = '';
  mockRooms.forEach(room => {
    const div = document.createElement('div');
    div.className = 'room-item';
    div.innerHTML = `
      <div>
        <strong>${room.name}</strong> <span class="badge-tag">#${room.code}</span>
        <div style="font-size:0.78rem;color:#94a3b8">Dificuldade: ${room.diff.toUpperCase()} • PvP: ${room.pvp === 'on' ? 'SIM' : 'NÃO'} • ${room.players.length}/4</div>
      </div>
      <button class="btn-primary" style="padding:8px 14px;font-size:0.85rem" onclick="enterLobby('${room.code}')">Entrar</button>
    `;
    container.appendChild(div);
  });
}

function createMultiplayerRoom() {
  const code = String(Math.floor(100000 + Math.random() * 900000)); // Exatamente 6 dígitos numéricos
  const room = {
    code,
    name: document.getElementById('room-name-input').value.trim() || 'Expresso Polar',
    diff: document.getElementById('room-diff-select').value,
    pvp: document.getElementById('room-pvp-select').value,
    mod: document.getElementById('room-modifier-select').value,
    players: [currentUser, 'Bot_Bruno', 'Bot_Guilherme']
  };
  mockRooms.unshift(room);
  enterLobby(code);
}

function joinRoomByCode() {
  const code = document.getElementById('join-code-input').value.trim();
  const err = document.getElementById('code-error');
  if (!/^\d{6}$/.test(code)) {
    err.textContent = 'O código tem de ser numérico e ter exatamente 6 dígitos!';
    return;
  }
  let room = mockRooms.find(r => r.code === code);
  if (!room) {
    // Cria sala correspondente ao código válido inserido para permitir teste imediato
    room = { code, name: 'Comboio #' + code, diff: 'normal', pvp: 'off', mod: 'standard', players: ['Anfitrião_' + code.slice(0,2), currentUser] };
    mockRooms.push(room);
  } else if (!room.players.includes(currentUser)) {
    room.players.push(currentUser);
  }
  err.textContent = '';
  enterLobby(code);
}

function enterLobby(code) {
  activeRoom = mockRooms.find(r => r.code === code);
  if (!activeRoom) return;
  closeAllModals();
  document.getElementById('mp-lobby-modal').classList.remove('hidden');
  document.getElementById('lobby-room-title').textContent = activeRoom.name;
  document.getElementById('lobby-room-code').textContent = activeRoom.code;
  document.getElementById('lobby-diff-badge').textContent = activeRoom.diff.toUpperCase();
  document.getElementById('lobby-pvp-status').textContent = 'PvP: ' + (activeRoom.pvp === 'on' ? 'Ativado' : 'Desativado');
  document.getElementById('lobby-mod-status').textContent = 'Modificador: ' + activeRoom.mod;

  const list = document.getElementById('lobby-players-list');
  list.innerHTML = '';
  activeRoom.players.forEach((p, idx) => {
    const slot = document.createElement('div');
    slot.className = 'player-slot';
    slot.innerHTML = `<span>🧱 ${p}</span><span style="color:#22c55e">${idx === 0 ? 'ANFITRIÃO' : 'PRONTO'}</span>`;
    list.appendChild(slot);
  });
}

function leaveLobby() {
  activeRoom = null;
  openMultiplayerHub();
}

function startSoloGame() {
  activeRoom = null;
  launchGame('solo');
}

function launchMultiplayerMatch() {
  launchGame('multiplayer');
}

// ==================== MOTOR 3D DO COMBOIO E MUNDO ====================
function init3DWorld() {
  const canvas = document.getElementById('game-canvas');
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 450);

  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;

  clock = new THREE.Clock();

  // Iluminação Cinematográfica
  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.9);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xffffff, 1.35);
  dirLight.position.set(35, 60, 25);
  dirLight.castShadow = true;
  scene.add(dirLight);

  // Júpiter gigante no horizonte (rota surreal sem sair da atmosfera gelada) - textura de faixas geradas em canvas
  const jupCanvas = document.createElement('canvas');
  jupCanvas.width = 64; jupCanvas.height = 256;
  const jctx = jupCanvas.getContext('2d');
  const bandColors = ['#8a5a2b', '#c98a4b', '#e3b07a', '#a9693a', '#d9a05f', '#7a4824', '#e8c69a', '#9c6436'];
  let by = 0;
  while (by < 256) {
    const bh = 10 + Math.random() * 28;
    jctx.fillStyle = bandColors[Math.floor(Math.random() * bandColors.length)];
    jctx.fillRect(0, by, 64, bh);
    by += bh;
  }
  const jupTex = new THREE.CanvasTexture(jupCanvas);
  jupTex.wrapS = THREE.RepeatWrapping;
  const jupGeo = new THREE.SphereGeometry(55, 32, 32);
  const jupMat = new THREE.MeshStandardMaterial({ map: jupTex, emissive: 0x78350f, emissiveIntensity: 0.15, roughness: 0.75 });
  jupiterBackdrop = new THREE.Mesh(jupGeo, jupMat);
  jupiterBackdrop.position.set(60, 85, -240);
  jupiterBackdrop.rotation.z = 0.35;
  scene.add(jupiterBackdrop);

  // Aurora Boreal surreal (Setor 5+) - plano emissivo semitransparente ondulante
  const auroraGeo = new THREE.PlaneGeometry(220, 70, 24, 6);
  const auroraMat = new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
  auroraMesh = new THREE.Mesh(auroraGeo, auroraMat);
  auroraMesh.position.set(0, 70, -160);
  auroraMesh.visible = false;
  scene.add(auroraMesh);

  // Solo Infinito (geometria com segmentos suficientes para deformação em gelo irregular)
  groundGeo = new THREE.PlaneGeometry(500, 600, 48, 60);
  groundGeo.rotateX(-Math.PI / 2);
  groundBaseY = groundGeo.attributes.position.array.slice(); // snapshot da base plana
  const groundMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  ground.name = 'groundMesh';
  scene.add(ground);

  // Neve contínua (partículas) - intensifica-se durante nevascas
  const snowCount = 900;
  const snowGeo = new THREE.BufferGeometry();
  const snowPos = new Float32Array(snowCount * 3);
  snowVelocities = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 90;
    snowPos[i * 3 + 1] = Math.random() * 40;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 90;
    snowVelocities[i] = 2.5 + Math.random() * 3.5;
  }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.22, transparent: true, opacity: 0.85, depthWrite: false });
  snowPoints = new THREE.Points(snowGeo, snowMat);
  scene.add(snowPoints);

  // Carris (Setores 1 a 6)
  trackMeshes = [];
  const railMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.3 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
  for (let z = -220; z <= 120; z += 4) {
    const sleeper = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.15, 0.5), woodMat);
    sleeper.position.set(0, 0.08, z);
    scene.add(sleeper);
    trackMeshes.push(sleeper);
  }
  [-1.1, 1.1].forEach(xPos => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 360), railMat);
    rail.position.set(xPos, 0.22, -50);
    scene.add(rail);
    trackMeshes.push(rail);
  });

  // Túnel de Europa (Ativado no Setor 10)
  tunnelGroup = new THREE.Group();
  const archMat = new THREE.MeshStandardMaterial({ color: 0x0c4a6e, roughness: 0.5, side: THREE.BackSide });
  const tunnelTube = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 340, 20, 1, true), archMat);
  tunnelTube.rotation.x = Math.PI / 2;
  tunnelTube.position.set(0, 10, -40);
  tunnelGroup.add(tunnelTube);
  tunnelGroup.visible = false;
  scene.add(tunnelGroup);

  buildSteamLocomotive();
}

function buildSteamLocomotive() {
  if (trainGroup) scene.remove(trainGroup);
  trainGroup = new THREE.Group();
  wheelMeshes = [];

  const steelDark = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.35 });
  const crimsonArmor = new THREE.MeshStandardMaterial({ color: 0x991b1b, metalness: 0.5, roughness: 0.4 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.25 });
  const woodDeck = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });

  // Plataforma Principal (Locomotiva + Vagão de Carga/Combate)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.45, 18), steelDark);
  deck.position.set(0, 1.1, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  trainGroup.add(deck);

  // Caldeira Frontal
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 7.5, 20), crimsonArmor);
  boiler.rotation.x = Math.PI / 2;
  boiler.position.set(0, 2.65, -4.8);
  boiler.castShadow = true;
  trainGroup.add(boiler);

  // Chaminé
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.32, 1.6, 16), steelDark);
  chimney.position.set(0, 4.3, -7.2);
  trainGroup.add(chimney);

  // Limpa-Neves Frontal (Plow)
  const plow = new THREE.Mesh(new THREE.ConeGeometry(2.3, 2.2, 4), brassMat);
  plow.rotation.x = -Math.PI / 2;
  plow.rotation.y = Math.PI / 4;
  plow.position.set(0, 1.2, -9.8);
  trainGroup.add(plow);

  // Cabine do Maquinista (Semi-aberta para visão FPS e combate)
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.25, 5.2), steelDark);
  roof.position.set(0, 4.4, 0.8);
  trainGroup.add(roof);

  [[-1.95, -1.5], [1.95, -1.5], [-1.95, 3.1], [1.95, 3.1]].forEach(([px, pz]) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.1, 0.25), steelDark);
    pillar.position.set(px, 2.8, pz);
    trainGroup.add(pillar);
  });

  // Fornalha Interativa (Centro da Cabine)
  furnaceMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 1.3, 1.1),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0xea580c, emissiveIntensity: 0.9 })
  );
  furnaceMesh.position.set(0, 1.9, -1.1);
  trainGroup.add(furnaceMesh);

  // Luz tremeluzente da fornalha (brilho laranja quente na cabine)
  furnaceLight = new THREE.PointLight(0xf97316, 1.6, 7, 2);
  furnaceLight.position.set(0, 2.1, -1.1);
  trainGroup.add(furnaceLight);

  // Farol dianteiro da locomotiva (facho cinematográfico sobre o gelo à frente)
  const lampHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 16), brassMat);
  lampHousing.rotation.x = Math.PI / 2;
  lampHousing.position.set(0, 3.1, -9.6);
  trainGroup.add(lampHousing);

  headlampLight = new THREE.SpotLight(0xfff4d6, 3.2, 90, Math.PI / 7, 0.4, 1.4);
  headlampLight.position.set(0, 3.1, -9.6);
  headlampLight.target.position.set(0, 0, -60);
  headlampLight.castShadow = false;
  trainGroup.add(headlampLight, headlampLight.target);

  // Vagão Traseiro com Paredes Baixas Defensivas
  const floorRear = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.2, 8.2), woodDeck);
  floorRear.position.set(0, 1.35, 4.8);
  trainGroup.add(floorRear);

  const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.1, 8.2), crimsonArmor);
  wallL.position.set(-1.95, 1.85, 4.8);
  const wallR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.1, 8.2), crimsonArmor);
  wallR.position.set(1.95, 1.85, 4.8);
  trainGroup.add(wallL, wallR);

  // Rodas da Locomotiva
  const wheelGeo = new THREE.CylinderGeometry(0.75, 0.75, 0.3, 16);
  [-7, -4, -1, 3, 7].forEach(wz => {
    [-1.75, 1.75].forEach(wx => {
      const w = new THREE.Mesh(wheelGeo, brassMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.75, wz);
      trainGroup.add(w);
      wheelMeshes.push(w);
    });
  });

  scene.add(trainGroup);
}

// ==================== INÍCIO E GESTÃO DE PARTIDA ====================
function launchGame(mode) {
  closeAllModals();
  document.getElementById('main-menu').classList.add('hidden');
  document.getElementById('gameover-modal').classList.add('hidden');
  document.getElementById('pause-modal').classList.add('hidden');
  document.getElementById('hud').classList.remove('hidden');

  if (!scene) init3DWorld();

  // Limpar entidades antigas
  gameState.enemies.forEach(e => scene.remove(e.mesh));
  gameState.pickups.forEach(p => scene.remove(p.mesh));
  gameState.projectiles.forEach(pr => scene.remove(pr.mesh));
  gameState.teammates.forEach(t => trainGroup.remove(t.mesh));
  if (gameState.boss) scene.remove(gameState.boss.mesh);

  Object.assign(gameState, {
    running: true,
    paused: false,
    mode,
    stageIndex: 0,
    stageProgress: 0,
    trainSpeed: settings.gameMode === 'turbo' ? 38 : 26,
    trainHp: 100,
    maxTrainHp: 100,
    coalFuel: activeRoom?.mod === 'rich_coal' ? 100 : 75,
    playerHp: 100,
    coalItems: activeRoom?.mod === 'rich_coal' ? 8 : 4,
    scrapItems: 3,
    weaponIndex: 0,
    weaponLevel: 1,
    kills: 0,
    blizzard: activeRoom?.mod === 'blizzard',
    bossActive: false,
    boss: null,
    enemies: [],
    pickups: [],
    projectiles: [],
    teammates: []
  });

  player.pos.set(0, 2.3, 2.2);
  player.vel.set(0, 0, 0);
  player.yaw = 0;
  player.pitch = 0;

  // Adicionar companheiros de equipa com avatares Roblox no modo Multijogador
  if (mode === 'multiplayer' && activeRoom) {
    const colors = [
      { head: '#f5cd30', torso: '#dc2626', arms: '#f5cd30', legs: '#1e293b', hat: 'conductor' },
      { head: '#fde047', torso: '#16a34a', arms: '#fde047', legs: '#334155', hat: 'visor' }
    ];
    activeRoom.players.slice(1).forEach((name, i) => {
      const mateMesh = buildBlockyAvatar(colors[i % colors.length], name);
      mateMesh.position.set(i === 0 ? -1.1 : 1.1, 1.45, 4.5 + i);
      trainGroup.add(mateMesh);
      gameState.teammates.push({ name, mesh: mateMesh, shootTimer: 0 });
    });
  }

  applyStageEnvironment(0);
  selectWeapon(0);
  updateControlVisibility();
  window.soundFX.trainHorn();

  if (document.body.requestPointerLock && settings.controls !== 'mobile') {
    document.body.requestPointerLock().catch(() => {});
  }
}

function applyGroundRoughness(active) {
  if (!groundGeo) return;
  const pos = groundGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const bx = groundBaseY[i * 3];
    const bz = groundBaseY[i * 3 + 2];
    let h = 0;
    if (active) {
      // Deslocamento pseudo-aleatório determinístico (ondulações de gelo fraturado + crevasses pontuais)
      h = Math.sin(bx * 0.12 + bz * 0.08) * 1.4
        + Math.cos(bx * 0.22 - bz * 0.17) * 0.9
        + Math.sin(bx * 0.6 + bz * 0.4) * 0.3;
      if (Math.abs(Math.sin(bx * 0.05) * Math.cos(bz * 0.07)) > 0.93) h -= 2.2; // fenda de gelo
    }
    pos.setY(i, h);
  }
  pos.needsUpdate = true;
  groundGeo.computeVertexNormals();
}

function applyStageEnvironment(index) {
  const st = STAGES[index];
  scene.background = new THREE.Color(st.sky);
  scene.fog = new THREE.FogExp2(st.fog, gameState.blizzard ? 0.032 : 0.014);

  const ground = scene.getObjectByName('groundMesh');
  if (ground) ground.material.color.setHex(st.ground);

  // Carris desaparecem a partir do Setor 7 (index >= 6)
  trackMeshes.forEach(m => { m.visible = st.tracks; });
  tunnelGroup.visible = !!st.tunnel;
  jupiterBackdrop.visible = index >= 5 && !st.tunnel;
  auroraMesh.visible = (index === 4 || index === 5) && !st.tunnel;

  // Terreno: liso sobre carris, gelo irregular e fraturado a partir do Setor 7
  applyGroundRoughness(!st.tracks && !st.tunnel);

  document.getElementById('hud-stage-name').textContent = st.name;
  const trackBadge = document.getElementById('hud-track-status');
  if (st.tracks) {
    trackBadge.textContent = 'COM CARRIS';
    trackBadge.classList.remove('no-tracks');
  } else {
    trackBadge.textContent = index === 9 ? 'TÚNEL DE EUROPA' : 'SEM CARRIS (GELO)';
    trackBadge.classList.add('no-tracks');
  }

  document.getElementById('boss-hud').classList.add('hidden');
  gameState.bossActive = false;
  gameState.boss = null;
}

// ==================== BOSSES E CRIATURAS ====================
// Silhuetas distintas para cada um dos 10 chefes (inspiradas na arte de referência da expedição)
function buildCreature(stageId, scale) {
  const group = new THREE.Group();
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const addEyes = (zx, zy, zz, gap) => {
    const eyeGeo = new THREE.BoxGeometry(0.3 * scale, 0.22 * scale, 0.22 * scale);
    const eL = new THREE.Mesh(eyeGeo, eyeMat); eL.position.set(zx - gap, zy, zz);
    const eR = new THREE.Mesh(eyeGeo, eyeMat); eR.position.set(zx + gap, zy, zz);
    group.add(eL, eR);
  };

  switch (stageId) {
    case 1: { // URSO POLAR CIBERNÉTICO - quadrúpede com placas metálicas e mochila de reator
      const furMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.75 });
      const armorMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.3, emissive: 0x0ea5e9, emissiveIntensity: 0.3 });
      const torso = new THREE.Mesh(new THREE.BoxGeometry(2.0 * scale, 1.5 * scale, 3.2 * scale), furMat);
      torso.position.y = 1.3 * scale;
      const head = new THREE.Mesh(new THREE.BoxGeometry(1.0 * scale, 0.9 * scale, 1.2 * scale), furMat);
      head.position.set(0, 1.5 * scale, 1.9 * scale);
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.5 * scale, 0.4 * scale, 0.6 * scale), furMat);
      snout.position.set(0, 1.35 * scale, 2.5 * scale);
      const pack = new THREE.Mesh(new THREE.BoxGeometry(1.1 * scale, 1.0 * scale, 0.7 * scale), armorMat);
      pack.position.set(0, 1.7 * scale, -1.3 * scale);
      const legGeo = new THREE.BoxGeometry(0.55 * scale, 1.2 * scale, 0.55 * scale);
      [[-0.8, 1.1], [0.8, 1.1], [-0.8, -1.1], [0.8, -1.1]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(legGeo, armorMat);
        leg.position.set(lx * scale, 0.6 * scale, lz * scale);
        group.add(leg);
      });
      group.add(torso, head, snout, pack);
      addEyes(0, 1.55 * scale, 2.45 * scale, 0.18 * scale);
      break;
    }
    case 2: { // ENXAME DE DRONES GLACIAIS - núcleo pequeno + drones orbitantes
      const coreMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3, emissive: 0x38bdf8, emissiveIntensity: 0.4 });
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9 * scale, 0), coreMat);
      core.position.y = 1.6 * scale;
      group.add(core);
      const droneMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.25, emissive: 0x0ea5e9, emissiveIntensity: 0.6 });
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const drone = new THREE.Mesh(new THREE.OctahedronGeometry(0.42 * scale, 0), droneMat);
        drone.position.set(Math.cos(ang) * 2.0 * scale, 1.6 * scale + Math.sin(i) * 0.5 * scale, Math.sin(ang) * 2.0 * scale);
        group.add(drone);
      }
      addEyes(0, 1.6 * scale, 0.7 * scale, 0.25 * scale);
      break;
    }
    case 3: { // TITÃ DE GRANITO CONGELADO - gigante humanoide de rocha e gelo
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.95 });
      const iceMat = new THREE.MeshStandardMaterial({ color: 0xa5f3fc, roughness: 0.3, transparent: true, opacity: 0.85 });
      const torso = new THREE.Mesh(new THREE.BoxGeometry(2.4 * scale, 2.6 * scale, 1.8 * scale), rockMat);
      torso.position.y = 2.0 * scale;
      const shoulderGeo = new THREE.BoxGeometry(1.0 * scale, 1.0 * scale, 1.0 * scale);
      const shL = new THREE.Mesh(shoulderGeo, iceMat); shL.position.set(-1.6 * scale, 2.9 * scale, 0);
      const shR = new THREE.Mesh(shoulderGeo, iceMat); shR.position.set(1.6 * scale, 2.9 * scale, 0);
      const armGeo = new THREE.BoxGeometry(0.7 * scale, 1.9 * scale, 0.7 * scale);
      const armL = new THREE.Mesh(armGeo, rockMat); armL.position.set(-1.6 * scale, 1.2 * scale, 0.2 * scale);
      const armR = new THREE.Mesh(armGeo, rockMat); armR.position.set(1.6 * scale, 1.2 * scale, 0.2 * scale);
      const head = new THREE.Mesh(new THREE.BoxGeometry(1.1 * scale, 1.1 * scale, 1.0 * scale), rockMat);
      head.position.set(0, 3.7 * scale, 0.1 * scale);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.9 * scale, 1.1 * scale, 5), iceMat);
      crown.position.set(0, 4.5 * scale, 0);
      group.add(torso, shL, shR, armL, armR, head, crown);
      addEyes(0, 3.75 * scale, 0.6 * scale, 0.22 * scale);
      break;
    }
    case 4: { // VERME DO LAGO SUBGLACIAL - corpo serpentino segmentado
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.5, emissive: 0x134e4a, emissiveIntensity: 0.4 });
      for (let i = 0; i < 7; i++) {
        const segScale = 1 - i * 0.07;
        const seg = new THREE.Mesh(new THREE.SphereGeometry(0.95 * scale * segScale, 12, 10), bodyMat);
        seg.position.set(Math.sin(i * 0.8) * 1.1 * scale, 1.2 * scale + i * 0.05, 2.0 * scale - i * 1.5 * scale);
        group.add(seg);
      }
      const jaw = new THREE.Mesh(new THREE.ConeGeometry(0.75 * scale, 1.6 * scale, 8), bodyMat);
      jaw.rotation.x = Math.PI / 2;
      jaw.position.set(0, 1.2 * scale, 2.9 * scale);
      group.add(jaw);
      addEyes(0, 1.6 * scale, 2.3 * scale, 0.35 * scale);
      break;
    }
    case 5: { // SENTINELA AURORA-X - entidade cristalina flutuante
      const crystalMat = new THREE.MeshStandardMaterial({ color: 0x34d399, metalness: 0.2, roughness: 0.1, emissive: 0x10b981, emissiveIntensity: 0.8, transparent: true, opacity: 0.9 });
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.6 * scale, 1), crystalMat);
      core.position.y = 2.4 * scale;
      group.add(core);
      for (let i = 0; i < 4; i++) {
        const shard = new THREE.Mesh(new THREE.ConeGeometry(0.4 * scale, 1.6 * scale, 4), crystalMat);
        const ang = (i / 4) * Math.PI * 2;
        shard.position.set(Math.cos(ang) * 2.0 * scale, 2.4 * scale, Math.sin(ang) * 2.0 * scale);
        shard.lookAt(0, 2.4 * scale, 0);
        group.add(shard);
      }
      addEyes(0, 2.4 * scale, 1.5 * scale, 0.3 * scale);
      break;
    }
    case 6: { // GUARDIÃO DO ÚLTIMO CARRIL - golem blindado com motivos ferroviários
      const steel = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.3 });
      const crimson = new THREE.MeshStandardMaterial({ color: 0x991b1b, metalness: 0.5, roughness: 0.4 });
      const torso = new THREE.Mesh(new THREE.BoxGeometry(2.2 * scale, 2.4 * scale, 2.0 * scale), steel);
      torso.position.y = 2.1 * scale;
      const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(1.4 * scale, 1.4 * scale, 0.3 * scale), crimson);
      chestPlate.position.set(0, 2.2 * scale, 1.05 * scale);
      const wheelGeo = new THREE.CylinderGeometry(0.6 * scale, 0.6 * scale, 0.3 * scale, 14);
      [[-1.3, 0.8], [1.3, 0.8], [-1.3, -0.8], [1.3, -0.8]].forEach(([wx, wy]) => {
        const w = new THREE.Mesh(wheelGeo, crimson);
        w.rotation.z = Math.PI / 2;
        w.position.set(wx * scale, wy * scale + 1.2 * scale, 1.0 * scale);
        group.add(w);
      });
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.9 * scale, 0.8 * scale, 0.8 * scale), steel);
      head.position.set(0, 3.6 * scale, 0.3 * scale);
      group.add(torso, chestPlate, head);
      addEyes(0, 3.65 * scale, 0.75 * scale, 0.2 * scale);
      break;
    }
    case 7: { // COLOSSO DA PONTE ORBITAL - mecanismo pesado sobre gelo irregular
      const hull = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35, emissive: 0x1e3a8a, emissiveIntensity: 0.3 });
      const torso = new THREE.Mesh(new THREE.BoxGeometry(2.6 * scale, 2.2 * scale, 2.4 * scale), hull);
      torso.position.y = 2.6 * scale;
      const legGeo = new THREE.CylinderGeometry(0.5 * scale, 0.7 * scale, 2.6 * scale, 10);
      [[-1.3, -1.0], [1.3, -1.0], [-1.3, 1.0], [1.3, 1.0]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(legGeo, hull);
        leg.position.set(lx * scale, 1.3 * scale, lz * scale);
        group.add(leg);
      });
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.85 * scale, 14, 12), hull);
      head.position.set(0, 4.1 * scale, 0.6 * scale);
      group.add(torso, head);
      addEyes(0, 4.15 * scale, 1.25 * scale, 0.25 * scale);
      break;
    }
    case 8: { // ARRAIA CÓSMICA DE GELO - forma achatada com asas largas
      const rayMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.25, transparent: true, opacity: 0.88, emissive: 0x0369a1, emissiveIntensity: 0.5, side: THREE.DoubleSide });
      const body = new THREE.Mesh(new THREE.ConeGeometry(1.8 * scale, 2.6 * scale, 4), rayMat);
      body.rotation.x = Math.PI / 2;
      body.position.y = 2.6 * scale;
      const wingGeo = new THREE.ConeGeometry(2.6 * scale, 0.3 * scale, 3);
      const wingL = new THREE.Mesh(wingGeo, rayMat);
      wingL.rotation.z = Math.PI / 2;
      wingL.position.set(-2.6 * scale, 2.6 * scale, 0);
      const wingR = wingL.clone();
      wingR.rotation.z = -Math.PI / 2;
      wingR.position.x = 2.6 * scale;
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * scale, 0.25 * scale, 2.8 * scale, 8), rayMat);
      tail.rotation.x = Math.PI / 2;
      tail.position.set(0, 2.6 * scale, -2.5 * scale);
      group.add(body, wingL, wingR, tail);
      addEyes(0, 2.75 * scale, 1.1 * scale, 0.3 * scale);
      break;
    }
    case 9: { // COLOSSO DE EUROPA - gigante de gelo cristalino
      const iceMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, metalness: 0.1, roughness: 0.15, emissive: 0x0284c7, emissiveIntensity: 0.4, transparent: true, opacity: 0.92 });
      const coreMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.3 });
      const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(1.9 * scale, 0), coreMat);
      torso.position.y = 2.9 * scale;
      const shellGeo = new THREE.IcosahedronGeometry(2.4 * scale, 0);
      const shell = new THREE.Mesh(shellGeo, iceMat);
      shell.position.y = 2.9 * scale;
      const head = new THREE.Mesh(new THREE.OctahedronGeometry(1.0 * scale, 0), iceMat);
      head.position.set(0, 4.9 * scale, 0.4 * scale);
      group.add(torso, shell, head);
      addEyes(0, 4.95 * scale, 1.1 * scale, 0.28 * scale);
      break;
    }
    default: { // LEVIATÃ DO NÚCLEO DE EUROPA (Setor 10) - serpente marinha colossal
      const skinMat = new THREE.MeshStandardMaterial({ color: 0x075985, roughness: 0.4, emissive: 0x0c4a6e, emissiveIntensity: 0.5 });
      const spikeMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.2, emissive: 0x38bdf8, emissiveIntensity: 0.6 });
      const head = new THREE.Mesh(new THREE.ConeGeometry(1.5 * scale, 3.2 * scale, 7), skinMat);
      head.rotation.x = Math.PI / 2;
      head.position.set(0, 3.2 * scale, 2.6 * scale);
      const jawTop = new THREE.Mesh(new THREE.BoxGeometry(1.4 * scale, 0.3 * scale, 1.6 * scale), skinMat);
      jawTop.position.set(0, 2.6 * scale, 3.6 * scale);
      for (let i = 0; i < 8; i++) {
        const segScale = 1 - i * 0.06;
        const seg = new THREE.Mesh(new THREE.SphereGeometry(1.3 * scale * segScale, 14, 12), skinMat);
        seg.position.set(Math.sin(i * 0.6) * 1.6 * scale, 2.9 * scale, 0.6 * scale - i * 2.1 * scale);
        group.add(seg);
        if (i % 2 === 0) {
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.4 * scale * segScale, 1.1 * scale, 5), spikeMat);
          spike.position.set(0, 3.9 * scale * segScale, 0.6 * scale - i * 2.1 * scale);
          group.add(spike);
        }
      }
      group.add(head, jawTop);
      addEyes(0, 3.4 * scale, 3.9 * scale, 0.4 * scale);
      break;
    }
  }

  group.traverse(obj => { if (obj.isMesh) { obj.castShadow = true; obj.receiveShadow = true; } });
  return group;
}

function spawnStageBoss(stage) {
  gameState.bossActive = true;
  window.soundFX.bossRoar();

  const isFinal = stage.id === 10;
  const scale = isFinal ? 1.5 : 1.0;
  const bossGroup = buildCreature(stage.id, scale);
  bossGroup.position.set(0, 0, 22);
  scene.add(bossGroup);

  const mult = activeRoom?.diff === 'brutal' ? 1.6 : (activeRoom?.diff === 'hard' ? 1.3 : 1);
  const maxHp = Math.round((280 + stage.id * 95) * mult);

  gameState.boss = {
    mesh: bossGroup,
    hp: maxHp,
    maxHp,
    attackTimer: 0,
    phase: 0
  };

  document.getElementById('boss-name-label').textContent = '⚠ ' + stage.boss;
  document.getElementById('boss-hud').classList.remove('hidden');
  document.getElementById('boss-hp-fill').style.width = '100%';
}

function spawnEnemy() {
  const geo = new THREE.BoxGeometry(1.1, 1.4, 1.5);
  const mat = new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0x991b1b, emissiveIntensity: 0.4 });
  const mesh = new THREE.Mesh(geo, mat);
  const side = Math.random() > 0.5 ? 1 : -1;
  mesh.position.set(side * (6 + Math.random() * 8), 1.2, (Math.random() - 0.5) * 16);
  scene.add(mesh);
  gameState.enemies.push({ mesh, hp: 35 + gameState.stageIndex * 8, attackCd: 1.5 });
}

function spawnPickup() {
  const isCoal = Math.random() > 0.45;
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.85, 0.85),
    new THREE.MeshStandardMaterial({
      color: isCoal ? 0xf97316 : 0x38bdf8,
      emissive: isCoal ? 0x9a3412 : 0x0369a1
    })
  );
  // Caixas aparecem nas laterais do comboio ou no convés traseiro
  const onDeck = Math.random() > 0.4;
  mesh.position.set(
    onDeck ? (Math.random() - 0.5) * 2.6 : (Math.random() > 0.5 ? -3.1 : 3.1),
    1.85,
    2 + Math.random() * 6
  );
  scene.add(mesh);
  gameState.pickups.push({ mesh, type: isCoal ? 'coal' : 'scrap', life: 22 });
}

// ==================== ARMAS, INTERAÇÃO E MELHORIAS ====================
function selectWeapon(idx) {
  gameState.weaponIndex = idx;
  [0, 1, 2].forEach(i => {
    document.getElementById('slot-' + (i + 1)).classList.toggle('active', i === idx);
  });
}

function cycleWeaponMobile() {
  selectWeapon((gameState.weaponIndex + 1) % 3);
}

function fireWeapon() {
  if (player.fireCooldown > 0) return;

  // Arma 2: Chave de Reparação
  if (gameState.weaponIndex === 1) {
    player.fireCooldown = 0.45;
    window.soundFX.repairWrench();
    if (gameState.scrapItems > 0 && gameState.trainHp < gameState.maxTrainHp) {
      gameState.scrapItems--;
      gameState.trainHp = Math.min(gameState.maxTrainHp, gameState.trainHp + 22);
    }
    return;
  }

  // Arma 1 (Carabina) ou Arma 3 (Lança-Chamas)
  const isFlame = gameState.weaponIndex === 2;
  player.fireCooldown = isFlame ? 0.14 : 0.32;
  if (isFlame) window.soundFX.shootFlame();
  else window.soundFX.shootRifle();

  const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ'));
  const proj = new THREE.Mesh(
    new THREE.SphereGeometry(isFlame ? 0.28 : 0.14, 8, 8),
    new THREE.MeshBasicMaterial({ color: isFlame ? 0xf97316 : 0x38bdf8 })
  );
  proj.position.copy(camera.position).addScaledVector(dir, 0.8);
  scene.add(proj);

  gameState.projectiles.push({
    mesh: proj,
    vel: dir.multiplyScalar(isFlame ? 34 : 75),
    dmg: (isFlame ? 14 : 26) * (1 + (gameState.weaponLevel - 1) * 0.35),
    life: isFlame ? 0.45 : 1.4
  });
}

function triggerInteract() {
  // Perto da fornalha (z ~ -1.1)
  if (player.pos.distanceTo(new THREE.Vector3(0, 2.3, -0.5)) < 2.6) {
    if (gameState.coalItems > 0) {
      gameState.coalItems--;
      gameState.coalFuel = Math.min(100, gameState.coalFuel + 32);
      window.soundFX.stokeCoal();
    }
    return;
  }

  // Apanhar caixas próximas
  for (let i = gameState.pickups.length - 1; i >= 0; i--) {
    const p = gameState.pickups[i];
    if (player.pos.distanceTo(p.mesh.position) < 3.2) {
      if (p.type === 'coal') gameState.coalItems += 2;
      else gameState.scrapItems += 2;
      window.soundFX.collect();
      scene.remove(p.mesh);
      gameState.pickups.splice(i, 1);
      return;
    }
  }
}

function upgradeTrainOrWeapon() {
  if (gameState.scrapItems < 3) return;
  gameState.scrapItems -= 3;
  gameState.weaponLevel++;
  gameState.maxTrainHp += 20;
  gameState.trainHp = gameState.maxTrainHp;
  window.soundFX.repairWrench();
}

// ==================== CICLO PRINCIPAL (LOOP) ====================
function updateGame(dt) {
  if (!gameState.running || gameState.paused) return;

  const stage = STAGES[gameState.stageIndex];
  player.fireCooldown = Math.max(0, player.fireCooldown - dt);
  if (player.firing) fireWeapon();

  // Consumo de carvão e velocidade do comboio
  const burnRate = (activeRoom?.diff === 'brutal' ? 2.4 : 1.5) * (gameState.blizzard ? 1.3 : 1.0);
  gameState.coalFuel = Math.max(0, gameState.coalFuel - burnRate * dt);
  const speedFactor = gameState.coalFuel > 0 ? (0.45 + (gameState.coalFuel / 100) * 0.75) : 0.12;
  const currentSpeed = gameState.trainSpeed * speedFactor;

  window.soundFX.updateTrainChug(dt, speedFactor, stage.tracks);

  // Rodar rodas da locomotiva
  wheelMeshes.forEach(w => { w.rotation.x -= currentSpeed * dt * 0.35; });

  // Vibração realista do comboio (mais intensa sem carris a partir do Setor 7!)
  const shakeAmp = stage.tracks ? 0.015 : 0.075;
  trainGroup.position.y = Math.sin(performance.now() * 0.025) * shakeAmp;
  trainGroup.rotation.z = stage.tracks ? 0 : Math.sin(performance.now() * 0.018) * 0.022;

  // Luz da fornalha a tremeluzir com o calor
  if (furnaceLight) {
    const flicker = 1.3 + Math.sin(performance.now() * 0.012) * 0.3 + Math.random() * 0.15;
    furnaceLight.intensity = flicker * (gameState.coalFuel > 0 ? 1 : 0.35);
    furnaceMesh.material.emissiveIntensity = 0.6 + flicker * 0.25;
  }

  // Deriva da neve contínua (intensifica-se durante nevascas)
  if (snowPoints) {
    const arr = snowPoints.geometry.attributes.position.array;
    const windX = gameState.blizzard ? 7.5 : 1.2;
    const fallMul = gameState.blizzard ? 2.4 : 1;
    for (let i = 0; i < snowVelocities.length; i++) {
      arr[i * 3] += windX * dt;
      arr[i * 3 + 1] -= snowVelocities[i] * fallMul * dt;
      if (arr[i * 3 + 1] < -1) {
        arr[i * 3 + 1] = 38 + Math.random() * 6;
        arr[i * 3] = player.pos.x + (Math.random() - 0.5) * 90;
        arr[i * 3 + 2] = player.pos.z + (Math.random() - 0.5) * 90;
      }
    }
    snowPoints.geometry.attributes.position.needsUpdate = true;
    snowPoints.position.set(0, 0, 0);
    snowPoints.material.opacity = gameState.blizzard ? 0.95 : 0.6;
  }

  // Ondulação suave da aurora (Setor 5/6)
  if (auroraMesh && auroraMesh.visible) {
    auroraMesh.rotation.z = Math.sin(performance.now() * 0.0003) * 0.05;
    auroraMesh.material.opacity = 0.18 + Math.sin(performance.now() * 0.0007) * 0.08;
  }

  // Movimento do Jogador em 1.ª Pessoa sobre o Comboio
  const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
  const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
  const move = new THREE.Vector3();

  if (player.keys['KeyW'] || player.keys['ArrowUp']) move.add(forward);
  if (player.keys['KeyS'] || player.keys['ArrowDown']) move.sub(forward);
  if (player.keys['KeyA'] || player.keys['ArrowLeft']) move.sub(right);
  if (player.keys['KeyD'] || player.keys['ArrowRight']) move.add(right);
  if (player.joyX !== 0 || player.joyY !== 0) {
    move.addScaledVector(forward, -player.joyY);
    move.addScaledVector(right, player.joyX);
  }

  if (move.lengthSq() > 0) move.normalize().multiplyScalar(6.5 * dt);
  player.pos.add(move);

  // Limites seguros do convés do comboio
  player.pos.x = THREE.MathUtils.clamp(player.pos.x, -1.65, 1.65);
  player.pos.z = THREE.MathUtils.clamp(player.pos.z, -2.5, 8.4);

  // Gravidade e Salto
  player.vel.y -= 18 * dt;
  player.pos.y += player.vel.y * dt;
  if (player.pos.y <= 2.3) {
    player.pos.y = 2.3;
    player.vel.y = 0;
    player.onGround = true;
  }

  camera.position.copy(player.pos);
  camera.position.y += trainGroup.position.y;
  camera.rotation.order = 'YXZ';
  camera.rotation.y = player.yaw;
  camera.rotation.x = player.pitch;

  // Prompt de Interação
  const promptEl = document.getElementById('interaction-prompt');
  if (player.pos.distanceTo(new THREE.Vector3(0, 2.3, -0.5)) < 2.6) {
    promptEl.textContent = `Prima [E] para pôr Carvão na Fornalha (${gameState.coalItems} disponíveis)`;
    promptEl.classList.remove('hidden');
  } else if (gameState.pickups.some(p => player.pos.distanceTo(p.mesh.position) < 3.2)) {
    promptEl.textContent = 'Prima [E] para Apanhar Suprimentos';
    promptEl.classList.remove('hidden');
  } else {
    promptEl.classList.add('hidden');
  }

  // Progresso do Setor e Bosses
  if (!gameState.bossActive) {
    gameState.stageProgress += (currentSpeed * 0.24) * dt;
    if (gameState.stageProgress >= 100) {
      gameState.stageProgress = 100;
      spawnStageBoss(stage);
    }
  } else if (gameState.boss) {
    const b = gameState.boss;
    b.phase += dt * 1.8;
    b.mesh.position.x = Math.sin(b.phase) * 6.5;
    b.mesh.position.z = 16 + Math.cos(b.phase * 0.7) * 4;
    b.attackTimer += dt;
    if (b.attackTimer >= 2.6) {
      b.attackTimer = 0;
      damageTrain(9 + gameState.stageIndex * 1.5);
    }
  }

  // Spawns aleatórios de criaturas, caixas e nevascas
  if (Math.random() < dt * 0.35 && gameState.enemies.length < 4) spawnEnemy();
  if (Math.random() < dt * 0.28 && gameState.pickups.length < 4) spawnPickup();
  if (activeRoom?.mod !== 'blizzard' && Math.random() < dt * 0.04) {
    gameState.blizzard = !gameState.blizzard;
    document.getElementById('blizzard-vignette').style.opacity = gameState.blizzard ? '1' : '0';
    const banner = document.getElementById('event-banner');
    if (gameState.blizzard) {
      banner.classList.remove('hidden');
      setTimeout(() => banner.classList.add('hidden'), 3500);
    }
  }

  // Atualizar Inimigos
  for (let i = gameState.enemies.length - 1; i >= 0; i--) {
    const en = gameState.enemies[i];
    const target = new THREE.Vector3(0, 1.5, 3);
    const dir = target.sub(en.mesh.position);
    if (dir.length() > 2.4) {
      en.mesh.position.addScaledVector(dir.normalize(), 4.5 * dt);
    } else {
      en.attackCd -= dt;
      if (en.attackCd <= 0) {
        en.attackCd = 1.8;
        damageTrain(5);
      }
    }
  }

  // Companheiros AI no Multijogador
  gameState.teammates.forEach(mate => {
    mate.shootTimer += dt;
    if (mate.shootTimer >= 1.4 && (gameState.enemies.length > 0 || gameState.bossActive)) {
      mate.shootTimer = 0;
      if (gameState.bossActive && gameState.boss) {
        damageBoss(14);
      } else if (gameState.enemies[0]) {
        gameState.enemies[0].hp -= 20;
        if (gameState.enemies[0].hp <= 0) {
          scene.remove(gameState.enemies[0].mesh);
          gameState.enemies.shift();
          gameState.kills++;
        }
      }
    }
  });

  // Projéteis
  for (let i = gameState.projectiles.length - 1; i >= 0; i--) {
    const pr = gameState.projectiles[i];
    pr.mesh.position.addScaledVector(pr.vel, dt);
    pr.life -= dt;

    let hit = false;
    if (gameState.bossActive && gameState.boss && pr.mesh.position.distanceTo(gameState.boss.mesh.position) < 4.5) {
      damageBoss(pr.dmg);
      hit = true;
    }

    for (let j = gameState.enemies.length - 1; j >= 0; j--) {
      if (pr.mesh.position.distanceTo(gameState.enemies[j].mesh.position) < 1.5) {
        gameState.enemies[j].hp -= pr.dmg;
        if (gameState.enemies[j].hp <= 0) {
          scene.remove(gameState.enemies[j].mesh);
          gameState.enemies.splice(j, 1);
          gameState.kills++;
          gameState.scrapItems++;
        }
        hit = true;
        break;
      }
    }

    if (hit || pr.life <= 0) {
      scene.remove(pr.mesh);
      gameState.projectiles.splice(i, 1);
    }
  }

  updateHUD();
}

function damageTrain(amount) {
  gameState.trainHp = Math.max(0, gameState.trainHp - amount);
  window.soundFX.hurt();
  const flash = document.getElementById('damage-flash');
  flash.style.opacity = '1';
  setTimeout(() => { flash.style.opacity = '0'; }, 180);

  if (gameState.trainHp <= 0) {
    endExpedition(false);
  }
}

function damageBoss(amount) {
  if (!gameState.boss) return;
  gameState.boss.hp = Math.max(0, gameState.boss.hp - amount);
  document.getElementById('boss-hp-fill').style.width = ((gameState.boss.hp / gameState.boss.maxHp) * 100) + '%';

  if (gameState.boss.hp <= 0) {
    scene.remove(gameState.boss.mesh);
    gameState.boss = null;
    gameState.bossActive = false;
    gameState.kills++;
    gameState.scrapItems += 3;
    gameState.coalItems += 2;
    window.soundFX.trainHorn();

    if (gameState.stageIndex >= STAGES.length - 1) {
      endExpedition(true);
    } else {
      gameState.stageIndex++;
      gameState.stageProgress = 0;
      if (gameState.stageIndex === 9) {
        // Colisão dramática no túnel de Europa após o Setor 9
        damageTrain(15);
      }
      applyStageEnvironment(gameState.stageIndex);
    }
  }
}

function updateHUD() {
  document.getElementById('hud-stage-progress').style.width = gameState.stageProgress + '%';
  document.getElementById('bar-hp').style.width = gameState.playerHp + '%';
  document.getElementById('bar-train').style.width = ((gameState.trainHp / gameState.maxTrainHp) * 100) + '%';
  document.getElementById('bar-coal').style.width = gameState.coalFuel + '%';
  document.getElementById('inv-coal').textContent = gameState.coalItems;
  document.getElementById('inv-scrap').textContent = gameState.scrapItems;
}

function togglePause() {
  if (!gameState.running) return;
  gameState.paused = !gameState.paused;
  document.getElementById('pause-modal').classList.toggle('hidden', !gameState.paused);
  if (gameState.paused && document.exitPointerLock) document.exitPointerLock();
}

function endExpedition(victory) {
  gameState.running = false;
  if (document.exitPointerLock) document.exitPointerLock();
  document.getElementById('hud').classList.add('hidden');
  document.getElementById('gameover-modal').classList.remove('hidden');
  document.getElementById('end-title').textContent = victory ? '🏆 VITÓRIA EM EUROPA!' : '💀 EXPEDIÇÃO CONGELADA';
  document.getElementById('end-desc').textContent = victory
    ? 'Derrotaste o Leviatã do Núcleo de Europa e conquistaste a rota glacial interplanetária!'
    : 'A locomotiva foi destruída pelas criaturas ou pelo frio implacável.';
  document.getElementById('end-stage').textContent = `${gameState.stageIndex + 1} / 10`;
  document.getElementById('end-kills').textContent = gameState.kills;
}

function restartCurrentRun() {
  launchGame(gameState.mode);
}

function quitToMainMenu() {
  gameState.running = false;
  if (document.exitPointerLock) document.exitPointerLock();
  document.getElementById('hud').classList.add('hidden');
  document.getElementById('pause-modal').classList.add('hidden');
  document.getElementById('gameover-modal').classList.add('hidden');
  document.getElementById('main-menu').classList.remove('hidden');
}

// ==================== EVENTOS DE INPUT (PC E MOBILE) ====================
window.addEventListener('keydown', e => {
  player.keys[e.code] = true;
  if (e.code === 'Digit1') selectWeapon(0);
  if (e.code === 'Digit2') selectWeapon(1);
  if (e.code === 'Digit3') selectWeapon(2);
  if (e.code === 'KeyE') triggerInteract();
  if (e.code === 'Space' && player.onGround) {
    player.vel.y = 7.2;
    player.onGround = false;
  }
  if (e.code === 'Escape' && gameState.running) togglePause();
});

window.addEventListener('keyup', e => { player.keys[e.code] = false; });

window.addEventListener('mousemove', e => {
  if (!gameState.running || gameState.paused) return;
  if (document.pointerLockElement === document.body) {
    const sens = 0.0018 * (settings.sensitivity / 5);
    player.yaw -= e.movementX * sens;
    player.pitch = THREE.MathUtils.clamp(player.pitch - e.movementY * sens, -1.2, 1.2);
  }
});

window.addEventListener('mousedown', e => {
  if (!gameState.running || gameState.paused) return;
  if (e.button === 0) {
    if (document.body.requestPointerLock && settings.controls !== 'mobile' && document.pointerLockElement !== document.body) {
      document.body.requestPointerLock().catch(() => {});
    }
    player.firing = true;
  }
});

window.addEventListener('mouseup', () => { player.firing = false; });

// Controlos Táteis (Joystick e Câmara)
const joyZone = document.getElementById('joystick-zone');
const joyKnob = document.getElementById('joystick-knob');
if (joyZone) {
  joyZone.addEventListener('touchmove', e => {
    e.preventDefault();
    const touch = e.touches[0];
    const rect = joyZone.getBoundingClientRect();
    const dx = THREE.MathUtils.clamp((touch.clientX - (rect.left + 55)) / 40, -1, 1);
    const dy = THREE.MathUtils.clamp((touch.clientY - (rect.top + 55)) / 40, -1, 1);
    player.joyX = dx;
    player.joyY = dy;
    joyKnob.style.transform = `translate(${dx * 28}px, ${dy * 28}px)`;
  }, { passive: false });

  joyZone.addEventListener('touchend', () => {
    player.joyX = 0;
    player.joyY = 0;
    joyKnob.style.transform = 'translate(0px, 0px)';
  });
}

let lastTouchX = 0, lastTouchY = 0;
const lookZone = document.getElementById('look-zone');
if (lookZone) {
  lookZone.addEventListener('touchstart', e => {
    lastTouchX = e.touches[0].clientX;
    lastTouchY = e.touches[0].clientY;
  }, { passive: true });

  lookZone.addEventListener('touchmove', e => {
    const t = e.touches[0];
    const sens = 0.005 * (settings.sensitivity / 5);
    player.yaw -= (t.clientX - lastTouchX) * sens;
    player.pitch = THREE.MathUtils.clamp(player.pitch - (t.clientY - lastTouchY) * sens, -1.2, 1.2);
    lastTouchX = t.clientX;
    lastTouchY = t.clientY;
  }, { passive: true });
}

function mobileFire(state) { player.firing = state; }
function mobileJump() {
  if (player.onGround) {
    player.vel.y = 7.2;
    player.onGround = false;
  }
}

window.addEventListener('resize', () => {
  if (camera && renderer) {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
});

// Loop de Renderização Principal
function animate() {
  requestAnimationFrame(animate);
  if (clock && gameState.running) {
    const dt = Math.min(clock.getDelta(), 0.1);
    updateGame(dt);
    renderer.render(scene, camera);
  }
  if (previewRenderer && previewAvatarMesh) {
    previewAvatarMesh.rotation.y += 0.015;
    previewRenderer.render(previewScene, previewCamera);
  }
  if (editorRenderer && editorAvatarMesh) {
    editorAvatarMesh.rotation.y += 0.015;
    editorRenderer.render(editorScene, editorCamera);
  }
}
animate();
