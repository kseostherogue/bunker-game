const EXPEDITION_MODES = {
  recon: {
    id: 'recon',
    title: 'Разведка',
    icon: '🔭',
    distKm: 10,
    desc: 'Осмотр окрестностей (10 км). Низкий риск боя, поиск сырья, лома и недорогих деталей.'
  },
  ambush: {
    id: 'ambush',
    title: 'Засада',
    icon: '🎯',
    distKm: 5,
    desc: 'Выслеживание патрулей и караванов (5 км). Выше шанс боя и ценной добычи. Без орудия танк гарантированно попадёт под удар!'
  }
};

function isTankOnExpedition() {
  return Boolean(gameState.activeExpedition && gameState.activeExpedition.endTime);
}

function isExpeditionReadyToClaim() {
  return isTankOnExpedition() && Date.now() >= gameState.activeExpedition.endTime;
}

function getTankDeploymentCheck() {
  if (typeof getPlayerTankCombatStats !== 'function') {
    return { ok: false, reason: 'Система ангара не загружена.' };
  }
  const st = getPlayerTankCombatStats();
  const eq = st.equipped || {};

    if (!eq.chassis || !eq.hull || !eq.engine || !eq.brainCase) {
    return {
        ok: false,
        reason: 'Для выезда на танке должны быть установлены <b>Ходовая</b>, <b>Корпус</b>, <b>Двигатель</b> и <b>Ёмкость для мозга</b>!'
    };
    }

  if (st.hasBrokenModule) {
    return {
      ok: false,
      reason: 'На танке есть изношенный модуль (0 рейдов)! Замените или отремонтируйте его в Ангаре.'
    };
  }
  if (st.loadCapacity > 0 && st.totalMass > st.loadCapacity * 1.5) {
    const overPct = Math.round(((st.totalMass - st.loadCapacity) / st.loadCapacity) * 100);
    return {
      ok: false,
      reason: `Критичный перегруз (<b>+${overPct}%</b> при лимите +50%)! Масса ${st.totalMass} т при грузоподъёмности ${st.loadCapacity} т — танк не сдвинется с места.`
    };
  }
  if (st.finalSpeedKmh <= 0) {
    return {
      ok: false,
      reason: 'Скорость танка равна 0 км/ч. Проверьте двигатель и ходовую.'
    };
  }

  return { ok: true, stats: st };
}

function calcExpeditionParams(modeId, stats) {
  const mode = EXPEDITION_MODES[modeId] || EXPEDITION_MODES.recon;
  const dist = mode.distKm;

  // Штраф расхода топлива при перегрузе (до +50%)
  let overloadRatio = 0;
  if (stats.isOverweight && stats.loadCapacity > 0) {
    overloadRatio = Math.max(0, (stats.totalMass - stats.loadCapacity) / stats.loadCapacity);
  }
  const fuelOverloadMult = 1 + overloadRatio * 1.5;

  const engineHp = Number(stats.equipped?.engine?.stats?.enginePower) || 300;
  const rawFuel = dist * (0.45 + stats.totalMass * 0.04 + engineHp * 0.0014) * fuelOverloadMult;
  const fuelCost = Math.max(2, Math.round(rawFuel));

  // Время в пути: 1 игровой час (dist / speed) = 10 реальных минут (600 сек)
  const hours = dist / Math.max(5, stats.finalSpeedKmh);
  const durationSec = Math.max(20, Math.round(hours * 600));

  return {
    modeId,
    distKm: dist,
    fuelCost,
    durationMs: durationSec * 1000,
    isOverweight: stats.isOverweight,
    overloadPct: Math.round(overloadRatio * 100),
    hasGun: Array.isArray(stats.weapons) && stats.weapons.length > 0
  };
}
function rollExpeditionCrateTier(luck) {
  const luckMult = 1 + Math.max(0, luck - 1) * 0.015;
  const weights = [
    { tier: 1, w: 64 },
    { tier: 2, w: 24 * luckMult },
    { tier: 3, w: 8.5 * luckMult },
    { tier: 4, w: 3.0 * luckMult },
    { tier: 5, w: 0.5 * luckMult }
  ];
  const total = weights.reduce((s, it) => s + it.w, 0);
  let r = Math.random() * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i].w;
    if (r <= 0) return weights[i].tier;
  }
  return 1;
}

