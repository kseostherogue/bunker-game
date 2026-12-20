const MERGE_COLS = 8;  // 8 столбцов по горизонтали
const MERGE_ROWS = 12; // 12 рядов по вертикали
const MINIGAME_SPRITE_FRAMES = 20;

const EXTRA_SPRITE_FRAMES = {
  lenin: 15,
  potato: 16,
  trash: 17,
  letter: 18,
  weight: 19
};

function getSpritePosX(frameIdx) {
  return `${(frameIdx * 100) / (MINIGAME_SPRITE_FRAMES - 1)}%`;
}

function getCellSpriteMeta(lvl) {
  const crateTier = getCrateTierByCode(lvl);
  if (crateTier > 0) {
    const def = CRATE_DEFS[crateTier];
    return {
      frameIdx: 9 + crateTier, // 1 ур. -> 10, ..., 5 ур. -> 14
      title: `${def.name} (нажмите, чтобы забрать на склад)`,
      extraClass: 'loot-crate'
    };
  }

  if (lvl === TRASH_CODE) {
    return {
      frameIdx: EXTRA_SPRITE_FRAMES.trash, // 18
      title: 'Мусор (убирается только сжиганием доски)',
      extraClass: 'trash-cell'
    };
  }
  if (lvl === WEIGHT_CODE) {
    return {
      frameIdx: EXTRA_SPRITE_FRAMES.weight, // 19 (20-й кадр в minigame_icons.png)
      title: 'Гиря (нельзя сдвинуть или выжечь — убирается только сжиганием всей доски)',
      extraClass: 'weight-cell'
    };
  }
    if (lvl === LETTER_CODE) {
    return {
      frameIdx: EXTRA_SPRITE_FRAMES.letter, // 18
      title: 'Запечатанный конверт (нажмите, чтобы вскрыть)',
      extraClass: 'loot-crate letter-cell'
    };
  }
    if (lvl === BUNDLE_CODE) {
    return {
      frameIdx: EXTRA_SPRITE_FRAMES.potato, // 16
      title: 'Походная котомка (нажмите, чтобы забрать паёк)',
      extraClass: 'loot-crate'
    };
  }


  const doc = DOC_LEVELS[lvl] || DOC_LEVELS[1];
  const clampedLvl = Math.min(10, Math.max(1, Number(lvl) || 1));
  return {
    frameIdx: clampedLvl - 1, // 1 ур. -> 0, ..., 10 ур. -> 9
    title: `${doc.name} (Ур. ${clampedLvl})`,
    extraClass: clampedLvl === 10 ? 'max-level' : ''
  };
}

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

const MERGE_LOCAL_KEY = 'bunker_merge_board_v1';

function getEraserCharges() {
  return Math.max(0, Number(gameState.eraserCharges) || 0);
}

function saveMergeBoardLocal() {
  if (typeof isDemoMode !== 'undefined' && isDemoMode) return;
  try {
    const payload = {
      board: gameState.mergeBoard,
      shuffles: Number(gameState.shuffleCount) || 0,
      moves: Number(gameState.mergeMoves) || 0,
      eraser: getEraserCharges()
    };
    localStorage.setItem(MERGE_LOCAL_KEY, JSON.stringify(payload));
  } catch (e) {
    console.error('Ошибка локального сохранения поля:', e);
  }
}

function loadMergeBoardLocal() {
  try {
    const raw = localStorage.getItem(MERGE_LOCAL_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);

    // Обратная совместимость: если раньше был сохранён просто массив
    if (Array.isArray(parsed)) {
      return { board: parsed, shuffles: 0, moves: 0, eraser: 1 };
    }
    if (parsed && Array.isArray(parsed.board)) {
      return {
        board: parsed.board,
        shuffles: Number(parsed.shuffles) || 0,
        moves: Number(parsed.moves) || 0,
        eraser: Number(parsed.eraser) || 0
      };
    }
    return null;
  } catch (e) {
    return null;
  }
}

function initMergeGame() {
  const totalCells = MERGE_COLS * MERGE_ROWS;
  const localData = loadMergeBoardLocal();

  if (localData && localData.board.length === totalCells) {
    gameState.mergeBoard = localData.board;
    gameState.shuffleCount = localData.shuffles;
    gameState.mergeMoves = localData.moves;
    gameState.eraserCharges = localData.eraser;
  } else {
    gameState.mergeBoard = Array.from({ length: totalCells }, () => randomStartDoc(false));
    gameState.shuffleCount = 0;
    gameState.mergeMoves = 0;
    gameState.eraserCharges = 1;
    saveMergeBoardLocal();
  }
  renderMergeBoard();
  updateMergeMovesUI();
  updateMergeActionButtons();
}


//Пять ящиков, веса из 3% и подбор на склад
const CRATE_CODES = Array.of(101, 102, 103, 104, 105);

const CRATE_DEFS = {
  1: { tier: 1, code: 101, name: 'Ящик I ур.', weight: 68, frameIdx: 0 },
  2: { tier: 2, code: 102, name: 'Ящик II ур.', weight: 23, frameIdx: 1 },
  3: { tier: 3, code: 103, name: 'Ящик III ур.', weight: 6.5, frameIdx: 2 },
  4: { tier: 4, code: 104, name: 'Ящик IV ур.', weight: 2, frameIdx: 3 },
  5: { tier: 5, code: 105, name: 'Ящик V ур.', weight: 0.5, frameIdx: 4 }
};
// Константы мусора и гири
const TRASH_CODE = 107;
const TRASH_CHANCE_STEP = 0.0025; // +0.25% за каждое перемешивание (очень плавный рост)
const TRASH_CHANCE_MAX = 0.18;

function getTrashSpawnChance() {
  const count = Math.max(0, Number(gameState.shuffleCount) || 0);
  if (count <= 0) return 0;
  return Math.min(TRASH_CHANCE_MAX, 0.0025 + count * TRASH_CHANCE_STEP);
}


const WEIGHT_CODE = 108;
const WEIGHT_MIN_SHUFFLES = 10;
const WEIGHT_CHANCE = 0.01;

const LETTER_CODE = 109;
const BUNDLE_CODE = 110;


function getLetterSpawnChance() {
  const moves = Math.max(0, Number(gameState.mergeMoves) || 0);
  if (moves >= 500) return 0.02;
  if (moves >= 50) return 0.01;
  return 0;
}


function getWeightSpawnChance() {
  const count = Math.max(0, Number(gameState.shuffleCount) || 0);
  return count >= WEIGHT_MIN_SHUFFLES ? WEIGHT_CHANCE : 0;
}

