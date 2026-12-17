// ANTARCTIC EXPRESS: RUMO A EUROPA - Motor 2D Lateral (Canvas, pixel art) + Lógica de Jogo
// Vista: terceira pessoa, lateral, com perspetiva ligeiramente de cima (parede atrás/acima, chão em baixo)

const STAGES = [
  { id: 1, name: "SETOR 1: ESTAÇÃO MCMURDO", tracks: true, boss: "URSO POLAR CIBERNÉTICO", sky: "#1e3a5f", ground: "#9fb4c9" },
  { id: 2, name: "SETOR 2: PLANÍCIE DE ROSS", tracks: true, boss: "ENXAME DE DRONES GLACIAIS", sky: "#1d4ed8", ground: "#b7c6d9" },
  { id: 3, name: "SETOR 3: MONTES TRANSANTÁRTICOS", tracks: true, boss: "TITÃ DE GRANITO CONGELADO", sky: "#334155", ground: "#8fa0b3" },
  { id: 4, name: "SETOR 4: ABISMO VOSTOK", tracks: true, boss: "VERME DO LAGO SUBGLACIAL", sky: "#172033", ground: "#5c6c80" },
  { id: 5, name: "SETOR 5: AURORA MAGNÉTICA", tracks: true, boss: "SENTINELA AURORA-X", sky: "#07362b", ground: "#7fae95", aurora: true },
  { id: 6, name: "SETOR 6: CÂNION DO FIM DO MUNDO", tracks: true, boss: "GUARDIÃO DO ÚLTIMO CARRIL", sky: "#3a1030", ground: "#b98fae", aurora: true },
  { id: 7, name: "SETOR 7: PONTE DE GELO INTERPLANETÁRIA", tracks: false, boss: "COLOSSO DA PONTE ORBITAL", sky: "#1e1b4b", ground: "#a6b3e8" },
  { id: 8, name: "SETOR 8: MAR CONGELADO DE JÚPITER", tracks: false, boss: "ARRAIA CÓSMICA DE GELO", sky: "#452007", ground: "#e0ad7a" },
  { id: 9, name: "SETOR 9: CROSTA EXTERIOR DE EUROPA", tracks: false, boss: "COLOSSO DE EUROPA", sky: "#172554", ground: "#8fc3e8" },
  { id: 10, name: "SETOR 10: TÚNEL ABISSAL DE EUROPA", tracks: false, boss: "LEVIATÃ DO NÚCLEO DE EUROPA", sky: "#020617", ground: "#123049", tunnel: true }
];

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }

// Estado Global do Utilizador e Definições
let currentUser = null;
let authMode = 'login';
let settings = { sound: true, controls: 'auto', gameMode: 'campaign', sensitivity: 5 };

let avatarConfig = {
  head: '#c98a6b',   // tom de pele
  torso: '#8f2f3d',  // cor do casaco (rampa "cloth")
  arms: '#5fa8c9',   // tom dos óculos de neve (rampa "ice")
  legs: '#6b4532',   // cor das calças/botas (rampa "leather")
  hat: 'ushanka'
};

// Estado Multijogador
let activeRoom = null;
let mockRooms = [
  { code: '104928', name: 'Expresso Luso-Polar', diff: 'normal', pvp: 'off', mod: 'standard', players: ['CapitãoTuga', 'GeloMan'] },
  { code: '774120', name: 'Caçadores de Europa', diff: 'hard', pvp: 'on', mod: 'blizzard', players: ['ProRobloxPT'] }
];

// ==================== CARREGAMENTO DE SPRITES (gerados no Pixelwright) ====================
const SPRITE_BASE = 'assets/sprites/maquinista/';
const ANIM_FRAMES = {
  idle: 4, walk: 11, jump: 4, shoot: 5
};
const rawSprites = {}; // nome -> [Image,...]
const spriteLoadPromises = [];

Object.entries(ANIM_FRAMES).forEach(([anim, count]) => {
  rawSprites[anim] = [];
  for (let i = 0; i < count; i++) {
    const img = new Image();
    const p = new Promise(res => { img.onload = res; img.onerror = res; });
    img.src = `${SPRITE_BASE}${anim}_${String(i).padStart(2, '0')}.png`;
    rawSprites[anim].push(img);
    spriteLoadPromises.push(p);
  }
});

const bgImage = new Image();
spriteLoadPromises.push(new Promise(res => { bgImage.onload = res; bgImage.onerror = res; }));
bgImage.src = 'assets/scene/vagao_background.png';

// Rampas de cor originais do pixel art (para recoloração por canvas, cores aproximadas em RGB)
const RAMPS = {
  cloth: [[90, 31, 46], [143, 47, 61], [196, 72, 63]],   // casaco (torso/braço/manga)
  leather: [[62, 42, 34], [107, 69, 50]],                 // calças, botas e capuz
  ice: [[42, 106, 143], [95, 168, 201], [169, 220, 239]], // óculos de neve
  skin: [[140, 90, 74], [201, 138, 107], [236, 192, 160]] // pele
};

