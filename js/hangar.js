const TANK_MAIN_SLOTS = Array.of(
  { key: 'chassis',   title: 'Ходовая',           icon: '⛓️', group: 'Внешние узлы' },
  { key: 'hull',      title: 'Корпус',            icon: '🛡️', group: 'Внешние узлы' },
  { key: 'turret',    title: 'Башня',             icon: '🪖', group: 'Внешние узлы' },
  { key: 'gun',       title: 'Орудие',            icon: '🔫', group: 'Внешние узлы' },
  { key: 'engine',    title: 'Двигатель',         icon: '⚙️', group: 'Внутренние узлы' },
  { key: 'brainCase', title: 'Ёмкость для мозга', icon: '🧠', group: 'Внутренние узлы' }
);

const SH_TEMP_INDICES = {
  chassis:   0,
  hull:      1,
  engine:    2,
  turret:    3,
  gun:       4,
  hullExt:   5,
  subTurret: 6,
  turretExt: 7,
  artifact:  8,
  brainCase: 9
};


let shTempTotalFrames = 9;
let shTempVertical = false;
(function initShTempSprite() {
  const img = new Image();
  img.onload = () => {
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      if (img.naturalHeight > img.naturalWidth) {
        shTempVertical = true;
        shTempTotalFrames = Math.max(1, Math.round(img.naturalHeight / img.naturalWidth));
      } else {
        shTempVertical = false;
        shTempTotalFrames = Math.max(1, Math.round(img.naturalWidth / img.naturalHeight));
      }
      if (typeof renderHangar === 'function') renderHangar();
    }
  };
  img.src = 'img/sh_temp.png';
})();

function makeTempSpriteHtml(tempIdx) {
  const total = Math.max(1, shTempTotalFrames);
  const clamped = Math.min(total - 1, Math.max(0, Number(tempIdx) || 0));
  const pct = total > 1 ? (clamped * 100) / (total - 1) : 0;
  const bgSize = shTempVertical ? `100% ${total * 100}%` : `${total * 100}% 100%`;
  const bgPos = shTempVertical ? `0% ${pct}%` : `${pct}% 0%`;
  return `<div class="ht-temp-sprite" style="width:44px; height:44px; background-size:${bgSize}; background-position:${bgPos};"></div>`;
}


const BRAIN_EYE_SPRITE = {
  url: 'img/tank_parts/brain_eye.png',
  frameCount: 5,
  pivot: { x: 16, y: 31 }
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

function buildHierarchyNodeEl({ mod, title, tempIdx, onClick, onUnequip, disabled, isFixedStub = false }) {
  const card = document.createElement('div');
  const isBroken = mod && mod.category !== 'artifact' && (Number(mod.raids) || 0) <= 0;
  card.className = `ht-card${mod ? ' is-equipped' : ''}${isBroken ? ' is-broken' : ''}`;
  if (isFixedStub) card.style.opacity = '0.55';

  let artHtml = '';
  let badgeText = title;

  if (mod) {
    const rInfo = mod.rarityInfo || { id: 'common', color: '#e0e0e0' };
    const artUrl = typeof getModuleArtUrl === 'function' ? getModuleArtUrl(mod, mod.rarity) : '';
    const baseFallback = mod.art?.base || '';
    artHtml = artUrl
      ? `<img src="${artUrl}" onerror="if('${baseFallback}'){this.onerror=null;this.src='${baseFallback}';}" alt="${mod.title}">`
      : makeTempSpriteHtml(tempIdx);
    badgeText = mod.category === 'artifact'
      ? 'Вечный'
      : `${mod.raids}/${mod.stats?.maxRaids || 10}`;
    card.title = `${mod.title} (${rInfo.title})`;
    card.style.borderColor = isBroken ? '#ff595e' : rInfo.color;
  } else {
    artHtml = makeTempSpriteHtml(tempIdx);
    card.title = isFixedStub ? 'Корпус без башни (ПТ-САУ)' : `Установить: ${title}`;
  }

  card.innerHTML = `
    <div class="ht-art-box">${artHtml}</div>
    <div class="ht-badge">${badgeText}</div>
  `;

  if (mod && onUnequip && !disabled) {
    const unBtn = document.createElement('button');
    unBtn.type = 'button';
    unBtn.className = 'ht-unequip-btn';
    unBtn.textContent = '×';
    unBtn.title = 'Снять на склад';
    unBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      onUnequip();
    });
    card.appendChild(unBtn);
  }

  if (!disabled && onClick && !isFixedStub) {
    card.addEventListener('click', onClick);
  }

  return card;
}

function wrapTreeBranch(nodeEl, childBranchEls = []) {
  const wrap = document.createElement('div');
  wrap.className = 'ht-node-wrap';
  wrap.appendChild(nodeEl);

  const validChildren = childBranchEls.filter(Boolean);
  if (validChildren.length > 0) {
    const childrenRow = document.createElement('div');
    childrenRow.className = 'ht-children';
    validChildren.forEach(ch => {
      const branch = document.createElement('div');
      branch.className = 'ht-branch';
      branch.appendChild(ch);
      childrenRow.appendChild(branch);
    });
    wrap.appendChild(childrenRow);
  }
  return wrap;
}

let hangarTreeZoom = 1;

function applyHangarTreeZoom(viewport, canvasTree, newZoom) {
  if (!viewport || !canvasTree) return;
  const clamped = Math.min(1.8, Math.max(0.45, Number(newZoom) || 1));
  hangarTreeZoom = clamped;

  canvasTree.style.transform = `scale(${clamped})`;
  // Корректируем прокручиваемую область под новый масштаб
  const rawW = canvasTree.offsetWidth;
  const rawH = canvasTree.offsetHeight;
  if (rawW > 0 && rawH > 0) {
    canvasTree.style.marginRight = `${Math.round(rawW * (clamped - 1))}px`;
    canvasTree.style.marginBottom = `${Math.round(rawH * (clamped - 1))}px`;
  }
}

