let itemsSpriteTotal = 7;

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

function getItemSpriteHtml(frameIdx, size = 48) {
  return `<div style="width: ${size}px; height: ${size}px; margin: 0 auto 6px; ${getItemSpriteStyle(frameIdx)}"></div>`;
}

const ITEMS_DB = [
  { id: 'ferrous',    frameIdx: 4, title: 'Чермет',     icon: '🔩', desc: 'Конструкционная сталь и лом для каркасов.' },
  { id: 'nonferrous', frameIdx: 5, title: 'Цветмет',    icon: '🥉', desc: 'Медь, алюминий и сплавы для токопроводов.' },
  { id: 'oil',        frameIdx: 6, title: 'Нефть',      icon: '🖤', desc: 'Сырая нефть для переработки и топливных систем.' },
  { id: 'pol',        title: 'ГСМ',        icon: '🛢', desc: 'Горюче-смазочные материалы для техники и генераторов.' },
  { id: 'ecb',        title: 'ЭКБ',        icon: '🔌', desc: 'Электронная компонентная база: реле, резисторы, разъемы.' },
  { id: 'zip',        title: 'ЗИП',        icon: '🧰', desc: 'Запасные части, инструменты и принадлежности для ремонта.' },
  { id: 'microchip',  title: 'Микросхемы', icon: '💻', desc: 'Логические платы и контроллеры для систем.' },
  { id: 'polymers',   title: 'Полимеры',   icon: '🧪', desc: 'Синтетические материалы, изоляция и уплотнители.' },
  { id: 'rareEarth',  title: 'Редкоземы',  icon: '💎', desc: 'Редкоземельные элементы для высокотехнологичных узлов.' }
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
        const entry = {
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
  const pickedBp = chosenPool[Math.floor(Math.random() * chosenPool.length)];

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
  const specialDocCards = Array.of({
    key: 'techDoc',
    frameIdx: 9,
    title: 'Тех. документация',
    desc: `Шанс провала: ${Math.round(getTechDocFailChance() * 100)}%. Место не занимает.`,
    onOpen: openTechDocFromStorage
  });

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

  // Боевые пайки из Пищеблока и мини-игры (место на складе не занимают)
  if (typeof BATTLE_RATIONS_META !== 'undefined' && gameState.rations) {
    Object.entries(BATTLE_RATIONS_META).forEach(([rKey, meta]) => {
      const qty = Number(gameState.rations[rKey]) || 0;
      if (qty <= 0) return;

      const iconHtml = getItemSpriteHtml(meta.frameIdx || 0, 48);
      const card = document.createElement('div');
      card.className = 'shop-item';
      card.innerHTML = `
        <div>
          ${iconHtml}
          <div class="shop-item-title">${meta.title}</div>
          <div class="shop-item-type">В наличии: <b>${qty}</b><br><span style="color:#8ac926; font-size:11px;">Боевой паёк (0 места)</span></div>
        </div>
        <button type="button" class="btn-small">Инфо</button>
      `;

      card.querySelector('button').addEventListener('click', () => {
        if (typeof showGameAlert === 'function') {
          showGameAlert(meta.icon, meta.title, `${meta.desc}\n\nИспользуется в бою из меню «Способности».`);
        }
      });

      grid.appendChild(card);
    });
  }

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
      card.querySelector('button').addEventListener('click', async () => {
        if (typeof showGameConfirm === 'function') {
          const ok = await showGameConfirm(
            '♻️',
            'Утилизация модуля',
            `Разобрать <b>${inst.title}</b> (${rarityInfo.title}) на лом?\nВы получите: <b>+${scrapCredits} 💰 кредитов</b>.`,
            'Утилизировать',
            'Отмена'
          );
          if (!ok) return;
        }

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

    const reward = ITEM_SCRAP_REWARDS[item.id] || { type: 'credits', amount: 5, label: '+5 💰 кредитов' };
    const itemIconHtml = typeof item.frameIdx === 'number'
      ? getItemSpriteHtml(item.frameIdx, 48)
      : `<div class="shop-item-icon">${item.icon}</div>`;

    const card = document.createElement('div');
    card.className = 'shop-item';
    card.innerHTML = `
      <div>
        ${itemIconHtml}
        <div class="shop-item-title">${item.title}: ${qty} шт.</div>
        <div class="shop-item-type">${item.desc}</div>
      </div>
      <button type="button" class="btn-small">Утилизировать (${reward.label})</button>
    `;

    card.querySelector('button').addEventListener('click', async () => {
      const currentQty = (gameState.items && gameState.items[item.id]) ? gameState.items[item.id] : 0;
      if (currentQty <= 0) return;

      if (typeof showGameConfirm === 'function') {
        const ok = await showGameConfirm(
          '♻️',
          'Утилизация ресурса',
          `Утилизировать <b>1 шт. «${item.title}»</b>?\nВы получите: <b>${reward.label}</b>.`,
          'Утилизировать',
          'Отмена'
        );
        if (!ok) return;
      }

      if (((gameState.items && gameState.items[item.id]) || 0) <= 0) return;
      addItem(item.id, -1);

      if (reward.type === 'fuel') {
        addResource('fuel', reward.amount);
      } else if (reward.type === 'credits') {
        addResource('credits', reward.amount);
      } else if (reward.type === 'xp' && typeof addXp === 'function') {
        addXp(reward.amount);
      }
    });

    grid.appendChild(card);
  });

  if (grid.children.length === 0) {
    grid.innerHTML = '<p style="color: #aaa; font-size: 13px; text-align: center; grid-column: 1 / -1; padding: 20px 0;">Склад пока пуст.</p>';
  }
}
