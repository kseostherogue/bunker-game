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


  let brainStatusHtml = '<span style="color:#aaa;">Не установлена</span>';
  if (equipped.brainCase) {
    brainStatusHtml = isBrainPowered
      ? '<span style="color:#8ac926;">Активна (глаз следит)</span>'
      : '<span style="color:#ff595e;">Нет аккумулятора!</span>';
  }

  const speedText = !equipped.chassis || !equipped.engine
    ? '0 км/ч'
    : (isOverweight
      ? `${combatStats.finalSpeedKmh} км/ч (Перегруз!)`
      : `${combatStats.finalSpeedKmh} км/ч (${combatStats.finalSpeedMs} м/с)`);

  const finalReload = equipped.gun ? `${combatStats.reloadTime.toFixed(2)} с` : '—';

  statsBox.innerHTML = `
    <div>❤️ Прочность: <b>${combatStats.maxHp} ОЗ</b>${hpBonusNote}</div>
    <div>⚖️ Масса: <b>${combatStats.totalMass} т</b></div>
    <div>🏋️ Грузопод.: <b>${combatStats.loadCapacity} т</b></div>
    <div>🛡️ Броня: <b>${combatStats.finalArmor} мм</b>${armorBonusNote}</div>
    <div>⚡ Скорость: <b>${speedText}</b></div>
    <div>💥 Урон / Проб.: <b>${combatStats.damage} / ${combatStats.penetration} мм</b></div>
    <div>⏱ Перезарядка: <b>${finalReload}</b></div>
    <div>🎯 Точность / Крит: <b>${combatStats.totalAccuracy}% / ${combatStats.totalCritChance}%</b></div>
    <div>👁️ Биокапсула: <b>${brainStatusHtml}</b></div>
    <div>🎒 Трюм (лут): <b>${combatStats.lootCapacity} т</b></div>
  `;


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
      const iconHtml = artUrl
        ? `<div class="shop-item-art ${rClass}" style="cursor:pointer;" title="Нажмите, чтобы посмотреть характеристики"><img src="${artUrl}" alt="${mod.title}"></div>`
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
  });
    // Динамические слоты навесного оборудования (зависит от freeSlots корпуса и башни)
  if (!Array.isArray(gameState.tank.hullExternal)) gameState.tank.hullExternal = [];
  if (!Array.isArray(gameState.tank.turretExternal)) gameState.tank.turretExternal = [];

  const externalGroups = [
    { target: 'hull',   label: 'Навесное (Корпус)', slotsCount: Number(equipped.hull?.stats?.freeSlots) || 0,   arrKey: 'hullExternal' },
    { target: 'turret', label: 'Навесное (Башня)',  slotsCount: Number(equipped.turret?.stats?.freeSlots) || 0, arrKey: 'turretExternal' }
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
        card.innerHTML = `
          <div>
            <div class="shop-item-icon" style="opacity: 0.4;">📦</div>
            <div class="shop-item-title">${grp.label} #${i + 1}</div>
            <div class="shop-item-type">Свободный слот обвеса</div>
          </div>
          <button type="button" class="btn-buy">Повесить</button>
        `;
        card.querySelector('button').addEventListener('click', () => openEquipExternalModal(grp.target, grp.arrKey, i, `${grp.label} #${i + 1}`));
      }

      slotsGrid.appendChild(card);
    }
  });

  const canvas = document.getElementById('tankPreviewCanvas');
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
    .filter(entry => typeof entry === 'object' && !equippedUids.has(entry.uid))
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
    const thumbHtml = artUrl
      ? `<img src="${artUrl}" alt="" style="width: 48px; height: 28px; object-fit: contain; image-rendering: pixelated; margin-right: 8px; flex-shrink: 0;">`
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
  if (categoryKey === 'hull' && Array.isArray(gameState.tank.hullExternal) && gameState.tank.hullExternal.some(Boolean)) {
    if (typeof showGameAlert === 'function') {
      showGameAlert('⚠️', 'Сначала снимите обвес', 'На корпусе установлено навесное оборудование. Сначала снимите его на склад.');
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
    .filter(entry => typeof entry === 'object' && !equippedUids.has(entry.uid))
    .map(entry => {
      const inst = getInstanceModuleData(entry.id, entry.rarity);
      if (!inst || inst.category !== 'external') return null;
      const targetOk = !inst.mountTarget || inst.mountTarget === 'any' || inst.mountTarget === mountTarget;
      return targetOk ? { ...inst, uid: entry.uid, raids: entry.raids } : null;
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
    const thumbHtml = artUrl
      ? `<img src="${artUrl}" alt="" style="width: 48px; height: 28px; object-fit: contain; image-rendering: pixelated; margin-right: 8px; flex-shrink: 0;">`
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

let tankRumbleOffsetY = 0;
let rumbleTimer = null;

function renderTankPreviewCanvas(canvas, equipped) {
  if (!canvas || !equipped) return;

  const scale = 1.4;
  const groundX = Math.floor(canvas.width * 0.46);
  const groundY = canvas.height - 24;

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

  const chUrl = chassisMod ? getModuleArtUrl(chassisMod, chassisMod.rarity) : '';
  const hUrl = hullMod ? getModuleArtUrl(hullMod, hullMod.rarity) : '';
  const tUrl = turretMod ? getModuleArtUrl(turretMod, turretMod.rarity) : '';
  const gUrl = gunMod ? getModuleArtUrl(gunMod, gunMod.rarity) : '';
  const eyeUrl = hasBrainCase && turretMod ? BRAIN_EYE_SPRITE.url : '';

  const loadImage = (url) => new Promise((resolve) => {
    if (!url) return resolve(null);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });

  Promise.all([
    loadImage(chUrl),
    loadImage(hUrl),
    loadImage(tUrl),
    loadImage(gUrl),
    loadImage(eyeUrl),
    Promise.all(hullExtMods.map(m => loadImage(m ? getModuleArtUrl(m, m.rarity) : ''))),
    Promise.all(turretExtMods.map(m => loadImage(m ? getModuleArtUrl(m, m.rarity) : '')))
  ]).then(([chImg, hImg, tImg, gImg, eyeImg, hullExtImgs, turretExtImgs]) => {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = '#2b2d38';
    ctx.fillRect(20, groundY, canvas.width - 40, 2);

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

    // 1. Орудие (под маской башни)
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

    // 3.5. Навесное оборудование на корпусе (поверх корпуса и гусениц)
    if (hImg) {
      const hSlots = hullMod.art?.externalSlots || [];
      hullExtImgs.forEach((extImg, idx) => {
        const extMod = hullExtMods[idx];
        if (!extImg || !extMod) return;
        const slotPos = hSlots[idx] || { x: Math.floor(hImg.width / 2), y: Math.floor(hImg.height / 2) };
        const extPivot = extMod.art?.mountPivot || { x: Math.floor(extImg.width / 2), y: Math.floor(extImg.height / 2) };
        const eLeft = hLeft + (slotPos.x - extPivot.x) * scale;
        const eTop = hTop + (slotPos.y - extPivot.y) * scale + rumbleY;
        ctx.drawImage(extImg, eLeft, eTop, extImg.width * scale, extImg.height * scale);
      });
    }

    // 4. Башня
    if (tImg) {
      ctx.drawImage(tImg, tLeft, tTop + rumbleY, tImg.width * scale, tImg.height * scale);

      // 4.5. Навесное оборудование на башне
      const tSlots = turretMod.art?.externalSlots || [];
      turretExtImgs.forEach((extImg, idx) => {
        const extMod = turretExtMods[idx];
        if (!extImg || !extMod) return;
        const slotPos = tSlots[idx] || { x: 4, y: Math.floor(tImg.height / 2) };
        const extPivot = extMod.art?.mountPivot || { x: Math.floor(extImg.width / 2), y: Math.floor(extImg.height / 2) };
        const eLeft = tLeft + (slotPos.x - extPivot.x) * scale;
        const eTop = tTop + (slotPos.y - extPivot.y) * scale + rumbleY;
        ctx.drawImage(extImg, eLeft, eTop, extImg.width * scale, extImg.height * scale);
      });
    }

    // 5. Глаз-индикатор на башне
    if (tImg && hasBrainCase && eyeImg) {
      const frameW = Math.floor(eyeImg.width / BRAIN_EYE_SPRITE.frameCount);
      const frameH = eyeImg.height;
      const bAnchor = turretMod.art?.brainAnchor || { x: Math.floor(tImg.width / 2), y: 2 };
      const bPivot = BRAIN_EYE_SPRITE.pivot;
      const eyeScale = scale * 0.65;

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

    if (!isHangarVisible || !isEyeActive) {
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

    if (!isHangarVisible || !hasEngine) {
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


  TANK_MAIN_SLOTS.forEach(s => {
    const mod = equipped[s.key];
    if (!mod || !mod.stats) return;

    totalMass += Number(mod.stats.mass) || 0;
    if (s.key === 'brainCase' && !isBrainPowered) return;

    if (mod.stats.loadCapacity) loadCapacity += Number(mod.stats.loadCapacity) || 0;
    if (mod.stats.armorBonus) equipArmorBonusPct += Number(mod.stats.armorBonus) || 0;
    if (mod.stats.hpBonus) equipHpBonusPct += Number(mod.stats.hpBonus) || 0;
    if (s.key === 'chassis' && mod.stats.speed) baseSpeed = Number(mod.stats.speed) || 0;
    if (s.key === 'engine' && mod.stats.enginePower) enginePower += Number(mod.stats.enginePower) || 0;
    if (s.key !== 'gun' && mod.stats.reloadTime) reloadModifier += Number(mod.stats.reloadTime) || 0;
    if (mod.stats.accuracy) accuracyBonus += Number(mod.stats.accuracy) || 0;
    if (mod.stats.critChance) critChance += Number(mod.stats.critChance) || 0;
  });

    let extraLootBonus = 0;
  const allExternalUids = [
    ...(Array.isArray(gameState.tank?.hullExternal) ? gameState.tank.hullExternal : []),
    ...(Array.isArray(gameState.tank?.turretExternal) ? gameState.tank.turretExternal : [])
  ];

  allExternalUids.forEach(uid => {
    const extMod = getCraftedModuleByUid(uid);
    if (!extMod || !extMod.stats) return;
    totalMass += Number(extMod.stats.mass) || 0;
    if (extMod.stats.lootBonus) extraLootBonus += Number(extMod.stats.lootBonus) || 0;
    if (extMod.stats.armorBonus) equipArmorBonusPct += Number(extMod.stats.armorBonus) || 0;
    if (extMod.stats.hpBonus) equipHpBonusPct += Number(extMod.stats.hpBonus) || 0;
  });

  const hullArmor = Number(equipped.hull?.stats?.armor) || 0;
  const turretArmor = Number(equipped.turret?.stats?.armor) || 0;
  const baseArmor = (hullArmor + turretArmor) / 2;
  const perksArmorBonusPct = typeof getTankPerksArmorBonus === 'function' ? getTankPerksArmorBonus() : 0;
  const totalArmorBonusPct = Number((equipArmorBonusPct + perksArmorBonusPct).toFixed(2));
  const finalArmor = Number((baseArmor + baseArmor * (totalArmorBonusPct / 100)).toFixed(2));

  const hullRicochet = Number(equipped.hull?.stats?.ricochet) || 0;
  const turretRicochet = Number(equipped.turret?.stats?.ricochet) || 0;
  const finalRicochet = Number(((hullRicochet + turretRicochet) / 2).toFixed(1));

  const perksHpBonusPct = typeof getTankPerksHpBonus === 'function' ? getTankPerksHpBonus() : 0;
  const totalHpBonusPct = Number((equipHpBonusPct + perksHpBonusPct).toFixed(2));
  const baseHp = Math.round(totalMass * 10);
  const maxHp = Math.round(baseHp + baseHp * (totalHpBonusPct / 100));

  const isOverweight = totalMass > loadCapacity && totalMass > 0;
  const pilotSpeedSkill = Math.max(0, Number(gameState?.skills?.charisma) || 0);
  let finalSpeedKmh = 0;

  if (baseSpeed > 0 && enginePower > 0 && totalMass > 0) {
    const hpPerTon = enginePower / totalMass;
    const powerFactor = Math.min(1.2, Math.max(0.4, hpPerTon / 25));
    const rawSpeedKmh = baseSpeed * powerFactor + pilotSpeedSkill * 0.2;
    finalSpeedKmh = Number((isOverweight ? rawSpeedKmh * 0.7 : rawSpeedKmh).toFixed(1));
  }

  const finalSpeedMs = Number((finalSpeedKmh / 3.6).toFixed(2));

  const lootCapacity = equipped.chassis
    ? Number((Math.max(5, loadCapacity - totalMass) + extraLootBonus).toFixed(2))
    : 0;


  const gun = equipped.gun;
  const damage = Number(gun?.stats?.damage) || 0;
  const penetration = Number(gun?.stats?.penetration) || 0;
  const caliber = Number(gun?.stats?.caliber) || 0;
  const range = Number(gun?.stats?.range) || 400;
  const critDamage = Number(gun?.stats?.critDamage) || 130;
  const totalCritChance = critChance + (Number(gun?.stats?.critChance) || 0);
  const reloadTime = gun ? Number(Math.max(0.5, (Number(gun.stats.reloadTime) || 3) + reloadModifier).toFixed(2)) : 0;
  const baseGunAcc = Number(gun?.stats?.baseAccuracy) || 70;
  const totalAccuracy = gun ? Math.min(99, baseGunAcc + accuracyBonus) : 0;

  const hasBrokenModule = TANK_MAIN_SLOTS.some(s => equipped[s.key] && (Number(equipped[s.key].raids) || 0) <= 0);
  const canDeploy = Boolean(equipped.chassis && equipped.hull && equipped.turret && equipped.gun && equipped.engine && !hasBrokenModule);

  return {
    equipped,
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
