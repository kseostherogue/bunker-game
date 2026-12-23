const TANK_MAIN_SLOTS = Array.of(
  { key: 'chassis',   title: 'Ходовая',           icon: '⛓️', group: 'Внешние узлы' },
  { key: 'hull',      title: 'Корпус',            icon: '🛡️', group: 'Внешние узлы' },
  { key: 'turret',    title: 'Башня',             icon: '🪖', group: 'Внешние узлы' },
  { key: 'gun',       title: 'Орудие',            icon: '🔫', group: 'Внешние узлы' },
  { key: 'engine',    title: 'Двигатель',         icon: '⚙️', group: 'Внутренние узлы' },
  { key: 'battery',   title: 'Аккумулятор',       icon: '🔋', group: 'Внутренние узлы' },
  { key: 'brainCase', title: 'Ёмкость для мозга', icon: '🧠', group: 'Внутренние узлы' }
);

const BRAIN_EYE_SPRITE = {
  url: 'img/tank_parts/brain_eye.png',
  frameCount: 5,
  pivot: { x: 16, y: 31 } // Середина ширины (32 / 2 = 16) и низ кадра (32 - 1 = 31)
};


let eyeFrameIndex = 0;
let eyeAnimTimer = null;
let lastRenderedEquipped = null;

function getCraftedModuleByUid(uid) {
  if (!uid || !Array.isArray(gameState.craftedItems)) return null;
  const entry = gameState.craftedItems.find(item => typeof item === 'object' && item.uid === uid);
  if (!entry) return null;
  const inst = typeof getInstanceModuleData === 'function'
    ? getInstanceModuleData(entry.id, entry.rarity)
    : null;
  return inst ? { ...inst, uid: entry.uid, raids: entry.raids } : null;
}

