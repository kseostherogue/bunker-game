const TANK_MAIN_SLOTS = Array.of(
  { key: 'chassis', title: 'Ходовая', icon: '⛓️' },
  { key: 'hull',    title: 'Корпус',  icon: '🛡️' }
);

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
    gameState.tank = { chassis: null, hull: null, turret: null, gun: null, engine: null, battery: null, brain: null, external: [], internal: [] };
  }

  // 1. Собираем данные установленных модулей
  const equipped = {};
  let totalMass = 0;
  let loadCapacity = 0;
  let totalArmor = 0;
  let maxSpeed = 0;

  TANK_MAIN_SLOTS.forEach(s => {
    const mod = getCraftedModuleByUid(gameState.tank[s.key]);
    equipped[s.key] = mod;
    if (mod && mod.stats) {
      totalMass += Number(mod.stats.mass) || 0;
      if (mod.stats.loadCapacity) loadCapacity += Number(mod.stats.loadCapacity) || 0;
      if (mod.stats.armor) totalArmor += Number(mod.stats.armor) || 0;
      if (mod.stats.speed) maxSpeed = Number(mod.stats.speed) || 0;
    }
  });

  // 2. Обновляем статус массы и перегруза
  const isOverweight = totalMass > loadCapacity && totalMass > 0;
  if (weightEl) {
    weightEl.textContent = `Масса: ${totalMass.toFixed(2)} / ${loadCapacity.toFixed(1)} т`;
    weightEl.style.color = isOverweight ? '#ff595e' : '#8ac926';
  }

  statsBox.innerHTML = `
    <div>⚖️ Масса: <b>${totalMass.toFixed(2)} т</b></div>
    <div>🏋️ Грузопод.: <b>${loadCapacity.toFixed(1)} т</b></div>
    <div>🛡️ Броня: <b>${totalArmor} мм</b></div>
    <div>⚡ Скорость: <b>${isOverweight ? 'Перегруз!' : maxSpeed + ' м/с'}</b></div>
  `;

  // 3. Рисуем слоты установки
  slotsGrid.innerHTML = '';
  TANK_MAIN_SLOTS.forEach(slotMeta => {
    const mod = equipped[slotMeta.key];
    const card = document.createElement('div');
    card.className = 'shop-item';

    if (mod) {
      const rColor = mod.rarityInfo?.color || '#e0e0e0';
      const artUrl = typeof getModuleArtUrl === 'function' ? getModuleArtUrl(mod, mod.rarity) : '';
      const iconHtml = artUrl
        ? `<div class="shop-item-art"><img src="${artUrl}" alt="${mod.title}"></div>`
        : `<div class="shop-item-icon">${slotMeta.icon}</div>`;

      card.innerHTML = `
        <div>
          ${iconHtml}
          <div class="shop-item-title" style="color: ${rColor};">${mod.title}</div>
          <div class="shop-item-type">
            ${mod.rarityInfo?.title || ''} • Вес: <b>${mod.stats.mass} т</b><br>
            Состояние: <b>${mod.raids}/${mod.stats.maxRaids}</b> рейд.
          </div>
        </div>
        <button type="button" class="btn-small">Снять на склад</button>
      `;


      card.querySelector('button').addEventListener('click', () => unequipTankModule(slotMeta.key));
    } else {
      card.innerHTML = `
        <div>
          <div class="shop-item-icon" style="opacity: 0.4;">${slotMeta.icon}</div>
          <div class="shop-item-title">${slotMeta.title}</div>
          <div class="shop-item-type">Слот пуст</div>
        </div>
        <button type="button" class="btn-buy">Установить</button>
      `;
      card.querySelector('button').addEventListener('click', () => openEquipModuleModal(slotMeta.key, slotMeta.title));
    }

    slotsGrid.appendChild(card);
  });

  // 4. Отрисовываем предпросмотр на холсте
  const canvas = document.getElementById('tankPreviewCanvas');
  renderTankPreviewCanvas(canvas, equipped);
}

function openEquipModuleModal(categoryKey, categoryTitle) {
  const modal = document.getElementById('buildModal');
  const list = document.getElementById('buildOptionsList');
  if (!modal || !list) return;

  const headerTitle = modal.querySelector('.modal-header h3, .modal-header h4');
  if (headerTitle) headerTitle.textContent = `Установка: ${categoryTitle}`;

  const equippedUids = typeof getEquippedModuleUids === 'function' ? getEquippedModuleUids() : new Set();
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
      gameState.tank[categoryKey] = mod.uid;
      modal.classList.add('hidden');
      saveGame();
      renderHangar();
      if (typeof renderStorage === 'function') renderStorage();
    });
    list.appendChild(itemEl);
  });

  modal.classList.remove('hidden');
}

function unequipTankModule(categoryKey) {
  const uid = gameState.tank?.[categoryKey];
  if (!uid) return;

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

function renderTankPreviewCanvas(canvas, equipped) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;

  const scale = 2;
  const groundX = Math.floor(canvas.width / 2);
  const groundY = canvas.height - 16;

  // Линия пола ангара
  ctx.fillStyle = '#2b2d38';
  ctx.fillRect(20, groundY, canvas.width - 40, 2);

  const chassisMod = equipped.chassis;
  const hullMod = equipped.hull;

  const chUrl = chassisMod ? getModuleArtUrl(chassisMod, chassisMod.rarity) : '';
  const hUrl = hullMod ? getModuleArtUrl(hullMod, hullMod.rarity) : '';

  const loadImage = (url) => new Promise((resolve) => {
    if (!url) return resolve(null);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });

  Promise.all([loadImage(chUrl), loadImage(hUrl)]).then(([chImg, hImg]) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#2b2d38';
    ctx.fillRect(20, groundY, canvas.width - 40, 2);

    const chW = chImg ? chImg.width : 90;
    const chH = chImg ? chImg.height : 30;
    const chLeft = groundX - Math.floor((chW * scale) / 2);
    const chTop = groundY - chH * scale;

    // 1. Сначала рисуем корпус (на заднем плане, чтобы ванна зашла за гусеницы)
    if (hImg) {
      const anchor = chassisMod?.art?.hullAnchor || { x: Math.floor(chW / 2), y: 4 };
      const pivot = hullMod.art?.bottomPivot || { x: Math.floor(hImg.width / 2), y: 18 };
      const hLeft = chLeft + (anchor.x - pivot.x) * scale;
      const hTop = chTop + (anchor.y - pivot.y) * scale;
      ctx.drawImage(hImg, hLeft, hTop, hImg.width * scale, hImg.height * scale);
    }

    // 2. Затем рисуем ходовую поверх корпуса (на переднем плане)
    if (chImg) {
      ctx.drawImage(chImg, chLeft, chTop, chImg.width * scale, chImg.height * scale);
    }
  });
}
