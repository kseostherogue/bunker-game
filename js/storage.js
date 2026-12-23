let itemsSpriteTotal = 13;

(() => {
  const probe = new Image();
  probe.onload = () => {
    if (probe.naturalHeight > 0) {
      itemsSpriteTotal = Math.max(1, Math.round(probe.naturalWidth / probe.naturalHeight));
      if (typeof renderStorage === 'function') renderStorage();
    }
  };
  probe.src = 'img/items_icons.png';
})();

function getItemSpriteStyle(frameIdx) {
  const total = Math.max(1, itemsSpriteTotal);
  const bgPos = total > 1 ? `${(frameIdx * 100) / (total - 1)}% 0` : '0% 0';
  return `background-image: url('img/items_icons.png'); background-size: ${total * 100}% 100%; background-position: ${bgPos}; background-repeat: no-repeat; image-rendering: pixelated;`;
}

function getMinigameSpriteStyle(frameIdx) {
  const bgPos = `${(frameIdx * 100) / 19}% 0`;
  return `background-image: url('img/minigame_icons.png'); background-size: 2000% 100%; background-position: ${bgPos}; background-repeat: no-repeat; image-rendering: pixelated;`;
}

const ITEMS_DB = [
  { id: 'ferrous',    frameIdx: 4,  tier: 1, title: 'Чермет',     rarity: 'common',   desc: 'Конструкционная сталь и лом для каркасов.' },
  { id: 'nonferrous', frameIdx: 5,  tier: 1, title: 'Цветмет',    rarity: 'common',   desc: 'Медь, алюминий и сплавы для токопроводов.' },
  { id: 'oil',        frameIdx: 6,  tier: 1, title: 'Нефть',      rarity: 'common',   desc: 'Сырая нефть для переработки и топливных систем.' },
  { id: 'pol',        frameIdx: 7,  tier: 2, title: 'ГСМ',        rarity: 'uncommon', desc: 'Горюче-смазочные материалы для техники и генераторов.' },
  { id: 'ecb',        frameIdx: 8,  tier: 2, title: 'ЭКБ',        rarity: 'uncommon', desc: 'Электронная компонентная база: реле, резисторы, разъемы.' },
  { id: 'zip',        frameIdx: 9,  tier: 2, title: 'ЗИП',        rarity: 'uncommon', desc: 'Запасные части, инструменты и принадлежности для ремонта.' },
  { id: 'microchip',  frameIdx: 10, tier: 3, title: 'Микросхемы', rarity: 'rare',     desc: 'Логические платы и контроллеры для систем.' },
  { id: 'polymers',   frameIdx: 11, tier: 3, title: 'Полимеры',   rarity: 'rare',     desc: 'Синтетические материалы, изоляция и уплотнители.' },
  { id: 'rareEarth',  frameIdx: 12, tier: 3, title: 'Редкоземы',  rarity: 'rare',     desc: 'Редкоземельные элементы для высокотехнологичных узлов.' }
];

const ITEM_SCRAP_REWARDS = {
  oil:        { type: 'fuel',    amount: 10, label: '+10 ⛽ топлива' },
  nonferrous: { type: 'credits', amount: 10, label: '+10 💰 кредитов' },
  ferrous:    { type: 'xp',      amount: 10, label: '+10 🎖 опыта' },
  pol:        { type: 'fuel',    amount: 20, label: '+20 ⛽ топлива' },
  ecb:        { type: 'credits', amount: 20, label: '+20 💰 кредитов' },
  zip:        { type: 'xp',      amount: 20, label: '+20 🎖 опыта' },
  polymers:   { type: 'fuel',    amount: 30, label: '+30 ⛽ топлива' },
  microchip:  { type: 'credits', amount: 30, label: '+30 💰 кредитов' },
  rareEarth:  { type: 'xp',      amount: 30, label: '+30 🎖 опыта' }
};

document.addEventListener('DOMContentLoaded', () => {
  renderStorage();
  const storageBtn = document.querySelector('[data-target="tabStorage"]');
  if (storageBtn) {
    storageBtn.addEventListener('click', renderStorage);
  }
});

const LENIN_QUOTES = Array.of(
  'Учиться, учиться и учиться.',
  'Лучше меньше, да лучше.',
  'Шаг вперёд, два шага назад.',
  'Из искры возгорится пламя.',
  'Практика — критерий истины.',
  'Доверяй, но проверяй.',
  'Всякая революция лишь тогда чего-нибудь стоит, если она умеет защищаться.',
  'Умный не тот, кто не делает ошибок: таких людей нет и быть не может.'
);

function getTechDocFailChance() {
  const intel = Math.max(0, Number(gameState.skills?.intelligence) || 0);
  return 0.5 / (1 + intel / 100);
}

function showStorageModal(icon, title, text) {
  if (typeof showGameAlert === 'function') {
    showGameAlert(icon, title, text);
  } else {
    alert(`${icon} ${title}\n${text}`);
  }
}
const MATERIAL_UPGRADE_NEXT = {
  ferrous: 'zip',
  zip: 'rareEarth',
  rareEarth: 'rareEarth',
  nonferrous: 'ecb',
  ecb: 'microchip',
  microchip: 'microchip',
  oil: 'pol',
  pol: 'polymers',
  polymers: 'polymers'
};

const REPAIR_RARITY_CONFIG = {
  trash:     { canRepair: false, creditMult: 0,   stepDivisor: 0 },
  common:    { canRepair: true,  creditMult: 1,   stepDivisor: 0 },
  rare:      { canRepair: true,  creditMult: 1.5, stepDivisor: 10 },
  epic:      { canRepair: true,  creditMult: 2,   stepDivisor: 5 },
  legendary: { canRepair: true,  creditMult: 3,   stepDivisor: 3 },
  unique:    { canRepair: true,  creditMult: 3,   stepDivisor: 3 }
};