function renderHangar() {
  const slotsGrid = document.getElementById('hangarSlotsGrid');
  const statsBox = document.getElementById('hangarStatsSummary');
  const weightEl = document.getElementById('hangarWeightStatus');
  if (!slotsGrid || !statsBox) return;

  const onExpedition = typeof isTankOnExpedition === 'function' && isTankOnExpedition();

  if (!gameState.tank) {
    gameState.tank = {
      chassis: null, hull: null, turret: null, gun: null,
      engine: null, battery: null, brainCase: null,
      external: [], internal: []
    };
  }
  const equipped = {};
  TANK_MAIN_SLOTS.forEach(s => {
    equipped[s.key] = getCraftedModuleByUid(gameState.tank[s.key]);
  });

  const isBrainPowered = Boolean(equipped.brainCase && equipped.battery);
  lastRenderedEquipped = { ...equipped, _brainPowered: isBrainPowered };

  const combatStats = getPlayerTankCombatStats();
  const isOverweight = combatStats.isOverweight;

  const hpBonusNote = combatStats.totalHpBonusPct > 0
    ? ` <span style="color:#8ac926; font-size:11px;">(+${combatStats.totalHpBonusPct}%)</span>`
    : '';
  const armorBonusNote = combatStats.totalArmorBonusPct > 0
    ? ` <span style="color:#8ac926; font-size:11px;">(+${combatStats.totalArmorBonusPct}%)</span>`
    : '';
  if (weightEl) {
    weightEl.textContent = `Масса: ${combatStats.totalMass.toFixed(2)} / ${combatStats.loadCapacity.toFixed(1)} т`;
    weightEl.style.color = isOverweight ? '#ff595e' : '#8ac926';
  }
  let autoBar = document.getElementById('hangarAutoActionsBar');
  if (!autoBar && statsBox.parentNode) {
    autoBar = document.createElement('div');
    autoBar.id = 'hangarAutoActionsBar';
    autoBar.style.cssText = 'display:flex; gap:6px; margin-bottom:8px; flex-shrink:0;';
    autoBar.innerHTML = `
      <button type="button" id="btnHangarAutoBuild" class="btn-buy" style="flex:1; padding:6px 8px; font-size:12px;">⚡ Автосбор</button>
      <button type="button" id="btnHangarRepairAll" class="btn-buy" style="flex:1; padding:6px 8px; font-size:12px; background:#3a86ff;">🔧 Починить всё</button>
      <button type="button" id="btnHangarDisassemble" class="btn-small" style="flex:1; padding:6px 8px; font-size:12px;">🗑️ Разобрать</button>
    `;
    statsBox.parentNode.insertBefore(autoBar, statsBox);
    autoBar.querySelector('#btnHangarAutoBuild').addEventListener('click', autoAssembleTank);
    autoBar.querySelector('#btnHangarRepairAll').addEventListener('click', () => {
      if (typeof openRepairAllModal === 'function') openRepairAllModal();
    });
    autoBar.querySelector('#btnHangarDisassemble').addEventListener('click', disassembleTank);
  }

  if (autoBar) {
    autoBar.querySelectorAll('button').forEach(b => { b.disabled = onExpedition; });
  }

  let brainStatusHtml = '<span style="color:#aaa;">Не установлена</span>';
  if (equipped.brainCase) {
    brainStatusHtml = isBrainPowered
      ? '<span style="color:#8ac926;">ON</span>'
      : '<span style="color:#ff595e;">OFF</span>';
      // ? '<span style="color:#8ac926;">Активна (глаз следит)</span>'
      // : '<span style="color:#ff595e;">Нет аккумулятора!</span>';
  }
  const speedText = !equipped.chassis || !equipped.engine
    ? '0 км/ч'
    : (isOverweight
      ? `${combatStats.finalSpeedKmh} км/ч (Перегруз!)`
      : `${combatStats.finalSpeedKmh} км/ч (${combatStats.finalSpeedMs} м/с)`);

  const finalReload = combatStats.weapons.length > 0 ? `${combatStats.reloadTime.toFixed(2)} с` : '—';

  statsBox.innerHTML = `
    <div>❤️ <b>${combatStats.maxHp} ОЗ</b>${hpBonusNote}</div>
    <div>⚖️ <b>${combatStats.totalMass} т</b></div>
    <div>🏋️ <b>${combatStats.loadCapacity} т</b></div>
    <div>🛡️ <b>${combatStats.finalArmor} мм</b>${armorBonusNote}</div>
    <div>⚡ <b>${speedText}</b></div>
    <div>💥 <b>${combatStats.damageLabel} / ${combatStats.penetration} мм</b></div>
    <div>⏱ <b>${finalReload}</b></div>
    <div>🎯 <b>${combatStats.totalAccuracy}% / ${combatStats.totalCritChance}%</b></div>
    <div>👁️ <b>${brainStatusHtml}</b></div>
    <div>🎒 <b>${combatStats.lootCapacity} т</b></div>
  `;
  // statsBox.innerHTML = `
  //   <div>❤️ Прочность: <b>${combatStats.maxHp} ОЗ</b>${hpBonusNote}</div>
  //   <div>⚖️ Масса: <b>${combatStats.totalMass} т</b></div>
  //   <div>🏋️ Грузопод.: <b>${combatStats.loadCapacity} т</b></div>
  //   <div>🛡️ Броня: <b>${combatStats.finalArmor} мм</b>${armorBonusNote}</div>
  //   <div>⚡ Скорость: <b>${speedText}</b></div>
  //   <div>💥 Урон / Проб.: <b>${combatStats.damageLabel} / ${combatStats.penetration} мм</b></div>
  //   <div>⏱ Перезарядка: <b>${finalReload}</b></div>
  //   <div>🎯 Точность / Крит: <b>${combatStats.totalAccuracy}% / ${combatStats.totalCritChance}%</b></div>
  //   <div>👁️ Биокапсула: <b>${brainStatusHtml}</b></div>
  //   <div>🎒 Трюм (лут): <b>${combatStats.lootCapacity} т</b></div>
  // `;
  slotsGrid.innerHTML = '';
  TANK_MAIN_SLOTS.forEach(slotMeta => {
    const mod = equipped[slotMeta.key];
    const card = document.createElement('div');
    card.className = 'shop-item';

    if (mod) {
      const rInfo = mod.rarityInfo || { id: 'common', title: 'Обычный', color: '#e0e0e0' };
      const rColor = rInfo.color;
      const artUrl = typeof getModuleArtUrl === 'function' ? getModuleArtUrl(mod, mod.rarity) : '';
      const rClass = `rarity-${rInfo.id || 'common'}`;
      const baseFallback = mod.art?.base || '';
      const iconHtml = artUrl
        ? `<div class="shop-item-art ${rClass}" style="cursor:pointer;" title="Нажмите, чтобы посмотреть характеристики"><img src="${artUrl}" onerror="if('${baseFallback}'){this.onerror=null;this.src='${baseFallback}';}" alt="${mod.title}"></div>`
        : `<div class="shop-item-art ${rClass}" style="cursor:pointer;" title="Нажмите, чтобы посмотреть характеристики"><span style="font-size: 26px;">⚙️</span></div>`;

      let extraNote = '';
      if (slotMeta.key === 'brainCase' && !isBrainPowered) {
        extraNote = `<br><span style="color:#ff595e;">⚠️ Нужен аккумулятор</span>`;
      } else if (slotMeta.key === 'turret' && mod.stats?.maxCaliber) {
        extraNote = `<br>Макс. калибр: <b>${mod.stats.maxCaliber} мм</b>`;
      } else if (slotMeta.key === 'gun' && mod.stats?.caliber) {
        extraNote = `<br>Калибр: <b>${mod.stats.caliber} мм</b>`;
      }
      card.innerHTML = `
        <div>
          ${iconHtml}
          <div class="shop-item-title" style="color: ${rColor};">${mod.title}</div>
          <div class="shop-item-type">
            ${mod.rarityInfo?.title || ''} • Вес: <b>${mod.stats.mass} т</b><br>
            Состояние: <b>${mod.raids}/${mod.stats.maxRaids}</b> рейд.${extraNote}
          </div>
        </div>
        <button type="button" class="btn-small">Снять на склад</button>
      `;
      card.querySelector('button').addEventListener('click', () => unequipTankModule(slotMeta.key));
      const artEl = card.querySelector('.shop-item-art');
      if (artEl && typeof showModuleDetailsModal === 'function') {
        artEl.addEventListener('click', (e) => {
          e.stopPropagation();
          showModuleDetailsModal(mod, mod.raids);
        });
      }
    } else {
      card.innerHTML = `
        <div>
          <div class="shop-item-icon" style="opacity: 0.4;">${slotMeta.icon}</div>
          <div class="shop-item-title">${slotMeta.title}</div>
          <div class="shop-item-type">${slotMeta.group} • Пусто</div>
        </div>
        <button type="button" class="btn-buy">Установить</button>
      `;
      card.querySelector('button').addEventListener('click', () => openEquipModuleModal(slotMeta.key, slotMeta.title));
    }
    slotsGrid.appendChild(card);
    
    // Если у корпуса есть гнездо под курсовое орудие (hullMaxCaliber) — выводим его слот
    if (slotMeta.key === 'hull' && mod && mod.stats?.hullMaxCaliber) {
      const hullGun = getCraftedModuleByUid(gameState.tank?.hullGun);
      const hgCard = document.createElement('div');
      hgCard.className = 'shop-item';

      if (hullGun) {
        const gInfo = hullGun.rarityInfo || { id: 'common', title: 'Обычный', color: '#e0e0e0' };
        const gArtUrl = typeof getModuleArtUrl === 'function' ? getModuleArtUrl(hullGun, hullGun.rarity) : '';
        const isBroken = (Number(hullGun.raids) || 0) <= 0;
        const gIcon = gArtUrl
          ? `<div class="shop-item-art rarity-${gInfo.id}${isBroken ? ' is-broken-mod' : ''}" style="cursor:pointer;"><img src="${gArtUrl}" alt="${hullGun.title}"></div>`
          : `<div class="shop-item-art rarity-${gInfo.id}${isBroken ? ' is-broken-mod' : ''}" style="cursor:pointer;"><span style="font-size: 26px;">🔫</span></div>`;

        hgCard.innerHTML = `
          <div>
            ${gIcon}
            <div class="shop-item-title" style="color: ${gInfo.color};">${hullGun.title}</div>
            <div class="shop-item-type">
              Курсовое (Корпус) • Калибр: <b>${hullGun.stats.caliber} мм</b><br>
              Вес: <b>${hullGun.stats.mass} т</b> • ${isBroken ? '<span style="color:#ff595e; font-weight:800;">💥 СЛОМАН</span>' : `Ресурс: <b>${hullGun.raids}/${hullGun.stats.maxRaids}</b>`}
            </div>
          </div>
          <button type="button" class="btn-small">Снять на склад</button>
        `;
        hgCard.querySelector('button').addEventListener('click', unequipHullGun);
        const gArtEl = hgCard.querySelector('.shop-item-art');
        if (gArtEl && typeof showModuleDetailsModal === 'function') {
          gArtEl.addEventListener('click', (e) => {
            e.stopPropagation();
            showModuleDetailsModal(hullGun, hullGun.raids);
          });
        }
      } else {
        hgCard.innerHTML = `
          <div>
            <div class="shop-item-icon" style="opacity: 0.4;">🔫</div>
            <div class="shop-item-title">Курсовое орудие</div>
            <div class="shop-item-type">В корпус • Макс. калибр: <b>${mod.stats.hullMaxCaliber} мм</b></div>
          </div>
          <button type="button" class="btn-buy">Установить</button>
        `;
        hgCard.querySelector('button').addEventListener('click', () => openEquipHullGunModal(mod));
      }

      slotsGrid.appendChild(hgCard);
    }

  });
    // Динамические слоты навесного оборудования (зависит от freeSlots корпуса и башни)
  if (!Array.isArray(gameState.tank.hullExternal)) gameState.tank.hullExternal = [];
  if (!Array.isArray(gameState.tank.turretExternal)) gameState.tank.turretExternal = [];

  const externalGroups = [
    { target: 'hull',   label: 'Навесное (Корпус)', slotsCount: equipped.hull?.art?.externalSlots?.length || 0,   arrKey: 'hullExternal' },
    { target: 'turret', label: 'Навесное (Башня)',  slotsCount: equipped.turret?.art?.externalSlots?.length || 0, arrKey: 'turretExternal' }
  ];
  externalGroups.forEach(grp => {
    for (let i = 0; i < grp.slotsCount; i++) {
      const uid = gameState.tank[grp.arrKey][i] || null;
      const extMod = getCraftedModuleByUid(uid);
      const card = document.createElement('div');
      card.className = 'shop-item';

      if (extMod) {
        const rInfo = extMod.rarityInfo || { id: 'common', title: 'Обычный', color: '#e0e0e0' };
        const artUrl = typeof getModuleArtUrl === 'function' ? getModuleArtUrl(extMod, extMod.rarity) : '';
        const rClass = `rarity-${rInfo.id || 'common'}`;
        const iconHtml = artUrl
          ? `<div class="shop-item-art ${rClass}" style="cursor:pointer;" title="Нажмите, чтобы посмотреть характеристики"><img src="${artUrl}" alt="${extMod.title}"></div>`
          : `<div class="shop-item-art ${rClass}" style="cursor:pointer;" title="Нажмите, чтобы посмотреть характеристики"><span style="font-size: 26px;">📦</span></div>`;

        card.innerHTML = `
          <div>
            ${iconHtml}
            <div class="shop-item-title" style="color: ${rInfo.color};">${extMod.title}</div>
            <div class="shop-item-type">
              ${grp.label} #${i + 1} • Вес: <b>${extMod.stats.mass} т</b><br>
              Состояние: <b>${extMod.raids}/${extMod.stats.maxRaids}</b> рейд.
            </div>
          </div>
          <button type="button" class="btn-small">Снять на склад</button>
        `;
        card.querySelector('button').addEventListener('click', () => unequipExternalModule(grp.arrKey, i));

        const artEl = card.querySelector('.shop-item-art');
        if (artEl && typeof showModuleDetailsModal === 'function') {
          artEl.addEventListener('click', (e) => {
            e.stopPropagation();
            showModuleDetailsModal(extMod, extMod.raids);
          });
        }
      } else {
        const parentMod = grp.target === 'hull' ? equipped.hull : equipped.turret;
        const isTurretSlot = Boolean(parentMod?.art?.externalSlots?.[i]?.turretOnly);
        const slotIcon = isTurretSlot ? '🪖' : '📦';
        const slotName = isTurretSlot ? 'Малая башня (Корпус)' : `${grp.label} #${i + 1}`;
        const slotHint = isTurretSlot ? 'Слот только под башню' : 'Свободный слот обвеса';

        card.innerHTML = `
          <div>
            <div class="shop-item-icon" style="opacity: 0.4;">${slotIcon}</div>
            <div class="shop-item-title">${slotName}</div>
            <div class="shop-item-type">${slotHint}</div>
          </div>
          <button type="button" class="btn-buy">${isTurretSlot ? 'Установить' : 'Повесить'}</button>
        `;
        card.querySelector('button').addEventListener('click', () => openEquipExternalModal(grp.target, grp.arrKey, i, slotName));
      }


            slotsGrid.appendChild(card);

      // Если в слот обвеса (корпуса или башни) установлена малая башня — добавляем под неё слот орудия
      if (extMod && extMod.category === 'turret') {
        if (!gameState.tank.subTurretGuns || typeof gameState.tank.subTurretGuns !== 'object') {
          gameState.tank.subTurretGuns = {};
        }
        const subGunUid = gameState.tank.subTurretGuns[extMod.uid] || null;
        const subGun = getCraftedModuleByUid(subGunUid);
        const subCard = document.createElement('div');
        subCard.className = 'shop-item';

        if (subGun) {
          const gInfo = subGun.rarityInfo || { id: 'common', title: 'Обычный', color: '#e0e0e0' };
          const gArtUrl = typeof getModuleArtUrl === 'function' ? getModuleArtUrl(subGun, subGun.rarity) : '';
          const gIcon = gArtUrl
            ? `<div class="shop-item-art rarity-${gInfo.id}" style="cursor:pointer;"><img src="${gArtUrl}" alt="${subGun.title}"></div>`
            : `<div class="shop-item-art rarity-${gInfo.id}" style="cursor:pointer;"><span style="font-size: 26px;">🔫</span></div>`;

          subCard.innerHTML = `
            <div>
              ${gIcon}
              <div class="shop-item-title" style="color: ${gInfo.color};">${subGun.title}</div>
              <div class="shop-item-type">
                Орудие (${extMod.title}) • Калибр: <b>${subGun.stats.caliber} мм</b><br>
                Вес: <b>${subGun.stats.mass} т</b> • Ресурс: <b>${subGun.raids}/${subGun.stats.maxRaids}</b>
              </div>
            </div>
            <button type="button" class="btn-small">Снять на склад</button>
          `;
          subCard.querySelector('button').addEventListener('click', () => unequipSubTurretGun(extMod.uid));
          const gArtEl = subCard.querySelector('.shop-item-art');
          if (gArtEl && typeof showModuleDetailsModal === 'function') {
            gArtEl.addEventListener('click', (e) => {
              e.stopPropagation();
              showModuleDetailsModal(subGun, subGun.raids);
            });
          }
        } else {
          subCard.innerHTML = `
            <div>
              <div class="shop-item-icon" style="opacity: 0.4;">🔫</div>
              <div class="shop-item-title">Орудие (${extMod.title})</div>
              <div class="shop-item-type">Макс. калибр: <b>${extMod.stats?.maxCaliber || 45} мм</b></div>
            </div>
            <button type="button" class="btn-buy">Установить</button>
          `;
          subCard.querySelector('button').addEventListener('click', () => openEquipSubTurretGunModal(extMod, grp.target, i));
        }

        slotsGrid.appendChild(subCard);
      }
      

    }
  });
  // Динамические слоты вечных артефактов (сумма capacityMm со всех установленных модулей)
  if (!Array.isArray(gameState.tank.artifacts)) gameState.tank.artifacts = Array.of();
  const artifactSlotsTotal = combatStats.artifactSlots || 0;

  if (gameState.tank.artifacts.length > artifactSlotsTotal) {
    gameState.tank.artifacts = gameState.tank.artifacts.slice(0, artifactSlotsTotal);
  }

  for (let i = 0; i < artifactSlotsTotal; i++) {
    const artUid = gameState.tank.artifacts[i] || null;
    const artMod = getCraftedModuleByUid(artUid);
    const card = document.createElement('div');
    card.className = 'shop-item';

    if (artMod) {
      const rInfo = artMod.rarityInfo || { id: 'common', title: 'Обычный', color: '#e0e0e0' };
      const artUrl = typeof getModuleArtUrl === 'function' ? getModuleArtUrl(artMod, artMod.rarity) : '';
      const rClass = `rarity-${rInfo.id || 'common'}`;
      const iconHtml = artUrl
        ? `<div class="shop-item-art ${rClass}" style="cursor:pointer;" title="Нажмите, чтобы посмотреть характеристики"><img src="${artUrl}" alt="${artMod.title}"></div>`
        : `<div class="shop-item-art ${rClass}" style="cursor:pointer;" title="Нажмите, чтобы посмотреть характеристики"><span style="font-size: 26px;">💠</span></div>`;

      card.innerHTML = `
        <div>
          ${iconHtml}
          <div class="shop-item-title" style="color: ${rInfo.color};">${artMod.title}</div>
          <div class="shop-item-type">
            Артефакт #${i + 1} • Вес: <b>${artMod.stats.mass} т</b><br>
            Состояние: <b style="color:#8ac926;">Вечный</b>
          </div>
        </div>
        <button type="button" class="btn-small">Снять на склад</button>
      `;
      card.querySelector('button').addEventListener('click', () => unequipArtifactModule(i));

      const artEl = card.querySelector('.shop-item-art');
      if (artEl && typeof showModuleDetailsModal === 'function') {
        artEl.addEventListener('click', (e) => {
          e.stopPropagation();
          showModuleDetailsModal(artMod);
        });
      }
    } else {
      card.innerHTML = `
        <div>
          <div class="shop-item-icon" style="opacity: 0.45;">💠</div>
          <div class="shop-item-title">Слот артефакта #${i + 1}</div>
          <div class="shop-item-type">Свободная ячейка (из ${artifactSlotsTotal} шт.)</div>
        </div>
        <button type="button" class="btn-buy">Установить</button>
      `;
      card.querySelector('button').addEventListener('click', () => openEquipArtifactModal(i));
    }

    slotsGrid.appendChild(card);
  }


  const canvas = document.getElementById('tankPreviewCanvas');
  if (onExpedition) {
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#ffca3a';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🚜 Танк сейчас находится в вылазке', canvas.width / 2, canvas.height / 2);
      }
    }
    slotsGrid.querySelectorAll('button').forEach(btn => {
      btn.disabled = true;
    });
    return;
  }

  renderTankPreviewCanvas(canvas, lastRenderedEquipped);

}

