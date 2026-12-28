// ===== ОТЛАДОЧНАЯ ТАБЛИЦА ВСЕХ МОДУЛЕЙ (ДЛЯ БАЛАНСА) =====
// Поставьте false, чтобы полностью скрыть кнопку и таблицу отладки
const DEBUG_MODULES_TABLE_ENABLED = true;

(function initModulesDebugViewer() {
  if (!DEBUG_MODULES_TABLE_ENABLED) return;

  let currentCatFilter = 'all';
  let sortCol = 'price';
  let sortAsc = true;

  function formatMainDefenseOrCap(mod) {
    const s = mod.stats || {};
    const parts = [];
    if (s.armor !== undefined) parts.push(`🛡 ${s.armor}мм`);
    if (s.penetration !== undefined) parts.push(`🔩 ${s.penetration}мм`);
    if (s.loadCapacity !== undefined) parts.push(`🏋️ ${s.loadCapacity}т`);
    if (s.armorBonus !== undefined) parts.push(`🛡 +${s.armorBonus}%`);
    if (s.hpBonus !== undefined) parts.push(`❤️ +${s.hpBonus}%`);
    if (s.lootBonus !== undefined) parts.push(`🎒 +${s.lootBonus}т`);
    return parts.length > 0 ? parts.join(' / ') : '—';
  }

  function getSortMetric(mod, col) {
    const s = mod.stats || {};
    switch (col) {
      case 'id': return mod.id || '';
      case 'price': return Number(mod.price) || 0;
      case 'mass': return Number(s.mass) || 0;
      case 'main': return Number(s.armor ?? s.penetration ?? s.loadCapacity ?? s.armorBonus ?? s.hpBonus ?? s.lootBonus ?? -1);
      case 'damage': return Number(s.damage ?? -1);
      case 'acc': return Number(s.baseAccuracy ?? s.accuracy ?? -999);
      case 'reload': return Number(s.reloadTime ?? s.reloadBonus ?? s.enginePower ?? s.speed ?? -999);
      default: return 0;
    }
  }

  function renderDebugTableRows(tbody) {
    if (!tbody || typeof TANK_MODULES_DB === 'undefined') return;

    const all = Object.values(TANK_MODULES_DB).filter(m =>
      currentCatFilter === 'all' ? true : m.category === currentCatFilter
    );

    all.sort((a, b) => {
      const va = getSortMetric(a, sortCol);
      const vb = getSortMetric(b, sortCol);
      if (typeof va === 'string') {
        return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
      }
      return sortAsc ? va - vb : vb - va;
    });

    tbody.innerHTML = all.map(m => {
      const s = m.stats || {};
      const dmgText = s.damage !== undefined ? `${s.damage} ед.` : '—';

      let accText = '—';
      if (s.baseAccuracy !== undefined) {
        accText = `${s.baseAccuracy}%${s.accuracy ? ` (${s.accuracy > 0 ? '+' : ''}${s.accuracy}%)` : ''}`;
      } else if (s.accuracy !== undefined) {
        accText = `${s.accuracy > 0 ? '+' : ''}${s.accuracy}%`;
      }

      let spdOrCdText = '—';
      if (s.reloadTime !== undefined) spdOrCdText = `⏱ ${s.reloadTime}с`;
      else if (s.reloadBonus !== undefined) spdOrCdText = `⏱ -${s.reloadBonus}%`;
      else if (s.enginePower !== undefined) spdOrCdText = `⚙️ ${s.enginePower}лс`;
      else if (s.speed !== undefined) spdOrCdText = `⚡ ${s.speed}км/ч`;

      return `
        <tr style="border-bottom:1px solid #2b2e3b;">
          <td style="padding:5px 6px; text-align:left;">
            <div style="font-weight:800; color:#fff; font-size:11px;">${m.title}</div>
            <div style="font-size:10px; color:#8b92a8; font-family:monospace;">${m.id}</div>
          </td>
          <td style="padding:5px 6px; color:#ffca3a; font-weight:800; white-space:nowrap;">${m.price ?? 0}</td>
          <td style="padding:5px 6px; color:#cbd5e1; white-space:nowrap;">${s.mass ?? 0}т</td>
          <td style="padding:5px 6px; color:#93c5fd; white-space:nowrap;">${formatMainDefenseOrCap(m)}</td>
          <td style="padding:5px 6px; color:#fca5a5; font-weight:700; white-space:nowrap;">${dmgText}</td>
          <td style="padding:5px 6px; color:#a7f3d0; white-space:nowrap;">${accText}</td>
          <td style="padding:5px 6px; color:#fde68a; white-space:nowrap;">${spdOrCdText}</td>
        </tr>
      `;
    }).join('');
  }

  window.openModulesDebugTable = function openModulesDebugTable() {
    let overlay = document.getElementById('debugModulesOverlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'debugModulesOverlay';
      overlay.style.cssText = [
        'position:fixed', 'inset:0', 'z-index:99999',
        'background:rgba(12,14,19,0.97)', 'color:#f1f3f5',
        'display:flex', 'flex-direction:column', 'padding:10px',
        'font-family:sans-serif', 'font-size:11px'
      ].join(';');

      const cats = [
        { id: 'all', label: 'Все' },
        { id: 'chassis', label: 'Ходовые' },
        { id: 'hull', label: 'Корпуса' },
        { id: 'turret', label: 'Башни' },
        { id: 'gun', label: 'Орудия' },
        { id: 'engine', label: 'Двигатели' },
        { id: 'external', label: 'Обвесы' },
        { id: 'artifact', label: 'Артефакты' },
        { id: 'brainCase', label: 'Мозг' }
      ];

      overlay.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding-bottom:8px; border-bottom:1px solid #333747;">
          <b style="font-size:14px; color:#ffca3a;">🛠 Справочник модулей (${typeof TANK_MODULES_DB !== 'undefined' ? Object.keys(TANK_MODULES_DB).length : 0} шт.)</b>
          <button type="button" id="dbgCloseBtn" style="background:#e63946; color:#fff; border:none; border-radius:6px; padding:5px 10px; font-weight:900; cursor:pointer;">✕ Закрыть</button>
        </div>
        <div id="dbgCatBar" style="display:flex; flex-wrap:wrap; gap:4px; padding:8px 0;">
          ${cats.map(c => `<button type="button" data-dbg-cat="${c.id}" style="background:#252834; color:#e2e8f0; border:1px solid #3f4459; border-radius:5px; padding:4px 7px; font-size:11px; font-weight:700; cursor:pointer;">${c.label}</button>`).join('')}
        </div>
        <div style="flex:1; overflow:auto; border:1px solid #2f3344; border-radius:8px; background:#161821;">
          <table style="width:100%; border-collapse:collapse; text-align:center;">
            <thead style="position:sticky; top:0; background:#202330; z-index:2;">
              <tr style="border-bottom:2px solid #3a3f54; color:#ffca3a; font-size:11px;">
                <th data-dbg-sort="id" style="padding:6px; text-align:left; cursor:pointer;">ID / Модуль ⇅</th>
                <th data-dbg-sort="price" style="padding:6px; cursor:pointer;">Цена ⇅</th>
                <th data-dbg-sort="mass" style="padding:6px; cursor:pointer;">Масса ⇅</th>
                <th data-dbg-sort="main" style="padding:6px; cursor:pointer;">Броня/Проб/Груз ⇅</th>
                <th data-dbg-sort="damage" style="padding:6px; cursor:pointer;">Урон ⇅</th>
                <th data-dbg-sort="acc" style="padding:6px; cursor:pointer;">Точн. ⇅</th>
                <th data-dbg-sort="reload" style="padding:6px; cursor:pointer;">КД / Мощн ⇅</th>
              </tr>
            </thead>
            <tbody id="dbgModulesTbody"></tbody>
          </table>
        </div>
      `;

      document.body.appendChild(overlay);

      overlay.querySelector('#dbgCloseBtn').addEventListener('click', () => {
        overlay.style.display = 'none';
      });

      overlay.querySelectorAll('[data-dbg-cat]').forEach(btn => {
        btn.addEventListener('click', () => {
          currentCatFilter = btn.dataset.dbgCat;
          overlay.querySelectorAll('[data-dbg-cat]').forEach(b => {
            b.style.background = b.dataset.dbgCat === currentCatFilter ? '#ffca3a' : '#252834';
            b.style.color = b.dataset.dbgCat === currentCatFilter ? '#14161a' : '#e2e8f0';
          });
          renderDebugTableRows(overlay.querySelector('#dbgModulesTbody'));
        });
      });

      overlay.querySelectorAll('[data-dbg-sort]').forEach(th => {
        th.addEventListener('click', () => {
          const col = th.dataset.dbgSort;
          if (sortCol === col) sortAsc = !sortAsc;
          else {
            sortCol = col;
            sortAsc = true;
          }
          renderDebugTableRows(overlay.querySelector('#dbgModulesTbody'));
        });
      });
    }

    overlay.style.display = 'flex';
    const firstCatBtn = overlay.querySelector(`[data-dbg-cat="${currentCatFilter}"]`);
    if (firstCatBtn) {
      firstCatBtn.style.background = '#ffca3a';
      firstCatBtn.style.color = '#14161a';
    }
    renderDebugTableRows(overlay.querySelector('#dbgModulesTbody'));
  };

  document.addEventListener('DOMContentLoaded', () => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'dbgOpenModulesBtn';
    btn.textContent = '🛠 БД';
    btn.title = 'Отладочная таблица всех модулей';
    btn.style.cssText = [
      'position:fixed', 'left:8px', 'bottom:58px', 'z-index:9500',
      'background:rgba(24,26,34,0.88)', 'color:#ffca3a',
      'border:1px solid #4a4f66', 'border-radius:6px',
      'padding:4px 8px', 'font-size:11px', 'font-weight:900',
      'cursor:pointer', 'box-shadow:0 2px 6px rgba(0,0,0,0.45)'
    ].join(';');
    btn.addEventListener('click', window.openModulesDebugTable);
    document.body.appendChild(btn);
  });
})();
