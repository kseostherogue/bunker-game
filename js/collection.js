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
