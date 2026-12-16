const MODULE_RARITIES = {
  trash:     { id: 'trash',     title: 'Мусорный',    color: '#888888', mult: 0.85 },
  common:    { id: 'common',    title: 'Обычный',     color: '#e0e0e0', mult: 1.0  },
  rare:      { id: 'rare',      title: 'Редкий',      color: '#4dabf7', mult: 1.15 },
  epic:      { id: 'epic',      title: 'Эпический',   color: '#b197fc', mult: 1.35 },
  legendary: { id: 'legendary', title: 'Легендарный', color: '#ffca3a', mult: 1.6  },
  unique:    { id: 'unique',    title: 'Уникальный',  color: '#ff595e', mult: 2.0  }
};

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
const MODULE_CATEGORY_SCHEMA = {
  chassis: {
    title: 'Ходовая',
    statKeys: Array.of('mass', 'loadCapacity', 'speed', 'reliability', 'maxRaids')
  }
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
  }
};