function openEquipModuleModal(categoryKey, categoryTitle) {
  const modal = document.getElementById('buildModal');
  const list = document.getElementById('buildOptionsList');
  if (!modal || !list) return;

  const headerTitle = modal.querySelector('.modal-header h3, .modal-header h4');
  if (headerTitle) headerTitle.textContent = `Установка: ${categoryTitle}`;

  const equippedUids = typeof getEquippedModuleUids === 'function' ? getEquippedModuleUids() : new Set();
  const equippedTurret = getCraftedModuleByUid(gameState.tank?.turret);

  const available = (Array.isArray(gameState.craftedItems) ? gameState.craftedItems : [])
    .filter(entry => typeof entry === 'object' && !equippedUids.has(entry.uid) && (Number(entry.raids) || 0) > 0)
    .map(entry => {
      const inst = getInstanceModuleData(entry.id, entry.rarity);
      return inst && inst.category === categoryKey ? { ...inst, uid: entry.uid, raids: entry.raids } : null;
    })
    .filter(Boolean);

  list.innerHTML = '';
  if (available.length === 0) {
    list.innerHTML = `<p style="color: #aaa; font-size: 13px; text-align: center; padding: 12px;">На складе нет свободных модулей категории «${categoryTitle}». Соберите их во вкладке «Архив».</p>`;
    modal.classList.remove('hidden');
    return;
  }

  available.forEach(mod => {
    const rColor = mod.rarityInfo?.color || '#e0e0e0';
    const itemEl = document.createElement('div');
    itemEl.className = 'build-option';

    const artUrl = typeof getModuleArtUrl === 'function' ? getModuleArtUrl(mod, mod.rarity) : '';
    const baseFallback = mod.art?.base || '';
    const thumbHtml = artUrl
      ? `<img src="${artUrl}" onerror="if('${baseFallback}'){this.onerror=null;this.src='${baseFallback}';}" alt="" style="width: 48px; height: 28px; object-fit: contain; image-rendering: pixelated; margin-right: 8px; flex-shrink: 0;">`
      : '';


    let blockedReason = '';
    if (categoryKey === 'gun' && equippedTurret?.stats?.maxCaliber && mod.stats?.caliber) {
      if (mod.stats.caliber > equippedTurret.stats.maxCaliber) {
        blockedReason = `⚠️ Калибр ${mod.stats.caliber} мм > макс. для башни (${equippedTurret.stats.maxCaliber} мм)`;
      }
    }

    itemEl.innerHTML = `
      ${thumbHtml}
      <div class="build-info" style="flex: 1;">
        <h4 style="color: ${rColor};">${mod.title} (${mod.rarityInfo?.title})</h4>
        <p>Масса: ${mod.stats.mass} т • Состояние: ${mod.raids}/${mod.stats.maxRaids} рейд.</p>
        ${blockedReason ? `<p style="color: #ff595e; font-size: 11px; margin-top: 2px;">${blockedReason}</p>` : ''}
      </div>
      <button type="button" class="btn-buy" ${blockedReason ? 'disabled' : ''}>Выбрать</button>
    `;

    if (!blockedReason) {
      itemEl.querySelector('button').addEventListener('click', () => {
        if (categoryKey === 'turret' && gameState.tank.gun && mod.stats?.maxCaliber) {
          const currentGun = getCraftedModuleByUid(gameState.tank.gun);
          if (currentGun?.stats?.caliber && currentGun.stats.caliber > mod.stats.maxCaliber) {
            gameState.tank.gun = null;
            if (typeof showGameAlert === 'function') {
              showGameAlert('⚠️', 'Орудие снято', `Текущее орудие (${currentGun.stats.caliber} мм) не подходит к этой башне и отправлено на склад.`);
            }
          }
        }

        gameState.tank[categoryKey] = mod.uid;
        modal.classList.add('hidden');
        saveGame();
        renderHangar();
        if (typeof renderStorage === 'function') renderStorage();
      });
    }

    list.appendChild(itemEl);
  });

  modal.classList.remove('hidden');
}

function unequipTankModule(categoryKey) {
  const uid = gameState.tank?.[categoryKey];
  if (!uid) return;

  // Проверяем, не висит ли на корпусе или башне навесное оборудование
  if (categoryKey === 'hull' && Array.isArray(gameState.tank.hullExternal) && gameState.tank.hullExternal.some(Boolean) ) {
    if (typeof showGameAlert === 'function') {
      showGameAlert('⚠️', 'Сначала снимите обвес', 'На корпусе установлено навесное оборудование. Сначала снимите его на склад.');
    }
    return;
  }
  if (categoryKey === 'hull' && gameState.tank.hullGun) {
    if (typeof showGameAlert === 'function') {
      showGameAlert('⚠️', 'Сначала снимите орудие', 'В корпус установлено курсовое орудие. Сначала снимите его на склад.');
    }
    return;
  }

  if (categoryKey === 'turret' && Array.isArray(gameState.tank.turretExternal) && gameState.tank.turretExternal.some(Boolean)) {
    if (typeof showGameAlert === 'function') {
      showGameAlert('⚠️', 'Сначала снимите обвес', 'На башне установлено навесное оборудование. Сначала снимите его на склад.');
    }
    return;
  }

  const mod = getCraftedModuleByUid(uid);
  const spaceNeeded = mod && typeof getModuleStorageSize === 'function' ? getModuleStorageSize(mod.id) : 1;

  if (typeof getStorageUsed === 'function' && typeof getStorageCapacity === 'function') {
    if (getStorageUsed() + spaceNeeded > getStorageCapacity()) {
      if (typeof showGameAlert === 'function') {
        showGameAlert('📦', 'Склад переполнен', `Для снятия детали нужно ${spaceNeeded} ед. свободного места на складе!`);
      }
      return;
    }
  }

  gameState.tank[categoryKey] = null;
  saveGame();
  renderHangar();
  if (typeof renderStorage === 'function') renderStorage();
}


