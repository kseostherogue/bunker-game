document.addEventListener('DOMContentLoaded', () => {
  const welcomeScreen = document.getElementById('welcomeScreen');
  const gameContainer = document.getElementById('gameContainer');
  const startGameBtn = document.getElementById('startGameBtn');
  const resetProgressBtn = document.getElementById('resetProgressBtn');
  if (resetProgressBtn) {
    resetProgressBtn.addEventListener('click', async () => {
      if (!confirm('Точно сбросить весь прогресс, покупки и постройки?')) return;

      clearTimeout(saveTimeout);
      saveTimeout = null;
      isSaveLoaded = false;

      // 1. Очищаем локальную память (и основной сейв, и поле мини-игры)
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(
        typeof MERGE_LOCAL_KEY !== 'undefined' ? MERGE_LOCAL_KEY : 'bunker_merge_board_v1'
      );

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


  // Переход с приветственного экрана в игру только после синхронизации
  if (startGameBtn) {
    startGameBtn.addEventListener('click', () => {
      if (typeof isSaveLoaded === 'undefined' || !isSaveLoaded) {
        if (typeof setEnterGateState === 'function') {
          setEnterGateState('error', '⚠️ Дождитесь завершения синхронизации.');
        }
        return;
      }
      welcomeScreen.classList.remove('active');
      welcomeScreen.classList.add('hidden');
      gameContainer.classList.remove('hidden');
    });
  }

  const retrySyncBtn = document.getElementById('retrySyncBtn');
  if (retrySyncBtn) {
    retrySyncBtn.addEventListener('click', () => {
      if (typeof loadGame === 'function') {
        loadGame();
      }
    });
  }

    const demoModeBtn = document.getElementById('demoModeBtn');
  if (demoModeBtn) {
    demoModeBtn.addEventListener('click', () => {
      if (typeof enterDemoState === 'function') {
        enterDemoState();
      }
      welcomeScreen.classList.remove('active');
      welcomeScreen.classList.add('hidden');
      gameContainer.classList.remove('hidden');

      if (typeof renderBunker === 'function') renderBunker();
      if (typeof renderStorage === 'function') renderStorage();
      if (typeof renderShop === 'function') renderShop();
      if (typeof renderUnlockedGallery === 'function') renderUnlockedGallery();
      if (typeof renderCollection === 'function') renderCollection();
    });
  }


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
