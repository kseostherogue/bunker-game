const ITEMS_DB = [
  { id: 'ferrous', title: 'Чермет', icon: '🔩', desc: 'Конструкционная сталь и лом для каркасов.' },
  { id: 'nonferrous', title: 'Цветмет', icon: '🥉', desc: 'Медь, алюминий и сплавы для токопроводов.' },
  { id: 'pol', title: 'ГСМ', icon: '🛢', desc: 'Горюче-смазочные материалы для техники и генераторов.' },
  { id: 'ecb', title: 'ЭКБ', icon: '🔌', desc: 'Электронная компонентная база: реле, резисторы, разъемы.' },
  { id: 'zip', title: 'ЗИП', icon: '🧰', desc: 'Запасные части, инструменты и принадлежности для ремонта.' },
  { id: 'microchip', title: 'Микросхемы', icon: '📟', desc: 'Логические платы и контроллеры для систем управления.' },
  { id: 'polymers', title: 'Полимеры', icon: '🧪', desc: 'Синтетические материалы, изоляция и уплотнители.' },
  { id: 'rareEarth', title: 'Редкоземы', icon: '💎', desc: 'Редкоземельные элементы для высокотехнологичных модулей.' }
];

document.addEventListener('DOMContentLoaded', () => {
  renderStorage();
  const storageBtn = document.querySelector('[data-target="tabStorage"]');
  if (storageBtn) {
    storageBtn.addEventListener('click', renderStorage);
  }
});

function renderStorage() {
  const grid = document.getElementById('storageGrid');
  const countEl = document.getElementById('storageTabCount');
  if (!grid) return;

  if (countEl) {
    countEl.textContent = `${getStorageUsed()}/${getStorageCapacity()}`;
  }

  grid.innerHTML = '';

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
