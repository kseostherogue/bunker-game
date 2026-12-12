// Каталог товаров в магазине
const SHOP_CATALOG = [
  { id: 'pic_cat', type: 'picture', title: 'Кот-сталкер', icon: '🐱', price: 80 },
  { id: 'pic_rocket', type: 'picture', title: 'Ракета "Заря"', icon: '🚀', price: 150 },
  { id: 'pic_rocket', type: 'picture', title: 'Танкю Есть!"', icon: '🚀', price: 150 },
  { id: 'card_reactor', type: 'card', title: 'Карточка: Ядерный реактор', icon: '⚛️', price: 120 },
  { id: 'card_suit', type: 'card', title: 'Карточка: Скафандр МК-2', icon: '🧑‍🚀', price: 200 }
];

const AD_COOLDOWN_MS = 60 * 60 * 1000; // 1 час в миллисекундах

document.addEventListener('DOMContentLoaded', () => {
  renderShop();
  initWorkTimer();
});

// Отрисовка товаров магазина
function renderShop() {
  const container = document.getElementById('shopContainer');
  if (!container) return;
  container.innerHTML = '';

  SHOP_CATALOG.forEach(item => {
    const isOwned = item.type === 'picture'
      ? gameState.unlockedPictures.includes(item.id)
      : gameState.collection.includes(item.id);

    const card = document.createElement('div');
    card.className = 'shop-item';
    card.innerHTML = `
      <div>
        <div class="shop-item-icon">${item.icon}</div>
        <div class="shop-item-title">${item.title}</div>
        <div class="shop-item-type">${item.type === 'picture' ? 'Раскраска' : 'Карточка'}</div>
      </div>
      <button class="btn-buy" ${isOwned ? 'disabled' : ''}>
        ${isOwned ? 'Куплено ✓' : `Купить (${item.price} 💰)`}
      </button>
    `;

    const buyBtn = card.querySelector('.btn-buy');
    buyBtn.addEventListener('click', () => buyItem(item));

    container.appendChild(card);
  });
}

// Логика покупки
function buyItem(item) {
  if (gameState.resources.credits < item.price) {
    alert('Недостаточно кредитов! Выполните задание на вкладке «Работа» или раскрасьте картинку.');
    return;
  }

  // Списываем кредиты
  addResource('credits', -item.price);

  // Выдаем предмет
  if (item.type === 'picture') {
    if (!gameState.unlockedPictures.includes(item.id)) {
      gameState.unlockedPictures.push(item.id);
    }
  } else {
    if (!gameState.collection.includes(item.id)) {
      gameState.collection.push(item.id);
    }
  }

  // Сохраняем прогресс и обновляем экраны магазина и раскрасок
  saveGame();
  renderShop();
  if (typeof renderUnlockedGallery === 'function') {
    renderUnlockedGallery();
  }
  if (typeof renderCollection === 'function') {
    renderCollection();
  }

}


// Логика вкладки "Работа" и таймера раз в час
function initWorkTimer() {
  const watchAdBtn = document.getElementById('watchAdBtn');
  const timerText = document.getElementById('workTimerText');
  if (!watchAdBtn) return;

  function updateTimerUI() {
    const now = Date.now();
    const passed = now - (gameState.lastAdWatchTime || 0);
    const remaining = AD_COOLDOWN_MS - passed;

    if (remaining <= 0) {
      watchAdBtn.disabled = false;
      watchAdBtn.textContent = 'Смотреть рекламу (+100 💰)';
      timerText.textContent = 'Задание готово к выполнению!';
    } else {
      watchAdBtn.disabled = true;
      watchAdBtn.textContent = 'Перерыв...';
      const minutes = Math.floor(remaining / 60000);
      const seconds = Math.floor((remaining % 60000) / 1000);
      timerText.textContent = `Следующая смена через: ${minutes} мин. ${seconds} сек.`;
    }
  }

  watchAdBtn.addEventListener('click', async () => {
    watchAdBtn.disabled = true;
    watchAdBtn.textContent = 'Загрузка рекламы...';

    const watched = await showRewardedAd();
    if (watched) {
      gameState.lastAdWatchTime = Date.now();
      addResource('credits', 100);
      addXp(30);
      saveGame();
      alert('Награда за смену получена: +100 💰 и +30 🎖 опыта!');
    }
    updateTimerUI();
  });


  updateTimerUI();
  setInterval(updateTimerUI, 1000);
}
