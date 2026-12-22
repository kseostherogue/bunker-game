const BUNKER_SLOTS = 12; // 4 этажа по 3 отсека
const PRODUCTION_CYCLE_MS = 30 * 1000; // Цикл добычи: 30 секунд
const TOP_BUNKER_ROOMS = [
  { id: 'gate', title: 'Ворота', icon: '🚪', btnText: 'В бой!', targetTab: 'tabRaid' },
  { id: 'top_hangar', title: 'Ангар', icon: '🚜', btnText: 'Открыть', targetTab: 'tabHangar' },
  { id: 'cpu', title: 'ЦПУ', icon: '🖥️', btnText: 'Открыть', targetTab: 'tabCpu' }
];

const BATTLE_RATIONS_META = {
  rusk:   { frameIdx: 0, title: 'Сухарь',                 icon: '🥖', desc: 'Восстанавливает 25% ОЗ в бою.' },
  ration: { frameIdx: 1, title: 'Сухпай',                 icon: '🥫', desc: 'Восстанавливает 50% ОЗ в бою.' },
  potato: { frameIdx: 2, title: 'Картошка',         icon: '🥔', desc: 'Увеличивает длительность хода с 5с до 6с.' },
  choco:  { frameIdx: 3, title: 'Шоколадка «Феликсовна»', icon: '🍫', desc: 'Увеличивает длительность хода с 5с до 7с.' }
};


const ROOM_TYPES = {
  power_plant: {
    id: 'power_plant',
    title: 'Электростанция',
    icon: '⚡',
    mode: 'passive',
    buildCost: 100,
    powerGen: 10,
    powerCost: 0,
    desc: 'Вырабатывает электроэнергию для работы всех отсеков бункера.'
  },
  storage: {
    id: 'storage',
    title: 'Склад',
    icon: '📦',
    mode: 'passive',
    buildCost: 120,
    powerCost: 1,
    desc: 'Увеличивает вместимость склада (+10 × 1.75^(ур-1)). С ростом уровня требует больше энергии.'
  },
  server_room: {
    id: 'server_room',
    title: 'Серверная',
    icon: '🖥️',
    mode: 'auto_timer',
    buildCost: 200,
    powerCost: 2,
    baseIntervalSec: 60,
    intervalMult: 1.5,
    baseCredits: 25,
    baseXp: 8,
    desc: 'Вычисляет контракты и приносит кредиты и опыт. С улучшением растёт доход, время цикла (×1.5) и энергопотребление (×1.75).'
  },
  oil_rig: {
    id: 'oil_rig',
    title: 'НПЗ',
    icon: '⛽',
    mode: 'auto_timer',
    buildCost: 180,
    powerCost: 2,
    baseIntervalSec: 60,
    intervalMult: 1.5,
    baseFuel: 8,
    baseXp: 5,
    desc: 'Перегоняет сырьё в топливо для вылазок и даёт немного опыта.'
  },
  enricher: {
    id: 'enricher',
    title: 'Обогатитель',
    icon: '⚗️',
    mode: 'batch_craft',
    buildCost: 350,
    powerCost: 3,
    baseIntervalSec: 180, // 3 минуты
    intervalMult: 1.15,
    desc: 'Перерабатывает ресурсы 1-го уровня (нефть, чермет, цветмет) в материалы 2-го и 3-го уровня.'
  },
  canteen: {
    id: 'canteen',
    title: 'Пищеблок',
    icon: '🍲',
    mode: 'auto_timer',
    buildCost: 250,
    powerCost: 2,
    baseIntervalSec: 300, // 5 минут
    intervalMult: 1.2,
    desc: 'Готовит боевой паёк (сухарь, сухпай, сырую картошку или шоколадку «Феликсовна»). Улучшение ускоряет готовку на 10% и повышает шанс редких пайков.'
  },
  y_collider: {
    id: 'y_collider',
    title: 'Y-коллайдер',
    icon: '☢️',
    mode: 'batch_craft',
    buildCost: 10000,
    powerCost: 15,
    powerScale: 'linear_15',
    baseIntervalSec: 259200, // 3 дня (72 часа)
    desc: 'Потребляет по 1 ед. полимеров, микросхем и редкозёмов. Через 3 дня синтезирует 1 ☢️ Y-изотоп (-1% времени за уровень).'
  }
};




let selectedSlotIndex = null;

document.addEventListener('DOMContentLoaded', () => {
  initBunkerModule();
});

