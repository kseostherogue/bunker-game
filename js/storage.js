const ITEMS_DB = [
  { id: 'ferrous', title: 'Чермет', icon: '🔩', desc: 'Конструкционная сталь и лом для каркасов.' },
  { id: 'nonferrous', title: 'Цветмет', icon: '🥉', desc: 'Медь, алюминий и сплавы для токопроводов.' },
  { id: 'oil', title: 'Нефть', icon: '🖤', desc: 'Сырая нефть для переработки и топливных систем.' },
  { id: 'pol', title: 'ГСМ', icon: '🛢', desc: 'Горюче-смазочные материалы для техники и генераторов.' },
  { id: 'ecb', title: 'ЭКБ', icon: '🔌', desc: 'Электронная компонентная база: реле, резисторы, разъемы.' },
  { id: 'zip', title: 'ЗИП', icon: '🧰', desc: 'Запасные части, инструменты и принадлежности для ремонта.' },
  { id: 'microchip', title: 'Микросхемы', icon: '💻', desc: 'Логические платы и контроллеры для систем.' },
  { id: 'polymers', title: 'Полимеры', icon: '🧪', desc: 'Синтетические материалы, изоляция и уплотнители.' },
  { id: 'rareEarth', title: 'Редкоземы', icon: '💎', desc: 'Редкоземельные элементы для высокотехнологичных узлов.' },
    {
    id: 'condensed_milk',
    title: 'Сгущёнка',
    icon: '🥫',
    desc: 'Восстанавливает 60 ОЗ танка/экипажа в бою.',
    healHp: 60
  },
  {
    id: 'choco_felixovna',
    title: 'Шоколадка «Феликсовна»',
    icon: '🍫',
    desc: 'Бодрит экипаж в бою. Восстанавливает 120 ОЗ.',
    healHp: 120
  },
  {
    id: 'raw_potato',
    title: 'Картошка',
    icon: '🥔',
    desc: 'Лучший продукт для танкового мозга. Восстанавливает +2.0 с (40% ОД) в бою.',
    restoreSec: 2.0
  }

];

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

function getMaxBlueprintPriceForLevel(level) {
  const lvl = Math.max(1, Number(level) || 1);
  const tier = Math.floor((lvl - 1) / 10);
  return 500 * Math.pow(2, tier);
}

function openTechDocFromStorage() {
  if (!gameState.docs || (Number(gameState.docs.techDoc) || 0) <= 0) return;
  gameState.docs.techDoc = Number(gameState.docs.techDoc) - 1;

  // 1. Проверка на провал (шанс снижается от интеллекта)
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

  // 2. Собираем неизученные чертежи с учётом порога цены для уровня игрока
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
        const entry = {
          type: 'blueprint',
          id: bp.id,
          title: `Чертеж: ${modTitle}`
        };
        allUnlearnedBps.push(entry);
        if (bpPrice <= maxPrice) {
          levelTierBps.push(entry);
        }
      }
    });
  }

  // Если все чертежи уже открыты — даём дубликат с опытом и кредитами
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

  // Если есть чертежи подходящего ценового порога — 85% шанс выбрать из них, 15% из более дорогих
  const chosenBps = (levelTierBps.length > 0 && Math.random() < 0.85)
    ? levelTierBps
    : allUnlearnedBps;

  const weightedPool = chosenBps.map(item => ({ ...item, weight: 3 }));

  // 3. Добавляем случайную цитату из «Томика» (+1 Интеллект)
  weightedPool.push({
    type: 'quote',
    title: 'Том трудов Ленина',
    weight: 1
  });

  // 4. Добавляем неизученные раскраски (+1 Скорость)
  if (typeof DRAWINGS_DB !== 'undefined') {
    Object.entries(DRAWINGS_DB).forEach(([id, pic]) => {
      if (!gameState.unlockedPictures.includes(id)) {
        weightedPool.push({
          type: 'picture',
          id: id,
          title: `Раскраска: ${pic.title}`,
          weight: 1
        });
      }
    });
  }

  // 5. Добавляем неизученные карточки коллекции (+1 Удача)
  if (typeof CARDS_DB !== 'undefined') {
    CARDS_DB.forEach(card => {
      if (!gameState.collection.includes(card.id)) {
        weightedPool.push({
          type: 'card',
          id: card.id,
          title: `Карточка: ${card.title}`,
          weight: 1
        });
      }
    });
  }

  const totalWeight = weightedPool.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * totalWeight;
  let prize = weightedPool[0];
  for (let i = 0; i < weightedPool.length; i++) {
    roll -= weightedPool[i].weight;
    if (roll <= 0) {
      prize = weightedPool[i];
      break;
    }
  }

  if (!gameState.skills) {
    gameState.skills = { intelligence: 1, charisma: 1, luck: 1 };
  }

  let rewardText = `Получена награда:\n${prize.title}`;

  if (prize.type === 'blueprint') {
    gameState.unlockedBlueprints.push(prize.id);
  } else if (prize.type === 'quote') {
    const quote = LENIN_QUOTES[Math.floor(Math.random() * LENIN_QUOTES.length)];
    gameState.skills.intelligence = (Number(gameState.skills.intelligence) || 0) + 1;
    rewardText = `Найден том с цитатой:\n«${quote}»\n\n🧠 Интеллект +1.`;
  } else if (prize.type === 'picture') {
    gameState.unlockedPictures.push(prize.id);
    gameState.skills.charisma = (Number(gameState.skills.charisma) || 0) + 1;
    rewardText = `Получена награда:\n${prize.title}\n\n⚡ Скорость +1.`;
  } else if (prize.type === 'card') {
    gameState.collection.push(prize.id);
    gameState.skills.luck = (Number(gameState.skills.luck) || 0) + 1;
    rewardText = `Получена награда:\n${prize.title}\n\n🍀 Удача +1.`;
  }

  saveGame();
  renderStorage();
  if (typeof renderCollection === 'function') renderCollection();
  if (typeof renderUnlockedGallery === 'function') renderUnlockedGallery();
  if (typeof renderShop === 'function') renderShop();

  showStorageModal('📕', 'Тех. документация изучена', rewardText);
}