function openEquipExternalModal(mountTarget, arrKey, slotIndex, slotTitle) {
  const modal = document.getElementById('buildModal');
  const list = document.getElementById('buildOptionsList');
  if (!modal || !list) return;

  const headerTitle = modal.querySelector('.modal-header h3, .modal-header h4');
  if (headerTitle) headerTitle.textContent = slotTitle;

  const equippedUids = typeof getEquippedModuleUids === 'function' ? getEquippedModuleUids() : new Set();
  const available = (Array.isArray(gameState.craftedItems) ? gameState.craftedItems : [])
    .filter(entry => typeof entry === 'object' && !equippedUids.has(entry.uid) && (Number(entry.raids) || 0) > 0)
    .map(entry => {
      const inst = getInstanceModuleData(entry.id, entry.rarity);
      if (!inst) return null;

      const parentMod = mountTarget === 'hull'
        ? getCraftedModuleByUid(gameState.tank?.hull)
        : getCraftedModuleByUid(gameState.tank?.turret);
      const slotCfg = parentMod?.art?.externalSlots?.[slotIndex];

      if (inst.category === 'external') {
        if (slotCfg?.turretOnly) return null; // Слот предназначен только для башни
        const targetOk = !inst.mountTarget || inst.mountTarget === 'any' || inst.mountTarget === mountTarget;
        return targetOk ? { ...inst, uid: entry.uid, raids: entry.raids } : null;
      }
      if (inst.category === 'turret') {
        const maxMass = Number(slotCfg?.maxTurretMass) || 0;
        if (maxMass > 0 && (Number(inst.stats?.mass) || 0) <= maxMass) {
          return { ...inst, uid: entry.uid, raids: entry.raids };
        }
      }

      return null;
    })

    .filter(Boolean);

  list.innerHTML = '';
  if (available.length === 0) {
    list.innerHTML = `<p style="color: #aaa; font-size: 13px; text-align: center; padding: 12px;">На складе нет подходящего навесного оборудования.</p>`;
    modal.classList.remove('hidden');
    return;
  }

  available.forEach(mod => {
    const rColor = mod.rarityInfo?.color || '#e0e0e0';
    const itemEl = document.createElement('div');
    itemEl.className = 'build-option';
    const artUrl = typeof getModuleArtUrl === 'function' ? getModuleArtUrl(mod, mod.rarity) : '';
    const baseFallback = mod.art?.base || '';

    const thumbHtml = artUrl
      ? `<img src="${artUrl}" onerror="if('${baseFallback}'){this.onerror=null;this.src='${baseFallback}';}" alt="" style="width: 48px; height: 28px; object-fit: contain; image-rendering: pixelated; margin-right: 8px; flex-shrink: 0;">`
      : '';


    itemEl.innerHTML = `
      ${thumbHtml}
      <div class="build-info" style="flex: 1;">
        <h4 style="color: ${rColor};">${mod.title} (${mod.rarityInfo?.title})</h4>
        <p>Масса: ${mod.stats.mass} т • Состояние: ${mod.raids}/${mod.stats.maxRaids} рейд.</p>
      </div>
      <button type="button" class="btn-buy">Выбрать</button>
    `;

    itemEl.querySelector('button').addEventListener('click', () => {
      if (!Array.isArray(gameState.tank[arrKey])) gameState.tank[arrKey] = [];
      gameState.tank[arrKey][slotIndex] = mod.uid;
      modal.classList.add('hidden');
      saveGame();
      renderHangar();
      if (typeof renderStorage === 'function') renderStorage();
    });

    list.appendChild(itemEl);
  });

  modal.classList.remove('hidden');
}

function unequipExternalModule(arrKey, slotIndex) {
  const uid = gameState.tank?.[arrKey]?.[slotIndex];
  if (!uid) return;
  if (gameState.tank?.subTurretGuns?.[uid]) {
    if (typeof showGameAlert === 'function') {
      showGameAlert('⚠️', 'Сначала снимите орудие', 'В малую башню установлено орудие. Сначала снимите его на склад.');
    }
    return;
  }
  const mod = getCraftedModuleByUid(uid);
  const spaceNeeded = mod && typeof getModuleStorageSize === 'function' ? getModuleStorageSize(mod.id) : 1;

  if (typeof getStorageUsed === 'function' && typeof getStorageCapacity === 'function') {
    if (getStorageUsed() + spaceNeeded > getStorageCapacity()) {
      if (typeof showGameAlert === 'function') {
        showGameAlert('📦', 'Склад переполнен', `Для снятия обвеса нужно ${spaceNeeded} ед. свободного места на складе!`);
      }
      return;
    }
  }
  gameState.tank[arrKey][slotIndex] = null;
  saveGame();
  renderHangar();
  if (typeof renderStorage === 'function') renderStorage();
}
function openEquipSubTurretGunModal(subTurret, mountTarget, slotIndex) {
  const modal = document.getElementById('buildModal');
  const list = document.getElementById('buildOptionsList');
  if (!modal || !list) return;

  const headerTitle = modal.querySelector('.modal-header h3, .modal-header h4');
  if (headerTitle) headerTitle.textContent = `Орудие: ${subTurret.title}`;

  const parentMod = mountTarget === 'hull'
    ? getCraftedModuleByUid(gameState.tank?.hull)
    : getCraftedModuleByUid(gameState.tank?.turret);
  const slotCfg = parentMod?.art?.externalSlots?.[slotIndex];

  const maxMountMass = Number(slotCfg?.maxTurretMass) || 999;

  const equippedUids = typeof getEquippedModuleUids === 'function' ? getEquippedModuleUids() : new Set();
  const available = (Array.isArray(gameState.craftedItems) ? gameState.craftedItems : [])
    .filter(entry => typeof entry === 'object' && !equippedUids.has(entry.uid) && (Number(entry.raids) || 0) > 0)
    .map(entry => {
      const inst = getInstanceModuleData(entry.id, entry.rarity);
      return inst && inst.category === 'gun' ? { ...inst, uid: entry.uid, raids: entry.raids } : null;
    })
    .filter(Boolean);

  list.innerHTML = '';
  if (available.length === 0) {
    list.innerHTML = `<p style="color: #aaa; font-size: 13px; text-align: center; padding: 12px;">На складе нет свободных орудий.</p>`;
    modal.classList.remove('hidden');
    return;
  }

  available.forEach(gun => {
    const rColor = gun.rarityInfo?.color || '#e0e0e0';
    const itemEl = document.createElement('div');
    itemEl.className = 'build-option';

    const artUrl = typeof getModuleArtUrl === 'function' ? getModuleArtUrl(gun, gun.rarity) : '';
    const baseFallback = gun.art?.base || '';
    const thumbHtml = artUrl
      ? `<img src="${artUrl}" onerror="if('${baseFallback}'){this.onerror=null;this.src='${baseFallback}';}" alt="" style="width: 48px; height: 28px; object-fit: contain; image-rendering: pixelated; margin-right: 8px; flex-shrink: 0;">`
      : '';



    let blockedReason = '';
    const totalSubMass = (Number(subTurret.stats?.mass) || 0) + (Number(gun.stats?.mass) || 0);
    if (subTurret.stats?.maxCaliber && gun.stats?.caliber > subTurret.stats.maxCaliber) {
      blockedReason = `⚠️ Калибр ${gun.stats.caliber} мм > макс. (${subTurret.stats.maxCaliber} мм)`;
    } else if (totalSubMass > maxMountMass) {
      blockedReason = `⚠️ Общий вес башенки с пушкой (${totalSubMass.toFixed(2)} т) > лимита (${maxMountMass} т)`;
    }

    itemEl.innerHTML = `
      ${thumbHtml}
      <div class="build-info" style="flex: 1;">
        <h4 style="color: ${rColor};">${gun.title} (${gun.rarityInfo?.title})</h4>
        <p>Масса: ${gun.stats.mass} т • Калибр: ${gun.stats.caliber} мм</p>
        ${blockedReason ? `<p style="color: #ff595e; font-size: 11px; margin-top: 2px;">${blockedReason}</p>` : ''}
      </div>
      <button type="button" class="btn-buy" ${blockedReason ? 'disabled' : ''}>Выбрать</button>
    `;

    if (!blockedReason) {
      itemEl.querySelector('button').addEventListener('click', () => {
        if (!gameState.tank.subTurretGuns) gameState.tank.subTurretGuns = {};
        gameState.tank.subTurretGuns[subTurret.uid] = gun.uid;
        modal.classList.add('hidden');
        saveGame();
        renderHangar();
        if (typeof renderStorage === 'function') renderStorage();
      });
    }

    list.appendChild(itemEl);
  });

  modal.classList.remove('hidden');
}

