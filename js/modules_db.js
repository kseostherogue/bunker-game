const MODULE_RARITIES = {
  trash:     { id: 'trash',     title: 'Мусорный',    color: '#888888', mult: 0.90, craftWeight: 40 },
  common:    { id: 'common',    title: 'Обычный',     color: '#e0e0e0', mult: 1.00, craftWeight: 45 },
  rare:      { id: 'rare',      title: 'Редкий',      color: '#3b82f6', mult: 1.05, craftWeight: 11 },   // Синий
  epic:      { id: 'epic',      title: 'Эпический',   color: '#8b5cf6', mult: 1.10, craftWeight: 3.5 },  // Фиолетовый
  legendary: { id: 'legendary', title: 'Легендарный', color: '#e879f9', mult: 1.15, craftWeight: 0.5 },  // Сиреневый
  unique:    { id: 'unique',    title: 'Уникальный',  color: '#ef4444', mult: 1.25, craftWeight: 0 }     // Красный
};


function rollCraftedRarity(skillKey = 'intelligence') {
  const skillVal = Math.max(1, Number(gameState?.skills?.[skillKey]) || 1);
  const steps = skillVal - 1;

  // С ростом навыка (интеллекта при крафте или удачи при открытии ящика) снижается вес «Мусорного» и растут веса редких
  const rareMult = 1 + steps * 0.03;

  const entries = Object.values(MODULE_RARITIES)
    .filter(r => r.craftWeight > 0)
    .map(r => {
      let weight = r.craftWeight;
      if (r.id === 'trash') {
        weight = Math.max(10, weight - steps * 0.8);
      } else if (r.id === 'rare' || r.id === 'epic' || r.id === 'legendary') {
        weight = weight * rareMult;
      }
      return { id: r.id, weight };
    });

  const totalWeight = entries.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * totalWeight;

  for (let i = 0; i < entries.length; i++) {
    roll -= entries[i].weight;
    if (roll <= 0) return entries[i].id;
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
    if (k === 'mass' || k === 'maxCaliber' || k === 'hullMaxCaliber' || k === 'freeSlots' || k === 'caliber' || k === 'capacityMm') {
      scaledStats[k] = v;
    } else if (k === 'reloadTime') {
      scaledStats[k] = v < 0 ? Number((v * mult).toFixed(2)) : Number((v / mult).toFixed(2));
    } else if (k === 'maxRaids') {
      scaledStats[k] = Math.max(1, Math.round(v * mult));
    } else if (v < 0) {
      // Отрицательные характеристики (штрафы) с ростом качества уменьшаются
      const adj = v / mult;
      scaledStats[k] = Number.isInteger(v) ? Math.round(adj) : Number(adj.toFixed(2));
    } else {
      scaledStats[k] = Number.isInteger(v) ? Math.round(v * mult) : Number((v * mult).toFixed(2));
    }
  }

  // Для корпуса и башни качества Эпический и выше добавляем +1 слот артефактов
  const isEliteOrBetter = rKey === 'epic' || rKey === 'legendary' || rKey === 'unique';
  if (isEliteOrBetter && (baseMod.category === 'hull' || baseMod.category === 'turret')) {
    scaledStats.capacityMm = (Number(scaledStats.capacityMm) || 0) + 1;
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
  penetration:  { label: 'Бронепробитие',       unit: 'мм' },
  ricochet:     { label: 'Рикошетность',        unit: '%' },
  critChance:   { label: 'Вероятность крита',   unit: '%' },
  critDamage:   { label: 'Критический урон',    unit: '%' },
  loadCapacity: { label: 'Грузоподъемность',    unit: 'т' },
  speed:        { label: 'Скорость',            unit: 'км/ч' },
  reloadTime:   { label: 'Скорострельность',    unit: 'с' },
  range:        { label: 'Дальнобойность',      unit: 'м' },
  maxRaids:     { label: 'Ресурс (рейды)',      unit: 'рейд.' },
  maxCaliber:   { label: 'Макс. калибр',        unit: 'мм' },
  capacityMm:   { label: 'Слоты артефактов',    unit: 'шт.' },
  reloadBonus:  { label: 'Ускорение заряжания', unit: '%' },
  lootBonus:    { label: 'Бонус вместимости лута', unit: 'т' },
  caliber:      { label: 'Калибр',              unit: 'мм' },
  enginePower:  { label: 'Мощность двигателя',  unit: 'л.с.' },
  baseAccuracy: { label: 'Базовая точность', unit: '%' },
  accuracy:     { label: 'Бонус точности',      unit: '%' },
  hullMaxCaliber: { label: 'Курсовое орудие (макс.)', unit: 'мм' },

  
};
    // ferrous: 0,    // Чермет
    // nonferrous: 0, // Цветмет
    // oil: 0,        // Нефть
    // pol: 0,        // ГСМ
    // ecb: 0,        // ЭКБ электронная компонентная база
    // zip: 0,        // ЗИП Запасные части, инструменты и принадлежности
    // microchip: 0,  // Микросхема
    // polymers: 0,   // Полимеры
    // rareEarth: 0   // Редкоземы
const TANK_MODULES_DB = {
    mod_chassis_mop: {
    id: 'mod_chassis_mop',
    category: 'chassis',
    title: 'Ходовая от мопеда',
    desc: 'Слепленная на скорую руку ходовая из колес старого попеда и подручных железяк',
    price: 30,
    craftCost: { ferrous: 1, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_chassis_mop_base.png',
      hullAnchor: { x: 105, y: 0 }
    },
    stats: {
      mass: 0.3,
      loadCapacity: 3,
      speed: 50,
      maxRaids: 20
    }
  },
    mod_chassis_t60: {
    id: 'mod_chassis_t60',
    category: 'chassis',
    title: 'Ходовая «Т-60к»',
    desc: 'Кустарно изготовленная ходовая часть лёгкого танка Т-60, с индивидуальной торсионной подвеской без амортизаторов.',
    price: 180,
    craftCost: { ferrous: 3, nonferrous: 1, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_chassis_t60_base.png',
      hullAnchor: { x: 126, y: 0 }
    },
    stats: {
      mass: 2,
      loadCapacity: 8,
      speed: 55,
      maxRaids: 30
    }
  },
    mod_chassis_pz2f: {
    id: 'mod_chassis_pz2f',
    category: 'chassis',
    title: 'Ходовая «PzKpfw II Ausf. Fк»',
    desc: 'Ходовая часть лёгкого танка PzKpfw II Ausf. F, с индивидуальной подвеской пяти опорных катков на борт на четвертьэллиптических листовых рессорах.',
    price: 190,
    craftCost: { ferrous: 3, nonferrous: 1, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_chassis_pz2f_base.png',
      hullAnchor: { x: 160, y: 0 }
    },
    stats: {
      mass: 3.3,
      loadCapacity: 10,
      speed: 40,
      maxRaids: 40
    }
  },
    mod_chassis_bt5: {
    id: 'mod_chassis_bt5',
    category: 'chassis',
    title: 'Ходовая «БТ-5к»',
    desc: 'Кустарно изготовленная по чертежам подвески танка «БТ-5». колёсно-гусеничная ходовая часть с независимой пружинной подвеской Кристи, позволяющая ездить как на гусеницах, так и на колёсах.',
    price: 200,
    craftCost: { ferrous: 3, nonferrous: 1, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_chassis_bt5_base.png',
      hullAnchor: { x: 163, y: 0 }
    },
    stats: {
      mass: 3.3,
      loadCapacity: 12,
      speed: 50,
      maxRaids: 40
    }
  },
    mod_chassis_mk1: {
    id: 'mod_chassis_mk1',
    category: 'chassis',
    title: 'Ходовая «MK1к»',
    desc: 'Чертеж был с заголовком MK1, дальше на английском, ничего не понятно.',
    price: 250,
    craftCost: { ferrous: 3, nonferrous: 1, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_chassis_mk1_base.png',
      hullAnchor: { x: 168, y: 0 }
    },
    stats: {
      mass: 3.3,
      loadCapacity: 12,
      speed: 40,
      maxRaids: 40
    }
  },
    //t-34
  mod_chassis_t34obr41k: {
    id: 'mod_chassis_t34obr41k',
    category: 'chassis',
    title: 'Ходовая «Т-34к обр. 41»',
    desc: 'Кустарно изготовленная по чертежам подвески танка «Т-34». Индивидуальная свечная пружинная подвеска Кристи со сдвоенными опорными катками на борт.',
    price: 600,
    craftCost: { ferrous: 5, nonferrous: 1, pol: 5, zip: 3 },
    art: {
      base: 'img/tank_parts/mod_chassis_t34obr41k_base.png',
      hullAnchor: { x: 168, y: 0 }
    },
    stats: {
      mass: 2.6,
      loadCapacity: 25.5,
      speed: 54,
      maxRaids: 40
    }
  },
  mod_hull_cis: {
    id: 'mod_hull_cis',
    category: 'hull',
    title: 'Корпус «Цистерна»',
    desc: 'Корпус из небольшой топливной цистерны. Хорошая толщина стенок, для цистерны.',
    price: 40,
    craftCost: { ferrous: 1, nonferrous: 1 },
    art: {
      base: 'img/tank_parts/mod_hull_cis_base.png',
      bottomPivot: { x: 170, y: 72 },
      turretAnchor: { x: 188, y: 10 },
      hullGunAnchor: { x: 285, y: 44 }, // Точка выхода курсового орудия из корпуса
      externalSlots: [
        { x: 90, y: 63 },
        { x: 180, y: 63 }
      ]
    },
    stats: {
      mass: 1,
      hpBonus: 10,
      armor: 2,
      ricochet: 10,
      hullMaxCaliber: 37,
      maxRaids: 30
    }
  },
  mod_hull_cru1: {
    id: 'mod_hull_cru1',
    category: 'hull',
    title: 'Корпус «Cruiser 1»',
    desc: 'Кустарный вариант корпуса «Cruiser 1»',
    price: 180,
    craftCost: { ferrous: 4, nonferrous: 1, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_hull_cru1_base.png',
      bottomPivot: { x: 160, y: 36 },
      turretAnchor: { x: 175, y: 6 },
      hullGunAnchor: { x: 179, y: 18 }, // Точка выхода курсового орудия из корпуса
            externalSlots: [
        { x: 172, y: 28 }, 
        { x: 242, y: 26, maxTurretMass: 0.5, turretOnly: true}
            ]
    },
    stats: {
      mass: 4,
      armor: 14,
      ricochet: 4,
      capacityMm: 1,
      maxRaids: 40
    }
  },
  mod_hull_t60: {
    id: 'mod_hull_t60',
    category: 'hull',
    title: 'Корпус «Т-60к»',
    desc: 'Кустарный вариант корпуса «Т-60», цельносварной, коробчатой формы с рациональными углами наклона лобовых и кормовых листов и противопульным дифференцированным бронированием.',
    price: 200,
    craftCost: { ferrous: 3, nonferrous: 1, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_hull_t60_base.png',
      bottomPivot: { x: 138, y: 43 },
      turretAnchor: { x: 126, y: 6 },
      hullGunAnchor: { x: 179, y: 18 }, // Точка выхода курсового орудия из корпуса
    },
    stats: {
      mass: 3,
      armor: 20,
      ricochet: 7,
      capacityMm: 1,
      hullMaxCaliber: 20,
      maxRaids: 35
    }
  },
  mod_hull_bt2: {
    id: 'mod_hull_bt2',
    category: 'hull',
    title: 'Корпус «БТ-2к»',
    desc: 'Кустарный вариант корпуса «БТ-2».',
    price: 300,
    craftCost: { ferrous: 5, nonferrous: 1, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_hull_bt2_base.png',
      bottomPivot: { x: 161, y: 50 },
      turretAnchor: { x: 175, y: 10 },
      hullGunAnchor: { x: 270, y: 38 }, // Точка выхода курсового орудия из корпуса
      externalSlots: [
        { x: 100, y: 42 }
      ]
    },
    stats: {
      mass: 5,
      armor: 30,
      ricochet: 5,
      capacityMm: 1,
      hullMaxCaliber: 45,
      maxRaids: 30
    }
  },
  mod_hull_pz2: {
    id: 'mod_hull_pz2',
    category: 'hull',
    title: 'Корпус «PzKpfw IIк»',
    desc: 'Броневой корпус лёгкого танка PzKpfw II — сварной, коробчатой формы с развитой надгусеничной подбашенной коробкой, классической немецкой компоновкой.',
    price: 310,
    craftCost: { ferrous: 7, nonferrous: 1, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_hull_pz2_base.png',
      bottomPivot: { x: 171, y: 43 },
      turretAnchor: { x: 198, y: 6 },
      hullGunAnchor: { x: 263, y: 20 }, // Точка выхода курсового орудия из корпуса
      externalSlots: [
        { x: 94, y: 32 },
        { x: 186, y: 32 },
      ]
    },
    stats: {
      mass: 5.5,
      armor: 32,
      ricochet: 4,
      capacityMm: 1,
      hullMaxCaliber: 37,
      maxRaids: 40
    }
  },
  mod_hull_t28: {
    id: 'mod_hull_t28',
    category: 'hull',
    title: 'Корпус «Т-28к»',
    desc: 'Кустарный вариант корпуса «Т-28». Собирался из катаных бронелистов.',
    price: 1000,
    craftCost: { ferrous: 10, nonferrous: 2, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_hull_t28_base.png',
      bottomPivot: { x: 215, y: 60 },
      turretAnchor: { x: 223, y: 6 },
      externalSlots: [
        { x: 100, y: 48 }, 
        { x: 180, y: 48 }, 
        { x: 327, y: 48, maxTurretMass: 1.0, turretOnly: true}
      ]
    },
    stats: {
      mass: 10,
      armor: 30,
      ricochet: 5,
      capacityMm: 1,
      maxRaids: 40
    }
  },
  mod_hull_t34obr41k: {
    id: 'mod_hull_t34obr41k',
    category: 'hull',
    title: 'Корпус «Т-34к обр. 41»',
    desc: 'Кустарно изготовлен по чертежам танка «Т-34». Сварной из катаных бронелистов.',
    price: 1000,
    craftCost: { ferrous: 10, nonferrous: 2, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_hull_t34obr41k_base.png',
      bottomPivot: { x: 160, y: 48 },
      turretAnchor: { x: 182, y: 6 },
      hullGunAnchor: { x: 255, y: 35 }, // Точка выхода курсового орудия из корпуса
      externalSlots: [
        { x: 75, y: 40 }
      ]
    },
    stats: {
      mass: 10,
      armor: 75,
      ricochet: 5,
      capacityMm: 1,
      hullMaxCaliber: 80,
      maxRaids: 40
    }
  },
    mod_turret_cis: {
    id: 'mod_turret_cis',
    category: 'turret',
    title: 'Башня из бочки',
    desc: 'Просто бочка с несколькими технологичными отверстиями.',
    price: 20,
    craftCost: { ferrous: 1, nonferrous: 1 },
    art: {
      base: 'img/tank_parts/mod_turret_cis_base.png',
      bottomPivot: { x: 37, y: 55 }, // Нижний погон, садится на turretAnchor корпуса
      gunAnchor: { x: 70, y: 28 },    // Маска орудия, откуда выходит ствол
      brainAnchor: { x: 41, y: 15 },   // Крыша башни под танковый мозг
      externalSlots: [
        { x: 23, y: 4 }
      ]
    },
    stats: {
      mass: 0.6,
      armor: 2,
      ricochet: 10,
      maxCaliber: 37,
      maxRaids: 30
    }
  },
    mod_turret_t1e1: {
    id: 'mod_turret_t1e1',
    category: 'turret',
    title: 'Башня «T1E1»',
    desc: 'Кустарно изготовлена по чертежам «T1E1», все по-английски ничего не понятно.',
    price: 90,
    craftCost: { ferrous: 1, nonferrous: 1, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_turret_t1e1_base.png',
      bottomPivot: { x: 30, y: 30 }, // Нижний погон, садится на turretAnchor корпуса
      gunAnchor: { x: 56, y: 18 },    // Маска орудия, откуда выходит ствол
      brainAnchor: { x: 32, y: 15 }   // Крыша башни под танковый мозг
    },
    stats: {
      mass: 0.2,
      armor: 10,
      ricochet: 6,
      maxCaliber: 45,
      maxRaids: 40
    }
  },
    mod_turret_mk1: {
    id: 'mod_turret_mk1',
    category: 'turret',
    title: 'Башня «MK1к»',
    desc: 'Кустарно изготовлена по чертежам танка «MK1»',
    price: 120,
    craftCost: { ferrous: 2, nonferrous: 1, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_turret_mk1_base.png',
      bottomPivot: { x: 60, y: 42 }, // Нижний погон, садится на turretAnchor корпуса
      gunAnchor: { x: 91, y: 24 },    // Маска орудия, откуда выходит ствол
      brainAnchor: { x: 58, y: 17 },
      externalSlots: [
        { x: 40, y: 4, maxTurretMass: 0.5 } // Сюда можно поставить обвес ИЛИ башню весом <= 0.5 т
      ]
    },
    stats: {
      mass: 2,
      armor: 14,
      ricochet: 3,
      maxCaliber: 60,
      maxRaids: 40
    }
  },
    mod_turret_ms1: {
    id: 'mod_turret_ms1',
    category: 'turret',
    title: 'Башня «МС-1к обр 30»',
    desc: 'Кустарно изготовлена по чертежам танка «МС-1»',
    price: 100,
    craftCost: { ferrous: 1, nonferrous: 1, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_turret_ms1_base.png',
      bottomPivot: { x: 38, y: 41 }, // Нижний погон, садится на turretAnchor корпуса
      gunAnchor: { x: 70, y: 28 },    // Маска орудия, откуда выходит ствол
      brainAnchor: { x: 44, y: 15 }   // Крыша башни под танковый мозг
    },
    stats: {
      mass: 0.55,
      armor: 15,
      ricochet: 5,
      maxCaliber: 45,
      maxRaids: 30
    }
  },
    mod_turret_t40: {
    id: 'mod_turret_t40',
    category: 'turret',
    title: 'Башня «Т-40к»',
    desc: 'Кустарно изготовленная башня лёгкого плавающего танка Т-40, конической формы, сварная из катаных бронеплит и противопульным бронированием.',
    price: 150,
    craftCost: { ferrous: 1, nonferrous: 1, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_turret_t40_base.png',
      bottomPivot: { x: 30, y: 28 }, // Нижний погон, садится на turretAnchor корпуса
      gunAnchor: { x: 60, y: 14 },    // Маска орудия, откуда выходит ствол
      brainAnchor: { x: 30, y: 8 },   // Крыша башни под танковый мозг
      externalSlots: [
        { x: 25, y: 2 }
      ]
    },
    stats: {
      mass: 0.45,
      armor: 18,
      ricochet: 8,
      maxCaliber: 45,
      maxRaids: 40
    }
  },
    mod_turret_t1: {
    id: 'mod_turret_t1',
    category: 'turret',
    title: 'Башня «L.Tr.к»',
    desc: 'Кустарно изготовленная Башня немецкого опытного лёгкого танка Leichttraktor',
    price: 150,
    craftCost: { ferrous: 1, nonferrous: 1, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_turret_t1_base.png',
      bottomPivot: { x: 26, y: 31 }, // Нижний погон, садится на turretAnchor корпуса
      gunAnchor: { x: 57, y: 18 },    // Маска орудия, откуда выходит ствол
      brainAnchor: { x: 29, y: 14 },   // Крыша башни под танковый мозг
      externalSlots: [
        { x: 20, y: 5 }
      ]
    },
    stats: {
      mass: 0.7,
      armor: 14,
      ricochet: 8,
      maxCaliber: 45,
      maxRaids: 40
    }
  },
    mod_turret_t60: {
    id: 'mod_turret_t60',
    category: 'turret',
    title: 'Башня «Т-60к»',
    desc: 'Кустарно изготовленная башня лёгкого танка Т-60, коническая восьмигранная, сварная из катаных бронеплит с прямоугольной лобовой нишей и очень низким силуэтом.',
    price: 200,
    craftCost: { ferrous: 1, nonferrous: 1, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_turret_t60_base.png',
      bottomPivot: { x: 30, y: 28 }, // Нижний погон, садится на turretAnchor корпуса
      gunAnchor: { x: 59, y: 14 },    // Маска орудия, откуда выходит ствол
      brainAnchor: { x: 30, y: 7 },   // Крыша башни под танковый мозг
      externalSlots: [
        { x: 26, y: 2 }
      ]
    },
    stats: {
      mass: 0.5,
      armor: 25,
      ricochet: 8,
      maxCaliber: 45,
      maxRaids: 40,
      armorBonus: 2
    }
  },
    mod_turret_bt2: {
    id: 'mod_turret_bt2',
    category: 'turret',
    title: 'Башня «БТ-5к»',
    desc: 'Кустарно изготовлена по чертежам танка «БТ-5к». Сварная башня из катаных бронеплит',
    price: 220,
    craftCost: { ferrous: 1, nonferrous: 1, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_turret_bt2_base.png',
      bottomPivot: { x: 35, y: 42 }, // Нижний погон, садится на turretAnchor корпуса
      gunAnchor: { x: 70, y: 22 },    // Маска орудия, откуда выходит ствол
      brainAnchor: { x: 42, y: 18 },   // Крыша башни под танковый мозг
      externalSlots: [
        { x: 30, y: 2 }
      ]
    },
    stats: {
      mass: 1.1,
      armor: 26,
      ricochet: 5,
      maxCaliber: 80,
      maxRaids: 35
    }
  },
    mod_turret_pz2ab: {
    id: 'mod_turret_pz2ab',
    category: 'turret',
    title: 'Башня « PzKpfw II Ausf. bк»',
    desc: 'Башня немецкого лёгкого танка PzKpfw II Ausf. b, многогранная коническая, сварная из катаных листов безникелевой бронестали с круговым противопульным бронированием.',
    price: 240,
    craftCost: { ferrous: 1, nonferrous: 1, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_turret_pz2ab_base.png',
      bottomPivot: { x: 36, y: 43 }, // Нижний погон, садится на turretAnchor корпуса
      gunAnchor: { x: 72, y: 23 },    // Маска орудия, откуда выходит ствол
      brainAnchor: { x: 42, y: 17 },   // Крыша башни под танковый мозг
      externalSlots: [
        { x: 38, y: 7 }
      ]
    },
    stats: {
      mass: 0.9,
      armor: 30,
      ricochet: 5,
      maxCaliber: 50,
      maxRaids: 35
    }
  },
  mod_turret_t34obr40k: {
    id: 'mod_turret_t34obr40k',
    category: 'turret',
    title: 'Башня «Т-34к обр. 40»',
    desc: 'Кустарно изготовлена по чертежам танка «Т-34». Сварная башня из катаных бронеплит',
    price: 400,
    craftCost: { ferrous: 3, nonferrous: 2, zip: 1, ecb: 1, },
    art: {
      base: 'img/tank_parts/mod_turret_t34obr40k_base.png',
      bottomPivot: { x: 52, y: 56 }, // Нижний погон, садится на turretAnchor корпуса
      gunAnchor: { x: 90, y: 27 },    // Маска орудия, откуда выходит ствол
      brainAnchor: { x: 60, y: 18 },   // Крыша башни под танковый мозг
      externalSlots: [
        { x: 34, y: 2, maxTurretMass: 1.0 } // Сюда можно поставить обвес ИЛИ башню весом <= 1.0 т
      ]
    },
    stats: {
      mass: 3,
      armor: 75,
      ricochet: 7,
      maxCaliber: 130,
      maxRaids: 50
    }
  },
    mod_gun_20: {
    id: 'mod_gun_20',
    category: 'gun',
    title: 'Орудие труба 20-мм',
    desc: 'Пушка из водопроводной трубы диаметра около 20мм',
    price: 20,
    craftCost: { nonferrous: 1, pol: 1 },
    art: {
      base: 'img/tank_parts/mod_gun_20_base.png',
      mountPivot: { x: 18, y: 8 }    // Стык маски орудия с правой стенкой башни
    },
    stats: {
      mass: 0.2,
      caliber: 20,
      damage: 2,
      penetration: 2,
      reloadTime: 3,
      range: 300,
      critChance: 2,
      critDamage: 130,
      baseAccuracy: 50,
      maxRaids: 20
    }
  },
    mod_gun_20_tnsh: {
    id: 'mod_gun_20_tnsh',
    category: 'gun',
    title: 'Орудие «20-мм ТНШк»',
    desc: 'Кустарно изготовленная 20-мм танковая пушка ТНШ (Танковая Нудельмана — Шпитального) — автоматическая скорострельная пушка, созданная на базе авиационной пушки ШВАК для вооружения лёгких танков.',
    price: 50,
    craftCost: { ferrous: 1, nonferrous: 1, pol: 1 },
    art: {
      base: 'img/tank_parts/mod_gun_20_tnsh_base.png',
      mountPivot: { x: 12, y: 7 }    // Стык маски орудия с правой стенкой башни
    },
    stats: {
      mass: 0.2,
      caliber: 20,
      damage: 5,
      penetration: 20,
      reloadTime: 1,
      range: 350,
      critChance: 6,
      critDamage: 130,
      baseAccuracy: 80,
      maxRaids: 40
    }
  },
    mod_gun_20_kwk38: {
    id: 'mod_gun_20_kwk38',
    category: 'gun',
    title: 'Орудие «20-мм KwK 38к»',
    desc: 'Кустарно изготовленная германская 20-мм автоматическая нарезная танковая пушка, разработанная фирмой Mauser.',
    price: 60,
    craftCost: { ferrous: 1, nonferrous: 1, pol: 1 },
    art: {
      base: 'img/tank_parts/mod_gun_20_kwk38_base.png',
      mountPivot: { x: 22, y: 5 }    // Стык маски орудия с правой стенкой башни
    },
    stats: {
      mass: 0.1,
      caliber: 20,
      damage: 6,
      penetration: 23,
      reloadTime: 0.6,
      range: 400,
      critChance: 5,
      critDamage: 130,
      baseAccuracy: 80,
      maxRaids: 40
    }
  },
    mod_gun_20_2br: {
    id: 'mod_gun_20_2br',
    category: 'gun',
    title: 'Орудие «2 cm Breda»',
    desc: 'Кустарно изготовленная итальянская 20-мм автоматическая пушка.',
    price: 75,
    craftCost: { ferrous: 1, nonferrous: 2, pol: 1 },
    art: {
      base: 'img/tank_parts/mod_gun_20_2br_base.png',
      mountPivot: { x: 18, y: 5 }    // Стык маски орудия с правой стенкой башни
    },
    stats: {
      mass: 0.2,
      caliber: 20,
      damage: 5,
      penetration: 30,
      reloadTime: 1.5,
      range: 350,
      critChance: 6,
      critDamage: 130,
      baseAccuracy: 85,
      maxRaids: 40
    }
  },
    mod_gun_20_flack38: {
    id: 'mod_gun_20_flack38',
    category: 'gun',
    title: 'Орудие «20-мм FlaK 38к»',
    desc: 'Кустарно изготовленная германская 20-мм автоматическая зенитная пушка, разработанная фирмой Mauser.',
    price: 120,
    craftCost: { ferrous: 1, nonferrous: 2, pol: 2, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_gun_20_flack38_base.png',
      mountPivot: { x: 22, y: 5 }    // Стык маски орудия с правой стенкой башни
    },
    stats: {
      mass: 0.6,
      caliber: 20,
      damage: 6,
      penetration: 39,
      reloadTime: 0.5,
      range: 400,
      critChance: 7,
      critDamage: 130,
      baseAccuracy: 90,
      maxRaids: 30
    }
  },
    mod_gun_37_m1916: {
    id: 'mod_gun_37_m1916',
    category: 'gun',
    title: 'Орудие 37-мм «M1916ф»',
    desc: 'Лёгкое фугасное орудие поддержки пехоты, разработанное во Франции в 1916 году и адаптированное в США',
    price: 45,
    craftCost: { ferrous: 1, nonferrous: 1, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_gun_37_m1916_base.png',
      mountPivot: { x: 9, y: 9 }    // Стык маски орудия с правой стенкой башни
    },
    stats: {
      mass: 0.15,
      caliber: 37,
      damage: 20,
      penetration: 15,
      reloadTime: 2,
      range: 400,
      critChance: 10,
      critDamage: 300,
      baseAccuracy: 60,
      maxRaids: 35
    }
  },
    mod_gun_37_m1924: {
    id: 'mod_gun_37_m1924',
    category: 'gun',
    title: 'Орудие 37-мм «M1916»',
    desc: 'Американская опытная 37-мм полуавтоматическая танковая пушка конструкции Джона Браунинга, собрана на коленке.',
    price: 55,
    craftCost: { ferrous: 1, nonferrous: 1, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_gun_37_m1924_base.png',
      mountPivot: { x: 9, y: 9 }    // Стык маски орудия с правой стенкой башни
    },
    stats: {
      mass: 0.15,
      caliber: 37,
      damage: 12,
      penetration: 31,
      reloadTime: 1.8,
      range: 420,
      critChance: 5,
      critDamage: 130,
      baseAccuracy: 60,
      maxRaids: 35
    }
  },
    mod_gun_37_goch: {
    id: 'mod_gun_37_goch',
    category: 'gun',
    title: 'Орудие 37-мм типа Гочкис',
    desc: 'Кустарно изготовленная по чертежам орудие похожее на 37-мм пушку Гочкиса',
    price: 50,
    craftCost: { ferrous: 1, nonferrous: 1, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_gun_37_goch_base.png',
      mountPivot: { x: 16, y: 8 }    // Стык маски орудия с правой стенкой башни
    },
    stats: {
      mass: 0.2,
      caliber: 37,
      damage: 10,
      penetration: 30,
      reloadTime: 2,
      range: 500,
      critChance: 5,
      critDamage: 130,
      baseAccuracy: 60,
      maxRaids: 30
    }
  },
    mod_gun_45_obr32: {
    id: 'mod_gun_45_obr32',
    category: 'gun',
    title: 'Орудие 45-мм обр. 32',
    desc: 'Кустарно изготовленная по чертежам орудие 45-мм образца 1932',
    price: 60,
    craftCost: { ferrous: 1, nonferrous: 2, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_gun_45_obr32_base.png',
      mountPivot: { x: 16, y: 8 }    // Стык маски орудия с правой стенкой башни
    },
    stats: {
      mass: 0.2,
      caliber: 45,
      damage: 14,
      penetration: 50,
      reloadTime: 3,
      range: 550,
      critChance: 5,
      critDamage: 130,
      baseAccuracy: 70,
      maxRaids: 35
    }
  },
    mod_gun_37_b3: {
    id: 'mod_gun_37_b3',
    category: 'gun',
    title: 'Орудие 37-мм «Б-3к»',
    desc: 'Кустарно изготовленное по чертежам орудие 37-мм «Б-3»',
    price: 70,
    craftCost: { ferrous: 1, nonferrous: 2, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_gun_37_b3_base.png',
      mountPivot: { x: 21, y: 8 }    // Стык маски орудия с правой стенкой башни
    },
    stats: {
      mass: 0.2,
      caliber: 37,
      damage: 13,
      penetration: 35,
      reloadTime: 2,
      range: 530,
      critChance: 6,
      critDamage: 135,
      baseAccuracy: 75,
      maxRaids: 35
    }
  },
    mod_gun_37_kwk36: {
    id: 'mod_gun_37_kwk36',
    category: 'gun',
    title: 'Орудие 37-мм «3,7 cm KwK 36 L/45»',
    desc: 'Немецкая 37-мм нарезная танковая пушка, разработанная фирмой Rheinmetall-Borsig, но изготовленная из подручных средств.',
    price: 100,
    craftCost: { ferrous: 1, nonferrous: 2, zip: 2 },
    art: {
      base: 'img/tank_parts/mod_gun_37_kwk36_base.png',
      mountPivot: { x: 18, y: 5 }    // Стык маски орудия с правой стенкой башни
    },
    stats: {
      mass: 0.25,
      caliber: 37,
      damage: 15,
      penetration: 40,
      reloadTime: 2.5,
      range: 550,
      critChance: 6,
      critDamage: 135,
      baseAccuracy: 85,
      maxRaids: 35
    }
  },
    mod_gun_40_qf2pdr: {
    id: 'mod_gun_40_qf2pdr',
    category: 'gun',
    title: 'Орудие 40-мм «Ordnance QF 2-pdr»',
    desc: 'Британская «двухфунтовка», нарезная противотанковая и танковая пушка Соединенных Королевств.',
    price: 120,
    craftCost: { ferrous: 1, nonferrous: 2, zip: 2 },
    art: {
      base: 'img/tank_parts/mod_gun_40_qf2pdr_base.png',
      mountPivot: { x: 22, y: 9 }    // Стык маски орудия с правой стенкой башни
    },
    stats: {
      mass: 0.6,
      caliber: 40,
      damage: 15,
      penetration: 45,
      reloadTime: 3,
      range: 550,
      critChance: 5,
      critDamage: 135,
      baseAccuracy: 80,
      maxRaids: 40
    }
  },
    mod_gun_40_pp: {
    id: 'mod_gun_40_pp',
    category: 'gun',
    title: 'Орудие 40-мм «40 mm Pom-Pom»',
    desc: 'Британская 40-мм автоматическая скорострельная пушка фирмы Vickers.',
    price: 125,
    craftCost: { ferrous: 1, nonferrous: 2, zip: 2 },
    art: {
      base: 'img/tank_parts/mod_gun_40_pp_base.png',
      mountPivot: { x: 22, y: 9 }    // Стык маски орудия с правой стенкой башни
    },
    stats: {
      mass: 0.6,
      caliber: 40,
      damage: 15,
      penetration: 40,
      reloadTime: 2,
      range: 530,
      critChance: 5,
      critDamage: 135,
      baseAccuracy: 80,
      maxRaids: 40
    }
  },
    mod_gun_45_20kb3: {
    id: 'mod_gun_45_20kb3',
    category: 'gun',
    title: 'Орудие 45-мм «20-кк»',
    desc: 'Кустарно изготовленная по чертежам орудие, созданное на базе противотанковой пушки 19-К',
    price: 125,
    craftCost: { ferrous: 2, nonferrous: 2, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_gun_45_20kb3_base.png',
      mountPivot: { x: 21, y: 9 }    // Стык маски орудия с правой стенкой башни
    },
    stats: {
      mass: 0.3,
      caliber: 45,
      damage: 17,
      penetration: 51,
      reloadTime: 3.5,
      range: 580,
      critChance: 6,
      critDamage: 135,
      baseAccuracy: 78,
      maxRaids: 35
    }
  },
    mod_gun_76_l11: {
    id: 'mod_gun_76_l11',
    category: 'gun',
    title: 'Орудие 76,2-мм Л-11ББ обр. 38',
    desc: 'Кустарно изготовленная короткоствольная 76,2-мм танковая пушка Л-11 по чертежам образца 1938/39 года',
    price: 380,
    craftCost: { ferrous: 1, nonferrous: 2, zip: 1, ecb: 1, },
    art: {
      base: 'img/tank_parts/mod_gun_76_l11_base.png',
      mountPivot: { x: 20, y: 23 }    // Стык маски орудия с правой стенкой башни
    },
    stats: {
      mass: 1,
      caliber: 76,
      damage: 38,
      penetration: 70,
      reloadTime: 7,
      range: 600,
      critChance: 5,
      critDamage: 130,
      baseAccuracy: 70,
      accuracy: 0.5,
      maxRaids: 40
    }
  },
    mod_eng_sh: {
    id: 'mod_eng_sh',
    category: 'engine',
    title: 'Двигатель «Шепоток»  5 лс',
    desc: 'Отличный двигатель от мотокосы. Урчит, пыхтит и крутит вал.',
    price: 50,
    craftCost: { pol: 2, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_eng_sh_base.png',
    },
    stats: {
      mass: 0.1,
      enginePower: 5,
      maxRaids: 30
    }
  },
  mod_eng_b234: {
    id: 'mod_eng_b234',
    category: 'engine',
    title: 'Двигатель В-2-34  500 лс',
    desc: 'Собранный и восстановленный V-образный 12-цилиндровый дизель В-2-34 мощностью 500 л. с.',
    price: 500,
    craftCost: { nonferrous: 3, pol: 3, zip: 1 },
    art: {
      base: 'img/tank_parts/mod_eng_b234_base.png',
    },
    stats: {
      mass: 1,
      enginePower: 500,
      maxRaids: 40
    }
  },
  mod_braincase_ban: {
    id: 'mod_braincase_ban',
    category: 'brainCase',
    title: 'Банка для мозга',
    desc: 'Трехлитровая банка из-под солений с проводами и микросхемами.',
    price: 50,
    craftCost: { pol: 1, microchip: 1 },
    art: {
      base: 'img/tank_parts/mod_braincase_ban_base.png',
    },
    stats: {
      mass: 0.1,
      maxRaids: 50,
      hpBonus: 5
    }
  },
  //ящик
  ext_sidor: {
    id: 'ext_sidor',
    category: 'external',
    mountTarget: 'any', // Можно повесить и на корпус, и на башню
    title: 'Вещмешок «Сидор»',
    desc: 'Мешок из брезента, дешево, просто, эффективно.',
    price: 10,
    craftCost: { pol: 1 },
    art: {
      base: 'img/tank_parts/ext_sidor_base.png',
      mountPivot: { x: 18, y: 24 }
    },
    stats: {
      mass: 0.1,
      lootBonus: 1,
      maxRaids: 50
    }
  },
  ext_wood_box: {
    id: 'ext_wood_box',
    category: 'external',
    mountTarget: 'hull', // Можно повесить и на корпус, и на башню
    title: 'Деревянный ящик',
    desc: 'Скобяной дощатый короб на надгусеничную полку или корму башни. Увеличивает место под трофеи.',
    price: 90,
    craftCost: { ferrous: 1, zip: 1 },
    art: {
      base: 'img/tank_parts/ext_wood_box_base.png',
      mountPivot: { x: 50, y: 16 }
    },
    stats: {
      mass: 0.1,
      lootBonus: 2,
      maxRaids: 50
    }
  },
  ext_wood_box2: {
    id: 'ext_wood_box2',
    category: 'external',
    mountTarget: 'hull', // Можно повесить и на корпус, и на башню - any
    title: 'Короб «Звезда-1»',
    desc: 'Прочный дощатый короб со звездой на надгусеничную полку или корму башни. Увеличивает место под трофеи.',
    price: 120,
    craftCost: { nonferrous: 1, pol: 1, zip: 1 },
    art: {
      base: 'img/tank_parts/ext_wood_box2_base.png',
      mountPivot: { x: 47, y: 22 }
    },
    stats: {
      mass: 0.1,
      lootBonus: 3,
      maxRaids: 50,
      hpBonus: 1
    }
  },
  ext_wood_box3: {
    id: 'ext_wood_box3',
    category: 'external',
    mountTarget: 'hull', // Можно повесить и на корпус, и на башню - any
    title: 'Короб «Прочный»',
    desc: 'Прочный металлический короб для ЗИП и снаряжения.',
    price: 120,
    craftCost: { ferrous: 1, pol: 1, zip: 1 },
    art: {
      base: 'img/tank_parts/ext_wood_box3_base.png',
      mountPivot: { x: 34, y: 16 }
    },
    stats: {
      mass: 0.1,
      lootBonus: 2,
      maxRaids: 50,
      armorBonus: 1,
      hpBonus: 1
    }
  },
  ext_helm: {
    id: 'ext_helm',
    category: 'external',
    mountTarget: 'turret', // Можно повесить и на корпус, и на башню - any
    title: 'Каска «СШ-40»',
    desc: 'Каска типа «СШ-40» изготовленная под башню танка.',
    price: 150,
    craftCost: { nonferrous: 1, pol: 1 },
    art: {
      base: 'img/tank_parts/ext_helm_base.png',
      mountPivot: { x: 26, y: 27 }
    },
    stats: {
      mass: 0.1,
      maxRaids: 50,
      armorBonus: 1
    }
  },
    // --- Артефакты (устанавливаются в слоты артефактов корпуса/башни) ---
  art_scb70: {
    id: 'art_scb70',
    category: 'artifact',
    title: 'Батарея «СЦБ-70»',
    desc: 'Военный аккумулятор для усиления функций мозга.',
    price: 450,
   craftCost: { nonferrous: 2, ecb: 1 },
    art: {
      base: 'img/tank_parts/mod_battery_scb70_base.png',
    },
    stats: {
      mass: 0.1,
      reloadBonus: 2,
    }
  },
  art_zst80: {
    id: 'art_zst80',
    category: 'artifact',
    title: 'Батарея «3СТ-80к',
    desc: 'Тяжёлая 6-вольтовая батарея для усиления функций мозга.',
    price: 650,
    craftCost: { nonferrous: 2, ecb: 1, rareEarth: 1 },
    art: {
      base: 'img/tank_parts/mod_battery_zst80_base.png',
    },
    stats: {
      mass: 0.15,
      reloadBonus: 3,
      accuracy: 1
    }
  },
  art_6st80: {
    id: 'art_6st80',
    category: 'artifact',
    title: 'Батарея «6СТ-80к»',
    desc: '12-вольтовая стартерная батарея для усиления функций мозга, повышенной надёжности.',
    price: 850,
    craftCost: { nonferrous: 3, ecb: 1, rareEarth: 2 },
    art: {
      base: 'img/tank_parts/mod_battery_6st80_base.png',
    },
    stats: {
      mass: 0.2,
      reloadBonus: 4,
      accuracy: 1,
      hpBonus: 5
    }
  },
};
const MODULE_CATEGORY_SCHEMA = {
  chassis:   { title: 'Ходовая' },
  hull:      { title: 'Корпус' },
  turret:    { title: 'Башня' },
  gun:       { title: 'Орудие' },
  engine:    { title: 'Двигатель' },
  battery:   { title: 'Аккумулятор' },
  brainCase: { title: 'Ёмкость для мозга' },
  external:  { title: 'Навесное оборудование' },
  internal:  { title: 'Внутреннее оборудование' },
  artifact:  { title: 'Артефакт' }

};



function getModuleArtUrl(mod, rarityId) {
  if (!mod || !mod.art) return '';
  const r = rarityId || mod.rarity || 'common';

  if (r === 'trash') {
    if (mod.art.trash) return mod.art.trash;
    if (mod.art.base && mod.art.base.includes('_base.')) {
      return mod.art.base.replace('_base.', '_trash.');
    }
  }

  if (r === 'epic' || r === 'legendary' || r === 'unique') {
    if (mod.art.elite) return mod.art.elite;
    if (mod.art.base && mod.art.base.includes('_base.')) {
      return mod.art.base.replace('_base.', '_elite.');
    }
  }

  return mod.art.base || mod.art.trash || mod.art.elite || '';
}

function showModuleDetailsModal(mod, currentRaids) {
  if (!mod) return;
  
  const rInfo = mod.rarityInfo || MODULE_RARITIES[mod.rarity] || MODULE_RARITIES.common;
  const catTitle = MODULE_CATEGORY_SCHEMA[mod.category]?.title || 'Модуль';
  const artUrl = typeof getModuleArtUrl === 'function' ? getModuleArtUrl(mod, rInfo.id) : '';
  const rClass = `rarity-${rInfo.id || 'common'}`;
  const isArtifact = mod.category === 'artifact';
  const isBrokenMod = !isArtifact && currentRaids !== undefined && Number(currentRaids) <= 0;
  
  const raidsText = isArtifact
    ? 'Вечный (не изнашивается)'
    : (isBrokenMod
      ? `<span style="color:#ff595e; font-weight:800;">💥 СЛОМАН (0 / ${mod.stats?.maxRaids || 10} рейд.)</span>`
      : (currentRaids !== undefined
        ? `${currentRaids} / ${mod.stats?.maxRaids || 10} рейд.`
        : `${mod.stats?.maxRaids || 10} рейд.`));



  const metaOrder = Object.keys(MODULE_STAT_META);
  const statKeys = Object.keys(mod.stats || {}).sort((a, b) => {
    const ia = metaOrder.indexOf(a);
    const ib = metaOrder.indexOf(b);
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
  });

  const statsRowsHtml = statKeys.map(key => {
    const val = mod.stats?.[key];
    if (val === undefined || val === null) return '';
    const meta = MODULE_STAT_META[key] || { label: key, unit: '' };
    const sign = (key === 'armorBonus' || key === 'hpBonus' || key === 'accuracy' || key === 'reloadBonus') && val > 0 ? '+' : '';
    const valColor = val < 0 ? '#ff595e' : '#fff';
    return `
      <div style="display: flex; justify-content: space-between; padding: 2px 0; border-bottom: 1px solid rgba(255,255,255,0.06);">
        <span style="color: #bbb;">${meta.label}:</span>
        <b style="color: ${valColor};">${sign}${val} ${meta.unit}</b>
      </div>
    `;
  }).join('');


  const isItemInstance = currentRaids !== undefined || isArtifact;
  const frameClass = isItemInstance ? `shop-item-art ${rClass}${isBrokenMod ? ' is-broken-mod' : ''}` : 'bp-paper-art';
  const baseFallback = mod.art?.base || '';
  const iconHtml = artUrl
    ? `<div class="${frameClass}" style="margin: 0; flex-shrink: 0; cursor: default;"><img src="${artUrl}" onerror="if('${baseFallback}'){this.onerror=null;this.src='${baseFallback}';}" alt="${mod.title}"></div>`
    : `<div class="${frameClass}" style="margin: 0; flex-shrink: 0; cursor: default;"><span style="font-size: 26px;">${isArtifact ? '💠' : '⚙️'}</span></div>`;

  const subHeader = isItemInstance
    ? `${catTitle} • Качество: <b style="color: ${rInfo.color};">${rInfo.title}</b>`
    : `${catTitle} • <b style="color: #d4bc8b;">📐 Базовый чертёж</b>`;

  const titleColor = isItemInstance ? rInfo.color : '#ffca3a';


  const html = `
    <div style="display: flex; align-items: center; gap: 10px; text-align: left; margin-bottom: 8px;">
      ${iconHtml}
      <div style="flex: 1; min-width: 0;">
        <div style="font-size: 15px; font-weight: 800; color: ${titleColor}; line-height: 1.25; margin-bottom: 4px; word-wrap: break-word;">${mod.title}</div>
        <div style="font-size: 12px; color: #aaa; line-height: 1.3;">${subHeader}</div>
      </div>
    </div>
    ${mod.desc ? `<p style="font-size: 12px; color: #ccc; text-align: left; margin-bottom: 8px; line-height: 1.35;">${mod.desc}</p>` : ''}
    <div style="text-align: left; font-size: 12px; background: rgba(0,0,0,0.28); padding: 6px 10px; border-radius: 8px;">
      <div style="display: flex; justify-content: space-between; padding: 2px 0; border-bottom: 1px solid rgba(255,255,255,0.06);">
        <span style="color: #bbb;">Состояние:</span>
        <b style="color: #8ac926;">${raidsText}</b>
      </div>
      ${statsRowsHtml}
      <div style="display: flex; justify-content: space-between; padding: 2px 0;">
        <span style="color: #bbb;">Оценочная стоимость:</span>
        <b style="color: #ffca3a;">${mod.price || 0} 💰</b>
      </div>
    </div>
  `;

  if (typeof showGameAlert === 'function') {
    showGameAlert('', '', html);
  }
 
}
const RARITY_UPGRADE_ORDER = Array.of('trash', 'common', 'rare', 'epic', 'legendary');

function upgradeRarityOneStep(rarityId) {
  const idx = RARITY_UPGRADE_ORDER.indexOf(rarityId);
  if (idx === -1) return rarityId;
  // Потолок улучшения — легендарный ('legendary'), в уникальный ('unique') не переходит
  if (idx >= RARITY_UPGRADE_ORDER.length - 1) {
    return 'legendary';
  }
  return RARITY_UPGRADE_ORDER[idx + 1];
}