function randomStartDoc(allowCrate = true) {
  if (allowCrate) {
    const weightChance = getWeightSpawnChance();
    if (weightChance > 0 && Math.random() < weightChance) {
      return WEIGHT_CODE;
    }
        const letterChance = getLetterSpawnChance();
    if (letterChance > 0 && Math.random() < letterChance) {
      return LETTER_CODE;
    }

    const trashChance = getTrashSpawnChance();
    if (trashChance > 0 && Math.random() < trashChance) {
      return TRASH_CODE;
    }
    if (Math.random() < 0.03) {
      return rollCrateCode();
    }
  }
  return Math.floor(Math.random() * 3) + 1;
}

function getCrateTierByCode(code) {
  const idx = CRATE_CODES.indexOf(code);
  return idx === -1 ? 0 : idx + 1;
}

function getLuckCrateBonus() {
  const luck = Math.max(0, Number(gameState.skills?.luck) || 0);
  // При luck = 100 множитель равен 1.5 (+50% к весам ящиков 2–5 ур.)
  return 1 + 0.5 * (luck / 100);
}

function rollCrateCode() {
  const luckBonus = getLuckCrateBonus();
  const entries = Array.of(1, 2, 3, 4, 5).map(tier => {
    const def = CRATE_DEFS[tier];
    const weight = tier === 1 ? def.weight : def.weight * luckBonus;
    return { code: def.code, weight };
  });
  entries.push({ code: BUNDLE_CODE, weight: 14 * luckBonus });

  const totalWeight = entries.reduce((sum, item) => sum + item.weight, 0);
  let r = Math.random() * totalWeight;
  for (let i = 0; i < entries.length; i++) {
    r -= entries[i].weight;
    if (r <= 0) return entries[i].code;
  }
  return CRATE_DEFS[1].code;
}


function showFloatingCratePopup(r, c, crateName) {
  const grid = document.getElementById('mergeGrid');
  if (!grid) return;
  const targetCell = grid.children[r * MERGE_COLS + c];
  if (!targetCell) return;

  const rect = targetCell.getBoundingClientRect();
  const el = document.createElement('div');
  el.textContent = `📦 +1 ${crateName}`;
  el.style.cssText = `
    position: fixed;
    left: ${rect.left + rect.width / 2}px;
    top: ${rect.top + rect.height / 2}px;
    transform: translate(-50%, -50%);
    color: #8ac926;
    font-weight: 800;
    font-size: 14px;
    white-space: nowrap;
    text-shadow: 0 2px 4px #000, 0 0 8px rgba(138, 201, 38, 0.7);
    pointer-events: none;
    z-index: 9999;
    transition: transform 0.85s ease-out, opacity 0.85s ease-out;
  `;
  document.body.appendChild(el);

  requestAnimationFrame(() => {
    el.style.transform = 'translate(-50%, -58px) scale(1.12)';
    el.style.opacity = '0';
  });

  setTimeout(() => el.remove(), 900);
}
function showFloatingCustomHtml(r, c, innerHtml, color = '#8ac926') {
  const grid = document.getElementById('mergeGrid');
  if (!grid) return;
  const targetCell = grid.children[r * MERGE_COLS + c];
  if (!targetCell) return;

  const rect = targetCell.getBoundingClientRect();
  const el = document.createElement('div');
  el.innerHTML = innerHtml;
  el.style.cssText = `
    position: fixed;
    left: ${rect.left + rect.width / 2}px;
    top: ${rect.top + rect.height / 2}px;
    transform: translate(-50%, -50%);
    color: ${color};
    font-weight: 800;
    font-size: 14px;
    white-space: nowrap;
    display: flex;
    align-items: center;
    gap: 6px;
    text-shadow: 0 2px 4px #000, 0 0 8px rgba(0, 0, 0, 0.85);
    pointer-events: none;
    z-index: 9999;
    transition: transform 0.9s ease-out, opacity 0.9s ease-out;
  `;
  document.body.appendChild(el);

  requestAnimationFrame(() => {
    el.style.transform = 'translate(-50%, -62px) scale(1.15)';
    el.style.opacity = '0';
  });

  setTimeout(() => el.remove(), 950);
}
function collectLootCrate(r, c, tier) {
  if (!gameState.crates) {
    gameState.crates = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  }
  gameState.crates[tier] = (Number(gameState.crates[tier]) || 0) + 1;

  const def = CRATE_DEFS[tier];
  const crateName = def ? def.name : `Ящик ${tier} ур.`;

  playCustomCellFx(r, c, 'open', 2.8);
  showFloatingCratePopup(r, c, crateName);

  setCell(r, c, 0);
  selectedMergeCell = null;
  applyGravityAndRefill();
  saveMergeBoardLocal();
  updateChangedCells();
  saveGame();
  triggerColumnCascadeIfNeeded(c);

  if (typeof renderStorage === 'function') {
    renderStorage();
  }
}


function collectRationBundle(r, c) {
  if (!gameState.rations) {
    gameState.rations = { rusk: 0, ration: 0, potato: 0, choco: 0 };
  }
  const keys = ['rusk', 'ration', 'potato', 'choco'];
  const picked = keys[Math.floor(Math.random() * keys.length)];
  gameState.rations[picked] = (Number(gameState.rations[picked]) || 0) + 1;

  const meta = (typeof BATTLE_RATIONS_META !== 'undefined' && BATTLE_RATIONS_META[picked])
    ? BATTLE_RATIONS_META[picked]
    : { frameIdx: 0, title: 'Паёк' };
  const bgPos = `${((meta.frameIdx || 0) * 100) / 3}% 0`;

  playCustomCellFx(r, c, 'open', 2.8);
  showFloatingCustomHtml(
    r,
    c,
    `<span style="display:inline-block; width:30px; height:30px; background-image:url('img/items_icons.png'); background-size:400% 100%; background-position:${bgPos}; background-repeat:no-repeat; image-rendering:pixelated;"></span><span>+1 ${meta.title}</span>`,
    '#8ac926'
  );

  setCell(r, c, 0);
  selectedMergeCell = null;
  applyGravityAndRefill();
  saveMergeBoardLocal();
  updateChangedCells();
  saveGame();
  triggerColumnCascadeIfNeeded(c);

  if (typeof renderStorage === 'function') {
    renderStorage();
  }
}

