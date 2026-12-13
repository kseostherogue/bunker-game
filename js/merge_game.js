const MERGE_SIZE = 10; // Поле 10 на 10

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

let selectedMergeCell = null; // { r, c }

document.addEventListener('DOMContentLoaded', () => {
  initMergeGame();
  const shuffleBtn = document.getElementById('shuffleMergeBtn');
  if (shuffleBtn) {
    shuffleBtn.addEventListener('click', shuffleMergeBoard);
  }
});

function randomStartDoc() {
  return Math.floor(Math.random() * 3) + 1; // Случайный лист 1-3 уровня
}

function initMergeGame() {
  if (!Array.isArray(gameState.mergeBoard) || gameState.mergeBoard.length !== MERGE_SIZE * MERGE_SIZE) {
    gameState.mergeBoard = Array.from({ length: MERGE_SIZE * MERGE_SIZE }, () => randomStartDoc());
    saveGame();
  }
  renderMergeBoard();
}

function getCell(r, c) {
  return gameState.mergeBoard[r * MERGE_SIZE + c];
}

function setCell(r, c, val) {
  gameState.mergeBoard[r * MERGE_SIZE + c] = val;
}
function renderMergeBoard() {
  const grid = document.getElementById('mergeGrid');
  if (!grid) return;
  grid.innerHTML = '';

  for (let r = 0; r < MERGE_SIZE; r++) {
    for (let c = 0; c < MERGE_SIZE; c++) {
      const lvl = getCell(r, c) || 1;
      const doc = DOC_LEVELS[lvl] || DOC_LEVELS[1];

      const cellEl = document.createElement('div');
      cellEl.className = 'merge-cell';
      if (lvl === 10) cellEl.classList.add('max-level');
      if (selectedMergeCell && selectedMergeCell.r === r && selectedMergeCell.c === c) {
        cellEl.classList.add('selected');
      }

      cellEl.title = `${doc.name} (Ур. ${lvl})`;
      cellEl.innerHTML = `
        <span class="merge-icon">${doc.icon}</span>
        <span class="merge-lvl">${lvl}</span>
      `;

      cellEl.addEventListener('click', () => handleMergeClick(r, c));
      grid.appendChild(cellEl);
    }
  }
}

function handleMergeClick(r, c) {
  const lvl = getCell(r, c);

  // Если нажали на "Тех. документацию" (10 ур.) — активируем награду!
  if (lvl === 10) {
    activateTechDoc(r, c);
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

    applyGravityAndRefill();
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
function applyGravityAndRefill() {
  for (let c = 0; c < MERGE_SIZE; c++) {
    const colItems = [];
    // Собираем снизу вверх все непустые ячейки столбца
    for (let r = MERGE_SIZE - 1; r >= 0; r--) {
      const val = getCell(r, c);
      if (val > 0) colItems.push(val);
    }
    // Записываем обратно снизу вверх, а верх добиваем случайными 1-3 ур.
    for (let r = MERGE_SIZE - 1; r >= 0; r--) {
      const idxFromBottom = (MERGE_SIZE - 1) - r;
      if (idxFromBottom < colItems.length) {
        setCell(r, c, colItems[idxFromBottom]);
      } else {
        setCell(r, c, randomStartDoc());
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
