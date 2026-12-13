const MERGE_COLS = 8;  // 8 столбцов по горизонтали
const MERGE_ROWS = 12; // 12 рядов по вертикали

// 10 уровней документов от листика до Тех. документации
const DOC_LEVELS = {
  1:  { name: 'Листок', icon: '📄' },
  2:  { name: 'Заметка', icon: '📝' },
  3:  { name: 'Бланк', icon: '📃' },
  4:  { name: 'Отчет', icon: '📑' },
  5:  { name: 'Подшивка', icon: '🗞' },
  6:  { name: 'Дело', icon: '📒' },
  7:  { name: 'Папка', icon: '📁' },
  8:  { name: 'Том архива', icon: '📂' },
  9:  { name: 'Секретный пакет', icon: '🗂' },
  10: { name: 'Тех. документация', icon: '📕' }
};

let selectedMergeCell = null;
let lastMergedCell = null;
let fallingCellsSet = new Set();


document.addEventListener('DOMContentLoaded', () => {
  initMergeGame();
  const shuffleBtn = document.getElementById('shuffleMergeBtn');
  if (shuffleBtn) {
    shuffleBtn.addEventListener('click', shuffleMergeBoard);
  }
});

const CRATE_CODE = 99; // Код ящика с ресурсами на поле

// Список базовых ресурсов для ящика (без микросхем, полимеров и редкоземов)
const CRATE_LOOT_POOL = ['ferrous', 'nonferrous', 'pol', 'ecb', 'zip'];

function randomStartDoc(allowCrate = true) {
  // 10% шанс выпадения ящика при обновлении верхних ячеек
  if (allowCrate && Math.random() < 0.03) {
    return CRATE_CODE;
  }
  return Math.floor(Math.random() * 3) + 1; // Случайный лист 1-3 уровня
}

function initMergeGame() {
  const totalCells = MERGE_COLS * MERGE_ROWS;
  if (!Array.isArray(gameState.mergeBoard) || gameState.mergeBoard.length !== totalCells) {
    gameState.mergeBoard = Array.from({ length: totalCells }, () => randomStartDoc());
    saveGame();
  }
  renderMergeBoard();
}

function getCell(r, c) {
  return gameState.mergeBoard[r * MERGE_COLS + c];
}

function setCell(r, c, val) {
  gameState.mergeBoard[r * MERGE_COLS + c] = val;
}

// Определяет класс свечения по уровню документа (логика редкости WoW)
function getRarityClass(lvl) {
  if (lvl <= 2) return 'rarity-common';      // 1-2: без свечения
  if (lvl <= 4) return 'rarity-white';       // 3-4: легкий белый
  if (lvl <= 6) return 'rarity-uncommon';    // 5-6: зеленый
  if (lvl === 7) return 'rarity-rare';       // 7: синий
  if (lvl === 8) return 'rarity-epic';       // 8: эпический фиолетовый
  if (lvl === 9) return 'rarity-legendary';  // 9: легендарный желтый
  return 'rarity-artifact';                  // 10: готовая папка красный
}
function renderMergeBoard() {
  const grid = document.getElementById('mergeGrid');
  if (!grid) return;
  grid.innerHTML = '';

  for (let r = 0; r < MERGE_ROWS; r++) {
    for (let c = 0; c < MERGE_COLS; c++) {
      const lvl = getCell(r, c) || 1;
      const doc = DOC_LEVELS[lvl] || DOC_LEVELS[1];

      const cellEl = document.createElement('div');
      cellEl.className = 'merge-cell';
      if (lvl === 10) cellEl.classList.add('max-level');
      if (lastMergedCell && lastMergedCell.r === r && lastMergedCell.c === c) {
        cellEl.classList.add('anim-pop');
      } else if (fallingCellsSet.has(`${r}-${c}`)) {
        cellEl.classList.add('anim-fall');
      }

      if (selectedMergeCell && selectedMergeCell.r === r && selectedMergeCell.c === c) {
        cellEl.classList.add('selected');
      }
      // Ящик снабжения (11-й кадр спрайта -> сдвиг 100%)
      if (lvl === CRATE_CODE) {
        cellEl.classList.add('loot-crate');
        cellEl.title = 'Ящик снабжения (нажмите, чтобы открыть)';
        cellEl.innerHTML = `
          <div class="merge-sprite rarity-legendary" style="background-position: 100% 0;"></div>
          <span class="merge-lvl" style="color: #ff924c;">ЛУТ</span>
        `;
        cellEl.addEventListener('click', () => handleMergeClick(r, c));
        grid.appendChild(cellEl);
        continue;
      }

      // Документы 1-10 уровня (кадры 1..10 -> сдвиг от 0% до 90% с шагом 10%)
      const posPercent = (lvl - 1) * 10;
      const rarityClass = getRarityClass(lvl);

      cellEl.title = `${doc.name} (Ур. ${lvl})`;
      cellEl.innerHTML = `
        <div class="merge-sprite ${rarityClass}" style="background-position: ${posPercent}% 0;"></div>
        <span class="merge-lvl">${lvl}</span>
      `;


      cellEl.addEventListener('click', () => handleMergeClick(r, c));
      grid.appendChild(cellEl);
    }
  }
  lastMergedCell = null; fallingCellsSet.clear();
}