function collectSpecialDocToStorage(r, c, docKey) {
  if (!gameState.docs) {
    gameState.docs = { techDoc: 0 };
  }
  gameState.docs[docKey] = (Number(gameState.docs[docKey]) || 0) + 1;

  playCustomCellFx(r, c, 'open', 2.8);
  showFloatingCustomHtml(r, c, '📕 +1 Тех. документация', '#ffca3a');

  setCell(r, c, 0);
  selectedMergeCell = null;
  applyGravityAndRefill();
  saveMergeBoardLocal();
  updateChangedCells();
  saveGame();
  triggerColumnCascadeIfNeeded(c);

  if (typeof renderStorage === 'function') {
    renderStorage();
  }
}

let isCascadeMode = true;

document.addEventListener('DOMContentLoaded', () => {
  initMergeGame();

  const openBtn = document.getElementById('openMergeGameBtn');
  const menuView = document.getElementById('workMenuView');
  const mergeView = document.getElementById('workMergeView');
  const eraserBtn = document.getElementById('eraserMergeBtn');
  if (eraserBtn) {
    eraserBtn.addEventListener('click', toggleEraserMode);
  }

  const openCascadeBtn = document.getElementById('openMergeGameCascadeBtn');

  if (openBtn && menuView && mergeView) {
    openBtn.addEventListener('click', () => {
      isCascadeMode = true;
      menuView.classList.add('hidden');
      mergeView.classList.remove('hidden');
      renderMergeBoard();
    });
  }


  if (openCascadeBtn && menuView && mergeView) {
    openCascadeBtn.addEventListener('click', () => {
      isCascadeMode = true;
      menuView.classList.add('hidden');
      mergeView.classList.remove('hidden');
      renderMergeBoard();
    });
  }



  const shuffleBtn = document.getElementById('shuffleMergeBtn');
  if (shuffleBtn) {
    shuffleBtn.addEventListener('click', shuffleMergeBoard);
  }
  const burnBtn = document.getElementById('burnMergeBtn');
  if (burnBtn) {
    burnBtn.addEventListener('click', burnMergeBoard);
  }
  updateMergeActionButtons();

  const mergeGrid = document.getElementById('mergeGrid');
  if (mergeGrid) {
    let swipeStart = null;
    const SWIPE_THRESHOLD = 18; // Порог срабатывания свайпа в пикселях

    mergeGrid.addEventListener('pointerdown', (e) => {
      const cell = e.target.closest('.merge-cell');
      if (!cell) return;
      e.preventDefault();

      const idx = parseInt(cell.dataset.idx, 10);
      if (isNaN(idx)) return;

      const r = Math.floor(idx / MERGE_COLS);
      const c = idx % MERGE_COLS;

      swipeStart = {
        pointerId: e.pointerId,
        r,
        c,
        x: e.clientX,
        y: e.clientY,
        triggered: false
      };

      handleMergeClick(r, c);
    });

    mergeGrid.addEventListener('pointermove', (e) => {
      if (!swipeStart || swipeStart.triggered || e.pointerId !== swipeStart.pointerId) return;

      const dx = e.clientX - swipeStart.x;
      const dy = e.clientY - swipeStart.y;
      if (Math.hypot(dx, dy) < SWIPE_THRESHOLD) return;

      swipeStart.triggered = true;

      let targetR = swipeStart.r;
      let targetC = swipeStart.c;

      if (Math.abs(dx) > Math.abs(dy)) {
        targetC += dx > 0 ? 1 : -1;
      } else {
        targetR += dy > 0 ? 1 : -1;
      }

      if (
        targetR >= 0 &&
        targetR < MERGE_ROWS &&
        targetC >= 0 &&
        targetC < MERGE_COLS &&
        selectedMergeCell &&
        selectedMergeCell.r === swipeStart.r &&
        selectedMergeCell.c === swipeStart.c
      ) {
        handleMergeClick(targetR, targetC);
      }
    });

    const clearSwipe = (e) => {
      if (swipeStart && e.pointerId === swipeStart.pointerId) {
        swipeStart = null;
      }
    };

    mergeGrid.addEventListener('pointerup', clearSwipe);
    mergeGrid.addEventListener('pointercancel', clearSwipe);
  }

});

function ensureMergeBoard() {
  const totalCells = MERGE_COLS * MERGE_ROWS;
  if (!Array.isArray(gameState.mergeBoard) || gameState.mergeBoard.length !== totalCells) {
    const localData = loadMergeBoardLocal();
    if (localData && localData.board.length === totalCells) {
      gameState.mergeBoard = localData.board;
      gameState.shuffleCount = localData.shuffles;
      gameState.mergeMoves = localData.moves;
      gameState.eraserCharges = localData.eraser;
    } else {
      gameState.mergeBoard = Array.from({ length: totalCells }, () => randomStartDoc(false));
      gameState.shuffleCount = 0;
      gameState.mergeMoves = 0;
      gameState.eraserCharges = 0;
      saveMergeBoardLocal();
    }
  }
  return gameState.mergeBoard;
}


function getCell(r, c) {
  const board = ensureMergeBoard();
  return board[r * MERGE_COLS + c];
}


function setCell(r, c, val) {
  gameState.mergeBoard[r * MERGE_COLS + c] = val;
}

function renderMergeBoard() {
  const grid = document.getElementById('mergeGrid');
  if (!grid) return;
  grid.innerHTML = '';
  for (let r = 0; r < MERGE_ROWS; r++) {
    for (let c = 0; c < MERGE_COLS; c++) {
      const lvl = getCell(r, c) || 1;
      const cellEl = document.createElement('div');
      cellEl.className = 'merge-cell';
      cellEl.dataset.idx = r * MERGE_COLS + c;
      if (lastMergedCell && lastMergedCell.r === r && lastMergedCell.c === c) {
        cellEl.classList.add('anim-pop');
      } else if (fallingCellsSet.has(`${r}-${c}`)) {
        cellEl.classList.add('anim-fall');
      }
      if (selectedMergeCell && selectedMergeCell.r === r && selectedMergeCell.c === c) {
        cellEl.classList.add('selected');
      }
      const meta = getCellSpriteMeta(lvl);
      if (meta.extraClass) {
        cellEl.classList.add(...meta.extraClass.split(' '));
      }
      cellEl.title = meta.title;
      cellEl.innerHTML = `
        <div class="merge-sprite" style="background-position: ${getSpritePosX(meta.frameIdx)} 0;"></div>
      `;
      grid.appendChild(cellEl);
    }
  }
  lastMergedCell = null; fallingCellsSet.clear();
  updateMergeMovesUI();
}

