const BUNKER_SLOTS = 12; // 4 этажа по 3 отсека
const PRODUCTION_CYCLE_MS = 30 * 1000; // Цикл добычи: 30 секунд

const ROOM_TYPES = {
  power_plant: {
    title: 'Электростанция',
    icon: '⚡',
    cost: 100,
    reqLevel: 1,
    powerGen: 15, // Вырабатывает +15 энергии
    desc: '+25 💰 ',
    reward: { credits: 25 }
  },
  oil_rig: {
    title: 'Нефтевышка',
    icon: '🛢',
    cost: 120,
    reqLevel: 1,
    powerCost: 3, // Потребляет 3 энергии
    desc: '+15 ⛽ топлива',
    reward: { fuel: 15 }
  },
  recycling: {
    title: 'Переработка',
    icon: '⚙️',
    cost: 180,
    reqLevel: 2,
    powerCost: 4, // Потребляет 3 энергии
    desc: '+35 💰, +10 ⛽',
    reward: { credits: 35, fuel: 10 }
  },
  library: {
    title: 'Библиотека',
    icon: '📚',
    cost: 200,
    reqLevel: 2,
    powerCost: 3, // Потребляет 3 энергии
    desc: '+15 🎖 опыта и шанс +1 🧠 Инт',
    reward: { xp: 15, skill: 'intelligence' }
  },
  storage: {
  title: 'Склад',
  icon: '📦',
  cost: 140,
  reqLevel: 1,
  powerCost: 2, // Потребляет 3 энергии
  desc: '+10 к вместимости склада и +15 💰 за цикл',
  reward: { credits: 15 }
  },
  lab: {
    title: 'Лаборатория',
    icon: '🔬',
    cost: 260,
    reqLevel: 3,
    powerCost: 6, // Потребляет 3 энергии
    desc: '+30 🎖 опыта, шанс +1 🍀',
    reward: { xp: 30, skill: 'luck' }
  },
  hangar: {
    title: 'Ангар',
    icon: '🚀',
    cost: 350,
    reqLevel: 4,
    powerCost: 6,
    desc: '+70 💰, +20 ⛽ и шанс +1 ⚡ Скор',
    reward: { credits: 70, fuel: 20, skill: 'charisma' }
  }
};