function openGateExpeditionModal() {
  if (isExpeditionReadyToClaim()) {
    claimExpeditionRewards();
    return;
  }

  if (isTankOnExpedition()) {
    const exp = gameState.activeExpedition;
    const remMs = Math.max(0, exp.endTime - Date.now());
    const mTitle = EXPEDITION_MODES[exp.type]?.title || 'Вылазка';
    const durText = typeof formatRoomDuration === 'function'
      ? formatRoomDuration(remMs)
      : `${Math.ceil(remMs / 1000)}с`;
    showGameAlert('🚜', `Танк на задании (${mTitle})`, `Машина находится в секторе (${exp.distKm} км).\nДо возвращения к воротам: <b>${durText}</b>.`);
    return;
  }

  const check = getTankDeploymentCheck();
  if (!check.ok) {
    showGameAlert('🚫', 'Выезд невозможен', check.reason);
    return;
  }

  const st = check.stats;
  const modal = document.getElementById('buildModal');
  const list = document.getElementById('buildOptionsList');
  if (!modal || !list) return;

  const headerTitle = modal.querySelector('.modal-header h3, .modal-header h4');
  if (headerTitle) {
    headerTitle.textContent = `🚪 Выход на поверхность (Вылазок: ${Number(gameState.raidCount) || 0})`;
  }

  const curFuel = Number(gameState.resources?.fuel) || 0;
  list.innerHTML = '';

  if (st.isOverweight) {
    const overPct = Math.round(((st.totalMass - st.loadCapacity) / st.loadCapacity) * 100);
    list.innerHTML += `<p style="font-size:12px; color:#ff924c; margin-bottom:8px;">⚠️ Перегруз +${overPct}%: скорость снижена, расход топлива повышен!</p>`;
  }

  ['recon', 'ambush'].forEach(modeKey => {
    const mode = EXPEDITION_MODES[modeKey];
    const params = calcExpeditionParams(modeKey, st);
    const hasFuel = curFuel >= params.fuelCost;
    const durText = typeof formatRoomDuration === 'function'
      ? formatRoomDuration(params.durationMs)
      : `${Math.round(params.durationMs / 1000)}с`;

    const gunWarn = (modeKey === 'ambush' && !params.hasGun)
      ? `<br><span style="color:#ff595e;">⚠️ На танке нет орудия — 100% шанс попасть под удар!</span>`
      : '';

    const row = document.createElement('div');
    row.className = 'build-option';
    row.innerHTML = `
      <div class="build-info">
        <h4>${mode.icon} ${mode.title} (${mode.distKm} км)</h4>
        <p>${mode.desc}<br>⏱ Время: <b>${durText}</b> • ⛽ Топливо: <b style="color:${hasFuel ? '#8ac926' : '#ff595e'};">${params.fuelCost}</b> • 🎒 Трюм: <b>${st.lootCapacity} т</b>${gunWarn}</p>
      </div>
      <button type="button" class="btn-buy" ${hasFuel ? '' : 'disabled'}>${hasFuel ? `Выезд (${params.fuelCost} ⛽)` : 'Нет ⛽'}</button>
    `;

    row.querySelector('button').addEventListener('click', () => {
      startExpedition(modeKey);
      modal.classList.add('hidden');
    });

    list.appendChild(row);
  });

  // 3. Активная кнопка «Рейд» (переход на карту окрестностей)
  const raidRow = document.createElement('div');
  raidRow.className = 'build-option';
  raidRow.innerHTML = `
    <div class="build-info">
      <h4>⚔️ Рейд (Карта сектора)</h4>
      <p>Выезд на разведку точек вокруг бункера (сетка 3×3 с туманом войны, трофеями и боями).</p>
    </div>
    <button type="button" class="btn-buy">На карту</button>
  `;
  raidRow.querySelector('button').addEventListener('click', () => {
    modal.classList.add('hidden');
    if (typeof openRaidMap === 'function') openRaidMap();
  });
  list.appendChild(raidRow);


  modal.classList.remove('hidden');
}