function updateChangedCells() {
  const grid = document.getElementById('mergeGrid');
  if (!grid || grid.children.length !== MERGE_COLS * MERGE_ROWS) {
    renderMergeBoard();
    return;
  }
  for (let r = 0; r < MERGE_ROWS; r++) {
    for (let c = 0; c < MERGE_COLS; c++) {
      const idx = r * MERGE_COLS + c;
      const cellEl = grid.children[idx];
      const lvl = getCell(r, c) || 1;
      // Сбрасываем временные стили полета и анимаций
      cellEl.style.transform = '';
      cellEl.style.transition = '';
      cellEl.style.zIndex = '';
      cellEl.style.animationDelay = '';
      cellEl.className = 'merge-cell';

      if (lastMergedCell && lastMergedCell.r === r && lastMergedCell.c === c) {
        // Принудительный перезапуск CSS-анимации pop
        void cellEl.offsetWidth;
        cellEl.classList.add('anim-pop');
      } else if (fallingCellsSet.has(`${r}-${c}`)) {
        void cellEl.offsetWidth;
        cellEl.classList.add('anim-fall');
      }
      const meta = getCellSpriteMeta(lvl);
      if (meta.extraClass) {
        cellEl.classList.add(...meta.extraClass.split(' '));
      }
      cellEl.title = meta.title;
      const sprite = cellEl.querySelector('.merge-sprite');
      if (sprite) {
        sprite.style.backgroundPosition = `${getSpritePosX(meta.frameIdx)} 0`;
      }
    }
  }
  lastMergedCell = null;
  fallingCellsSet.clear();
}

let isMergingAnim = false;
let isEraserMode = false;

function setEraserMode(active) {
  isEraserMode = active;
  const grid = document.getElementById('mergeGrid');
  const btn = document.getElementById('eraserMergeBtn');
  if (grid) grid.classList.toggle('eraser-active', active);
  if (btn) btn.classList.toggle('active-mode', active);
}

function toggleEraserMode() {
  if (isMergingAnim) return;
  if (isEraserMode) {
    setEraserMode(false);
    return;
  }

  const charges = getEraserCharges();
  if (charges > 0) {
    selectedMergeCell = null;
    updateSelectionVisuals();
    setEraserMode(true);
    return;
  }

  const isotope = Number(gameState.resources?.isotope) || 0;
  if (isotope >= 1) {
    askMergeConfirm(
      '☢️',
      'Использовать Y-изотоп?',
      'Бесплатные заряды закончились.\nАктивировать выжигатель за 1 ☢️ Y-изотоп? (Ресурс спишется в момент выжигания клетки).',
      'Активировать (1 ☢️)',
      () => {
        selectedMergeCell = null;
        updateSelectionVisuals();
        setEraserMode(true);
      }
    );
    return;
  }

  const movesLeft = 100 - ((Number(gameState.mergeMoves) || 0) % 100);
  const msg = `Нет зарядов выжигателя и Y-изотопа!\nБесплатный заряд выдаётся каждые 100 ходов (осталось: ${movesLeft}).`;
  if (typeof showGameAlert === 'function') showGameAlert('🔦', 'Выжигатель', msg);
  else alert(msg);
}
function showFloatingCreditsPopup(r, c, amount) {
  const grid = document.getElementById('mergeGrid');
  if (!grid) return;
  const targetCell = grid.children[r * MERGE_COLS + c];
  if (!targetCell) return;

  const rect = targetCell.getBoundingClientRect();
  const el = document.createElement('div');
  el.textContent = `+${amount} 💰`;
  el.style.cssText = `
    position: fixed;
    left: ${rect.left + rect.width / 2}px;
    top: ${rect.top + rect.height / 2}px;
    transform: translate(-50%, -50%);
    color: #ffca3a;
    font-weight: 800;
    font-size: 16px;
    text-shadow: 0 2px 4px #000, 0 0 8px rgba(255, 202, 58, 0.7);
    pointer-events: none;
    z-index: 9999;
    transition: transform 0.85s ease-out, opacity 0.85s ease-out;
  `;
  document.body.appendChild(el);

  requestAnimationFrame(() => {
    el.style.transform = 'translate(-50%, -56px) scale(1.15)';
    el.style.opacity = '0';
  });

  setTimeout(() => el.remove(), 900);
}

