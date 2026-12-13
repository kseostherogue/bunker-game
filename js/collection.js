// База всех коллекционных карточек (ID совпадают с магазином)
const CARDS_DB = [
  {
    id: 'card_reactor',
    title: 'Ядерный реактор',
    icon: '⚛️',
    desc: 'Сердце энергетической системы глубокого залегания.'
  },
  {
    id: 'card_suit',
    title: 'Скафандр МК-2',
    icon: '🧑‍🚀',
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
  const archiveBtn = document.querySelector('[data-target="tabCollection"]');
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
function renderBlueprintsArchive() {
  const list = document.getElementById('blueprintsArchiveList');
  if (!list || typeof BLUEPRINTS_DB === 'undefined') return;
  list.innerHTML = '';

  const unlockedList = Array.isArray(gameState.unlockedBlueprints) ? gameState.unlockedBlueprints : [];
  const craftedList = Array.isArray(gameState.craftedItems) ? gameState.craftedItems : [];

  Object.values(BLUEPRINTS_DB).forEach(bp => {
    const isUnlocked = unlockedList.includes(bp.id);
    const craftedCount = craftedList.filter(id => id === bp.id).length;

    const card = document.createElement('div');
    card.className = 'bp-card' + (isUnlocked ? '' : ' locked');

    if (!isUnlocked) {
      card.innerHTML = `
        <div class="bp-header">
          <span class="bp-title">🔒 Неизвестный чертеж</span>
        </div>
        <div class="bp-desc">Найдите или купите этот чертеж, чтобы изучить характеристики.</div>
      `;
      list.appendChild(card);
      return;
    }

    // Формируем список требуемых ресурсов для сборки
    const costEntries = Object.entries(bp.craftCost || {});
    let canCraft = true;
    const costStrings = costEntries.map(([resKey, reqAmount]) => {
      const currentAmount = (gameState.items && gameState.items[resKey]) ? gameState.items[resKey] : 0;
      if (currentAmount < reqAmount) canCraft = false;
      const resName = (typeof RESOURCE_NAMES !== 'undefined' && RESOURCE_NAMES[resKey]) ? RESOURCE_NAMES[resKey] : resKey;
      return `${resName}: ${currentAmount}/${reqAmount}`;
    });

    card.innerHTML = `
      <div class="bp-header">
        <span class="bp-title">${bp.icon} ${bp.title}</span>
        <span class="bp-crafted-badge">Собрано: ${craftedCount} шт.</span>
      </div>
      <div class="bp-desc">${bp.desc}</div>
      
      <div class="bp-stats-grid">
        <div>🎯 Калибр: <b>${bp.stats.caliber}</b></div>
        <div>📐 Точность: <b>${bp.stats.accuracy}%</b></div>
        <div>🛡 Надежн.: <b>${bp.stats.reliability}%</b></div>
      </div>

      <div class="bp-meta">
        <div>💣 Снаряды: <b>${bp.ammoTypes.join(', ')}</b></div>
        <div>🔧 Обслуживание: <b>${bp.maintenanceCost} 💰</b></div>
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

function craftBlueprint(bpId) {
  const bp = BLUEPRINTS_DB[bpId];
  if (!bp) return;

  // Проверяем наличие всех ресурсов на складе
  for (const [resKey, reqAmount] of Object.entries(bp.craftCost || {})) {
    const currentAmount = (gameState.items && gameState.items[resKey]) ? gameState.items[resKey] : 0;
    if (currentAmount < reqAmount) {
      alert('Недостаточно ресурсов на складе для сборки!');
      return;
    }
  }

  // Списываем ресурсы со склада
  for (const [resKey, reqAmount] of Object.entries(bp.craftCost || {})) {
    addItem(resKey, -reqAmount);
  }

  // Добавляем собранное изделие в список
  if (!Array.isArray(gameState.craftedItems)) gameState.craftedItems = [];
  gameState.craftedItems.push(bp.id);

  saveGame();
  renderBlueprintsArchive();
  alert(`Успешно собрано: ${bp.title}!`);
}
