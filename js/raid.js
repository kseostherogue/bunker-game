const RAID_LOCAL_KEY = 'bunker_raid_state_v1';
const RAID_POINT_TTL_MS = 30 * 60 * 1000; // 30 минут жизни точки
const RAID_SEARCH_FUEL_COST = 5;

const RAID_POINT_TEMPLATES = {
  easy: [
    { title: 'Лагерь мусорщиков', distKm: 4, x: 28, y: 80 },
    { title: 'Заброшенный блокпост', distKm: 5, x: 72, y: 76 },
    { title: 'Разбитая колонна', distKm: 3, x: 24, y: 34 },
    { title: 'Старая бензоколонка', distKm: 6, x: 75, y: 40 }
  ],
  medium: [
    { title: 'Стоянка дезертиров', distKm: 8, x: 46, y: 24 },
    { title: 'Укрепрайон рейдеров', distKm: 10, x: 70, y: 20 },
    { title: 'Руины автобазы', distKm: 9, x: 26, y: 64 },
    { title: 'Склад боеприпасов', distKm: 11, x: 68, y: 68 }
  ]
};

let raidState = {
  points: { easy: null, medium: null },
  activeSector: null
};
let raidTimerInterval = null;
let isRaidSearching = false;

function loadRaidLocalState() {
  try {
    const raw = localStorage.getItem(RAID_LOCAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        raidState = {
          points: parsed.points || { easy: null, medium: null },
          activeSector: parsed.activeSector || null
        };
      }
    }
  } catch (e) {}
  ensureRaidMapPoints();
}

function saveRaidLocalState() {
  try {
    localStorage.setItem(RAID_LOCAL_KEY, JSON.stringify(raidState));
  } catch (e) {}
}

