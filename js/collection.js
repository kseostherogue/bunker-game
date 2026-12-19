// База всех коллекционных карточек (ID совпадают с магазином)
// В CARDS_DB добавьте путь к картинке:
const CARDS_DB = [
  {
    id: 'card_reactor',
    title: 'Ядерный реактор',
    icon: '⚛️',
    img: 'img/collection/col_01.png',
    desc: 'Сердце энергетической системы глубокого залегания.'
  },
  {
    id: 'card_suit',
    title: 'Скафандр МК-2',
    icon: '🧑‍🚀',
    img: 'img/collection/col_02.png',
    desc: 'Защитный костюм для вылазок на поверхность.'
  }
];


// База достижений (проверяются автоматически по состоянию игры)
const ACHIEVEMENTS_DB = [
  {
    id: 'ach_first_room',
    title: 'Новосел бункера',
    icon: '🏗',
    desc: 'Постройте хотя бы 1 комнату на базе',
    check: (state) => Array.isArray(state.bunker) && state.bunker.some(slot => slot !== null)
  },
  {
    id: 'ach_artist',
    title: 'Художник пустоши',
    icon: '🎨',
    desc: 'Соберите коллекцию из 2 и более чертежей',
    check: (state) => Array.isArray(state.unlockedPictures) && state.unlockedPictures.length >= 2
  },
  {
    id: 'ach_rich',
    title: 'Казначей',
    icon: '💰',
    desc: 'Накопите 300 кредитов на счету',
    check: (state) => state.resources && state.resources.credits >= 300
  },
  {
    id: 'ach_level3',
    title: 'Опытный смотритель',
    icon: '🎖',
    desc: 'Достигните 3 уровня персонажа',
    check: (state) => state.level >= 3
  }
];

document.addEventListener('DOMContentLoaded', () => {
  renderCollection();

  // Обновляем вкладку при каждом нажатии на кнопку "Архив" внизу
  const archiveBtn = document.querySelector('[data-target="tabArchive"]');
  if (archiveBtn) {
    archiveBtn.addEventListener('click', renderCollection);
  }
});


function renderCollection() {
  renderBlueprintsArchive();
  renderCardsArchive();
  renderAchievements();
}

function renderCardsArchive() {
  const grid = document.getElementById('cardsArchiveGrid');
  if (!grid) return;
  grid.innerHTML = '';

  CARDS_DB.forEach(card => {
    const isOwned = Array.isArray(gameState.collection) && gameState.collection.includes(card.id);

    const el = document.createElement('div');
    el.className = 'shop-item' + (isOwned ? '' : ' locked');
    el.innerHTML = `
      <div class="shop-item-icon">${card.icon}</div>
      <div class="shop-item-title">${card.title}</div>
      <div class="shop-item-type">${isOwned ? card.desc : '🔒 Купите в Магазине'}</div>
    `;
    grid.appendChild(el);
  });
}

function renderAchievements() {
  const list = document.getElementById('achievementsList');
  if (!list) return;
  list.innerHTML = '';

  ACHIEVEMENTS_DB.forEach(ach => {
    const isUnlocked = ach.check(gameState);

    const el = document.createElement('div');
    el.className = 'ach-item' + (isUnlocked ? ' unlocked' : '');
    el.innerHTML = `
      <div class="ach-icon">${isUnlocked ? ach.icon : '🔒'}</div>
      <div class="ach-info">
        <h4>${ach.title}</h4>
        <p>${ach.desc}</p>
      </div>
    `;
    list.appendChild(el);
  });
}
function getModuleResourceTitle(resKey) {
  if (resKey === 'isotope') return '☢️ Y-изотоп';
  if (resKey === 'credits') return '💰 Кредиты';
  if (resKey === 'fuel') return '⛽ Топливо';
  if (typeof ITEMS_DB !== 'undefined') {
    const found = ITEMS_DB.find(item => item.id === resKey);
    if (found) return found.title;
  }
  if (typeof RESOURCE_NAMES !== 'undefined' && RESOURCE_NAMES[resKey]) {
    return RESOURCE_NAMES[resKey];
  }
  return resKey;
}