function handleMergeClick(r, c) {
  const lvl = getCell(r, c);

  // Если нажали на "Тех. документацию" (10 ур.) — активируем награду!
  if (lvl === 10) {
    activateTechDoc(r, c);
    return;
  }
  if (lvl === CRATE_CODE) {
    openLootCrate(r, c);
    return;
  }


  // Первый клик — выделяем ячейку
  if (!selectedMergeCell) {
    selectedMergeCell = { r, c };
    renderMergeBoard();
    return;
  }

  // Повторный клик по той же ячейке — снимаем выделение
  if (selectedMergeCell.r === r && selectedMergeCell.c === c) {
    selectedMergeCell = null;
    renderMergeBoard();
    return;
  }

  // Проверяем, что ячейки стоят рядом (по вертикали или горизонтали)
  const isAdjacent = Math.abs(selectedMergeCell.r - r) + Math.abs(selectedMergeCell.c - c) === 1;
  const sourceLvl = getCell(selectedMergeCell.r, selectedMergeCell.c);

  if (isAdjacent && sourceLvl === lvl && lvl < 10) {
    // Соединяем в целевой ячейке, а исходную очищаем
    setCell(r, c, lvl + 1);
    setCell(selectedMergeCell.r, selectedMergeCell.c, 0);
    selectedMergeCell = null;

    applyGravityAndRefill(r, c);
    addXp(2);
    saveGame();
    renderMergeBoard();
  } else {
    // Если кликнули на несовместимую ячейку — переносим выделение на неё
    selectedMergeCell = { r, c };
    renderMergeBoard();
  }
}

// Падение верхних объектов в пустые ячейки и генерация новых 1-3 ур. сверху
function applyGravityAndRefill(mergedR = -1, mergedC = -1) {
  fallingCellsSet.clear();
  lastMergedCell = null;

  for (let c = 0; c < MERGE_COLS; c++) {
    const colItems = [];
    for (let r = MERGE_ROWS - 1; r >= 0; r--) {
      const val = getCell(r, c);
      if (val > 0) {
        colItems.push({ val, oldR: r });
      }
    }

    for (let r = MERGE_ROWS - 1; r >= 0; r--) {
      const idxFromBottom = (MERGE_ROWS - 1) - r;
      if (idxFromBottom < colItems.length) {
        const item = colItems[idxFromBottom];
        setCell(r, c, item.val);

        if (c === mergedC && item.oldR === mergedR) {
          lastMergedCell = { r, c };
        } else if (item.oldR !== r) {
          fallingCellsSet.add(`${r}-${c}`);
        }
      } else {
        setCell(r, c, randomStartDoc());
        fallingCellsSet.add(`${r}-${c}`);
      }
    }
  }
}