function startExpedition(modeKey) {
  if (isTankOnExpedition()) return;
  const check = getTankDeploymentCheck();
  if (!check.ok) return;

  const params = calcExpeditionParams(modeKey, check.stats);
  if ((Number(gameState.resources?.fuel) || 0) < params.fuelCost) return;

  addResource('fuel', -params.fuelCost);
  gameState.activeExpedition = {
    type: modeKey,
    distKm: params.distKm,
    fuelSpent: params.fuelCost,
    endTime: Date.now() + params.durationMs
  };

  saveGame();
  if (typeof renderBunker === 'function') renderBunker();
  if (typeof renderHangar === 'function') renderHangar();
}
function unequipBrokenTankModules() {
  const t = gameState.tank;
  if (!t || !Array.isArray(gameState.craftedItems)) return [];

  const brokenTitles = [];
  const isEntryBroken = (uid) => {
    if (!uid) return false;
    const entry = gameState.craftedItems.find(item => typeof item === 'object' && item.uid === uid);
    if (!entry) return false;
    const baseMod = typeof TANK_MODULES_DB !== 'undefined' ? TANK_MODULES_DB[entry.id] : null;
    if (!baseMod || baseMod.category === 'artifact') return false;
    if ((Number(entry.raids) || 0) <= 0) {
      brokenTitles.push(baseMod.title);
      return true;
    }
    return false;
  };

  // 1. Орудия в малых башнях
  if (t.subTurretGuns && typeof t.subTurretGuns === 'object') {
    Object.keys(t.subTurretGuns).forEach(turretUid => {
      if (isEntryBroken(t.subTurretGuns[turretUid])) {
        delete t.subTurretGuns[turretUid];
      }
    });
  }

  // 2. Внешний обвес и малые башни на корпусе и башне
  ['hullExternal', 'turretExternal'].forEach(arrKey => {
    if (!Array.isArray(t[arrKey])) return;
    t[arrKey] = t[arrKey].map(uid => {
      if (isEntryBroken(uid)) {
        if (t.subTurretGuns?.[uid]) delete t.subTurretGuns[uid];
        return null;
      }
      return uid;
    });
  });

  // 3. Курсовое орудие в корпусе
  if (isEntryBroken(t.hullGun)) {
    t.hullGun = null;
  }

  // 4. Основные узлы танка
  ['gun', 'turret', 'hull', 'chassis', 'engine', 'battery', 'brainCase'].forEach(slot => {
    if (isEntryBroken(t[slot])) {
      if (slot === 'hull') {
        t.hullExternal = [];
        t.hullGun = null;
      } else if (slot === 'turret') {
        t.turretExternal = [];
      }
      t[slot] = null;
    }
  });

  return brokenTitles;
}

function wearOutEquippedTankModules(wearAmount) {
  if (!Array.isArray(gameState.craftedItems) || wearAmount <= 0) return [];
  const equippedUids = typeof getEquippedModuleUids === 'function' ? getEquippedModuleUids() : new Set();

  gameState.craftedItems.forEach(entry => {
    if (!entry || typeof entry !== 'object' || !entry.uid || !equippedUids.has(entry.uid)) return;
    const baseMod = typeof TANK_MODULES_DB !== 'undefined' ? TANK_MODULES_DB[entry.id] : null;
    if (!baseMod || baseMod.category === 'artifact') return;

    if (entry.raids !== undefined) {
      entry.raids = Math.max(0, Number(entry.raids) - wearAmount);
    }
  });

  return unequipBrokenTankModules();
}