function getModuleResourceAmount(resKey) {
  if (gameState.resources && resKey in gameState.resources) {
    return Number(gameState.resources[resKey]) || 0;
  }
  return (gameState.items && gameState.items[resKey]) ? Number(gameState.items[resKey]) : 0;
}

function renderBlueprintsArchive() {
  const list = document.getElementById('blueprintsArchiveList');
  if (!list || typeof BLUEPRINTS_DB === 'undefined' || typeof TANK_MODULES_DB === 'undefined') return;
  list.innerHTML = '';

  const unlockedList = Array.isArray(gameState.unlockedBlueprints) ? gameState.unlockedBlueprints : [];
  const craftedList = Array.isArray(gameState.craftedItems) ? gameState.craftedItems : [];

  Object.values(BLUEPRINTS_DB).forEach(bp => {
    const mod = TANK_MODULES_DB[bp.moduleId];
    if (!mod) return;

    const isUnlocked = unlockedList.includes(bp.id);
    // Считаем экземпляры этого модуля (поддержка и нового формата объектов, и старого массива строк)
    const craftedCount = craftedList.filter(item =>
      (typeof item === 'object' && item !== null ? item.id === mod.id : item === bp.id)
    ).length;

    const card = document.createElement('div');
    card.className = 'bp-card' + (isUnlocked ? '' : ' locked');

    if (!isUnlocked) {
      card.innerHTML = `
        <div class="bp-header">
          <span class="bp-title">🔒 Неизвестный чертеж</span>
        </div>
        <div class="bp-desc">Найдите или купите этот чертеж, чтобы изучить характеристики модуля.</div>
      `;
      list.appendChild(card);
      return;
    }

    const rarityInfo = (typeof MODULE_RARITIES !== 'undefined' && MODULE_RARITIES[mod.rarity])
      ? MODULE_RARITIES[mod.rarity]
      : { title: 'Обычный', color: '#e0e0e0' };

    const catInfo = (typeof MODULE_CATEGORY_SCHEMA !== 'undefined' && MODULE_CATEGORY_SCHEMA[mod.category])
      ? MODULE_CATEGORY_SCHEMA[mod.category]
      : { title: 'Модуль' };

    const metaOrder = typeof MODULE_STAT_META !== 'undefined' ? Object.keys(MODULE_STAT_META) : [];
    const statKeys = Object.keys(mod.stats || {}).sort((a, b) => {
      const ia = metaOrder.indexOf(a);
      const ib = metaOrder.indexOf(b);
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });

    const statsHtml = statKeys.map(key => {
      const val = mod.stats?.[key];
      if (val === undefined || val === null) return '';
      const meta = (typeof MODULE_STAT_META !== 'undefined' && MODULE_STAT_META[key])
        ? MODULE_STAT_META[key]
        : { label: key, unit: '' };
      const sign = (key === 'armorBonus' || key === 'hpBonus' || key === 'accuracy') && val > 0 ? '+' : '';
      return `<div>${meta.label}: <b>${sign}${val} ${meta.unit}</b></div>`;
    }).join('');


    // Проверяем ресурсы для изготовления
    const costEntries = Object.entries(mod.craftCost || {});
    let canCraft = true;
    const costStrings = costEntries.map(([resKey, reqAmount]) => {
      const currentAmount = getModuleResourceAmount(resKey);
      if (currentAmount < reqAmount) canCraft = false;
      const resName = getModuleResourceTitle(resKey);
      const colorStyle = currentAmount < reqAmount ? 'style="color: #ff595e;"' : '';
      return `<span ${colorStyle}>${resName}: ${currentAmount}/${reqAmount}</span>`;
    });

    card.innerHTML = `
      <div class="bp-header">
        <span class="bp-crafted-badge">Собрано: ${craftedCount} шт.</span>
      </div>
      <div class="bp-meta" style="margin-bottom: 6px;">
        Категория: <b>${catInfo.title}</b> • Базовая ценность: <b>${mod.price} 💰</b>
      </div>
      <div class="bp-desc">${mod.desc || ''}</div>
      
      <div class="bp-stats-grid">
        ${statsHtml}
      </div>

      <div class="bp-footer">
        <div class="bp-cost">Сборка: ${costStrings.join(' • ')}</div>
        <button class="btn-buy" ${canCraft ? '' : 'disabled'}>Собрать</button>
      </div>
    `;

    card.querySelector('button').addEventListener('click', () => craftBlueprint(bp.id));
    list.appendChild(card);
  });
}

