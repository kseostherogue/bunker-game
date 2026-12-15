const ITEMS_DB = [
  { id: 'ferrous', title: 'Чермет', icon: '🔩', desc: 'Конструкционная сталь и лом для каркасов.' },
  { id: 'nonferrous', title: 'Цветмет', icon: '🥉', desc: 'Медь, алюминий и сплавы для токопроводов.' },
  { id: 'pol', title: 'ГСМ', icon: '🛢', desc: 'Горюче-смазочные материалы для техники и генераторов.' },
  { id: 'ecb', title: 'ЭКБ', icon: '🔌', desc: 'Электронная компонентная база: реле, резисторы, разъемы.' },
  { id: 'zip', title: 'ЗИП', icon: '🧰', desc: 'Запасные части, инструменты и принадлежности для ремонта.' },
  { id: 'microchip', title: 'Микросхемы', icon: '💻', desc: 'Логические платы и контроллеры для систем.' },
  { id: 'polymers', title: 'Полимеры', icon: '🧪', desc: 'Синтетические материалы, изоляция и уплотнители.' },
  { id: 'rareEarth', title: 'Редкоземы', icon: '💎', desc: 'Редкоземельные элементы для высокотехнологичных узлов.' }
];

document.addEventListener('DOMContentLoaded', () => {
  renderStorage();
  const storageBtn = document.querySelector('[data-target="tabStorage"]');
  if (storageBtn) {
    storageBtn.addEventListener('click', renderStorage);
  }
});

function getItemTitleById(itemId) {
  const found = ITEMS_DB.find(item => item.id === itemId);
  return found ? found.title : itemId;
}

function openStorageCrate(tier) {
  if (!gameState.crates) return;
  const count = Number(gameState.crates[tier]) || 0;
  if (count <= 0) return;

  if (tier >= 1 && tier <= 3 && typeof getStorageUsed === 'function' && typeof getStorageCapacity === 'function') {
    const requiredSpace = tier === 3 ? 2 : 1;
    const freeSpace = getStorageCapacity() - getStorageUsed();
    if (freeSpace < requiredSpace) {
      const warnMsg = `Недостаточно места на складе (нужно свободно: ${requiredSpace} шт.).`;
      if (typeof showGameAlert === 'function') {
        showGameAlert('⚠️', 'Склад переполнен', warnMsg);
      } else {
        alert(warnMsg);
      }
      return;
    }
  }

  gameState.crates[tier] = count - 1;
  const lines = Array.of();

  if (tier === 1) {
    const pool = Array.of('ferrous', 'nonferrous');
    const key = pool[Math.floor(Math.random() * pool.length)];
    const amount = Math.floor(Math.random() * 3) + 1;
    addItem(key, amount);
    lines.push(`${getItemTitleById(key)}: +${amount} шт.`);
  } else if (tier === 2) {
    const pool = Array.of('ecb', 'zip', 'pol');
    const key = pool[Math.floor(Math.random() * pool.length)];
    const amount = Math.floor(Math.random() * 2) + 1;
    addItem(key, amount);
    lines.push(`${getItemTitleById(key)}: +${amount} шт.`);
  } else if (tier === 3) {
    addItem('microchip', 1);
    addItem('polymers', 1);
    lines.push(`${getItemTitleById('microchip')}: +1 шт.`);
    lines.push(`${getItemTitleById('polymers')}: +1 шт.`);
  } else {
    lines.push('Ящик пока пуст.');
  }

  saveGame();
  renderStorage();

  const resultText = lines.join('\n');
  if (typeof showGameAlert === 'function') {
    showGameAlert('📦', `Ящик ${tier} ур. открыт`, resultText);
  } else {
    alert(`📦 Открыт Ящик ${tier} ур.!\n${resultText}`);
  }
}


function renderStorage() {
  const grid = document.getElementById('storageGrid');
  const countEl = document.getElementById('storageTabCount');
  if (!grid) return;

  if (countEl) {
    countEl.textContent = `${getStorageUsed()}/${getStorageCapacity()}`;
  }

  grid.innerHTML = '';

  const crates = gameState.crates || {};
  for (let tier = 1; tier <= 5; tier++) {
    const qty = Number(crates[tier]) || 0;
    if (qty <= 0) continue;

    const card = document.createElement('div');
    card.className = 'shop-item';
    const bgPos = `${(tier - 1) * 25}% 0`;

    card.innerHTML = `
      <div>
        <div class="shop-item-icon" style="width: 48px; height: 48px; background-image: url('img/ui_box_icon.png'); background-size: 500% 100%; background-position: ${bgPos}; background-repeat: no-repeat;"></div>
        <div class="shop-item-title">Ящик ${tier} ур.: ${qty} шт.</div>
        <div class="shop-item-type">Не занимает место на складе.</div>
      </div>
      <button type="button" class="btn-small">Открыть</button>
    `;

    card.querySelector('button').addEventListener('click', () => {
      openStorageCrate(tier);
    });

    grid.appendChild(card);
  }

  ITEMS_DB.forEach(item => {
    const qty = (gameState.items && gameState.items[item.id]) ? gameState.items[item.id] : 0;

    const card = document.createElement('div');
    card.className = 'shop-item' + (qty === 0 ? ' locked' : '');
    card.innerHTML = `
      <div>
        <div class="shop-item-icon">${item.icon}</div>
        <div class="shop-item-title">${item.title}: ${qty} шт.</div>
        <div class="shop-item-type">${item.desc}</div>
      </div>
      <button class="btn-small" ${qty === 0 ? 'disabled' : ''}>Утилизировать (1 шт.)</button>
    `;

    card.querySelector('button').addEventListener('click', () => {
      if (qty > 0) {
        addItem(item.id, -1);
      }
    });

    grid.appendChild(card);
  });
}