const TOP_BUNKER_ROOMS = Array.of(
  {
    id: 'gate',
    title: 'Ворота',
    icon: '🚪',
    btnText: 'В бой!',
    targetTab: null
  },
  {
    id: 'top_hangar',
    title: 'Ангар',
    icon: '🚜',
    btnText: 'Открыть',
    targetTab: 'tabHangar'
  },
  {
    id: 'cpu',
    title: 'ЦПУ',
    icon: '🖥️',
    btnText: 'Открыть',
    targetTab: 'tabCpu'
  }
);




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
        <img class="room-layer room-layer-bg" src="img/rooms/base_power_bg.png" alt="">
        <div class="room-stage">
          <img class="room-layer room-layer-back" src="img/rooms/base_gangar_back.png" alt="">
          <canvas id="bunkerMiniTankCanvas" width="160" height="90" style="position: absolute; left: 50%; bottom: 4px; transform: translateX(-50%); width: 150px; height: auto; pointer-events: none; z-index: 3;"></canvas>
        </div>
        <img class="room-layer room-layer-frame" src="img/base_room_frame.png" alt="">
      </div>
    `;
  }


  return '';
}
//<img class="room-layer room-layer-vent" src="img/rooms/base_vent.png" alt="">
function getBunkerSignature(now) {
  return gameState.bunker
    .map(slot => {
      if (!slot) return 'empty';
      const isReady = now - slot.lastCollect >= PRODUCTION_CYCLE_MS ? 1 : 0;
      return `${slot.type}:${slot.level || 1}:${isReady}`;
    })
    .join('|');
}

function updateBunkerTimersOnly() {
  const grid = document.getElementById('bunkerGrid');
  if (!grid) return;

  const now = Date.now();
  if (getBunkerSignature(now) !== lastBunkerSignature) {
    renderBunker();
    return;
  }

  gameState.bunker.forEach((slot, index) => {
    if (!slot) return;
    const statusEl = grid.querySelector(`[data-slot-timer="${index}"]`);
    if (!statusEl) return;
    const elapsed = now - slot.lastCollect;
    const secLeft = Math.max(0, Math.ceil((PRODUCTION_CYCLE_MS - elapsed) / 1000));
    statusEl.textContent = `⏳ ${secLeft} сек.`;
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

  TOP_BUNKER_ROOMS.forEach(room => {
    const cell = document.createElement('div');
    const sceneHtml = getRoomSceneHtml(room.id);
    cell.className = 'bunker-cell built unified-room' + (sceneHtml ? ' has-art' : '');
    const isDisabled = !room.targetTab;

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
      <button type="button" class="btn-collect" ${isDisabled ? 'disabled' : ''}>${room.btnText}</button>
    `;

    if (room.targetTab) {
      cell.querySelector('.btn-collect').addEventListener('click', (e) => {
        e.stopPropagation();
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
      const elapsed = now - slot.lastCollect;
      const isReady = elapsed >= PRODUCTION_CYCLE_MS;
      const sceneHtml = getRoomSceneHtml(slot.type);
      const fallbackFrameHtml = sceneHtml
        ? ''
        : `<div class="room-scene" aria-hidden="true"><img class="room-layer room-layer-frame" src="img/base_room_frame.png" alt=""></div>`;
      const lvl = slot.level || 1;

      cell.className =
        'bunker-cell built unified-room' +
        (isReady ? ' ready' : '') +
        (sceneHtml ? ' has-art' : '');

      const footerHtml = isReady
        ? `<button class="btn-collect">Собрать!</button>`
        : `<div class="cell-status" data-slot-timer="${index}">⏳ ${Math.ceil((PRODUCTION_CYCLE_MS - elapsed) / 1000)} сек.</div>`;

      cell.innerHTML = `
        ${sceneHtml || fallbackFrameHtml}
        <div class="room-art-level">Ур. ${lvl}</div>
        <button type="button" class="btn-room-settings" title="Управление отсеком">⚙</button>
        ${sceneHtml ? '' : `<div class="cell-icon">${room.icon}</div>`}
        ${sceneHtml ? '' : `<div class="cell-title">${room.title}</div>`}
        ${footerHtml}
      `;

      cell.querySelector('.btn-room-settings').addEventListener('click', (e) => {
        e.stopPropagation();
        openRoomManageModal(index);
      });

      if (isReady) {
        cell.querySelector('.btn-collect').addEventListener('click', (e) => {
          e.stopPropagation();
          collectRoom(index);
        });
      }
    }
    grid.appendChild(cell);
  });
    if (typeof renderBunkerMiniTank === 'function') {
    renderBunkerMiniTank();
  }
s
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
    const locked = gameState.level < room.reqLevel;
    const canAfford = gameState.resources.credits >= room.cost;
    const noPower = (room.powerCost || 0) > freePower;

    let btnText = `${room.cost} 💰`;
    if (locked) btnText = `🔒 ${room.reqLevel} ур.`;
    else if (noPower) btnText = `Нет ⚡ (${room.powerCost})`;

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
      <button class="btn-buy" ${locked || !canAfford || noPower ? 'disabled' : ''}>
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
  if (gameState.level < room.reqLevel || gameState.resources.credits < room.cost) return;

  const freePower = (typeof getPowerCapacity === 'function' ? getPowerCapacity() : 5) -
                    (typeof getPowerUsed === 'function' ? getPowerUsed() : 0);
  if ((room.powerCost || 0) > freePower) return;

  addResource('credits', -room.cost);
  gameState.bunker[selectedSlotIndex] = {
    type: roomKey,
    level: 1,
    lastCollect: Date.now()
  };

  saveGame();
  document.getElementById('buildModal').classList.add('hidden');
  renderBunker();
}

