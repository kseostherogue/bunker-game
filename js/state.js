const STORAGE_KEY = 'bunker_coloring_save_v1';

// Начальное состояние нового игрока
const defaultState = {
  playerName: 'Выживший',
  level: 1,
  xp: 0,
  resources: {
    credits: 150,
    fuel: 50,
    isotope: 0
  },
  skills: {
    intelligence: 1,
    charisma: 1,
    luck: 1
  },
  items: {
    ferrous: 1,    // Чермет
    nonferrous: 0, // Цветмет
    oil: 0,        // Нефть
    pol: 0,        // ГСМ
    ecb: 0,        // ЭКБ электронная компонентная база
    zip: 0,        // ЗИП Запасные части, инструменты и принадлежности
    microchip: 0,  // Микросхема
    polymers: 0,   // Полимеры
    rareEarth: 0   // Редкоземы
  },
  // ящики
  crates: {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0
  },
  docs: {
    techDoc: 0
  },

  tank: {
    chassis: null, hull: null, turret: null, gun: null,
    engine: null, battery: null, brainCase: null, hullGun: null,
    hullExternal: [],
    turretExternal: [],
    subTurretGuns: {}, // { [uid_малой_башни]: uid_пушки }
    internal: [],
    artifacts: Array.of()

  },
    rations: {
    rusk: 0,    // Сухарь (+25% ОЗ)
    ration: 0,  // Сухпай (+50% ОЗ)
    potato: 1,  // Картошка (ход 5с -> 6с)
    choco: 0    // Шоколадка «Феликсовна» (ход 5с -> 7с)
  },

  perks: {},
  unlockedBlueprints: Array.of('bp_chassis_mop', 'bp_hull_cis', 'bp_turret_cis', 'bp_gun_20', 'bp_braincase_ban', 'bp_eng_sh', 'bp_battery_scb70'),
  craftedItems: [],                    // Собранные орудия и модули на складе
  bunker: Array(9).fill(null),
  unlockedPictures: ['pic_c0001'],     // Изначально открыта 1 раскраска
  usedPromoCodes: [], 
  collection: [],                      // Купленные и заработанные карточки
  lastAdWatchTime: 0,                  // Метка времени последней рекламы                     // Число нажатий на перемешивание до сброса
  raidCount: 0,
  activeExpedition: null,
  lastSaveTime: 0
};

let gameState = JSON.parse(JSON.stringify(defaultState));

// Расчет опыта для следующего уровня
function getNextLevelXp(level) {
  const lvl = Math.max(1, Number(level) || 1);
  return 100 * lvl * lvl;
}


// Асинхронная загрузка сохранения (из VK Storage или localStorage)
let isSaveLoaded = false;

//демо режим
let isDemoMode = false;

