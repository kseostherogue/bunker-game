document.addEventListener('DOMContentLoaded', async () => {
  await initVK();
  await loadGame();
  
  // Обновляем все экраны после загрузки данных из облака
  if (typeof renderShop === 'function') renderShop();
  if (typeof renderUnlockedGallery === 'function') renderUnlockedGallery();
  if (typeof renderBunker === 'function') renderBunker();
  if (typeof renderCollection === 'function') renderCollection();


  const welcomeScreen = document.getElementById('welcomeScreen');
  const gameContainer = document.getElementById('gameContainer');
  const startGameBtn = document.getElementById('startGameBtn');
  const resetProgressBtn = document.getElementById('resetProgressBtn');
  if (resetProgressBtn) {
    resetProgressBtn.addEventListener('click', async () => {
      if (!confirm('Точно сбросить весь прогресс, покупки и постройки?')) return;

      // 1. Очищаем локальную память
      localStorage.removeItem(STORAGE_KEY);

      // 2. Очищаем облако ВК (если запущено в ВК)
      if (typeof isVKEnvironment !== 'undefined' && isVKEnvironment && typeof vkBridge !== 'undefined') {
        try {
          await vkBridge.send('VKWebAppStorageSet', {
            key: STORAGE_KEY,
            value: ''
          });
        } catch (e) {
          console.error('Ошибка очистки VK Storage:', e);
        }
      }

      // 3. Перезагружаем игру
      location.reload();
    });
  }

  // Переход с приветственного экрана в игру
  startGameBtn.addEventListener('click', () => {
    welcomeScreen.classList.add('hidden');
    gameContainer.classList.remove('hidden');
  });

  // Переключение вкладок внизу экрана (База / Раскраска / Коллекция)
  const navButtons = document.querySelectorAll('.nav-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  navButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      // Снимаем активность со всех кнопок и вкладок
      navButtons.forEach(b => b.classList.remove('active'));
      tabContents.forEach(t => t.classList.remove('active'));

      // Активируем выбранную вкладку
      btn.classList.add('active');
      const targetId = btn.getAttribute('data-target');
      document.getElementById(targetId).classList.add('active');
    });
  });
});