function enableDragScroll(el) {
  if (!el || el._dragScrollBound) return;
  el._dragScrollBound = true;

  let isDown = false;
  let startX = 0;
  let startY = 0;
  let scrollLeft = 0;
  let scrollTop = 0;

  // Перетаскивание мышью на ПК
  el.addEventListener('mousedown', (e) => {
    if (e.target.closest('.ht-card')) return;
    isDown = true;
    startX = e.pageX - el.offsetLeft;
    startY = e.pageY - el.offsetTop;
    scrollLeft = el.scrollLeft;
    scrollTop = el.scrollTop;
  });
  window.addEventListener('mouseup', () => { isDown = false; });
  el.addEventListener('mousemove', (e) => {
    if (!isDown) return;
    e.preventDefault();
    const x = e.pageX - el.offsetLeft;
    const y = e.pageY - el.offsetTop;
    el.scrollLeft = scrollLeft - (x - startX);
    el.scrollTop = scrollTop - (y - startY);
  });

  // Масштабирование колесом мыши (Ctrl + колесо)
  el.addEventListener('wheel', (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    const canvasTree = el.querySelector('.hangar-tree-canvas');
    const step = e.deltaY < 0 ? 0.1 : -0.1;
    applyHangarTreeZoom(el, canvasTree, hangarTreeZoom + step);
  }, { passive: false });

  // Щипок двумя пальцами (pinch-to-zoom) на телефоне
  let pinchStartDist = 0;
  let pinchStartZoom = 1;

  const getTouchDist = (t1, t2) => Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

  el.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2) {
      pinchStartDist = getTouchDist(e.touches[0], e.touches[1]);
      pinchStartZoom = hangarTreeZoom;
    }
  }, { passive: true });

  el.addEventListener('touchmove', (e) => {
    if (e.touches.length === 2 && pinchStartDist > 0) {
      e.preventDefault();
      const curDist = getTouchDist(e.touches[0], e.touches[1]);
      const ratio = curDist / pinchStartDist;
      const canvasTree = el.querySelector('.hangar-tree-canvas');
      applyHangarTreeZoom(el, canvasTree, pinchStartZoom * ratio);
    }
  }, { passive: false });

  el.addEventListener('touchend', (e) => {
    if (e.touches.length < 2) {
      pinchStartDist = 0;
    }
  }, { passive: true });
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
      engine: null, brainCase: null, hullGun: null,
      hullExternal: [], turretExternal: [], subTurretGuns: {}, internal: [], artifacts: []
    };
  }
  if (!Array.isArray(gameState.tank.hullExternal)) gameState.tank.hullExternal = [];
  if (!Array.isArray(gameState.tank.turretExternal)) gameState.tank.turretExternal = [];
  if (!Array.isArray(gameState.tank.artifacts)) gameState.tank.artifacts = [];

  const equipped = {};
  TANK_MAIN_SLOTS.forEach(s => {
    equipped[s.key] = getCraftedModuleByUid(gameState.tank[s.key]);
  });

  const isBrainPowered = Boolean(equipped.brainCase);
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


  const brainStatusHtml = equipped.brainCase
    ? '<span style="color:#8ac926;">ON</span>'
    : '<span style="color:#aaa;">Нет</span>';

  const speedText = !equipped.chassis || !equipped.engine
    ? '0 км/ч'
    : (isOverweight
      ? `${combatStats.finalSpeedKmh} км/ч (Перегруз!)`
      : `${combatStats.finalSpeedKmh} км/ч`);
      // : `${combatStats.finalSpeedKmh} км/ч (${combatStats.finalSpeedMs} м/с)`); 

  const finalReload = combatStats.weapons.length > 0 ? `${combatStats.reloadTime.toFixed(2)} с` : '—';

  statsBox.innerHTML = `
    <div>❤️ <b>${combatStats.maxHp} ОЗ</b>${hpBonusNote}</div>
    <div>🛡️ <b>${combatStats.finalArmor} мм</b>${armorBonusNote}</div>
    <div>⚡ <b>${speedText}</b></div>
    <div>💥 <b>${combatStats.damageLabel} / ${combatStats.penetration} мм</b></div>
    <div>⏱ <b>${finalReload}</b></div>
    <div>🎯 <b>${combatStats.totalAccuracy}% / ${combatStats.totalCritChance}%</b></div>
    <div>🎒 <b>${combatStats.lootCapacity} т</b></div>
  `;
  // statsBox.innerHTML = `
  //   <div>❤️ <b>${combatStats.maxHp} ОЗ</b>${hpBonusNote}</div>
  //   <div>⚖️ <b>${combatStats.totalMass} т</b></div>
  //   <div>🏋️ <b>${combatStats.loadCapacity} т</b></div>
  //   <div>🛡️ <b>${combatStats.finalArmor} мм</b>${armorBonusNote}</div>
  //   <div>⚡ <b>${speedText}</b></div>
  //   <div>💥 <b>${combatStats.damageLabel} / ${combatStats.penetration} мм</b></div>
  //   <div>⏱ <b>${finalReload}</b></div>
  //   <div>🎯 <b>${combatStats.totalAccuracy}% / ${combatStats.totalCritChance}%</b></div>
  //   <div>👁️ <b>${brainStatusHtml}</b></div>
  //   <div>🎒 <b>${combatStats.lootCapacity} т</b></div>
  // `;

  const prevViewport = slotsGrid.querySelector('.hangar-tree-viewport');
  const savedScrollLeft = prevViewport ? prevViewport.scrollLeft : 0;
  const savedScrollTop = prevViewport ? prevViewport.scrollTop : 0;

  slotsGrid.innerHTML = '';

  const treeBox = document.createElement('div');
  treeBox.className = 'hangar-tree-box';

  const autoBar = document.createElement('div');
  autoBar.id = 'hangarAutoActionsBar';
  autoBar.className = 'hangar-tree-actions';
  autoBar.innerHTML = `
    <button type="button" id="btnHangarAutoBuild" class="btn-buy" style="flex:1; padding:5px 6px; font-size:11px;">⚡ Автосбор</button>
    <button type="button" id="btnHangarRepairAll" class="btn-buy" style="flex:1; padding:5px 6px; font-size:11px; background:#3a86ff;">🔧 Починить всё</button>
    <button type="button" id="btnHangarDisassemble" class="btn-small" style="flex:1; padding:5px 6px; font-size:11px;">🗑️ Разобрать</button>
  `;
  autoBar.querySelector('#btnHangarAutoBuild').addEventListener('click', autoAssembleTank);
  autoBar.querySelector('#btnHangarRepairAll').addEventListener('click', () => {
    if (typeof openRepairAllModal === 'function') openRepairAllModal();
  });
  autoBar.querySelector('#btnHangarDisassemble').addEventListener('click', disassembleTank);
  autoBar.querySelectorAll('button').forEach(b => { b.disabled = onExpedition; });
  treeBox.appendChild(autoBar);

  const viewport = document.createElement('div');
  viewport.className = 'hangar-tree-viewport';
  enableDragScroll(viewport);


  const canvasTree = document.createElement('div');
  canvasTree.className = 'hangar-tree-canvas';

  const topRow = document.createElement('div');
  topRow.className = 'hangar-tree-top-row';

  const engineCard = buildHierarchyNodeEl({
    mod: equipped.engine,
    title: 'Двигатель',
    tempIdx: SH_TEMP_INDICES.engine,
    onClick: () => openEquipModuleModal('engine', 'Двигатель'),
    onUnequip: () => unequipTankModule('engine'),
    disabled: onExpedition
  });
  topRow.appendChild(wrapTreeBranch(engineCard));

  let hullBranch = null;
  if (equipped.chassis) {
    const hullChildren = [];

    if (equipped.hull) {
      const hullMod = equipped.hull;

      const hasTurretMount = Boolean(hullMod.art?.turretAnchor);
      if (hasTurretMount) {
        const turretChildren = [];
        if (equipped.turret) {
          const tMod = equipped.turret;

          turretChildren.push(wrapTreeBranch(buildHierarchyNodeEl({
            mod: equipped.gun,
            title: 'Орудие',
            tempIdx: SH_TEMP_INDICES.gun,
            onClick: () => openEquipModuleModal('gun', 'Орудие башни'),
            onUnequip: () => unequipTankModule('gun'),
            disabled: onExpedition
          })));

          if (tMod.art?.brainAnchor) {
            turretChildren.push(wrapTreeBranch(buildHierarchyNodeEl({
              mod: equipped.brainCase,
              title: 'Мозг',
              tempIdx: SH_TEMP_INDICES.brainCase,
              onClick: () => openEquipModuleModal('brainCase', 'Ёмкость для мозга'),
              onUnequip: () => unequipTankModule('brainCase'),
              disabled: onExpedition
            })));
          }


          const tExtSlots = tMod.art?.externalSlots || [];
          tExtSlots.forEach((slotCfg, idx) => {
            const uid = gameState.tank.turretExternal[idx] || null;
            const extMod = getCraftedModuleByUid(uid);
            const isTurretSlot = Boolean(slotCfg?.turretOnly);
            const subChildren = [];

            if (extMod && extMod.category === 'turret') {
              const subGunUid = gameState.tank.subTurretGuns?.[extMod.uid] || null;
              const subGun = getCraftedModuleByUid(subGunUid);
              subChildren.push(wrapTreeBranch(buildHierarchyNodeEl({
                mod: subGun,
                title: 'Орудие',
                tempIdx: SH_TEMP_INDICES.gun,
                onClick: () => openEquipSubTurretGunModal(extMod, 'turret', idx),
                onUnequip: () => unequipSubTurretGun(extMod.uid),
                disabled: onExpedition
              })));
            }

            const extCard = buildHierarchyNodeEl({
              mod: extMod,
              title: isTurretSlot ? 'Мал. башня' : 'Обвес башни',
              tempIdx: isTurretSlot ? SH_TEMP_INDICES.subTurret : SH_TEMP_INDICES.turretExt,
              onClick: () => openEquipExternalModal('turret', 'turretExternal', idx, isTurretSlot ? 'Малая башня' : `Обвес башни #${idx + 1}`),
              onUnequip: () => unequipExternalModule('turretExternal', idx),
              disabled: onExpedition
            });
            turretChildren.push(wrapTreeBranch(extCard, subChildren));
          });
        }

        const turretCard = buildHierarchyNodeEl({
          mod: equipped.turret,
          title: 'Башня',
          tempIdx: SH_TEMP_INDICES.turret,
          onClick: () => openEquipModuleModal('turret', 'Основная башня'),
          onUnequip: () => unequipTankModule('turret'),
          disabled: onExpedition
        });
        hullChildren.push(wrapTreeBranch(turretCard, turretChildren));
      } else {
        const stubCard = buildHierarchyNodeEl({
          mod: null,
          title: 'ПТ-рубка',
          tempIdx: SH_TEMP_INDICES.turret,
          isFixedStub: true,
          disabled: true
        });
        hullChildren.push(wrapTreeBranch(stubCard));
      }

      if (hullMod.stats?.hullMaxCaliber) {
        const hullGun = getCraftedModuleByUid(gameState.tank.hullGun);
        hullChildren.push(wrapTreeBranch(buildHierarchyNodeEl({
          mod: hullGun,
          title: 'Курс. орудие',
          tempIdx: SH_TEMP_INDICES.gun,
          onClick: () => openEquipHullGunModal(hullMod),
          onUnequip: () => unequipHullGun(),
          disabled: onExpedition
        })));
      }

      const hExtSlots = hullMod.art?.externalSlots || [];
      hExtSlots.forEach((slotCfg, idx) => {
        const uid = gameState.tank.hullExternal[idx] || null;
        const extMod = getCraftedModuleByUid(uid);
        const isTurretSlot = Boolean(slotCfg?.turretOnly);
        const subChildren = [];

        if (extMod && extMod.category === 'turret') {
          const subGunUid = gameState.tank.subTurretGuns?.[extMod.uid] || null;
          const subGun = getCraftedModuleByUid(subGunUid);
          subChildren.push(wrapTreeBranch(buildHierarchyNodeEl({
            mod: subGun,
            title: 'Орудие',
            tempIdx: SH_TEMP_INDICES.gun,
            onClick: () => openEquipSubTurretGunModal(extMod, 'hull', idx),
            onUnequip: () => unequipSubTurretGun(extMod.uid),
            disabled: onExpedition
          })));
        }

        const extCard = buildHierarchyNodeEl({
          mod: extMod,
          title: isTurretSlot ? 'Мал. башня' : 'Обвес',
          tempIdx: isTurretSlot ? SH_TEMP_INDICES.subTurret : SH_TEMP_INDICES.hullExt,
          onClick: () => openEquipExternalModal('hull', 'hullExternal', idx, isTurretSlot ? 'Малая башня (Корпус)' : `Обвес корпуса #${idx + 1}`),
          onUnequip: () => unequipExternalModule('hullExternal', idx),
          disabled: onExpedition
        });
        hullChildren.push(wrapTreeBranch(extCard, subChildren));
      });
    }

    const hullCard = buildHierarchyNodeEl({
      mod: equipped.hull,
      title: 'Корпус',
      tempIdx: SH_TEMP_INDICES.hull,
      onClick: () => openEquipModuleModal('hull', 'Корпус'),
      onUnequip: () => unequipTankModule('hull'),
      disabled: onExpedition
    });
    hullBranch = wrapTreeBranch(hullCard, hullChildren);
  }

  const chassisCard = buildHierarchyNodeEl({
    mod: equipped.chassis,
    title: 'Ходовая',
    tempIdx: SH_TEMP_INDICES.chassis,
    onClick: () => openEquipModuleModal('chassis', 'Ходовая'),
    onUnequip: () => unequipTankModule('chassis'),
    disabled: onExpedition
  });
  topRow.appendChild(wrapTreeBranch(chassisCard, [hullBranch]));
  canvasTree.appendChild(topRow);

  const artifactSlotsTotal = combatStats.artifactSlots || 0;
  if (gameState.tank.artifacts.length > artifactSlotsTotal) {
    gameState.tank.artifacts = gameState.tank.artifacts.slice(0, artifactSlotsTotal);
  }

  if (artifactSlotsTotal > 0) {
    const artBar = document.createElement('div');
    artBar.className = 'hangar-artifacts-bar';
    for (let i = 0; i < artifactSlotsTotal; i++) {
      const artUid = gameState.tank.artifacts[i] || null;
      const artMod = getCraftedModuleByUid(artUid);
      const artCard = buildHierarchyNodeEl({
        mod: artMod,
        title: `Артефакт #${i + 1}`,
        tempIdx: SH_TEMP_INDICES.artifact,
        onClick: () => openEquipArtifactModal(i),
        onUnequip: () => unequipArtifactModule(i),
        disabled: onExpedition
      });
      artBar.appendChild(artCard);
    }
    canvasTree.appendChild(artBar);
  }

  viewport.appendChild(canvasTree);
  treeBox.appendChild(viewport);
  slotsGrid.appendChild(treeBox);

  applyHangarTreeZoom(viewport, canvasTree, hangarTreeZoom);
  viewport.scrollLeft = savedScrollLeft;
  viewport.scrollTop = savedScrollTop;

  requestAnimationFrame(() => {
    applyHangarTreeZoom(viewport, canvasTree, hangarTreeZoom);
    viewport.scrollLeft = savedScrollLeft;
    viewport.scrollTop = savedScrollTop;
  });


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
    return;
  }

  renderTankPreviewCanvas(canvas, lastRenderedEquipped);
}
function buildModuleStatsRowsHtml(mod) {
  const metaOrder = typeof MODULE_STAT_META !== 'undefined' ? Object.keys(MODULE_STAT_META) : [];
  const statKeys = Object.keys(mod.stats || {}).sort((a, b) => {
    const ia = metaOrder.indexOf(a);
    const ib = metaOrder.indexOf(b);
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
  });

  return statKeys.map(key => {
    const val = mod.stats?.[key];
    if (val === undefined || val === null) return '';
    const meta = (typeof MODULE_STAT_META !== 'undefined' && MODULE_STAT_META[key]) || { label: key, unit: '' };
    const sign = (key === 'armorBonus' || key === 'hpBonus' || key === 'accuracy' || key === 'reloadBonus') && val > 0 ? '+' : '';
    const valColor = val < 0 ? '#ff595e' : '#8ac926';
    return `<div style="display:flex; justify-content:space-between; gap:4px;">
      <span style="color:#aaa; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${meta.label}:</span>
      <b style="color:${valColor}; white-space:nowrap;">${sign}${val} ${meta.unit}</b>
    </div>`;
  }).join('');
}