function getModuleRepairCost(entry, inst) {
  if (!entry || !inst || inst.category === 'artifact') {
    return { canRepair: false, reason: 'Не требует ремонта' };
  }

  const maxRaids = Number(inst.stats?.maxRaids) || 10;
  const curRaids = entry.raids !== undefined ? Number(entry.raids) : maxRaids;
  if (curRaids >= maxRaids) {
    return { canRepair: false, reason: 'Модуль полностью исправен' };
  }

  const rarityId = entry.rarity || inst.rarity || 'common';
  const cfg = REPAIR_RARITY_CONFIG[rarityId] || REPAIR_RARITY_CONFIG.common;
  if (!cfg.canRepair) {
    return { canRepair: false, reason: 'Мусорное качество нельзя починить' };
  }

  // Берём базовую цену и ресурсы строго из TANK_MODULES_DB
  const baseMod = (typeof TANK_MODULES_DB !== 'undefined' && TANK_MODULES_DB[inst.id])
    ? TANK_MODULES_DB[inst.id]
    : inst;

  const baseCredits = Number(baseMod.price) || 0;
  const credits = Math.round(baseCredits * cfg.creditMult);

  const materials = {};
  const baseCost = baseMod.craftCost || {};
  Object.entries(baseCost).forEach(([matId, rawAmt]) => {
    const baseAmt = Math.max(0, Number(rawAmt) || 0);
    if (baseAmt <= 0) return;

    // Изначальные ресурсы постройки
    materials[matId] = (materials[matId] || 0) + baseAmt;

    // Плюс материалы уровнем дороже (редкий: 1 за 10, эпик: 1 за 5, лег: 1 за 3)
    if (cfg.stepDivisor > 0) {
      const bonusUpgraded = Math.floor(baseAmt / cfg.stepDivisor);
      if (bonusUpgraded > 0) {
        const nextMatId = MATERIAL_UPGRADE_NEXT[matId] || matId;
        materials[nextMatId] = (materials[nextMatId] || 0) + bonusUpgraded;
      }
    }
  });

  return {
    canRepair: true,
    credits,
    materials,
    curRaids,
    maxRaids
  };
}

function canAffordRepair(costObj) {
  if (!costObj || !costObj.canRepair) return false;
  if ((Number(gameState.credits) || 0) < costObj.credits) return false;
  for (const [matId, need] of Object.entries(costObj.materials)) {
    const have = Number(gameState.items?.[matId]) || 0;
    if (have < need) return false;
  }
  return true;
}

function formatRepairCostHtml(costObj) {
  const parts = [`<b>${costObj.credits} 💰</b>`];
  Object.entries(costObj.materials).forEach(([matId, need]) => {
    const have = Number(gameState.items?.[matId]) || 0;
    const color = have >= need ? '#8ac926' : '#ff595e';
    parts.push(`<span style="color:${color};">${getItemTitleById(matId)}: ${need} шт. (есть ${have})</span>`);
  });
  return parts.join(' • ');
}

function executeSingleModuleRepair(entry, inst) {
  const cost = getModuleRepairCost(entry, inst);
  if (!cost.canRepair || !canAffordRepair(cost)) return false;

  gameState.credits = (Number(gameState.credits) || 0) - cost.credits;
  Object.entries(cost.materials).forEach(([matId, need]) => {
    addItem(matId, -need);
  });
  entry.raids = cost.maxRaids;

  saveGame();
  renderStorage();
  if (typeof renderHangar === 'function') renderHangar();
  if (typeof renderBlueprintsArchive === 'function') renderBlueprintsArchive();
  if (typeof updateUI === 'function') updateUI();
  return true;
}

function getAllRepairableSummary() {
  const list = Array.isArray(gameState.craftedItems) ? gameState.craftedItems : [];
  let totalCredits = 0;
  const totalMaterials = {};
  const targets = [];

  list.forEach(entry => {
    if (!entry || typeof entry !== 'object') return;
    const inst = typeof getInstanceModuleData === 'function'
      ? getInstanceModuleData(entry.id, entry.rarity)
      : null;
    if (!inst) return;

    const cost = getModuleRepairCost(entry, inst);
    if (!cost.canRepair) return;

    targets.push({ entry, inst, cost });
    totalCredits += cost.credits;
    Object.entries(cost.materials).forEach(([matId, need]) => {
      totalMaterials[matId] = (totalMaterials[matId] || 0) + need;
    });
  });

  return {
    count: targets.length,
    targets,
    totalCredits,
    totalMaterials
  };
}

