const MODULE_RARITIES = {
  trash:     { id: 'trash',     title: 'Мусорный',    color: '#888888', mult: 0.85, craftWeight: 40 },
  common:    { id: 'common',    title: 'Обычный',     color: '#e0e0e0', mult: 1.0,  craftWeight: 45 },
  rare:      { id: 'rare',      title: 'Редкий',      color: '#3b82f6', mult: 1.15, craftWeight: 11 },   // Синий
  epic:      { id: 'epic',      title: 'Эпический',   color: '#8b5cf6', mult: 1.35, craftWeight: 3.5 },  // Фиолетовый
  legendary: { id: 'legendary', title: 'Легендарный', color: '#e879f9', mult: 1.6,  craftWeight: 0.5 },  // Сиреневый
  unique:    { id: 'unique',    title: 'Уникальный',  color: '#ef4444', mult: 2.0,  craftWeight: 0 }     // Красный
};

function rollCraftedRarity() {
  const intel = Math.max(0, Number(gameState?.skills?.intelligence) || 0);
  // При intel = 100 множитель мусора равен 0.5 (вдвое реже), а для редких и выше — 1.5 (+50%)
  const trashFactor = 1 / (1 + intel / 100);
  const highTierBonus = 1 + 0.5 * (intel / 100);

  const pool = Object.values(MODULE_RARITIES)
    .filter(r => r.craftWeight > 0)
    .map(r => {
      let weight = r.craftWeight;
      if (r.id === 'trash') {
        weight *= trashFactor;
      } else if (r.id === 'rare' || r.id === 'epic' || r.id === 'legendary') {
        weight *= highTierBonus;
      }
      return { id: r.id, weight };
    });

  const total = pool.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= pool[i].weight;
    if (roll <= 0) return pool[i].id;
  }
  return 'common';
}

function getInstanceModuleData(moduleId, rarityId) {
  const baseMod = TANK_MODULES_DB[moduleId];
  if (!baseMod) return null;

  const rKey = rarityId || baseMod.rarity || 'common';
  const rarity = MODULE_RARITIES[rKey] || MODULE_RARITIES.common;
  const mult = rarity.mult;

  const scaledStats = {};
  for (const [k, v] of Object.entries(baseMod.stats || {})) {
    if (k === 'mass' || k === 'maxCaliber' || k === 'freeSlots' || k === 'caliber') {
      scaledStats[k] = v;
    } else if (k === 'reloadTime') {
      scaledStats[k] = v < 0 ? Number((v * mult).toFixed(2)) : Number((v / mult).toFixed(2));
    } else if (k === 'reliability') {
      scaledStats[k] = Math.min(99, Math.round(v * mult));
    } else if (k === 'maxRaids') {
      scaledStats[k] = Math.max(1, Math.round(v * mult));
    } else {
      scaledStats[k] = Number.isInteger(v) ? Math.round(v * mult) : Number((v * mult).toFixed(2));
    }
  }

  return {
    ...baseMod,
    rarity: rarity.id,
    rarityInfo: rarity,
    price: Math.round((Number(baseMod.price) || 0) * mult),
    stats: scaledStats
  };
}

const MODULE_STAT_META = {
  mass:         { label: 'Масса',               unit: 'т' },
  hpBonus: { label: 'Бонус к прочности (ОЗ)', unit: '%' },
  armor:        { label: 'Бронирование',        unit: 'мм' },
  armorBonus: { label: 'Бонус к броне', unit: '%' },
  damage:       { label: 'Урон',                unit: 'ед.' },
  reliability:  { label: 'Надежность',          unit: '%' },
  penetration:  { label: 'Бронепробитие',       unit: 'мм' },
  ricochet:     { label: 'Рикошетность',        unit: '%' },
  critChance:   { label: 'Вероятность крита',   unit: '%' },
  critDamage:   { label: 'Критический урон',    unit: '%' },
  loadCapacity: { label: 'Грузоподъемность',    unit: 'т' },
  speed:        { label: 'Скорость',            unit: 'м/с' },
  reloadTime:   { label: 'Скорострельность',    unit: 'с' },
  range:        { label: 'Дальнобойность',      unit: 'м' },
  maxRaids:     { label: 'Ресурс (рейды)',      unit: 'рейд.' },
  maxCaliber:   { label: 'Макс. калибр',        unit: 'мм' },
  capacityMm:   { label: 'Вместимость',         unit: 'мм' },
  freeSlots:    { label: 'Свободные слоты',     unit: 'шт.' },
  caliber:      { label: 'Калибр',              unit: 'мм' },
  enginePower:  { label: 'Мощность двигателя',  unit: 'л.с.' },
  energySupply: { label: 'Выработка энергии',   unit: 'кВт' },
  energyDrain:  { label: 'Потребление энергии', unit: 'кВт' },
  baseAccuracy: { label: 'Базовая точность', unit: '%' },
  accuracy:     { label: 'Бонус точности',      unit: '%' }
};