function hexToRgb(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Deriva uma rampa de tons a partir de uma cor base, mantendo o contraste relativo da rampa original
function deriveRamp(baseHex, originalRamp) {
  const base = hexToRgb(baseHex);
  const mid = originalRamp[Math.floor(originalRamp.length / 2)];
  return originalRamp.map(step => {
    const factor = (step[0] + step[1] + step[2]) / (mid[0] + mid[1] + mid[2] || 1);
    return [
      clamp(Math.round(base[0] * factor), 0, 255),
      clamp(Math.round(base[1] * factor), 0, 255),
      clamp(Math.round(base[2] * factor), 0, 255)
    ];
  });
}

function colorDist(a, b) {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
}

// Recolore um frame (Image) trocando pixels de cada rampa reconhecida pela rampa derivada da cor escolhida
function recolorFrame(img, cfg) {
  const off = document.createElement('canvas');
  off.width = img.width || 32;
  off.height = img.height || 32;
  const ictx = off.getContext('2d');
  if (!img.complete || img.naturalWidth === 0) return off;
  ictx.drawImage(img, 0, 0);
  const data = ictx.getImageData(0, 0, off.width, off.height);
  const px = data.data;

  const clothRamp = deriveRamp(cfg.torso, RAMPS.cloth);
  const leatherRamp = deriveRamp(cfg.legs, RAMPS.leather);
  const iceRamp = deriveRamp(cfg.arms, RAMPS.ice);
  const skinRamp = deriveRamp(cfg.head, RAMPS.skin);

  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] === 0) continue;
    const cur = [px[i], px[i + 1], px[i + 2]];
    let best = null, bestDist = 26, bestRamp = null, bestIdx = -1;
    [[RAMPS.cloth, clothRamp], [RAMPS.leather, leatherRamp], [RAMPS.ice, iceRamp], [RAMPS.skin, skinRamp]].forEach(([orig, derived]) => {
      orig.forEach((step, idx) => {
        const d = colorDist(cur, step);
        if (d < bestDist) { bestDist = d; bestRamp = derived; bestIdx = idx; }
      });
    });
    if (bestRamp) {
      px[i] = bestRamp[bestIdx][0];
      px[i + 1] = bestRamp[bestIdx][1];
      px[i + 2] = bestRamp[bestIdx][2];
    }
  }
  ictx.putImageData(data, 0, 0);
  return off;
}

let tintedCache = {}; // "anim_i" -> canvas, invalidado quando o avatar muda
function invalidateTint() { tintedCache = {}; }
function getTintedFrame(anim, i) {
  const key = anim + '_' + i;
  if (!tintedCache[key]) {
    tintedCache[key] = recolorFrame(rawSprites[anim][i], avatarConfig);
  }
  return tintedCache[key];
}

// ==================== MOTOR 2D E ESTADO DE JOGO ====================
let canvas, ctx;
let previewCanvas, previewCtx, editorCanvas, editorCtx;
let lastTime = 0;
let bgScrollX = 0;

let gameState = {
  running: false, paused: false, mode: 'solo',
  stageIndex: 0, stageProgress: 0,
  trainSpeed: 90, trainHp: 100, maxTrainHp: 100,
  coalFuel: 75, playerHp: 100,
  coalItems: 4, scrapItems: 3,
  weaponIndex: 0, weaponLevel: 1,
  kills: 0, blizzard: false,
  bossActive: false, boss: null,
  enemies: [], pickups: [], projectiles: [], teammates: []
};

const player = {
  x: 0.5, // 0..1 posição relativa no convés (horizontal)
  y: 0,   // deslocamento vertical (salto)
  vy: 0,
  onGround: true,
  facing: 1, // 1 direita, -1 esquerda
  anim: 'idle',
  frame: 0,
  frameTimer: 0,
  moving: false,
  keys: {},
  joyX: 0,
  firing: false,
  fireCooldown: 0
};

const FURNACE_X = 0.12; // posição relativa da fornalha no convés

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
    if (db[user]) { err.textContent = 'Esse nome de maquinista já existe!'; return; }
    db[user] = { pass, avatar: avatarConfig };
    localStorage.setItem('ae_users', JSON.stringify(db));
  } else {
    if (!db[user] || db[user].pass !== pass) { err.textContent = 'Conta não encontrada ou palavra-passe incorreta!'; return; }
    if (db[user].avatar) avatarConfig = db[user].avatar;
  }
  loginSuccess(user);
}