async function openRepairAllModal() {
  const summary = getAllRepairableSummary();
  if (summary.count === 0) {
    showStorageModal('🔧', 'Ремонт не требуется', 'На складе и на танке нет повреждённых модулей, доступных для починки.');
    return;
  }

  const haveCredits = Number(gameState.credits) || 0;
  const credColor = haveCredits >= summary.totalCredits ? '#8ac926' : '#ff595e';

  const matLines = Object.entries(summary.totalMaterials).map(([matId, need]) => {
    const have = Number(gameState.items?.[matId]) || 0;
    const color = have >= need ? '#8ac926' : '#ff595e';
    return `<div style="display:flex; justify-content:space-between; padding:2px 0;">
      <span style="color:#ccc;">${getItemTitleById(matId)}:</span>
      <b style="color:${color};">${need} шт. (есть ${have})</b>
    </div>`;
  }).join('');

  const html = `
    <p style="font-size:13px; color:#ddd; margin-bottom:8px;">
      Будет отремонтировано модулей: <b>${summary.count} шт.</b>
    </p>
    <div style="background:rgba(0,0,0,0.3); padding:8px 10px; border-radius:8px; text-align:left; font-size:12px;">
      <div style="display:flex; justify-content:space-between; padding:2px 0; border-bottom:1px solid rgba(255,255,255,0.08);">
        <span style="color:#ccc;">Кредиты:</span>
        <b style="color:${credColor};">${summary.totalCredits} 💰 (есть ${haveCredits})</b>
      </div>
      ${matLines || '<div style="color:#aaa; padding-top:4px;">Материалы не требуются</div>'}
    </div>
  `;

  const canPayAll = haveCredits >= summary.totalCredits &&
    Object.entries(summary.totalMaterials).every(([matId, need]) => (Number(gameState.items?.[matId]) || 0) >= need);

  if (!canPayAll) {
    showStorageModal('🔧', 'Починить всё', `${html}<p style="color:#ff595e; font-size:12px; margin-top:8px;">⚠️ Недостаточно кредитов или ресурсов для полного ремонта всех модулей.</p>`);
    return;
  }

  if (typeof showGameConfirm === 'function') {
    const ok = await showGameConfirm('🔧', 'Починить всё', html, `Починить (${summary.count} шт.)`, 'Отмена');
    if (!ok) return;

    gameState.credits = (Number(gameState.credits) || 0) - summary.totalCredits;
    Object.entries(summary.totalMaterials).forEach(([matId, need]) => {
      addItem(matId, -need);
    });
    summary.targets.forEach(({ entry, cost }) => {
      entry.raids = cost.maxRaids;
    });

    saveGame();
    renderStorage();
    if (typeof renderHangar === 'function') renderHangar();
    if (typeof renderBlueprintsArchive === 'function') renderBlueprintsArchive();
    if (typeof updateUI === 'function') updateUI();
    showStorageModal('✅', 'Ремонт завершён', `Отремонтировано модулей: <b>${summary.count} шт.</b>`);
  }
}

function openStorageInspectModal({ artInnerHtml, rarityClass = 'rarity-common', title, titleColor = '#ffca3a', subtitle, desc, rows = Array.of(), actionLabel = '', onAction = null }) {
  const rowsHtml = rows.map(r => `
    <div style="display:flex; justify-content:space-between; padding:2px 0; border-bottom:1px solid rgba(255,255,255,0.06);">
      <span style="color:#bbb;">${r.label}:</span>
      <b style="color:${r.color || '#fff'};">${r.value}</b>
    </div>
  `).join('');

  const html = `
    <div style="display:flex; align-items:center; gap:10px; text-align:left; margin-bottom:8px;">
      <div class="shop-item-art ${rarityClass}" style="margin:0; width:64px; height:64px; flex-shrink:0; cursor:default;">
        ${artInnerHtml}
      </div>
      <div style="flex:1; min-width:0;">
        <div style="font-size:15px; font-weight:800; color:${titleColor}; line-height:1.25; margin-bottom:4px; word-wrap:break-word;">${title}</div>
        <div style="font-size:12px; color:#aaa; line-height:1.3;">${subtitle}</div>
      </div>
    </div>
    ${desc ? `<p style="font-size:12px; color:#ccc; text-align:left; margin-bottom:8px; line-height:1.35;">${desc}</p>` : ''}
    ${rowsHtml ? `<div style="text-align:left; font-size:12px; background:rgba(0,0,0,0.28); padding:6px 10px; border-radius:8px;">${rowsHtml}</div>` : ''}
  `;

  if (actionLabel && typeof onAction === 'function' && typeof showGameConfirm === 'function') {
    showGameConfirm('', '', html, actionLabel, 'Закрыть').then(ok => {
      if (ok) onAction();
    });
  } else if (typeof showGameAlert === 'function') {
    showGameAlert('', '', html, 'Закрыть');
  }
}