function executeCraftBlueprint(bpId, useIsotopeBoost = false) {
  const bp = BLUEPRINTS_DB[bpId];
  if (!bp) return;

  const mod = TANK_MODULES_DB[bp.moduleId];
  if (!mod) return;

  // 1. Проверяем наличие всех базовых ресурсов + 1 изотоп, если выбран буст
  const extraIsotope = useIsotopeBoost ? 1 : 0;
  for (const [resKey, reqAmount] of Object.entries(mod.craftCost || {})) {
    const totalReq = reqAmount + (resKey === 'isotope' ? extraIsotope : 0);
    if (getModuleResourceAmount(resKey) < totalReq) {
      const msg = 'Недостаточно ресурсов для сборки этого модуля!';
      if (typeof showGameAlert === 'function') showGameAlert('⚠️', 'Нехватка ресурсов', msg);
      else alert(msg);
      return;
    }
  }
  if (useIsotopeBoost && !(mod.craftCost && 'isotope' in mod.craftCost)) {
    if (getModuleResourceAmount('isotope') < 1) {
      if (typeof showGameAlert === 'function') showGameAlert('☢️', 'Нехватка изотопа', 'Недостаточно Y-изотопа для обогащения сборки!');
      return;
    }
  }

  // 2. Проверяем место на складе после списания материалов
  if (typeof getStorageUsed === 'function' && typeof getStorageCapacity === 'function') {
    let freedSpace = 0;
    for (const [resKey, reqAmount] of Object.entries(mod.craftCost || {})) {
      if (gameState.items && resKey in gameState.items) {
        freedSpace += Number(reqAmount) || 0;
      }
    }
    const moduleSpace = typeof getModuleStorageSize === 'function' ? getModuleStorageSize(mod.id) : 1;
    const projectedUsed = getStorageUsed() - freedSpace + moduleSpace;

    if (projectedUsed > getStorageCapacity()) {
      const msg = `Недостаточно места на складе! Модуль займёт ${moduleSpace} ед. пространства.`;
      if (typeof showGameAlert === 'function') showGameAlert('📦', 'Склад переполнен', msg);
      else alert(msg);
      return;
    }
  }

  // 3. Списываем базовые ресурсы и изотоп-ускоритель
  for (const [resKey, reqAmount] of Object.entries(mod.craftCost || {})) {
    if (gameState.resources && resKey in gameState.resources) {
      addResource(resKey, -reqAmount);
    } else if (typeof addItem === 'function') {
      addItem(resKey, -reqAmount);
    }
  }
  if (useIsotopeBoost) {
    addResource('isotope', -1);
  }

  // 4. Определяем качество и при обогащении поднимаем на +1 ступень (до Легендарного)
  let rolledRarityId = typeof rollCraftedRarity === 'function' ? rollCraftedRarity() : 'common';
  const baseRarityId = rolledRarityId;

  if (useIsotopeBoost && typeof upgradeRarityOneStep === 'function') {
    rolledRarityId = upgradeRarityOneStep(rolledRarityId);
  }

  const instanceData = typeof getInstanceModuleData === 'function'
    ? getInstanceModuleData(mod.id, rolledRarityId)
    : { title: mod.title, rarityInfo: { title: 'Обычный', color: '#e0e0e0' }, stats: mod.stats };

  if (!Array.isArray(gameState.craftedItems)) gameState.craftedItems = [];
  const uid = 'm_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  gameState.craftedItems.push({
    uid: uid,
    id: mod.id,
    rarity: rolledRarityId,
    raids: instanceData.stats?.maxRaids || 10
  });

  saveGame();
  renderBlueprintsArchive();
  if (typeof renderStorage === 'function') renderStorage();

  const rInfo = instanceData.rarityInfo;

  // Начисляем опыт: половина от итоговой стоимости изготовленного модуля
  const xpGain = Math.max(1, Math.round((Number(instanceData.price) || Number(mod.price) || 0) * 0.5));
  if (typeof addXp === 'function') {
    addXp(xpGain);
  }

  let boostNote = '';
  if (useIsotopeBoost) {
    const baseName = (typeof MODULE_RARITIES !== 'undefined' && MODULE_RARITIES[baseRarityId])
      ? MODULE_RARITIES[baseRarityId].title
      : baseRarityId;
    boostNote = baseRarityId !== rolledRarityId
      ? `\n☢️ Изотоп повысил качество: ${baseName} → <b>${rInfo.title}</b>!`
      : `\n☢️ Изотоп применён (достигнут потолок: <b>${rInfo.title}</b>).`;
  }

  const successMsg = `Изготовлен модуль: <b>${mod.title}</b>\nКачество: <b style="color: ${rInfo.color};">${rInfo.title}</b>!\nПолучено опыта: <b>+${xpGain} 🎖</b>${boostNote}`;


  if (typeof showGameAlert === 'function') {
    showGameAlert('🔧', 'Сборка завершена', successMsg);
  } else {
    alert(`Изготовлен модуль: ${mod.title} (${rInfo.title})`);
  }
}