function quickGuestLogin() {
  loginSuccess('Maquinista_' + Math.floor(100 + Math.random() * 899));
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

// ==================== PRÉ-VISUALIZAÇÃO DO AVATAR (sprite 2D recolorido) ====================
function initAvatarPreviews() {
  const menuContainer = document.getElementById('avatar-preview-container');
  if (menuContainer && !previewCanvas) {
    previewCanvas = document.createElement('canvas');
    previewCanvas.width = 160; previewCanvas.height = 200;
    previewCanvas.style.width = '100%';
    previewCanvas.style.imageRendering = 'pixelated';
    previewCtx = previewCanvas.getContext('2d');
    previewCtx.imageSmoothingEnabled = false;
    menuContainer.innerHTML = '';
    menuContainer.appendChild(previewCanvas);
  }
  invalidateTint();
}

function openAvatarModal() {
  document.getElementById('avatar-modal').classList.remove('hidden');
  document.getElementById('av-head').value = avatarConfig.head;
  document.getElementById('av-torso').value = avatarConfig.torso;
  document.getElementById('av-arms').value = avatarConfig.arms;
  document.getElementById('av-legs').value = avatarConfig.legs;
  document.getElementById('av-hat').value = avatarConfig.hat;

  const box = document.getElementById('avatar-editor-preview');
  if (box && !editorCanvas) {
    editorCanvas = document.createElement('canvas');
    editorCanvas.width = 220; editorCanvas.height = 240;
    editorCanvas.style.width = '100%';
    editorCanvas.style.imageRendering = 'pixelated';
    editorCtx = editorCanvas.getContext('2d');
    editorCtx.imageSmoothingEnabled = false;
    box.innerHTML = '';
    box.appendChild(editorCanvas);
  }
  invalidateTint();
}

function updateAvatarColors() {
  avatarConfig.head = document.getElementById('av-head').value;
  avatarConfig.torso = document.getElementById('av-torso').value;
  avatarConfig.arms = document.getElementById('av-arms').value;
  avatarConfig.legs = document.getElementById('av-legs').value;
  avatarConfig.hat = document.getElementById('av-hat').value;
  invalidateTint();
}

function saveAvatarAndClose() {
  const db = JSON.parse(localStorage.getItem('ae_users') || '{}');
  if (currentUser && db[currentUser]) {
    db[currentUser].avatar = avatarConfig;
    localStorage.setItem('ae_users', JSON.stringify(db));
  }
  closeAllModals();
}

function drawAvatarAccessory(targetCtx, cx, cy, scale) {
  // O dropdown de chapéu desenha um pequeno acessório extra sobre a cabeça, já que o sprite base inclui o capuz
  targetCtx.save();
  targetCtx.translate(cx, cy);
  if (avatarConfig.hat === 'conductor') {
    targetCtx.fillStyle = '#1e293b';
    targetCtx.fillRect(-6 * scale, -46 * scale, 14 * scale, 4 * scale);
  } else if (avatarConfig.hat === 'visor') {
    targetCtx.fillStyle = '#7dd3fc';
    targetCtx.globalAlpha = 0.55;
    targetCtx.fillRect(-4 * scale, -40 * scale, 12 * scale, 3 * scale);
  }
  targetCtx.restore();
}

function renderAvatarPreview(targetCtx, canvasEl, t) {
  if (!targetCtx) return;
  targetCtx.clearRect(0, 0, canvasEl.width, canvasEl.height);
  const grad = targetCtx.createLinearGradient(0, 0, 0, canvasEl.height);
  grad.addColorStop(0, '#0f2942');
  grad.addColorStop(1, '#1b3a57');
  targetCtx.fillStyle = grad;
  targetCtx.fillRect(0, 0, canvasEl.width, canvasEl.height);

  const frameIdx = Math.floor((t / 400) % ANIM_FRAMES.idle);
  const sprite = getTintedFrame('idle', frameIdx);
  const scale = Math.floor(canvasEl.width / 40);
  const dw = 32 * scale, dh = 32 * scale;
  const dx = (canvasEl.width - dw) / 2;
  const dy = canvasEl.height - dh - 10;
  targetCtx.imageSmoothingEnabled = false;
  targetCtx.drawImage(sprite, dx, dy, dw, dh);
  drawAvatarAccessory(targetCtx, canvasEl.width / 2, dy + dh, scale / 4);
}

// ==================== MENUS E MULTIJOGADOR ====================
function closeAllModals() {
  ['play-modal', 'mp-hub-modal', 'mp-lobby-modal', 'avatar-modal', 'settings-modal', 'howto-modal'].forEach(id => {
    document.getElementById(id).classList.add('hidden');
  });
}

function openPlayModal() { closeAllModals(); document.getElementById('play-modal').classList.remove('hidden'); }
function openHowToModal() { closeAllModals(); document.getElementById('howto-modal').classList.remove('hidden'); }

let settingsReturnTarget = 'menu';
function openSettingsModal(from) {
  settingsReturnTarget = from;
  closeAllModals();
  document.getElementById('settings-modal').classList.remove('hidden');
}
function closeSettingsModal() { document.getElementById('settings-modal').classList.add('hidden'); }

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
  if (gameState.running && showMobile) mobEl.classList.remove('hidden');
  else mobEl.classList.add('hidden');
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
    room = { code, name: 'Comboio #' + code, diff: 'normal', pvp: 'off', mod: 'standard', players: ['Anfitrião_' + code.slice(0, 2), currentUser] };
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
  document.getElementById('lobby-mod-status').textContent = 'Modo: ' + activeRoom.mod;
  const grid = document.getElementById('lobby-players-list');
  grid.innerHTML = activeRoom.players.map(p => `<div class="glass-panel" style="padding:10px;text-align:center">${p}</div>`).join('');
}