function renderPickOptionCard({ mod, blockedReason, onSelect }) {
  const rInfo = mod.rarityInfo || { id: 'common', title: 'Обычный', color: '#e0e0e0' };
  const artUrl = typeof getModuleArtUrl === 'function' ? getModuleArtUrl(mod, mod.rarity) : '';
  const baseFallback = mod.art?.base || '';
  const isArtifact = mod.category === 'artifact';

  const itemEl = document.createElement('div');
  itemEl.className = `equip-pick-card${blockedReason ? ' is-disabled' : ''}`;

  const artInner = artUrl
    ? `<img src="${artUrl}" onerror="if('${baseFallback}'){this.onerror=null;this.src='${baseFallback}';}" alt="${mod.title}">`
    : `<span style="font-size:28px;">${isArtifact ? '💠' : '⚙️'}</span>`;

  const raidsLine = isArtifact
    ? `<span style="color:#8ac926;">Вечный</span>`
    : `Ресурс: <b>${mod.raids}/${mod.stats?.maxRaids || 10}</b>`;

  itemEl.innerHTML = `
    <div class="equip-pick-head">
      <div class="shop-item-art rarity-${rInfo.id} equip-pick-art-btn" style="margin:0;" title="${blockedReason ? blockedReason : 'Нажмите на картинку, чтобы установить'}">
        ${artInner}
      </div>
      <div style="flex:1; min-width:0; text-align:left;">
        <div style="font-size:13px; font-weight:800; color:${rInfo.color}; line-height:1.25; word-wrap:break-word;">${mod.title}</div>
        <div style="font-size:11px; color:#bbb; margin-top:2px;">${rInfo.title} • ${raidsLine}</div>
        ${blockedReason ? `<div style="color:#ff595e; font-size:11px; margin-top:3px; font-weight:700;">${blockedReason}</div>` : ''}
      </div>
    </div>
    <div class="equip-pick-stats">${buildModuleStatsRowsHtml(mod)}</div>
  `;

  if (!blockedReason) {
    const artBtn = itemEl.querySelector('.equip-pick-art-btn');
    if (artBtn) artBtn.addEventListener('click', onSelect);
  }

  return itemEl;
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
    list.innerHTML = `<p style="color: #aaa; font-size: 13px; text-align: center; padding: 12px;">На складе нет свободных исправных модулей категории «${categoryTitle}».</p>`;
    modal.classList.remove('hidden');
    return;
  }

  available.forEach(mod => {
    let blockedReason = '';
    if (categoryKey === 'gun' && equippedTurret?.stats?.maxCaliber && mod.stats?.caliber) {
      if (mod.stats.caliber > equippedTurret.stats.maxCaliber) {
        blockedReason = `⚠️ Калибр ${mod.stats.caliber} мм > макс. для башни (${equippedTurret.stats.maxCaliber} мм)`;
      }
    }

    const card = renderPickOptionCard({
      mod,
      blockedReason,
      onSelect: () => {
        const oldUid = gameState.tank[categoryKey];
        if (oldUid && oldUid !== mod.uid) {
          const uidsToFree = new Set([oldUid]);

          if (categoryKey === 'hull') {
            ['turret', 'gun', 'hullGun', 'brainCase'].forEach(k => {
              if (gameState.tank[k]) uidsToFree.add(gameState.tank[k]);
            });
            (gameState.tank.hullExternal || []).forEach(u => { if (u) uidsToFree.add(u); });
            (gameState.tank.turretExternal || []).forEach(u => { if (u) uidsToFree.add(u); });
            Object.values(gameState.tank.subTurretGuns || {}).forEach(u => { if (u) uidsToFree.add(u); });
            (gameState.tank.artifacts || []).forEach(u => { if (u) uidsToFree.add(u); });
          } else if (categoryKey === 'turret') {
            ['gun', 'brainCase'].forEach(k => {
              if (gameState.tank[k]) uidsToFree.add(gameState.tank[k]);
            });
            (gameState.tank.turretExternal || []).forEach(u => {
              if (u) {
                uidsToFree.add(u);
                if (gameState.tank.subTurretGuns?.[u]) uidsToFree.add(gameState.tank.subTurretGuns[u]);
              }
            });
          }

          let freedSpace = 0;
          uidsToFree.forEach(u => {
            const m = getCraftedModuleByUid(u);
            freedSpace += m && typeof getModuleStorageSize === 'function' ? getModuleStorageSize(m.id) : 1;
          });
          const newModSpace = typeof getModuleStorageSize === 'function' ? getModuleStorageSize(mod.id) : 1;
          const netNeeded = Math.max(0, freedSpace - newModSpace);

          if (typeof getStorageUsed === 'function' && typeof getStorageCapacity === 'function') {
            if (getStorageUsed() + netNeeded > getStorageCapacity()) {
              if (typeof showGameAlert === 'function') {
                showGameAlert('📦', 'Склад переполнен', `Для замены узла и снятия его навесного оборудования нужно ещё ${netNeeded} ед. места на складе!`);
              }
              return;
            }
          }

          if (categoryKey === 'hull') {
            gameState.tank.hullGun = null;
            gameState.tank.turret = null;
            gameState.tank.gun = null;
            gameState.tank.brainCase = null;
            gameState.tank.hullExternal = [];
            gameState.tank.turretExternal = [];
            gameState.tank.subTurretGuns = {};
            gameState.tank.artifacts = [];
          } else if (categoryKey === 'turret') {
            (gameState.tank.turretExternal || []).forEach(u => {
              if (u && gameState.tank.subTurretGuns) delete gameState.tank.subTurretGuns[u];
            });
            gameState.tank.gun = null;
            gameState.tank.brainCase = null;
            gameState.tank.turretExternal = [];
          }
        }

        gameState.tank[categoryKey] = mod.uid;
        modal.classList.add('hidden');
        saveGame();
        renderHangar();
        if (typeof renderStorage === 'function') renderStorage();
        if (typeof renderBunkerMiniTank === 'function') renderBunkerMiniTank();
      }

    });
    list.appendChild(card);
  });

  modal.classList.remove('hidden');
}