const TANK_MODULES_DB = {
    mod_turret_scrap: {
    id: 'mod_turret_scrap',
    category: 'turret',
    title: 'Кустарная башня «Короб»',
    desc: 'Сварная рубка из листов железа с верхним люком под капсулу наблюдения.',
    price: 120,
    craftCost: { ferrous: 4, zip: 1 },
    art: {
          base: 'img/tank_parts/mod_turret_scrap_base.png',
          bottomPivot: { x: 24, y: 27 },
          gunAnchor: { x: 42, y: 15 },   // Чуть глубже в правую стенку башни
          brainAnchor: { x: 16, y: 2 }
    },
    stats: {
      mass: 0.9,
      armor: 25,
      armorBonus: 1, // +1% к итоговой броне (при включённом мозге)
      ricochet: 12,
      maxCaliber: 45,
      freeSlots: 1,
      reliability: 82,
      maxRaids: 10
    }
  },
  mod_gun_scrap: {
    id: 'mod_gun_scrap',
    category: 'gun',
    title: 'Самодельная пушка «Труба»',
    desc: 'Гладкоствольное орудие с массивной наварной маской.',
    price: 110,
    craftCost: { ferrous: 3, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_gun_scrap_base.png',
      mountPivot: { x: 14, y: 8 }    // Стык маски орудия с правой стенкой башни
    },
    stats: {
      mass: 0.35,
      caliber: 45,
      damage: 38,
      penetration: 55,
      reloadTime: 3.5,
      range: 550,
      critChance: 6,
      critDamage: 130,
      reliability: 80,
      baseAccuracy: 70,
      maxRaids: 10
    }
  },
  mod_chassis_scrap: {
    id: 'mod_chassis_scrap',
    category: 'chassis',
    title: 'Кустарная ходовая «Телега»',
    desc: 'Сварена из рессор и водопроводных труб. Низкая грузоподъёмность, но чинится на коленке.',
    rarity: 'trash',
    price: 80,
    craftCost: { ferrous: 3, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_chassis_scrap_base.png',
      hullAnchor: { x: 36, y: -4 }
    },
    stats: {
      mass: 1.6,
      loadCapacity: 5.5,
      speed: 9.0,
      reliability: 75,
      maxRaids: 8
    }
  },
  mod_chassis_t60m: {
    id: 'mod_chassis_t60m',
    category: 'chassis',
    title: 'Ходовая «Т-60М»',
    desc: 'Лёгкая гусеничная база с торсионной подвеской. Хорошая скорость на пересечённой местности.',
    rarity: 'common',
    price: 150,
    craftCost: { ferrous: 5, oil: 2, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_chassis_scrap_base.png',
      hullAnchor: { x: 42, y: 6 }
    },
    stats: {
      mass: 1.35,
      loadCapacity: 7.5,
      speed: 12.5,
      reliability: 90,
      maxRaids: 15
    }
  },

  mod_chassis_kv1: {
    id: 'mod_chassis_kv1',
    category: 'chassis',
    title: 'Тяжёлая ходовая «КВ-1С»',
    desc: 'Усиленные катки и широкие траки для тяжёлой брони и крупнокалиберных башен.',
    rarity: 'rare',
    price: 340,
    craftCost: { ferrous: 10, nonferrous: 4, zip: 2, pol: 2 },
    art: {
      base: 'img/tank_parts/mod_chassis_scrap_base.png',
      hullAnchor: { x: 42, y: 6 }
    },
    stats: {
      mass: 3.2,
      loadCapacity: 16.0,
      speed: 10.5,
      reliability: 94,
      maxRaids: 22
    }
  },
    mod_hull_t60: {
    id: 'mod_hull_t60',
    category: 'hull',
    title: 'Корпус «Т-60»',
    desc: 'Лёгкий сварной корпус с наклонной лобовой плитой и погоном под малую башню.',
    price: 210,
    craftCost: { ferrous: 6, nonferrous: 2, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_hull_scrap_base.png',
      bottomPivot: { x: 40, y: 18 },
      turretAnchor: { x: 36, y: 2 },
      externalSlots: [
        { x: 26, y: 12 },
        { x: 52, y: 12 }
      ]
    },
    stats: {
      mass: 2.8,
      armor: 35,
      ricochet: 18,
      capacityMm: 1100,
      freeSlots: 2,
      reliability: 90,
      maxRaids: 15
    }
  },
    mod_turret_t60: {
    id: 'mod_turret_t60',
    category: 'turret',
    title: 'Башня «Т-60»',
    desc: 'Компактная коническая башня с погоном под малокалиберные пушки и люком под мозг.',
    price: 190,
    craftCost: { ferrous: 5, nonferrous: 2, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_turret_scrap_base.png',
      bottomPivot: { x: 20, y: 16 }, // Нижний погон, садится на turretAnchor корпуса
      gunAnchor: { x: 34, y: 9 },    // Маска орудия, откуда выходит ствол
      brainAnchor: { x: 18, y: 2 }   // Крыша башни под танковый мозг
    },
    stats: {
      mass: 1.1,
      armor: 35,
      ricochet: 20,
      maxCaliber: 45,
      freeSlots: 1,
      reliability: 90,
      maxRaids: 15
    }
  },
  mod_gun_vt43: {
    id: 'mod_gun_vt43',
    category: 'gun',
    title: '45-мм пушка ВТ-43',
    desc: 'Нарезное танковое орудие с высокой начальной скоростью снаряда.',
    price: 180,
    craftCost: { ferrous: 4, nonferrous: 2, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_gun_scrap_base.png',
      mountPivot: { x: 6, y: 5 }     // Казённик, стыкуется с gunAnchor башни
    },
    stats: {
      mass: 0.42,
      caliber: 45,
      damage: 45,
      penetration: 68,
      reloadTime: 3.2,
      range: 650,
      critChance: 8,
      critDamage: 140,
      reliability: 88,
      baseAccuracy: 80,
      maxRaids: 12
    }
  },
  mod_engine_gaz202: {
    id: 'mod_engine_gaz202',
    category: 'engine',
    title: 'Двигатель «ГАЗ-202»',
    desc: 'Карбюраторный рядный двигатель. Даёт прибавку к скорости на пересечённой местности.',
    price: 160,
    craftCost: { ferrous: 4, nonferrous: 2, pol: 2, zip: 1 },
    stats: {
      mass: 0.35,
      enginePower: 70,
      speed: 3.5,
      reliability: 86,
      maxRaids: 14
    }
  },
  mod_battery_lead: {
    id: 'mod_battery_lead',
    category: 'battery',
    title: 'Батарея «Свинец-12»',
    desc: 'Внутренний аккумулятор. Питает ёмкость мозга и ускоряет электроприводы башни.',
    price: 140,
    craftCost: { nonferrous: 3, ecb: 2, pol: 1 },
    stats: {
      mass: 0.25,
      accuracy: 5,
      reloadTime: -0.2, // Уменьшает время перезарядки орудия на 0.2 с
      reliability: 88,
      maxRaids: 16
    }
  },
  mod_braincase_mk1: {
    id: 'mod_braincase_mk1',
    category: 'brainCase',
    title: 'Биокапсула «Око-1»',
    desc: 'Герметичная колба жизнеобеспечения для танкового мозга. Для работы требуется любой аккумулятор.',
    price: 650,
    craftCost: { ecb: 3, microchip: 2, polymers: 1, isotope: 1 },
    stats: {
      mass: 0.12,
      accuracy: 18,
      critChance: 10,
      reliability: 92,
      maxRaids: 20
    }
  }

};
const MODULE_CATEGORY_SCHEMA = {
  chassis: {
    title: 'Ходовая',
    statKeys: Array.of('mass', 'loadCapacity', 'speed', 'reliability', 'maxRaids')
  },
  hull: {
    title: 'Корпус',
    statKeys: Array.of('mass', 'armor', 'ricochet', 'capacityMm', 'freeSlots', 'reliability', 'maxRaids')
  },
  turret: {
    title: 'Башня',
    statKeys: Array.of('mass', 'armor', 'ricochet', 'maxCaliber', 'freeSlots', 'reliability', 'maxRaids')
  },
  gun: {
    title: 'Орудие',
    statKeys: Array.of('mass', 'caliber', 'damage', 'penetration', 'reloadTime', 'baseAccuracy', 'range', 'critChance', 'critDamage', 'reliability', 'maxRaids')
  },
  engine: {
    title: 'Двигатель',
    statKeys: Array.of('mass', 'enginePower', 'speed', 'reliability', 'maxRaids')
  },
  battery: {
    title: 'Аккумулятор',
    statKeys: Array.of('mass', 'accuracy', 'reloadTime', 'reliability', 'maxRaids')
  },
  brainCase: {
    title: 'Ёмкость для мозга',
    statKeys: Array.of('mass', 'armorBonus', 'accuracy', 'critChance', 'reliability', 'maxRaids')
  }
};


