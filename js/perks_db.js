const PERKS_DB = Array.of(
  {
    id: 'perk_int',
    title: 'Интеллект',
    icon: 'img/perks/perk_int.png',
    fallbackEmoji: '🧠',
    desc: 'Углублённое изучение схем и тактики. Повышает базовый Интеллект на +1 за ранг.',
    baseCost: 1,
    scalingCost: true,
    reqType: 'level',
    reqBase: 2,
    reqStep: 2,
    bonusLabel: '+1 🧠 Интеллект за ранг',
    applyImmediate: (state) => {
      if (!state.skills) state.skills = { intelligence: 1, charisma: 1, luck: 1 };
      state.skills.intelligence = (Number(state.skills.intelligence) || 1) + 1;
    },
    revertAll: (state, ranks) => {
      if (state.skills) state.skills.intelligence = Math.max(1, (Number(state.skills.intelligence) || 1) - ranks);
    }
  },
  {
    id: 'perk_react',
    title: 'Реакция',
    icon: 'img/perks/perk_react.png',
    fallbackEmoji: '⚡',
    desc: 'Молниеносная работа рычагами и приводами. Повышает базовую Реакцию (Скорость) на +1 за ранг.',
    baseCost: 1,
    scalingCost: true,
    reqType: 'level',
    reqBase: 2,
    reqStep: 2,
    bonusLabel: '+1 ⚡ Реакция за ранг',
    applyImmediate: (state) => {
      if (!state.skills) state.skills = { intelligence: 1, charisma: 1, luck: 1 };
      state.skills.charisma = (Number(state.skills.charisma) || 1) + 1;
    },
    revertAll: (state, ranks) => {
      if (state.skills) state.skills.charisma = Math.max(1, (Number(state.skills.charisma) || 1) - ranks);
    }
  },
  {
    id: 'perk_luck',
    title: 'Удача',
    icon: 'img/perks/perk_luck.png',
    fallbackEmoji: '🍀',
    desc: 'Снаряды проходят в миллиметре от брони, а в ящиках попадаются ценные узлы. +1 Удача за ранг.',
    baseCost: 1,
    scalingCost: true,
    reqType: 'level',
    reqBase: 2,
    reqStep: 2,
    bonusLabel: '+1 🍀 Удача за ранг',
    applyImmediate: (state) => {
      if (!state.skills) state.skills = { intelligence: 1, charisma: 1, luck: 1 };
      state.skills.luck = (Number(state.skills.luck) || 1) + 1;
    },
    revertAll: (state, ranks) => {
      if (state.skills) state.skills.luck = Math.max(1, (Number(state.skills.luck) || 1) - ranks);
    }
  },
  {
    id: 'perk_eagle_eye',
    title: 'Зоркий Сокол',
    icon: 'img/perks/perk_eagle_eye.png',
    fallbackEmoji: '🦅',
    desc: 'И звание самого меткого индейца СССР.',
    baseCost: 1,
    scalingCost: true,
    reqType: 'intelligence',
    reqBase: 5,
    reqStep: 3,
    bonusPerRank: 2, // +2% к точности за каждый ранг
    bonusLabel: '+2% к итоговой точности за ранг'
  },
  {
    id: 'perk_dodger',
    title: 'Изворотливый',
    icon: 'img/perks/perk_dodger.png',
    fallbackEmoji: '🛡️',
    desc: 'Умение среагировать и подставить броню под выгодный угол.',
    baseCost: 1,
    scalingCost: true,
    reqType: 'charisma',
    reqBase: 5,
    reqStep: 3,
    bonusPerRank: 2, // +2% к итоговой броне за каждый ранг
    bonusLabel: '+2% к итоговой броне за ранг'
  },
  {
    id: 'perk_avoska',
    title: 'Авоська',
    icon: 'img/perks/perk_avoska.png',
    fallbackEmoji: '🕸️',
    desc: 'Когда трюмы забиты, всегда найдётся место в сетке.',
    baseCost: 1,
    scalingCost: true,
    reqType: 'level',
    reqBase: 4,
    reqStep: 4,
    bonusPerRank: 1.5, // +1.5 т к вместимости трюма за каждый ранг
    bonusLabel: '+1.5 т к трюму для лута за ранг'
  },
  {
    id: 'perk_mind_power',
    title: 'Сила мысли',
    icon: 'img/perks/perk_mind_power.png',
    fallbackEmoji: '🧘',
    desc: 'Морально готов к тяготам и лишениям.',
    baseCost: 1,
    scalingCost: true,
    reqType: 'intelligence',
    reqBase: 4,
    reqStep: 3,
    bonusPerRank: 3, // +3% к ОЗ за каждый ранг
    bonusLabel: '+3% к прочности (ОЗ) за ранг'
  },
  {
    id: 'perk_pedals',
    title: 'Жми педали',
    icon: 'img/perks/perk_pedals.png',
    fallbackEmoji: '🏎️',
    desc: 'Больше скорость – меньше ям.',
    baseCost: 1,
    scalingCost: true,
    reqType: 'charisma',
    reqBase: 4,
    reqStep: 3,
    bonusPerRank: 2, // +2 км/ч к скорости танка за каждый ранг
    bonusLabel: '+2 км/ч к скорости танка за ранг'
  },
  {
    id: 'perk_six_seven',
    title: '6-7',
    icon: 'img/perks/perk_six_seven.png',
    fallbackEmoji: '🎯',
    desc: 'Обострённые шестое и седьмое чувство.',
    baseCost: 1,
    scalingCost: true,
    reqType: 'luck',
    reqBase: 5,
    reqStep: 3,
    bonusPerRank: 2, // +2% к шансу крита за каждый ранг
    bonusLabel: '+2% к шансу крита за ранг'
  },
  {
    id: 'perk_fast_exp',
    title: 'Полевой курс',
    icon: 'img/perks/perk_fast_exp.png',
    fallbackEmoji: '🎖️',
    desc: 'Ускоренная обкатка экипажа по фронтовым конспектам. Мгновенно даёт +1000 опыта (цена не растёт).',
    baseCost: 1,
    scalingCost: false,
    reqType: 'level',
    reqBase: 10,
    reqStep: 0,
    bonusLabel: '+1000 🎖 опыта мгновенно',
    applyImmediate: () => {
      if (typeof addXp === 'function') addXp(1000);
    }
  }
);