let lastBunkerSignature = '';
// отрисовка комнат
function getRoomSceneHtml(roomKey) {
  if (roomKey === 'power_plant') {
    return `
      <div class="room-scene" aria-hidden="true">
        <img class="room-layer room-layer-bg" src="img/rooms/base_power_bg.png" alt="">
        <div class="room-stage">
          <img class="room-layer room-layer-back" src="img/rooms/base_back.png" alt="">
          <div class="room-layer room-layer-sparks"></div>
          <img class="room-layer room-layer-diesel" src="img/rooms/base_diesel.png" alt="">
          <img class="room-layer room-layer-front" src="img/rooms/base_front.png" alt="">
        </div>
        <img class="room-layer room-layer-frame" src="img/base_room_frame.png" alt="">
      </div>
    `;
  }

  if (roomKey === 'storage') {
    return `
      <div class="room-scene" aria-hidden="true">
        <img class="room-layer room-layer-bg" src="img/rooms/base_storage_bg.png" alt="">
        <div class="room-stage">
          <img class="room-layer room-layer-back" src="img/rooms/base_storage_back.png" alt="">
        </div>
        <img class="room-layer room-layer-frame" src="img/base_room_frame.png" alt="">
      </div>
    `;
  }

  if (roomKey === 'top_hangar') {
    return `
      <div class="room-scene" aria-hidden="true">
        <img class="room-layer room-layer-bg" src="img/rooms/base_hangar_bg.png" alt="">
        <div class="room-stage">
        </div>
        <canvas id="bunkerMiniTankCanvas" width="160" height="90" style="position: absolute; left: 115px; bottom: 4px; transform: translateX(-50%); width: 150px; height: auto; border: none; background: transparent; pointer-events: none; z-index: 4;"></canvas>
        <img class="room-layer room-layer-frame" src="img/base_room_frame.png" alt="">
      </div>
    `;
  }

  if (roomKey === 'gate') {
    return `
      <div class="room-scene" aria-hidden="true">
        <img class="room-layer room-layer-bg" src="img/rooms/base_gate_bg.png" alt="">
        <div class="room-stage">
        </div>
        <canvas id="bunkerMiniTankCanvas" width="160" height="90" style="position: absolute; left: 115px; bottom: 4px; transform: translateX(-50%); width: 150px; height: auto; border: none; background: transparent; pointer-events: none; z-index: 4;"></canvas>
        <img class="room-layer room-layer-frame" src="img/base_room_frame.png" alt="">
      </div>
    `;
  }

  return '';
}