function openMergeEnvelope(r, c) {
  const luck = Math.max(1, Number(gameState.skills?.luck) || 1);
  const reaction = Math.max(1, Number(gameState.skills?.charisma) || 1);
  const luckMult = 1 + (luck - 1) * 0.02; // +2% к весу ценного лута за единицу удачи

  const wBoom = 16;
  const wCredits = 32;
  const wDoc = 44;
  const wRare = 8 * luckMult;
  const totalW = wBoom + wCredits + wDoc + wRare;
  const roll = Math.random() * totalW;

  // 1. Взрыв конверта (превращает в мусор себя и часть соседних листиков 1-9 ур.)
  // 1. Взрыв конверта (превращает в мусор себя и часть соседних листиков 1-9 ур.)
  if (roll < wBoom) {
    playCustomCellFx(r, c, 'boom', 3.4);

    setCell(r, c, TRASH_CODE);

    // Чем выше реакция, тем меньше шанс зацепить соседние документы
    const spreadChance = Math.max(0.15, 0.55 - (reaction - 1) * 0.015);
    const neighbors = [
      [r - 1, c],
      [r + 1, c],
      [r, c - 1],
      [r, c + 1]
    ];

    neighbors.forEach(([nr, nc]) => {
      if (nr >= 0 && nr < MERGE_ROWS && nc >= 0 && nc < MERGE_COLS) {
        const nVal = getCell(nr, nc);
        if (nVal >= 1 && nVal <= 9 && Math.random() < spreadChance) {
          setCell(nr, nc, TRASH_CODE);
        }
      }
    });

    if (typeof isVKEnvironment !== 'undefined' && isVKEnvironment && typeof vkBridge !== 'undefined') {
      vkBridge.send('VKWebAppTapticNotificationOccurred', { type: 'error' }).catch(() => {});
    }

    selectedMergeCell = null;
    saveMergeBoardLocal();
    updateChangedCells();

    // Волна тряски по самим документам от эпицентра взрыва (r, c)
    const gridEl = document.getElementById('mergeGrid');
    if (gridEl) {
      for (let wr = 0; wr < MERGE_ROWS; wr++) {
        for (let wc = 0; wc < MERGE_COLS; wc++) {
          const dist = Math.hypot(wr - r, wc - c);
          if (dist > 6) continue;
          const cellEl = gridEl.children[wr * MERGE_COLS + wc];
          if (!cellEl) continue;

          cellEl.classList.remove('blast-wave');
          void cellEl.offsetWidth;
          const sp = cellEl.querySelector('.merge-sprite');
          if (sp) sp.style.animationDelay = `${Math.round(dist * 28)}ms`;
          cellEl.classList.add('blast-wave');
          setTimeout(() => {
            cellEl.classList.remove('blast-wave');
            if (sp) sp.style.animationDelay = '';
          }, 650);
        }
      }
    }

    return;
  }


  // 2. Деньги (100 - 500 кредитов, вылетает цифра, клетка схлопывается)
  if (roll < wBoom + wCredits) {
    const baseCredits = 100 + Math.floor(Math.random() * 401);
    const finalCredits = Math.min(500, Math.round(baseCredits * (1 + (luck - 1) * 0.005)));

    showFloatingCreditsPopup(r, c, finalCredits);
    setCell(r, c, 0);
    selectedMergeCell = null;
    applyGravityAndRefill();
    saveMergeBoardLocal();
    updateChangedCells();
    addResource('credits', finalCredits);
    triggerColumnCascadeIfNeeded(c);
    return;

  }

  // 3. Документ 4-9 уровня (листы 1-3 ур. из конверта исключены)
  if (roll < wBoom + wCredits + wDoc) {
    const maxDocLvl = Math.min(9, 6 + Math.floor(luck / 6));
    const docLvl = 4 + Math.floor(Math.random() * (maxDocLvl - 4 + 1));

    playCustomCellFx(r, c, 'low', 2.4);
    setCell(r, c, docLvl);
    lastMergedCell = { r, c };
    selectedMergeCell = null;
    saveMergeBoardLocal();
    updateChangedCells();
    return;
  }


  // 4. Редкий приз: Тех. документация (10)
  playCustomCellFx(r, c, 'sparks', 3.4);
  setCell(r, c, 10);
  lastMergedCell = { r, c };
  selectedMergeCell = null;
  saveMergeBoardLocal();
  updateChangedCells();

}
function showComboPopup(r, c, multiplier, xpGained) {
  const grid = document.getElementById('mergeGrid');
  if (!grid) return;
  const targetCell = grid.children[r * MERGE_COLS + c];
  if (!targetCell) return;

  const rect = targetCell.getBoundingClientRect();
  const el = document.createElement('div');
  el.innerHTML = `КОМБО ×${multiplier}!<br><span style="font-size:12px; color:#8ac926;">+${xpGained} 🎖</span>`;
  el.style.cssText = `
    position: fixed;
    left: ${rect.left + rect.width / 2}px;
    top: ${rect.top}px;
    transform: translate(-50%, -20%);
    color: #ff595e;
    font-weight: 900;
    font-size: 15px;
    text-align: center;
    line-height: 1.15;
    text-shadow: 0 2px 4px #000, 0 0 10px rgba(255, 89, 94, 0.8);
    pointer-events: none;
    z-index: 9999;
    transition: transform 0.9s ease-out, opacity 0.9s ease-out;
  `;
  document.body.appendChild(el);

  requestAnimationFrame(() => {
    el.style.transform = 'translate(-50%, -52px) scale(1.2)';
    el.style.opacity = '0';
  });

  setTimeout(() => el.remove(), 950);
}

// Ищет непрерывную вертикальную группу из 2 и более одинаковых документов (1-9 ур.) в столбце originCol
function findCascadeGroupInColumn(originCol) {
  if (originCol < 0 || originCol >= MERGE_COLS) return null;

  for (let r = MERGE_ROWS - 1; r >= 1; r--) {
    const val = getCell(r, originCol);
    if (val < 1 || val >= 10) continue;

    // Считаем сколько одинаковых листиков подряд идёт вверх от r
    const rows = [r];
    let topR = r - 1;
    while (topR >= 0 && getCell(topR, originCol) === val) {
      rows.push(topR);
      topR--;
    }

    if (rows.length >= 2) {
      return {
        dstR: r,          // Нижняя клетка группы, куда схлопнется вся стопка
        col: originCol,
        clearRows: rows.slice(1), // Все верхние клетки группы, которые исчезнут
        count: rows.length,
        lvl: val
      };
    }
  }
  return null;
}

function runCascadeStep(comboMultiplier, originCol) {
  if (!isCascadeMode) {
    isMergingAnim = false;
    return;
  }

  const group = findCascadeGroupInColumn(originCol);
  if (!group) {
    isMergingAnim = false;
    return;
  }

  setTimeout(() => {
    // 2 листика -> +1 ур., 3 листика -> +2 ур., 4 листика -> +3 ур., но не выше 10 ур.
    const levelGain = group.count - 1;
    const newLevel = Math.min(10, group.lvl + levelGain);

    playMergeEffect(group.dstR, group.col, newLevel);

    if (typeof isVKEnvironment !== 'undefined' && isVKEnvironment && typeof vkBridge !== 'undefined') {
      vkBridge.send('VKWebAppTapticImpactOccurred', { style: 'medium' }).catch(() => {});
    }

    // Записываем итоговый документ вниз стопки, а все верхние одинаковые клетки очищаем
    setCell(group.dstR, group.col, newLevel);
    group.clearRows.forEach(rIdx => setCell(rIdx, group.col, 0));


    applyGravityAndRefill(group.dstR, group.col);

    // Бонус опыта умножается на комбо и на размер схлопнувшейся стопки (count - 1)
    const xpEarned = getMergeXpReward(group.lvl) * levelGain * comboMultiplier;
    addXp(xpEarned);
    showComboPopup(group.dstR, group.col, comboMultiplier, xpEarned);

    saveMergeBoardLocal();
    updateChangedCells();

    // Проверяем, не образовалась ли новая группа после падения в этом же столбце
    runCascadeStep(comboMultiplier + 1, originCol);
  }, 240);
}
function triggerColumnCascadeIfNeeded(col) {
  if (!isCascadeMode) return;
  if (findCascadeGroupInColumn(col)) {
    isMergingAnim = true;
    runCascadeStep(1, col);
  }
}


function getMergeXpReward(sourceLvl) {
  if (sourceLvl >= 8) return 5; // Объединение 8-8 или 9-9
  if (sourceLvl >= 4) return 2; // Объединение 4-4 .. 7-7
  return 1;                     // Объединение 1-1 .. 3-3
}