function enterDemoState() {
  isDemoMode = true;
  isSaveLoaded = false;
  clearTimeout(saveTimeout);
  saveTimeout = null;

  gameState = JSON.parse(JSON.stringify(defaultState));
  gameState.playerName = 'Демо-тест';
  gameState.level = 5;
  gameState.skills = { intelligence: 20, charisma: 20, luck: 20 };
  gameState.bunker = Array(12).fill(null);
  gameState.bunker[0] = { type: 'power_plant', level: 1, lastCollect: Date.now() };
  gameState.bunker[1] = { type: 'oil_rig', level: 1, lastCollect: Date.now() };
  gameState.bunker[2] = { type: 'storage', level: 50, lastCollect: Date.now() };
  gameState.resources = { credits: 5000, fuel: 500, isotope: 10 };
  gameState.unlockedPictures = ['pic_c0001'];
  gameState.raidCount = 0;
  gameState.activeExpedition = null;

  // Создаём модули в craftedItems и ставим их на танк по uid
  gameState.craftedItems = [
    { uid: 'demo_ch',  id: 'mod_chassis_t34obr41k', rarity: 'rare', raids: 12 },
    { uid: 'demo_hu',  id: 'mod_hull_t34obr41k',    rarity: 'epic', raids: 16 },
    { uid: 'demo_tu',  id: 'mod_turret_t34obr40k',  rarity: 'epic', raids: 16 },
    { uid: 'demo_gu',  id: 'mod_gun_76_l11',        rarity: 'rare', raids: 12 },
    { uid: 'demo_en',  id: 'mod_eng_b234',          rarity: 'common', raids: 10 },
    { uid: 'demo_ba',  id: 'mod_battery_lead',      rarity: 'common', raids: 16 },
    { uid: 'demo_br',  id: 'mod_braincase_mk1',     rarity: 'rare', raids: 20 },
    // Запасные детали и артефакт на складе для тестов
    { uid: 'demo_art1', id: 'art_reloader',         rarity: 'rare' },
    { uid: 'demo_box1', id: 'ext_wood_box',         rarity: 'common', raids: 8 }
  ];

  gameState.tank = {
    chassis: 'demo_ch',
    hull: 'demo_hu',
    hullGun: null,
    turret: 'demo_tu',
    gun: 'demo_gu',
    engine: 'demo_en',
    battery: 'demo_ba',
    brainCase: 'demo_br',
    hullExternal: [],
    turretExternal: [],
    subTurretGuns: {},
    internal: [],
    artifacts: []
  };

  gameState.rations = { rusk: 3, ration: 2, potato: 2, choco: 1 };

  const badge = document.getElementById('debugSaveSize');
  if (badge) {
    badge.textContent = '🛠 ДЕМО | БД отключена';
  }
  updateUI();
  if (typeof renderHangar === 'function') renderHangar();
  if (typeof renderStorage === 'function') renderStorage();
  if (typeof renderBunker === 'function') renderBunker();
}



function setEnterGateState(state, message) {
  const startBtn = document.getElementById('startGameBtn');
  const retryBtn = document.getElementById('retrySyncBtn');
  const greetingEl = document.getElementById('playerGreeting');

  if (greetingEl && message) {
    greetingEl.textContent = message;
  }

  if (startBtn) {
    if (state === 'ready') {
      startBtn.disabled = false;
      startBtn.textContent = 'Войти в бункер';
    } else if (state === 'error') {
      startBtn.disabled = true;
      startBtn.textContent = 'Нет связи с облаком';
    } else {
      startBtn.disabled = true;
      startBtn.textContent = 'Загрузка данных...';
    }
  }

  if (retryBtn) {
    retryBtn.classList.toggle('hidden', state !== 'error');
  }
}

function resetGameStateToDefault() {
  const prevBoard = Array.isArray(gameState?.mergeBoard) ? gameState.mergeBoard : null;
  gameState = JSON.parse(JSON.stringify(defaultState));
  if (prevBoard) {
    gameState.mergeBoard = prevBoard;
  }
  gameState.lastSaveTime = 0;
  if (typeof vkPlayerName !== 'undefined' && vkPlayerName) {
    gameState.playerName = vkPlayerName;
  }
}