function getMaxBlueprintPriceForLevel(level) {
  const lvl = Math.max(1, Number(level) || 1);
  const tier = Math.floor((lvl - 1) / 10);
  return 500 * Math.pow(2, tier);
}
function openTechDocFromStorage() {
  if (!gameState.docs || (Number(gameState.docs.techDoc) || 0) <= 0) return;
  gameState.docs.techDoc = Number(gameState.docs.techDoc) - 1;

  const failChance = getTechDocFailChance();
  if (Math.random() < failChance) {
    const consolationReward = Math.min(5000, getMaxBlueprintPriceForLevel(gameState.level));
    addXp(consolationReward);
    addResource('credits', consolationReward);
    saveGame();
    renderStorage();
    showStorageModal(
      '📕',
      'Тех. документация',
      `Вы не смогли усвоить информацию, но получили бесценный опыт.\n+${consolationReward} опыта и +${consolationReward} кредитов.`
    );
    return;
  }

  if (!gameState.skills) {
    gameState.skills = { intelligence: 1, charisma: 1, luck: 1 };
  }

  const specialRoll = Math.random();

  if (specialRoll < 0.05) {
    const quote = LENIN_QUOTES[Math.floor(Math.random() * LENIN_QUOTES.length)];
    gameState.skills.intelligence = (Number(gameState.skills.intelligence) || 1) + 1;
    saveGame();
    renderStorage();
    showStorageModal(
      '📚',
      'Выпал томик!',
      `Между чертежами обнаружился том трудов Ленина:\n«${quote}»\n\n🧠 Интеллект +1.`
    );
    return;
  }

  if (specialRoll < 0.10) {
    gameState.skills.charisma = (Number(gameState.skills.charisma) || 1) + 1;

    const lockedPics = (typeof DRAWINGS_DB !== 'undefined')
      ? Object.entries(DRAWINGS_DB).filter(([id]) => !gameState.unlockedPictures.includes(id))
      : Array.of();

    if (lockedPics.length > 0) {
      const [picId, pic] = lockedPics[Math.floor(Math.random() * lockedPics.length)];
      gameState.unlockedPictures.push(picId);
      saveGame();
      renderStorage();
      if (typeof renderUnlockedGallery === 'function') renderUnlockedGallery();
      if (typeof renderShop === 'function') renderShop();

      const imgUrl = pic.src || pic.img;
      const thumbHtml = imgUrl
        ? `<div style="margin: 0 auto 8px; max-width: 140px; border: 2px solid #8c6d3f; border-radius: 6px; overflow: hidden; background: #141519;"><img src="${imgUrl}" alt="${pic.title}" style="width: 100%; height: auto; display: block; image-rendering: pixelated;"></div>`
        : '';

      showStorageModal(
        '🎨',
        'Выпал «Холст»!',
        `${thumbHtml}Открыт эскиз для мастерской: <b>${pic.title}</b>!\n\n⚡ Реакция +1.`
      );
    } else {
      addResource('credits', 250);
      saveGame();
      renderStorage();
      showStorageModal(
        '🎨',
        'Выпал «Холст»!',
        `Все раскраски уже изучены, поэтому за дубликат начислено +250 💰 кредитов.\n\n⚡ Реакция +1.`
      );
    }
    return;
  }

  if (specialRoll < 0.15) {
    gameState.skills.luck = (Number(gameState.skills.luck) || 1) + 1;

    const lockedCards = (typeof CARDS_DB !== 'undefined')
      ? CARDS_DB.filter(card => !gameState.collection.includes(card.id))
      : Array.of();

    if (lockedCards.length > 0) {
      const card = lockedCards[Math.floor(Math.random() * lockedCards.length)];
      gameState.collection.push(card.id);
      saveGame();
      renderStorage();
      if (typeof renderCollection === 'function') renderCollection();

      const thumbHtml = card.img
        ? `<div style="margin: 0 auto 8px; max-width: 140px; border: 2px solid #8c6d3f; border-radius: 6px; overflow: hidden; background: #141519;"><img src="${card.img}" alt="${card.title}" style="width: 100%; height: auto; display: block; image-rendering: pixelated;"></div>`
        : '';

      showStorageModal(
        '🖼️',
        'Выпал «Плакат»!',
        `${thumbHtml}В коллекцию добавлен экземпляр: <b>${card.title}</b>!\n\n🍀 Удача +1.`
      );
    } else {
      addResource('credits', 250);
      saveGame();
      renderStorage();
      showStorageModal(
        '🖼️',
        'Выпал «Плакат»!',
        `Вся коллекция уже собрана, поэтому за дубликат начислено +250 💰 кредитов.\n\n🍀 Удача +1.`
      );
    }
    return;
  }

  const maxPrice = getMaxBlueprintPriceForLevel(gameState.level);
  const allUnlearnedBps = Array.of();
  const levelTierBps = Array.of();

  if (typeof BLUEPRINTS_DB !== 'undefined') {
    Object.values(BLUEPRINTS_DB).forEach(bp => {
      if (!gameState.unlockedBlueprints.includes(bp.id)) {
        const modTitle = (typeof TANK_MODULES_DB !== 'undefined' && TANK_MODULES_DB[bp.moduleId])
          ? TANK_MODULES_DB[bp.moduleId].title
          : bp.id;
        const bpPrice = Number(bp.price) || 0;
        const weight = Math.max(1, Number(bp.dropWeight) || 100);
        const entry = {
          id: bp.id,
          title: `Чертеж: ${modTitle}`,
          weight
        };
        allUnlearnedBps.push(entry);
        if (bpPrice <= maxPrice) {
          levelTierBps.push(entry);
        }
      }
    });
  }

  if (allUnlearnedBps.length === 0) {
    addXp(1000);
    addResource('credits', 500);
    saveGame();
    renderStorage();
    showStorageModal(
      '📕',
      'Тех. документация',
      'Вы с легкостью разобрались с документами, но поняли, что это дубликат.\n+1000 опыта и +500 кредитов.'
    );
    return;
  }

  const chosenPool = (levelTierBps.length > 0 && Math.random() < 0.85)
    ? levelTierBps
    : allUnlearnedBps;

  // Взвешенный выбор по dropWeight
  const totalWeight = chosenPool.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * totalWeight;
  let pickedBp = chosenPool[chosenPool.length - 1];

  for (let i = 0; i < chosenPool.length; i++) {
    roll -= chosenPool[i].weight;
    if (roll <= 0) {
      pickedBp = chosenPool[i];
      break;
    }
  }

  gameState.unlockedBlueprints.push(pickedBp.id);
  saveGame();
  renderStorage();
  if (typeof renderBlueprintsArchive === 'function') renderBlueprintsArchive();

  showStorageModal('📐', 'Расшифрован чертёж!', `Получена награда:\n<b>${pickedBp.title}</b>`);

}

function getItemTitleById(itemId) {
  const found = ITEMS_DB.find(item => item.id === itemId);
  return found ? found.title : itemId;
}

