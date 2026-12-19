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
  const perksBtn = document.getElementById('cpuSubPerksBtn');
  const consoleBtn = document.getElementById('cpuSubConsoleBtn');
  const paramsView = document.getElementById('cpuParamsView');
  const perksView = document.getElementById('cpuSubPerks');
  const consoleView = document.getElementById('cpuConsoleView');

  function switchCpuSubtab(activeTab) {
    [paramsBtn, perksBtn, consoleBtn].forEach(b => { if (b) b.classList.remove('active'); });
    [paramsView, perksView, consoleView].forEach(v => { if (v) v.classList.add('hidden'); });

    if (activeTab === 'params') {
      if (paramsBtn) paramsBtn.classList.add('active');
      if (paramsView) paramsView.classList.remove('hidden');
      renderCpuStats();
    } else if (activeTab === 'perks') {
      if (perksBtn) perksBtn.classList.add('active');
      if (perksView) perksView.classList.remove('hidden');
      renderCpuPerks();
    } else if (activeTab === 'console') {
      if (consoleBtn) consoleBtn.classList.add('active');
      if (consoleView) consoleView.classList.remove('hidden');
    }
  }

  if (paramsBtn) paramsBtn.addEventListener('click', () => switchCpuSubtab('params'));
  if (perksBtn) perksBtn.addEventListener('click', () => switchCpuSubtab('perks'));
  if (consoleBtn) consoleBtn.addEventListener('click', () => switchCpuSubtab('console'));

  const resetPerksBtn = document.getElementById('resetPerksBtn');
  if (resetPerksBtn) {
    resetPerksBtn.addEventListener('click', resetAllPerks);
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
function renderCpuPerks() {
  const grid = document.getElementById('cpuPerksGrid');
  const pointsEl = document.getElementById('cpuFreePerkPoints');
  const resetBtn = document.getElementById('resetPerksBtn');
  if (!grid || typeof PERKS_DB === 'undefined') return;

  const freePts = getAvailablePerkPoints();
  const spentPts = getSpentPerkPoints();
  if (pointsEl) pointsEl.textContent = freePts;
  if (resetBtn) {
    resetBtn.disabled = spentPts <= 0;
  }

  grid.innerHTML = '';
  PERKS_DB.forEach(perk => {
    const st = getPerkNextState(perk);
    const canBuy = st.meetsReq && freePts >= st.cost;

    const card = document.createElement('div');
    card.className = 'shop-item';
    card.style.cursor = 'pointer';

    const rClass = st.rank > 0 ? 'rarity-rare' : 'rarity-common';
    card.innerHTML = `
      <div>
        <div class="shop-item-art ${rClass}" style="position: relative;">
          <img src="${perk.icon}" alt="${perk.title}" onerror="this.style.display='none'; this.nextElementSibling.style.display='inline';">
          <span style="display:none; font-size: 26px;">${perk.fallbackEmoji}</span>
          ${st.rank > 0 ? `<span style="position:absolute; bottom:2px; right:4px; font-size:10px; font-weight:800; color:#8ac926; text-shadow:0 1px 2px #000;">Ур.${st.rank}</span>` : ''}
        </div>
        <div class="shop-item-title">${perk.title}</div>
        <div class="shop-item-type">
          Цена: <b style="color:${freePts >= st.cost ? '#8ac926' : '#ff595e'};">${st.cost} очк.</b><br>
          <span style="color:${st.meetsReq ? '#aaa' : '#ff595e'};">${st.reqLabel}</span>
        </div>
      </div>
      <button type="button" class="btn-buy" ${canBuy ? '' : 'disabled'}>Изучить</button>
    `;

    card.addEventListener('click', (e) => {
      if (e.target.tagName === 'BUTTON') return;
      openPerkDetailsModal(perk);
    });

    card.querySelector('button').addEventListener('click', (e) => {
      e.stopPropagation();
      upgradePerk(perk.id);
    });

    grid.appendChild(card);
  });
}

function openPerkDetailsModal(perk) {
  const st = getPerkNextState(perk);
  const freePts = getAvailablePerkPoints();
  const canBuy = st.meetsReq && freePts >= st.cost;
  const rClass = st.rank > 0 ? 'rarity-rare' : 'rarity-common';

  const html = `
    <div style="display: flex; align-items: center; gap: 10px; text-align: left; margin-bottom: 8px;">
      <div class="shop-item-art ${rClass}" style="margin: 0; flex-shrink: 0; cursor: default;">
        <img src="${perk.icon}" alt="${perk.title}" onerror="this.style.display='none'; this.nextElementSibling.style.display='inline';">
        <span style="display:none; font-size: 28px;">${perk.fallbackEmoji}</span>
      </div>
      <div style="flex: 1; min-width: 0;">
        <div style="font-size: 15px; font-weight: 800; color: #ffca3a; line-height: 1.25; margin-bottom: 4px;">${perk.title}</div>
        <div style="font-size: 12px; color: #aaa;">Текущий ранг: <b style="color:#8ac926;">${st.rank}</b></div>
      </div>
    </div>
    <p style="font-size: 12px; color: #ccc; text-align: left; margin-bottom: 8px; line-height: 1.35;">${perk.desc}</p>
    <div style="text-align: left; font-size: 12px; background: rgba(0,0,0,0.28); padding: 6px 10px; border-radius: 8px;">
      <div style="display:flex; justify-content:space-between; padding:2px 0; border-bottom:1px solid rgba(255,255,255,0.06);">
        <span style="color:#bbb;">Эффект:</span><b style="color:#8ac926;">${perk.bonusLabel}</b>
      </div>
      <div style="display:flex; justify-content:space-between; padding:2px 0; border-bottom:1px solid rgba(255,255,255,0.06);">
        <span style="color:#bbb;">Требование:</span><b style="color:${st.meetsReq ? '#fff' : '#ff595e'};">${st.reqLabel}</b>
      </div>
      <div style="display:flex; justify-content:space-between; padding:2px 0;">
        <span style="color:#bbb;">Стоимость:</span><b style="color:${freePts >= st.cost ? '#ffca3a' : '#ff595e'};">${st.cost} очк. (есть: ${freePts})</b>
      </div>
    </div>
  `;

  if (canBuy && typeof showGameConfirm === 'function') {
    showGameConfirm('', '', html, `Применить (${st.cost} очк.)`, 'Закрыть').then(ok => {
      if (ok) upgradePerk(perk.id);
    });
  } else if (typeof showGameAlert === 'function') {
    showGameAlert('', '', html, 'Закрыть');
  }
}


function upgradePerk(perkId) {
  const perk = PERKS_DB.find(p => p.id === perkId);
  if (!perk) return;

  const st = getPerkNextState(perk);
  if (!st.meetsReq || getAvailablePerkPoints() < st.cost) return;

  if (!gameState.perks) gameState.perks = {};
  gameState.perks[perk.id] = st.rank + 1;

  if (typeof perk.applyImmediate === 'function') {
    perk.applyImmediate(gameState);
  }

  saveGame();
  renderCpuPerks();
  if (typeof renderCpuParams === 'function') renderCpuParams();
  if (typeof renderHangar === 'function') renderHangar();
  if (typeof updateUI === 'function') updateUI();
}

async function resetAllPerks() {
  const spent = getSpentPerkPoints();
  if (spent <= 0) return;

  const iso = Number(gameState.resources?.isotope) || 0;
  if (iso < 1) {
    if (typeof showGameAlert === 'function') {
      showGameAlert('☢️', 'Нехватка Y-изотопа', 'Для сброса способностей требуется 1 ☢️ Y-изотоп.');
    }
    return;
  }

  if (typeof showGameConfirm === 'function') {
    const ok = await showGameConfirm(
      '☢️',
      'Забыть все способности?',
      `Потратить <b>1 ☢️ Y-изотоп</b> и вернуть все <b>${spent}</b> вложенных очков навыков?`,
      'Сбросить (1 ☢️)',
      'Отмена'
    );
    if (!ok) return;
  }

  addResource('isotope', -1);
  PERKS_DB.forEach(p => {
    const rank = getPerkRank(p.id);
    if (rank > 0 && typeof p.revertAll === 'function') {
      p.revertAll(gameState, rank);
    }
  });

  gameState.perks = {};
  saveGame();
  renderCpuPerks();
  if (typeof renderCpuParams === 'function') renderCpuParams();
  if (typeof renderHangar === 'function') renderHangar();
  if (typeof updateUI === 'function') updateUI();
}