function applyParsedSave(parsed) {
  const prevBoard = Array.isArray(gameState?.mergeBoard) ? gameState.mergeBoard : null;
  gameState = {
    ...defaultState,
    ...parsed,
    playerName:
      typeof vkPlayerName !== 'undefined' && vkPlayerName !== 'Выживший'
        ? vkPlayerName
        : parsed.playerName || defaultState.playerName,
    resources: { ...defaultState.resources, ...(parsed.resources || {}) },
    skills: { ...defaultState.skills, ...(parsed.skills || {}) },
    items: { ...defaultState.items, ...(parsed.items || {}) },
    crates: { ...defaultState.crates, ...(parsed.crates || {}) },
    docs: { ...defaultState.docs, ...(parsed.docs || {}) },
    rations: { ...defaultState.rations, ...(parsed.rations || {}) },
    tank: {
      ...JSON.parse(JSON.stringify(defaultState.tank)),
      ...(parsed.tank || {}),
      hullExternal: Array.isArray(parsed.tank?.hullExternal) ? parsed.tank.hullExternal : [],
      turretExternal: Array.isArray(parsed.tank?.turretExternal) ? parsed.tank.turretExternal : [],
      subTurretGuns: (parsed.tank?.subTurretGuns && typeof parsed.tank.subTurretGuns === 'object') ? parsed.tank.subTurretGuns : {},
      internal: Array.isArray(parsed.tank?.internal) ? parsed.tank.internal : [],
      artifacts: Array.isArray(parsed.tank?.artifacts) ? parsed.tank.artifacts : Array.of(),
      hullGun: parsed.tank?.hullGun || null
    },
    unlockedBlueprints: Array.isArray(parsed.unlockedBlueprints)
      ? parsed.unlockedBlueprints
      : Array.of('bp_chassis_t34obr41k'),
    perks: parsed.perks || {},
    craftedItems: Array.isArray(parsed.craftedItems) ? parsed.craftedItems : Array.of(),
    usedPromoCodes: Array.isArray(parsed.usedPromoCodes) ? parsed.usedPromoCodes : Array.of(),
    bunker:
      Array.isArray(parsed.bunker) && parsed.bunker.length > 0
        ? parsed.bunker
        : JSON.parse(JSON.stringify(defaultState.bunker)),
    raidCount: Number(parsed.raidCount) || 0,
    activeExpedition: parsed.activeExpedition && typeof parsed.activeExpedition === 'object'
      ? parsed.activeExpedition
      : null,

  };

  if (prevBoard) {
    gameState.mergeBoard = prevBoard;
  }
}


async function saveToCloudOrLocal(key, jsonString) {
  if (typeof isVKEnvironment !== 'undefined' && isVKEnvironment) {
    if (!isSaveLoaded) return false;
    await vkBridge.send('VKWebAppStorageSet', {
      key: key,
      value: jsonString
    });
    localStorage.setItem(key, jsonString);
    return true;
  }

  localStorage.setItem(key, jsonString);
  return true;
}

async function loadGame() {
  isSaveLoaded = false;
  setEnterGateState('loading', '⏳ Синхронизация с облаком ВК...');

  try {
    if (typeof isVKEnvironment !== 'undefined' && isVKEnvironment) {
      const response = await vkBridge.send('VKWebAppStorageGet', {
        keys: [STORAGE_KEY]
      });

      if (!response || !Array.isArray(response.keys)) {
        throw new Error('Некорректный ответ VKWebAppStorageGet');
      }

      const entry = response.keys.find(item => item.key === STORAGE_KEY) || response.keys[0];
      const cloudValue = entry && typeof entry.value === 'string' ? entry.value.trim() : '';

      if (cloudValue !== '') {
        const parsedCloud = (typeof SaveCodec !== 'undefined')
          ? await SaveCodec.decode(cloudValue)
          : JSON.parse(cloudValue);
        applyParsedSave(parsedCloud);
        localStorage.setItem(STORAGE_KEY, cloudValue);
        if (typeof updateDebugSaveSize === 'function') {
          updateDebugSaveSize(cloudValue);
        }
        isSaveLoaded = true;
        setEnterGateState('ready', '☁️ Данные синхронизированы');
      } else {
        resetGameStateToDefault();
        isSaveLoaded = true;
        gameState.lastSaveTime = Date.now();
        const { mergeBoard, shuffleCount, mergeMoves, eraserCharges, ...cloudData } = gameState;
        const initialJson = (typeof SaveCodec !== 'undefined')
          ? await SaveCodec.encode(cloudData)
          : JSON.stringify(cloudData);
        await saveToCloudOrLocal(STORAGE_KEY, initialJson);
        if (typeof updateDebugSaveSize === 'function') {
          updateDebugSaveSize(initialJson);
        }
        setEnterGateState('ready', '☁️ Облако пусто — создан новый бункер');
      }
    } else {
      const localValue = localStorage.getItem(STORAGE_KEY);
      if (localValue) {
        const parsedLocal = (typeof SaveCodec !== 'undefined')
          ? await SaveCodec.decode(localValue)
          : JSON.parse(localValue);
        applyParsedSave(parsedLocal);
        if (typeof updateDebugSaveSize === 'function') {
          updateDebugSaveSize(localValue);
        }
      } else {
        resetGameStateToDefault();
      }
      isSaveLoaded = true;
      setEnterGateState('ready', '📱 Локальный режим готов');
    }

    
    if (typeof renderUnlockedGallery === 'function') renderUnlockedGallery();
    updateUI();
    return true;

  } catch (e) {
    console.error('Ошибка синхронизации с облаком:', e);
    isSaveLoaded = false;
    setEnterGateState('error', '⚠️ Нет связи с облаком. Вход заблокирован.');
    return false;
  }
}


