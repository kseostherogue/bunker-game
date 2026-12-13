const ITEMS_DB = [
  { id: 'blueprints', title: 'Чертежи', icon: '📐', desc: 'Редкие схемы для улучшения отсеков бункера.' },
  { id: 'metal', title: 'Металл', icon: '🔩', desc: 'Листы прочной стали для укрепления конструкций.' },
  { id: 'wiring', title: 'Проводка', icon: '🔌', desc: 'Медные кабели и реле для электроники.' },
  { id: 'oil', title: 'Масло', icon: '🛢', desc: 'Техническая смазка для генераторов и механизмов.' }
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