function unequipTankModule(categoryKey) {
  const uid = gameState.tank?.[categoryKey];
  if (!uid) return;

  const uidsToRemove = new Set([uid]);

  if (categoryKey === 'chassis') {
    ['hull', 'turret', 'gun', 'hullGun', 'brainCase'].forEach(k => {
      if (gameState.tank[k]) uidsToRemove.add(gameState.tank[k]);
    });
    (gameState.tank.hullExternal || []).forEach(u => { if (u) uidsToRemove.add(u); });
    (gameState.tank.turretExternal || []).forEach(u => { if (u) uidsToRemove.add(u); });
    Object.values(gameState.tank.subTurretGuns || {}).forEach(u => { if (u) uidsToRemove.add(u); });
    (gameState.tank.artifacts || []).forEach(u => { if (u) uidsToRemove.add(u); });
  } else if (categoryKey === 'hull') {
    ['turret', 'gun', 'hullGun', 'brainCase'].forEach(k => {
      if (gameState.tank[k]) uidsToRemove.add(gameState.tank[k]);
    });
    (gameState.tank.hullExternal || []).forEach(u => { if (u) uidsToRemove.add(u); });
    (gameState.tank.turretExternal || []).forEach(u => { if (u) uidsToRemove.add(u); });
    Object.values(gameState.tank.subTurretGuns || {}).forEach(u => { if (u) uidsToRemove.add(u); });
    (gameState.tank.artifacts || []).forEach(u => { if (u) uidsToRemove.add(u); });
  } else if (categoryKey === 'turret') {
    ['gun', 'brainCase'].forEach(k => {
      if (gameState.tank[k]) uidsToRemove.add(gameState.tank[k]);
    });
    (gameState.tank.turretExternal || []).forEach(u => {
      if (u) {
        uidsToRemove.add(u);
        if (gameState.tank.subTurretGuns?.[u]) uidsToRemove.add(gameState.tank.subTurretGuns[u]);
      }
    });
  }

  let totalSpaceNeeded = 0;
  uidsToRemove.forEach(u => {
    const m = getCraftedModuleByUid(u);
    totalSpaceNeeded += m && typeof getModuleStorageSize === 'function' ? getModuleStorageSize(m.id) : 1;
  });

  if (typeof getStorageUsed === 'function' && typeof getStorageCapacity === 'function') {
    if (getStorageUsed() + totalSpaceNeeded > getStorageCapacity()) {
      if (typeof showGameAlert === 'function') {
        showGameAlert('📦', 'Склад переполнен', `Для снятия узла и его навесного оборудования нужно ${totalSpaceNeeded} ед. свободного места на складе!`);
      }
      return;
    }
  }

  if (categoryKey === 'chassis' || categoryKey === 'hull') {
    if (categoryKey === 'chassis') gameState.tank.chassis = null;
    gameState.tank.hull = null;
    gameState.tank.hullGun = null;
    gameState.tank.turret = null;
    gameState.tank.gun = null;
    gameState.tank.brainCase = null;
    gameState.tank.hullExternal = [];
    gameState.tank.turretExternal = [];
    gameState.tank.subTurretGuns = {};
    gameState.tank.artifacts = [];
  } else if (categoryKey === 'turret') {
    (gameState.tank.turretExternal || []).forEach(u => {
      if (u && gameState.tank.subTurretGuns) delete gameState.tank.subTurretGuns[u];
    });
    gameState.tank.turret = null;
    gameState.tank.gun = null;
    gameState.tank.brainCase = null;
    gameState.tank.turretExternal = [];
  } else {
    gameState.tank[categoryKey] = null;
  }

  saveGame();
  renderHangar();
  if (typeof renderStorage === 'function') renderStorage();
  if (typeof renderBunkerMiniTank === 'function') renderBunkerMiniTank();
}