function formatRoomDuration(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  if (totalSec >= 86400) {
    const d = Math.floor(totalSec / 86400);
    const h = Math.floor((totalSec % 86400) / 3600);
    return `${d}д ${h}ч`;
  }
  if (totalSec >= 3600) {
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    return `${h}ч ${m}м`;
  }
  if (totalSec >= 60) {
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m}м ${s}с`;
  }
  return `${totalSec}с`;
}

function getRoomCycleMs(slot) {
  const def = ROOM_TYPES[slot.type];
  if (!def || !def.baseIntervalSec) return 60000;
  const lvl = slot.level || 1;

  if (slot.type === 'y_collider') {
    const speedMult = Math.max(0.2, 1 - (lvl - 1) * 0.01); // -1% времени за уровень
    return Math.round(def.baseIntervalSec * 1000 * speedMult);
  }
  if (slot.type === 'canteen') {
    const speedMult = Math.max(0.2, 1 - (lvl - 1) * 0.10); // -10% времени готовки за уровень
    return Math.round(def.baseIntervalSec * 1000 * speedMult);
  }
  if (slot.type === 'enricher') {
    const speedMult = Math.max(0.16, 1 - (lvl - 1) * 0.08); // -8% времени переработки за уровень
    return Math.round(def.baseIntervalSec * 1000 * speedMult);
  }
  const mult = def.intervalMult || 1;
  return Math.round(def.baseIntervalSec * 1000 * Math.pow(mult, lvl - 1));
}


function getRoomUpgradeCost(slot) {
  const def = ROOM_TYPES[slot.type];
  if (!def) return 100;
  const lvl = slot.level || 1;
  return Math.round(def.buildCost * Math.pow(2, lvl));
}

function getBunkerSignature(now) {
  const expSig = (typeof isExpeditionReadyToClaim === 'function' && isExpeditionReadyToClaim())
    ? 'gate_ready'
    : ((typeof isTankOnExpedition === 'function' && isTankOnExpedition()) ? 'gate_busy' : 'gate_idle');

  const roomsSig = gameState.bunker
    .map(slot => {
      if (!slot) return 'empty';
      const def = ROOM_TYPES[slot.type];
      if (!def || def.mode === 'passive') {
        return `${slot.type}:${slot.level || 1}:passive`;
      }
      if (def.mode === 'batch_craft' && (!slot.lastCollect || slot.lastCollect <= 0)) {
        return `${slot.type}:${slot.level || 1}:idle`;
      }
      const isReady = now - (slot.lastCollect || 0) >= getRoomCycleMs(slot) ? 1 : 0;
      return `${slot.type}:${slot.level || 1}:${isReady}`;
    })
    .join('|');

  return `${expSig}||${roomsSig}`;
}


function updateBunkerTimersOnly() {
  const grid = document.getElementById('bunkerGrid');
  if (!grid) return;

  const now = Date.now();
  if (getBunkerSignature(now) !== lastBunkerSignature) {
    renderBunker();
    return;
  }

  const gateTimerEl = grid.querySelector('[data-gate-timer="1"]');
  if (gateTimerEl && typeof isTankOnExpedition === 'function' && isTankOnExpedition()) {
    const rem = Math.max(0, gameState.activeExpedition.endTime - now);
    gateTimerEl.textContent = `⏳ ${formatRoomDuration(rem)}`;
  }

  gameState.bunker.forEach((slot, index) => {
    if (!slot) return;
    const def = ROOM_TYPES[slot.type];
    if (!def || def.mode === 'passive') return;
    if (def.mode === 'batch_craft' && (!slot.lastCollect || slot.lastCollect <= 0)) return;

    const statusEl = grid.querySelector(`[data-slot-timer="${index}"]`);
    if (!statusEl) return;
    const remainingMs = getRoomCycleMs(slot) - (now - (slot.lastCollect || 0));
    statusEl.textContent = `⏳ ${formatRoomDuration(remainingMs)}`;
  });
}

function initBunkerModule() {
  if (!Array.isArray(gameState.bunker) || gameState.bunker.length !== BUNKER_SLOTS) {
    gameState.bunker = Array(BUNKER_SLOTS).fill(null);
    saveGame();
  }

  document.getElementById('closeBuildModalBtn').addEventListener('click', () => {
    document.getElementById('buildModal').classList.add('hidden');
  });

  document.getElementById('collectAllBtn').addEventListener('click', collectAllRooms);

  renderBunker();
  if (typeof updateUI === 'function') updateUI();
  setInterval(updateBunkerTimersOnly, 1000);
}

function renderBunker() {
  const grid = document.getElementById('bunkerGrid');
  if (!grid) return;
  grid.innerHTML = '';

  const now = Date.now();
  lastBunkerSignature = getBunkerSignature(now);

  // 1. Верхние служебные отсеки (Ворота, Ангар, ЦПУ)
  TOP_BUNKER_ROOMS.forEach(room => {
    const cell = document.createElement('div');
    const sceneHtml = getRoomSceneHtml(room.id);

    const isGate = room.id === 'gate';
    const gateReady = isGate && typeof isExpeditionReadyToClaim === 'function' && isExpeditionReadyToClaim();
    const gateBusy = isGate && !gateReady && typeof isTankOnExpedition === 'function' && isTankOnExpedition();

    let topStatusHtml = `<div class="cell-status">${room.title}</div>`;
    if (gateReady) {
      topStatusHtml = `<div class="cell-status">Танк вернулся!</div>`;
    } else if (gateBusy) {
      const remMs = Math.max(0, gameState.activeExpedition.endTime - now);
      topStatusHtml = `<div class="cell-status" data-gate-timer="1">⏳ ${formatRoomDuration(remMs)}</div>`;
    }

    cell.className = 'bunker-cell built unified-room' + (sceneHtml ? ' has-art' : '') + (gateReady ? ' ready' : '');
    cell.style.cursor = room.targetTab ? 'pointer' : 'default';

    const fallbackScene = `
      <div class="room-scene" aria-hidden="true">
        <img class="room-layer room-layer-frame" src="img/base_room_frame.png" alt="">
      </div>
    `;

    cell.innerHTML = `
      ${sceneHtml || fallbackScene}
      <div class="room-art-level">Ур. 1</div>
      <button type="button" class="btn-room-settings" title="Информация об отсеке">⚙</button>
      ${sceneHtml ? '' : `<div class="cell-icon">${room.icon}</div>`}
      ${sceneHtml ? '' : `<div class="cell-title">${room.title}</div>`}
      ${topStatusHtml}
    `;

    if (isGate) {
      cell.addEventListener('click', () => {
        if (typeof openGateExpeditionModal === 'function') openGateExpeditionModal();
      });
    } else if (room.targetTab) {
      cell.addEventListener('click', () => {
        const navBtn = document.querySelector(`.nav-btn[data-target="${room.targetTab}"]`);
        if (navBtn) navBtn.click();
      });
    }

    cell.querySelector('.btn-room-settings').addEventListener('click', (e) => {
      e.stopPropagation();
      openTopRoomManageModal(room);
    });
    grid.appendChild(cell);
  });


  // 2. Строительные отсеки бункера (12 слотов)
  gameState.bunker.forEach((slot, index) => {
    const cell = document.createElement('div');
    if (!slot) {
      cell.className = 'bunker-cell empty-slot';
      cell.innerHTML = `
        <div class="room-scene" aria-hidden="true">
          <img class="room-layer room-layer-frame" src="img/base_room_frame.png" alt="">
        </div>
        <div class="cell-icon">➕</div>
        <div class="cell-title">Пустой блок</div>
        <div class="cell-status">Этаж ${Math.floor(index / 3) + 1}</div>
      `;
      cell.addEventListener('click', () => openBuildModal(index));
    } else {
      const room = ROOM_TYPES[slot.type];
      if (!room) return;
      const lvl = slot.level || 1;
      const sceneHtml = getRoomSceneHtml(slot.type);
      const fallbackFrameHtml = sceneHtml
        ? ''
        : `<div class="room-scene" aria-hidden="true"><img class="room-layer room-layer-frame" src="img/base_room_frame.png" alt=""></div>`;

      let isActionable = false; // Можно собрать или запустить (подсвечиваем зелёной рамкой)
      let statusText = '';

      if (room.mode === 'passive') {
        statusText = room.powerGen
          ? `+${Math.floor(room.powerGen * Math.pow(1.75, lvl - 1))} ⚡`
          : `Склад +${Math.floor(10 * Math.pow(1.75, lvl - 1))}`;
      } else if (room.mode === 'batch_craft' && (!slot.lastCollect || slot.lastCollect <= 0)) {
        isActionable = true;
        statusText = 'Готов к запуску';
      } else {
        const cycleMs = getRoomCycleMs(slot);
        const elapsed = now - (slot.lastCollect || 0);
        if (elapsed >= cycleMs) {
          isActionable = true;
          statusText = 'Готово к сбору!';
        } else {
          statusText = `⏳ ${formatRoomDuration(cycleMs - elapsed)}`;
        }
      }

      cell.className =
        'bunker-cell built unified-room' +
        (isActionable ? ' ready' : '') +
        (sceneHtml ? ' has-art' : '');
      cell.style.cursor = 'pointer';

      const timerAttr = (!isActionable && room.mode !== 'passive') ? `data-slot-timer="${index}"` : '';

      cell.innerHTML = `
        ${sceneHtml || fallbackFrameHtml}
        <div class="room-art-level">Ур. ${lvl}</div>
        <button type="button" class="btn-room-settings" title="Управление отсеком">⚙</button>
        ${sceneHtml ? '' : `<div class="cell-icon">${room.icon}</div>`}
        ${sceneHtml ? '' : `<div class="cell-title">${room.title}</div>`}
        <div class="cell-status" ${timerAttr}>${statusText}</div>
      `;

      cell.querySelector('.btn-room-settings').addEventListener('click', (e) => {
        e.stopPropagation();
        openRoomManageModal(index);
      });

      cell.addEventListener('click', () => {
        if (isActionable) {
          collectRoom(index);
        } else {
          openRoomManageModal(index);
        }
      });
    }
    grid.appendChild(cell);
  });

  if (typeof renderBunkerMiniTank === 'function') {
    renderBunkerMiniTank();
  }
}


function openBuildModal(slotIndex) {
  selectedSlotIndex = slotIndex;
  const list = document.getElementById('buildOptionsList');
  const headerTitle = document.querySelector('#buildModal .modal-header h3, #buildModal .modal-header h4');
  if (headerTitle) {
    headerTitle.textContent = 'Постройка отсека';
  }
  if (!list) return;
  list.innerHTML = '';

  const freePower = (typeof getPowerCapacity === 'function' ? getPowerCapacity() : 5) -
                    (typeof getPowerUsed === 'function' ? getPowerUsed() : 0);

  Object.entries(ROOM_TYPES).forEach(([key, room]) => {
    const canAfford = gameState.resources.credits >= room.buildCost;
    const noPower = (room.powerCost || 0) > freePower;

    let btnText = `${room.buildCost} 💰`;
    if (noPower) btnText = `Нет ⚡ (${room.powerCost})`;

    let powerText = '';
    if (room.powerGen) {
      powerText = `<span style="color: #8ac926;">⚡ +${room.powerGen} мощности</span> • `;
    } else if (room.powerCost) {
      powerText = `<span style="color: #ff924c;">⚡ -${room.powerCost} энергии</span> • `;
    }

    const item = document.createElement('div');
    item.className = 'build-option';
    item.innerHTML = `
      <div class="build-info">
        <h4>${room.icon} ${room.title}</h4>
        <p>${powerText}${room.desc}</p>
      </div>
      <button type="button" class="btn-buy" ${!canAfford || noPower ? 'disabled' : ''}>
        ${btnText}
      </button>
    `;

    item.querySelector('button').addEventListener('click', () => buildRoom(key));
    list.appendChild(item);
  });

  document.getElementById('buildModal').classList.remove('hidden');
}

function buildRoom(roomKey) {
  const room = ROOM_TYPES[roomKey];
  if (!room || selectedSlotIndex === null) return;
  if (gameState.resources.credits < room.buildCost) return;

  const freePower = (typeof getPowerCapacity === 'function' ? getPowerCapacity() : 5) -
                    (typeof getPowerUsed === 'function' ? getPowerUsed() : 0);
  if ((room.powerCost || 0) > freePower) return;

  addResource('credits', -room.buildCost);
  gameState.bunker[selectedSlotIndex] = {
    type: roomKey,
    level: 1,
    lastCollect: room.mode === 'auto_timer' ? Date.now() : 0
  };

  saveGame();
  document.getElementById('buildModal').classList.add('hidden');
  renderBunker();
  if (typeof renderStorage === 'function') renderStorage();
}
function startBatchRoomCycle(slotIndex) {
  const slot = gameState.bunker[slotIndex];
  if (!slot) return;
  const lvl = slot.level || 1;

  if (slot.type === 'enricher') {
    const reqQty = lvl;
    const tier1Keys = ['ferrous', 'nonferrous', 'oil'];
    const labels = { ferrous: 'Чермет', nonferrous: 'Цветмет', oil: 'Нефть' };

    const available = tier1Keys.filter(k => (Number(gameState.items?.[k]) || 0) >= reqQty);
    if (available.length === 0) {
      showGameAlert('⚗️', 'Нехватка сырья', `Для запуска Обогатителя (Ур. ${lvl}) нужно <b>${reqQty} ед.</b> любого ресурса 1-го уровня (Чермет, Цветмет или Нефть).`);
      return;
    }

    const modal = document.getElementById('buildModal');
    const list = document.getElementById('buildOptionsList');
    if (!modal || !list) return;
    const hTitle = modal.querySelector('.modal-header h3, .modal-header h4');
    if (hTitle) hTitle.textContent = `Загрузка Обогатителя (${reqQty} ед.)`;

    const luck = Math.max(1, Number(gameState.skills?.luck) || 1);
    const tier3Pct = Math.round(Math.min(0.75, 0.12 + (lvl - 1) * 0.04 + (luck - 1) * 0.005) * 100);

    list.innerHTML = `<p style="font-size:12px; color:#aaa; margin-bottom:8px;">Шанс редкого выхода 3-го ур.: <b style="color:#e879f9;">${tier3Pct}%</b> • Время: <b>${formatRoomDuration(getRoomCycleMs(slot))}</b></p>`;

    available.forEach(key => {
      const row = document.createElement('div');
      row.className = 'build-option';
      row.innerHTML = `
        <div class="build-info">
          <h4>${labels[key]} (на складе: ${gameState.items[key]})</h4>
          <p>Загрузить ${reqQty} ед. на переработку</p>
        </div>
        <button type="button" class="btn-buy">Загрузить</button>
      `;
      row.querySelector('button').addEventListener('click', () => {
        addItem(key, -reqQty);
        slot.lastCollect = Date.now();
        modal.classList.add('hidden');
        saveGame();
        renderBunker();
      });
      list.appendChild(row);
    });
    modal.classList.remove('hidden');
    return;
  }


  if (slot.type === 'y_collider') {
    const reqKeys = ['polymers', 'microchip', 'rareEarth'];
    const hasAll = reqKeys.every(k => (Number(gameState.items?.[k]) || 0) >= 1);
    if (!hasAll) {
      showGameAlert('☢️', 'Нехватка компонентов', 'Для запуска Y-коллайдера требуется по <b>1 ед.</b> Полимеров, Микросхем и Редкозёмов.');
      return;
    }
    reqKeys.forEach(k => addItem(k, -1));
    slot.lastCollect = Date.now();
    saveGame();
    renderBunker();
  }
}
function showFloatingRoomPopup(slotIndex, htmlText, color = '#8ac926') {
  const grid = document.getElementById('bunkerGrid');
  if (!grid) return;

  // Верхние 3 карточки — служебные отсеки, строительные слоты идут со смещением TOP_BUNKER_ROOMS.length
  const domIdx = (typeof TOP_BUNKER_ROOMS !== 'undefined' ? TOP_BUNKER_ROOMS.length : 3) + slotIndex;
  const targetCell = grid.children[domIdx];
  if (!targetCell) return;

  const rect = targetCell.getBoundingClientRect();
  const el = document.createElement('div');
  el.innerHTML = htmlText;
  el.style.cssText = `
    position: fixed;
    left: ${rect.left + rect.width / 2}px;
    top: ${rect.top + rect.height * 0.45}px;
    transform: translate(-50%, -50%);
    color: ${color};
    font-weight: 800;
    font-size: 14px;
    text-align: center;
    white-space: nowrap;
    line-height: 1.25;
    text-shadow: 0 2px 4px #000, 0 0 8px rgba(0, 0, 0, 0.9);
    pointer-events: none;
    z-index: 9999;
    transition: transform 0.9s ease-out, opacity 0.9s ease-out;
  `;
  document.body.appendChild(el);

  requestAnimationFrame(() => {
    el.style.transform = 'translate(-50%, -62px) scale(1.12)';
    el.style.opacity = '0';
  });

  setTimeout(() => el.remove(), 950);
}

function collectRoom(index, silent = false) {
  const slot = gameState.bunker[index];
  if (!slot) return false;

  const def = ROOM_TYPES[slot.type];
  if (!def || def.mode === 'passive') return false;

  if (def.mode === 'batch_craft' && (!slot.lastCollect || slot.lastCollect <= 0)) {
    if (!silent) startBatchRoomCycle(index);
    return false;
  }

  const now = Date.now();
  const cycleMs = getRoomCycleMs(slot);
  if (now - (slot.lastCollect || 0) < cycleMs) return false;

  const lvl = slot.level || 1;
  const effMult = Math.pow(1.75, lvl - 1);

  if (slot.type === 'server_room') {
    const creditsGain = Math.floor(def.baseCredits * effMult);
    const xpGain = Math.floor(def.baseXp * effMult);
    slot.lastCollect = now;
    addResource('credits', creditsGain);
    addXp(xpGain);
    showFloatingRoomPopup(index, `+${creditsGain} 💰<br><span style="font-size:12px; color:#8ac926;">+${xpGain} 🎖</span>`, '#ffca3a');
  } else if (slot.type === 'oil_rig') {
    const fuelGain = Math.floor(def.baseFuel * effMult);
    const xpGain = Math.floor(def.baseXp * effMult);
    slot.lastCollect = now;
    addResource('fuel', fuelGain);
    addXp(xpGain);
    showFloatingRoomPopup(index, `+${fuelGain} ⛽<br><span style="font-size:12px; color:#8ac926;">+${xpGain} 🎖</span>`, '#ff924c');
  } else if (slot.type === 'canteen') {
    if (!gameState.rations) gameState.rations = { rusk: 0, ration: 0, potato: 0, choco: 0 };

    const rareBoost = 1 + (lvl - 1) * 0.25;
    const rationWeights = [
      { key: 'rusk',   weight: Math.max(15, 45 - (lvl - 1) * 3) },
      { key: 'potato', weight: 30 },
      { key: 'ration', weight: 15 * rareBoost },
      { key: 'choco',  weight: 10 * rareBoost }
    ];

    const totalW = rationWeights.reduce((sum, item) => sum + item.weight, 0);
    let roll = Math.random() * totalW;
    let picked = 'rusk';
    for (let i = 0; i < rationWeights.length; i++) {
      roll -= rationWeights[i].weight;
      if (roll <= 0) {
        picked = rationWeights[i].key;
        break;
      }
    }

    gameState.rations[picked] = (Number(gameState.rations[picked]) || 0) + 1;
    slot.lastCollect = now;
    saveGame();
    if (typeof renderStorage === 'function') renderStorage();
    const rMeta = BATTLE_RATIONS_META[picked];
    showFloatingRoomPopup(index, `${rMeta.icon} +1 ${rMeta.title}`, '#8ac926');
  } else if (slot.type === 'enricher') {
    const luck = Math.max(1, Number(gameState.skills?.luck) || 1);
    const tier3Chance = Math.min(0.75, 0.12 + (lvl - 1) * 0.04 + (luck - 1) * 0.005);
    const isTier3 = Math.random() < tier3Chance;


    const pool = isTier3 ? ['polymers', 'microchip', 'rareEarth'] : ['zip', 'ecb', 'pol'];
    const names = {
      zip: 'ЗИП', ecb: 'ЭКБ', pol: 'ГСМ',
      polymers: 'Полимеры', microchip: 'Микросхемы', rareEarth: 'Редкозёмы'
    };
    const resKey = pool[Math.floor(Math.random() * pool.length)];
    const qty = Math.max(1, Math.floor(1 + (lvl - 1) * 0.5));

    const added = addItem(resKey, qty);
    if (!added) {
      if (!silent) showGameAlert('📦', 'Склад переполнен', 'Освободите место на складе, чтобы забрать обогащённый материал!');
      return false;
    }
    slot.lastCollect = 0;
    saveGame();
    showFloatingRoomPopup(
      index,
      `⚗️ +${qty} ${names[resKey]}`,
      isTier3 ? '#e879f9' : '#3b82f6'
    );
  } else if (slot.type === 'y_collider') {
    slot.lastCollect = 0;
    addResource('isotope', 1);
    addXp(500);
    showFloatingRoomPopup(index, `+1 ☢️ Y-изотоп<br><span style="font-size:12px; color:#8ac926;">+500 🎖</span>`, '#ef4444');
  }

  renderBunker();
  return true;
}

function collectAllRooms() {
  gameState.bunker.forEach((slot, idx) => {
    if (slot) collectRoom(idx, true);
  });
}

async function demolishRoom(index) {
  const slot = gameState.bunker[index];
  if (!slot) return;

  const room = ROOM_TYPES[slot.type];
  if (!room) return;

  const lvl = slot.level || 1;
  const mult = Math.pow(1.75, lvl - 1);

  if (room.powerGen) {
    const powerLoss = Math.floor(room.powerGen * mult);
    const powerAfter = getPowerCapacity() - powerLoss;
    if (getPowerUsed() > powerAfter) {
      showGameAlert('⚡', 'Нехватка энергии', `Нельзя снести «${room.title}»! Оставшимся модулям не хватит электроэнергии (${getPowerUsed()}/${powerAfter} ⚡).`);
      return;
    }
  }

  if (slot.type === 'storage') {
    const storageLoss = Math.floor(10 * mult);
    const storageAfter = getStorageCapacity() - storageLoss;
    if (getStorageUsed() > storageAfter) {
      showGameAlert('📦', 'Склад заполнен', `Нельзя снести «${room.title}»! На складе слишком много предметов (${getStorageUsed()}/${storageAfter}).`);
      return;
    }
  }

  const totalSpent = room.buildCost * (Math.pow(2, lvl) - 1);
  const refund = Math.floor(totalSpent * 0.5);

  const agreed = await showGameConfirm(
    '🧨',
    'Демонтаж отсека',
    `Снести отсек «${room.title}» (Ур. ${lvl})?<br>Вы получите обратно 50% вложенных кредитов (<b>+${refund} 💰</b>).`,
    'Снести'
  );
  if (!agreed) return;

  gameState.bunker[index] = null;
  addResource('credits', refund);
  renderBunker();
  if (typeof renderStorage === 'function') renderStorage();
}

async function upgradeRoom(index) {
  const slot = gameState.bunker[index];
  if (!slot) return;

  const room = ROOM_TYPES[slot.type];
  if (!room) return;

  const currentLvl = slot.level || 1;
  const upgradeCost = getRoomUpgradeCost(slot);

  if (gameState.resources.credits < upgradeCost) {
    showGameAlert('💰', 'Недостаточно кредитов', `Для улучшения нужно ${upgradeCost} 💰.`);
    return;
  }

  if (room.powerCost && typeof getRoomPowerCost === 'function') {
    const curPower = getRoomPowerCost(slot);
    const nextPower = getRoomPowerCost({ type: slot.type, level: currentLvl + 1 });
    const extraPower = nextPower - curPower;
    const freePower = (typeof getPowerCapacity === 'function' ? getPowerCapacity() : 5) -
                      (typeof getPowerUsed === 'function' ? getPowerUsed() : 0);
    if (extraPower > freePower) {
      showGameAlert('⚡', 'Нехватка энергии', `После улучшения отсек потребует ещё <b>+${extraPower} ⚡</b> энергии (свободно: ${freePower} ⚡).`);
      return;
    }
  }

  const agreed = await showGameConfirm(
    '⬆️',
    'Улучшение отсека',
    `Улучшить «${room.title}» до ${currentLvl + 1} ур. за <b>${upgradeCost} 💰</b>?`,
    'Улучшить'
  );
  if (!agreed) return;

  addResource('credits', -upgradeCost);
  slot.level = currentLvl + 1;

  saveGame();
  renderBunker();
  if (typeof renderStorage === 'function') renderStorage();
}

function openTopRoomManageModal(topRoom) {
  const modal = document.getElementById('buildModal');
  const list = document.getElementById('buildOptionsList');
  if (!modal || !list) return;

  const headerTitle = modal.querySelector('.modal-header h3, .modal-header h4');
  if (headerTitle) {
    headerTitle.textContent = `${topRoom.icon} ${topRoom.title}`;
  }

  const descriptions = {
    gate: 'Выход на поверхность и отправка танка в боевые вылазки.',
    top_hangar: 'Технический ангар для сборки и обслуживания танка.',
    cpu: 'Центральный процессорный узел управления системами и способностями.'
  };

  const actionBtnHtml =
    topRoom.id === 'gate'
      ? `<button type="button" class="btn-buy" style="width: 100%;" disabled>⚔️ В бой! (скоро)</button>`
      : `<button type="button" class="btn-buy" style="width: 100%;" disabled>⬆ Улучшить (100 💰)</button>`;

  list.innerHTML = `
    <div class="build-option" style="flex-direction: column; align-items: stretch; gap: 10px;">
      <div class="build-info">
        <h4>${topRoom.icon} ${topRoom.title} — Уровень 1</h4>
        <p style="margin-top: 6px; line-height: 1.5;">${descriptions[topRoom.id] || 'Служебный отсек бункера.'}</p>
      </div>
      ${actionBtnHtml}
    </div>
  `;

  modal.classList.remove('hidden');
}

function openRoomManageModal(index) {
  const slot = gameState.bunker[index];
  if (!slot) return;

  const room = ROOM_TYPES[slot.type];
  if (!room) return;

  const modal = document.getElementById('buildModal');
  const list = document.getElementById('buildOptionsList');
  if (!modal || !list) return;

  const headerTitle = modal.querySelector('.modal-header h3, .modal-header h4');
  if (headerTitle) {
    headerTitle.textContent = `${room.icon} ${room.title}`;
  }

  const lvl = slot.level || 1;
  const mult = Math.pow(1.75, lvl - 1);
  const upgCost = getRoomUpgradeCost(slot);
  const canUpgrade = gameState.resources.credits >= upgCost;

  const totalSpent = room.buildCost * (Math.pow(2, lvl) - 1);
  const refund = Math.floor(totalSpent * 0.5);

  const statsLines = Array.of();
  if (room.powerGen) {
    statsLines.push(`⚡ Выработка энергии: +${Math.floor(room.powerGen * mult)}`);
  }
  if (room.powerCost && typeof getRoomPowerCost === 'function') {
    statsLines.push(`⚡ Потребление энергии: ${getRoomPowerCost(slot)}`);
  }
  if (room.baseCredits) {
    statsLines.push(`💰 Доход за цикл: +${Math.floor(room.baseCredits * mult)}`);
  }
  if (room.baseFuel) {
    statsLines.push(`⛽ Топливо за цикл: +${Math.floor(room.baseFuel * mult)}`);
  }
  if (room.baseXp) {
    statsLines.push(`🎖 Опыт за цикл: +${Math.floor(room.baseXp * mult)}`);
  }
  if (slot.type === 'storage') {
    statsLines.push(`📦 Вместимость склада: +${Math.floor(10 * mult)}`);
  }
  if (slot.type === 'enricher') {
    statsLines.push(`⚗️ Сырьё за запуск: ${lvl} ед. (1-го ур.)`);
  }
  if (room.baseIntervalSec) {
    statsLines.push(`⏱ Длительность цикла: ${formatRoomDuration(getRoomCycleMs(slot))}`);
  }

  list.innerHTML = `
    <div class="build-option" style="flex-direction: column; align-items: stretch; gap: 10px;">
      <div class="build-info">
        <h4>${room.icon} ${room.title} — Уровень ${lvl}</h4>
        <p style="margin-top: 6px; line-height: 1.5;">${statsLines.join('<br>')}</p>
      </div>
      <div style="display: flex; gap: 8px;">
        <button type="button" id="modalRoomUpgradeBtn" class="btn-buy" style="flex: 1;" ${canUpgrade ? '' : 'disabled'}>
          ⬆ Улучшить (${upgCost} 💰)
        </button>
        <button type="button" id="modalRoomDemolishBtn" class="btn-small" style="background: rgba(255, 89, 94, 0.2); color: #ff595e; border: 1px solid #ff595e;">
          🧨 Снести (+${refund} 💰)
        </button>
      </div>
    </div>
  `;

  document.getElementById('modalRoomUpgradeBtn').addEventListener('click', async () => {
    modal.classList.add('hidden');
    await upgradeRoom(index);
  });

  document.getElementById('modalRoomDemolishBtn').addEventListener('click', async () => {
    modal.classList.add('hidden');
    await demolishRoom(index);
  });

  modal.classList.remove('hidden');
}
