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
      if (typeof updateUnifiedTopHeader === 'function') updateUnifiedTopHeader();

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
function formatHeaderNum(num) {
  const n = Math.floor(Number(num) || 0);
  if (n < 1000) return String(n);

  const units = [
    { val: 1e12, suffix: 'т' },
    { val: 1e9,  suffix: 'млрд' },
    { val: 1e6,  suffix: 'м' },
    { val: 1e3,  suffix: 'к' }
  ];

  for (const u of units) {
    if (n >= u.val) {
      const scaled = n / u.val;
      // До 100 показываем один знак после запятой (если не .0), дальше — целое
      const formatted = scaled < 100
        ? (Math.floor(scaled * 10) / 10).toString().replace(/\.0$/, '')
        : Math.floor(scaled).toString();
      return `${formatted}${u.suffix}`;
    }
  }
  return String(n);
}

function calcTotalFreeSkillPoints() {
  if (typeof getFreeSkillPoints === 'function') {
    return Math.max(0, Number(getFreeSkillPoints()) || 0);
  }
  const lvl = Math.max(1, Number(gameState?.level) || 1);
  const totalEarned = lvl - 1;

  const s = gameState?.skills || {};
  const spentInSkills =
    Math.max(0, (Number(s.intelligence) || 1) - 1) +
    Math.max(0, (Number(s.charisma) || 1) - 1) +
    Math.max(0, (Number(s.luck) || 1) - 1);

  const spentInPerks = Object.values(gameState?.perks || {}).reduce(
    (sum, v) => sum + Math.max(0, Number(v) || 0),
    0
  );

  return Math.max(0, totalEarned - spentInSkills - spentInPerks);
}

function updateUnifiedTopHeader() {
  if (typeof gameState === 'undefined') return;

  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  const curLevel = Math.max(1, Number(gameState.level) || 1);
  setTxt('hdrLevelVal', curLevel);
  setTxt('hdrCreditsVal', formatHeaderNum(gameState.resources?.credits));
  setTxt('hdrFuelVal', formatHeaderNum(gameState.resources?.fuel));
  setTxt('hdrIsotopeVal', formatHeaderNum(gameState.resources?.isotope));

  const maxPower = typeof getPowerCapacity === 'function' ? getPowerCapacity() : 5;
  const freePower = typeof getPowerUsed === 'function'
    ? Math.max(0, maxPower - getPowerUsed())
    : maxPower;
  setTxt('hdrEnergyVal', `${formatHeaderNum(freePower)}/${formatHeaderNum(maxPower)}`);

  const usedStorage = typeof getStorageUsed === 'function' ? getStorageUsed() : 0;
  const capStorage = typeof getStorageCapacity === 'function' ? getStorageCapacity() : 10;
  const storageEl = document.getElementById('hdrStorageVal');
  if (storageEl) {
    storageEl.textContent = `${formatHeaderNum(usedStorage)}/${formatHeaderNum(capStorage)}`;
    storageEl.style.color = usedStorage > capStorage ? '#ff595e' : '';
  }

  setTxt('hdrIntVal', formatHeaderNum(gameState.skills?.intelligence || 1));
  setTxt('hdrSpdVal', formatHeaderNum(gameState.skills?.charisma || 1));
  setTxt('hdrLuckVal', formatHeaderNum(gameState.skills?.luck || 1));

  // Свободные очки параметров/способностей на значке у банки с мозгом
  const perkBadge = document.getElementById('hdrPerkBadge');
  const freePoints = calcTotalFreeSkillPoints();

  if (perkBadge) {
    if (freePoints > 0) {
      perkBadge.textContent = formatHeaderNum(freePoints);
      perkBadge.title = `Свободные очки параметров и способностей: ${freePoints}`;
      perkBadge.classList.remove('hidden');
    } else {
      perkBadge.classList.add('hidden');
    }
  }
}


// ===== ЕДИНАЯ ВЕРХНЯЯ ПАНЕЛЬ (ХЕДЕР) =====
let topIconsTotal = 8;
let topIconsVertical = true;
let topBrainTotal = 5;
let topBrainVertical = false;
let topBrainTimer = null;

function setBrainSpriteFrame(frameIdx) {
  const spriteEl = document.getElementById('topBrainSprite');
  if (!spriteEl) return;
  const total = Math.max(1, topBrainTotal);
  const clamped = Math.min(total - 1, Math.max(0, frameIdx));
  const pct = total > 1 ? (clamped * 100) / (total - 1) : 0;

  if (topBrainVertical) {
    spriteEl.style.backgroundSize = `100% ${total * 100}%`;
    spriteEl.style.backgroundPosition = `0% ${pct}%`;
  } else {
    spriteEl.style.backgroundSize = `${total * 100}% 100%`;
    spriteEl.style.backgroundPosition = `${pct}% 0%`;
  }
}