function handleMergeClick(r, c) {
  if (isMergingAnim) return;
  const lvl = getCell(r, c);
  if (isEraserMode) {
    const isBurnableDoc = lvl >= 1 && lvl <= 10;
    const isTrash = lvl === TRASH_CODE;

    if (isBurnableDoc || isTrash || lvl === LETTER_CODE) {
      const charges = getEraserCharges();
      if (charges > 0) {
        gameState.eraserCharges = Math.max(0, charges - 1);
      } else if ((Number(gameState.resources?.isotope) || 0) >= 1) {
        addResource('isotope', -1);
      } else {
        setEraserMode(false);
        return;
      }

      setEraserMode(false);
      playMergeEffect(r, c, 4);
      setCell(r, c, 0);
      selectedMergeCell = null;
      applyGravityAndRefill();
      saveMergeBoardLocal();
      updateChangedCells();
      updateMergeActionButtons();
      triggerColumnCascadeIfNeeded(c);

    } else {
      const grid = document.getElementById('mergeGrid');
      const targetCell = grid ? grid.children[r * MERGE_COLS + c] : null;
      if (targetCell) {
        targetCell.classList.remove('anim-shake');
        void targetCell.offsetWidth;
        targetCell.classList.add('anim-shake');
        setTimeout(() => targetCell.classList.remove('anim-shake'), 300);
      }
      if (typeof isVKEnvironment !== 'undefined' && isVKEnvironment && typeof vkBridge !== 'undefined') {
        vkBridge.send('VKWebAppTapticNotificationOccurred', { type: 'error' }).catch(() => {});
      }
    }
    return;
  }

  if (lvl === 10) {
    collectSpecialDocToStorage(r, c, 'techDoc');
    return;
  }
  if (lvl === 10 || lvl === 106) {
    collectSpecialDocToStorage(r, c, 'techDoc');
    return;
  }

  const crateTier = getCrateTierByCode(lvl);
  if (crateTier > 0) {
    collectLootCrate(r, c, crateTier);
    return;
  }
  if (lvl === BUNDLE_CODE) {
    collectRationBundle(r, c);
    return;
  }

    if (lvl === LETTER_CODE) {
    openMergeEnvelope(r, c);
    return;
  }

  if (lvl === TRASH_CODE || lvl === WEIGHT_CODE) {
    return;
  }
  // 1. Первый клик — выделяем ячейку
  if (!selectedMergeCell) {
    selectedMergeCell = { r, c };
    updateSelectionVisuals();
    return;
  }

  // 2. Повторный клик по той же ячейке — снимаем выделение
  if (selectedMergeCell.r === r && selectedMergeCell.c === c) {
    selectedMergeCell = null;
    updateSelectionVisuals();
    return;
  }
  const isAdjacent = Math.abs(selectedMergeCell.r - r) + Math.abs(selectedMergeCell.c - c) === 1;
  const sourceLvl = getCell(selectedMergeCell.r, selectedMergeCell.c);

  if (isAdjacent && sourceLvl === lvl && lvl < 10) {
    const srcR = selectedMergeCell.r;
    const srcC = selectedMergeCell.c;
    const newLevel = lvl + 1;
    const grid = document.getElementById('mergeGrid');
    const srcCell = grid ? grid.children[srcR * MERGE_COLS + srcC] : null;
    const dstCell = grid ? grid.children[r * MERGE_COLS + c] : null;
    // Функция завершения слияния после прилета листика
    const finishMerge = () => {
      // 1. Запускаем вспышку мгновенно в точке столкновения
      playMergeEffect(r, c, newLevel);
      // 2. Короткая виброотдача на телефоне (усиленная для 8-10 уровней)
      if (typeof isVKEnvironment !== 'undefined' && isVKEnvironment && typeof vkBridge !== 'undefined') {
        const vibStyle = newLevel >= 8 ? 'medium' : 'light';
        vkBridge.send('VKWebAppTapticImpactOccurred', { style: vibStyle }).catch(() => {});
      }

      setCell(r, c, newLevel);
      setCell(srcR, srcC, 0);

      selectedMergeCell = null;
      applyGravityAndRefill(r, c);
      gameState.mergeMoves = (Number(gameState.mergeMoves) || 0) + 1;
      if (gameState.mergeMoves % 100 === 0) {
        gameState.eraserCharges = getEraserCharges() + 1;
        updateMergeActionButtons();
        showFloatingCustomHtml(r, c, '🔦 +1 Выжигатель', '#ffca3a');

        const eBtn = document.getElementById('eraserMergeBtn');
        if (eBtn) {
          eBtn.style.transition = 'box-shadow 0.25s, transform 0.25s, border-color 0.25s';
          eBtn.style.boxShadow = '0 0 14px #ffca3a';
          eBtn.style.borderColor = '#ffca3a';
          eBtn.style.transform = 'scale(1.12)';
          setTimeout(() => {
            eBtn.style.boxShadow = '';
            eBtn.style.borderColor = '';
            eBtn.style.transform = '';
          }, 1100);
        }
      }

      updateMergeMovesUI();
      saveMergeBoardLocal();
      // 2. Обновляем только изменившиеся ячейки без полного пересоздания всей сетки 8x12
      updateChangedCells();

      addXp(getMergeXpReward(lvl));
      if (isCascadeMode) {
        runCascadeStep(2, srcC);
      } else {
        isMergingAnim = false;
      }



    };
    // Если обе ячейки найдены на экране — запускаем плавное скольжение
    if (srcCell && dstCell) {
      isMergingAnim = true;
      // Вычисляем ровно 50% расстояния до соседней ячейки
      const dx = (dstCell.offsetLeft - srcCell.offsetLeft) * 0.5;
      const dy = (dstCell.offsetTop - srcCell.offsetTop) * 0.5;
      // Быстрый сдвиг до границы соприкосновения за 55 мс
      srcCell.style.zIndex = '15';
      srcCell.style.transition = 'transform 0.055s ease-out';
      srcCell.style.transform = `translate(${dx}px, ${dy}px) scale(1.08)`;
      // Ровно в момент касания (55 мс) запускаем вспышку и обновляем ячейки
      setTimeout(finishMerge, 55);
    } else {
      finishMerge();
    }
  } else if (isAdjacent && sourceLvl !== lvl) {
    // Если нажали на соседнюю ячейку ДРУГОГО уровня — трясем выбранный листик
    const grid = document.getElementById('mergeGrid');
    const srcCell = grid ? grid.children[selectedMergeCell.r * MERGE_COLS + selectedMergeCell.c] : null;
    if (srcCell) {
      srcCell.classList.remove('anim-shake');
      void srcCell.offsetWidth; // Сбрасываем анимацию, чтобы сработала при повторном клике
      srcCell.classList.add('anim-shake');
      setTimeout(() => srcCell.classList.remove('anim-shake'), 300);
    }
    // Снимаем выделение с клетки сразу при неудачной попытке
    selectedMergeCell = null;
    updateSelectionVisuals();
    // Короткая двойная виброотдача ошибки в ВК
    if (typeof isVKEnvironment !== 'undefined' && isVKEnvironment && typeof vkBridge !== 'undefined') {
      vkBridge.send('VKWebAppTapticNotificationOccurred', { type: 'error' }).catch(() => {});
    }
  } else {
    // Если нажали на дальнюю ячейку (не соседнюю) — просто переносим выделение на неё
    selectedMergeCell = { r, c };
    updateSelectionVisuals();
  }
}