function unequipSubTurretGun(subTurretUid) {
  const gunUid = gameState.tank?.subTurretGuns?.[subTurretUid];
  if (!gunUid) return;

  const mod = getCraftedModuleByUid(gunUid);
  const spaceNeeded = mod && typeof getModuleStorageSize === 'function' ? getModuleStorageSize(mod.id) : 1;

  if (typeof getStorageUsed === 'function' && typeof getStorageCapacity === 'function') {
    if (getStorageUsed() + spaceNeeded > getStorageCapacity()) {
      if (typeof showGameAlert === 'function') {
        showGameAlert('📦', 'Склад переполнен', `Для снятия орудия нужно ${spaceNeeded} ед. свободного места на складе!`);
      }
      return;
    }
  }

  delete gameState.tank.subTurretGuns[subTurretUid];
  saveGame();
  renderHangar();
  if (typeof renderStorage === 'function') renderStorage();
}
function openEquipHullGunModal(hullMod) {
  const modal = document.getElementById('buildModal');
  const list = document.getElementById('buildOptionsList');
  if (!modal || !list) return;

  const headerTitle = modal.querySelector('.modal-header h3, .modal-header h4');
  if (headerTitle) headerTitle.textContent = `Курсовое орудие (${hullMod.title})`;

  const maxCal = Number(hullMod.stats?.hullMaxCaliber) || 45;
  const equippedUids = typeof getEquippedModuleUids === 'function' ? getEquippedModuleUids() : new Set();
  const available = (Array.isArray(gameState.craftedItems) ? gameState.craftedItems : [])
    .filter(entry => typeof entry === 'object' && !equippedUids.has(entry.uid) && (Number(entry.raids) || 0) > 0)
    .map(entry => {
      const inst = getInstanceModuleData(entry.id, entry.rarity);
      return inst && inst.category === 'gun' ? { ...inst, uid: entry.uid, raids: entry.raids } : null;
    })
    .filter(Boolean);

  list.innerHTML = '';
  if (available.length === 0) {
    list.innerHTML = `<p style="color: #aaa; font-size: 13px; text-align: center; padding: 12px;">На складе нет свободных орудий.</p>`;
    modal.classList.remove('hidden');
    return;
  }

  available.forEach(gun => {
    const rColor = gun.rarityInfo?.color || '#e0e0e0';
    const itemEl = document.createElement('div');
    itemEl.className = 'build-option';

    const artUrl = typeof getModuleArtUrl === 'function' ? getModuleArtUrl(gun, gun.rarity) : '';
    const baseFallback = gun.art?.base || '';

    const thumbHtml = artUrl
      ? `<img src="${artUrl}" onerror="if('${baseFallback}'){this.onerror=null;this.src='${baseFallback}';}" alt="" style="width: 48px; height: 28px; object-fit: contain; image-rendering: pixelated; margin-right: 8px; flex-shrink: 0;">`
      : `<span style="font-size: 24px; margin-right: 10px;">💠</span>`;


    let blockedReason = '';
    if (gun.stats?.caliber > maxCal) {
      blockedReason = `⚠️ Калибр ${gun.stats.caliber} мм > макс. для корпуса (${maxCal} мм)`;
    }

    itemEl.innerHTML = `
      ${thumbHtml}
      <div class="build-info" style="flex: 1;">
        <h4 style="color: ${rColor};">${gun.title} (${gun.rarityInfo?.title})</h4>
        <p>Масса: ${gun.stats.mass} т • Калибр: ${gun.stats.caliber} мм</p>
        ${blockedReason ? `<p style="color: #ff595e; font-size: 11px; margin-top: 2px;">${blockedReason}</p>` : ''}
      </div>
      <button type="button" class="btn-buy" ${blockedReason ? 'disabled' : ''}>Выбрать</button>
    `;

    if (!blockedReason) {
      itemEl.querySelector('button').addEventListener('click', () => {
        gameState.tank.hullGun = gun.uid;
        modal.classList.add('hidden');
        saveGame();
        renderHangar();
        if (typeof renderStorage === 'function') renderStorage();
      });
    }

    list.appendChild(itemEl);
  });

  modal.classList.remove('hidden');
}

function unequipHullGun() {
  const gunUid = gameState.tank?.hullGun;
  if (!gunUid) return;

  const mod = getCraftedModuleByUid(gunUid);
  const spaceNeeded = mod && typeof getModuleStorageSize === 'function' ? getModuleStorageSize(mod.id) : 1;

  if (typeof getStorageUsed === 'function' && typeof getStorageCapacity === 'function') {
    if (getStorageUsed() + spaceNeeded > getStorageCapacity()) {
      if (typeof showGameAlert === 'function') {
        showGameAlert('📦', 'Склад переполнен', `Для снятия орудия нужно ${spaceNeeded} ед. свободного места на складе!`);
      }
      return;
    }
  }

  gameState.tank.hullGun = null;
  saveGame();
  renderHangar();
  if (typeof renderStorage === 'function') renderStorage();
}

function openEquipArtifactModal(slotIndex) {
  const modal = document.getElementById('buildModal');
  const list = document.getElementById('buildOptionsList');
  if (!modal || !list) return;

  const headerTitle = modal.querySelector('.modal-header h3, .modal-header h4');
  if (headerTitle) headerTitle.textContent = `Слот артефакта #${slotIndex + 1}`;

  const equippedUids = typeof getEquippedModuleUids === 'function' ? getEquippedModuleUids() : new Set();
  const available = (Array.isArray(gameState.craftedItems) ? gameState.craftedItems : Array.of())
    .filter(entry => typeof entry === 'object' && !equippedUids.has(entry.uid))
    .map(entry => {
      const inst = getInstanceModuleData(entry.id, entry.rarity);
      return inst && inst.category === 'artifact' ? { ...inst, uid: entry.uid } : null;
    })
    .filter(Boolean);

  list.innerHTML = '';
  if (available.length === 0) {
    list.innerHTML = `<p style="color: #aaa; font-size: 13px; text-align: center; padding: 12px;">На складе нет свободных артефактов. Их можно найти в Ящиках IV уровня.</p>`;
    modal.classList.remove('hidden');
    return;
  }

  available.forEach(mod => {
    const rColor = mod.rarityInfo?.color || '#e0e0e0';
    const itemEl = document.createElement('div');
    itemEl.className = 'build-option';

    const artUrl = typeof getModuleArtUrl === 'function' ? getModuleArtUrl(mod, mod.rarity) : '';
    const thumbHtml = artUrl
      ? `<img src="${artUrl}" alt="" style="width: 48px; height: 28px; object-fit: contain; image-rendering: pixelated; margin-right: 8px; flex-shrink: 0;">`
      : `<span style="font-size: 24px; margin-right: 10px;">💠</span>`;

    itemEl.innerHTML = `
      ${thumbHtml}
      <div class="build-info" style="flex: 1;">
        <h4 style="color: ${rColor};">${mod.title} (${mod.rarityInfo?.title})</h4>
        <p>${mod.desc || ''} • Вес: ${mod.stats.mass} т</p>
      </div>
      <button type="button" class="btn-buy">Выбрать</button>
    `;

    itemEl.querySelector('button').addEventListener('click', () => {
      if (!Array.isArray(gameState.tank.artifacts)) gameState.tank.artifacts = Array.of();
      gameState.tank.artifacts[slotIndex] = mod.uid;
      modal.classList.add('hidden');
      saveGame();
      renderHangar();
      if (typeof renderStorage === 'function') renderStorage();
    });

    list.appendChild(itemEl);
  });

  modal.classList.remove('hidden');
}

function unequipArtifactModule(slotIndex) {
  const uid = gameState.tank?.artifacts?.[slotIndex];
  if (!uid) return;

  if (typeof getStorageUsed === 'function' && typeof getStorageCapacity === 'function') {
    if (getStorageUsed() + 1 > getStorageCapacity()) {
      if (typeof showGameAlert === 'function') {
        showGameAlert('📦', 'Склад переполнен', 'Для снятия артефакта нужно 1 ед. свободного места на складе!');
      }
      return;
    }
  }

  gameState.tank.artifacts[slotIndex] = null;
  saveGame();
  renderHangar();
  if (typeof renderStorage === 'function') renderStorage();
}
function autoAssembleTank() {
  if (typeof isTankOnExpedition === 'function' && isTankOnExpedition()) return;
  if (!Array.isArray(gameState.craftedItems)) return;

  const equippedUids = typeof getEquippedModuleUids === 'function' ? getEquippedModuleUids() : new Set();

  // Собираем пул всех исправных модулей (свободных на складе + уже установленных на танк)
  const pool = gameState.craftedItems
    .filter(entry => typeof entry === 'object' && entry.uid && (Number(entry.raids) || 0) > 0)
    .map(entry => {
      const inst = getInstanceModuleData(entry.id, entry.rarity);
      if (!inst || inst.category === 'artifact' || inst.category === 'external') return null;
      // Исключаем модули, которые сейчас заняты как малая башня или её орудие
      const isSubTurret = (gameState.tank?.hullExternal || []).includes(entry.uid) ||
                          (gameState.tank?.turretExternal || []).includes(entry.uid);
      const isSubGun = Object.values(gameState.tank?.subTurretGuns || {}).includes(entry.uid) ||
                       gameState.tank?.hullGun === entry.uid;
      if (isSubTurret || isSubGun) return null;

      return { ...inst, uid: entry.uid, raids: entry.raids, wasEquipped: equippedUids.has(entry.uid) };
    })
    .filter(Boolean)
    .sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));

  const pickBestFor = (catKey, filterFn = null) => {
    return pool.find(m => m.category === catKey && (!filterFn || filterFn(m))) || null;
  };

  const bestChassis   = pickBestFor('chassis');
  const bestHull      = pickBestFor('hull');
  const bestTurret    = pickBestFor('turret');
  const maxCal        = Number(bestTurret?.stats?.maxCaliber) || 999;
  const bestGun       = bestTurret
    ? pickBestFor('gun', g => !g.stats?.caliber || g.stats.caliber <= maxCal)
    : null;
  const bestEngine    = pickBestFor('engine');
  const bestBattery   = pickBestFor('battery');
  const bestBrainCase = pickBestFor('brainCase');

  gameState.tank.chassis   = bestChassis ? bestChassis.uid : null;
  gameState.tank.hull      = bestHull ? bestHull.uid : null;
  gameState.tank.turret    = bestTurret ? bestTurret.uid : null;
  gameState.tank.gun       = bestGun ? bestGun.uid : null;
  gameState.tank.engine    = bestEngine ? bestEngine.uid : null;
  gameState.tank.battery   = bestBattery ? bestBattery.uid : null;
  gameState.tank.brainCase = bestBrainCase ? bestBrainCase.uid : null;
  // Проверяем совместимость курсового орудия с новым корпусом
  if (gameState.tank.hullGun) {
    const curHg = getCraftedModuleByUid(gameState.tank.hullGun);
    const maxHullCal = Number(bestHull?.stats?.hullMaxCaliber) || 0;
    if (!curHg || maxHullCal <= 0 || (curHg.stats?.caliber || 0) > maxHullCal) {
      gameState.tank.hullGun = null;
    }
  }

  saveGame();
  renderHangar();
  if (typeof renderStorage === 'function') renderStorage();
  if (typeof renderBunkerMiniTank === 'function') renderBunkerMiniTank();
}