let saveTimeout = null;

async function flushSaveGame() {
  clearTimeout(saveTimeout);
  saveTimeout = null;
  if (isDemoMode || !isSaveLoaded) return;

  const { mergeBoard, shuffleCount, mergeMoves, eraserCharges, ...cloudData } = gameState;
  const jsonString = (typeof SaveCodec !== 'undefined')
    ? await SaveCodec.encode(cloudData)
    : JSON.stringify(cloudData);
  if (typeof updateDebugSaveSize === 'function') {
    updateDebugSaveSize(jsonString);
  }
  await saveToCloudOrLocal(STORAGE_KEY, jsonString);
}


function saveGame() {
  if (isDemoMode) {
    updateUI();
    return;
  }
  gameState.lastSaveTime = Date.now();
  updateUI();

  clearTimeout(saveTimeout);
  saveTimeout = setTimeout(flushSaveGame, 1500);
}


window.addEventListener('pagehide', () => {
  if (saveTimeout !== null) {
    flushSaveGame();
  }
});

// Начисление опыта и проверка повышения уровня
function addXp(amount) {
  gameState.xp += amount;
  let nextXp = getNextLevelXp(gameState.level);

  while (gameState.xp >= nextXp) {
    gameState.xp -= nextXp;
    gameState.level += 1;
    nextXp = getNextLevelXp(gameState.level);
    alert(`Поздравляем! Вы достигли ${gameState.level} уровня!`);
  }
  saveGame();
}

// Начисление/списание ресурсов
function addResource(type, amount) {
  if (gameState.resources[type] !== undefined) {
    gameState.resources[type] = Math.max(0, gameState.resources[type] + amount);
    saveGame();
  }
}

// Считает общее количество всех предметов на складе
function getModuleStorageSize(moduleId) {
  if (typeof TANK_MODULES_DB === 'undefined' || !TANK_MODULES_DB[moduleId]) {
    return 1;
  }
  const mass = Number(TANK_MODULES_DB[moduleId].stats?.mass) || 0;
  return Math.max(1, Math.round(mass));
}

function getStorageUsed() {
  const itemsUsed = Object.values(gameState.items || {}).reduce(
    (sum, qty) => sum + (Number(qty) || 0),
    0
  );

  const equippedUids = typeof getEquippedModuleUids === 'function' ? getEquippedModuleUids() : new Set();

  const modulesUsed = (Array.isArray(gameState.craftedItems) ? gameState.craftedItems : []).reduce(
    (sum, item) => {
      if (typeof item === 'object' && item !== null && item.uid && equippedUids.has(item.uid)) {
        return sum;
      }
      const modId = typeof item === 'object' && item !== null ? item.id : item;
      return sum + getModuleStorageSize(modId);
    },
    0
  );

  return itemsUsed + modulesUsed;
}

function getEquippedModuleUids() {
  const t = gameState.tank || {};
  const uids = new Set();
  ['chassis', 'hull', 'turret', 'gun', 'engine', 'battery', 'brainCase'].forEach(slot => {
    if (t[slot]) uids.add(t[slot]);
  });
  (t.hullExternal || []).forEach(uid => { if (uid) uids.add(uid); });
  (t.turretExternal || []).forEach(uid => { if (uid) uids.add(uid); });
  (t.internal || []).forEach(uid => { if (uid) uids.add(uid); });
  Object.values(t.subTurretGuns || {}).forEach(uid => { if (uid) uids.add(uid); });
  if (Array.isArray(gameState.tank?.artifacts)) {
    gameState.tank.artifacts.forEach(uid => {
      if (uid) uids.add(uid);
    });
  }
  if (gameState.tank?.hullGun) uids.add(gameState.tank.hullGun);

  return uids;
}


