const CPU_PROMO_CODES = {
  showmethemoney: {
    desc: '+5000 💰 кредитов, +1000 ⛽ топлива и +10 ☢️ Y-изотопа',
    apply: () => {
      addResource('credits', 5000);
      addResource('fuel', 1000);
      addResource('isotope', 10);
    }
  },
// В CPU_PROMO_CODES (js/cpu.js):
  1: {
    repeatable: true,
    desc: 'Выданы все существующие модули из базы данных (отладка)',
    apply: () => {
      if (typeof TANK_MODULES_DB === 'undefined') {
        alert('Ошибка: TANK_MODULES_DB не загружена (проверьте js/modules_db.js)');
        return;
      }
      if (!Array.isArray(gameState.craftedItems)) gameState.craftedItems = [];

      Object.values(TANK_MODULES_DB).forEach((mod, idx) => {
        const uid = 'dbg_' + mod.id + '_' + Date.now().toString(36) + idx;
        gameState.craftedItems.push({
          uid: uid,
          id: mod.id,
          rarity: mod.rarity || 'common',
          raids: mod.stats?.maxRaids || 15
        });
      });

      if (typeof renderStorage === 'function') renderStorage();
      if (typeof renderBlueprintsArchive === 'function') renderBlueprintsArchive();
      if (typeof renderHangar === 'function') renderHangar();
    }
  }
};
function renderCpuStats() {
  const box = document.getElementById('cpuStatsContainer');
  if (!box) return;

  const intel = Number(gameState.skills?.intelligence) || 1;
  const speed = Number(gameState.skills?.charisma) || 1;
  const luck = Number(gameState.skills?.luck) || 1;

  const techFailPct = Math.round((0.5 / (1 + intel / 100)) * 100);
  const crateLuckPct = Math.round(50 * (luck / 100));
  const craftBonusPct = Math.round(50 * (intel / 100));

  box.innerHTML = `
    <h3 style="margin-bottom: 10px;">📊 Сводка систем и характеристик</h3>
    <div style="display: flex; flex-direction: column; gap: 8px; font-size: 13px; color: #ddd;">
      <div>🎖 Уровень смотрителя: <b>${gameState.level || 1}</b> (${gameState.xp || 0} / ${(gameState.level || 1) * 100} опыта)</div>
      <div>🧠 Интеллект: <b>${intel}</b> <span style="color:#aaa; font-size:11px;">(провал тех. док.: ${techFailPct}%, бонус редкой сборки: +${craftBonusPct}%)</span></div>
      <div>⚡ Скорость: <b>${speed}</b> <span style="color:#aaa; font-size:11px;">(базовый показатель оперативности)</span></div>
      <div>🍀 Удача: <b>${luck}</b> <span style="color:#aaa; font-size:11px;">(бонус к весу ценных ящиков: +${crateLuckPct}%)</span></div>
      <hr style="border: none; border-top: 1px solid #3a3d4d; margin: 4px 0;">
      <div>⚡ Энергосеть: <b>${typeof getPowerUsed === 'function' ? getPowerUsed() : 0} / ${typeof getPowerMax === 'function' ? getPowerMax() : 5}</b></div>
      <div>📦 Склад: <b>${typeof getStorageUsed === 'function' ? getStorageUsed() : 0} / ${typeof getStorageCapacity === 'function' ? getStorageCapacity() : 10}</b></div>
      <div>🏗 Построено отсеков: <b>${Array.isArray(gameState.bunker) ? gameState.bunker.filter(Boolean).length : 0} / 12</b></div>
    </div>
  `;
}

function submitCpuConsoleCode() {
  const input = document.getElementById('cpuConsoleInput');
  const log = document.getElementById('cpuConsoleLog');
  if (!input || !log) return;

  const code = input.value.replace(/[^a-z0-9]/g, '');
  input.value = '';
  if (!code) return;

  if (!Array.isArray(gameState.usedPromoCodes)) {
    gameState.usedPromoCodes = [];
  }

  const promo = CPU_PROMO_CODES[code];
  if (!promo) {
    log.innerHTML = `<span style="color:#ff595e;">&gt; ОШИБКА: команда «${code}» не распознана.</span>`;
    return;
  }

  if (gameState.usedPromoCodes.includes(code)) {
    log.innerHTML = `<span style="color:#ffca3a;">&gt; ОТКАЗ: код «${code}» уже был активирован ранее.</span>`;
    return;
  }

  promo.apply();
  gameState.usedPromoCodes.push(code);
  saveGame();
  renderCpuStats();

  log.innerHTML = `<span style="color:#8ac926;">&gt; ПРИНЯТО [${code}]: ${promo.desc}</span>`;
  if (typeof showGameAlert === 'function') {
    showGameAlert('🖥️', 'Код активирован', promo.desc);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const paramsBtn = document.getElementById('cpuSubParamsBtn');
  const consoleBtn = document.getElementById('cpuSubConsoleBtn');
  const paramsView = document.getElementById('cpuParamsView');
  const consoleView = document.getElementById('cpuConsoleView');

  if (paramsBtn && consoleBtn && paramsView && consoleView) {
    paramsBtn.addEventListener('click', () => {
      paramsBtn.classList.add('active');
      consoleBtn.classList.remove('active');
      paramsView.classList.remove('hidden');
      consoleView.classList.add('hidden');
      renderCpuStats();
    });

    consoleBtn.addEventListener('click', () => {
      consoleBtn.classList.add('active');
      paramsBtn.classList.remove('active');
      consoleView.classList.remove('hidden');
      paramsView.classList.add('hidden');
    });
  }

  const input = document.getElementById('cpuConsoleInput');
  if (input) {
    // Жёстко оставляем только строчные латинские буквы a-z и цифры 0-9
    input.addEventListener('input', () => {
      const cleaned = input.value.replace(/[^a-z0-9]/g, '');
      if (input.value !== cleaned) {
        input.value = cleaned;
      }
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submitCpuConsoleCode();
      }
    });
  }

  const submitBtn = document.getElementById('cpuConsoleSubmitBtn');
  if (submitBtn) {
    submitBtn.addEventListener('click', submitCpuConsoleCode);
  }

  const cpuTabBtn = document.querySelector('[data-target="tabCpu"]');
  if (cpuTabBtn) {
    cpuTabBtn.addEventListener('click', renderCpuStats);
  }

  // Переключение мастерской раскрасок внутри вкладки "Работа"
  const openColorBtn = document.getElementById('openColoringGameBtn');
  const backColorBtn = document.getElementById('backFromColoringBtn');
  const workMenu = document.getElementById('workMenuView');
  const workColor = document.getElementById('workColoringView');
  const workMerge = document.getElementById('workMergeView');

  if (openColorBtn && workMenu && workColor) {
    openColorBtn.addEventListener('click', () => {
      workMenu.classList.add('hidden');
      if (workMerge) workMerge.classList.add('hidden');
      workColor.classList.remove('hidden');
      if (typeof renderUnlockedGallery === 'function') renderUnlockedGallery();
    });
  }

  if (backColorBtn && workMenu && workColor) {
    backColorBtn.addEventListener('click', () => {
      workColor.classList.add('hidden');
      workMenu.classList.remove('hidden');
    });
  }

  const workTabBtn = document.querySelector('[data-target="tabWork"]');
  if (workTabBtn && workColor) {
    workTabBtn.addEventListener('click', () => {
      workColor.classList.add('hidden');
    });
  }
});