function disassembleTank() {
  if (typeof isTankOnExpedition === 'function' && isTankOnExpedition()) return;

  gameState.tank = {
    chassis: null,
    hull: null,
    hullGun: null,
    turret: null,
    gun: null,
    engine: null,
    battery: null,
    brainCase: null,
    hullExternal: [],
    turretExternal: [],
    subTurretGuns: {},
    internal: [],
    artifacts: []
  };

  saveGame();
  renderHangar();
  if (typeof renderStorage === 'function') renderStorage();
  if (typeof renderBunkerMiniTank === 'function') renderBunkerMiniTank();
}



let tankRumbleOffsetY = 0;
let rumbleTimer = null;
const tankPartImgCache = {};

function renderTankPreviewCanvas(canvas, equipped, customScale) {
  if (!canvas || !equipped) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 3);

  if (!customScale) {
    const cssW = canvas.clientWidth || 360;
    const cssH = canvas.clientHeight || 120;
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW) canvas.width = targetW;
    if (canvas.height !== targetH) canvas.height = targetH;
  } else {
    const cssW = 160;
    const cssH = 90;
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW) canvas.width = targetW;
    if (canvas.height !== targetH) canvas.height = targetH;
  }

  const logicalW = canvas.width / dpr;
  const defaultScale = logicalW < 420 ? 0.48 : 0.58;
  const scale = (customScale || defaultScale) * dpr;
  const groundX = Math.floor(canvas.width * 0.48);
  const groundY = canvas.height - Math.round((customScale ? 6 : 12) * dpr);

  const hullGunMod = getCraftedModuleByUid(gameState.tank?.hullGun);

  const chassisMod = equipped.chassis;
  const hullMod = equipped.hull;
  const turretMod = equipped.turret;
  const gunMod = equipped.gun;
  const hasBrainCase = Boolean(equipped.brainCase);
  const isBrainPowered = Boolean(equipped._brainPowered);

  const hullExtMods = (Array.isArray(gameState.tank?.hullExternal) ? gameState.tank.hullExternal : [])
    .map(uid => getCraftedModuleByUid(uid));
  const turretExtMods = (Array.isArray(gameState.tank?.turretExternal) ? gameState.tank.turretExternal : [])
    .map(uid => getCraftedModuleByUid(uid));
  const subTurretGunMods = turretExtMods.map(extMod => {
    if (!extMod || extMod.category !== 'turret') return null;
    const subGunUid = gameState.tank?.subTurretGuns?.[extMod.uid];
    return getCraftedModuleByUid(subGunUid);
  });
    const hullSubTurretGunMods = hullExtMods.map(extMod => {
    if (!extMod || extMod.category !== 'turret') return null;
    const subGunUid = gameState.tank?.subTurretGuns?.[extMod.uid];
    return getCraftedModuleByUid(subGunUid);
  });

  const eyeUrl = hasBrainCase && turretMod ? BRAIN_EYE_SPRITE.url : '';

  const loadImage = (url) => {
    if (!url) return Promise.resolve(null);
    const cached = tankPartImgCache[url];
    if (cached && cached.complete && cached.naturalWidth > 0) {
      return Promise.resolve(cached);
    }
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        tankPartImgCache[url] = img;
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });
  };


  const getModSprite = (m) => {
    if (!m) return Promise.resolve(null);
    const primaryUrl = getModuleArtUrl(m, m.rarity);
    const fallbackUrl = m.art?.base || '';
    return loadImage(primaryUrl).then(img =>
      img || (fallbackUrl && fallbackUrl !== primaryUrl ? loadImage(fallbackUrl) : null)
    );
  };

  Promise.all([
    getModSprite(chassisMod),
    getModSprite(hullMod),
    getModSprite(hullGunMod),
    getModSprite(turretMod),
    getModSprite(gunMod),
    loadImage(eyeUrl),
    Promise.all(hullExtMods.map(getModSprite)),
    Promise.all(hullSubTurretGunMods.map(getModSprite)),
    Promise.all(turretExtMods.map(getModSprite)),
    Promise.all(subTurretGunMods.map(getModSprite))
  ]).then(([chImg, hImg, hgImg, tImg, gImg, eyeImg, hullExtImgs, hullSubGunImgs, turretExtImgs, subGunImgs]) => {

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // При дробном уменьшении HD-спрайтов (300x200) сглаживание убирает «рваные» пиксели
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';


    if (!customScale) {
      ctx.fillStyle = '#2b2d38';
      ctx.fillRect(20 * dpr, groundY, canvas.width - 40 * dpr, Math.max(2, Math.round(2 * dpr)));
    }



    const chW = chImg ? chImg.width : 90;
    const chH = chImg ? chImg.height : 30;
    const chLeft = groundX - Math.floor((chW * scale) / 2);
    const chTop = groundY - chH * scale;

    let hLeft = chLeft;
    let hTop = chTop;
    if (hImg) {
      const anchor = chassisMod?.art?.hullAnchor || { x: Math.floor(chW / 2), y: 4 };
      const pivot = hullMod.art?.bottomPivot || { x: Math.floor(hImg.width / 2), y: 18 };
      hLeft = chLeft + (anchor.x - pivot.x) * scale;
      hTop = chTop + (anchor.y - pivot.y) * scale;
    }

    let tLeft = groundX - Math.floor(((tImg?.width || 40) * scale) / 2);
    let tTop = hTop - (tImg?.height || 18) * scale;
    if (tImg && hImg) {
      const tAnchor = hullMod.art?.turretAnchor || { x: Math.floor(hImg.width / 2), y: 2 };
      const tPivot = turretMod.art?.bottomPivot || { x: Math.floor(tImg.width / 2), y: tImg.height };
      tLeft = hLeft + (tAnchor.x - tPivot.x) * scale;
      tTop = hTop + (tAnchor.y - tPivot.y) * scale;
    }

    const hasEngine = Boolean(equipped.engine);
    const rumbleY = hasEngine ? tankRumbleOffsetY : 0;

    // 0. Курсовое орудие в корпусе (рисуется до корпуса)
    if (hgImg && hImg) {
      const hgAnchor = hullMod.art?.hullGunAnchor || { x: hImg.width - 4, y: Math.floor(hImg.height / 2) };
      const hgPivot = hullGunMod.art?.mountPivot || { x: 6, y: Math.floor(hgImg.height / 2) };
      const hgLeft = hLeft + (hgAnchor.x - hgPivot.x) * scale;
      const hgTop = hTop + (hgAnchor.y - hgPivot.y) * scale + rumbleY;
      ctx.drawImage(hgImg, hgLeft, hgTop, hgImg.width * scale, hgImg.height * scale);
    }

    // 1. Основное орудие (под маской основной башни)
    if (gImg && tImg) {
      const gAnchor = turretMod.art?.gunAnchor || { x: tImg.width - 4, y: Math.floor(tImg.height / 2) };
      const gPivot = gunMod.art?.mountPivot || { x: 6, y: Math.floor(gImg.height / 2) };
      const gLeft = tLeft + (gAnchor.x - gPivot.x) * scale;
      const gTop = tTop + (gAnchor.y - gPivot.y) * scale + rumbleY;
      ctx.drawImage(gImg, gLeft, gTop, gImg.width * scale, gImg.height * scale);
    }

    // 2. Корпус (за гусеницами)
    if (hImg) {
      ctx.drawImage(hImg, hLeft, hTop + rumbleY, hImg.width * scale, hImg.height * scale);
    }

    // 3. Ходовая (стоит неподвижно на земле)
    if (chImg) {
      ctx.drawImage(chImg, chLeft, chTop, chImg.width * scale, chImg.height * scale);
    }

    // 3.5. Навесное оборудование или малая башня (с её орудием) на корпусе
    if (hImg) {
      const hSlots = hullMod.art?.externalSlots || [];
      hullExtImgs.forEach((extImg, idx) => {
        const extMod = hullExtMods[idx];
        if (!extImg || !extMod) return;
        const slotPos = hSlots[idx] || { x: Math.floor(hImg.width / 2), y: Math.floor(hImg.height / 2) };

        if (extMod.category === 'turret') {
          const subPivot = extMod.art?.bottomPivot || { x: Math.floor(extImg.width / 2), y: extImg.height };
          const subLeft = hLeft + (slotPos.x - subPivot.x) * scale;
          const subTop = hTop + (slotPos.y - subPivot.y) * scale + rumbleY;

          const subGunImg = hullSubGunImgs[idx];
          const subGunMod = hullSubTurretGunMods[idx];
          if (subGunImg && subGunMod) {
            const sgAnchor = extMod.art?.gunAnchor || { x: extImg.width - 2, y: Math.floor(extImg.height / 2) };
            const sgPivot = subGunMod.art?.mountPivot || { x: 4, y: Math.floor(subGunImg.height / 2) };
            const sgLeft = subLeft + (sgAnchor.x - sgPivot.x) * scale;
            const sgTop = subTop + (sgAnchor.y - sgPivot.y) * scale;
            ctx.drawImage(subGunImg, sgLeft, sgTop, subGunImg.width * scale, subGunImg.height * scale);
          }

          ctx.drawImage(extImg, subLeft, subTop, extImg.width * scale, extImg.height * scale);
        } else {
          const extPivot = extMod.art?.mountPivot || { x: Math.floor(extImg.width / 2), y: Math.floor(extImg.height / 2) };
          const eLeft = hLeft + (slotPos.x - extPivot.x) * scale;
          const eTop = hTop + (slotPos.y - extPivot.y) * scale + rumbleY;
          ctx.drawImage(extImg, eLeft, eTop, extImg.width * scale, extImg.height * scale);
        }
      });
    }


    // 4. Основная башня
    if (tImg) {
      ctx.drawImage(tImg, tLeft, tTop + rumbleY, tImg.width * scale, tImg.height * scale);

      // 4.5. Навесное оборудование или малая башня (с её орудием) на основной башне
      const tSlots = turretMod.art?.externalSlots || [];
      turretExtImgs.forEach((extImg, idx) => {
        const extMod = turretExtMods[idx];
        if (!extImg || !extMod) return;
        const slotPos = tSlots[idx] || { x: Math.floor(tImg.width / 2), y: 2 };

        if (extMod.category === 'turret') {
          // Малая башня стыкуется через bottomPivot
          const subPivot = extMod.art?.bottomPivot || { x: Math.floor(extImg.width / 2), y: extImg.height };
          const subLeft = tLeft + (slotPos.x - subPivot.x) * scale;
          const subTop = tTop + (slotPos.y - subPivot.y) * scale + rumbleY;

          // Сначала рисуем орудие малой башни (под её маской)
          const subGunImg = subGunImgs[idx];
          const subGunMod = subTurretGunMods[idx];
          if (subGunImg && subGunMod) {
            const sgAnchor = extMod.art?.gunAnchor || { x: extImg.width - 2, y: Math.floor(extImg.height / 2) };
            const sgPivot = subGunMod.art?.mountPivot || { x: 4, y: Math.floor(subGunImg.height / 2) };
            const sgLeft = subLeft + (sgAnchor.x - sgPivot.x) * scale;
            const sgTop = subTop + (sgAnchor.y - sgPivot.y) * scale;
            ctx.drawImage(subGunImg, sgLeft, sgTop, subGunImg.width * scale, subGunImg.height * scale);
          }

          // Затем саму малую башню поверх казённика её орудия
          ctx.drawImage(extImg, subLeft, subTop, extImg.width * scale, extImg.height * scale);
        } else {
          // Обычный внешний обвес стыкуется через mountPivot
          const extPivot = extMod.art?.mountPivot || { x: Math.floor(extImg.width / 2), y: Math.floor(extImg.height / 2) };
          const eLeft = tLeft + (slotPos.x - extPivot.x) * scale;
          const eTop = tTop + (slotPos.y - extPivot.y) * scale + rumbleY;
          ctx.drawImage(extImg, eLeft, eTop, extImg.width * scale, extImg.height * scale);
        }
      });
    }

    // 5. Глаз-индикатор на основной башне
    if (tImg && hasBrainCase && eyeImg) {
      const frameW = Math.floor(eyeImg.width / BRAIN_EYE_SPRITE.frameCount);
      const frameH = eyeImg.height;
      const bAnchor = turretMod.art?.brainAnchor || { x: Math.floor(tImg.width / 2), y: 2 };
      const bPivot = BRAIN_EYE_SPRITE.pivot;
      const eyeScale = scale * 1.1;

      const eLeft = tLeft + bAnchor.x * scale - bPivot.x * eyeScale;
      const eTop = tTop + bAnchor.y * scale - bPivot.y * eyeScale + rumbleY;

      ctx.save();
      if (!isBrainPowered) ctx.globalAlpha = 0.4;
      const drawFrame = isBrainPowered ? eyeFrameIndex : 4;
      ctx.drawImage(
        eyeImg,
        drawFrame * frameW, 0, frameW, frameH,
        eLeft, eTop, frameW * eyeScale, frameH * eyeScale
      );
      ctx.restore();
    }
  });
}



