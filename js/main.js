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