// Активация собранной "Тех. документации" (10 ур.)
function activateTechDoc(r, c) {
  setCell(r, c, 0);
  selectedMergeCell = null;
  applyGravityAndRefill();

  // Собираем пул всех еще не открытых наград (чертежи, раскраски, карточки)
  const rewardsPool = [];

  if (typeof BLUEPRINTS_DB !== 'undefined') {
    Object.values(BLUEPRINTS_DB).forEach(bp => {
      if (!gameState.unlockedBlueprints.includes(bp.id)) {
        rewardsPool.push({ type: 'blueprint', id: bp.id, title: `Чертеж: ${bp.title}` });
      }
    });
  }

  if (typeof DRAWINGS_DB !== 'undefined') {
    Object.entries(DRAWINGS_DB).forEach(([id, pic]) => {
      if (!gameState.unlockedPictures.includes(id)) {
        rewardsPool.push({ type: 'picture', id: id, title: `Раскраска: ${pic.title}` });
      }
    });
  }

  if (typeof CARDS_DB !== 'undefined') {
    CARDS_DB.forEach(card => {
      if (!gameState.collection.includes(card.id)) {
        rewardsPool.push({ type: 'card', id: card.id, title: `Карточка: ${card.title}` });
      }
    });
  }

  if (rewardsPool.length > 0) {
    const prize = rewardsPool[Math.floor(Math.random() * rewardsPool.length)];
    if (prize.type === 'blueprint') gameState.unlockedBlueprints.push(prize.id);
    if (prize.type === 'picture') gameState.unlockedPictures.push(prize.id);
    if (prize.type === 'card') gameState.collection.push(prize.id);

    alert(`📕 Тех. документация расшифрована!\nВы получили уникальную награду:\n✨ ${prize.title}`);
  } else {
    // Если игрок уже открыл абсолютно все чертежи, раскраски и карточки
    addResource('credits', 300);
    addXp(100);
    alert(`📕 Тех. документация расшифрована!\nВсе архивы уже изучены, получена премия: +300 💰 и +100 🎖 опыта!`);
  }

  saveGame();
  renderMergeBoard();
  if (typeof renderCollection === 'function') renderCollection();
  if (typeof renderUnlockedGallery === 'function') renderUnlockedGallery();
  if (typeof renderShop === 'function') renderShop();
}

function shuffleMergeBoard() {
  if (gameState.resources.credits < 20) {
    alert('Для перетасовки архива нужно 20 💰!');
    return;
  }
  addResource('credits', -20);
  // Перемешиваем существующие элементы на поле по алгоритму Фишера-Йейтса
  for (let i = gameState.mergeBoard.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [gameState.mergeBoard[i], gameState.mergeBoard[j]] = [gameState.mergeBoard[j], gameState.mergeBoard[i]];
  }
  selectedMergeCell = null;
  saveGame();
  renderMergeBoard();
}
function openLootCrate(r, c) {
  // Проверяем, есть ли свободное место на складе
  if (typeof getStorageUsed === 'function' && typeof getStorageCapacity === 'function') {
    if (getStorageUsed() >= getStorageCapacity()) {
      alert('Склад переполнен! Освободите место на вкладке «Склад» или постройте новый отсек «Склад» в бункере, прежде чем открывать ящик.');
      return;
    }
  }

  // Выбираем случайный базовый ресурс и количество от 1 до 3
  const resKey = CRATE_LOOT_POOL[Math.floor(Math.random() * CRATE_LOOT_POOL.length)];
  const amount = Math.floor(Math.random() * 3) + 1;

  if (typeof addItem === 'function') {
    addItem(resKey, amount);
  }

  const resName = (typeof RESOURCE_NAMES !== 'undefined' && RESOURCE_NAMES[resKey]) ? RESOURCE_NAMES[resKey] : resKey;

  // Убираем открытый ящик, запускаем гравитацию и сохраняем
  setCell(r, c, 0);
  selectedMergeCell = null;
  applyGravityAndRefill();
  saveGame();
  renderMergeBoard();

  alert(`📦 Ящик вскрыт!\nПолучено на склад: ${resName} (+${amount} шт.)`);
}