// Падение верхних объектов в пустые ячейки и генерация новых 1-3 ур. сверху
function applyGravityAndRefill(mergedR = -1, mergedC = -1, allowCrate = true) {
  fallingCellsSet.clear();
  lastMergedCell = null;

  for (let c = 0; c < MERGE_COLS; c++) {
    const colItems = Array.of();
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
        setCell(r, c, randomStartDoc(allowCrate));
        fallingCellsSet.add(`${r}-${c}`);
      }
    }
  }
}


const SHUFFLE_BASE_COST = 100;
const BURN_FUEL_COST = 10;

function getShuffleCost() {
  const count = Number(gameState.shuffleCount) || 0;
  return Math.round(SHUFFLE_BASE_COST * Math.pow(1.5, count));
}

function updateMergeActionButtons() {
  const shuffleCost = getShuffleCost();
  const credits = Number(gameState.resources?.credits) || 0;
  const fuel = Number(gameState.resources?.fuel) || 0;
  const charges = getEraserCharges();
  const isotope = Number(gameState.resources?.isotope) || 0;

  const eraserBtn = document.getElementById('eraserMergeBtn');
  if (eraserBtn) {
    eraserBtn.textContent = charges > 0 ? `🔦 ${charges}` : (isotope > 0 ? '🔦 1 ☢️' : '🔦 0');
    eraserBtn.classList.toggle('is-disabled', charges <= 0 && isotope <= 0);
    eraserBtn.classList.toggle('active-mode', isEraserMode);
  }


  const shuffleBtn = document.getElementById('shuffleMergeBtn');
  if (shuffleBtn) {
    shuffleBtn.textContent = `🔀 ${shuffleCost} 💰`;
    shuffleBtn.disabled = false;
    shuffleBtn.classList.toggle('is-disabled', credits < shuffleCost);
  }

  const burnBtn = document.getElementById('burnMergeBtn');
  if (burnBtn) {
    burnBtn.textContent = `🔥 ${BURN_FUEL_COST} ⛽`;
    burnBtn.disabled = false;
    burnBtn.classList.toggle('is-disabled', fuel < BURN_FUEL_COST);
  }
}

function updateMergeMovesUI() {
  const el = document.getElementById('mergeMovesCount');
  if (el) {
    el.textContent = Number(gameState.mergeMoves) || 0;
  }
}

async function askMergeConfirm(icon, title, message, confirmLabel, onConfirm) {
  if (typeof showGameConfirm === 'function') {
    const confirmed = await showGameConfirm(icon, title, message, confirmLabel);
    if (confirmed) {
      onConfirm();
    }
    return;
  }
  if (window.confirm(`${title}\n\n${message}`)) {
    onConfirm();
  }
}

function executeShuffleMergeBoard(cost) {
  if (isMergingAnim) return;
  if ((gameState.resources?.credits || 0) < cost) {
    if (typeof showGameAlert === 'function') {
      showGameAlert('💰', 'Недостаточно кредитов', `Для перетасовки архива нужно ${cost} 💰.`);
    } else {
      alert(`Для перетасовки архива нужно ${cost} 💰!`);
    }
    return;
  }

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
  updateChangedCells();
  playShuffleBoardAnim();
  addResource('credits', -cost);

}

function shuffleMergeBoard() {
  if (isMergingAnim) return;

  const cost = getShuffleCost();
  if ((gameState.resources?.credits || 0) < cost) {
    if (typeof showGameAlert === 'function') {
      showGameAlert('💰', 'Недостаточно кредитов', `Для перетасовки архива нужно ${cost} 💰.`);
    } else {
      alert(`Для перетасовки архива нужно ${cost} 💰!`);
    }
    return;
  }

  const nextCost = Math.round(cost * 1.5);
  askMergeConfirm(
    '🔀',
    'Перемешать архив?',
    `Спишется ${cost} кредитов.\nСледующее перемешивание будет стоить ${nextCost} кредитов.`,
    `Перемешать (${cost})`,
    () => executeShuffleMergeBoard(cost)
  );
}

function executeBurnMergeBoard() {
  if (isMergingAnim) return;
  if ((gameState.resources?.fuel || 0) < BURN_FUEL_COST) {
    if (typeof showGameAlert === 'function') {
      showGameAlert('⛽', 'Недостаточно топлива', `Чтобы сжечь доску, нужно ${BURN_FUEL_COST} топлива.`);
    } else {
      alert(`Чтобы сжечь доску, нужно ${BURN_FUEL_COST} топлива!`);
    }
    return;
  }

  gameState.shuffleCount = 0;
  gameState.mergeMoves = 0;
  gameState.eraserCharges = 1;
  setEraserMode(false);
  updateMergeMovesUI();
  updateMergeActionButtons();

  const board = ensureMergeBoard();
  for (let i = 0; i < gameState.mergeBoard.length; i++) {
    gameState.mergeBoard[i] = 0;
  }

  selectedMergeCell = null;
  applyGravityAndRefill(-1, -1, false);
  saveMergeBoardLocal();
  updateChangedCells();
  addResource('fuel', -BURN_FUEL_COST);

}

function burnMergeBoard() {
  if (isMergingAnim) return;

  if ((gameState.resources?.fuel || 0) < BURN_FUEL_COST) {
    if (typeof showGameAlert === 'function') {
      showGameAlert('⛽', 'Недостаточно топлива', `Чтобы сжечь доску, нужно ${BURN_FUEL_COST} топлива.`);
    } else {
      alert(`Чтобы сжечь доску, нужно ${BURN_FUEL_COST} топлива!`);
    }
    return;
  }

  askMergeConfirm(
    '🔥',
    'Сжечь всю доску?',
    `Все текущие элементы на поле заменятся новыми.\nСпишется ${BURN_FUEL_COST} топлива, а цена перемешивания сбросится до ${SHUFFLE_BASE_COST}.`,
    `Сжечь (${BURN_FUEL_COST} ⛽)`,
    executeBurnMergeBoard
  );
}