function createRandomRaidPoint(difficulty, prevTitle = '') {
  const pool = RAID_POINT_TEMPLATES[difficulty] || RAID_POINT_TEMPLATES.easy;
  const candidates = pool.filter(p => p.title !== prevTitle);
  const picked = (candidates.length > 0 ? candidates : pool)[Math.floor(Math.random() * (candidates.length || pool.length))];
  return {
    id: `${difficulty}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    difficulty,
    title: picked.title,
    distKm: picked.distKm,
    x: picked.x,
    y: picked.y,
    expiresAt: Date.now() + RAID_POINT_TTL_MS
  };
}

function ensureRaidMapPoints() {
  const now = Date.now();
  let changed = false;

  ['easy', 'medium'].forEach(diff => {
    const pt = raidState.points[diff];
    if (!pt || now >= pt.expiresAt) {
      raidState.points[diff] = createRandomRaidPoint(diff, pt?.title || '');
      changed = true;
    }
  });

  if (changed) saveRaidLocalState();
}

function calcRaidTravelFuel(distKm) {
  const st = typeof getPlayerTankCombatStats === 'function' ? getPlayerTankCombatStats() : null;
  if (!st) return Math.max(3, distKm * 2);

  let overloadRatio = 0;
  if (st.isOverweight && st.loadCapacity > 0) {
    overloadRatio = Math.max(0, (st.totalMass - st.loadCapacity) / st.loadCapacity);
  }
  const fuelOverloadMult = 1 + overloadRatio * 1.5;
  const engineHp = Number(st.equipped?.engine?.stats?.enginePower) || 300;
  const rawFuel = distKm * (0.5 + st.totalMass * 0.04 + engineHp * 0.0014) * fuelOverloadMult;
  return Math.max(3, Math.round(rawFuel));
}

function openRaidMap() {
  const check = typeof getTankDeploymentCheck === 'function' ? getTankDeploymentCheck() : { ok: true };
  if (!check.ok) {
    if (typeof showGameAlert === 'function') showGameAlert('🚫', 'Выезд невозможен', check.reason);
    return;
  }

  loadRaidLocalState();
  const screen = document.getElementById('raidScreen');
  const mapView = document.getElementById('raidMapView');
  const sectorView = document.getElementById('raidSectorView');
  if (!screen || !mapView || !sectorView) return;

  screen.classList.remove('hidden');
  mapView.classList.remove('hidden');
  sectorView.classList.add('hidden');

  renderRaidMap();

  clearInterval(raidTimerInterval);
  raidTimerInterval = setInterval(() => {
    const prevEasyId = raidState.points.easy?.id;
    const prevMedId = raidState.points.medium?.id;
    ensureRaidMapPoints();
    if (raidState.points.easy?.id !== prevEasyId || raidState.points.medium?.id !== prevMedId) {
      renderRaidMap();
    } else {
      updateRaidPointTimers();
    }
  }, 1000);
}

function closeRaidScreen() {
  clearInterval(raidTimerInterval);
  raidTimerInterval = null;
  const screen = document.getElementById('raidScreen');
  if (screen) screen.classList.add('hidden');
  if (typeof renderBunker === 'function') renderBunker();
  if (typeof renderHangar === 'function') renderHangar();
}
function formatRaidTimer(ms) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function renderRaidMap() {
  const layer = document.getElementById('raidPointsLayer');
  const fuelEl = document.getElementById('raidFuelDisplay');
  const cargoEl = document.getElementById('raidCargoDisplay');
  if (!layer) return;

  const fuel = Number(gameState.resources?.fuel) || 0;
  const st = typeof getPlayerTankCombatStats === 'function' ? getPlayerTankCombatStats() : null;
  if (fuelEl) fuelEl.textContent = `⛽ ${fuel}`;
  if (cargoEl) cargoEl.textContent = `🎒 Трюм: ${st?.lootCapacity || 0} т`;

  layer.innerHTML = '';
  const now = Date.now();

  ['easy', 'medium'].forEach(diff => {
    const pt = raidState.points[diff];
    if (!pt) return;

    const travelFuel = calcRaidTravelFuel(pt.distKm);
    const isResuming = raidState.activeSector && raidState.activeSector.pointId === pt.id;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'raid-map-point';
    btn.style.left = `${pt.x}%`;
    btn.style.top = `${pt.y}%`;

    const actionHint = isResuming ? 'Продолжить' : `${pt.distKm} км • ${travelFuel} ⛽`;

    btn.innerHTML = `
      <div class="raid-point-label">${pt.title}<br><span style="font-size:11px; color:#2b2f1e;">(${actionHint})</span></div>
      <div class="raid-point-timer" data-pt-timer="${diff}">${formatRaidTimer(pt.expiresAt - now)}</div>
      <div class="raid-point-dot ${diff}"></div>
    `;

    btn.addEventListener('click', () => handleRaidPointClick(diff));
    layer.appendChild(btn);
  });
}

function updateRaidPointTimers() {
  const now = Date.now();
  ['easy', 'medium'].forEach(diff => {
    const pt = raidState.points[diff];
    const el = document.querySelector(`[data-pt-timer="${diff}"]`);
    if (pt && el) {
      el.textContent = formatRaidTimer(pt.expiresAt - now);
    }
  });
}

async function handleRaidPointClick(diff) {
  const pt = raidState.points[diff];
  if (!pt) return;

  // Если уже находимся в этой точке — продолжаем разведку без повторного расхода топлива
  if (raidState.activeSector && raidState.activeSector.pointId === pt.id) {
    openRaidSectorView();
    return;
  }

  const travelFuel = calcRaidTravelFuel(pt.distKm);
  const curFuel = Number(gameState.resources?.fuel) || 0;
  if (curFuel < travelFuel) {
    if (typeof showGameAlert === 'function') {
      showGameAlert('⛽', 'Недостаточно топлива', `Для переезда в «${pt.title}» (${pt.distKm} км) нужно <b>${travelFuel} ⛽</b>.`);
    }
    return;
  }

  if (typeof showGameConfirm === 'function') {
    const ok = await showGameConfirm(
      '🚜',
      pt.title,
      `Выдвинуться в точку «<b>${pt.title}</b>» (${pt.distKm} км)?\nРасход топлива на дорогу: <b>${travelFuel} ⛽</b>.`,
      `Выехать (${travelFuel} ⛽)`,
      'Отмена'
    );
    if (!ok) return;
  }

  addResource('fuel', -travelFuel);

  // Создаём 9 клеток сектора с туманом войны (заранее закладываем 1-2 врагов)
  const enemyCount = diff === 'medium' ? 2 : 1;
  const indices = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(() => Math.random() - 0.5);
  const enemySet = new Set(indices.slice(0, enemyCount));

    const cells = Array.from({ length: 9 }, (_, idx) => {
  const isEnemy = enemySet.has(idx);
  const cLvl = isEnemy && typeof rollCampLevelForSector === 'function'
    ? rollCampLevelForSector(diff)
    : 0;
  return {
    status: 'fog',
    hasEnemy: isEnemy,
    campLevel: cLvl,
    label: ''
  };
});


  raidState.activeSector = {
    pointId: pt.id,
    difficulty: diff,
    title: pt.title,
    searchedCount: 0,
    cells
  };

  saveRaidLocalState();
  openRaidSectorView();
}

function openRaidSectorView() {
  const mapView = document.getElementById('raidMapView');
  const sectorView = document.getElementById('raidSectorView');
  if (!mapView || !sectorView || !raidState.activeSector) return;

  mapView.classList.add('hidden');
  sectorView.classList.remove('hidden');
  renderRaidSectorGrid();
}

function renderRaidSectorGrid() {
  const grid = document.getElementById('raidSectorGrid');
  const titleEl = document.getElementById('raidSectorTitle');
  const fuelEl = document.getElementById('raidSectorFuel');
  const sec = raidState.activeSector;
  if (!grid || !sec) return;

  if (titleEl) titleEl.textContent = `📍 ${sec.title}`;
  if (fuelEl) fuelEl.textContent = `⛽ ${Number(gameState.resources?.fuel) || 0}`;

  grid.innerHTML = '';
  sec.cells.forEach((cell, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';

    if (cell.status === 'fog') {
      btn.className = 'raid-cell is-fog';
      btn.innerHTML = `
        <div class="raid-fog-cloud">
          <span class="raid-fog-cost">-${RAID_SEARCH_FUEL_COST} ⛽</span>
        </div>
      `;
      btn.addEventListener('click', () => searchRaidCell(idx, btn));
    } else if (cell.status === 'enemy') {
      btn.className = 'raid-cell is-revealed is-enemy';
      btn.innerHTML = `<span style="font-size:22px;">👾</span><span>${cell.label || 'Противник'}</span>`;
    } else if (cell.status === 'loot') {
      btn.className = 'raid-cell is-revealed';
      btn.innerHTML = `<span style="font-size:20px;">📦</span><span>${cell.label || 'Находка'}</span>`;
    } else {
      btn.className = 'raid-cell is-revealed';
      btn.innerHTML = `<span style="font-size:18px; opacity:0.5;">🌫️</span><span>Пусто</span>`;
    }

    grid.appendChild(btn);
  });
}
function searchRaidCell(idx, btnEl) {
  const sec = raidState.activeSector;
  if (!sec || isRaidSearching) return;
  const cell = sec.cells[idx];
  if (!cell || cell.status !== 'fog') return;

  const curFuel = Number(gameState.resources?.fuel) || 0;
  if (curFuel < RAID_SEARCH_FUEL_COST) {
    if (typeof showGameAlert === 'function') {
      showGameAlert('⛽', 'Нет топлива', `Для разведки квадрата нужно <b>${RAID_SEARCH_FUEL_COST} ⛽</b>.`);
    }
    return;
  }

  isRaidSearching = true;
  addResource('fuel', -RAID_SEARCH_FUEL_COST);

  const fuelEl = document.getElementById('raidSectorFuel');
  if (fuelEl) fuelEl.textContent = `⛽ ${Number(gameState.resources?.fuel) || 0}`;

  btnEl.classList.add('is-searching');
  btnEl.innerHTML = `<div class="raid-fog-cloud">Поиск...</div>`;

  setTimeout(() => {
    isRaidSearching = false;
    sec.searchedCount = (Number(sec.searchedCount) || 0) + 1;

    const outcome = resolveRaidCellOutcome(sec, cell);
    saveRaidLocalState();
    renderRaidSectorGrid();

    const logEl = document.getElementById('raidSectorLog');
    if (logEl) logEl.innerHTML = outcome.logText;

    const allCleared = sec.cells.every(c => c.status !== 'fog');
    if (allCleared) {
      finishClearedRaidPoint(sec);
    }
  }, 1000);
}

function resolveRaidCellOutcome(sec, cell) {
  const isMed = sec.difficulty === 'medium';
  const luck = Math.max(1, Number(gameState.skills?.luck) || 1);

  // 1. Встреча с противником
if (cell.hasEnemy) {
  const cLvl = cell.campLevel ?? (typeof rollCampLevelForSector === 'function' ? rollCampLevelForSector(sec.difficulty || 'easy') : 0);
  cell.campLevel = cLvl;
  cell.status = 'enemy';
  cell.label = `Лагерь ур.${cLvl}`;
  if (typeof startTankBattle === 'function') {
    startTankBattle({
      difficulty: sec.difficulty || 'easy',
      campLevel: cLvl,
      title: `${sec.title}: ${cell.label}`,
      onFinish: (result) => {
        if (result === 'defeat' || result === 'retreat') {
          raidState.activeSector = null;
          saveRaidLocalState();
          closeRaidScreen();
        } else {
          renderRaidSectorGrid();
        }
      }
    });
  }
  return { logText: `⚔️ Контакт с противником: <b>${cell.label}</b>!` };
}



  // 2. Пустой квадрат (шанс ~35%, снижается Удачей)
  const emptyChance = Math.max(0.15, 0.38 - luck * 0.005);
  if (Math.random() < emptyChance) {
    cell.status = 'empty';
    cell.label = 'Пусто';
    return { logText: '🌫️ Квадрат пуст — ничего полезного не найдено.' };
  }

  // 3. Находка лута (кредиты, ресурсы, ящики или редкий модуль)
  cell.status = 'loot';
  const roll = Math.random();

  if (roll < 0.35) {
    const credits = (isMed ? 45 : 25) + Math.floor(Math.random() * (isMed ? 55 : 30));
    addResource('credits', credits);
    cell.label = `+${credits} 💰`;
    return { logText: `💰 Найден тайник с монетами: <b>+${credits} кредитов</b>!` };
  }

  if (roll < 0.72) {
    const pools = isMed
      ? ['ferrous', 'nonferrous', 'oil', 'zip', 'ecb', 'pol', 'polymers', 'microchip']
      : ['ferrous', 'nonferrous', 'oil', 'zip', 'ecb', 'pol'];
    const rKey = pools[Math.floor(Math.random() * pools.length)];
    const qty = 1 + (isMed && Math.random() < 0.4 ? 1 : 0);
    const title = typeof getItemTitleById === 'function' ? getItemTitleById(rKey) : rKey;
    const added = typeof addItem === 'function' ? addItem(rKey, qty) : false;

    if (added) {
      cell.label = `${title} ×${qty}`;
      return { logText: `📦 Найдены ресурсы: <b>${title} (+${qty} шт.)</b>!` };
    }
    addResource('credits', 20);
    cell.label = '+20 💰';
    return { logText: '⚠️ Склад переполнен — находка обменена на <b>+20 💰</b>.' };
  }

  if (roll < 0.92) {
    const tier = typeof rollExpeditionCrateTier === 'function' ? rollExpeditionCrateTier(luck) : 1;
    if (!gameState.crates) gameState.crates = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    gameState.crates[tier] = (Number(gameState.crates[tier]) || 0) + 1;
    saveGame();
    if (typeof renderStorage === 'function') renderStorage();
    cell.label = `Ящик ${tier} ур.`;
    return { logText: `🧰 Найден контейнер: <b>Ящик ${tier} ур.</b>!` };
  }

  // Редкая находка модуля (шанс ~8%)
  if (typeof TANK_MODULES_DB !== 'undefined') {
    const maxPrice = isMed ? 1100 : 600;
    const candidates = Object.values(TANK_MODULES_DB).filter(m =>
      m.category !== 'artifact' && (Number(m.price) || 0) <= maxPrice
    );
    if (candidates.length > 0) {
      const picked = candidates[Math.floor(Math.random() * candidates.length)];
      const rarityId = Math.random() < 0.15 ? 'rare' : (Math.random() < 0.65 ? 'common' : 'trash');
      const inst = typeof getInstanceModuleData === 'function' ? getInstanceModuleData(picked.id, rarityId) : null;
      if (inst) {
        if (!Array.isArray(gameState.craftedItems)) gameState.craftedItems = [];
        const uid = 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
        gameState.craftedItems.push({ uid, id: picked.id, rarity: rarityId, raids: inst.stats?.maxRaids || 10 });
        saveGame();
        if (typeof renderStorage === 'function') renderStorage();
        cell.label = inst.title;
        return { logText: `⚙️ Найден модуль: <b style="color:${inst.rarityInfo?.color || '#fff'};">${inst.title}</b>!` };
      }
    }
  }

  addResource('credits', 35);
  cell.label = '+35 💰';
  return { logText: '💰 Найдено: <b>+35 кредитов</b>.' };
}

function finishClearedRaidPoint(sec) {
  const diff = sec.difficulty || 'easy';
  const prevTitle = sec.title || '';

  // Сразу генерируем новую точку взамен зачищенной
  raidState.points[diff] = createRandomRaidPoint(diff, prevTitle);
  raidState.activeSector = null;
  saveRaidLocalState();

  // Списываем 1 единицу износа модулей за зачищенный сектор и снимаем сломанные
  const broken = typeof wearOutEquippedTankModules === 'function' ? wearOutEquippedTankModules(1) : [];
  gameState.raidCount = (Number(gameState.raidCount) || 0) + 1;
  addXp(diff === 'medium' ? 40 : 25);
  saveGame();

  const brokenNote = broken.length > 0
    ? `\n\n💥 Изношены и сняты на склад: <b>${broken.join(', ')}</b>`
    : '';

  if (typeof showGameAlert === 'function') {
    showGameAlert('🏁', 'Сектор полностью зачищен!', `Вы исследовали все 9 квадратов в точке «${prevTitle}». На карте появилась новая цель!${brokenNote}`);
  }

  const mapView = document.getElementById('raidMapView');
  const sectorView = document.getElementById('raidSectorView');
  if (mapView && sectorView) {
    sectorView.classList.add('hidden');
    mapView.classList.remove('hidden');
    renderRaidMap();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const backToBunkerBtn = document.getElementById('raidBackToBunkerBtn');
  if (backToBunkerBtn) {
    backToBunkerBtn.addEventListener('click', () => {
      if (raidState.activeSector && raidState.activeSector.searchedCount > 0) {
        if (typeof wearOutEquippedTankModules === 'function') wearOutEquippedTankModules(1);
        raidState.activeSector = null;
        saveRaidLocalState();
        saveGame();
      }
      closeRaidScreen();
    });
  }

  const backToMapBtn = document.getElementById('raidBackToMapBtn');
  if (backToMapBtn) {
    backToMapBtn.addEventListener('click', () => {
      const mapView = document.getElementById('raidMapView');
      const sectorView = document.getElementById('raidSectorView');
      if (mapView && sectorView) {
        sectorView.classList.add('hidden');
        mapView.classList.remove('hidden');
        renderRaidMap();
      }
    });
  }
});