function claimExpeditionRewards() {
  if (!isExpeditionReadyToClaim()) return;

  const exp = gameState.activeExpedition;
  const modeKey = exp.type || 'recon';
  const st = typeof getPlayerTankCombatStats === 'function' ? getPlayerTankCombatStats() : null;

  const luck = Math.max(1, Number(gameState.skills?.luck) || 1);
  const reaction = Math.max(1, Number(gameState.skills?.charisma) || 1);
  const intel = Math.max(1, Number(gameState.skills?.intelligence) || 1);
  const hasGun = Boolean(st && Array.isArray(st.weapons) && st.weapons.length > 0);

  gameState.activeExpedition = null;
  gameState.raidCount = (Number(gameState.raidCount) || 0) + 1;

  // 1. Событие «Волшебные бобы» при низком интеллекте (< 10)
  if (intel < 10 && Math.random() < 0.08) {
    wearOutEquippedTankModules(1);
    const xpGain = modeKey === 'ambush' ? 20 : 12;
    addXp(xpGain);
    saveGame();
    if (typeof renderBunker === 'function') renderBunker();
    if (typeof renderHangar === 'function') renderHangar();
    if (typeof renderStorage === 'function') renderStorage();

    showGameAlert(
      '🫘',
      'Невыгодный обмен!',
      `Ваш танк нашёл много ценных ресурсов и модулей, но по дороге встретил бродячего торговца и обменял их на <b>волшебные бобы</b>. А потом и их по дороге потерял.\n\nПохоже, что нужно уделить больше времени развитию <b>интеллекта</b>.\n\n• Износ модулей: -1 рейд.\n• Получено опыта: +${xpGain} 🎖`
    );
    return;
  }

  // 2. Проверка исхода для РАЗВЕДКИ (10 км)
  if (modeKey === 'recon') {
    const failChance = Math.max(0.04, 0.16 - luck * 0.004);
    if (Math.random() < failChance) {
      const dodgeChance = Math.min(0.85, 0.30 + reaction * 0.025);
      const dodged = Math.random() < dodgeChance;
      const wear = dodged ? 1 : 2;
      const xpGain = dodged ? 15 : 25;

      wearOutEquippedTankModules(wear);
      addXp(xpGain);
      saveGame();
      if (typeof renderBunker === 'function') renderBunker();
      if (typeof renderHangar === 'function') renderHangar();

      const text = dodged
        ? `Разведгруппа наткнулась на засаду противника. Благодаря высокой реакции экипаж успел оторваться на форсаже, но пришлось бросить собранный хлам.\n\n• Износ модулей: -1 рейд.\n• Опыт экипажа: +${xpGain} 🎖`
        : `Танк попал под плотный обстрел в тумане и еле унёс гусеницы. Добычу собрать не удалось, а броня и узлы сильно потрёпаны.\n\n• Износ модулей: <b>-2 рейд.</b>\n• Боевой опыт: +${xpGain} 🎖`;

      showGameAlert('⚠️', 'Неудачная разведка', text);
      return;
    }
  }

  // 3. Проверка исхода для ЗАСАДЫ (5 км)
  if (modeKey === 'ambush') {
    if (!hasGun) {
      wearOutEquippedTankModules(2);
      addXp(30);
      saveGame();
      if (typeof renderBunker === 'function') renderBunker();
      if (typeof renderHangar === 'function') renderHangar();

      showGameAlert(
        '💥',
        'Засада без вооружения!',
        `Танк выследил конвой, но без установленного орудия смог только пугать врага рёвом двигателя и получил ответный залп.\n\n• Износ модулей: <b>-2 рейд.</b>\n• Опыт выживания: +30 🎖`
      );
      return;
    }

    const emptyChance = Math.max(0.08, 0.28 - luck * 0.006);
    if (Math.random() < emptyChance) {
      wearOutEquippedTankModules(1);
      addXp(18);
      saveGame();
      if (typeof renderBunker === 'function') renderBunker();
      if (typeof renderHangar === 'function') renderHangar();

      showGameAlert(
        '🌫️',
        'Пустая засада',
        `Танк прождал в укрытии несколько часов, но в этом квадрате так никто и не появился. Топливо и ресурс ходовой потрачены впустую.\n\n• Износ модулей: -1 рейд.\n• Опыт разведки: +18 🎖`
      );
      return;
    }

    const beatenChance = Math.max(0.08, 0.32 - luck * 0.005 - reaction * 0.004);
    if (Math.random() < beatenChance) {
      wearOutEquippedTankModules(2);
      addXp(35);
      saveGame();
      if (typeof renderBunker === 'function') renderBunker();
      if (typeof renderHangar === 'function') renderHangar();

      showGameAlert(
        '🔥',
        'Тяжёлый бой в засаде!',
        `Противник оказался сильнее, чем ожидалось. Танк принял серию попаданий и отступил в бункер без трофеев.\n\n• Износ модулей: <b>-2 рейд.</b>\n• Боевой опыт: +35 🎖`
      );
      return;
    }
  }
  // 4. Успешное завершение вылазки — генерация трофеев в пределах объёма трюма (lootCapacity)
  const isAmbush = modeKey === 'ambush';
  const luckMult = 1 + (luck - 1) * 0.03;

  const baseCredits = isAmbush
    ? (60 + Math.floor(Math.random() * 91))
    : (30 + Math.floor(Math.random() * 51));
  const creditsGain = Math.round(baseCredits * luckMult);
  const xpGain = isAmbush ? (30 + Math.floor(luck * 0.8)) : (18 + Math.floor(luck * 0.5));

  addResource('credits', creditsGain);
  addXp(xpGain);

  const lootCapacity = Math.max(1, Number(st?.lootCapacity) || 5);
  const freeStorage = (typeof getStorageCapacity === 'function' && typeof getStorageUsed === 'function')
    ? Math.max(0, getStorageCapacity() - getStorageUsed())
    : 10;

  let remainingCargo = Math.min(lootCapacity, freeStorage);
  const lootLines = Array.of(
    `💰 Кредиты: <b>+${creditsGain}</b>`,
    `🎖 Опыт: <b>+${xpGain}</b>`
  );

  const resNames = {
    ferrous: 'Чермет', nonferrous: 'Цветмет', oil: 'Нефть',
    zip: 'ЗИП', ecb: 'ЭКБ', pol: 'ГСМ',
    polymers: 'Полимеры', microchip: 'Микросхемы', rareEarth: 'Редкозёмы'
  };

  const packsCount = isAmbush ? (2 + (Math.random() < 0.4 ? 1 : 0)) : (1 + (Math.random() < 0.5 ? 1 : 0));
  for (let p = 0; p < packsCount; p++) {
    if (remainingCargo < 1) break;

    let pool = ['ferrous', 'nonferrous', 'oil'];
    if (isAmbush && Math.random() < Math.min(0.45, 0.15 + luck * 0.01)) {
      pool = ['polymers', 'microchip', 'rareEarth'];
    } else if (Math.random() < Math.min(0.65, 0.20 + luck * 0.012)) {
      pool = ['zip', 'ecb', 'pol'];
    }

    const rKey = pool[Math.floor(Math.random() * pool.length)];
    const maxStack = isAmbush ? 3 : 2;
    const qty = Math.min(remainingCargo, 1 + Math.floor(Math.random() * maxStack));
    if (qty > 0 && addItem(rKey, qty)) {
      remainingCargo -= qty;
      lootLines.push(`📦 ${resNames[rKey]}: <b>+${qty} шт.</b>`);
    }
  }

  const moduleChance = isAmbush
    ? Math.min(0.45, 0.18 + luck * 0.008)
    : Math.min(0.30, 0.10 + luck * 0.005);

  if (remainingCargo >= 1 && Math.random() < moduleChance && typeof TANK_MODULES_DB !== 'undefined') {
    const maxModPrice = isAmbush ? 1200 : 650;
    const candidates = Object.values(TANK_MODULES_DB).filter(m =>
      m.category !== 'artifact' && (Number(m.price) || 0) <= maxModPrice
    );

    if (candidates.length > 0) {
      const picked = candidates[Math.floor(Math.random() * candidates.length)];
      const modMass = Math.max(1, Math.round(Number(picked.stats?.mass) || 1));

      if (remainingCargo >= modMass) {
        let rarityId = 'trash';
        const rRoll = Math.random();
        const rareCap = isAmbush ? Math.min(0.18, 0.04 + luck * 0.004) : Math.min(0.05, 0.005 + luck * 0.0015);
        const commonCap = rareCap + (isAmbush ? 0.55 : 0.45);

        if (rRoll < rareCap) rarityId = 'rare';
        else if (rRoll < commonCap) rarityId = 'common';
        else rarityId = 'trash';

        const inst = typeof getInstanceModuleData === 'function'
          ? getInstanceModuleData(picked.id, rarityId)
          : null;

        if (inst) {
          if (!Array.isArray(gameState.craftedItems)) gameState.craftedItems = Array.of();
          const uid = 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
          gameState.craftedItems.push({
            uid,
            id: picked.id,
            rarity: rarityId,
            raids: inst.stats?.maxRaids || 10
          });
          remainingCargo -= modMass;
          lootLines.push(`⚙️ Модуль: <b style="color:${inst.rarityInfo?.color || '#fff'};">${inst.title}</b> (${inst.rarityInfo?.title})`);
        }
      }
    }
  }

  if (freeStorage <= 0) {
    lootLines.push(`<span style="color:#ff924c; font-size:12px;">⚠️ Склад переполнен — вещевые трофеи некуда было сложить!</span>`);
  }
  // Трофейные ящики (0-2 в разведке, 0-4 в засаде; место на складе не занимают)
  const maxCrates = isAmbush ? 4 : 2;
  const cratesDropped = Math.floor(Math.random() * (maxCrates + 1));
  if (cratesDropped > 0) {
    if (!gameState.crates) gameState.crates = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    const crateCounts = {};
    for (let c = 0; c < cratesDropped; c++) {
      const tier = rollExpeditionCrateTier(luck);
      gameState.crates[tier] = (Number(gameState.crates[tier]) || 0) + 1;
      crateCounts[tier] = (crateCounts[tier] || 0) + 1;
    }
    Object.entries(crateCounts).forEach(([t, cnt]) => {
      lootLines.push(`🧰 Ящик ${t} ур.: <b>+${cnt} шт.</b>`);
    });
  }

  // Трофейные боевые пайки (место на складе не занимают)
  const rationChance = isAmbush
    ? Math.min(0.65, 0.35 + luck * 0.008)
    : Math.min(0.45, 0.20 + luck * 0.006);

  if (Math.random() < rationChance) {
    if (!gameState.rations) gameState.rations = { rusk: 0, ration: 0, potato: 0, choco: 0 };
    const rKeys = ['rusk', 'ration', 'potato', 'choco'];
    const rTitles = {
      rusk: 'Сухарь',
      ration: 'Сухпай',
      potato: 'Сырая картошка',
      choco: 'Шоколадка «Феликсовна»'
    };
    const rationQty = isAmbush && Math.random() < 0.35 ? 2 : 1;
    for (let i = 0; i < rationQty; i++) {
      const rk = rKeys[Math.floor(Math.random() * rKeys.length)];
      gameState.rations[rk] = (Number(gameState.rations[rk]) || 0) + 1;
      lootLines.push(`🥫 Паёк (${rTitles[rk]}): <b>+1 шт.</b>`);
    }
  }
  const brokenMods = wearOutEquippedTankModules(1);
  if (brokenMods.length > 0) {
    lootLines.push(`<span style="color:#ff595e; font-size:12px;">💥 Изношены и сняты на склад: <b>${brokenMods.join(', ')}</b></span>`);
  }

  saveGame();
  if (typeof renderBunker === 'function') renderBunker();
  if (typeof renderHangar === 'function') renderHangar();
  if (typeof renderStorage === 'function') renderStorage();

  const reconStories = [
    'Танк исследовал заброшенный сектор, осмотрел разрушенные ангары и собрал уцелевший хлам.',
    'Экипаж обнаружил следы недавнего боя и подобрал разбросанные детали и канистры.',
    'Наткнувшись на разбитый караван на старой трассе, танк загрузил в трюм уцелевшие припасы.'
  ];
  const ambushStories = [
    'Танк занял выгодную позицию в руинах, накрыл вражеский дозор точным залпом и забрал трофеи.',
    'Выследив транспортную колонну пустошей, экипаж обратил охрану в бегство и выпотрошил грузовики.',
    'Короткая огневая стычка на перекрёстке завершилась победой — трюм забит добычей.'
  ];

  const stories = isAmbush ? ambushStories : reconStories;
  const story = stories[Math.floor(Math.random() * stories.length)];

  showGameAlert(
    isAmbush ? '🎯' : '🔭',
    isAmbush ? 'Засада завершена!' : 'Разведка завершена!',
    `${story}\n\n<b>Добыча вылазки (износ модулей -1 рейд.):</b>\n${lootLines.join('\n')}`
  );
}
