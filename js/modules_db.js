const MODULE_RARITIES = {
  trash:     { id: 'trash',     title: 'Мусорный',    color: '#888888', mult: 0.85, craftWeight: 40 },
  common:    { id: 'common',    title: 'Обычный',     color: '#e0e0e0', mult: 1.0,  craftWeight: 45 },
  rare:      { id: 'rare',      title: 'Редкий',      color: '#4dabf7', mult: 1.15, craftWeight: 11 },
  epic:      { id: 'epic',      title: 'Эпический',   color: '#b197fc', mult: 1.35, craftWeight: 3.5 },
  legendary: { id: 'legendary', title: 'Легендарный', color: '#ffca3a', mult: 1.6,  craftWeight: 0.5 },
  unique:    { id: 'unique',    title: 'Уникальный',  color: '#ff595e', mult: 2.0,  craftWeight: 0 }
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
    if (k === 'mass' || k === 'maxCaliber' || k === 'freeSlots') {
      scaledStats[k] = v;
    } else if (k === 'reloadTime') {
      scaledStats[k] = Number((v / mult).toFixed(2));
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
  armor:        { label: 'Бронирование',        unit: 'мм' },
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
  freeSlots:    { label: 'Свободные слоты',     unit: 'шт.' }
};

const TANK_MODULES_DB = {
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
      hullAnchor: { x: 45, y: 24 }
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
      hullAnchor: { x: 45, y: 24 }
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
      bottomPivot: { x: 40, y: 24 },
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
  }
};

function getModuleArtUrl(mod, rarityId) {
  if (!mod || !mod.art) return '';
  const r = rarityId || mod.rarity || 'common';

  if (r === 'trash' && mod.art.trash) return mod.art.trash;
  if ((r === 'epic' || r === 'legendary' || r === 'unique') && mod.art.elite) return mod.art.elite;
  return mod.art.base || mod.art.trash || mod.art.elite || '';
}