// Мгновенно переключает рамку выделения без перерисовки всей сетки 8x12
function updateSelectionVisuals() {
  const grid = document.getElementById('mergeGrid');
  if (!grid) return;

  const prevSelected = grid.querySelector('.merge-cell.selected');
  if (prevSelected) prevSelected.classList.remove('selected');

  if (selectedMergeCell) {
    const idx = selectedMergeCell.r * MERGE_COLS + selectedMergeCell.c;
    const targetCell = grid.children[idx];
    if (targetCell) targetCell.classList.add('selected');
  }
}
function playShuffleBoardAnim() {
  const grid = document.getElementById('mergeGrid');
  if (!grid) return;

  for (let r = 0; r < MERGE_ROWS; r++) {
    for (let c = 0; c < MERGE_COLS; c++) {
      const cellEl = grid.children[r * MERGE_COLS + c];
      if (!cellEl) continue;

      cellEl.classList.remove('anim-shuffle');
      void cellEl.offsetWidth;
      // Волна от левого верхнего угла к правому нижнему (шаг 10 мс, всего ~180 мс задержки)
      cellEl.style.animationDelay = `${(r + c) * 10}ms`;
      cellEl.classList.add('anim-shuffle');
    }
  }
}


const MERGE_FX_FILES = {
  low: 'img/merge_fx_7.png',
  mid: 'img/merge_fx_9.png',
  max: 'img/merge_fx_10.png',
  sparks: 'img/fx_sparks.png',
  boom: 'img/fx_boom.png',
  open: 'img/fx_open.png'
};


const fxCache = {};

// Предзагружаем спрайты и автоматически определяем количество кадров в каждом
Object.entries(MERGE_FX_FILES).forEach(([key, src]) => {
  const img = new Image();
  img.onload = () => {
    const frames = Math.max(1, Math.round(img.naturalWidth / img.naturalHeight));
    fxCache[key] = { src, frames, loaded: true };
    if (img.decode) img.decode().catch(() => {}); // Заранее распаковываем в видеопамять
  };
  img.src = src;
});

// Создаем один постоянный элемент для эффектов, чтобы телефон не тратил время на создание DOM-узлов
let sharedFxEl = null;
let fxAnimId = null;

function playMergeEffect(r, c, newLevel) {
  const grid = document.getElementById('mergeGrid');
  if (!grid) return;

  let fxKey = 'low';
  if (newLevel === 10) fxKey = 'max';
  else if (newLevel >= 8) fxKey = 'mid';

  const fxData = fxCache[fxKey];
  if (!fxData || !fxData.loaded) return;

  const targetCell = grid.children[r * MERGE_COLS + c];
  if (!targetCell) return;

  if (!sharedFxEl) {
    sharedFxEl = document.createElement('div');
    sharedFxEl.className = 'merge-fx-overlay';
    document.body.appendChild(sharedFxEl);
  }

  if (fxAnimId) cancelAnimationFrame(fxAnimId);

  const rect = targetCell.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  // размер вспышек эффекта слияния
  let scaleMultiplier = 2.0; // Для 1-3 уровней
  if (newLevel === 10) scaleMultiplier = 5.0;
  else if (newLevel === 9) scaleMultiplier = 3.8;
  else if (newLevel >= 7) scaleMultiplier = 3.5; // Для 7-8 уровней (и 6-го, если нужно)
  else if (newLevel >= 4) scaleMultiplier = 3.0; // Для 4-6 уровней

  const fxSize = rect.width * scaleMultiplier;

  sharedFxEl.style.display = 'block';
  sharedFxEl.style.left = `${centerX}px`;
  sharedFxEl.style.top = `${centerY}px`;
  sharedFxEl.style.width = `${fxSize}px`;
  sharedFxEl.style.height = `${fxSize}px`;
  sharedFxEl.style.backgroundImage = `url('${fxData.src}')`;
  sharedFxEl.style.backgroundSize = `${fxData.frames * 100}% 100%`;
  sharedFxEl.style.backgroundPosition = '0% 0';

  let currentFrame = 0;
  const frameDuration = 35;
  let lastTime = performance.now();

  function step(now) {
    if (now - lastTime >= frameDuration) {
      currentFrame++;
      lastTime = now;

      if (currentFrame >= fxData.frames) {
        sharedFxEl.style.display = 'none';
        fxAnimId = null;
        return;
      }

      const posPercent = fxData.frames > 1 ? (currentFrame / (fxData.frames - 1)) * 100 : 0;
      sharedFxEl.style.backgroundPosition = `${posPercent}% 0`;
    }
    fxAnimId = requestAnimationFrame(step);
  }

  fxAnimId = requestAnimationFrame(step);
}
function playCustomCellFx(r, c, fxKey, scaleMultiplier = 3.0) {
  const grid = document.getElementById('mergeGrid');
  if (!grid) return;

  const fxData = fxCache[fxKey];
  if (!fxData || !fxData.loaded) return;

  const targetCell = grid.children[r * MERGE_COLS + c];
  if (!targetCell) return;

  if (!sharedFxEl) {
    sharedFxEl = document.createElement('div');
    sharedFxEl.className = 'merge-fx-overlay';
    document.body.appendChild(sharedFxEl);
  }

  if (fxAnimId) cancelAnimationFrame(fxAnimId);

  const rect = targetCell.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const fxSize = rect.width * scaleMultiplier;

  sharedFxEl.style.display = 'block';
  sharedFxEl.style.left = `${centerX}px`;
  sharedFxEl.style.top = `${centerY}px`;
  sharedFxEl.style.width = `${fxSize}px`;
  sharedFxEl.style.height = `${fxSize}px`;
  sharedFxEl.style.backgroundImage = `url('${fxData.src}')`;
  sharedFxEl.style.backgroundSize = `${fxData.frames * 100}% 100%`;
  sharedFxEl.style.backgroundPosition = '0% 0';

  let currentFrame = 0;
  const frameDuration = 40;
  let lastTime = performance.now();

  function step(now) {
    if (now - lastTime >= frameDuration) {
      currentFrame++;
      lastTime = now;

      if (currentFrame >= fxData.frames) {
        sharedFxEl.style.display = 'none';
        fxAnimId = null;
        return;
      }

      const posPercent = fxData.frames > 1 ? (currentFrame / (fxData.frames - 1)) * 100 : 0;
      sharedFxEl.style.backgroundPosition = `${posPercent}% 0`;
    }
    fxAnimId = requestAnimationFrame(step);
  }

  fxAnimId = requestAnimationFrame(step);
}