async function craftBlueprint(bpId) {
  const bp = BLUEPRINTS_DB[bpId];
  if (!bp) return;
  const mod = TANK_MODULES_DB[bp.moduleId];
  if (!mod) return;

  // Проверяем, хватит ли изотопа сверх базовой стоимости рецепта
  const baseIsoCost = Number(mod.craftCost?.isotope) || 0;
  const currentIso = getModuleResourceAmount('isotope');
  const canBoostWithIsotope = currentIso >= baseIsoCost + 1;

  if (canBoostWithIsotope && typeof showGameConfirm === 'function') {
    const useBoost = await showGameConfirm(
      '☢️',
      'Обогатить сборку Y-изотопом?',
      `У вас есть <b>${currentIso} ☢️ Y-изотопа</b>.\nДобавить <b>1 ☢️</b> в процесс сборки «${mod.title}», чтобы поднять итоговое качество на ступень выше (вплоть до Легендарного)?`,
      'С изотопом (1 ☢️)',
      'Обычная сборка'
    );
    executeCraftBlueprint(bpId, Boolean(useBoost));
    return;
  }

  executeCraftBlueprint(bpId, false);
}
function showCollectionCardModal(card) {
  if (!card) return;
  const imgHtml = card.img
    ? `<div style="margin: 0 auto 10px; max-width: 220px; border: 2px solid #8c6d3f; border-radius: 8px; overflow: hidden; background: #141519;">
         <img src="${card.img}" alt="${card.title}" style="width: 100%; height: auto; display: block; image-rendering: pixelated;">
       </div>`
    : `<div style="font-size: 48px; margin-bottom: 10px;">${card.icon || '🖼'}</div>`;

  const html = `
    ${imgHtml}
    <p style="font-size: 13px; color: #ddd; line-height: 1.4;">${card.desc || ''}</p>
  `;

  if (typeof showGameAlert === 'function') {
    showGameAlert('', card.title, html);
  } else {
    alert(`${card.title}\n${card.desc}`);
  }
}

function renderCardsArchive() {
  const grid = document.getElementById('cardsArchiveGrid') || document.getElementById('collectionGrid');
  if (!grid) return;
  grid.innerHTML = '';

  const ownedIds = Array.isArray(gameState.collection) ? gameState.collection : [];
  const ownedCards = CARDS_DB.filter(card => ownedIds.includes(card.id));

  if (ownedCards.length === 0) {
    grid.innerHTML = '<p style="color: #aaa; font-size: 13px; text-align: center; grid-column: 1 / -1; padding: 12px 0;">Коллекция пока пуста. Карточки можно найти в технической документации.</p>';
    return;
  }

  ownedCards.forEach(card => {
    const el = document.createElement('div');
    el.className = 'shop-item';

    const thumbHtml = card.img
      ? `<div class="shop-item-art rarity-common" style="cursor:pointer;" title="Нажмите, чтобы увеличить"><img src="${card.img}" alt="${card.title}"></div>`
      : `<div class="shop-item-art rarity-common" style="cursor:pointer;" title="Нажмите, чтобы увеличить"><span style="font-size: 26px;">${card.icon}</span></div>`;

    el.innerHTML = `
      <div>
        ${thumbHtml}
        <div class="shop-item-title">${card.title}</div>
        <div class="shop-item-type">Коллекционный экземпляр</div>
      </div>
    `;

    const artEl = el.querySelector('.shop-item-art');
    if (artEl) {
      artEl.addEventListener('click', (e) => {
        e.stopPropagation();
        showCollectionCardModal(card);
      });
    }

    grid.appendChild(el);
  });
}