function applyTopHeaderSprites() {
  const headerEl = document.getElementById('unifiedTopHeader');
  if (headerEl) {
    headerEl.style.backgroundImage = "url('img/t_line.png')";
    headerEl.style.backgroundRepeat = 'repeat-x';
    headerEl.style.backgroundPosition = 'left bottom';
    headerEl.style.backgroundSize = 'auto 7px';
  }

  const brainSprite = document.getElementById('topBrainSprite');
  if (brainSprite) {
    brainSprite.style.backgroundImage = "url('img/t_mozg.png')";
    brainSprite.style.backgroundRepeat = 'no-repeat';
    setBrainSpriteFrame(0);
  }

  const perkBadge = document.getElementById('hdrPerkBadge');
  if (perkBadge) {
    perkBadge.style.backgroundImage = "url('img/t_perk.png')";
  }

  const icons = document.querySelectorAll('.top-sprite-icon[data-top-icon]');
  const total = Math.max(1, topIconsTotal);
  icons.forEach(el => {
    const idx = Number(el.dataset.topIcon) || 0;
    const pct = total > 1 ? (idx * 100) / (total - 1) : 0;
    el.style.width = '16px';
    el.style.height = '16px';
    el.style.minWidth = '16px';
    el.style.minHeight = '16px';
    el.style.flexShrink = '0';
    el.style.display = 'inline-block';
    el.style.backgroundImage = "url('img/top_icons.png')";
    if (topIconsVertical) {
      el.style.backgroundSize = `100% ${total * 100}%`;
      el.style.backgroundPosition = `0% ${pct}%`;
    } else {
      el.style.backgroundSize = `${total * 100}% 100%`;
      el.style.backgroundPosition = `${pct}% 0%`;
    }
  });
}

(function initTopHeaderImages() {
  const iconsImg = new Image();
  iconsImg.onload = () => {
    if (iconsImg.naturalWidth > 0 && iconsImg.naturalHeight > 0) {
      if (iconsImg.naturalHeight >= iconsImg.naturalWidth) {
        topIconsVertical = true;
        topIconsTotal = Math.max(1, Math.round(iconsImg.naturalHeight / iconsImg.naturalWidth));
      } else {
        topIconsVertical = false;
        topIconsTotal = Math.max(1, Math.round(iconsImg.naturalWidth / iconsImg.naturalHeight));
      }
      applyTopHeaderSprites();
    }
  };
  iconsImg.src = 'img/top_icons.png';

  const brainImg = new Image();
  brainImg.onload = () => {
    if (brainImg.naturalWidth > 0 && brainImg.naturalHeight > 0) {
      if (brainImg.naturalHeight > brainImg.naturalWidth) {
        topBrainVertical = true;
        topBrainTotal = Math.max(1, Math.round(brainImg.naturalHeight / brainImg.naturalWidth));
      } else {
        topBrainVertical = false;
        topBrainTotal = Math.max(1, Math.round(brainImg.naturalWidth / brainImg.naturalHeight));
      }
      setBrainSpriteFrame(0);
    }
  };
  brainImg.src = 'img/t_mozg.png';
})();

function scheduleTopBrainAnim() {
  clearTimeout(topBrainTimer);
  const delay = 2200 + Math.floor(Math.random() * 2800);

  topBrainTimer = setTimeout(() => {
    const spriteEl = document.getElementById('topBrainSprite');
    if (!spriteEl) {
      scheduleTopBrainAnim();
      return;
    }

    const isBlink = Math.random() < 0.55;
    const sequence = isBlink
      ? [{ frame: 3, ms: 55 }, { frame: 4, ms: 85 }, { frame: 3, ms: 55 }, { frame: 0, ms: 0 }]
      : [{ frame: Math.random() < 0.5 ? 1 : 2, ms: 550 + Math.floor(Math.random() * 450) }, { frame: 0, ms: 0 }];

    const playStep = (idx) => {
      if (idx >= sequence.length) {
        scheduleTopBrainAnim();
        return;
      }
      setBrainSpriteFrame(sequence[idx].frame);
      if (sequence[idx].ms > 0) {
        setTimeout(() => playStep(idx + 1), sequence[idx].ms);
      } else {
        scheduleTopBrainAnim();
      }
    };

    playStep(0);
  }, delay);
}

function openCpuSubtabFromHeader(subtabType) {
  // 1. Закрываем оверлеи вылазки/боя, если открыты
  ['raidOverlay', 'expeditionScreen', 'sectorScreen', 'battleScreen'].forEach(scrId => {
    const scr = document.getElementById(scrId);
    if (scr && !scr.classList.contains('hidden')) {
      scr.classList.add('hidden');
    }
  });

  // 2. Находим вкладку ЦПУ по заголовку внутри неё (работает при любом ID вкладки)
  let cpuTab = null;
  document.querySelectorAll('.tab-content').forEach(tab => {
    if ((tab.textContent || '').includes('Центральный пункт управления')) {
      cpuTab = tab;
    }
  });

  if (!cpuTab) return;

  // 3. Переключаем активную вкладку и подсветку кнопки в нижнем меню
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  cpuTab.classList.add('active');
  cpuTab.classList.remove('hidden');

  document.querySelectorAll('.nav-btn').forEach(btn => {
    const isCpu = btn.getAttribute('data-target') === cpuTab.id ||
                  (btn.textContent || '').includes('ЦПУ');
    btn.classList.toggle('active', isCpu);
  });

  // 4. Нажимаем нужную подвкладку внутри ЦПУ («Параметры» или «Способности»)
  const targetWord = subtabType === 'params' ? 'параметры' : 'способности';
  const subBtns = cpuTab.querySelectorAll('button');
  for (const btn of subBtns) {
    if ((btn.textContent || '').toLowerCase().includes(targetWord)) {
      btn.click();
      break;
    }
  }
}

document.addEventListener('click', (e) => {
  if (e.target.closest('#hdrPerkBadge')) {
    e.preventDefault();
    e.stopPropagation();
    openCpuSubtabFromHeader('perks');
    return;
  }

  if (e.target.closest('#topBrainWidget')) {
    e.preventDefault();
    e.stopPropagation();
    openCpuSubtabFromHeader('params');
  }
}, true);

document.addEventListener('DOMContentLoaded', () => {
  applyTopHeaderSprites();
  scheduleTopBrainAnim();
  if (typeof updateUnifiedTopHeader === 'function') {
    updateUnifiedTopHeader();
  }
});