function getPerkRank(perkId) {
  return Math.max(0, Number(gameState?.perks?.[perkId]) || 0);
}

// Считает сколько всего очков выдано (по 1 за каждый чётный уровень) и сколько уже вложено
function getTotalEarnedPerkPoints() {
  const lvl = Math.max(1, Number(gameState?.level) || 1);
  return Math.floor(lvl / 2);
}

function getSpentPerkPoints() {
  let spent = 0;
  PERKS_DB.forEach(p => {
    const rank = getPerkRank(p.id);
    if (rank <= 0) return;
    if (p.scalingCost) {
      // Арифметическая прогрессия: 1 + 2 + ... + rank
      spent += (rank * (2 * p.baseCost + (rank - 1))) / 2;
    } else {
      spent += rank * p.baseCost;
    }
  });
  return spent;
}

function getAvailablePerkPoints() {
  return Math.max(0, getTotalEarnedPerkPoints() - getSpentPerkPoints());
}

function getPerkNextState(perk) {
  const rank = getPerkRank(perk.id);
  const cost = perk.scalingCost ? perk.baseCost + rank : perk.baseCost;
  const reqValue = perk.reqBase + rank * (perk.reqStep || 0);

  let currentStat = 0;
  let reqLabel = '';
  if (perk.reqType === 'level') {
    currentStat = Number(gameState?.level) || 1;
    reqLabel = `Уровень ${reqValue}`;
  } else if (perk.reqType === 'intelligence') {
    currentStat = Number(gameState?.skills?.intelligence) || 1;
    reqLabel = `Интеллект ${reqValue}`;
  } else if (perk.reqType === 'charisma') {
    currentStat = Number(gameState?.skills?.charisma) || 1;
    reqLabel = `Реакция ${reqValue}`;
  } else if (perk.reqType === 'luck') {
    currentStat = Number(gameState?.skills?.luck) || 1;
    reqLabel = `Удача ${reqValue}`;
  }

  return {
    rank,
    cost,
    reqValue,
    reqLabel,
    meetsReq: currentStat >= reqValue
  };
}

// Хелперы бонусов перков для js/hangar.js и js/battle.js
function getTankPerksArmorBonus() {
  return getPerkRank('perk_dodger') * 2;
}
function getTankPerksHpBonus() {
  return getPerkRank('perk_mind_power') * 3;
}
function getTankPerksAccuracyBonus() {
  return getPerkRank('perk_eagle_eye') * 2;
}
function getTankPerksCritBonus() {
  return getPerkRank('perk_six_seven') * 2;
}
function getTankPerksSpeedBonus() {
  return getPerkRank('perk_pedals') * 2;
}
function getTankPerksLootBonus() {
  return getPerkRank('perk_avoska') * 1.5;
}