function renderBlueprintsArchive() {
  const list = document.getElementById('blueprintsArchiveList');
  if (!list || typeof BLUEPRINTS_DB === 'undefined' || typeof TANK_MODULES_DB === 'undefined') return;
  list.innerHTML = '';

  const unlockedList = Array.isArray(gameState.unlockedBlueprints) ? gameState.unlockedBlueprints : [];
  const craftedList = Array.isArray(gameState.craftedItems) ? gameState.craftedItems : [];

  Object.values(BLUEPRINTS_DB).forEach(bp => {
    // Показываем только уже изученные чертежи
    if (!unlockedList.includes(bp.id)) return;

    const mod = TANK_MODULES_DB[bp.moduleId];
    if (!mod) return;

    const craftedCount = craftedList.filter(item =>
      (typeof item === 'object' && item !== null ? item.id === mod.id : item === bp.id)
    ).length;

    const catInfo = (typeof MODULE_CATEGORY_SCHEMA !== 'undefined' && MODULE_CATEGORY_SCHEMA[mod.category])
      ? MODULE_CATEGORY_SCHEMA[mod.category]
      : { title: 'Модуль' };

    const artUrl = typeof getModuleArtUrl === 'function' ? getModuleArtUrl(mod, 'common') : '';
    const iconHtml = artUrl
      ? `<div class="bp-paper-art" title="Нажмите, чтобы посмотреть подробные ТТХ"><img src="${artUrl}" alt="${mod.title}"></div>`
      : `<div class="bp-paper-art" title="Нажмите, чтобы посмотреть подробные ТТХ"><span style="font-size: 26px;">📐</span></div>`;

    const costEntries = Object.entries(mod.craftCost || {});
    let canCraft = true;
    const costStrings = costEntries.map(([resKey, reqAmount]) => {
      const currentAmount = getModuleResourceAmount(resKey);
      if (currentAmount < reqAmount) canCraft = false;
      const resName = getModuleResourceTitle(resKey);
      const colorStyle = currentAmount < reqAmount ? 'style="color: #ff595e;"' : '';
      return `<span ${colorStyle}>${resName}: ${currentAmount}/${reqAmount}</span>`;
    });

    const card = document.createElement('div');
    card.className = 'shop-item';
    card.innerHTML = `
      <div>
        ${iconHtml}
        <div class="shop-item-title">${mod.title}</div>
        <div class="shop-item-type">
          ${catInfo.title} • Собрано: <b>${craftedCount}</b><br>
          ${costStrings.join('<br>')}
        </div>
      </div>
      <button type="button" class="btn-buy" ${canCraft ? '' : 'disabled'}>Собрать</button>
    `;

    // По нажатию на картинку на пергаменте открываем подробные характеристики модуля
    const artEl = card.querySelector('.bp-paper-art');
    if (artEl && typeof showModuleDetailsModal === 'function') {
      artEl.addEventListener('click', (e) => {
        e.stopPropagation();
        showModuleDetailsModal(mod);
      });
    }

    card.querySelector('button').addEventListener('click', () => craftBlueprint(bp.id));
    list.appendChild(card);
  });

  if (list.children.length === 0) {
    list.innerHTML = '<p style="color: #aaa; font-size: 13px; text-align: center; grid-column: 1 / -1; padding: 12px 0;">Изученных чертежей пока нет.</p>';
  }
}
