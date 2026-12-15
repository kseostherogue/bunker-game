const STORAGE_KEY = 'bunker_coloring_save_v1';

// Начальное состояние нового игрока
const defaultState = {
  playerName: 'Выживший',
  level: 1,
  xp: 0,
  resources: {
    credits: 150,
    fuel: 50
  },
  skills: {
    intelligence: 1,
    charisma: 1,
    luck: 1
  },
  items: {
    ferrous: 0,    // Чермет
    nonferrous: 0, // Цветмет
    pol: 0,        // ГСМ
    ecb: 0,        // ЭКБ электронная компонентная база
    zip: 0,        // ЗИП Запасные части, инструменты и принадлежности
    microchip: 0,  // Микросхема
    polymers: 0,   // Полимеры
    rareEarth: 0   // Редкоземы
  },
  unlockedBlueprints: ['bp_gun_vt43'], // Изученные чертежи (45 мм ВТ-43 открыт со старта для теста)
  craftedItems: [],                    // Собранные орудия и модули на складе
  bunker: [],
  unlockedPictures: ['pic_c0001'], // Изначально открыта 1 раскраска
  collection: [], // Купленные и заработанные карточки
  lastAdWatchTime: 0, // Метка времени последней рекламы
  shuffleCount: 0,    // Число нажатий на перемешивание до сброса
  lastSaveTime: Date.now()
};

let gameState = JSON.parse(JSON.stringify(defaultState));

// Расчет опыта для следующего уровня
function getNextLevelXp(level) {
  return level * 100;
}

// Асинхронная загрузка сохранения (из VK Storage или localStorage)
async function loadGame() {
  const saved = await loadFromCloudOrLocal(STORAGE_KEY);
  if (saved) {
    updateDebugSaveSize(saved);
    try {
      const parsed = JSON.parse(saved);
      gameState = {
        ...defaultState,
        ...parsed,
        playerName: (typeof vkPlayerName !== 'undefined' && vkPlayerName !== 'Выживший') ? vkPlayerName : (parsed.playerName || defaultState.playerName),
        resources: { ...defaultState.resources, ...(parsed.resources || {}) },
        skills: { ...defaultState.skills, ...(parsed.skills || {}) },
        unlockedPictures: Array.isArray(parsed.unlockedPictures) ? parsed.unlockedPictures : ['pic_c0001'],
        collection: Array.isArray(parsed.collection) ? parsed.collection : [],
        items: { ...defaultState.items, ...(parsed.items || {}) },
        unlockedBlueprints: Array.isArray(parsed.unlockedBlueprints) ? parsed.unlockedBlueprints : ['bp_gun_vt43'],
        craftedItems: Array.isArray(parsed.craftedItems) ? parsed.craftedItems : [],                   // Собранные орудия и модули на складе
        bunker: Array.isArray(parsed.bunker) ? parsed.bunker : []
      };
    } catch (e) {
      console.error('Ошибка чтения сохранения:', e);
    }
  } else if (typeof vkPlayerName !== 'undefined') {
    gameState.playerName = vkPlayerName;
  }
  updateUI();
}


let saveTimeout = null;

function saveGame() {
  gameState.lastSaveTime = Date.now();
  updateUI();

  clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    const { mergeBoard, ...cloudData } = gameState;
    const jsonString = JSON.stringify(cloudData);
    if (typeof updateDebugSaveSize === 'function') {
      updateDebugSaveSize(jsonString);
    }
    saveToCloudOrLocal(STORAGE_KEY, jsonString);
  }, 1500);
}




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
function getStorageUsed() {
  if (!gameState.items) return 0;
  return Object.values(gameState.items).reduce((sum, val) => sum + (val || 0), 0);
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
function getPowerUsed() {
  let used = 0;
  if (Array.isArray(gameState.bunker) && typeof ROOM_TYPES !== 'undefined') {
    gameState.bunker.forEach(slot => {
      if (slot && ROOM_TYPES[slot.type] && ROOM_TYPES[slot.type].powerCost) {
        used += ROOM_TYPES[slot.type].powerCost;
      }
    });
  }
  return used;
}

// Общая выработка электроэнергии (база 5 + powerGen * 1.75^(ур-1))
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
  const usedEl = document.getElementById('uiStorageUsed');
  const maxEl = document.getElementById('uiStorageMax');
  if (usedEl && maxEl) {
    usedEl.textContent = getStorageUsed();
    maxEl.textContent = getStorageCapacity();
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
  updateMergeActionButtons();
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
const SHUFFLE_BASE_COST = 100;
const BURN_FUEL_COST = 10;

function getShuffleCost() {
  const count = Number(gameState.shuffleCount) || 0;
  return SHUFFLE_BASE_COST * Math.pow(2, count);
}

function updateMergeActionButtons() {
  const shuffleBtn = document.getElementById('shuffleMergeBtn');
  if (shuffleBtn) {
    shuffleBtn.textContent = `Перемешать (${getShuffleCost()})`;
  }

  const burnBtn = document.getElementById('burnMergeBtn');
  if (burnBtn) {
    burnBtn.textContent = `Сжечь (${BURN_FUEL_COST} топлива)`;
  }
}

function shuffleMergeBoard() {
  if (isMergingAnim) return;
  if (!gameState.resources) return;

  const cost = getShuffleCost();
  if ((gameState.resources.credits || 0) < cost) {
    return;
  }

  gameState.resources.credits -= cost;
  gameState.shuffleCount = (Number(gameState.shuffleCount) || 0) + 1;

  for (let i = gameState.mergeBoard.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [gameState.mergeBoard[i], gameState.mergeBoard[j]] = [
      gameState.mergeBoard[j],
      gameState.mergeBoard[i]
    ];
  }

  selectedMergeCell = null;
  saveMergeBoardLocal();
  saveGame();
  updateChangedCells();
  updateMergeActionButtons();
  updateUI();
}

function burnMergeBoard() {
  if (isMergingAnim) return;
  if (!gameState.resources) return;

  if ((gameState.resources.fuel || 0) < BURN_FUEL_COST) {
    return;
  }

  gameState.resources.fuel -= BURN_FUEL_COST;
  gameState.shuffleCount = 0;

  for (let i = 0; i < gameState.mergeBoard.length; i++) {
    gameState.mergeBoard[i] = 0;
  }

  selectedMergeCell = null;
  applyGravityAndRefill();
  saveMergeBoardLocal();
  saveGame();
  updateChangedCells();
  updateMergeActionButtons();
  updateUI();
}