function openStorageCrate(tier) {
  if (!gameState.crates) return;
  const count = Number(gameState.crates[tier]) || 0;
  if (count <= 0) return;

  if (tier >= 1 && tier <= 4 && typeof getStorageUsed === 'function' && typeof getStorageCapacity === 'function') {
    if (getStorageUsed() >= getStorageCapacity()) {
      const warnMsg = `Склад переполнен (${getStorageUsed()}/${getStorageCapacity()})!\nОсвободите место, утилизируйте лишнее или установите модули на танк в ангаре.`;
      if (typeof showGameAlert === 'function') showGameAlert('⚠️', 'Склад переполнен', warnMsg);
      else alert(warnMsg);
      return;
    }
  }

  gameState.crates[tier] = count - 1;
  const lines = Array.of();

  if (tier === 1) {
    const pool = Array.of('ferrous', 'nonferrous', 'oil');
    const key = pool[Math.floor(Math.random() * pool.length)];
    const amount = Math.floor(Math.random() * 3) + 1;
    addItem(key, amount);
    lines.push(`${getItemTitleById(key)}: +${amount} шт.`);
  } else if (tier === 2) {
    const pool = Array.of('ecb', 'zip', 'pol');
    const key = pool[Math.floor(Math.random() * pool.length)];
    const amount = Math.floor(Math.random() * 2) + 1;
    addItem(key, amount);
    lines.push(`${getItemTitleById(key)}: +${amount} шт.`);
  } else if (tier === 3) {
    const pool = Array.of('microchip', 'polymers', 'rareEarth');
    const key = pool[Math.floor(Math.random() * pool.length)];
    addItem(key, 1);
    lines.push(`${getItemTitleById(key)}: +1 шт.`);
  } else if (tier === 5) {
    addResource('isotope', 1);
    lines.push('☢️ Y-изотоп: +1');
  } else if (tier === 4) {
    const allModules = typeof TANK_MODULES_DB !== 'undefined' ? Object.values(TANK_MODULES_DB) : Array.of();
    if (allModules.length > 0) {
      const pickedMod = allModules[Math.floor(Math.random() * allModules.length)];
      const rolledRarityId = typeof rollCraftedRarity === 'function' ? rollCraftedRarity('luck') : 'common';
      const inst = typeof getInstanceModuleData === 'function'
        ? getInstanceModuleData(pickedMod.id, rolledRarityId)
        : { title: pickedMod.title, rarityInfo: { title: 'Обычный', color: '#e0e0e0' }, stats: pickedMod.stats };

      if (!Array.isArray(gameState.craftedItems)) gameState.craftedItems = Array.of();
      const uid = 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

      const newEntry = {
        uid: uid,
        id: pickedMod.id,
        rarity: rolledRarityId
      };
      if (pickedMod.category !== 'artifact') {
        newEntry.raids = inst.stats?.maxRaids || 10;
      }
      gameState.craftedItems.push(newEntry);

      const rInfo = inst.rarityInfo || { title: 'Обычный', color: '#e0e0e0' };
      lines.push(`⚙️ Модуль: <b>${pickedMod.title}</b> (<b style="color:${rInfo.color};">${rInfo.title}</b>)`);

      if (typeof getStorageUsed === 'function' && typeof getStorageCapacity === 'function') {
        if (getStorageUsed() > getStorageCapacity()) {
          lines.push(`\n⚠️ <b>Склад перегружен (${getStorageUsed()}/${getStorageCapacity()})!</b> Новые предметы недоступны, пока вы не освободите место или не поставите модуль на танк.`);
        }
      }
    } else {
      lines.push('Ящик пока пуст.');
    }
  }

  saveGame();
  renderStorage();
  if (typeof renderBlueprintsArchive === 'function') renderBlueprintsArchive();

  const resultText = lines.join('\n');
  if (typeof showGameAlert === 'function') {
    showGameAlert('📦', `Ящик ${tier} ур. открыт`, resultText);
  } else {
    alert(`📦 Открыт Ящик ${tier} ур.!\n${resultText}`);
  }
}
function createStorageSlotTile({ artInnerHtml, rarityClass = 'rarity-common', badgeText = '', titleAttr = '', onClick }) {
  const tile = document.createElement('button');
  tile.type = 'button';
  tile.className = `shop-item-art ${rarityClass}`;
  tile.title = titleAttr;
  tile.style.cssText = 'position:relative; margin:0 auto; cursor:pointer; padding:0; display:flex; align-items:center; justify-content:center;';

  const badgeHtml = badgeText
    ? `<span style="position:absolute; right:3px; bottom:2px; background:rgba(0,0,0,0.82); color:#fff; font-size:11px; font-weight:800; padding:1px 4px; border-radius:4px; line-height:1.1; border:1px solid rgba(255,255,255,0.18);">${badgeText}</span>`
    : '';

  tile.innerHTML = `${artInnerHtml}${badgeHtml}`;
  tile.addEventListener('click', onClick);
  return tile;
}
let storageFilterCat = 'all'; // 'all' | 'resources' | 'modules' | 'consumables'
let storageSortBy = 'default'; // 'default' | 'price' | 'mass'
let storageSortDir = 'asc'; // 'asc' | 'desc'

function ensureStorageToolbar(grid) {
  let bar = document.getElementById('storageToolbar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'storageToolbar';
    bar.className = 'storage-toolbar';
    grid.parentNode.insertBefore(bar, grid);
  }

  const priceArrow = storageSortBy === 'price' ? (storageSortDir === 'asc' ? '↑' : '↓') : '';
  const massArrow = storageSortBy === 'mass' ? (storageSortDir === 'asc' ? '↑' : '↓') : '';

  bar.innerHTML = `
    <div class="storage-toolbar-group" title="Сортировка">
      <button type="button" class="storage-filter-btn ${storageSortBy === 'default' ? 'active' : ''}" data-sort="default" title="По умолчанию">🔄</button>
      <button type="button" class="storage-filter-btn ${storageSortBy === 'price' ? 'active' : ''}" data-sort="price" title="По цене">💰${priceArrow}</button>
      <button type="button" class="storage-filter-btn ${storageSortBy === 'mass' ? 'active' : ''}" data-sort="mass" title="По массе / месту">⚖️${massArrow}</button>
    </div>
    <div class="storage-toolbar-group" title="Фильтр">
      <button type="button" class="storage-filter-btn ${storageFilterCat === 'all' ? 'active' : ''}" data-cat="all" title="Все предметы">📦 Все</button>
      <button type="button" class="storage-filter-btn ${storageFilterCat === 'resources' ? 'active' : ''}" data-cat="resources" title="Ресурсы и материалы">🔩</button>
      <button type="button" class="storage-filter-btn ${storageFilterCat === 'modules' ? 'active' : ''}" data-cat="modules" title="Модули и артефакты">⚙️</button>
      <button type="button" class="storage-filter-btn ${storageFilterCat === 'consumables' ? 'active' : ''}" data-cat="consumables" title="Ящики, документы и пайки">🧰</button>
    </div>
  `;

  bar.querySelectorAll('[data-sort]').forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.sort;
      if (mode === 'default') {
        storageSortBy = 'default';
        storageSortDir = 'asc';
      } else if (storageSortBy === mode) {
        storageSortDir = storageSortDir === 'asc' ? 'desc' : 'asc';
      } else {
        storageSortBy = mode;
        storageSortDir = 'asc';
      }
      renderStorage();
    });
  });

  bar.querySelectorAll('[data-cat]').forEach(btn => {
    btn.addEventListener('click', () => {
      storageFilterCat = btn.dataset.cat;
      renderStorage();
    });
  });
}