function openEquipExternalModal(mountTarget, arrKey, slotIndex, slotTitle) {
  const modal = document.getElementById('buildModal');
  const list = document.getElementById('buildOptionsList');
  if (!modal || !list) return;

  const headerTitle = modal.querySelector('.modal-header h3, .modal-header h4');
  if (headerTitle) headerTitle.textContent = slotTitle;

  const equippedUids = typeof getEquippedModuleUids === 'function' ? getEquippedModuleUids() : new Set();
  const parentMod = mountTarget === 'hull'
    ? getCraftedModuleByUid(gameState.tank?.hull)
    : getCraftedModuleByUid(gameState.tank?.turret);
  const slotCfg = parentMod?.art?.externalSlots?.[slotIndex];

  const available = (Array.isArray(gameState.craftedItems) ? gameState.craftedItems : [])
    .filter(entry => typeof entry === 'object' && !equippedUids.has(entry.uid) && (Number(entry.raids) || 0) > 0)
    .map(entry => {
      const inst = getInstanceModuleData(entry.id, entry.rarity);
      if (!inst) return null;
      if (inst.category === 'external') {
        if (slotCfg?.turretOnly) return null;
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
    const card = renderPickOptionCard({
      mod,
      blockedReason: '',
      onSelect: () => {
        if (!Array.isArray(gameState.tank[arrKey])) gameState.tank[arrKey] = [];
        const oldUid = gameState.tank[arrKey][slotIndex];

        if (oldUid && oldUid !== mod.uid) {
          const oldMod = getCraftedModuleByUid(oldUid);
          const subGunUid = gameState.tank?.subTurretGuns?.[oldUid] || null;
          const subGunMod = subGunUid ? getCraftedModuleByUid(subGunUid) : null;

          const freedSpace =
            (oldMod && typeof getModuleStorageSize === 'function' ? getModuleStorageSize(oldMod.id) : 1) +
            (subGunMod ? (typeof getModuleStorageSize === 'function' ? getModuleStorageSize(subGunMod.id) : 1) : 0);
          const newModSpace = typeof getModuleStorageSize === 'function' ? getModuleStorageSize(mod.id) : 1;
          const netNeeded = Math.max(0, freedSpace - newModSpace);

          if (typeof getStorageUsed === 'function' && typeof getStorageCapacity === 'function') {
            if (getStorageUsed() + netNeeded > getStorageCapacity()) {
              if (typeof showGameAlert === 'function') {
                showGameAlert('📦', 'Склад переполнен', `Для замены обвеса нужно ещё ${netNeeded} ед. свободного места на складе!`);
              }
              return;
            }
          }

          if (subGunUid && gameState.tank.subTurretGuns) {
            delete gameState.tank.subTurretGuns[oldUid];
          }
        }

        gameState.tank[arrKey][slotIndex] = mod.uid;
        modal.classList.add('hidden');
        saveGame();
        renderHangar();
        if (typeof renderStorage === 'function') renderStorage();
        if (typeof renderBunkerMiniTank === 'function') renderBunkerMiniTank();
      }

    });
    list.appendChild(card);
  });

  modal.classList.remove('hidden');
}

function unequipExternalModule(arrKey, slotIndex) {
  const uid = gameState.tank?.[arrKey]?.[slotIndex];
  if (!uid) return;

  const subGunUid = gameState.tank?.subTurretGuns?.[uid] || null;
  const mod = getCraftedModuleByUid(uid);
  const subGunMod = subGunUid ? getCraftedModuleByUid(subGunUid) : null;

  const spaceNeeded = (mod && typeof getModuleStorageSize === 'function' ? getModuleStorageSize(mod.id) : 1) +
    (subGunMod ? (typeof getModuleStorageSize === 'function' ? getModuleStorageSize(subGunMod.id) : 1) : 0);

  if (typeof getStorageUsed === 'function' && typeof getStorageCapacity === 'function') {
    if (getStorageUsed() + spaceNeeded > getStorageCapacity()) {
      if (typeof showGameAlert === 'function') {
        showGameAlert('📦', 'Склад переполнен', `Для снятия нужно ${spaceNeeded} ед. свободного места на складе!`);
      }
      return;
    }
  }

  if (subGunUid && gameState.tank.subTurretGuns) {
    delete gameState.tank.subTurretGuns[uid];
  }
  gameState.tank[arrKey][slotIndex] = null;
  saveGame();
  renderHangar();
  if (typeof renderStorage === 'function') renderStorage();
  if (typeof renderBunkerMiniTank === 'function') renderBunkerMiniTank();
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
    let blockedReason = '';
    const totalSubMass = (Number(subTurret.stats?.mass) || 0) + (Number(gun.stats?.mass) || 0);
    if (subTurret.stats?.maxCaliber && gun.stats?.caliber > subTurret.stats.maxCaliber) {
      blockedReason = `⚠️ Калибр ${gun.stats.caliber} мм > макс. (${subTurret.stats.maxCaliber} мм)`;
    } else if (totalSubMass > maxMountMass) {
      blockedReason = `⚠️ Общий вес башенки с пушкой (${totalSubMass.toFixed(2)} т) > лимита (${maxMountMass} т)`;
    }

    const card = renderPickOptionCard({
      mod: gun,
      blockedReason,
      onSelect: () => {
        if (!gameState.tank.subTurretGuns) gameState.tank.subTurretGuns = {};
        gameState.tank.subTurretGuns[subTurret.uid] = gun.uid;
        modal.classList.add('hidden');
        saveGame();
        renderHangar();
        if (typeof renderStorage === 'function') renderStorage();
        if (typeof renderBunkerMiniTank === 'function') renderBunkerMiniTank();
      }
    });
    list.appendChild(card);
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
  if (typeof renderBunkerMiniTank === 'function') renderBunkerMiniTank();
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
    let blockedReason = '';
    if (gun.stats?.caliber > maxCal) {
      blockedReason = `⚠️ Калибр ${gun.stats.caliber} мм > макс. для корпуса (${maxCal} мм)`;
    }

    const card = renderPickOptionCard({
      mod: gun,
      blockedReason,
      onSelect: () => {
        gameState.tank.hullGun = gun.uid;
        modal.classList.add('hidden');
        saveGame();
        renderHangar();
        if (typeof renderStorage === 'function') renderStorage();
        if (typeof renderBunkerMiniTank === 'function') renderBunkerMiniTank();
      }
    });
    list.appendChild(card);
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
  if (typeof renderBunkerMiniTank === 'function') renderBunkerMiniTank();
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
    list.innerHTML = `<p style="color: #aaa; font-size: 13px; text-align: center; padding: 12px;">На складе нет свободных артефактов.</p>`;
    modal.classList.remove('hidden');
    return;
  }

  available.forEach(mod => {
    const card = renderPickOptionCard({
      mod,
      blockedReason: '',
      onSelect: () => {
        if (!Array.isArray(gameState.tank.artifacts)) gameState.tank.artifacts = Array.of();
        gameState.tank.artifacts[slotIndex] = mod.uid;
        modal.classList.add('hidden');
        saveGame();
        renderHangar();
        if (typeof renderStorage === 'function') renderStorage();
      }
    });
    list.appendChild(card);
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

  const pool = gameState.craftedItems
    .filter(entry => typeof entry === 'object' && entry.uid && (Number(entry.raids) || 0) > 0)
    .map(entry => {
      const inst = getInstanceModuleData(entry.id, entry.rarity);
      if (!inst || inst.category === 'artifact' || inst.category === 'external') return null;
      const isSubTurret = (gameState.tank?.hullExternal || []).includes(entry.uid) ||
                          (gameState.tank?.turretExternal || []).includes(entry.uid);
      const isSubGun = Object.values(gameState.tank?.subTurretGuns || {}).includes(entry.uid) ||
                       gameState.tank?.hullGun === entry.uid;
      if (isSubTurret || isSubGun) return null;
      return { ...inst, uid: entry.uid, raids: entry.raids };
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
  const bestBrainCase = pickBestFor('brainCase');

  gameState.tank.chassis   = bestChassis ? bestChassis.uid : null;
  gameState.tank.hull      = bestHull ? bestHull.uid : null;
  gameState.tank.turret    = bestTurret ? bestTurret.uid : null;
  gameState.tank.gun       = bestGun ? bestGun.uid : null;
  gameState.tank.engine    = bestEngine ? bestEngine.uid : null;
  gameState.tank.brainCase = bestBrainCase ? bestBrainCase.uid : null;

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

    if (hgImg && hImg) {
      const hgAnchor = hullMod.art?.hullGunAnchor || { x: hImg.width - 4, y: Math.floor(hImg.height / 2) };
      const hgPivot = hullGunMod.art?.mountPivot || { x: 6, y: Math.floor(hgImg.height / 2) };
      const hgLeft = hLeft + (hgAnchor.x - hgPivot.x) * scale;
      const hgTop = hTop + (hgAnchor.y - hgPivot.y) * scale + rumbleY;
      ctx.drawImage(hgImg, hgLeft, hgTop, hgImg.width * scale, hgImg.height * scale);
    }

    if (gImg && tImg) {
      const gAnchor = turretMod.art?.gunAnchor || { x: tImg.width - 4, y: Math.floor(tImg.height / 2) };
      const gPivot = gunMod.art?.mountPivot || { x: 6, y: Math.floor(gImg.height / 2) };
      const gLeft = tLeft + (gAnchor.x - gPivot.x) * scale;
      const gTop = tTop + (gAnchor.y - gPivot.y) * scale + rumbleY;
      ctx.drawImage(gImg, gLeft, gTop, gImg.width * scale, gImg.height * scale);
    }

    if (hImg) {
      ctx.drawImage(hImg, hLeft, hTop + rumbleY, hImg.width * scale, hImg.height * scale);
    }

    if (chImg) {
      ctx.drawImage(chImg, chLeft, chTop, chImg.width * scale, chImg.height * scale);
    }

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

    if (tImg) {
      ctx.drawImage(tImg, tLeft, tTop + rumbleY, tImg.width * scale, tImg.height * scale);

      const tSlots = turretMod.art?.externalSlots || [];
      turretExtImgs.forEach((extImg, idx) => {
        const extMod = turretExtMods[idx];
        if (!extImg || !extMod) return;
        const slotPos = tSlots[idx] || { x: Math.floor(tImg.width / 2), y: 2 };

        if (extMod.category === 'turret') {
          const subPivot = extMod.art?.bottomPivot || { x: Math.floor(extImg.width / 2), y: extImg.height };
          const subLeft = tLeft + (slotPos.x - subPivot.x) * scale;
          const subTop = tTop + (slotPos.y - subPivot.y) * scale + rumbleY;

          const subGunImg = subGunImgs[idx];
          const subGunMod = subTurretGunMods[idx];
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
          const eLeft = tLeft + (slotPos.x - extPivot.x) * scale;
          const eTop = tTop + (slotPos.y - extPivot.y) * scale + rumbleY;
          ctx.drawImage(extImg, eLeft, eTop, extImg.width * scale, extImg.height * scale);
        }
      });
    }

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
    const isEyeActive = Boolean(gameState?.tank?.turret && gameState?.tank?.brainCase);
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

  const isBrainPowered = Boolean(equipped.brainCase);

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
    if ((Number(mod.raids) || 0) <= 0) return;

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

  const subTurrets = Array.of();
  const subGuns = Array.of();

  const hullExtUids = Array.isArray(gameState.tank?.hullExternal) ? gameState.tank.hullExternal : Array.of();
  const turretExtUids = Array.isArray(gameState.tank?.turretExternal) ? gameState.tank.turretExternal : Array.of();

  [...hullExtUids, ...turretExtUids].forEach(uid => {
    const extMod = getCraftedModuleByUid(uid);
    if (!extMod || !extMod.stats) return;

    totalMass += Number(extMod.stats.mass) || 0;
    if ((Number(extMod.raids) || 0) <= 0) return;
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

  const perksHpBonusPct = typeof getTankPerksHpBonus === 'function' ? getTankPerksHpBonus() : 0;
  const totalHpBonusPct = Number((equipHpBonusPct + perksHpBonusPct).toFixed(2));
  const baseHp = Math.round(totalMass * 10);
  const maxHp = Math.round(baseHp + baseHp * (totalHpBonusPct / 100));

  const isOverweight = totalMass > loadCapacity && totalMass > 0;
  // Множитель расхода топлива: растёт от массы, слабого двигателя и перегруза
  let fuelMultiplier = 1;
  if (totalMass > 0 && enginePower > 0) {
    const hpPerTon = enginePower / totalMass;
    // Тяжёлая машина требует больше топлива (+2% за каждую тонну свыше 5 т)
    const massFactor = 1 + Math.max(0, totalMass - 5) * 0.02;
    // Слабый двигатель (< 20 л.с./т) работает на износ и жжёт больше топлива (до +50%)
    const strainFactor = hpPerTon < 20
      ? 1 + Math.min(0.5, (20 - hpPerTon) * 0.03)
      : 1;
    // Перегруз ходовой добавляет ещё +30% к расходу
    const weightPenalty = isOverweight ? 1.3 : 1;
    fuelMultiplier = Number((massFactor * strainFactor * weightPenalty).toFixed(2));
  }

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

  const perksLootBonus = typeof getTankPerksLootBonus === 'function' ? getTankPerksLootBonus() : 0;
  const lootCapacity = equipped.chassis
    ? Number((Math.max(5, loadCapacity - totalMass) + extraLootBonus + perksLootBonus).toFixed(2))
    : 0;

  const perksAccBonus = typeof getTankPerksAccuracyBonus === 'function' ? getTankPerksAccuracyBonus() : 0;
  const perksCritBonus = typeof getTankPerksCritBonus === 'function' ? getTankPerksCritBonus() : 0;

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
      critDamage: Number(g.stats?.critDamage) || 130,
      fuelMultiplier
    };
  });

  const primaryWeapon = weapons.at(0) || null;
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

  const canDeploy = Boolean(
    equipped.chassis &&
    equipped.hull &&
    equipped.turret &&
    equipped.gun &&
    equipped.engine &&
    equipped.brainCase &&
    !hasBrokenModule
  );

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
    fuelMultiplier,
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
  renderTankPreviewCanvas(miniCanvas, eq, 0.3);
}