function openLeninVolumeFromStorage() {
  if (!gameState.docs || (Number(gameState.docs.leninVol) || 0) <= 0) return;
  gameState.docs.leninVol = Number(gameState.docs.leninVol) - 1;

  if (!gameState.skills) {
    gameState.skills = { intelligence: 1, charisma: 1, luck: 1 };
  }

  gameState.skills.intelligence = (Number(gameState.skills.intelligence) || 0) + 1;
  const quote = LENIN_QUOTES[Math.floor(Math.random() * LENIN_QUOTES.length)];
  saveGame();
  renderStorage();

  showStorageModal(
    '📚',
    'Том трудов Ленина',
    `«${quote}»\n\n🧠 Интеллект +1.`
  );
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
    const allModules = typeof TANK_MODULES_DB !== 'undefined' ? Object.values(TANK_MODULES_DB) : [];
    if (allModules.length > 0) {
      const pickedMod = allModules[Math.floor(Math.random() * allModules.length)];
      const rolledRarityId = typeof rollCraftedRarity === 'function' ? rollCraftedRarity('luck') : 'common';
      const inst = typeof getInstanceModuleData === 'function'
        ? getInstanceModuleData(pickedMod.id, rolledRarityId)
        : { title: pickedMod.title, rarityInfo: { title: 'Обычный', color: '#e0e0e0' }, stats: pickedMod.stats };

      if (!Array.isArray(gameState.craftedItems)) gameState.craftedItems = [];
      const uid = 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      gameState.craftedItems.push({
        uid: uid,
        id: pickedMod.id,
        rarity: rolledRarityId,
        raids: inst.stats?.maxRaids || 10
      });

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

function renderStorage() {
  const grid = document.getElementById('storageGrid');
  if (!grid) return;

  const countEl = document.getElementById('storageTabCount') || document.getElementById('storageInfoText');
  if (countEl) {
    const used = getStorageUsed();
    const cap = getStorageCapacity();
    countEl.textContent = `${used}/${cap}`;
    countEl.style.color = used > cap ? '#ff595e' : '';
  }
  grid.innerHTML = '';
    const crates = gameState.crates || {};
  for (let tier = 1; tier <= 5; tier++) {
    const qty = Number(crates[tier]) || 0;
    if (qty <= 0) continue;

    const card = document.createElement('div');
    card.className = 'shop-item';
    const bgPos = `${((9 + tier) * 100) / 19}% 0`;

    card.innerHTML = `
      <div>
        <div class="crate-storage-icon" style="width: 48px; height: 48px; margin: 0 auto 6px; background-image: url('img/minigame_icons.png'); background-size: 2000% 100%; background-position: ${bgPos}; background-repeat: no-repeat;"></div>
        <div class="shop-item-title">Ящик ${tier} ур.: ${qty} шт.</div>
        <div class="shop-item-type">Не занимает место на складе.</div>
      </div>
      <button type="button" class="btn-small">Открыть</button>
    `;

    card.querySelector('button').addEventListener('click', () => {
      openStorageCrate(tier);
    });

    grid.appendChild(card);
  }

  const docs = gameState.docs || {};
  const specialDocCards = Array.of(
    {
      key: 'techDoc',
      frameIdx: 9,
      title: 'Тех. документация',
      desc: `Шанс провала: ${Math.round(getTechDocFailChance() * 100)}%. Место не занимает.`,
      onOpen: openTechDocFromStorage
    },
    {
      key: 'leninVol',
      frameIdx: 15,
      title: 'Том трудов Ленина',
      desc: 'Повышает Инт, Скор или Удачу на +1. Место не занимает.',
      onOpen: openLeninVolumeFromStorage
    }
  );

  specialDocCards.forEach(docItem => {
    const qty = Number(docs[docItem.key]) || 0;
    if (qty <= 0) return;

    const bgPos = `${(docItem.frameIdx * 100) / 19}% 0`;
    const card = document.createElement('div');
    card.className = 'shop-item';
    card.innerHTML = `
      <div>
        <div class="crate-storage-icon" style="width: 48px; height: 48px; margin: 0 auto 6px; background-image: url('img/minigame_icons.png'); background-size: 2000% 100%; background-position: ${bgPos}; background-repeat: no-repeat;"></div>
        <div class="shop-item-title">${docItem.title}: ${qty} шт.</div>
        <div class="shop-item-type">${docItem.desc}</div>
      </div>
      <button type="button" class="btn-small">Открыть</button>
    `;
    card.querySelector('button').addEventListener('click', docItem.onOpen);
    grid.appendChild(card);
  });
  const equippedUids = typeof getEquippedModuleUids === 'function' ? getEquippedModuleUids() : new Set();
  const craftedModules = Array.isArray(gameState.craftedItems) ? gameState.craftedItems : [];

  craftedModules.forEach((entry, idx) => {
    const modId = typeof entry === 'object' && entry !== null ? entry.id : entry;
    const entryRarity = typeof entry === 'object' && entry !== null ? entry.rarity : null;
    const isEquipped = typeof entry === 'object' && entry !== null && entry.uid && equippedUids.has(entry.uid);

    const inst = typeof getInstanceModuleData === 'function'
      ? getInstanceModuleData(modId, entryRarity)
      : null;
    if (!inst) return;

    const rarityInfo = inst.rarityInfo;
    const maxRaids = inst.stats?.maxRaids || 10;
    const currentRaids = (typeof entry === 'object' && entry !== null && entry.raids !== undefined)
      ? entry.raids
      : maxRaids;
    const spaceUsed = typeof getModuleStorageSize === 'function' ? getModuleStorageSize(inst.id) : 1;
    const scrapCredits = Math.floor((Number(inst.price) || 0) * 0.5);
    const artUrl = typeof getModuleArtUrl === 'function' ? getModuleArtUrl(inst, entryRarity) : '';
    const rClass = `rarity-${rarityInfo.id || 'common'}`;
    const iconHtml = artUrl
      ? `<div class="shop-item-art ${rClass}" style="cursor:pointer;" title="Нажмите, чтобы посмотреть характеристики"><img src="${artUrl}" alt="${inst.title}"></div>`
      : `<div class="shop-item-art ${rClass}" style="cursor:pointer;" title="Нажмите, чтобы посмотреть характеристики"><span style="font-size: 26px;">⚙️</span></div>`;

    const card = document.createElement('div');
    card.className = 'shop-item';
    card.innerHTML = `
      <div>
        ${iconHtml}
        <div class="shop-item-title" style="color: ${rarityInfo.color};">${inst.title}</div>
        <div class="shop-item-type">
          ${rarityInfo.title} • ${isEquipped ? '<b style="color:#8ac926;">🚜 На танке</b>' : `Место: <b>${spaceUsed}</b>`}<br>
          Состояние: <b>${currentRaids}/${maxRaids}</b> рейд.
        </div>
      </div>
      ${isEquipped
        ? '<button type="button" class="btn-small" disabled>Установлен</button>'
        : `<button type="button" class="btn-small">Утилизировать (+${scrapCredits} 💰)</button>`}
    `;

    const artEl = card.querySelector('.shop-item-art');
    if (artEl && typeof showModuleDetailsModal === 'function') {
      artEl.addEventListener('click', (e) => {
        e.stopPropagation();
        showModuleDetailsModal(inst, currentRaids);
      });
    }

    if (!isEquipped) {
      card.querySelector('button').addEventListener('click', () => {
        gameState.craftedItems.splice(idx, 1);
        if (scrapCredits > 0) {
          addResource('credits', scrapCredits);
        }
        saveGame();
        renderStorage();
        if (typeof renderBlueprintsArchive === 'function') renderBlueprintsArchive();
      });
    }

    grid.appendChild(card);
  });



  ITEMS_DB.forEach(item => {
    const qty = (gameState.items && gameState.items[item.id]) ? gameState.items[item.id] : 0;
    if (qty <= 0) return;

    const card = document.createElement('div');
    card.className = 'shop-item';
    card.innerHTML = `
      <div>
        <div class="shop-item-icon">${item.icon}</div>
        <div class="shop-item-title">${item.title}: ${qty} шт.</div>
        <div class="shop-item-type">${item.desc}</div>
      </div>
      <button type="button" class="btn-small">Утилизировать (1 шт.)</button>
    `;

    card.querySelector('button').addEventListener('click', () => {
      if (qty > 0) {
        addItem(item.id, -1);
      }
    });

    grid.appendChild(card);
  });

  if (grid.children.length === 0) {
    grid.innerHTML = '<p style="color: #aaa; font-size: 13px; text-align: center; grid-column: 1 / -1; padding: 20px 0;">Склад пока пуст.</p>';
  }
}