// Добавляет или списывает ресурс со склада с учетом вместимости
function addItem(itemKey, amount = 1) {
  if (!gameState.items) gameState.items = { ...defaultState.items };
  if (gameState.items[itemKey] === undefined) gameState.items[itemKey] = 0;

  if (amount > 0) {
    const freeSpace = getStorageCapacity() - getStorageUsed();
    if (freeSpace <= 0) return false;
    amount = Math.min(amount, freeSpace);
  }

  gameState.items[itemKey] = Math.max(0, gameState.items[itemKey] + amount);
  saveGame();
  if (typeof renderStorage === 'function') renderStorage();
  if (typeof renderBlueprintsArchive === 'function') renderBlueprintsArchive();
  return true;
}


// Максимальная вместимость склада (база 10 + 10 * 1.75^(ур-1) за каждый Склад)
function getStorageCapacity() {
  let capacity = 10;
  if (Array.isArray(gameState.bunker)) {
    gameState.bunker.forEach(slot => {
      if (slot && slot.type === 'storage') {
        const lvl = slot.level || 1;
        capacity += Math.floor(10 * Math.pow(1.75, lvl - 1));
      }
    });
  }
  return capacity;
}

// Сколько электроэнергии сейчас потребляют все построенные модули
function getRoomPowerCost(slot) {
  if (!slot || typeof ROOM_TYPES === 'undefined' || !ROOM_TYPES[slot.type]) return 0;
  const def = ROOM_TYPES[slot.type];
  if (!def.powerCost) return 0;
  const lvl = slot.level || 1;
  if (def.powerScale === 'linear_15') {
    return Math.ceil(def.powerCost * (1 + (lvl - 1) * 0.15));
  }
  return Math.floor(def.powerCost * Math.pow(1.75, lvl - 1));
}

function getPowerUsed() {
  let used = 0;
  if (Array.isArray(gameState.bunker)) {
    gameState.bunker.forEach(slot => {
      used += getRoomPowerCost(slot);
    });
  }
  return used;
}

function getPowerCapacity() {
  let maxPower = 5;
  if (Array.isArray(gameState.bunker) && typeof ROOM_TYPES !== 'undefined') {
    gameState.bunker.forEach(slot => {
      if (slot && ROOM_TYPES[slot.type] && ROOM_TYPES[slot.type].powerGen) {
        const lvl = slot.level || 1;
        maxPower += Math.floor(ROOM_TYPES[slot.type].powerGen * Math.pow(1.75, lvl - 1));
      }
    });
  }
  return maxPower;
}