function scheduleBrainEyeAnim() {
  clearTimeout(eyeAnimTimer);
  const delay = 2500 + Math.floor(Math.random() * 3000);

  eyeAnimTimer = setTimeout(() => {
    const hangarTab = document.getElementById('tabHangar');
    const isHangarVisible = hangarTab && hangarTab.classList.contains('active');
    const isEyeActive = Boolean(
      gameState?.tank?.turret &&
      gameState?.tank?.brainCase &&
      gameState?.tank?.battery
    );
    const onExp = typeof isTankOnExpedition === 'function' && isTankOnExpedition();

    if (!isHangarVisible || !isEyeActive || onExp) {
      eyeFrameIndex = 0;
      scheduleBrainEyeAnim();
      return;
    }


    const isBlink = Math.random() < 0.55;
    const sequence = isBlink
      ? [{ frame: 3, ms: 55 }, { frame: 4, ms: 85 }, { frame: 3, ms: 55 }, { frame: 0, ms: 0 }]
      : [{ frame: Math.random() < 0.5 ? 1 : 2, ms: 550 + Math.floor(Math.random() * 450) }, { frame: 0, ms: 0 }];

    const playStep = (idx) => {
      if (idx >= sequence.length) {
        scheduleBrainEyeAnim();
        return;
      }
      eyeFrameIndex = sequence[idx].frame;
      const canvas = document.getElementById('tankPreviewCanvas');
      if (canvas && lastRenderedEquipped) {
        renderTankPreviewCanvas(canvas, lastRenderedEquipped);
      }
      if (sequence[idx].ms > 0) {
        setTimeout(() => playStep(idx + 1), sequence[idx].ms);
      } else {
        scheduleBrainEyeAnim();
      }
    };

    playStep(0);
  }, delay);
}

function startEngineRumbleLoop() {
  clearInterval(rumbleTimer);
  let step = 0;
  const pattern = [0, -1.5, 0, -1, 0, -2, -0.5, 0];

  rumbleTimer = setInterval(() => {
    const hangarTab = document.getElementById('tabHangar');
    const isHangarVisible = hangarTab && hangarTab.classList.contains('active');
    const hasEngine = Boolean(gameState?.tank?.engine);
    const onExp = typeof isTankOnExpedition === 'function' && isTankOnExpedition();

    if (!isHangarVisible || !hasEngine || onExp) {
      tankRumbleOffsetY = 0;
      return;
    }


    tankRumbleOffsetY = pattern[step % pattern.length];
    step++;

    const canvas = document.getElementById('tankPreviewCanvas');
    if (canvas && lastRenderedEquipped) {
      renderTankPreviewCanvas(canvas, lastRenderedEquipped);
    }
  }, 110);
}