function renderStorage() {
  const grid = document.getElementById('storageGrid');
  if (!grid) return;

  ensureStorageToolbar(grid);

  const countEl = document.getElementById('storageTabCount') || document.getElementById('storageInfoText');
  if (countEl) {
    const used = getStorageUsed();
    const cap = getStorageCapacity();
    countEl.textContent = `${used}/${cap}`;
    countEl.style.color = used > cap ? '#ff595e' : '';
  }

  grid.innerHTML = '';
  const entries = Array.of();

  const crateRarities = { 1: 'common', 2: 'uncommon', 3: 'rare', 4: 'epic', 5: 'legendary' };
  const cratePrices = { 1: 50, 2: 150, 3: 400, 4: 1000, 5: 2500 };
  const crateDescs = {
    1: 'Содержит базовое сырьё 1-го уровня (Чермет, Цветмет или Нефть).',
    2: 'Содержит компоненты 2-го уровня (ЭКБ, ЗИП или ГСМ).',
    3: 'Содержит редкие материалы 3-го уровня (Микросхемы, Полимеры или Редкозёмы).',
    4: 'Содержит случайный готовый модуль или вечный артефакт.',
    5: 'Содержит 1 ☢️ Y-изотоп для выжигателя или высокотехнологичного крафта.'
  };

  // 1. Ящики 1-5 ур. (consumables)
  const crates = gameState.crates || {};
  for (let tier = 1; tier <= 5; tier++) {
    const qty = Number(crates[tier]) || 0;
    if (qty <= 0) continue;

    const rClass = `rarity-${crateRarities[tier] || 'common'}`;
    const spriteHtml = `<div style="width:76%; height:76%; ${getMinigameSpriteStyle(9 + tier)}"></div>`;

    entries.push({
      category: 'consumables',
      price: cratePrices[tier] || 50,
      mass: 0,
      tile: createStorageSlotTile({
        artInnerHtml: spriteHtml,
        rarityClass: rClass,
        badgeText: `×${qty}`,
        titleAttr: `Ящик ${tier} ур.`,
        onClick: () => {
          openStorageInspectModal({
            artInnerHtml: `<div style="width:78%; height:78%; ${getMinigameSpriteStyle(9 + tier)}"></div>`,
            rarityClass: rClass,
            title: `Ящик ${tier} ур.`,
            subtitle: `Контейнер снабжения • В наличии: ${qty} шт.`,
            desc: crateDescs[tier],
            rows: Array.of({ label: 'Занимаемое место', value: '0 (не занимает)', color: '#8ac926' }),
            actionLabel: '📦 Открыть ящик',
            onAction: () => openStorageCrate(tier)
          });
        }
      })
    });
  }

  // 2. Тех. документация (consumables)
  const docs = gameState.docs || {};
  const techQty = Number(docs.techDoc) || 0;
  if (techQty > 0) {
    const failPct = Math.round(getTechDocFailChance() * 100);
    const spriteHtml = `<div style="width:76%; height:76%; ${getMinigameSpriteStyle(9)}"></div>`;

    entries.push({
      category: 'consumables',
      price: 800,
      mass: 0,
      tile: createStorageSlotTile({
        artInnerHtml: spriteHtml,
        rarityClass: 'rarity-epic',
        badgeText: `×${techQty}`,
        titleAttr: 'Тех. документация',
        onClick: () => {
          openStorageInspectModal({
            artInnerHtml: `<div style="width:78%; height:78%; ${getMinigameSpriteStyle(9)}"></div>`,
            rarityClass: 'rarity-epic',
            title: 'Тех. документация',
            titleColor: '#c77dff',
            subtitle: `Секретный архив • В наличии: ${techQty} шт.`,
            desc: 'Содержит чертежи модулей танка, а также редкие находки: томики Ленина (+Интеллект), холсты (+Реакция) или плакаты (+Удача).',
            rows: Array.of(
              { label: 'Занимаемое место', value: '0 (не занимает)', color: '#8ac926' },
              { label: 'Риск провала', value: `${failPct}% (снижается Интеллектом)`, color: '#ff924c' }
            ),
            actionLabel: '📕 Изучить',
            onAction: openTechDocFromStorage
          });
        }
      })
    });
  }

  // 3. Боевые пайки (consumables)
  if (typeof BATTLE_RATIONS_META !== 'undefined' && gameState.rations) {
    Object.entries(BATTLE_RATIONS_META).forEach(([rKey, meta]) => {
      const qty = Number(gameState.rations[rKey]) || 0;
      if (qty <= 0) return;

      const fIdx = meta.frameIdx || 0;
      const spriteHtml = `<div style="width:76%; height:76%; ${getItemSpriteStyle(fIdx)}"></div>`;

      entries.push({
        category: 'consumables',
        price: 60 + fIdx * 30,
        mass: 0,
        tile: createStorageSlotTile({
          artInnerHtml: spriteHtml,
          rarityClass: 'rarity-uncommon',
          badgeText: `×${qty}`,
          titleAttr: meta.title,
          onClick: () => {
            openStorageInspectModal({
              artInnerHtml: `<div style="width:78%; height:78%; ${getItemSpriteStyle(fIdx)}"></div>`,
              rarityClass: 'rarity-uncommon',
              title: meta.title,
              titleColor: '#8ac926',
              subtitle: `Боевой паёк • В наличии: ${qty} шт.`,
              desc: `${meta.desc} Применяется во время боя из меню «Способности».`,
              rows: Array.of({ label: 'Занимаемое место', value: '0 (не занимает)', color: '#8ac926' })
            });
          }
        })
      });
    });
  }
  // 4. Модули и артефакты (modules)
  const equippedUids = typeof getEquippedModuleUids === 'function' ? getEquippedModuleUids() : new Set();
  const craftedModules = Array.isArray(gameState.craftedItems) ? gameState.craftedItems : Array.of();

  craftedModules.forEach((entry, idx) => {
    const modId = typeof entry === 'object' && entry !== null ? entry.id : entry;
    const entryRarity = typeof entry === 'object' && entry !== null ? entry.rarity : null;
    const isEquipped = typeof entry === 'object' && entry !== null && entry.uid && equippedUids.has(entry.uid);

    const inst = typeof getInstanceModuleData === 'function'
      ? getInstanceModuleData(modId, entryRarity)
      : null;
    if (!inst) return;

    const rarityInfo = inst.rarityInfo;
    const isArtifact = inst.category === 'artifact';
    const maxRaids = inst.stats?.maxRaids || 10;
    const currentRaids = (typeof entry === 'object' && entry !== null && entry.raids !== undefined)
      ? Number(entry.raids)
      : maxRaids;
    const isBroken = !isArtifact && currentRaids <= 0;
    const spaceUsed = typeof getModuleStorageSize === 'function' ? getModuleStorageSize(inst.id) : 1;
    const modMass = Number(inst.stats?.mass) || 0;
    const scrapCredits = Math.floor((Number(inst.price) || 0) * 0.5);
    const artUrl = typeof getModuleArtUrl === 'function' ? getModuleArtUrl(inst, entryRarity) : '';
    const rClass = `rarity-${rarityInfo.id || 'common'}${isBroken ? ' is-broken-mod' : ''}`;
    const badgeStr = isEquipped
      ? (isBroken ? '💥🚜' : '🚜')
      : (isArtifact ? '💠' : (isBroken ? `💥 0/${maxRaids}` : `${currentRaids}/${maxRaids}`));
    const catTitle = (typeof MODULE_CATEGORIES !== 'undefined' && MODULE_CATEGORIES[inst.category])
      ? MODULE_CATEGORIES[inst.category].title
      : (isArtifact ? 'Артефакт' : 'Модуль танка');

    const baseFallback = inst.art?.base || '';
    const artInner = artUrl
      ? `<img src="${artUrl}" onerror="if('${baseFallback}'){this.onerror=null;this.src='${baseFallback}';}" alt="${inst.title}" style="width:100%; height:100%; object-fit:contain;">`
      : `<span style="font-size:26px;">${isArtifact ? '💠' : '⚙️'}</span>`;


    entries.push({
      category: 'modules',
      price: Number(inst.price) || 0,
      mass: modMass,
      tile: createStorageSlotTile({
        artInnerHtml: artInner,
        rarityClass: rClass,
        badgeText: badgeStr,
        titleAttr: `${inst.title} (${rarityInfo.title})${isBroken ? ' — СЛОМАН' : ''}`,
        onClick: () => {
          const rows = Array.of(
            { label: 'Статус', value: isEquipped ? '🚜 Установлен на танк' : 'На складе', color: isEquipped ? '#8ac926' : '#fff' },
            { label: 'Масса', value: `${modMass} т` },
            { label: 'Занимаемое место', value: isEquipped ? '0 (на танке)' : `${spaceUsed} ед.` },
            {
              label: 'Состояние',
              value: isArtifact
                ? 'Вечный (не изнашивается)'
                : (isBroken ? `💥 СЛОМАН (0/${maxRaids} рейд.)` : `${currentRaids}/${maxRaids} рейд.`),
              color: isBroken ? '#ff595e' : '#8ac926'
            }
          );

          if (inst.stats && typeof MODULE_STAT_META !== 'undefined') {
            Object.entries(inst.stats).forEach(([sKey, sVal]) => {
              if (sKey === 'maxRaids' || sKey === 'mass' || !sVal) return;
              const m = MODULE_STAT_META[sKey];
              if (m) {
                rows.push({
                  label: m.label,
                  value: `${sVal > 0 ? '+' : ''}${sVal} ${m.unit}`,
                  color: sVal < 0 ? '#ff595e' : '#fff'
                });
              }
            });
          }

          const repairCost = getModuleRepairCost(entry, inst);
          if (repairCost.canRepair) {
            rows.push({
              label: 'Стоимость ремонта',
              value: formatRepairCostHtml(repairCost),
              color: '#4cc9f0'
            });
          } else if (!isArtifact && currentRaids < maxRaids) {
            rows.push({
              label: 'Ремонт',
              value: repairCost.reason,
              color: '#ff595e'
            });
          }

          rows.push({ label: 'Лом при разборе', value: `+${scrapCredits} 💰`, color: '#ffca3a' });

          const rowsHtml = rows.map(r => `
            <div style="display:flex; justify-content:space-between; gap:8px; padding:3px 0; border-bottom:1px solid rgba(255,255,255,0.06);">
              <span style="color:#bbb; flex-shrink:0;">${r.label}:</span>
              <b style="color:${r.color || '#fff'}; text-align:right;">${r.value}</b>
            </div>
          `).join('');

          const canRepairNow = repairCost.canRepair && canAffordRepair(repairCost);
          const repairBtnHtml = repairCost.canRepair
            ? `<button type="button" id="btnInspectRepairMod" class="btn-buy" style="width:100%; margin-top:8px;" ${canRepairNow ? '' : 'disabled'}>🔧 Починить (${repairCost.credits} 💰)</button>`
            : '';

          const html = `
            <div style="display:flex; align-items:center; gap:10px; text-align:left; margin-bottom:8px;">
              <div class="shop-item-art ${rClass}" style="margin:0; width:64px; height:64px; flex-shrink:0; cursor:default;">
                ${artInner}
              </div>
              <div style="flex:1; min-width:0;">
                <div style="font-size:15px; font-weight:800; color:${rarityInfo.color}; line-height:1.25; margin-bottom:4px; word-wrap:break-word;">${inst.title}</div>
                <div style="font-size:12px; color:#aaa; line-height:1.3;">${catTitle} • Качество: <b style="color:${rarityInfo.color};">${rarityInfo.title}</b></div>
              </div>
            </div>
            ${inst.desc ? `<p style="font-size:12px; color:#ccc; text-align:left; margin-bottom:8px; line-height:1.35;">${inst.desc}</p>` : ''}
            <div style="text-align:left; font-size:12px; background:rgba(0,0,0,0.28); padding:6px 10px; border-radius:8px;">${rowsHtml}</div>
            ${repairBtnHtml}
          `;

          if (!isEquipped && typeof showGameConfirm === 'function') {
            setTimeout(() => {
              const repBtn = document.getElementById('btnInspectRepairMod');
              if (repBtn) {
                repBtn.addEventListener('click', () => {
                  const modal = document.getElementById('gameConfirmModal');
                  if (modal) modal.classList.add('hidden');
                  executeSingleModuleRepair(entry, inst);
                });
              }
            }, 0);

            showGameConfirm('', '', html, `♻️ Утилизировать (+${scrapCredits} 💰)`, 'Закрыть').then(async ok => {
              if (!ok) return;
              const confirmScrap = await showGameConfirm(
                '♻️',
                'Утилизация модуля',
                `Разобрать <b>${inst.title}</b> (${rarityInfo.title}) на лом?\nВы получите: <b>+${scrapCredits} 💰 кредитов</b>.`,
                'Утилизировать',
                'Отмена'
              );
              if (!confirmScrap) return;
              gameState.craftedItems.splice(idx, 1);
              if (scrapCredits > 0) addResource('credits', scrapCredits);
              saveGame();
              renderStorage();
              if (typeof renderBlueprintsArchive === 'function') renderBlueprintsArchive();
            });
          } else if (typeof showGameAlert === 'function') {
            setTimeout(() => {
              const repBtn = document.getElementById('btnInspectRepairMod');
              if (repBtn) {
                repBtn.addEventListener('click', () => {
                  const modal = document.getElementById('gameAlertModal');
                  if (modal) modal.classList.add('hidden');
                  executeSingleModuleRepair(entry, inst);
                });
              }
            }, 0);
            showGameAlert('', '', html, 'Закрыть');
          }

        }
      })
    });
  });

  // 5. Ресурсы и материалы 1-3 ур. (resources)
  ITEMS_DB.forEach(item => {
    const qty = (gameState.items && gameState.items[item.id]) ? gameState.items[item.id] : 0;
    if (qty <= 0) return;

    const reward = ITEM_SCRAP_REWARDS[item.id] || { type: 'credits', amount: 5, label: '+5 💰 кредитов' };
    const rClass = `rarity-${item.rarity || 'common'}`;
    const spriteHtml = `<div style="width:76%; height:76%; ${getItemSpriteStyle(item.frameIdx)}"></div>`;

    entries.push({
      category: 'resources',
      price: reward.amount || 10,
      mass: 1,
      tile: createStorageSlotTile({
        artInnerHtml: spriteHtml,
        rarityClass: rClass,
        badgeText: `×${qty}`,
        titleAttr: `${item.title} (${qty} шт.)`,
        onClick: () => {
          openStorageInspectModal({
            artInnerHtml: `<div style="width:78%; height:78%; ${getItemSpriteStyle(item.frameIdx)}"></div>`,
            rarityClass: rClass,
            title: item.title,
            titleColor: item.tier === 3 ? '#4cc9f0' : (item.tier === 2 ? '#8ac926' : '#e0e0e0'),
            subtitle: `Материал ${item.tier}-го ур. • В наличии: ${qty} шт.`,
            desc: item.desc,
            rows: Array.of(
              { label: 'Занимаемое место', value: `1 ед. за шт. (всего ${qty})` },
              { label: 'Утилизация (1 шт.)', value: reward.label, color: '#ffca3a' }
            ),
            actionLabel: `♻️ Утилизировать 1 шт. (${reward.label})`,
            onAction: async () => {
              const cur = (gameState.items && gameState.items[item.id]) ? gameState.items[item.id] : 0;
              if (cur <= 0) return;

              const ok = await showGameConfirm(
                '♻️',
                'Утилизация ресурса',
                `Утилизировать <b>1 шт. «${item.title}»</b>?\nВы получите: <b>${reward.label}</b>.`,
                'Утилизировать',
                'Отмена'
              );
              if (!ok) return;

              if (((gameState.items && gameState.items[item.id]) || 0) <= 0) return;
              addItem(item.id, -1);

              if (reward.type === 'fuel') addResource('fuel', reward.amount);
              else if (reward.type === 'credits') addResource('credits', reward.amount);
              else if (reward.type === 'xp' && typeof addXp === 'function') addXp(reward.amount);
            }
          });
        }
      })
    });
  });

  // Фильтрация и сортировка
  const filtered = storageFilterCat === 'all'
    ? entries
    : entries.filter(e => e.category === storageFilterCat);

  if (storageSortBy !== 'default') {
    const dir = storageSortDir === 'asc' ? 1 : -1;
    filtered.sort((a, b) => (a[storageSortBy] - b[storageSortBy]) * dir);
  }

  filtered.forEach(item => grid.appendChild(item.tile));

  if (grid.children.length === 0) {
    const emptyMsg = storageFilterCat === 'all'
      ? 'Склад пока пуст.'
      : 'В этой категории пока пусто.';
    grid.innerHTML = `<p style="color: #aaa; font-size: 13px; text-align: center; grid-column: 1 / -1; padding: 20px 0;">${emptyMsg}</p>`;
  }
}