// Обновление цифр на экране
function updateUI() {
  document.getElementById('playerGreeting').textContent = `Добро пожаловать, ${gameState.playerName}! (Уровень ${gameState.level})`;
  document.getElementById('uiLevel').textContent = gameState.level;
  document.getElementById('uiXp').textContent = gameState.xp;
  document.getElementById('uiNextXp').textContent = getNextLevelXp(gameState.level);

  document.getElementById('uiCredits').textContent = gameState.resources.credits;
  document.getElementById('uiFuel').textContent = gameState.resources.fuel;
    const isotopeEl = document.getElementById('uiIsotope');
  if (isotopeEl) {
    isotopeEl.textContent = gameState.resources.isotope || 0;
  }
  const usedEl = document.getElementById('uiStorageUsed');
  const maxEl = document.getElementById('uiStorageMax');
  if (usedEl && maxEl) {
    const used = getStorageUsed();
    const cap = getStorageCapacity();
    usedEl.textContent = used;
    maxEl.textContent = cap;
    usedEl.style.color = used > cap ? '#ff595e' : '';
  }

  const powerUsedEl = document.getElementById('uiPowerUsed');
  const powerMaxEl = document.getElementById('uiPowerMax');
  if (powerUsedEl && powerMaxEl) {
    const maxPower = getPowerCapacity();
    const freePower = Math.max(0, maxPower - getPowerUsed());
    powerUsedEl.textContent = freePower;
    powerMaxEl.textContent = maxPower;
  }
  document.getElementById('uiInt').textContent = gameState.skills.intelligence;
  document.getElementById('uiCha').textContent = gameState.skills.charisma;
  document.getElementById('uiLuck').textContent = gameState.skills.luck;
  if (typeof updateMergeActionButtons === 'function') {
    updateMergeActionButtons();
  }
}
// Подсчет и отображение точного размера сохранения в байтах
function updateDebugSaveSize(jsonString) {
  const el = document.getElementById('debugSaveSize');
  if (!el || !jsonString) return;

  const bytes = new Blob([jsonString]).size;
  const modeText = (typeof isVKEnvironment !== 'undefined' && isVKEnvironment) ? '☁️ ВК' : '📱 Лок';
  el.textContent = `${modeText} | 💾 ${bytes} / 4096 Б`;

  el.classList.remove('warning', 'danger');
  if (bytes > 3800) el.classList.add('danger');
  else if (bytes > 3000) el.classList.add('warning');
}
document.addEventListener('DOMContentLoaded', () => {
  const badge = document.getElementById('debugSaveSize');
  if (!badge) return;

  badge.addEventListener('click', async () => {
    try {
      let raw = '';
      if (typeof isVKEnvironment !== 'undefined' && isVKEnvironment) {
        const res = await vkBridge.send('VKWebAppStorageGet', { keys: [STORAGE_KEY] });
        raw = res.keys?.[0]?.value || '';
      } else {
        raw = localStorage.getItem(STORAGE_KEY) || '';
      }
      if (!raw) {
        showGameAlert('💾', 'Облачный сейв', 'В хранилище пока пусто.');
        return;
      }
      const data = (typeof SaveCodec !== 'undefined')
        ? await SaveCodec.decode(raw)
        : JSON.parse(raw);
      const totalBytes = new Blob([raw]).size;
      const rawJsonBytes = new Blob([JSON.stringify(data)]).size;
      const freeBytes = Math.max(0, 4096 - totalBytes);
      const pct = ((totalBytes / 4096) * 100).toFixed(1);


      let keysOverhead = 0;
      const breakdown = Object.entries(data).map(([key, val]) => {
        const fullEntry = JSON.stringify({ [key]: val });
        const entryBytes = new Blob([fullEntry]).size - 2; // минус внешние { и }
        const valBytes = new Blob([JSON.stringify(val)]).size;
        keysOverhead += entryBytes - valBytes;

        let countInfo = '';
        if (Array.isArray(val)) {
          const nonEmpty = val.filter(v => v !== null && v !== undefined).length;
          countInfo = ` [${nonEmpty}/${val.length} эл.]`;
        } else if (val && typeof val === 'object') {
          countInfo = ` {${Object.keys(val).length} кл.}`;
        }

        return { key, entryBytes, valBytes, countInfo };
      });

      breakdown.sort((a, b) => b.entryBytes - a.entryBytes);

      const rows = breakdown.map(
        item => `• <b>${item.key}</b>${item.countInfo}: ${item.entryBytes} Б (данные: ${item.valBytes} Б)`
      );

      const report = [
        `<b>Сжатый сейв:</b> ${totalBytes} / 4096 Б (${pct}%), свободно ${freeBytes} Б`,
        `<b>Без сжатия (JSON):</b> ${rawJsonBytes} Б (сэкономлено ${Math.max(0, rawJsonBytes - totalBytes)} Б)`,
        ``,
        `<b>По полям (в распакованном виде):</b>`,
        ...rows
      ].join('\n');


      console.table(breakdown);
      console.log('Полный объект сейва:', data);
      showGameAlert('💾', 'Технический разбор сейва', report);
    } catch (e) {
      const details = e?.error_data ? JSON.stringify(e.error_data) : String(e.message || e);
      showGameAlert('⚠️', 'Ошибка чтения сейва', details);
    }
  });
});