function collectRoom(index) {
  const slot = gameState.bunker[index];
  if (!slot) return;

  const now = Date.now();
  if (now - slot.lastCollect < PRODUCTION_CYCLE_MS) return;

  const room = ROOM_TYPES[slot.type];
  const r = room.reward;

  const lvl = slot.level || 1;
  const mult = Math.pow(1.75, lvl - 1);

  if (r.credits) addResource('credits', Math.floor(r.credits * mult));
  if (r.fuel) addResource('fuel', Math.floor(r.fuel * mult));
  if (r.xp) addXp(Math.floor(r.xp * mult));

  if (r.itemDrop && typeof addItem === 'function') {
    if (Math.random() < 0.5) {
      addItem(r.itemDrop, 1);
    }
  }

  if (r.skill && gameState.skills[r.skill] !== undefined) {
    const luckChance = 0.25 + (gameState.skills.luck - 1) * 0.05;
    if (Math.random() < luckChance) {
      gameState.skills[r.skill] += 1;
      alert(`Навык повышен! Теперь у вас +1 к характеристике.`);
    }
  }

  slot.lastCollect = now;
  saveGame();
  renderBunker();
}

function collectAllRooms() {
  let collectedAny = false;
  gameState.bunker.forEach((slot, idx) => {
    if (slot && (Date.now() - slot.lastCollect >= PRODUCTION_CYCLE_MS)) {
      collectRoom(idx);
      collectedAny = true;
    }
  });
  if (!collectedAny) {
    alert('Пока нет готовых ресурсов для сбора.');
  }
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
      alert(`Нельзя снести «${room.title}»! Оставшимся модулям не хватит электроэнергии (${getPowerUsed()}/${powerAfter} ⚡).`);
      return;
    }
  }

  if (slot.type === 'storage') {
    const storageLoss = Math.floor(10 * mult);
    const storageAfter = getStorageCapacity() - storageLoss;
    if (getStorageUsed() > storageAfter) {
      alert(`Нельзя снести «${room.title}»! На складе слишком много предметов (${getStorageUsed()}/${storageAfter}).`);
      return;
    }
  }

  // Возвращаем 50% от базовой стоимости (или с учетом вложенных улучшений)
  const totalSpent = room.cost * (Math.pow(2, lvl) - 1);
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
  const upgradeCost = room.cost * Math.pow(2, currentLvl);

  if (gameState.resources.credits < upgradeCost) {
    alert(`Недостаточно кредитов для улучшения! Нужно: ${upgradeCost} 💰`);
    return;
  }

  const agreed = await showGameConfirm('⬆️', 'Улучшение отсека', `Улучшить «${room.title}» до ${currentLvl + 1} ур. за <b>${upgradeCost} 💰</b>?<br>Эффективность вырастет на +75%!`, 'Улучшить');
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
    gate: 'Выход на поверхность и отправка отряда в экспедиции. Боевые вылазки появятся в следующих обновлениях.',
    top_hangar: 'Технический ангар для обслуживания и подготовки техники. Улучшение временно недоступно.',
    cpu: 'Центральный процессорный узел управления системами бункера. Улучшение временно недоступно.'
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
  const upgCost = room.cost * Math.pow(2, lvl);
  const canUpgrade = gameState.resources.credits >= upgCost;

  const totalSpent = room.cost * (Math.pow(2, lvl) - 1);
  const refund = Math.floor(totalSpent * 0.5);

  const statsLines = Array.of();
  if (room.powerGen) {
    statsLines.push(`⚡ Выработка энергии: +${Math.floor(room.powerGen * mult)}`);
  }
  if (room.powerCost) {
    statsLines.push(`⚡ Потребление энергии: ${room.powerCost}`);
  }
  if (room.reward?.credits) {
    statsLines.push(`💰 Доход за цикл: +${Math.floor(room.reward.credits * mult)}`);
  }
  if (room.reward?.fuel) {
    statsLines.push(`⛽ Топливо за цикл: +${Math.floor(room.reward.fuel * mult)}`);
  }
  if (room.reward?.xp) {
    statsLines.push(`🎖 Опыт за цикл: +${Math.floor(room.reward.xp * mult)}`);
  }
  if (slot.type === 'storage') {
    statsLines.push(`📦 Вместимость склада: +${Math.floor(10 * mult)}`);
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