function leaveLobby() {
  activeRoom = null;
  closeAllModals();
  document.getElementById('mp-hub-modal').classList.remove('hidden');
}

function startSoloGame() { activeRoom = null; launchGame('solo'); }
function launchMultiplayerMatch() { launchGame('multiplayer'); }

// ==================== INÍCIO E GESTÃO DE PARTIDA ====================
function initCanvas() {
  canvas = document.getElementById('game-canvas');
  ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
}

function resizeCanvas() {
  if (!canvas) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function launchGame(mode) {
  closeAllModals();
  document.getElementById('main-menu').classList.add('hidden');
  document.getElementById('gameover-modal').classList.add('hidden');
  document.getElementById('pause-modal').classList.add('hidden');
  document.getElementById('hud').classList.remove('hidden');

  if (!canvas) initCanvas();

  Object.assign(gameState, {
    running: true, paused: false, mode,
    stageIndex: 0, stageProgress: 0,
    trainSpeed: settings.gameMode === 'turbo' ? 125 : 90,
    trainHp: 100, maxTrainHp: 100,
    coalFuel: activeRoom?.mod === 'rich_coal' ? 100 : 75,
    playerHp: 100,
    coalItems: activeRoom?.mod === 'rich_coal' ? 8 : 4,
    scrapItems: 3,
    weaponIndex: 0, weaponLevel: 1, kills: 0,
    blizzard: activeRoom?.mod === 'blizzard',
    bossActive: false, boss: null,
    enemies: [], pickups: [], projectiles: [], teammates: []
  });

  player.x = 0.5; player.y = 0; player.vy = 0; player.onGround = true;
  player.anim = 'idle'; player.frame = 0; player.frameTimer = 0;
  bgScrollX = 0;

  if (mode === 'multiplayer' && activeRoom) {
    activeRoom.players.slice(1).forEach((name, i) => {
      gameState.teammates.push({ name, xRel: 0.3 + i * 0.15, shootTimer: 0 });
    });
  }

  applyStageEnvironment(0);
  selectWeapon(0);
  updateControlVisibility();
  window.soundFX.trainHorn();
  lastTime = performance.now();
}

function applyStageEnvironment(index) {
  const st = STAGES[index];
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

// ==================== BOSSES E CRIATURAS (silhuetas 2D proceduralmente desenhadas) ====================
function spawnStageBoss(stage) {
  gameState.bossActive = true;
  window.soundFX.bossRoar();
  const isFinal = stage.id === 10;
  const mult = activeRoom?.diff === 'brutal' ? 1.6 : (activeRoom?.diff === 'hard' ? 1.3 : 1);
  const maxHp = Math.round((280 + stage.id * 95) * mult);

  gameState.boss = {
    id: stage.id, hp: maxHp, maxHp,
    xRel: 0.92, phase: 0, attackTimer: 0,
    scale: isFinal ? 1.5 : 1.0
  };

  document.getElementById('boss-name-label').textContent = '⚠ ' + stage.boss;
  document.getElementById('boss-hud').classList.remove('hidden');
  document.getElementById('boss-hp-fill').style.width = '100%';
}

function spawnEnemy() {
  gameState.enemies.push({
    xRel: 1.05 + Math.random() * 0.15,
    hp: 35 + gameState.stageIndex * 8,
    attackCd: 1.5,
    bob: Math.random() * 10
  });
}

function spawnPickup() {
  const isCoal = Math.random() > 0.45;
  gameState.pickups.push({
    xRel: 0.15 + Math.random() * 0.7,
    type: isCoal ? 'coal' : 'scrap',
    life: 22,
    bob: Math.random() * 10
  });
}

// ==================== ARMAS, INTERAÇÃO E MELHORIAS ====================
function selectWeapon(idx) {
  gameState.weaponIndex = idx;
  [0, 1, 2].forEach(i => document.getElementById('slot-' + (i + 1)).classList.toggle('active', i === idx));
}

function cycleWeaponMobile() { selectWeapon((gameState.weaponIndex + 1) % 3); }

function fireWeapon() {
  if (player.fireCooldown > 0) return;

  if (gameState.weaponIndex === 1) { // Chave de reparação
    player.fireCooldown = 0.45;
    window.soundFX.repairWrench();
    if (gameState.scrapItems > 0 && gameState.trainHp < gameState.maxTrainHp) {
      gameState.scrapItems--;
      gameState.trainHp = Math.min(gameState.maxTrainHp, gameState.trainHp + 22);
    }
    return;
  }

  const isFlame = gameState.weaponIndex === 2;
  player.fireCooldown = isFlame ? 0.14 : 0.32;
  player.anim = 'shoot'; player.frame = 0; player.frameTimer = 0;
  if (isFlame) window.soundFX.shootFlame(); else window.soundFX.shootRifle();

  gameState.projectiles.push({
    xRel: player.x, dir: player.facing,
    speed: isFlame ? 1.1 : 2.1,
    dmg: (isFlame ? 14 : 26) * (1 + (gameState.weaponLevel - 1) * 0.35),
    life: isFlame ? 0.5 : 1.0
  });
}

function triggerInteract() {
  if (Math.abs(player.x - FURNACE_X) < 0.06) {
    if (gameState.coalItems > 0) {
      gameState.coalItems--;
      gameState.coalFuel = Math.min(100, gameState.coalFuel + 32);
      window.soundFX.stokeCoal();
    }
    return;
  }
  for (let i = gameState.pickups.length - 1; i >= 0; i--) {
    const p = gameState.pickups[i];
    if (Math.abs(player.x - p.xRel) < 0.07) {
      if (p.type === 'coal') gameState.coalItems += 2; else gameState.scrapItems += 2;
      window.soundFX.collect();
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

  const burnRate = (activeRoom?.diff === 'brutal' ? 2.4 : 1.5) * (gameState.blizzard ? 1.3 : 1.0);
  gameState.coalFuel = Math.max(0, gameState.coalFuel - burnRate * dt);
  const speedFactor = gameState.coalFuel > 0 ? (0.45 + (gameState.coalFuel / 100) * 0.75) : 0.12;
  const currentSpeed = gameState.trainSpeed * speedFactor;

  window.soundFX.updateTrainChug(dt, speedFactor, stage.tracks);
  bgScrollX -= currentSpeed * dt * (gameState.bossActive ? 0 : 1);

  // Movimento do jogador (horizontal, convés limitado)
  let moveDir = 0;
  if (player.keys['KeyA'] || player.keys['ArrowLeft']) moveDir -= 1;
  if (player.keys['KeyD'] || player.keys['ArrowRight']) moveDir += 1;
  if (player.joyX !== 0) moveDir += player.joyX;
  moveDir = clamp(moveDir, -1, 1);

  player.moving = Math.abs(moveDir) > 0.08;
  if (player.moving) {
    player.facing = moveDir > 0 ? 1 : -1;
    player.x = clamp(player.x + moveDir * 0.26 * dt, 0.04, 0.96);
  }

  // Salto
  player.vy -= 20 * dt;
  player.y += player.vy * dt;
  if (player.y <= 0) { player.y = 0; player.vy = 0; player.onGround = true; }

  // Animação
  const prevAnim = player.anim;
  if (player.fireCooldown > 0.28 && player.anim === 'shoot') {
    // mantém pose de disparo um instante
  } else if (!player.onGround) {
    player.anim = 'jump';
  } else if (player.moving) {
    player.anim = 'walk';
  } else {
    player.anim = 'idle';
  }
  if (player.anim !== prevAnim) { player.frame = 0; player.frameTimer = 0; }
  const animLen = ANIM_FRAMES[player.anim];
  player.frameTimer += dt;
  const frameDur = player.anim === 'walk' ? 0.09 : player.anim === 'shoot' ? 0.07 : 0.18;
  if (player.frameTimer >= frameDur) {
    player.frameTimer = 0;
    player.frame = (player.frame + 1) % animLen;
    if (player.anim === 'shoot' && player.frame === 0) player.anim = 'idle';
  }
  player.frame = clamp(player.frame, 0, animLen - 1);

  // Vibração do comboio (mais intensa sem carris)
  canvasShake = stage.tracks ? 1 : 4;

  // Interação prompt
  const promptEl = document.getElementById('interaction-prompt');
  if (Math.abs(player.x - FURNACE_X) < 0.06) {
    promptEl.textContent = `Prima [E] para pôr Carvão na Fornalha (${gameState.coalItems} disponíveis)`;
    promptEl.classList.remove('hidden');
  } else if (gameState.pickups.some(p => Math.abs(player.x - p.xRel) < 0.07)) {
    promptEl.textContent = 'Prima [E] para Apanhar Suprimentos';
    promptEl.classList.remove('hidden');
  } else {
    promptEl.classList.add('hidden');
  }

  // Progresso do setor / boss
  if (!gameState.bossActive) {
    gameState.stageProgress += (currentSpeed * 0.1) * dt;
    if (gameState.stageProgress >= 100) {
      gameState.stageProgress = 100;
      spawnStageBoss(stage);
    }
  } else if (gameState.boss) {
    const b = gameState.boss;
    b.phase += dt * 1.6;
    b.xRel = 0.9 + Math.sin(b.phase) * 0.04;
    b.attackTimer += dt;
    if (b.attackTimer >= 2.6) {
      b.attackTimer = 0;
      damageTrain(9 + gameState.stageIndex * 1.5);
    }
  }

  if (Math.random() < dt * 0.35 && gameState.enemies.length < 4 && !gameState.bossActive) spawnEnemy();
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

  // Inimigos avançam para o jogador
  for (let i = gameState.enemies.length - 1; i >= 0; i--) {
    const en = gameState.enemies[i];
    if (en.xRel > 0.78) {
      en.xRel -= 0.12 * dt;
    } else {
      en.attackCd -= dt;
      if (en.attackCd <= 0) { en.attackCd = 1.8; damageTrain(5); }
    }
  }

  // Companheiros IA (multijogador)
  gameState.teammates.forEach(mate => {
    mate.shootTimer += dt;
    if (mate.shootTimer >= 1.4 && (gameState.enemies.length > 0 || gameState.bossActive)) {
      mate.shootTimer = 0;
      if (gameState.bossActive && gameState.boss) {
        damageBoss(14);
      } else if (gameState.enemies[0]) {
        gameState.enemies[0].hp -= 20;
        if (gameState.enemies[0].hp <= 0) { gameState.enemies.shift(); gameState.kills++; }
      }
    }
  });

  // Projéteis
  for (let i = gameState.projectiles.length - 1; i >= 0; i--) {
    const pr = gameState.projectiles[i];
    pr.xRel += pr.dir * pr.speed * dt;
    pr.life -= dt;
    let hit = false;
    if (gameState.bossActive && gameState.boss && Math.abs(pr.xRel - gameState.boss.xRel) < 0.05) {
      damageBoss(pr.dmg); hit = true;
    }
    for (let j = gameState.enemies.length - 1; j >= 0; j--) {
      if (Math.abs(pr.xRel - gameState.enemies[j].xRel) < 0.035) {
        gameState.enemies[j].hp -= pr.dmg;
        if (gameState.enemies[j].hp <= 0) {
          gameState.enemies.splice(j, 1);
          gameState.kills++; gameState.scrapItems++;
        }
        hit = true; break;
      }
    }
    if (hit || pr.life <= 0 || pr.xRel < -0.1 || pr.xRel > 1.1) gameState.projectiles.splice(i, 1);
  }

  updateHUD();
}

function damageTrain(amount) {
  gameState.trainHp = Math.max(0, gameState.trainHp - amount);
  window.soundFX.hurt();
  const flash = document.getElementById('damage-flash');
  flash.style.opacity = '1';
  setTimeout(() => { flash.style.opacity = '0'; }, 180);
  if (gameState.trainHp <= 0) endExpedition(false);
}

function damageBoss(amount) {
  if (!gameState.boss) return;
  gameState.boss.hp = Math.max(0, gameState.boss.hp - amount);
  document.getElementById('boss-hp-fill').style.width = ((gameState.boss.hp / gameState.boss.maxHp) * 100) + '%';
  if (gameState.boss.hp <= 0) {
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
      if (gameState.stageIndex === 9) damageTrain(15); // colisão no túnel de Europa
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
}

function endExpedition(victory) {
  gameState.running = false;
  document.getElementById('hud').classList.add('hidden');
  document.getElementById('gameover-modal').classList.remove('hidden');
  document.getElementById('end-title').textContent = victory ? '🏆 VITÓRIA EM EUROPA!' : '💀 EXPEDIÇÃO CONGELADA';
  document.getElementById('end-desc').textContent = victory
    ? 'Derrotaste o Leviatã do Núcleo de Europa e conquistaste a rota glacial interplanetária!'
    : 'A locomotiva foi destruída pelas criaturas ou pelo frio implacável.';
  document.getElementById('end-stage').textContent = `${gameState.stageIndex + 1} / 10`;
  document.getElementById('end-kills').textContent = gameState.kills;
}

function restartCurrentRun() { launchGame(gameState.mode); }

function quitToMainMenu() {
  gameState.running = false;
  document.getElementById('hud').classList.add('hidden');
  document.getElementById('pause-modal').classList.add('hidden');
  document.getElementById('gameover-modal').classList.add('hidden');
  document.getElementById('main-menu').classList.remove('hidden');
}

// ==================== RENDERIZAÇÃO 2D ====================
let canvasShake = 1;
let snowFlakes = [];
for (let i = 0; i < 140; i++) {
  snowFlakes.push({ x: Math.random(), y: Math.random(), speed: 0.1 + Math.random() * 0.2, size: 1 + Math.random() * 2 });
}

function drawBackground(stage, w, h) {
  // Céu em gradiente conforme o setor
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, stage.sky);
  grad.addColorStop(1, shadeColor(stage.sky, 25));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Júpiter no horizonte (setor 5+)
  if (gameState.stageIndex >= 4 && !stage.tunnel) {
    ctx.save();
    ctx.globalAlpha = 0.85;
    const jr = h * 0.22;
    const jx = w * 0.78, jy = h * 0.22;
    const jGrad = ctx.createRadialGradient(jx - jr * 0.3, jy - jr * 0.3, jr * 0.1, jx, jy, jr);
    jGrad.addColorStop(0, '#e8c69a');
    jGrad.addColorStop(0.5, '#c98a4b');
    jGrad.addColorStop(1, '#8a5a2b');
    ctx.fillStyle = jGrad;
    ctx.beginPath(); ctx.arc(jx, jy, jr, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Aurora (setores 5-6)
  if (stage.aurora) {
    ctx.save();
    ctx.globalAlpha = 0.25 + Math.sin(performance.now() * 0.0006) * 0.08;
    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.12);
    for (let x = 0; x <= w; x += 40) {
      ctx.lineTo(x, h * 0.12 + Math.sin(x * 0.01 + performance.now() * 0.0008) * 18);
    }
    ctx.lineTo(w, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // Parede/chão (textura do vagão, gerada no Pixelwright) a repetir horizontalmente
  if (bgImage.complete && bgImage.naturalWidth > 0) {
    const tileW = bgImage.width, tileH = bgImage.height;
    const destH = h * 0.62;
    const destW = destH * (tileW / tileH);
    let startX = (bgScrollX % destW);
    if (startX > 0) startX -= destW;
    ctx.save();
    ctx.globalAlpha = stage.tunnel ? 0.55 : 0.9;
    for (let x = startX; x < w; x += destW) {
      ctx.drawImage(bgImage, x, h * 0.36, destW, destH);
    }
    ctx.restore();
    // tingir conforme o setor
    ctx.save();
    ctx.globalCompositeOperation = 'color';
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, h * 0.36, w, destH);
    ctx.restore();
  } else {
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, h * 0.7, w, h * 0.3);
  }

  // Neve contínua
  ctx.fillStyle = '#ffffff';
  const windMul = gameState.blizzard ? 3.2 : 1;
  snowFlakes.forEach(f => {
    f.y += f.speed * windMul * 0.01;
    f.x += 0.0006 * windMul;
    if (f.y > 1) { f.y = 0; f.x = Math.random(); }
    if (f.x > 1) f.x = 0;
    ctx.globalAlpha = gameState.blizzard ? 0.9 : 0.55;
    ctx.fillRect(f.x * w, f.y * h, f.size, f.size);
  });
  ctx.globalAlpha = 1;
}

function shadeColor(hex, percent) {
  const [r, g, b] = hexToRgb(hex);
  const amt = Math.round(2.55 * percent);
  return `rgb(${clamp(r - amt, 0, 255)},${clamp(g - amt, 0, 255)},${clamp(b - amt, 0, 255)})`;
}

function drawFurnace(w, h, groundY) {
  const fx = FURNACE_X * w;
  const flicker = 0.6 + Math.sin(performance.now() * 0.012) * 0.15 + Math.random() * 0.08;
  ctx.save();
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(fx - 26, groundY - 70, 52, 70);
  ctx.globalAlpha = gameState.coalFuel > 0 ? flicker : 0.15;
  ctx.fillStyle = '#f97316';
  ctx.fillRect(fx - 16, groundY - 52, 32, 22);
  ctx.restore();
}

function drawEntity(xRel, w, groundY, color, size, label) {
  const x = xRel * w;
  const bob = Math.sin(performance.now() * 0.006 + xRel * 20) * 4;
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, groundY - size * 0.5 + bob, size * 0.5, size * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(x - size * 0.2, groundY - size * 0.75 + bob, size * 0.12, size * 0.1);
  ctx.fillRect(x + size * 0.08, groundY - size * 0.75 + bob, size * 0.12, size * 0.1);
  ctx.restore();
}

function drawBoss(boss, w, groundY) {
  const x = boss.xRel * w;
  const s = boss.scale * 90;
  const stageColors = ['#93c5fd', '#38bdf8', '#64748b', '#0f766e', '#34d399', '#991b1b', '#334155', '#0ea5e9', '#bae6fd', '#075985'];
  const color = stageColors[(boss.id - 1) % stageColors.length];
  ctx.save();
  ctx.translate(x, groundY - s * 0.5 + Math.sin(boss.phase) * 6);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.65);
  ctx.lineTo(s * 0.4, -s * 0.1);
  ctx.lineTo(s * 0.32, s * 0.5);
  ctx.lineTo(-s * 0.32, s * 0.5);
  ctx.lineTo(-s * 0.4, -s * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath(); ctx.arc(-s * 0.12, -s * 0.3, s * 0.05, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(s * 0.12, -s * 0.3, s * 0.05, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawPickup(p, w, groundY) {
  const x = p.xRel * w;
  const bob = Math.sin(performance.now() * 0.005 + p.bob) * 5;
  ctx.save();
  ctx.fillStyle = p.type === 'coal' ? '#f97316' : '#38bdf8';
  ctx.fillRect(x - 9, groundY - 40 + bob, 18, 18);
  ctx.restore();
}

function drawPlayer(w, groundY) {
  const anim = player.anim;
  const frame = getTintedFrame(anim, player.frame);
  const scale = Math.max(3, Math.floor(window.innerHeight / 220));
  const dw = 32 * scale, dh = 32 * scale;
  const x = player.x * w;
  const y = groundY - dh - player.y;
  ctx.save();
  ctx.translate(x, y);
  if (player.facing < 0) { ctx.scale(-1, 1); ctx.drawImage(frame, -dw / 2, 0, dw, dh); }
  else { ctx.drawImage(frame, -dw / 2, 0, dw, dh); }
  ctx.restore();
}

function drawTeammates(w, groundY) {
  gameState.teammates.forEach((mate, i) => {
    const frame = getTintedFrame('idle', Math.floor(performance.now() / 400 + i) % ANIM_FRAMES.idle);
    const scale = Math.max(3, Math.floor(window.innerHeight / 240));
    const dw = 32 * scale, dh = 32 * scale;
    ctx.drawImage(frame, mate.xRel * w - dw / 2, groundY - dh, dw, dh);
  });
}

function render() {
  if (!ctx || !canvas) return;
  const w = canvas.width, h = canvas.height;
  const stage = STAGES[gameState.stageIndex];
  const groundY = h * 0.78;

  ctx.save();
  if (canvasShake > 1) {
    ctx.translate((Math.random() - 0.5) * canvasShake, (Math.random() - 0.5) * canvasShake);
  }

  drawBackground(stage, w, h);
  drawFurnace(w, h, groundY);
  gameState.pickups.forEach(p => drawPickup(p, w, groundY));
  drawTeammates(w, groundY);
  gameState.enemies.forEach(en => drawEntity(en.xRel, w, groundY, '#1e293b', 70));
  if (gameState.boss) drawBoss(gameState.boss, w, groundY);
  drawPlayer(w, groundY);

  // Projéteis
  gameState.projectiles.forEach(pr => {
    ctx.fillStyle = pr.speed > 1.5 ? '#38bdf8' : '#f97316';
    ctx.beginPath();
    ctx.arc(pr.xRel * w, groundY - 60, pr.speed > 1.5 ? 4 : 7, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

function mainLoop(ts) {
  requestAnimationFrame(mainLoop);
  const dt = Math.min((ts - lastTime) / 1000, 0.1) || 0;
  lastTime = ts;
  if (gameState.running) updateGame(dt);
  if (gameState.running) render();

  if (previewCtx) renderAvatarPreview(previewCtx, previewCanvas, ts);
  if (editorCtx) renderAvatarPreview(editorCtx, editorCanvas, ts);
}

// ==================== EVENTOS DE INPUT (PC E MOBILE) ====================
window.addEventListener('keydown', e => {
  player.keys[e.code] = true;
  if (e.code === 'Digit1') selectWeapon(0);
  if (e.code === 'Digit2') selectWeapon(1);
  if (e.code === 'Digit3') selectWeapon(2);
  if (e.code === 'KeyE') triggerInteract();
  if (e.code === 'Space' && player.onGround) { player.vy = 7.5; player.onGround = false; }
  if (e.code === 'Escape' && gameState.running) togglePause();
});
window.addEventListener('keyup', e => { player.keys[e.code] = false; });

window.addEventListener('mousedown', e => {
  if (!gameState.running || gameState.paused) return;
  if (e.button === 0) {
    player.firing = true;
    player.facing = e.clientX > window.innerWidth / 2 ? 1 : -1;
  }
});
window.addEventListener('mouseup', () => { player.firing = false; });

// Controlos Táteis (Joystick e ações)
const joyZone = document.getElementById('joystick-zone');
const joyKnob = document.getElementById('joystick-knob');
if (joyZone) {
  joyZone.addEventListener('touchmove', e => {
    e.preventDefault();
    const touch = e.touches[0];
    const rect = joyZone.getBoundingClientRect();
    const dx = clamp((touch.clientX - (rect.left + 55)) / 40, -1, 1);
    player.joyX = dx;
    joyKnob.style.transform = `translate(${dx * 28}px, 0px)`;
  }, { passive: false });
  joyZone.addEventListener('touchend', () => { player.joyX = 0; joyKnob.style.transform = 'translate(0px, 0px)'; });
}

const lookZone = document.getElementById('look-zone');
if (lookZone) {
  lookZone.addEventListener('touchstart', () => { player.firing = true; }, { passive: true });
  lookZone.addEventListener('touchend', () => { player.firing = false; }, { passive: true });
}

function mobileFire(state) { player.firing = state; }
function mobileJump() { if (player.onGround) { player.vy = 7.5; player.onGround = false; } }

// Arranque
window.addEventListener('DOMContentLoaded', () => {
  requestAnimationFrame(mainLoop);
});