function initHangar() {
  const hangarTabBtn = document.querySelector('.nav-btn[data-target="tabHangar"]');
  if (hangarTabBtn) {
    hangarTabBtn.addEventListener('click', renderHangar);
  }
  scheduleBrainEyeAnim();
  startEngineRumbleLoop();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initHangar);
} else {
  initHangar();
}
function getPlayerTankCombatStats() {
  let artifactSlots = 0;
  let artifactSpeedBonus = 0;
  let reloadBonusPct = 0;
  let extraLootBonus = 0;
  const equipped = {};
  TANK_MAIN_SLOTS.forEach(s => {
    equipped[s.key] = getCraftedModuleByUid(gameState.tank?.[s.key]);
  });

  const isBrainPowered = Boolean(equipped.brainCase && equipped.battery);

  let totalMass = 0;
  let loadCapacity = 0;
  let baseSpeed = 0;
  let enginePower = 0;
  let accuracyBonus = 0;
  let critChance = 0;
  let equipArmorBonusPct = 0;
  let equipHpBonusPct = 0;
  let reloadModifier = 0;

  const hullGunMod = getCraftedModuleByUid(gameState.tank?.hullGun);
  if (hullGunMod && hullGunMod.stats) {
    totalMass += Number(hullGunMod.stats.mass) || 0;
  }
  TANK_MAIN_SLOTS.forEach(s => {
    const mod = equipped[s.key];
    if (!mod || !mod.stats) return;

    totalMass += Number(mod.stats.mass) || 0;
    if ((Number(mod.raids) || 0) <= 0) return; // Сломанный основной узел не даёт статов
    if (s.key === 'brainCase' && !isBrainPowered) return;

    if (mod.stats.loadCapacity) loadCapacity += Number(mod.stats.loadCapacity) || 0;
    if (mod.stats.armorBonus) equipArmorBonusPct += Number(mod.stats.armorBonus) || 0;
    if (mod.stats.hpBonus) equipHpBonusPct += Number(mod.stats.hpBonus) || 0;
    if (s.key === 'chassis' && mod.stats.speed) baseSpeed = Number(mod.stats.speed) || 0;
    if (s.key === 'engine' && mod.stats.enginePower) enginePower += Number(mod.stats.enginePower) || 0;
    if (s.key !== 'gun' && mod.stats.reloadTime) reloadModifier += Number(mod.stats.reloadTime) || 0;
    if (mod.stats.accuracy) accuracyBonus += Number(mod.stats.accuracy) || 0;
    if (mod.stats.critChance) critChance += Number(mod.stats.critChance) || 0;
    if (mod.stats.capacityMm) artifactSlots += Number(mod.stats.capacityMm) || 0;
  });
  const artifactUids = Array.isArray(gameState.tank?.artifacts) ? gameState.tank.artifacts : Array.of();
  artifactUids.slice(0, artifactSlots).forEach(uid => {
    const artMod = getCraftedModuleByUid(uid);
    if (!artMod || !artMod.stats) return;

    totalMass += Number(artMod.stats.mass) || 0;
    if (artMod.stats.lootBonus) extraLootBonus += Number(artMod.stats.lootBonus) || 0;
    if (artMod.stats.armorBonus) equipArmorBonusPct += Number(artMod.stats.armorBonus) || 0;
    if (artMod.stats.hpBonus) equipHpBonusPct += Number(artMod.stats.hpBonus) || 0;
    if (artMod.stats.accuracy) accuracyBonus += Number(artMod.stats.accuracy) || 0;
    if (artMod.stats.critChance) critChance += Number(artMod.stats.critChance) || 0;
    if (artMod.stats.speed) artifactSpeedBonus += Number(artMod.stats.speed) || 0;
    if (artMod.stats.reloadBonus) reloadBonusPct += Number(artMod.stats.reloadBonus) || 0;
  });


  // Внешний обвес корпуса и башни + малые башни и их орудия

  const subTurrets = [];
  const subGuns = [];

  const hullExtUids = Array.isArray(gameState.tank?.hullExternal) ? gameState.tank.hullExternal : [];
  const turretExtUids = Array.isArray(gameState.tank?.turretExternal) ? gameState.tank.turretExternal : [];

  [...hullExtUids, ...turretExtUids].forEach(uid => {
    const extMod = getCraftedModuleByUid(uid);
    if (!extMod || !extMod.stats) return;

    totalMass += Number(extMod.stats.mass) || 0;
    if ((Number(extMod.raids) || 0) <= 0) return; // Сломанный обвес/малая башня не работает
    if (extMod.stats.lootBonus) extraLootBonus += Number(extMod.stats.lootBonus) || 0;
    if (extMod.stats.armorBonus) equipArmorBonusPct += Number(extMod.stats.armorBonus) || 0;
    if (extMod.stats.hpBonus) equipHpBonusPct += Number(extMod.stats.hpBonus) || 0;
    if (extMod.stats.accuracy) accuracyBonus += Number(extMod.stats.accuracy) || 0;
    if (extMod.stats.critChance) critChance += Number(extMod.stats.critChance) || 0;

    if (extMod.category === 'turret') {
      subTurrets.push(extMod);
      const subGunUid = gameState.tank?.subTurretGuns?.[extMod.uid];
      const subGun = getCraftedModuleByUid(subGunUid);
      if (subGun && subGun.stats) {
        totalMass += Number(subGun.stats.mass) || 0;
        subGuns.push(subGun);
      }
    }
  });

  // Броня и рикошет: среднее между корпусом, основной башней и малыми башнями
  const armorParts = [
    Number(equipped.hull?.stats?.armor) || 0,
    Number(equipped.turret?.stats?.armor) || 0,
    ...subTurrets.map(t => Number(t.stats?.armor) || 0)
  ];
  const baseArmor = armorParts.reduce((s, v) => s + v, 0) / armorParts.length;
  const perksArmorBonusPct = typeof getTankPerksArmorBonus === 'function' ? getTankPerksArmorBonus() : 0;
  const totalArmorBonusPct = Number((equipArmorBonusPct + perksArmorBonusPct).toFixed(2));
  const finalArmor = Number((baseArmor + baseArmor * (totalArmorBonusPct / 100)).toFixed(2));

  const ricochetParts = [
    Number(equipped.hull?.stats?.ricochet) || 0,
    Number(equipped.turret?.stats?.ricochet) || 0,
    ...subTurrets.map(t => Number(t.stats?.ricochet) || 0)
  ];
  const finalRicochet = Number((ricochetParts.reduce((s, v) => s + v, 0) / ricochetParts.length).toFixed(1));

  // Очки здоровья (ОЗ): масса * 10 + % бонусов
  const perksHpBonusPct = typeof getTankPerksHpBonus === 'function' ? getTankPerksHpBonus() : 0;
  const totalHpBonusPct = Number((equipHpBonusPct + perksHpBonusPct).toFixed(2));
  const baseHp = Math.round(totalMass * 10);
  const maxHp = Math.round(baseHp + baseHp * (totalHpBonusPct / 100));

  // Скорость (км/ч и м/с) через удельную мощность
    const isOverweight = totalMass > loadCapacity && totalMass > 0;
  const pilotSpeedSkill = Math.max(0, Number(gameState?.skills?.charisma) || 0);
  const perksSpeedBonus = typeof getTankPerksSpeedBonus === 'function' ? getTankPerksSpeedBonus() : 0;
  let finalSpeedKmh = 0;

  if (baseSpeed > 0 && enginePower > 0 && totalMass > 0) {
    const hpPerTon = enginePower / totalMass;
    const powerFactor = Math.min(1.2, Math.max(0.4, hpPerTon / 25));
    const rawSpeedKmh = baseSpeed * powerFactor + pilotSpeedSkill * 0.2 + perksSpeedBonus + artifactSpeedBonus;
    finalSpeedKmh = Number((isOverweight ? rawSpeedKmh * 0.7 : rawSpeedKmh).toFixed(1));
  }
  const finalSpeedMs = Number((finalSpeedKmh / 3.6).toFixed(2));

  // Вместимость лута (+ бонус перка «Авоська»)
  const perksLootBonus = typeof getTankPerksLootBonus === 'function' ? getTankPerksLootBonus() : 0;
  const lootCapacity = equipped.chassis
    ? Number((Math.max(5, loadCapacity - totalMass) + extraLootBonus + perksLootBonus).toFixed(2))
    : 0;

  // Бонусы перков на точность («Зоркий Сокол») и шанс крита («6-7»)
  const perksAccBonus = typeof getTankPerksAccuracyBonus === 'function' ? getTankPerksAccuracyBonus() : 0;
  const perksCritBonus = typeof getTankPerksCritBonus === 'function' ? getTankPerksCritBonus() : 0;

  // Формируем список всех установленных орудий для залпа
  const allGuns = [equipped.gun, hullGunMod, ...subGuns].filter(g => g && (Number(g.raids) || 0) > 0);
  const weapons = allGuns.map((g, idx) => {
    const baseGunAcc = Number(g.stats?.baseAccuracy) || 70;
    const gunAccBonus = Number(g.stats?.accuracy) || 0;
    const baseGunReload = Math.max(0.5, (Number(g.stats?.reloadTime) || 3) + reloadModifier);
    const finalGunReload = Number(Math.max(0.5, baseGunReload * (1 - Math.min(0.6, reloadBonusPct / 100))).toFixed(2));
    return {
      slotIndex: idx,
      uid: g.uid,
      id: g.id,
      title: g.title,
      caliber: Number(g.stats?.caliber) || 0,
      damage: Number(g.stats?.damage) || 0,
      penetration: Number(g.stats?.penetration) || 0,
      range: Number(g.stats?.range) || 400,
      reloadTime: finalGunReload,
      totalAccuracy: Math.min(99, baseGunAcc + gunAccBonus + accuracyBonus + perksAccBonus),
      totalCritChance: critChance + perksCritBonus + (Number(g.stats?.critChance) || 0),
      critDamage: Number(g.stats?.critDamage) || 130
    };
  });



  // Сводные показатели по вооружению (перезарядка по самой долгой пушке)
  const primaryWeapon = weapons[0] || null;
  const damage = weapons.reduce((sum, w) => sum + w.damage, 0);
  const damageLabel = weapons.length > 1
    ? `${weapons.map(w => w.damage).join(' + ')} (${damage})`
    : `${damage}`;
  const penetration = primaryWeapon ? primaryWeapon.penetration : 0;
  const caliber = primaryWeapon ? primaryWeapon.caliber : 0;
  const range = weapons.length > 0 ? Math.max(...weapons.map(w => w.range)) : 400;
  const reloadTime = weapons.length > 0 ? Math.max(...weapons.map(w => w.reloadTime)) : 0;
  const totalAccuracy = primaryWeapon ? primaryWeapon.totalAccuracy : 0;
  const totalCritChance = primaryWeapon ? primaryWeapon.totalCritChance : critChance + perksCritBonus;
  const critDamage = primaryWeapon ? primaryWeapon.critDamage : 130;

  const hasBrokenModule = [
    ...TANK_MAIN_SLOTS.map(s => equipped[s.key]),
    hullGunMod,
    ...subTurrets,
    ...subGuns
  ].some(m => m && (Number(m.raids) || 0) <= 0);


  const canDeploy = Boolean(equipped.chassis && equipped.hull && equipped.turret && equipped.gun && equipped.engine && !hasBrokenModule);

  return {
    equipped,
    weapons,
    artifactSlots,
    isBrainPowered,
    totalMass: Number(totalMass.toFixed(2)),
    loadCapacity: Number(loadCapacity.toFixed(1)),
    isOverweight,
    lootCapacity,
    maxHp,
    totalHpBonusPct,
    finalArmor,
    totalArmorBonusPct,
    finalRicochet,
    finalSpeedKmh,
    finalSpeedMs,
    damage,
    damageLabel,
    penetration,
    caliber,
    range,
    reloadTime,
    totalAccuracy,
    accuracyBonus,
    totalCritChance,
    critDamage,
    hasBrokenModule,
    canDeploy
  };
}
function renderBunkerMiniTank() {
  const miniCanvas = document.getElementById('bunkerMiniTankCanvas');
  if (!miniCanvas || typeof getPlayerTankCombatStats !== 'function') return;

  if (typeof isTankOnExpedition === 'function' && isTankOnExpedition()) {
    const ctx = miniCanvas.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, miniCanvas.width, miniCanvas.height);
    return;
  }

  const stats = getPlayerTankCombatStats();
  const eq = { ...stats.equipped, _brainPowered: stats.isBrainPowered };
  renderTankPreviewCanvas(miniCanvas, eq, 0.3); // размер танка в комнате бункера
}