function getModuleArtUrl(mod, rarityId) {
  if (!mod || !mod.art) return '';
  const r = rarityId || mod.rarity || 'common';

  if (r === 'trash' && mod.art.trash) return mod.art.trash;
  if ((r === 'epic' || r === 'legendary' || r === 'unique') && mod.art.elite) return mod.art.elite;
  return mod.art.base || mod.art.trash || mod.art.elite || '';
}
function showModuleDetailsModal(mod, currentRaids) {
  if (!mod) return;

  const rInfo = mod.rarityInfo || MODULE_RARITIES[mod.rarity] || MODULE_RARITIES.common;
  const catTitle = MODULE_CATEGORY_SCHEMA[mod.category]?.title || 'Модуль';
  const artUrl = typeof getModuleArtUrl === 'function' ? getModuleArtUrl(mod, rInfo.id) : '';
  const rClass = `rarity-${rInfo.id || 'common'}`;
  const raidsText = currentRaids !== undefined
    ? `${currentRaids} / ${mod.stats?.maxRaids || 10} рейд.`
    : `${mod.stats?.maxRaids || 10} рейд.`;

  const statKeys = MODULE_CATEGORY_SCHEMA[mod.category]?.statKeys || Object.keys(mod.stats || {});
  const statsRowsHtml = statKeys.map(key => {
    const val = mod.stats?.[key];
    if (val === undefined || val === null) return '';
    const meta = MODULE_STAT_META[key] || { label: key, unit: '' };
    const sign = (key === 'armorBonus' || key === 'hpBonus' || key === 'accuracy') && val > 0 ? '+' : '';
    return `
      <div style="display: flex; justify-content: space-between; padding: 4px 0; border-bottom: 1px solid rgba(255,255,255,0.06);">
        <span style="color: #bbb;">${meta.label}:</span>
        <b style="color: #fff;">${sign}${val} ${meta.unit}</b>
      </div>
    `;
  }).join('');

  const iconHtml = artUrl
    ? `<div class="shop-item-art ${rClass}" style="margin: 0 auto 10px;"><img src="${artUrl}" alt="${mod.title}"></div>`
    : `<div class="shop-item-art ${rClass}" style="margin: 0 auto 10px;"><span style="font-size: 26px;">⚙️</span></div>`;

  const html = `
    ${iconHtml}
    <div style="font-size: 12px; color: #aaa; margin-bottom: 6px;">
      ${catTitle} • Качество: <b style="color: ${rInfo.color};">${rInfo.title}</b>
    </div>
    ${mod.desc ? `<p style="font-size: 12px; color: #ccc; margin-bottom: 10px; line-height: 1.35;">${mod.desc}</p>` : ''}
    <div style="text-align: left; font-size: 12px; background: rgba(0,0,0,0.28); padding: 8px 10px; border-radius: 8px;">
      <div style="display: flex; justify-content: space-between; padding: 4px 0; border-bottom: 1px solid rgba(255,255,255,0.06);">
        <span style="color: #bbb;">Состояние:</span>
        <b style="color: #8ac926;">${raidsText}</b>
      </div>
      ${statsRowsHtml}
      <div style="display: flex; justify-content: space-between; padding: 4px 0;">
        <span style="color: #bbb;">Оценочная стоимость:</span>
        <b style="color: #ffca3a;">${mod.price || 0} 💰</b>
      </div>
    </div>
  `;

  if (typeof showGameAlert === 'function') {
    showGameAlert('', mod.title, html);
    const titleEl = document.getElementById('gameAlertTitle');
    if (titleEl) titleEl.style.color = rInfo.color;
  } else {
    alert(`${mod.title} (${rInfo.title})`);
  }
}
