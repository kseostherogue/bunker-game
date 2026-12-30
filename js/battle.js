// ===== ПОШАГОВЫЙ ТАНКОВЫЙ БОЙ =====
// ===== ПОШАГОВЫЙ ТАНКОВЫЙ БОЙ =====
const ENEMY_FIRST_NAMES = [
  'Йозеф', 'Миша', 'Борис', 'Отто', 'Фриц',
  'Вася', 'Игнат', 'Курт', 'Вальтер', 'Семён', 'Рудольф', 'Гриша', 'Эрих'
];

const ENEMY_NICKNAMES = [
  'Резкий', 'Бык', 'Грустный', 'Ржавый', 'Хмурый', 'Глухой', 'Бешеный', 'Сварной', 'Кривой', 'Тяжёлый', 'Копчёный', 'Угрюмый', 'Лютый', 
  'Кефир', 'Пломбир', 'Тюбик', 'Сухарь'
];

const ENEMY_PERSONALITIES = {
  reckless: {
    id: 'reckless',
    label: '🔥 Безрассудный',
    eyeUrl: 'img/tank_parts/enemy_eye_b.png'
  },
  dumb: {
    id: 'dumb',
    label: '🪨 Тупой',
    eyeUrl: 'img/tank_parts/enemy_eye_t.png'
  },
  strategist: {
    id: 'strategist',
    label: '🧠 Стратег',
    eyeUrl: 'img/tank_parts/enemy_eye_s.png'
  }
};

const CAMP_LEVELS_DB = [
  { level: 0, title: 'Лагерь ур. 0 (Базовый)',     minPrice: 20,   maxPrice: 300,  rarityWeights: { trash: 52, common: 40, rare: 7,  epic: 1  }, extChance: 0.35, artChance: 0.10, maxEnemies: 2 },
  { level: 1, title: 'Лагерь ур. 1 (Полевой)',     minPrice: 200,  maxPrice: 500,  rarityWeights: { trash: 40, common: 45, rare: 12, epic: 3  }, extChance: 0.55, artChance: 0.25, maxEnemies: 2 },
  { level: 2, title: 'Лагерь ур. 2 (Укреплённый)', minPrice: 400,  maxPrice: 600,  rarityWeights: { trash: 28, common: 48, rare: 18, epic: 6  }, extChance: 0.65, artChance: 0.40, maxEnemies: 3 },
  { level: 3, title: 'Лагерь ур. 3 (Гарнизонный)', minPrice: 500,  maxPrice: 750,  rarityWeights: { trash: 18, common: 46, rare: 26, epic: 10 }, extChance: 0.75, artChance: 0.55, maxEnemies: 3 },
  { level: 4, title: 'Лагерь ур. 4 (Бронебаза)',   minPrice: 650,  maxPrice: 1720, rarityWeights: { trash: 12, common: 38, rare: 34, epic: 16 }, extChance: 0.85, artChance: 0.70, maxEnemies: 3 },
  { level: 5, title: 'Лагерь ур. 5 (Цитадель)',    minPrice: 1100, maxPrice: 2150, rarityWeights: { trash: 8,  common: 30, rare: 38, epic: 24 }, extChance: 0.95, artChance: 0.85, maxEnemies: 3 },
  { level: 6, title: 'Лагерь ур. 6 (Штаб)',        minPrice: 1730, maxPrice: 2800, rarityWeights: { trash: 5,  common: 22, rare: 40, epic: 33 }, extChance: 1.00, artChance: 1.00, maxEnemies: 3 }
];

function rollEnemyModuleRarity(tier) {
  const weights = tier?.rarityWeights || { trash: 40, common: 45, rare: 12, epic: 3 };
  const entries = Object.entries(weights);
  const total = entries.reduce((sum, [, w]) => sum + Math.max(0, Number(w) || 0), 0);
  if (total <= 0) return 'common';

  let roll = Math.random() * total;
  for (let i = 0; i < entries.length; i++) {
    const [rId, w] = entries[i];
    roll -= Math.max(0, Number(w) || 0);
    if (roll <= 0) return rId;
  }
  return 'common';
}


let battleState = null;

function pickRandomFrom(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return null;
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateEnemyPilotName(usedNames = new Set()) {
  for (let attempt = 0; attempt < 20; attempt++) {
    const full = `${pickRandomFrom(ENEMY_FIRST_NAMES)} ${pickRandomFrom(ENEMY_NICKNAMES)}`;
    if (!usedNames.has(full)) {
      usedNames.add(full);
      return full;
    }
  }
  return `${pickRandomFrom(ENEMY_FIRST_NAMES)} ${pickRandomFrom(ENEMY_NICKNAMES)}`;
}

// Максимальный уровень лагеря определяется ценой надетой ёмкости для мозга (не выше +1 от её диапазона)
function getMaxAllowedCampLevel() {
  const bcUid = gameState?.tank?.brainCase;
  const bcInst = bcUid && typeof getCraftedModuleByUid === 'function' ? getCraftedModuleByUid(bcUid) : null;
  const baseBc = bcInst && typeof TANK_MODULES_DB !== 'undefined' ? TANK_MODULES_DB[bcInst.id] : bcInst;
  const brainPrice = Number(baseBc?.price ?? bcInst?.price) || 20;

  let matchedMaxLevel = 0;
  CAMP_LEVELS_DB.forEach(cfg => {
    if (brainPrice >= cfg.minPrice && brainPrice <= cfg.maxPrice) {
      matchedMaxLevel = Math.max(matchedMaxLevel, cfg.level);
    }
  });

  if (brainPrice > CAMP_LEVELS_DB[CAMP_LEVELS_DB.length - 1].maxPrice) {
    matchedMaxLevel = CAMP_LEVELS_DB.length - 1;
  }

  return Math.min(CAMP_LEVELS_DB.length - 1, matchedMaxLevel + 1);
}

// Случайный уровень лагеря для точки на карте с учётом цены ёмкости мозга и сложности сектора
function rollCampLevelForSector(difficulty = 'easy') {
  const maxLvl = getMaxAllowedCampLevel();
  if (maxLvl <= 0) return 0;

  if (difficulty === 'medium' && maxLvl >= 1) {
    const minMedium = Math.max(0, maxLvl - 2);
    return minMedium + Math.floor(Math.random() * (maxLvl - minMedium + 1));
  }
  return Math.floor(Math.random() * (maxLvl + 1));
}

// Автосборка вражеского танка по уровню лагеря (0..6) из TANK_MODULES_DB (без ёмкости для мозга)
function generateProceduralEnemyTank(campLevel = 0, index = 0, usedNames = new Set()) {
  const safeLvl = Math.max(0, Math.min(CAMP_LEVELS_DB.length - 1, Number(campLevel) || 0));
  const tier = CAMP_LEVELS_DB[safeLvl];
  const allMods = typeof TANK_MODULES_DB !== 'undefined' ? Object.values(TANK_MODULES_DB) : Array.of();

  const persKeys = Object.keys(ENEMY_PERSONALITIES);
  const personality = ENEMY_PERSONALITIES[pickRandomFrom(persKeys)] || ENEMY_PERSONALITIES.reckless;
  const pilotName = generateEnemyPilotName(usedNames);

  const getInst = (baseMod) => {
    if (!baseMod) return null;
    const rId = rollEnemyModuleRarity(tier);
    return typeof getInstanceModuleData === 'function'
      ? getInstanceModuleData(baseMod.id, rId)
      : { ...baseMod, rarity: rId };
  };


  // Подбор модуля в диапазоне [minPrice..maxPrice]. Если таких в базе нет — берём максимально доступные
  const pickCategoryMod = (cat, extraFilter = null) => {
    const inCat = allMods.filter(m => m.category === cat && (!extraFilter || extraFilter(m)));
    if (inCat.length === 0) return null;

    const inRange = inCat.filter(m => {
      const p = Number(m.price) || 0;
      return p >= tier.minPrice && p <= tier.maxPrice;
    });
    if (inRange.length > 0) return getInst(pickRandomFrom(inRange));

    const belowOrEqualMax = inCat.filter(m => (Number(m.price) || 0) <= tier.maxPrice);
    const poolToSort = belowOrEqualMax.length > 0 ? belowOrEqualMax : inCat;
    const sortedDesc = [...poolToSort].sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
    const topAvailable = sortedDesc.slice(0, Math.min(3, sortedDesc.length));
    return getInst(pickRandomFrom(topAvailable));
  };

  const chassis = pickCategoryMod('chassis');
  const loadCap = Number(chassis?.stats?.loadCapacity) || 12;
  const hull = pickCategoryMod('hull', m => (Number(m.stats?.mass) || 1) <= loadCap * 0.75) || pickCategoryMod('hull');
  const engine = pickCategoryMod('engine');

  let turret = null;
  let gun = null;
  if (hull?.art?.turretAnchor) {
    turret = pickCategoryMod('turret');
    if (turret) {
      const maxCal = Number(turret.stats?.maxCaliber) || 45;
      gun = pickCategoryMod('gun', m => (Number(m.stats?.caliber) || 20) <= maxCal);
    }
  }

  let hullGun = null;
  if (hull?.stats?.hullMaxCaliber && Math.random() < tier.extChance) {
    const hMaxCal = Number(hull.stats.hullMaxCaliber) || 37;
    hullGun = pickCategoryMod('gun', m => (Number(m.stats?.caliber) || 20) <= hMaxCal);
  }

  const subTurrets = Array.of();
  const subGuns = Array.of();
  const hullExternal = Array.of();
  const turretExternal = Array.of();
  const subTurretGunsMap = {};

  const fillExternalSlots = (parentMod, targetType, outArr) => {
    const slots = parentMod?.art?.externalSlots || Array.of();
    slots.forEach((slotCfg, idx) => {
      if (Math.random() > tier.extChance) {
        outArr[idx] = null;
        return;
      }
      const candidates = allMods.filter(m => {
        if ((Number(m.price) || 0) > tier.maxPrice) return false;
        if (m.category === 'external') {
          if (slotCfg?.turretOnly) return false;
          return !m.mountTarget || m.mountTarget === 'any' || m.mountTarget === targetType;
        }
        if (m.category === 'turret') {
          const maxM = Number(slotCfg?.maxTurretMass) || 0;
          return maxM > 0 && (Number(m.stats?.mass) || 0) <= maxM;
        }
        return false;
      });

      const pickedExt = getInst(pickRandomFrom(candidates));
      if (!pickedExt) {
        outArr[idx] = null;
        return;
      }

      pickedExt._tempUid = `en_ext_${index}_${targetType}_${idx}`;
      outArr[idx] = pickedExt;

      if (pickedExt.category === 'turret') {
        subTurrets.push(pickedExt);
        const sMaxCal = Number(pickedExt.stats?.maxCaliber) || 45;
        const maxSubMass = Number(slotCfg?.maxTurretMass) || 99;
        const sGuns = allMods.filter(g =>
          g.category === 'gun' &&
          (Number(g.price) || 0) <= tier.maxPrice &&
          (Number(g.stats?.caliber) || 20) <= sMaxCal &&
          ((Number(pickedExt.stats?.mass) || 0) + (Number(g.stats?.mass) || 0)) <= maxSubMass
        );
        const pickedSubGun = getInst(pickRandomFrom(sGuns));
        if (pickedSubGun) {
          subGuns.push(pickedSubGun);
          subTurretGunsMap[pickedExt._tempUid] = pickedSubGun;
        }
      }
    });
  };

  fillExternalSlots(hull, 'hull', hullExternal);
  fillExternalSlots(turret, 'turret', turretExternal);

  const artSlotsCount = (Number(hull?.stats?.capacityMm) || 0) + (Number(turret?.stats?.capacityMm) || 0);
  const artifacts = Array.of();
  const artPool = allMods.filter(m => m.category === 'artifact' && (Number(m.price) || 0) <= tier.maxPrice);
  for (let i = 0; i < artSlotsCount; i++) {
    if (Math.random() < tier.artChance && artPool.length > 0) {
      artifacts.push(getInst(pickRandomFrom(artPool)));
    }
  }

  const allInstalled = [chassis, hull, turret, gun, engine, hullGun, ...hullExternal, ...turretExternal, ...subGuns, ...artifacts].filter(Boolean);
  let totalMass = 0;
  let hpBonusPct = 0;
  let armorBonusPct = 0;
  let accBonus = 0;
  let critBonus = 0;
  let speedBonus = 0;
  let reloadBonusPct = 0;

  allInstalled.forEach(m => {
    totalMass += Number(m.stats?.mass) || 0;
    hpBonusPct += Number(m.stats?.hpBonus) || 0;
    armorBonusPct += Number(m.stats?.armorBonus) || 0;
    accBonus += Number(m.stats?.accuracy) || 0;
    critBonus += Number(m.stats?.critChance) || 0;
    speedBonus += Number(m.stats?.speed) || 0;
    reloadBonusPct += Number(m.stats?.reloadBonus) || 0;
  });

  const baseHp = Math.max(45, Math.round(totalMass * 10));
  const maxHp = Math.round(baseHp * (1 + hpBonusPct / 100));

  const armorParts = [hull, turret, ...subTurrets].filter(Boolean).map(m => Number(m.stats?.armor) || 0);
  const baseArmor = armorParts.length ? armorParts.reduce((s, v) => s + v, 0) / armorParts.length : 5;
  const finalArmor = Number((baseArmor * (1 + armorBonusPct / 100)).toFixed(1));

  const ricParts = [hull, turret, ...subTurrets].filter(Boolean).map(m => Number(m.stats?.ricochet) || 0);
  const finalRicochet = ricParts.length ? Number((ricParts.reduce((s, v) => s + v, 0) / ricParts.length).toFixed(1)) : 5;

  const baseSpd = Number(chassis?.stats?.speed) || 35;
  const engHp = Number(engine?.stats?.enginePower) || 100;
  const pFactor = totalMass > 0 ? Math.min(1.2, Math.max(0.45, (engHp / totalMass) / 25)) : 0.8;
  const speedKmh = baseSpd * pFactor + speedBonus;
  const speedMs = Math.max(4, Number((speedKmh / 3.6).toFixed(2)));

  const enemyWeapons = [gun, hullGun, ...subGuns].filter(Boolean).map((g, idx) => {
    const rawRel = Number(g.stats?.reloadTime) || 3;
    const finalRel = Math.max(0.5, rawRel * (1 - Math.min(0.6, reloadBonusPct / 100)));
    return {
      slotIndex: idx,
      title: g.title,
      damage: Number(g.stats?.damage) || 5,
      penetration: Number(g.stats?.penetration) || 15,
      range: Number(g.stats?.range) || 350,
      totalAccuracy: Math.min(95, (Number(g.stats?.baseAccuracy) || 65) + (Number(g.stats?.accuracy) || 0) + accBonus),
      totalCritChance: Math.max(2, critBonus + (Number(g.stats?.critChance) || 0)),
      critDamage: Number(g.stats?.critDamage) || 130,
      reloadTurns: Math.max(1, Math.ceil(finalRel / 4)),
      cooldown: 0
    };
  });

  if (enemyWeapons.length === 0) {
    enemyWeapons.push({
      slotIndex: 0,
      title: 'Орудие 20-мм',
      damage: 4,
      penetration: 12,
      range: 300,
      totalAccuracy: 60,
      totalCritChance: 3,
      critDamage: 125,
      reloadTurns: 1,
      cooldown: 0
    });
  }

  const totalValue = allInstalled.reduce((s, m) => s + (Number(m.price) || 0), 0);

  return {
    uid: `enemy_${index}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    index,
    campLevel: safeLvl,
    title: pilotName,
    personality,
    isBoss: false,
    equipped: {
      chassis,
      hull,
      hullGun,
      turret,
      gun,
      engine,
      brainCase: null,
      hullExternal,
      turretExternal,
      subTurretGuns: subTurretGunsMap
    },
    hp: maxHp,
    maxHp,
    armor: finalArmor,
    ricochet: finalRicochet,
    speedMs,
    weapons: enemyWeapons,
    buffs: {
      aimBonusPct: 0,
      defendArmorPct: 0,
      shotMode: null
    },
    debuffs: {
      tracked: 0,
      blinded: 0
    },
    xp: Math.max(18, Math.round(totalValue * 0.04)),
    credits: Math.max(25, Math.round(totalValue * 0.08)),
    alive: true
  };
}
// Множители характеристик пилота: 100 инт = х2 к силе, 100 реакции = х0.5 к расходу времени
function getPilotBattleModifiers() {
  const intVal = Math.max(1, Number(gameState?.skills?.intelligence) || 1);
  const spdVal = Math.max(1, Number(gameState?.skills?.charisma) || 1);
  const luckVal = Math.max(1, Number(gameState?.skills?.luck) || 1);

  return {
    intMult: 1 + (intVal - 1) / 99,
    timeMult: 1 / (1 + (spdVal - 1) / 99),
    luckAccBonus: (luckVal - 1) * 0.15,
    luckCritBonus: (luckVal - 1) * 0.20,
    luckPenMult: 1 + (luckVal - 1) * 0.0015
  };
}

function getBattleSkillCosts() {
  const st = battleState?.player?.stats || {};
  const mods = getPilotBattleModifiers();
  const caliber = Number(st.caliber) || 37;
  const speedKmh = Number(st.finalSpeedKmh) || 30;
  const isOverweight = Boolean(st.isOverweight);

  const roundSec = (raw) => Math.max(0.3, Number((raw * mods.timeMult).toFixed(1)));

  const aimSec = roundSec(2.0 + caliber / 50);
  const aimBonusPct = Math.round(25 * mods.intMult);

  const slowPenalty = speedKmh < 25 ? (25 - speedKmh) * 0.04 : 0;
  const weightPenalty = isOverweight ? 1.0 : 0;
  const defendSec = roundSec(2.5 + slowPenalty + weightPenalty);
  const defendArmorPct = Math.round(25 * mods.intMult);

  const aimedShotSec = roundSec(1.5);
  const ammoRackSec = roundSec(2.0);
  const trackShotSec = roundSec(1.5);
  const opticsShotSec = roundSec(1.5);
  const repairSec = roundSec(2.0);

  const speedMs = Math.max(3, Number(st.finalSpeedMs) || 8);
  const move10Sec = roundSec((10 / speedMs) * (isOverweight ? 1.35 : 1.0));

  return {
    mods,
    aimSec,
    aimBonusPct,
    defendSec,
    defendArmorPct,
    aimedShotSec,
    ammoRackSec,
    trackShotSec,
    opticsShotSec,
    repairSec,
    move10Sec
  };
}
function preloadSingleBattleImage(url) {
  return new Promise(resolve => {
    if (!url) {
      resolve();
      return;
    }
    const cache = typeof tankPartImgCache !== 'undefined'
      ? tankPartImgCache
      : (window._btlImgCache = window._btlImgCache || {});

    const existing = cache[url];
    if (existing && (existing.broken || (existing.complete && existing.naturalWidth > 0))) {
      resolve();
      return;
    }

    const img = new Image();
    img.onload = () => {
      cache[url] = img;
      resolve();
    };
    img.onerror = () => {
      cache[url] = { broken: true };
      resolve();
    };
    img.src = url;
  });
}

function collectTankEquipmentSpriteUrls(eq, urlsSet) {
  if (!eq) return;
  const addMod = (rawMod) => {
    const m = typeof rawMod === 'string' && typeof getCraftedModuleByUid === 'function'
      ? getCraftedModuleByUid(rawMod)
      : rawMod;
    if (!m) return;
    const primary = typeof getModuleArtUrl === 'function' ? getModuleArtUrl(m, m.rarity) : (m.art?.base || '');
    if (primary) urlsSet.add(primary);
    if (m.art?.base) urlsSet.add(m.art.base);
  };

  ['chassis', 'hull', 'hullGun', 'turret', 'gun', 'engine', 'brainCase'].forEach(k => addMod(eq[k]));
  (eq.hullExternal || []).forEach(addMod);
  (eq.turretExternal || []).forEach(addMod);
  if (eq.subTurretGuns && typeof eq.subTurretGuns === 'object') {
    Object.values(eq.subTurretGuns).forEach(addMod);
  }
}

async function preloadBattleAssets(playerEq, enemies) {
  const urls = new Set([
    'img/tank_parts/brain_eye.png',
    'img/tank_parts/enemy_eye_b.png',
    'img/tank_parts/enemy_eye_t.png',
    'img/tank_parts/enemy_eye_s.png',
    'img/fx_shot_80.png',
    'img/fx_hit_block.png',
    'img/fx_hit_hit.png',
    'img/fx_destr.png',
    'img/fx_trash.png'
  ]);

  collectTankEquipmentSpriteUrls(playerEq, urls);
  (enemies || []).forEach(en => collectTankEquipmentSpriteUrls(en.equipped, urls));

  const list = Array.from(urls).filter(Boolean);
  if (list.length === 0) return;

  // Создаём или показываем компактный оверлей загрузки боя
  let loader = document.getElementById('battlePreloadOverlay');
  if (!loader) {
    loader = document.createElement('div');
    loader.id = 'battlePreloadOverlay';
    loader.style.cssText = [
      'position:fixed', 'inset:0', 'z-index:99990',
      'background:rgba(14,16,22,0.92)', 'color:#f1f3f5',
      'display:flex', 'flex-direction:column', 'align-items:center', 'justify-content:center',
      'gap:10px', 'font-family:sans-serif', 'padding:16px', 'text-align:center'
    ].join(';');
    loader.innerHTML = `
      <div style="font-size:32px;">⚙️</div>
      <div style="font-size:15px; font-weight:900; color:#ffca3a; text-transform:uppercase; letter-spacing:0.6px;">Подготовка к бою...</div>
      <div style="width:min(240px, 75vw); height:12px; background:#252834; border:1px solid #4a4f66; border-radius:6px; overflow:hidden;">
        <div id="btlPreloadBar" style="width:0%; height:100%; background:#8ac926; transition:width 0.12s ease;"></div>
      </div>
      <div id="btlPreloadPct" style="font-size:12px; color:#cbd5e1; font-weight:700;">0%</div>
    `;
    document.body.appendChild(loader);
  }

  const barEl = document.getElementById('btlPreloadBar');
  const pctEl = document.getElementById('btlPreloadPct');
  if (barEl) barEl.style.width = '0%';
  if (pctEl) pctEl.textContent = '0%';
  loader.style.display = 'flex';

  let loadedCount = 0;
  const total = list.length;

  const allPromises = list.map(url =>
    preloadSingleBattleImage(url).then(() => {
      loadedCount += 1;
      const pct = Math.round((loadedCount / total) * 100);
      if (barEl) barEl.style.width = `${pct}%`;
      if (pctEl) pctEl.textContent = `${pct}%`;
    })
  );

  // Ждём загрузку всех спрайтов (с защитным лимитом 2.5 сек на случай медленной сети)
  await Promise.race([
    Promise.all(allPromises),
    new Promise(resolve => setTimeout(resolve, 2500))
  ]);

  loader.style.display = 'none';
}

async function startTankBattle({ difficulty = 'easy', campLevel = null, title = 'Стычка', onFinish = null } = {}) {
  const st = typeof getPlayerTankCombatStats === 'function' ? getPlayerTankCombatStats() : null;
  if (!st) return;

  const resolvedCampLevel = campLevel !== null && campLevel !== undefined
    ? Math.max(0, Math.min(CAMP_LEVELS_DB.length - 1, Number(campLevel) || 0))
    : rollCampLevelForSector(difficulty);
  const tier = CAMP_LEVELS_DB[resolvedCampLevel];

  const rollCount = Math.random();
  let count = 1;
  if (tier.maxEnemies >= 3) {
    count = rollCount < 0.28 ? 3 : (rollCount < 0.72 ? 2 : 1);
  } else if (tier.maxEnemies === 2) {
    count = rollCount < 0.45 ? 2 : 1;
  }

  const baseDist = 480 + Math.floor(Math.random() * 5) * 50;
  const usedNames = new Set();
  const enemies = Array.of();
  for (let i = 0; i < count; i++) {
    const en = generateProceduralEnemyTank(resolvedCampLevel, i, usedNames);
    en.distance = baseDist + i * (60 + Math.floor(Math.random() * 3) * 30);
    enemies.push(en);
  }

  const playerFullEq = {
    ...(st.equipped || {}),
    hullGun: typeof getCraftedModuleByUid === 'function' ? getCraftedModuleByUid(gameState.tank?.hullGun) : null,
    hullExternal: gameState.tank?.hullExternal || Array.of(),
    turretExternal: gameState.tank?.turretExternal || Array.of(),
    subTurretGuns: gameState.tank?.subTurretGuns || {}
  };

  // Предзагружаем все спрайты танков, глаз и эффектов до открытия экрана боя
  await preloadBattleAssets(playerFullEq, enemies);

  const playerWeapons = (st.weapons || Array.of()).map((w, idx) => {
    const rTime = Math.max(0.5, Number(w.reloadTime) || 2.5);
    return {
      ...w,
      slotIndex: idx,
      reloadTime: rTime,
      reloadProgress: rTime
    };
  });

  battleState = {
    active: true,
    difficulty,
    campLevel: resolvedCampLevel,
    title,
    turn: 1,
    isEnemyTurn: false,
    isFiringSequence: false,
    maxTurnAp: 5.0,
    remainingAp: 5.0,
    selectedEnemyIdx: 0,
    player: {
      hp: Math.max(1, st.maxHp),
      maxHp: Math.max(1, st.maxHp),
      armor: st.finalArmor,
      ricochet: st.finalRicochet,
      speedMs: Math.max(3, st.finalSpeedMs || 8),
      critChance: st.totalCritChance || 5,
      critDamage: st.critDamage || 130,
      weapons: playerWeapons,
      stats: st,
      buffs: {
        aimBonusPct: 0,
        defendArmorPct: 0,
        shotMode: null
      },
      debuffs: {
        tracked: 0,
        blinded: 0
      }
    },
    enemies,
    logs: Array.of(),
    pendingResult: null,
    onFinish
  };

  const rosterSummary = enemies.map(e => `<b>${e.title}</b> (${e.personality.label}, ${e.distance}м)`).join('; ');
  addBattleLog(`⚔️ <b>${title}</b> [Лагерь ур.${resolvedCampLevel}]! Противники: ${rosterSummary}.`);
  if (playerWeapons.length === 0) {
    addBattleLog(`⚠️ <span style="color:#b91c1c;">На танке нет исправных орудий! Доступны только манёвры и отступление.</span>`);
  }

  const screen = document.getElementById('battleScreen');
  if (screen) screen.classList.remove('hidden');

  const rationsPopup = document.getElementById('btlRationsPopup');
  if (rationsPopup) rationsPopup.classList.add('hidden');
  const effModal = document.getElementById('btlEffectInfoModal');
  if (effModal) effModal.classList.add('hidden');

  renderBattleUI();
}



function addBattleLog(htmlText) {
  if (!battleState) return;
  battleState.logs.unshift(htmlText);
  if (battleState.logs.length > 40) battleState.logs.pop();
  const feed = document.getElementById('btlLogFeed');
  if (feed) {
    feed.innerHTML = battleState.logs.map(line => `<div style="border-bottom:1px solid rgba(0,0,0,0.12); padding-bottom:3px;">${line}</div>`).join('');
  }
}

function getSelectedEnemy() {
  if (!battleState) return null;
  let target = battleState.enemies[battleState.selectedEnemyIdx];
  if (!target || !target.alive) {
    const firstAlive = battleState.enemies.findIndex(e => e.alive);
    if (firstAlive === -1) return null;
    battleState.selectedEnemyIdx = firstAlive;
    target = battleState.enemies[firstAlive];
  }
  return target;
}

function resolveShotBallistics({ attackerName, targetName, weapon, distance, targetArmor, targetRicochet, isPlayer = false, shotMode = null, aimBonusPct = 0, targetTracked = false }) {
  const maxRange = Number(weapon.range) || 400;
  if (distance > maxRange + 150) {
    return {
      hit: false,
      outcomeType: 'miss',
      badgeText: 'ДАЛЕКО!',
      badgeKind: 'miss',
      text: `💨 <b>${attackerName}</b> (${weapon.title}): цель вне дальности (${distance}м > ${maxRange}м)!`
    };
  }

  const pMods = isPlayer ? getPilotBattleModifiers() : { intMult: 1, luckAccBonus: 0, luckCritBonus: 0, luckPenMult: 1 };
  const rangePenalty = distance > maxRange ? (distance - maxRange) * 0.25 : (distance / maxRange) * 12;
  const trackedBonus = targetTracked ? 15 : 0;

  // Спецвыстрелы меняют точность (Интеллект смягчает штраф)
  let modeAccMod = 0;
  if (shotMode === 'weakspot') modeAccMod = -Math.max(8, Math.round(25 / pMods.intMult));
  else if (shotMode === 'track') modeAccMod = -Math.max(5, Math.round(15 / pMods.intMult));
  else if (shotMode === 'optics') modeAccMod = -Math.max(7, Math.round(20 / pMods.intMult));

  let hitChance = Math.min(97, Math.max(8, Math.round(
    (Number(weapon.totalAccuracy || weapon.accuracy) || 65) - rangePenalty + aimBonusPct + trackedBonus + modeAccMod + pMods.luckAccBonus
  )));

  // «В боеукладку» — фиксированный базовый шанс 10% (растёт от Интеллекта и Удачи)
  if (shotMode === 'ammorack') {
    hitChance = Math.min(45, Math.max(10, Math.round(10 * pMods.intMult + pMods.luckAccBonus * 0.5)));
  }

  if (Math.random() * 100 > hitChance) {
    return {
      hit: false,
      outcomeType: 'miss',
      badgeText: 'ПРОМАХ!',
      badgeKind: 'miss',
      text: `💨 <b>${attackerName}</b> стреляет из ${weapon.title} — <b>промах</b> (шанс ${hitChance}%).`
    };
  }

  // Прицельные выстрелы по гусле/триплексу не рикошетят, обычные проверяют рикошет
  const ricChance = (shotMode === 'track' || shotMode === 'optics') ? 0 : Math.min(45, Math.max(0, Number(targetRicochet) || 0));
  if (Math.random() * 100 < ricChance) {
    return {
      hit: false,
      outcomeType: 'block',
      badgeText: 'РИКОШЕТ!',
      badgeKind: 'block',
      text: `🛡️ <b>${attackerName}</b> попадает в <b>${targetName}</b>, но снаряд уходит в <b>рикошет</b>!`
    };
  }

  // Попадание в гуслю или триплекс не требует пробития основной лобовой брони, но наносит 35% урона + дебафф
  if (shotMode === 'track' || shotMode === 'optics') {
    const lightDmg = Math.max(1, Math.round((Number(weapon.damage) || 5) * 0.35));
    const debuffType = shotMode === 'track' ? 'tracked' : 'blinded';
    const badgeLabel = shotMode === 'track' ? `ГУСЛЯ! -${lightDmg}` : `СЛЕПОТА! -${lightDmg}`;
    const logLabel = shotMode === 'track'
      ? `⛓️ <b>${attackerName}</b> перебивает гусеницу ${targetName} (<b>-${lightDmg} ОЗ</b>, обездвижен на 2 хода)!`
      : `👁️ <b>${attackerName}</b> разбивает триплекс ${targetName} (<b>-${lightDmg} ОЗ</b>, ослеплён на 2 хода)!`;

    return {
      hit: true,
      outcomeType: 'hit',
      damage: lightDmg,
      isCrit: false,
      appliedDebuff: debuffType,
      badgeText: badgeLabel,
      badgeKind: 'crit',
      text: logLabel
    };
  }

  // Проверка бронепробития (с бонусом Удачи)
  const distPenMult = Math.max(0.75, 1 - (distance / 2500));
  const penRoll = (Number(weapon.penetration) || 10) * distPenMult * pMods.luckPenMult * (0.85 + Math.random() * 0.30);
  const effArmor = Number(targetArmor) || 0;

  if (penRoll < effArmor) {
    // Крошечный шанс попасть в уязвимый стык/щель и пробить любую броню (растёт от Удачи и Интеллекта)
    const luckVal = isPlayer ? Math.max(1, Number(gameState?.skills?.luck) || 1) : 1;
    const intVal = isPlayer ? Math.max(1, Number(gameState?.skills?.intelligence) || 1) : 1;
    const isDoubleArmor = penRoll <= 0 || effArmor >= penRoll * 2;
    const baseGapChance = isDoubleArmor ? 2 : 5;
    const gapPenChance = Math.min(25, baseGapChance + (luckVal - 1) * 0.08 + (intVal - 1) * 0.04);

    if (Math.random() * 100 < gapPenChance) {
      let gapDmg = Math.max(1, Math.round((Number(weapon.damage) || 5) * (0.9 + Math.random() * 0.2)));
      const critChance = (Number(weapon.totalCritChance) || 5) + pMods.luckCritBonus;
      const isCrit = shotMode === 'weakspot' || shotMode === 'ammorack' || (Math.random() * 100 < critChance);
      if (isCrit) {
        let critMult = (Number(weapon.critDamage) || 130) / 100;
        if (shotMode === 'ammorack') critMult *= 2;
        gapDmg = Math.max(gapDmg + 1, Math.round(gapDmg * critMult));
      }
      const instantKill = shotMode === 'ammorack' && Math.random() < 0.02;

      return {
        hit: true,
        outcomeType: 'hit',
        damage: gapDmg,
        isCrit,
        instantKill,
        badgeText: instantKill ? '💥 ВЗРЫВ БК!' : `В СТЫК! -${gapDmg}`,
        badgeKind: isCrit ? 'crit' : 'hit',
        text: instantKill
          ? `☢️ <b>ДЕТОНАЦИЯ БОЕУКЛАДКИ!</b> ${attackerName} попадает в стык брони и уничтожает ${targetName}!`
          : `🎯 <b>Попадание в стык брони!</b> ${attackerName} (${weapon.title}) пробивает ${targetName} на <b>-${gapDmg} ОЗ</b>!`
      };
    }

    // При двукратном превосходстве брони (effArmor >= penRoll * 2) урон при непробитии равен 0
    if (isDoubleArmor) {
      return {
        hit: false,
        outcomeType: 'block',
        badgeText: 'НЕ ПРОБИЛ!',
        badgeKind: 'block',
        text: `🧱 <b>${attackerName}</b>: <b>не пробил</b> броню ${targetName} (${Math.round(penRoll)} мм < ${Math.round(effArmor)} мм — броня слишком толстая).`
      };
    }

    // Если броня меньше чем в 2 раза толще пробития — проходит малый урон от сколов брони (5%..30%)
    const halfArmor = effArmor * 0.5;
    const ratio = Math.max(0, Math.min(1, (penRoll - halfArmor) / halfArmor));
    const baseDmg = Number(weapon.damage) || 5;
    const glancingDmg = Math.max(1, Math.round(baseDmg * (0.05 + 0.25 * ratio)));

    return {
      hit: true,
      outcomeType: 'block',
      damage: glancingDmg,
      isCrit: false,
      badgeText: `НЕ ПРОБИЛ! -${glancingDmg}`,
      badgeKind: 'block',
      text: `🧱 <b>${attackerName}</b>: <b>не пробил</b> броню ${targetName} (${Math.round(penRoll)} мм < ${Math.round(effArmor)} мм), но осколки нанесли <b>-${glancingDmg} ОЗ</b>.`
    };
  }


  let dmg = Math.max(1, Math.round((Number(weapon.damage) || 5) * (0.9 + Math.random() * 0.2)));
  const critChance = (Number(weapon.totalCritChance) || 5) + pMods.luckCritBonus;
  const isCrit = shotMode === 'weakspot' || shotMode === 'ammorack' || (Math.random() * 100 < critChance);

  if (isCrit) {
    let critMult = (Number(weapon.critDamage) || 130) / 100;
    if (shotMode === 'ammorack') critMult *= 2;
    dmg = Math.max(dmg + 1, Math.round(dmg * critMult));
  }

  // 2% шанс мгновенного подрыва боеукладки (если не босс)
  const instantKill = shotMode === 'ammorack' && Math.random() < 0.02;

  return {
    hit: true,
    outcomeType: 'hit',
    damage: dmg,
    isCrit,
    instantKill,
    badgeText: instantKill ? '💥 ВЗРЫВ БК!' : (isCrit ? `КРИТ! -${dmg}` : `-${dmg}`),
    badgeKind: isCrit ? 'crit' : 'hit',
    text: instantKill
      ? `☢️ <b>ДЕТОНАЦИЯ БОЕУКЛАДКИ!</b> ${attackerName} уничтожает ${targetName} одним попаданием!`
      : (isCrit
        ? `💥 <b>КРИТ! ${attackerName}</b> (${weapon.title}) пробивает ${targetName} на <b>-${dmg} ОЗ</b>!`
        : `🔥 <b>${attackerName}</b> (${weapon.title}) пробивает ${targetName} на <b>-${dmg} ОЗ</b>.`)
  };
}

function handlePrimaryFireOrReloadClick() {
  if (!battleState || !battleState.active || battleState.isEnemyTurn || battleState.isFiringSequence) return;
  const weapons = battleState.player.weapons;
  if (weapons.length === 0) return;

  const anyUnready = weapons.some(w => w.reloadProgress < w.reloadTime - 0.001);
  if (!anyUnready) {
    playerFireAllWeapons(weapons);
  } else {
    playerReloadStep();
  }
}

const battleWaitMs = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function playerFireAllWeapons(readyGuns) {
  const target = getSelectedEnemy();
  if (!target || battleState.isFiringSequence) return;

  battleState.isFiringSequence = true;
  const activeAimBonus = battleState.player.buffs.aimBonusPct || 0;
  const blindPenalty = (battleState.player.debuffs?.blinded || 0) > 0 ? 35 : 0;
  const effectiveAimBonus = activeAimBonus - blindPenalty;

  const activeShotMode = battleState.player.buffs.shotMode || null;

  battleState.player.buffs.aimBonusPct = 0;
  battleState.player.buffs.defendArmorPct = 0;
  battleState.player.buffs.shotMode = null;

  readyGuns.forEach(w => {
    w.reloadProgress = 0;
  });
  triggerTankShotAnimation('player', 0, readyGuns);
  renderBattleUI();

  await battleWaitMs(280);
  if (!battleState || !battleState.active) return;

  let bestHitOutcome = null;
  const targetIdxForFx = battleState.selectedEnemyIdx;

  readyGuns.forEach((w, wIdx) => {
    const curTarget = getSelectedEnemy();
    if (!curTarget) return;

    const curTargetIdx = battleState.selectedEnemyIdx;
    const effEnemyArmor = curTarget.armor * (1 + (curTarget.buffs?.defendArmorPct || 0) / 100);
    const res = resolveShotBallistics({
      attackerName: 'Ваш танк',
      targetName: curTarget.title,
      weapon: w,
      distance: curTarget.distance,
      targetArmor: effEnemyArmor,
      targetRicochet: curTarget.ricochet,
      isPlayer: true,
      shotMode: wIdx === 0 ? activeShotMode : null,
      aimBonusPct: effectiveAimBonus,

      targetTracked: (curTarget.debuffs?.tracked || 0) > 0
    });

    if (res.outcomeType === 'hit') bestHitOutcome = 'hit';
    else if (res.outcomeType === 'block' && bestHitOutcome !== 'hit') bestHitOutcome = 'block';

    spawnBattleFloatingText('enemy', curTargetIdx, res.badgeText, res.badgeKind, wIdx * 300, wIdx);
    addBattleLog(res.text);

    if (res.hit) {
      if (res.appliedDebuff) {
        if (!curTarget.debuffs) curTarget.debuffs = { tracked: 0, blinded: 0 };
        curTarget.debuffs[res.appliedDebuff] = 2;
      }
      curTarget.hp = res.instantKill ? 0 : Math.max(0, curTarget.hp - res.damage);
      if (curTarget.hp <= 0) {
        curTarget.alive = false;
        addBattleLog(`💀 <b>${curTarget.title} уничтожен!</b>`);
        triggerTankDestrAnimation('enemy', curTargetIdx);
      }
    }
  });

  if (bestHitOutcome) {
    triggerTankHitAnimation('enemy', targetIdxForFx, bestHitOutcome, 0);
  }

  battleState.isFiringSequence = false;
  renderBattleUI();
  checkBattleEndConditions();
}

async function endPlayerBattleTurn() {
  if (!battleState || !battleState.active || battleState.isEnemyTurn || battleState.isFiringSequence) return;

  battleState.isEnemyTurn = true;
  const rationsPopup = document.getElementById('btlRationsPopup');
  if (rationsPopup) rationsPopup.classList.add('hidden');
  renderBattleUI();

  await battleWaitMs(300);

  const playerArmorMult = 1 + (battleState.player.buffs.defendArmorPct || 0) / 100;
  const effectivePlayerArmor = Number((battleState.player.armor * playerArmorMult).toFixed(1));

  for (let i = 0; i < battleState.enemies.length; i++) {
    if (!battleState || !battleState.active || battleState.player.hp <= 0) break;
    const en = battleState.enemies[i];
    if (!en || !en.alive) continue;

    if (!en.buffs) en.buffs = { aimBonusPct: 0, defendArmorPct: 0, shotMode: null };
    if (!en.debuffs) en.debuffs = { tracked: 0, blinded: 0 };

    if ((en.debuffs.blinded || 0) > 0) {
      en.debuffs.blinded -= 1;
      addBattleLog(`👁️ <b>${en.title}</b> ослеплён и пропускает ход!`);
      await battleWaitMs(450);
      continue;
    }

    const persId = en.personality?.id || 'reckless';
    const isTracked = (en.debuffs.tracked || 0) > 0;
    const maxEnRange = Math.max(...en.weapons.map(w => w.range || 350));

    // Тупой (dumb) стоит на месте; Безрассудный и Стратег подъезжают на дистанцию выстрела
    if (isTracked) {
      en.debuffs.tracked -= 1;
      addBattleLog(`⛓️ <b>${en.title}</b> обездвижен (сбита гусеница)!`);
    } else if (persId !== 'dumb' && en.distance > maxEnRange) {
      const moveM = Math.max(25, Math.round((en.speedMs || 10) * 5));
      en.distance = Math.max(50, en.distance - moveM);
      en.buffs.aimBonusPct = 0;
      en.buffs.defendArmorPct = 0;
      triggerTankMoveAnimation('enemy', i);
      addBattleLog(`⚠️ <b>${en.title}</b> сближается на ${moveM} м (дистанция <b>${en.distance} м</b>).`);
      renderBattleUI();
      await battleWaitMs(520);
    }

    // Стратег применяет случайные приёмы
    if (persId === 'strategist' && en.distance <= maxEnRange + 120) {
      const stratChoices = ['aim', 'defend', 'weakspot', 'track', 'optics'];
      const pick = pickRandomFrom(stratChoices);
      if (pick === 'aim') {
        en.buffs.aimBonusPct = 25;
        addBattleLog(`🧠 <b>${en.title}</b> прицеливается (<b>+25% точности</b>)!`);
      } else if (pick === 'defend') {
        en.buffs.defendArmorPct = 25;
        addBattleLog(`🧠 <b>${en.title}</b> ставит танк ромбом (<b>+25% брони</b>)!`);
      } else if (pick === 'weakspot') {
        en.buffs.shotMode = 'weakspot';
        addBattleLog(`🧠 <b>${en.title}</b> выцеливает уязвимое место!`);
      } else if (pick === 'track') {
        en.buffs.shotMode = 'track';
        addBattleLog(`🧠 <b>${en.title}</b> целится вам в гусеницу!`);
      } else if (pick === 'optics') {
        en.buffs.shotMode = 'optics';
        addBattleLog(`🧠 <b>${en.title}</b> целится вам в триплекс!`);
      }
      renderBattleUI();
      await battleWaitMs(350);
    }

    const firedEnemyGuns = [];
    en.weapons.forEach(w => {
      if (w.cooldown > 0) {
        w.cooldown -= 1;
        return;
      }
      w.cooldown = Math.max(0, (w.reloadTurns || 1) - 1);
      firedEnemyGuns.push(w);
    });

    if (firedEnemyGuns.length > 0) {
      const enAimBonus = en.buffs.aimBonusPct || 0;
      const enShotMode = en.buffs.shotMode || null;
      en.buffs.aimBonusPct = 0;
      en.buffs.defendArmorPct = 0;
      en.buffs.shotMode = null;

      triggerTankShotAnimation('enemy', i, firedEnemyGuns);
      await battleWaitMs(520);
      if (!battleState || !battleState.active) break;

      let enemyHitOutcome = null;
      firedEnemyGuns.forEach((w, wIdx) => {
        const res = resolveShotBallistics({
          attackerName: en.title,
          targetName: 'ваш танк',
          weapon: w,
          distance: en.distance,
          targetArmor: effectivePlayerArmor,
          targetRicochet: battleState.player.ricochet,
          isPlayer: false,
          shotMode: wIdx === 0 ? enShotMode : null,
          aimBonusPct: enAimBonus,
          targetTracked: (battleState.player.debuffs?.tracked || 0) > 0
        });

        if (res.outcomeType === 'hit') enemyHitOutcome = 'hit';
        else if (res.outcomeType === 'block' && enemyHitOutcome !== 'hit') enemyHitOutcome = 'block';

        spawnBattleFloatingText('player', 0, res.badgeText, res.badgeKind, wIdx * 300, wIdx);
        addBattleLog(res.text);

        if (res.hit) {
          if (res.appliedDebuff) {
            if (!battleState.player.debuffs) battleState.player.debuffs = { tracked: 0, blinded: 0 };
            battleState.player.debuffs[res.appliedDebuff] = 2;
          }
          battleState.player.hp = Math.max(0, battleState.player.hp - res.damage);
          if (battleState.player.hp <= 0) {
            triggerTankDestrAnimation('player', 0);
          }
        }
      });

      if (enemyHitOutcome) {
        triggerTankHitAnimation('player', 0, enemyHitOutcome, 0);
      }

      renderBattleUI();
      if (battleState.player.hp <= 0) break;
    }

    await battleWaitMs(550);
  }

  if (!battleState || !battleState.active) return;

  // Уменьшаем длительность антиперков игрока в конце раунда
  if (battleState.player.debuffs) {
    if (battleState.player.debuffs.tracked > 0) {
      battleState.player.debuffs.tracked -= 1;
      if (battleState.player.debuffs.tracked === 0) {
        addBattleLog('⛓️ Гусеница восстановлена — подвижность вернулась.');
      }
    }
    if (battleState.player.debuffs.blinded > 0) {
      battleState.player.debuffs.blinded -= 1;
      if (battleState.player.debuffs.blinded === 0) {
        addBattleLog('👁️ Обзор восстановился — эффект слепоты прошёл.');
      }
    }
  }

  battleState.turn += 1;
  battleState.isEnemyTurn = false;
  battleState.maxTurnAp = 5.0;
  battleState.remainingAp = 5.0;

  renderBattleUI();
  checkBattleEndConditions();

}


function playerReloadStep() {
  if (!battleState || !battleState.active || battleState.isEnemyTurn) return;
  if (battleState.remainingAp <= 0.001) {
    addBattleLog('⏳ Закончились ОД на этот ход! Завершите ход.');
    return;
  }

  const unready = battleState.player.weapons.filter(w => w.reloadProgress < w.reloadTime - 0.001);
  if (unready.length === 0) return;

  const maxRem = Math.max(...unready.map(w => w.reloadTime - w.reloadProgress));
  const stepSec = Number(Math.min(1.0, maxRem, battleState.remainingAp).toFixed(2));
  if (stepSec <= 0) return;

  battleState.remainingAp = Math.max(0, Number((battleState.remainingAp - stepSec).toFixed(2)));

  unready.forEach(w => {
    w.reloadProgress = Math.min(w.reloadTime, Number((w.reloadProgress + stepSec).toFixed(2)));
  });

  const stillUnready = battleState.player.weapons.filter(w => w.reloadProgress < w.reloadTime - 0.001);
  const apPctSpent = Math.round((stepSec / 5.0) * 100);

  if (stillUnready.length === 0) {
    addBattleLog(`🔄 Дозарядка (+${stepSec}с, -${apPctSpent}% ОД): <b>все орудия заряжены!</b>`);
  } else {
    const slowest = [...stillUnready].sort((a, b) => (b.reloadTime - b.reloadProgress) - (a.reloadTime - a.reloadProgress))[0];
    const pct = Math.min(100, Math.round((slowest.reloadProgress / slowest.reloadTime) * 100));
    addBattleLog(`🔄 Перезарядка +${stepSec}с (-${apPctSpent}% ОД): прогресс <b>${pct}%</b>.`);
  }

  renderBattleUI();
}

// Движение игрока: «Подъехать» — каждое нажатие сокращает дистанцию на 10м и тратит ОД по скорости/перегрузу
function playerMoveStep(deltaMeters) {
  if (!battleState || !battleState.active || battleState.isEnemyTurn || battleState.isFiringSequence) return;
  if ((battleState.player.debuffs?.tracked || 0) > 0) {
    addBattleLog('⛓️ Гусеница сбита! Используйте «Чинить» в способностях.');
    return;
  }

  const costs = getBattleSkillCosts();
  if (battleState.remainingAp + 0.001 < costs.move10Sec) {
    addBattleLog(`⏳ Для манёвра на 10м нужно <b>${costs.move10Sec}с ОД</b>!`);
    return;
  }

  // При движении сбрасываются «Прицелиться» и «Оборониться»
  battleState.player.buffs.aimBonusPct = 0;
  battleState.player.buffs.defendArmorPct = 0;

  battleState.remainingAp = Math.max(0, Number((battleState.remainingAp - costs.move10Sec).toFixed(2)));
  battleState.enemies.forEach(en => {
    if (en.alive) {
      const cur = Number(en.distance) || 500;
      en.distance = Math.min(1200, Math.max(50, cur + deltaMeters));
    }
  });

  const target = getSelectedEnemy();
  const targetDistText = target ? ` До цели: <b>${target.distance} м</b>.` : '';
  const verb = deltaMeters < 0 ? 'Подъехали на <b>10 м</b>' : 'Отошли на <b>10 м</b>';
  addBattleLog(`🚜 ${verb} (-${costs.move10Sec}с ОД).${targetDistText}`);
  triggerTankMoveAnimation('player', 0, deltaMeters > 0 ? -1 : 1);
  renderBattleUI();
}

function playerMoveCloser() {
  playerMoveStep(-10);
}

function playerMoveFurther() {
  playerMoveStep(10);
}



function toggleBattleRationsPopup() {
  const popup = document.getElementById('btlRationsPopup');
  if (!popup || !battleState || !battleState.active || battleState.isEnemyTurn) return;

  if (!popup.classList.contains('hidden')) {
    popup.classList.add('hidden');
    return;
  }

  const c = getBattleSkillCosts();
  const ap = battleState.remainingAp;
  const buffs = battleState.player.buffs;
  const debuffs = battleState.player.debuffs;
  const hasDebuff = (debuffs.tracked || 0) > 0 || (debuffs.blinded || 0) > 0;
  const r = gameState.rations || {};

  const skillsHtml = [
    {
      id: 'aim',
      title: `🎯 Прицелиться (+${c.aimBonusPct}% точн.)`,
      sub: 'До выстрела/движения',
      cost: `${c.aimSec}с`,
      active: buffs.aimBonusPct > 0,
      disabled: ap + 0.001 < c.aimSec || buffs.aimBonusPct > 0
    },
    {
      id: 'defend',
      title: `🛡️ Оборониться (+${c.defendArmorPct}% брони)`,
      sub: 'Встать ромбом до действия',
      cost: `${c.defendSec}с`,
      active: buffs.defendArmorPct > 0,
      disabled: ap + 0.001 < c.defendSec || buffs.defendArmorPct > 0
    },
    {
      id: 'weakspot',
      title: '🔍 Выцелить (100% крит)',
      sub: 'Штраф точности, гарантированный крит',
      cost: `${c.aimedShotSec}с`,
      active: buffs.shotMode === 'weakspot',
      disabled: ap + 0.001 < c.aimedShotSec || buffs.shotMode === 'weakspot'
    },
    {
      id: 'ammorack',
      title: '💣 В боеукладку (крит ×2)',
      sub: 'Низкий шанс, 2% мгновенный подрыв',
      cost: `${c.ammoRackSec}с`,
      active: buffs.shotMode === 'ammorack',
      disabled: ap + 0.001 < c.ammoRackSec || buffs.shotMode === 'ammorack'
    },
    {
      id: 'track',
      title: '⛓️ В гуслю (обездвижить)',
      sub: 'Сбивает гусеницу на 2 хода',
      cost: `${c.trackShotSec}с`,
      active: buffs.shotMode === 'track',
      disabled: ap + 0.001 < c.trackShotSec || buffs.shotMode === 'track'
    },
    {
      id: 'optics',
      title: '👁️ В триплекс (ослепить)',
      sub: 'Враг пропускает 2 хода',
      cost: `${c.opticsShotSec}с`,
      active: buffs.shotMode === 'optics',
      disabled: ap + 0.001 < c.opticsShotSec || buffs.shotMode === 'optics'
    },
    {
      id: 'repair',
      title: '🔧 Чинить (снять дебафф)',
      sub: hasDebuff ? 'Убирает сбитую гуслю/слепоту' : 'Нет повреждений',
      cost: `${c.repairSec}с`,
      active: false,
      disabled: !hasDebuff || ap + 0.001 < c.repairSec
    }
  ].map(s => `
    <button type="button" class="btl-skill-row${s.active ? ' is-active-buff' : ''}" data-btl-skill="${s.id}" ${s.disabled ? 'disabled' : ''}>
      <div style="min-width:0;">
        <div style="font-size:12px; font-weight:800;">${s.title}</div>
        <div style="font-size:10px; color:#aaa;">${s.sub}</div>
      </div>
      <b style="color:#ffca3a; font-size:11px; white-space:nowrap;">${s.active ? 'АКТИВНО' : s.cost}</b>
    </button>
  `).join('');

  const rationsHtml = [
    { key: 'rusk', title: '🍞 Сухарь', desc: '+25% ОЗ', qty: Number(r.rusk) || 0 },
    { key: 'ration', title: '🥫 Сухпай', desc: '+50% ОЗ', qty: Number(r.ration) || 0 },
    { key: 'potato', title: '🥔 Картошка', desc: '+1с ОД', qty: Number(r.potato) || 0 },
    { key: 'choco', title: '🍫 Шоколадка', desc: '+2с ОД', qty: Number(r.choco) || 0 }
  ].map(it => `
    <button type="button" class="btl-skill-row" data-ration-use="${it.key}" ${it.qty <= 0 ? 'disabled' : ''}>
      <span style="font-size:11px; font-weight:700;">${it.title} (${it.desc})</span>
      <b style="color:#8ac926; font-size:11px;">${it.qty} шт.</b>
    </button>
  `).join('');

  popup.innerHTML = `
    <div style="font-size:10px; font-weight:900; color:#ffca3a; text-transform:uppercase; letter-spacing:0.5px;">Боевые приёмы</div>
    ${skillsHtml}
    <div style="font-size:10px; font-weight:900; color:#8ac926; text-transform:uppercase; letter-spacing:0.5px; margin-top:4px;">Пайки из бункера</div>
    ${rationsHtml}
  `;

  popup.querySelectorAll('[data-btl-skill]').forEach(btn => {
    btn.addEventListener('click', () => {
      activateBattleSkill(btn.dataset.btlSkill);
      popup.classList.add('hidden');
    });
  });

  popup.querySelectorAll('[data-ration-use]').forEach(btn => {
    btn.addEventListener('click', () => {
      useBattleRation(btn.dataset.rationUse);
      popup.classList.add('hidden');
    });
  });

  popup.classList.remove('hidden');
}

function activateBattleSkill(skillId) {
  if (!battleState || !battleState.active || battleState.isEnemyTurn) return;
  const c = getBattleSkillCosts();
  const spend = (sec) => {
    if (battleState.remainingAp + 0.001 < sec) return false;
    battleState.remainingAp = Math.max(0, Number((battleState.remainingAp - sec).toFixed(2)));
    return true;
  };

  if (skillId === 'aim' && spend(c.aimSec)) {
    battleState.player.buffs.aimBonusPct = c.aimBonusPct;
    addBattleLog(`🎯 <b>Прицелиться</b> (-${c.aimSec}с): точность следующего выстрела <b>+${c.aimBonusPct}%</b>.`);
  } else if (skillId === 'defend' && spend(c.defendSec)) {
    battleState.player.buffs.defendArmorPct = c.defendArmorPct;
    addBattleLog(`🛡️ <b>Оборониться</b> (-${c.defendSec}с): танк встал ромбом, броня <b>+${c.defendArmorPct}%</b>.`);
  } else if (skillId === 'weakspot' && spend(c.aimedShotSec)) {
    battleState.player.buffs.shotMode = 'weakspot';
    addBattleLog(`🔍 <b>Выцелить</b> (-${c.aimedShotSec}с): следующий выстрел бьёт в уязвимое место.`);
  } else if (skillId === 'ammorack' && spend(c.ammoRackSec)) {
    battleState.player.buffs.shotMode = 'ammorack';
    addBattleLog(`💣 <b>В боеукладку</b> (-${c.ammoRackSec}с): рискованный выстрел по БК!`);
  } else if (skillId === 'track' && spend(c.trackShotSec)) {
    battleState.player.buffs.shotMode = 'track';
    addBattleLog(`⛓️ <b>В гуслю</b> (-${c.trackShotSec}с): прицеливание по ходовой врага.`);
  } else if (skillId === 'optics' && spend(c.opticsShotSec)) {
    battleState.player.buffs.shotMode = 'optics';
    addBattleLog(`👁️ <b>В триплекс</b> (-${c.opticsShotSec}с): прицеливание по приборам наблюдения.`);
  } else if (skillId === 'repair' && spend(c.repairSec)) {
    if (battleState.player.debuffs.tracked > 0) {
      battleState.player.debuffs.tracked = 0;
      addBattleLog(`🔧 <b>Чинить</b> (-${c.repairSec}с): гусеница восстановлена!`);
    } else if (battleState.player.debuffs.blinded > 0) {
      battleState.player.debuffs.blinded = 0;
      addBattleLog(`🔧 <b>Чинить</b> (-${c.repairSec}с): триплекс заменён!`);
    }
  }

  renderBattleUI();
}

function useBattleRation(key) {
  if (!battleState || !battleState.active || battleState.isEnemyTurn) return;
  if (!gameState.rations || (Number(gameState.rations[key]) || 0) <= 0) return;

  gameState.rations[key] -= 1;
  saveGame();

  if (key === 'rusk') {
    const heal = Math.max(10, Math.round(battleState.player.maxHp * 0.25));
    battleState.player.hp = Math.min(battleState.player.maxHp, battleState.player.hp + heal);
    spawnBattleFloatingText('player', 0, `+${heal} ОЗ`, 'heal', 0);
    addBattleLog(`🍞 Использован Сухарь: восстановлено <b>+${heal} ОЗ</b>.`);
  } else if (key === 'ration') {
    const heal = Math.max(20, Math.round(battleState.player.maxHp * 0.50));
    battleState.player.hp = Math.min(battleState.player.maxHp, battleState.player.hp + heal);
    spawnBattleFloatingText('player', 0, `+${heal} ОЗ`, 'heal', 0);
    addBattleLog(`🥫 Использован Сухпай: восстановлено <b>+${heal} ОЗ</b>.`);
  } else if (key === 'potato') {
    battleState.maxTurnAp += 1.0;
    battleState.remainingAp = Number((battleState.remainingAp + 1.0).toFixed(2));
    addBattleLog(`🥔 Съедена картошка: добавлено <b>+1с (+20% ОД)</b>!`);
  } else if (key === 'choco') {
    battleState.maxTurnAp += 2.0;
    battleState.remainingAp = Number((battleState.remainingAp + 2.0).toFixed(2));
    addBattleLog(`🍫 Шоколадка «Феликсовна»: добавлено <b>+2с (+40% ОД)</b>!`);
  }

  renderBattleUI();
}


async function handleBattleRetreat() {
  if (!battleState || !battleState.active || battleState.isEnemyTurn) return;

  if (typeof showGameConfirm === 'function') {
    const ok = await showGameConfirm(
      '🏳',
      'Отступление из боя',
      'Попытаться разорвать дистанцию и уйти из боя? При отступлении модули получат износ (-1 рейд), а награда за врагов не будет начислена.',
      'Отступить',
      'Остаться'
    );
    if (!ok) return;
  }

  finishTankBattle('retreat');
}

function checkBattleEndConditions() {
  if (!battleState || !battleState.active || battleState.pendingResult) return;

  if (battleState.player.hp <= 0) {
    battleState.pendingResult = 'defeat';
    addBattleLog(`💥 <b>Ваш танк уничтожен!</b> Нажмите «Завершить бой».`);
    renderBattleUI();
    return;
  }

  const anyEnemyAlive = battleState.enemies.some(e => e.alive);
  if (!anyEnemyAlive) {
    battleState.pendingResult = 'victory';
    addBattleLog(`🏆 <b>Все противники уничтожены!</b> Нажмите «Завершить бой».`);
    renderBattleUI();
  }
}
function generateBattleVictoryLoot(enemies) {
  const luck = Math.max(1, Number(gameState?.skills?.luck) || 1);
  const survivedModules = [];
  const droppedCrates = [];

  (enemies || []).forEach(en => {
    // 1. Случайный ящик с каждого врага (шанс ~45% + бонус от Удачи, уровень как в миниигре)
    const crateChance = Math.min(0.80, 0.45 + (luck - 1) * 0.006);
    if (Math.random() < crateChance) {
      const tier = typeof rollExpeditionCrateTier === 'function' ? rollExpeditionCrateTier(luck) : 1;
      droppedCrates.push(tier);
    }

    // 2. Уцелевшие модули с танка противника (1-2 детали с каждого врага)
    const eq = en.equipped || {};
    const subGuns = eq.subTurretGuns && typeof eq.subTurretGuns === 'object' ? Object.values(eq.subTurretGuns) : [];
    const pool = [
      eq.hull, eq.turret, eq.gun, eq.chassis, eq.engine, eq.hullGun,
      ...(eq.hullExternal || []),
      ...(eq.turretExternal || []),
      ...subGuns
    ].filter(m => m && m.id && m.category !== 'brainCase');

    if (pool.length === 0) return;

    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const maxDrop = Math.min(shuffled.length, Math.random() < (0.30 + luck * 0.005) ? 2 : 1);

    for (let i = 0; i < maxDrop; i++) {
      const mod = shuffled[i];
      const maxR = Math.max(2, Number(mod.stats?.maxRaids) || 8);
      const remRaids = Math.max(1, Math.ceil(maxR * (0.35 + Math.random() * 0.55)));
      const mass = Math.max(1, Math.round(Number(mod.stats?.mass) || 1));

      survivedModules.push({
        lootUid: `loot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        id: mod.id,
        title: mod.title,
        rarity: mod.rarity || 'common',
        rarityInfo: mod.rarityInfo || { title: 'Обычный', color: '#cbd5e1' },
        mass,
        raids: remRaids,
        maxRaids: maxR,
        fromEnemy: en.title,
        taken: false
      });
    }
  });

  return { survivedModules, droppedCrates };
}

function openBattleVictoryLootModal({ totalCredits, totalXp, survivedModules, droppedCrates, onDone }) {
  const st = typeof getPlayerTankCombatStats === 'function' ? getPlayerTankCombatStats() : null;
  const maxCargo = Math.max(1, Number(st?.lootCapacity) || 5);
  let usedCargo = 0;

  let overlay = document.getElementById('battleLootOverlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'battleLootOverlay';
    overlay.className = 'btl-loot-overlay';
    document.body.appendChild(overlay);
  }

  const getFreeStorage = () => {
    if (typeof getStorageCapacity === 'function' && typeof getStorageUsed === 'function') {
      return Math.max(0, getStorageCapacity() - getStorageUsed());
    }
    return 99;
  };

  const renderLootContent = () => {
    const freeStorage = getFreeStorage();
    const cratesText = droppedCrates.length > 0
      ? droppedCrates.map(t => `🧰 Ящик ${t} ур.`).join(', ')
      : 'нет';

    const modulesHtml = survivedModules.length > 0
      ? survivedModules.map((item, idx) => {
          const canFitCargo = (usedCargo + item.mass) <= maxCargo;
          const canFitStorage = item.mass <= freeStorage;
          const canTake = !item.taken && canFitCargo && canFitStorage;

          const baseMod = typeof TANK_MODULES_DB !== 'undefined' ? TANK_MODULES_DB[item.id] : null;
          const artUrl = baseMod
            ? (typeof getModuleArtUrl === 'function' ? getModuleArtUrl(baseMod, item.rarity) : (baseMod.art?.base || ''))
            : '';
          const fallbackArt = baseMod?.art?.base || '';
          const borderColor = item.rarityInfo?.color || '#6c757d';

          let btnLabel = `Забрать (${item.mass} т)`;
          if (item.taken) btnLabel = '✓ В трюме';
          else if (!canFitCargo) btnLabel = `Нет места (${item.mass} т)`;
          else if (!canFitStorage) btnLabel = 'Склад полон';

          return `
            <div class="btl-loot-item${item.taken ? ' is-taken' : ''}">
              <div style="display:flex; align-items:center; gap:8px; min-width:0; flex:1;">
                <div class="btl-loot-thumb" style="border-color:${borderColor}; box-shadow:inset 0 0 8px ${borderColor}33;">
                  ${artUrl ? `<img src="${artUrl}" alt="${item.title}" onerror="if('${fallbackArt}' && this.src.indexOf('${fallbackArt}')===-1){this.src='${fallbackArt}';}else{this.style.display='none';}">` : '⚙️'}
                </div>
                <div style="min-width:0;">
                  <div style="font-size:12px; font-weight:800; color:${borderColor}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${item.title}</div>
                  <div style="font-size:10px; color:#9ca3af; line-height:1.3;">
                    ${item.rarityInfo?.title || ''} • Ресурс: <b>${item.raids}/${item.maxRaids}</b> • <b>${item.mass} т</b><br>
                    С танка: ${item.fromEnemy}
                  </div>
                </div>
              </div>
              <button type="button" class="btn-buy" data-take-loot="${idx}" style="font-size:11px; padding:5px 8px; white-space:nowrap;" ${canTake ? '' : 'disabled'}>
                ${btnLabel}
              </button>
            </div>
          `;
        }).join('')
      : '<div style="text-align:center; color:#9ca3af; font-size:12px; padding:12px;">После боя уцелевших деталей не осталось.</div>';

    overlay.innerHTML = `
      <div class="btl-loot-card">
        <div style="text-align:center;">
          <img src="img/battle_victory.png" alt="Победа" style="max-width:145px; width:100%; height:auto; display:inline-block; filter:drop-shadow(0 4px 8px rgba(0,0,0,0.6));">
        </div>
        <div style="background:#252936; border-radius:8px; padding:7px 10px; font-size:12px; line-height:1.45;">
          <div>💰 Кредиты: <b style="color:#ffca3a;">+${totalCredits}</b> • 🎖 Опыт: <b style="color:#8ac926;">+${totalXp}</b></div>
          <div>🎁 Ящики в трофеях: <b>${cratesText}</b></div>
          <div style="margin-top:3px; color:#93c5fd;">
            🎒 Трюм танка: <b>${usedCargo} / ${maxCargo} т</b> • 🏭 Свободно на складе: <b>${freeStorage} т</b>
          </div>
        </div>
        <div style="font-size:11px; font-weight:900; color:#ffca3a; text-transform:uppercase; letter-spacing:0.4px;">
          Уцелевшие модули противников:
        </div>
        <div class="btl-loot-list">
          ${modulesHtml}
        </div>
        <button type="button" id="btlLootDoneBtn" class="btn-buy" style="width:100%; padding:9px; font-size:13px; font-weight:900;">
          🏁 Забрать и продолжить
        </button>
      </div>
    `;

    overlay.querySelectorAll('[data-take-loot]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.takeLoot);
        const item = survivedModules[idx];
        if (!item || item.taken) return;
        if (usedCargo + item.mass > maxCargo) return;
        if (item.mass > getFreeStorage()) return;

        if (!Array.isArray(gameState.craftedItems)) gameState.craftedItems = [];
        const uid = 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        gameState.craftedItems.push({
          uid,
          id: item.id,
          rarity: item.rarity,
          raids: item.raids
        });

        item.taken = true;
        usedCargo += item.mass;
        saveGame();
        if (typeof renderStorage === 'function') renderStorage();
        if (typeof updateUnifiedTopHeader === 'function') updateUnifiedTopHeader();
        renderLootContent();
      });
    });

    const doneBtn = overlay.querySelector('#btlLootDoneBtn');
    if (doneBtn) {
      doneBtn.addEventListener('click', () => {
        overlay.remove();
        if (typeof onDone === 'function') onDone();
      });
    }
  };

  renderLootContent();
}

function finishTankBattle(result) {
  if (!battleState) return;
  battleState.active = false;

  const cb = battleState.onFinish;
  const enemies = battleState.enemies || [];
  const screen = document.getElementById('battleScreen');
  if (screen) screen.classList.add('hidden');

  if (result === 'victory') {
    const totalXp = enemies.reduce((s, e) => s + (e.xp || 20), 0);
    const totalCredits = enemies.reduce((s, e) => s + (e.credits || 30), 0);
    const loot = generateBattleVictoryLoot(enemies);

    addResource('credits', totalCredits);

    if (loot.droppedCrates.length > 0) {
      if (!gameState.crates) gameState.crates = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      loot.droppedCrates.forEach(t => {
        gameState.crates[t] = (Number(gameState.crates[t]) || 0) + 1;
      });
    }

    saveGame();
    if (typeof renderStorage === 'function') renderStorage();
    if (typeof updateUnifiedTopHeader === 'function') updateUnifiedTopHeader();

    openBattleVictoryLootModal({
      totalCredits,
      totalXp,
      survivedModules: loot.survivedModules,
      droppedCrates: loot.droppedCrates,
      onDone: () => {
        addXp(totalXp);
        if (typeof cb === 'function') cb(result);
      }
    });
    return;
  } else if (result === 'defeat') {
    const broken = typeof wearOutEquippedTankModules === 'function' ? wearOutEquippedTankModules(2) : [];
    saveGame();
    if (typeof renderHangar === 'function') renderHangar();
    if (typeof renderBunker === 'function') renderBunker();

    const brokenNote = broken.length > 0
      ? `\n\n💥 Критически повреждены и сняты на склад: <b>${broken.join(', ')}</b>`
      : '';

    if (typeof showGameAlert === 'function') {
      showGameAlert(
        '',
        'Танк подбит!',
        `<div style="text-align:center; margin-bottom:10px;">
           <img src="img/battle_defeat.png" alt="Поражение" style="max-width:170px; width:100%; height:auto; display:inline-block; filter:drop-shadow(0 4px 8px rgba(0,0,0,0.6));">
         </div>
         Ваш танк потерял боеспособность и был эвакуирован в бункер.\n• Износ всех модулей: <b>-2 рейд.</b>${brokenNote}`
      );
    }
  } else if (result === 'retreat') {
    const broken = typeof wearOutEquippedTankModules === 'function' ? wearOutEquippedTankModules(1) : [];
    saveGame();
    if (typeof renderHangar === 'function') renderHangar();
    if (typeof renderBunker === 'function') renderBunker();

    if (typeof showGameAlert === 'function') {
      showGameAlert('🏳', 'Отступление выполнено', 'Вы вышли из боя и вернулись в сектор. Износ модулей: -1 рейд.');
    }
  }

  if (typeof cb === 'function') {
    cb(result);
  }
}


function openBattleEffectInfo(eff) {
  const modal = document.getElementById('btlEffectInfoModal');
  const titleEl = document.getElementById('btlEffInfoTitle');
  const descEl = document.getElementById('btlEffInfoDesc');
  if (!modal || !titleEl || !descEl || !eff) return;

  modal.classList.toggle('is-debuff-box', eff.type === 'debuff');
  titleEl.style.color = eff.type === 'debuff' ? '#ff757a' : '#a3e635';
  titleEl.textContent = `${eff.icon} ${eff.title}`;
  descEl.innerHTML = eff.desc;
  modal.classList.remove('hidden');
}
function openBattleTankStatsModal(side) {
  if (!battleState) return;

  if (side === 'player') {
    const p = battleState.player;
    const st = p.stats || {};
    const armorMult = 1 + (p.buffs?.defendArmorPct || 0) / 100;
    const curArmor = Number((p.armor * armorMult).toFixed(1));
    const speedKmh = Number(st.finalSpeedKmh) || Math.round((p.speedMs || 8) * 3.6);

    const weaponsHtml = (p.weapons || []).length > 0
      ? p.weapons.map((w, idx) => `
          <div style="padding:3px 0; border-bottom:1px solid rgba(255,255,255,0.08);">
            <b>${idx + 1}. ${w.title}</b> (${w.caliber || '?'} мм)<br>
            <span style="color:#cbd5e1;">Урон: <b style="color:#ff595e;">${w.damage}</b> • Проб.: <b style="color:#93c5fd;">${w.penetration} мм</b> • Дальн.: <b>${w.range} м</b> • Точн.: <b>${w.totalAccuracy}%</b> • КД: <b>${w.reloadTime}с</b></span>
          </div>
        `).join('')
      : '<div style="color:#ff595e;">Нет исправных орудий</div>';

    const descHtml = `
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:3px 8px; margin-bottom:6px;">
        <div>❤️ Прочность: <b>${p.hp} / ${p.maxHp}</b></div>
        <div>🛡️ Броня: <b>${curArmor} мм</b>${p.buffs?.defendArmorPct ? ` <span style="color:#8ac926;">(+${p.buffs.defendArmorPct}%)</span>` : ''}</div>
        <div>🔄 Рикошет: <b>${p.ricochet}%</b></div>
        <div>⚡ Скорость: <b>${speedKmh} км/ч</b></div>
        <div>🎯 Крит. шанс: <b>${p.critChance}%</b></div>
        <div>💥 Крит. урон: <b>${p.critDamage}%</b></div>
      </div>
      <div style="font-size:11px; font-weight:800; color:#ffca3a; margin-top:4px; margin-bottom:2px;">Вооружение танка:</div>
      <div style="font-size:11px;">${weaponsHtml}</div>
    `;

    openBattleEffectInfo({
      type: 'buff',
      icon: '🚜',
      title: 'ТТХ вашего танка',
      desc: descHtml
    });
    return;
  }

  // Карточка выбранного противника
  const en = getSelectedEnemy();
  if (!en) return;

  const eq = en.equipped || {};
  const armorMult = 1 + (en.buffs?.defendArmorPct || 0) / 100;
  const curArmor = Number((en.armor * armorMult).toFixed(1));
  const speedKmh = Math.round((en.speedMs || 8) * 3.6);

  const weaponsHtml = (en.weapons || []).map((w, idx) => `
    <div style="padding:3px 0; border-bottom:1px solid rgba(255,255,255,0.08);">
      <b>${idx + 1}. ${w.title}</b><br>
      <span style="color:#cbd5e1;">Урон: <b style="color:#ff595e;">${w.damage}</b> • Проб.: <b style="color:#93c5fd;">${w.penetration} мм</b> • Дальн.: <b>${w.range} м</b> • Точн.: <b>${w.totalAccuracy}%</b></span>
    </div>
  `).join('');

  const partsList = [eq.hull?.title, eq.turret?.title, eq.chassis?.title, eq.engine?.title]
    .filter(Boolean)
    .join(', ');

  const descHtml = `
    <div style="font-size:11px; color:#ffca3a; margin-bottom:5px;">
      ${en.personality?.label || ''} • Дистанция: <b>${en.distance} м</b> • Лагерь ур.${en.campLevel ?? 0}
    </div>
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:3px 8px; margin-bottom:6px;">
      <div>❤️ Прочность: <b>${en.hp} / ${en.maxHp}</b></div>
      <div>🛡️ Броня: <b>${curArmor} мм</b>${en.buffs?.defendArmorPct ? ` <span style="color:#8ac926;">(+${en.buffs.defendArmorPct}%)</span>` : ''}</div>
      <div>🔄 Рикошет: <b>${en.ricochet}%</b></div>
      <div>⚡ Скорость: <b>${speedKmh} км/ч</b></div>
    </div>
    <div style="font-size:11px; font-weight:800; color:#ffca3a; margin-top:4px; margin-bottom:2px;">Вооружение противника:</div>
    <div style="font-size:11px; margin-bottom:5px;">${weaponsHtml}</div>
    ${partsList ? `<div style="font-size:10px; color:#9ca3af;">Узлы: ${partsList}</div>` : ''}
  `;

  openBattleEffectInfo({
    type: 'debuff',
    icon: '🚜',
    title: en.title,
    desc: descHtml
  });
}

function collectPlayerBattleEffects() {
  if (!battleState?.player) return [];
  const list = [];
  const buffs = battleState.player.buffs || {};
  const debuffs = battleState.player.debuffs || {};

  if (buffs.aimBonusPct > 0) {
    list.push({
      type: 'buff',
      icon: '🎯',
      badge: '',
      title: `Прицеливание (+${buffs.aimBonusPct}%)`,
      desc: `Точность следующего выстрела повышена на <b>+${buffs.aimBonusPct}%</b>.<br><span style="color:#aaa;">Сбрасывается после выстрела или движения.</span>`
    });
  }

  if (buffs.defendArmorPct > 0) {
    list.push({
      type: 'buff',
      icon: '🛡️',
      badge: '',
      title: `Постановка ромбом (+${buffs.defendArmorPct}%)`,
      desc: `Эффективная броня танка увеличена на <b>+${buffs.defendArmorPct}%</b>.<br><span style="color:#aaa;">Сбрасывается после выстрела или движения.</span>`
    });
  }

  const shotModesMap = {
    weakspot: {
      icon: '🔍',
      title: 'Выцеливание уязвимого места',
      desc: 'Следующий выстрел нацелен в уязвимую точку: снижена точность, но при пробитии гарантирован <b>100% критический урон</b>.'
    },
    ammorack: {
      icon: '💣',
      title: 'Выстрел в боеукладку',
      desc: 'Рискованный выстрел по боекомплекту: низкий шанс попадания, но при пробитии наносит <b>крит ×2</b> и даёт <b>2% шанс мгновенного подрыва</b>.'
    },
    track: {
      icon: '⛓️',
      title: 'Выстрел по гусенице',
      desc: 'Следующий выстрел бьёт по ходовой: наносит 35% урона и накладывает <b>«Сбитую гуслю» на 2 хода</b>.'
    },
    optics: {
      icon: '👁️',
      title: 'Выстрел в триплекс',
      desc: 'Следующий выстрел бьёт по приборам наблюдения: наносит 35% урона и накладывает <b>«Слепоту» на 2 хода</b>.'
    }
  };

  if (buffs.shotMode && shotModesMap[buffs.shotMode]) {
    const m = shotModesMap[buffs.shotMode];
    list.push({
      type: 'buff',
      icon: m.icon,
      badge: '',
      title: m.title,
      desc: m.desc
    });
  }

  if ((debuffs.tracked || 0) > 0) {
    list.push({
      type: 'debuff',
      icon: '⛓️',
      badge: `${debuffs.tracked}х`,
      title: 'Антиперк: Сбитая гусля',
      desc: `Танк обездвижен (осталось ходов: <b>${debuffs.tracked}</b>). Нельзя двигаться, а врагам легче попасть по неподвижной цели.<br><span style="color:#ffca3a;">Можно снять приёмом «🔧 Чинить».</span>`
    });
  }

  if ((debuffs.blinded || 0) > 0) {
    list.push({
      type: 'debuff',
      icon: '👁️',
      badge: `${debuffs.blinded}х`,
      title: 'Антиперк: Слепота',
      desc: `Разбит триплекс (осталось ходов: <b>${debuffs.blinded}</b>). Резко снижена точность стрельбы.<br><span style="color:#ffca3a;">Можно снять приёмом «🔧 Чинить».</span>`
    });
  }

  return list;
}

function collectEnemyBattleEffects(enemy) {
  if (!enemy) return [];
  const list = [];
  const buffs = enemy.buffs || {};
  const debuffs = enemy.debuffs || {};

  if (buffs.aimBonusPct > 0) {
    list.push({
      type: 'buff',
      icon: '🎯',
      badge: '',
      title: `Прицеливание (+${buffs.aimBonusPct}%)`,
      desc: `Противник прицелился: точность следующего выстрела повышена на <b>+${buffs.aimBonusPct}%</b>.`
    });
  }

  if (buffs.defendArmorPct > 0) {
    list.push({
      type: 'buff',
      icon: '🛡️',
      badge: '',
      title: `Постановка ромбом (+${buffs.defendArmorPct}%)`,
      desc: `Противник поставил танк ромбом: его эффективная броня увеличена на <b>+${buffs.defendArmorPct}%</b>.`
    });
  }

  if ((debuffs.tracked || 0) > 0) {
    list.push({
      type: 'debuff',
      icon: '⛓️',
      badge: `${debuffs.tracked}х`,
      title: 'Антиперк: Сбитая гусля',
      desc: `Гусеница противника перебита (осталось ходов: <b>${debuffs.tracked}</b>). Танк не может сближаться, а точность стрельбы по нему повышена на <b>+15%</b>.`
    });
  }

  if ((debuffs.blinded || 0) > 0) {
    list.push({
      type: 'debuff',
      icon: '👁️',
      badge: `${debuffs.blinded}х`,
      title: 'Антиперк: Слепота',
      desc: `Приборы наблюдения противника разбиты (осталось ходов: <b>${debuffs.blinded}</b>). Противник полностью пропускает свой ход.`
    });
  }

  return list;
}


function renderBattleEffectsRow(containerId, effectsList) {
  const box = document.getElementById(containerId);
  if (!box) return;
  box.innerHTML = '';

  effectsList.forEach(eff => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `btl-eff-badge${eff.type === 'debuff' ? ' is-debuff' : ''}`;
    btn.title = eff.title;
    btn.innerHTML = `<span>${eff.icon}</span>${eff.badge ? `<span class="btl-eff-turns">${eff.badge}</span>` : ''}`;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openBattleEffectInfo(eff);
    });
    box.appendChild(btn);
  });
}

function renderBattleUI() {
  if (!battleState) return;
  const p = battleState.player;
  const target = getSelectedEnemy();

  // Полоса ОЗ игрока
  const pHpPct = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
  const pHpFill = document.getElementById('btlPlayerHpFill');
  const pHpText = document.getElementById('btlPlayerHpText');
  if (pHpFill) pHpFill.style.width = `${pHpPct}%`;
  if (pHpText) pHpText.textContent = `${p.hp}/${p.maxHp}`;

  // Полоса Очков Действия (ОД) в процентах и секундах
  const apPct = Math.max(0, Math.round((battleState.remainingAp / 5.0) * 100));
  const apFill = document.getElementById('btlPlayerApFill');
  const apText = document.getElementById('btlPlayerApText');
  if (apFill) apFill.style.width = `${Math.min(100, apPct)}%`;
  if (apText) apText.textContent = `ОД: ${apPct}% (${battleState.remainingAp}с)`;

  // Центральная полоса дистанции (показывает дистанцию до выбранной цели)
  const distEl = document.getElementById('btlDistanceText');
  const turnEl = document.getElementById('btlTurnBadge');
  if (distEl) distEl.textContent = target ? `${target.distance}м` : '—';
  if (turnEl) turnEl.textContent = `Ход ${battleState.turn}`;


  const radarEnemies = document.getElementById('btlRadarEnemies');
  if (radarEnemies) {
    radarEnemies.innerHTML = battleState.enemies.map((en, idx) => {
      const cls = `battle-radar-enemy${en.alive ? '' : ' is-dead'}${idx === battleState.selectedEnemyIdx ? ' is-target' : ''}`;
      return `<span class="${cls}" style="cursor:pointer;" data-radar-en="${idx}">🚜</span>`;
    }).join('');
    radarEnemies.querySelectorAll('[data-radar-en]').forEach(el => {
      el.addEventListener('click', () => {
        const idx = Number(el.dataset.radarEn);
        if (battleState.enemies[idx]?.alive) {
          battleState.selectedEnemyIdx = idx;
          renderBattleUI();
        }
      });
    });
  }

  // Полоса ОЗ выбранного противника
  const enNameEl = document.getElementById('btlEnemyName');
  const enHpFill = document.getElementById('btlEnemyHpFill');
  const enHpText = document.getElementById('btlEnemyHpText');
  if (target) {
    const persShort = target.personality?.label ? `${target.personality.label} • ` : '';
    if (enNameEl) enNameEl.textContent = `${persShort}${target.title}`;
    if (enHpFill) enHpFill.style.width = `${Math.max(0, Math.min(100, (target.hp / target.maxHp) * 100))}%`;
    if (enHpText) enHpText.textContent = `${target.hp}/${target.maxHp}`;
  }


  // Первая кнопка: Огонь (если заряжено) или Перезарядка с индикатором заполнения
  const btnFire = document.getElementById('btlBtnFire');
  const fireSub = document.getElementById('btlFireSub');
  const unreadyGuns = p.weapons.filter(w => w.reloadProgress < w.reloadTime - 0.001);

  if (btnFire && fireSub) {
    let fillBg = btnFire.querySelector('.act-fill-bg');
    if (!fillBg) {
      fillBg = document.createElement('div');
      fillBg.className = 'act-fill-bg';
      btnFire.prepend(fillBg);
    }
    const iconEl = btnFire.querySelector('.act-icon');

    if (p.weapons.length === 0) {
      btnFire.disabled = true;
      btnFire.classList.remove('is-reloading');
      fillBg.style.height = '0%';
      if (iconEl) iconEl.textContent = '🚫';
      fireSub.textContent = 'Нет пушек';
    } else if (unreadyGuns.length === 0) {
      btnFire.disabled = battleState.isEnemyTurn || battleState.isFiringSequence;

      btnFire.classList.remove('is-reloading');
      fillBg.style.height = '0%';
      if (iconEl) iconEl.textContent = '🎯';
      fireSub.textContent = `Огонь (${p.weapons.length})`;
    } else {
      const slowest = [...unreadyGuns].sort((a, b) => (b.reloadTime - b.reloadProgress) - (a.reloadTime - a.reloadProgress))[0];
      const chargePct = Math.min(100, Math.round((slowest.reloadProgress / slowest.reloadTime) * 100));
      const remSec = Math.max(0, Number((slowest.reloadTime - slowest.reloadProgress).toFixed(1)));
      btnFire.disabled = battleState.isEnemyTurn || battleState.remainingAp <= 0.001;
      btnFire.classList.add('is-reloading');
      fillBg.style.height = `${chargePct}%`;
      if (iconEl) iconEl.textContent = '🔄';
      fireSub.textContent = `Заряд ${chargePct}% (${remSec}с)`;
    }
  }


  // Кнопка движения (тратит остаток ОД)
  const btnMove = document.getElementById('btlBtnMove');
  const moveSub = document.getElementById('btlMoveSub');
  const btnMoveBack = document.getElementById('btlBtnMoveBack');
  const moveBackSub = document.getElementById('btlMoveBackSub');

  const costs = getBattleSkillCosts();
  const anyEnemyCanClose = battleState.enemies.some(e => e.alive && (e.distance || 0) > 50);
  const anyEnemyCanRetreat = battleState.enemies.some(e => e.alive && (e.distance || 0) < 1200);
  const isPlayerTracked = (battleState.player.debuffs?.tracked || 0) > 0;
  const moveBlockedBase = battleState.isEnemyTurn || battleState.isFiringSequence || isPlayerTracked || battleState.remainingAp + 0.001 < costs.move10Sec;

  if (btnMove) btnMove.disabled = moveBlockedBase || !anyEnemyCanClose;
  if (moveSub) moveSub.textContent = isPlayerTracked ? 'Гусля' : `-10м (${costs.move10Sec}с)`;

  if (btnMoveBack) btnMoveBack.disabled = moveBlockedBase || !anyEnemyCanRetreat;
  if (moveBackSub) moveBackSub.textContent = isPlayerTracked ? 'Гусля' : `+10м (${costs.move10Sec}с)`;


  const btnSkills = document.getElementById('btlBtnSkills');
  const btnEndTurn = document.getElementById('btlBtnEndTurn');
  const btnRetreat = document.getElementById('btlBtnRetreat');

  if (battleState.pendingResult) {
    if (btnFire) btnFire.disabled = true;
    if (btnMove) btnMove.disabled = true;
    if (btnMoveBack) btnMoveBack.disabled = true;
    if (btnSkills) btnSkills.disabled = true;
    if (btnRetreat) btnRetreat.disabled = true;
    if (btnEndTurn) {
      btnEndTurn.disabled = false;
      btnEndTurn.textContent = '🏁 Завершить бой';
    }
  } else {
    if (btnSkills) btnSkills.disabled = battleState.isEnemyTurn;
    if (btnRetreat) btnRetreat.disabled = battleState.isEnemyTurn;
    if (btnEndTurn) {
      btnEndTurn.disabled = battleState.isEnemyTurn;
      btnEndTurn.textContent = '⏭ Завершить ход';
    }
  }
  renderBattleEffectsRow('btlPlayerEffects', collectPlayerBattleEffects());
  renderBattleEffectsRow('btlEnemyEffects', collectEnemyBattleEffects(target));

  renderBattleCanvases();

}


const BATTLE_EYE_SPRITES = {
  player:     { url: 'img/tank_parts/brain_eye.png',   frameCount: 5, pivot: { x: 16, y: 31 } },
  reckless:   { url: 'img/tank_parts/enemy_eye_b.png', frameCount: 5, pivot: { x: 16, y: 31 } },
  dumb:       { url: 'img/tank_parts/enemy_eye_t.png', frameCount: 5, pivot: { x: 16, y: 31 } },
  strategist: { url: 'img/tank_parts/enemy_eye_s.png', frameCount: 5, pivot: { x: 16, y: 31 } }
};


const SHOT_FX_SPRITE = {
  url: 'img/fx_shot_80.png',
  frameCount: 10
};

const HIT_FX_SPRITES = {
  block: { url: 'img/fx_hit_block.png', frameCount: 8, duration: 280 },
  hit:   { url: 'img/fx_hit_hit.png',   frameCount: 10, duration: 320 }
};

const DESTR_FX_SPRITE = {
  url: 'img/fx_destr.png',
  frameCount: 10,
  duration: 450
};

const WRECK_SPRITE_URL = 'img/fx_trash.png';

let activeShotEffects = {
  player: null,
  enemy: null
};

let activeHitEffects = {
  player: null,
  enemy: null
};

let activeDestrEffects = {
  player: null,
  enemies: {} // { [enemyIdx]: { startTime, duration } }
};
let activeMoveEffects = {
  player: null, // { startTime, duration }
  enemies: {}   // { [enemyIdx]: { startTime, duration } }
};
let activeFloatingTexts = [];

let battleAnimRafId = null;

function ensureBattleAnimLoop() {
  if (battleAnimRafId) return;
  const loop = (now) => {
    const isAlive = (fx) => fx && (now - fx.startTime < fx.duration);

    if (!isAlive(activeShotEffects.player)) activeShotEffects.player = null;
    if (!isAlive(activeShotEffects.enemy)) activeShotEffects.enemy = null;
    if (!isAlive(activeHitEffects.player)) activeHitEffects.player = null;
    if (!isAlive(activeHitEffects.enemy)) activeHitEffects.enemy = null;
    if (!isAlive(activeDestrEffects.player)) activeDestrEffects.player = null;
    if (!isAlive(activeMoveEffects.player)) activeMoveEffects.player = null;
    activeFloatingTexts = activeFloatingTexts.filter(ft => now - ft.startTime < ft.duration);

    let anyEnemyDestr = false;
    Object.keys(activeDestrEffects.enemies).forEach(k => {
      if (!isAlive(activeDestrEffects.enemies[k])) {
        delete activeDestrEffects.enemies[k];
      } else {
        anyEnemyDestr = true;
      }
    });

    let anyEnemyMove = false;
    Object.keys(activeMoveEffects.enemies).forEach(k => {
      if (!isAlive(activeMoveEffects.enemies[k])) {
        delete activeMoveEffects.enemies[k];
      } else {
        anyEnemyMove = true;
      }
    });

    if (typeof renderBattleCanvases === 'function') {
      renderBattleCanvases();
    }

    if (
      activeShotEffects.player || activeShotEffects.enemy ||
      activeHitEffects.player || activeHitEffects.enemy ||
      activeDestrEffects.player || anyEnemyDestr ||
      activeMoveEffects.player || anyEnemyMove ||
      activeFloatingTexts.length > 0
    ) {

      battleAnimRafId = requestAnimationFrame(loop);
    } else {
      battleAnimRafId = null;
    }

  };
  battleAnimRafId = requestAnimationFrame(loop);
}

function triggerTankShotAnimation(side, enemyIdx = 0, firedWeapons = []) {
  const slots = new Set(firedWeapons.map(w => w.slotIndex ?? 0));
  if (slots.size === 0) slots.add(0);

  activeShotEffects[side] = {
    startTime: performance.now(),
    duration: 300,
    enemyIdx,
    gunSlots: slots
  };
  ensureBattleAnimLoop();
}

function triggerTankHitAnimation(side, enemyIdx = 0, hitType = 'hit', delayMs = 0) {
  const cfg = HIT_FX_SPRITES[hitType] || HIT_FX_SPRITES.hit;
  const run = () => {
    activeHitEffects[side] = {
      startTime: performance.now(),
      duration: cfg.duration,
      enemyIdx,
      type: hitType,
      offsetX: Math.round((Math.random() - 0.5) * 22),
      offsetY: Math.round((Math.random() - 0.5) * 14)
    };
    ensureBattleAnimLoop();
  };
  if (delayMs > 0) setTimeout(run, delayMs);
  else run();
}


function triggerTankDestrAnimation(side, enemyIdx = 0) {
  const item = { startTime: performance.now(), duration: DESTR_FX_SPRITE.duration };
  if (side === 'player') {
    activeDestrEffects.player = item;
  } else {
    activeDestrEffects.enemies[enemyIdx] = item;
  }
  ensureBattleAnimLoop();
}
function triggerTankMoveAnimation(side, enemyIdx = 0, dir = 1) {
  const item = { startTime: performance.now(), duration: 500, dir };
  if (side === 'player') {
    activeMoveEffects.player = item;
  } else {
    activeMoveEffects.enemies[enemyIdx] = item;
  }
  ensureBattleAnimLoop();
}


function getMoveAnimProgress(side, enemyIdx = 0) {
  const fx = side === 'player' ? activeMoveEffects.player : activeMoveEffects.enemies[enemyIdx];
  if (!fx) return null;
  const elapsed = performance.now() - fx.startTime;
  if (elapsed < 0 || elapsed >= fx.duration) return null;
  return {
    t: elapsed / fx.duration,
    dir: fx.dir || 1
  };
}
function spawnBattleFloatingText(side, enemyIdx, text, kind = 'hit', delayMs = 110, stackIdx = 0) {
  if (!text) return;
  const duration = kind === 'crit' ? 2200 : 1850;
  setTimeout(() => {
    const dir = stackIdx % 2 === 0 ? -1 : 1;
    activeFloatingTexts.push({
      side,
      enemyIdx,
      text,
      kind,
      startTime: performance.now(),
      duration,
      offsetX: dir * (8 + stackIdx * 14),
      startLiftY: stackIdx * 16
    });
    ensureBattleAnimLoop();
  }, delayMs);
}

function drawBattleFloatingTextsForSide(ctx, side, dpr, getAnchorPos) {
  const now = performance.now();
  activeFloatingTexts.forEach(ft => {
    if (ft.side !== side) return;
    const elapsed = now - ft.startTime;
    if (elapsed < 0 || elapsed >= ft.duration) return;

    const t = elapsed / ft.duration;
    const pos = getAnchorPos(ft.enemyIdx);
    if (!pos) return;

    const riseY = (t * 48 + (ft.startLiftY || 0)) * dpr;
    const alpha = t > 0.82 ? Math.max(0, 1 - (t - 0.82) / 0.18) : 1;

    let baseFontPx = 17;
    let fillColor = '#ffca3a';
    let strokeColor = '#14161a';
    let popScale = 1;

    if (ft.kind === 'crit') {
      baseFontPx = 25;
      fillColor = '#ff4d4d';
      strokeColor = '#fff3b0';
      popScale = t < 0.12 ? 0.7 + (t / 0.12) * 0.55 : (t < 0.24 ? 1.25 - ((t - 0.12) / 0.12) * 0.25 : 1);
    } else if (ft.kind === 'hit') {
      baseFontPx = 19;
      fillColor = '#ff595e';
    } else if (ft.kind === 'block') {
      baseFontPx = 16;
      fillColor = '#4cc9f0';
    } else if (ft.kind === 'miss') {
      baseFontPx = 15;
      fillColor = '#f1f5f9';
    } else if (ft.kind === 'heal') {
      baseFontPx = 18;
      fillColor = '#8ac926';
    }

    const x = pos.x + ft.offsetX * dpr;
    const y = Math.max(24 * dpr, pos.y + 16 * dpr - riseY);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.scale(popScale, popScale);
    ctx.font = `900 ${Math.round(baseFontPx * dpr)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (ft.kind === 'crit') {
      ctx.lineWidth = 5 * dpr;
      ctx.strokeStyle = '#111';
      ctx.strokeText(ft.text, 0, 0);
      ctx.lineWidth = 2 * dpr;
      ctx.strokeStyle = strokeColor;
      ctx.strokeText(ft.text, 0, 0);
    } else {
      ctx.lineWidth = 4 * dpr;
      ctx.strokeStyle = strokeColor;
      ctx.strokeText(ft.text, 0, 0);
    }

    ctx.fillStyle = fillColor;
    ctx.fillText(ft.text, 0, 0);
    ctx.restore();
  });
}




function getShotAnimProgress(side, enemyIdx = 0) {
  const fx = activeShotEffects[side];
  if (!fx) return null;
  if (side === 'enemy' && fx.enemyIdx !== enemyIdx) return null;
  const elapsed = performance.now() - fx.startTime;
  if (elapsed < 0 || elapsed >= fx.duration) return null;
  return {
    t: elapsed / fx.duration,
    frameIdx: Math.min(SHOT_FX_SPRITE.frameCount - 1, Math.floor((elapsed / fx.duration) * SHOT_FX_SPRITE.frameCount)),
    gunSlots: fx.gunSlots
  };
}

function getHitAnimProgress(side, enemyIdx = 0) {
  const fx = activeHitEffects[side];
  if (!fx) return null;
  if (side === 'enemy' && fx.enemyIdx !== enemyIdx) return null;
  const elapsed = performance.now() - fx.startTime;
  if (elapsed < 0 || elapsed >= fx.duration) return null;
  const cfg = HIT_FX_SPRITES[fx.type] || HIT_FX_SPRITES.hit;
  return {
    t: elapsed / fx.duration,
    type: fx.type,
    cfg,
    frameIdx: Math.min(cfg.frameCount - 1, Math.floor((elapsed / fx.duration) * cfg.frameCount)),
    offsetX: fx.offsetX,
    offsetY: fx.offsetY
  };
}

function getDestrAnimProgress(side, enemyIdx = 0) {
  const fx = side === 'player' ? activeDestrEffects.player : activeDestrEffects.enemies[enemyIdx];
  if (!fx) return null;
  const elapsed = performance.now() - fx.startTime;
  if (elapsed < 0 || elapsed >= fx.duration) return null;
  return {
    t: elapsed / fx.duration,
    frameIdx: Math.min(DESTR_FX_SPRITE.frameCount - 1, Math.floor((elapsed / fx.duration) * DESTR_FX_SPRITE.frameCount))
  };
}



function getBattleSpriteImg(url) {
  if (!url) return null;
  const cache = typeof tankPartImgCache !== 'undefined' ? tankPartImgCache : (window._btlImgCache = window._btlImgCache || {});
  const cached = cache[url];
  if (cached && cached.complete && cached.naturalWidth > 0) return cached;
  if (!cache[url]) {
    const img = new Image();
    img.onload = () => {
      cache[url] = img;
      if (typeof renderBattleCanvases === 'function') renderBattleCanvases();
    };
    img.onerror = () => { cache[url] = { broken: true }; };
    img.src = url;
  }
  return null;
}

function getBattleModImg(m) {
  if (!m) return null;
  const primaryUrl = typeof getModuleArtUrl === 'function' ? getModuleArtUrl(m, m.rarity) : (m.art?.base || '');
  const img = getBattleSpriteImg(primaryUrl);
  if (img) return img;
  const fallbackUrl = m.art?.base || '';
  if (fallbackUrl && fallbackUrl !== primaryUrl) return getBattleSpriteImg(fallbackUrl);
  return null;
}
function drawBattleTankUnit(ctx, eq, centerX, groundY, scale, flipX, isSelectedTarget, eyeType = null, shotAnim = null, hitAnim = null, moveAnim = null) {

  if (!eq || !eq.chassis) return null;

  const chImg = getBattleModImg(eq.chassis);
  const hImg = getBattleModImg(eq.hull);
  const tImg = getBattleModImg(eq.turret);
  const gImg = getBattleModImg(eq.gun);
  const hgImg = getBattleModImg(eq.hullGun);
  const shotImg = shotAnim ? getBattleSpriteImg(SHOT_FX_SPRITE.url) : null;
  const hitImg = hitAnim ? getBattleSpriteImg(hitAnim.cfg.url) : null;

  const eyeCfg = eyeType ? BATTLE_EYE_SPRITES[eyeType] : null;
  const eyeImg = eyeCfg ? getBattleSpriteImg(eyeCfg.url) : null;

  const chW = chImg ? chImg.width : 120;
  const chH = chImg ? chImg.height : 36;

  // Резкая мультяшная отдача при выстреле + встряска при получении попадания
  let recoilX = 0;
  let recoilPitch = 0;
  if (shotAnim) {
    // Быстрый резкий рывок в первые 20% времени и упругий возврат
    const snap = shotAnim.t < 0.2
      ? (shotAnim.t / 0.2)
      : Math.pow(1 - (shotAnim.t - 0.2) / 0.8, 2.2);
    recoilX = -18 * scale * snap;
    recoilPitch = -0.085 * snap;
  }

  let hitShakeX = 0;
  let hitShakeY = 0;
  let movePitch = 0;
  let moveSkewX = 0;
  let moveBounceY = 0;
  let moveForwardX = 0;
  if (moveAnim) {
    // Плавный колокол: быстрый разгон, удержание наклона и плавный возврат к 500 мс
    const envelope = Math.sin(moveAnim.t * Math.PI);
    const mDir = moveAnim.dir || 1;
    movePitch = 0.055 * envelope * mDir;   // наклон вперёд/назад в зависимости от направления
    moveSkewX = -0.14 * envelope * mDir;   // мультяшный сдвиг корпуса вперёд/назад (skew)
    moveBounceY = Math.sin(moveAnim.t * Math.PI * 10) * 1.6 * scale * envelope;
    moveForwardX = 12 * scale * envelope * mDir;
  }


  if (hitAnim) {
    const decay = 1 - hitAnim.t;
    const amp = (hitAnim.type === 'hit' ? 7 : 3.5) * scale * decay;
    hitShakeX = Math.sin(hitAnim.t * Math.PI * 6) * amp;
    hitShakeY = Math.cos(hitAnim.t * Math.PI * 5) * (amp * 0.4);
  }

  ctx.save();
  ctx.translate(centerX + hitShakeX + (flipX ? -moveForwardX : moveForwardX), groundY + hitShakeY + moveBounceY);
  if (flipX) ctx.scale(-1, 1);
  const enemyArmorFilter = flipX ? 'hue-rotate(225deg) saturate(0.3) brightness(0.7)' : 'none';
  ctx.filter = enemyArmorFilter;

  const chLeft = -Math.floor((chW * scale) / 2);
  const chTop = -chH * scale;

  // Надстройка (корпус + башня + пушки) откатывается назад при выстреле
  ctx.save();
  ctx.translate(recoilX, 0);
  ctx.rotate(recoilPitch + movePitch);
  if (moveSkewX !== 0) {
    ctx.transform(1, 0, moveSkewX, 1, 0, 0);
  }


  let hLeft = chLeft;
  let hTop = chTop;
  if (hImg && eq.hull) {
    const anchor = eq.chassis.art?.hullAnchor || { x: Math.floor(chW / 2), y: 4 };
    const pivot = eq.hull.art?.bottomPivot || { x: Math.floor(hImg.width / 2), y: 18 };
    hLeft = chLeft + (anchor.x - pivot.x) * scale;
    hTop = chTop + (anchor.y - pivot.y) * scale;
  }

  let tLeft = -Math.floor(((tImg?.width || 40) * scale) / 2);
  let tTop = hTop - (tImg?.height || 18) * scale;
  if (tImg && hImg && eq.turret && eq.hull) {
    const tAnchor = eq.hull.art?.turretAnchor || { x: Math.floor(hImg.width / 2), y: 2 };
    const tPivot = eq.turret.art?.bottomPivot || { x: Math.floor(tImg.width / 2), y: tImg.height };
    tLeft = hLeft + (tAnchor.x - tPivot.x) * scale;
    tTop = hTop + (tAnchor.y - tPivot.y) * scale;
  }

  const muzzles = [];

  // 1. Курсовое орудие корпуса
  if (hgImg && hImg && eq.hullGun) {
    const hgAnchor = eq.hull.art?.hullGunAnchor || { x: hImg.width - 4, y: Math.floor(hImg.height / 2) };
    const hgPivot = eq.hullGun.art?.mountPivot || { x: 6, y: Math.floor(hgImg.height / 2) };
    const gx = hLeft + (hgAnchor.x - hgPivot.x) * scale;
    const gy = hTop + (hgAnchor.y - hgPivot.y) * scale;
    ctx.drawImage(hgImg, gx, gy, hgImg.width * scale, hgImg.height * scale);
    muzzles.push({ x: gx + hgImg.width * scale, y: gy + (hgImg.height * scale) / 2 });
  }

  // 2. Основное орудие башни
  if (gImg && tImg && eq.gun) {
    const gAnchor = eq.turret.art?.gunAnchor || { x: tImg.width - 4, y: Math.floor(tImg.height / 2) };
    const gPivot = eq.gun.art?.mountPivot || { x: 6, y: Math.floor(gImg.height / 2) };
    const gx = tLeft + (gAnchor.x - gPivot.x) * scale;
    const gy = tTop + (gAnchor.y - gPivot.y) * scale;
    ctx.drawImage(gImg, gx, gy, gImg.width * scale, gImg.height * scale);
    muzzles.push({ x: gx + gImg.width * scale, y: gy + (gImg.height * scale) / 2 });
  }

  // 3. Корпус
  if (hImg) ctx.drawImage(hImg, hLeft, hTop, hImg.width * scale, hImg.height * scale);

  // 4. Ходовая (блюрится при движении)
  ctx.restore();
  if (chImg) {
    ctx.save();
    if (moveAnim) {
      const blurPart = `blur(${Math.max(1.5, 2.5 * scale)}px)`;
      ctx.filter = enemyArmorFilter !== 'none' ? `${enemyArmorFilter} ${blurPart}` : blurPart;

      ctx.globalAlpha = 0.45;
      ctx.drawImage(chImg, chLeft + recoilX * 0.45 - 6 * scale, chTop, chImg.width * scale, chImg.height * scale);
      ctx.globalAlpha = 1;
    } else {
      ctx.filter = enemyArmorFilter;
    }
    ctx.drawImage(chImg, chLeft + recoilX * 0.45, chTop, chImg.width * scale, chImg.height * scale);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(recoilX, 0);
  ctx.rotate(recoilPitch + movePitch);
  if (moveSkewX !== 0) {
    ctx.transform(1, 0, moveSkewX, 1, 0, 0);
  }


  // 5. Обвес и малые башни на корпусе
  if (hImg && Array.isArray(eq.hullExternal)) {
    const hSlots = eq.hull.art?.externalSlots || [];
    eq.hullExternal.forEach((extMod, idx) => {
      const resolvedMod = typeof extMod === 'string' && typeof getCraftedModuleByUid === 'function'
        ? getCraftedModuleByUid(extMod)
        : extMod;
      const extImg = getBattleModImg(resolvedMod);
      if (!extImg || !resolvedMod) return;
      const slotPos = hSlots[idx] || { x: Math.floor(hImg.width / 2), y: Math.floor(hImg.height / 2) };

      if (resolvedMod.category === 'turret') {
        const subPivot = resolvedMod.art?.bottomPivot || { x: Math.floor(extImg.width / 2), y: extImg.height };
        const subLeft = hLeft + (slotPos.x - subPivot.x) * scale;
        const subTop = hTop + (slotPos.y - subPivot.y) * scale;

        const subKey = resolvedMod._tempUid || resolvedMod.uid;
        const rawSubGun = eq.subTurretGuns?.[subKey];
        const subGunMod = typeof rawSubGun === 'string' && typeof getCraftedModuleByUid === 'function'
          ? getCraftedModuleByUid(rawSubGun)
          : rawSubGun;
        const subGunImg = getBattleModImg(subGunMod);
        if (subGunImg && subGunMod) {
          const sgAnchor = resolvedMod.art?.gunAnchor || { x: extImg.width - 2, y: Math.floor(extImg.height / 2) };
          const sgPivot = subGunMod.art?.mountPivot || { x: 4, y: Math.floor(subGunImg.height / 2) };
          const sgx = subLeft + (sgAnchor.x - sgPivot.x) * scale;
          const sgy = subTop + (sgAnchor.y - sgPivot.y) * scale;
          ctx.drawImage(subGunImg, sgx, sgy, subGunImg.width * scale, subGunImg.height * scale);
          muzzles.push({ x: sgx + subGunImg.width * scale, y: sgy + (subGunImg.height * scale) / 2 });
        }
        ctx.drawImage(extImg, subLeft, subTop, extImg.width * scale, extImg.height * scale);
      } else {
        const extPivot = resolvedMod.art?.mountPivot || { x: Math.floor(extImg.width / 2), y: Math.floor(extImg.height / 2) };
        ctx.drawImage(extImg, hLeft + (slotPos.x - extPivot.x) * scale, hTop + (slotPos.y - extPivot.y) * scale, extImg.width * scale, extImg.height * scale);
      }
    });
  }

  // 6. Основная башня
  if (tImg) {
    ctx.drawImage(tImg, tLeft, tTop, tImg.width * scale, tImg.height * scale);

    // 7. Обвес и малые башни на основной башне
    if (Array.isArray(eq.turretExternal)) {
      const tSlots = eq.turret.art?.externalSlots || [];
      eq.turretExternal.forEach((extMod, idx) => {
        const resolvedMod = typeof extMod === 'string' && typeof getCraftedModuleByUid === 'function'
          ? getCraftedModuleByUid(extMod)
          : extMod;
        const extImg = getBattleModImg(resolvedMod);
        if (!extImg || !resolvedMod) return;
        const slotPos = tSlots[idx] || { x: Math.floor(tImg.width / 2), y: 2 };

        if (resolvedMod.category === 'turret') {
          const subPivot = resolvedMod.art?.bottomPivot || { x: Math.floor(extImg.width / 2), y: extImg.height };
          const subLeft = tLeft + (slotPos.x - subPivot.x) * scale;
          const subTop = tTop + (slotPos.y - subPivot.y) * scale;

          const subKey = resolvedMod._tempUid || resolvedMod.uid;
          const rawSubGun = eq.subTurretGuns?.[subKey];
          const subGunMod = typeof rawSubGun === 'string' && typeof getCraftedModuleByUid === 'function'
            ? getCraftedModuleByUid(rawSubGun)
            : rawSubGun;
          const subGunImg = getBattleModImg(subGunMod);
          if (subGunImg && subGunMod) {
            const sgAnchor = resolvedMod.art?.gunAnchor || { x: extImg.width - 2, y: Math.floor(extImg.height / 2) };
            const sgPivot = subGunMod.art?.mountPivot || { x: 4, y: Math.floor(subGunImg.height / 2) };
            const sgx = subLeft + (sgAnchor.x - sgPivot.x) * scale;
            const sgy = subTop + (sgAnchor.y - sgPivot.y) * scale;
            ctx.drawImage(subGunImg, sgx, sgy, subGunImg.width * scale, subGunImg.height * scale);
            muzzles.push({ x: sgx + subGunImg.width * scale, y: sgy + (subGunImg.height * scale) / 2 });
          }
          ctx.drawImage(extImg, subLeft, subTop, extImg.width * scale, extImg.height * scale);
        } else {
          const extPivot = resolvedMod.art?.mountPivot || { x: Math.floor(extImg.width / 2), y: Math.floor(extImg.height / 2) };
          ctx.drawImage(extImg, tLeft + (slotPos.x - extPivot.x) * scale, tTop + (slotPos.y - extPivot.y) * scale, extImg.width * scale, extImg.height * scale);
        }
      });
    }

    // 8. Глаз на крыше башни (в оригинальном красном цвете)
    ctx.filter = 'none';

    if (eyeImg && eq.turret.art?.brainAnchor) {
      const frameW = Math.floor(eyeImg.width / eyeCfg.frameCount);
      const frameH = eyeImg.height;
      const bAnchor = eq.turret.art.brainAnchor;
      const bPivot = eyeCfg.pivot;
      const eyeScale = scale * 1.1;

      const eLeft = tLeft + bAnchor.x * scale - bPivot.x * eyeScale;
      const eTop = tTop + bAnchor.y * scale - bPivot.y * eyeScale;
      const frameIdx = typeof eyeFrameIndex === 'number' ? eyeFrameIndex : 0;

      ctx.drawImage(
        eyeImg,
        frameIdx * frameW, 0, frameW, frameH,
        eLeft, eTop, frameW * eyeScale, frameH * eyeScale
      );
    }
  }

  // 9. Спрайт вспышки выстрела (fx_shot_80.png) на дульном срезе стреляющих пушек
  if (shotAnim && shotImg && muzzles.length > 0) {
    const fw = Math.floor(shotImg.width / SHOT_FX_SPRITE.frameCount);
    const fh = shotImg.height;
    const drawW = fw * scale * 1.15;
    const drawH = fh * scale * 1.15;

    muzzles.forEach(mz => {
      ctx.drawImage(
        shotImg,
        shotAnim.frameIdx * fw, 0, fw, fh,
        mz.x - 4 * scale, mz.y - drawH / 2, drawW, drawH
      );
    });
  }

  ctx.restore();
  ctx.restore();

  const hullH = hImg ? hImg.height : 45;
  const aimY = groundY - (chH * 0.5 + hullH * 0.5) * scale;

  // 10. Эффект попадания (fx_hit_block.png или fx_hit_hit.png) на броне цели
  if (hitAnim && hitImg) {
    const fw = Math.floor(hitImg.width / hitAnim.cfg.frameCount);
    const fh = hitImg.height;
    const drawW = fw * scale * 3;
    const drawH = fh * scale * 3;
    const hx = centerX + hitAnim.offsetX * scale - drawW / 2;
    const hy = aimY + hitAnim.offsetY * scale - drawH / 2;

    ctx.drawImage(
      hitImg,
      hitAnim.frameIdx * fw, 0, fw, fh,
      hx, hy, drawW, drawH
    );
  }



  if (isSelectedTarget) {
    ctx.save();
    ctx.strokeStyle = '#e63946';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(centerX, aimY, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(centerX, aimY, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(centerX - 30, aimY);
    ctx.lineTo(centerX + 30, aimY);
    ctx.moveTo(centerX, aimY - 30);
    ctx.lineTo(centerX, aimY + 30);
    ctx.stroke();
    ctx.restore();
  }

  return { centerX, aimY, radius: Math.max(42, (chW * scale) * 0.5) };
}

let lastEnemyHitboxes = Array.of();

document.addEventListener('DOMContentLoaded', () => {

  const bind = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', fn);
  };
  bind('btlEffInfoClose', () => {
    const modal = document.getElementById('btlEffectInfoModal');
    if (modal) modal.classList.add('hidden');
  });
  bind('btlBtnFire', handlePrimaryFireOrReloadClick);

  bind('btlBtnMove', playerMoveCloser);
  bind('btlBtnMoveBack', playerMoveFurther);

  bind('btlBtnSkills', toggleBattleRationsPopup);
  bind('btlBtnEndTurn', () => {
    if (!battleState) return;
    if (battleState.pendingResult) {
      finishTankBattle(battleState.pendingResult);
    } else {
      endPlayerBattleTurn();
    }
  });

  bind('btlBtnRetreat', handleBattleRetreat);

  bind('btlToggleActionsBtn', () => {
    const drawer = document.getElementById('btlActionsDrawer');
    const btn = document.getElementById('btlToggleActionsBtn');
    if (!drawer || !btn) return;
    drawer.classList.toggle('collapsed');
    btn.textContent = drawer.classList.contains('collapsed') ? '◀' : '▶';
  });

  bind('btlToggleLogBtn', () => {
    const drawer = document.getElementById('btlLogDrawer');
    const btn = document.getElementById('btlToggleLogBtn');
    if (!drawer || !btn) return;
    drawer.classList.toggle('collapsed');
    btn.textContent = drawer.classList.contains('collapsed') ? '▶' : '◀';
  });
  bind('btlPlayerInfoBtn', () => openBattleTankStatsModal('player'));
  bind('btlEnemyInfoBtn', () => openBattleTankStatsModal('enemy'));

  const enemyCanvasEl = document.getElementById('btlEnemyCanvas');
  if (enemyCanvasEl) {
    enemyCanvasEl.addEventListener('click', (e) => {
      if (!battleState || !battleState.active) return;
      const rect = enemyCanvasEl.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;

      for (let i = lastEnemyHitboxes.length - 1; i >= 0; i--) {
        const hb = lastEnemyHitboxes[i];
        if (Math.hypot(clickX - hb.cx, clickY - hb.cy) <= hb.r) {
          battleState.selectedEnemyIdx = hb.idx;
          renderBattleUI();
          return;
        }
      }

      const aliveIndices = battleState.enemies
        .map((en, i) => (en.alive ? i : -1))
        .filter(i => i !== -1);
      if (aliveIndices.length <= 1) return;
      const curPos = aliveIndices.indexOf(battleState.selectedEnemyIdx);
      battleState.selectedEnemyIdx = aliveIndices[(curPos + 1) % aliveIndices.length];
      renderBattleUI();
    });
  }
});
function drawBattleWreckOnly(ctx, centerX, groundY, scale, flipX) {
  const wreckImg = getBattleSpriteImg(WRECK_SPRITE_URL);
  if (!wreckImg) return;
  const ww = wreckImg.width * scale * 1.1;
  const wh = wreckImg.height * scale * 1.1;
  ctx.save();
  ctx.translate(centerX, groundY);
  if (flipX) ctx.scale(-1, 1);
  ctx.drawImage(wreckImg, -ww / 2, -wh, ww, wh);
  ctx.restore();
}

function drawBattleDestrOverlay(ctx, centerX, groundY, scale, destrAnim) {
  const destrImg = destrAnim ? getBattleSpriteImg(DESTR_FX_SPRITE.url) : null;
  if (!destrImg) return;
  const fw = Math.floor(destrImg.width / DESTR_FX_SPRITE.frameCount);
  const fh = destrImg.height;
  // Размер взрыва в 2 раза крупнее (5.6 вместо 2.8)
  const dw = fw * scale * 5.6;
  const dh = fh * scale * 5.6;
  ctx.drawImage(
    destrImg,
    destrAnim.frameIdx * fw, 0, fw, fh,
    centerX - dw / 2, groundY - dh * 0.72, dw, dh
  );
}

function renderBattleCanvases() {
  if (!battleState) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  // 1. Холст игрока
  const pCanvas = document.getElementById('btlPlayerCanvas');
  if (pCanvas) {
    const w = Math.round((pCanvas.clientWidth || 360) * dpr);
    const h = Math.round((pCanvas.clientHeight || 220) * dpr);
    if (pCanvas.width !== w) pCanvas.width = w;
    if (pCanvas.height !== h) pCanvas.height = h;

    const ctx = pCanvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    const scale = 0.58 * dpr;
    const pX = Math.round(w * 0.34);
    const pY = Math.round(h * 0.80);

    const pEq = {
      ...(battleState.player.stats?.equipped || {}),
      hullGun: typeof getCraftedModuleByUid === 'function' ? getCraftedModuleByUid(gameState.tank?.hullGun) : null,
      hullExternal: gameState.tank?.hullExternal || Array.of(),
      turretExternal: gameState.tank?.turretExternal || Array.of(),
      subTurretGuns: gameState.tank?.subTurretGuns || {}
    };
    const hasBrain = Boolean(pEq.brainCase);
    const pDead = battleState.player.hp <= 0;
    const pDestr = getDestrAnimProgress('player');

    // До середины взрыва (t < 0.5) виден ещё танк, с середины (t >= 0.5) — обломки fx_trash.png
    if (pDead && (!pDestr || pDestr.t >= 0.5)) {
      drawBattleWreckOnly(ctx, pX, pY, scale, false);
    } else {
      drawBattleTankUnit(
        ctx, pEq,
        pX, pY,
        scale, false, false,
        hasBrain ? 'player' : null,
        getShotAnimProgress('player'),
        getHitAnimProgress('player'),
        getMoveAnimProgress('player')
      );
    }
    drawBattleFloatingTextsForSide(ctx, 'player', dpr, () => ({
      x: pX,
      y: pY - Math.round(52 * scale)
    }));

    if (pDestr) {
      drawBattleDestrOverlay(ctx, pX, pY, scale, pDestr);
    }
  }

  // 2. Холст противников
  const eCanvas = document.getElementById('btlEnemyCanvas');
  if (eCanvas) {
    const w = Math.round((eCanvas.clientWidth || 360) * dpr);
    const h = Math.round((eCanvas.clientHeight || 220) * dpr);
    if (eCanvas.width !== w) eCanvas.width = w;
    if (eCanvas.height !== h) eCanvas.height = h;

    const ctx = eCanvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    lastEnemyHitboxes = Array.of();

    const formations = {
      1: [{ x: 0.62, y: 0.82, s: 0.58 }],
      2: [
        { x: 0.32, y: 0.72, s: 0.48 },
        { x: 0.74, y: 0.86, s: 0.58 }
      ],
      3: [
        { x: 0.24, y: 0.68, s: 0.44 },
        { x: 0.54, y: 0.77, s: 0.51 },
        { x: 0.80, y: 0.88, s: 0.58 }
      ]
    };

    const totalCount = battleState.enemies.length;
    const slots = formations[totalCount] || formations[1];

    battleState.enemies.forEach((en, idx) => {
      const pos = slots[idx] || slots[slots.length - 1];
      const ex = Math.round(w * pos.x);
      const ey = Math.round(h * pos.y);
      const eScale = pos.s * dpr;
      const eDestr = getDestrAnimProgress('enemy', idx);

      if (!en.alive && (!eDestr || eDestr.t >= 0.5)) {
        drawBattleWreckOnly(ctx, ex, ey, eScale, true);
      } else {
        const hit = drawBattleTankUnit(
          ctx,
          en.equipped,
          ex, ey,
          eScale,
          true,
          en.alive && idx === battleState.selectedEnemyIdx,
          en.personality?.id || 'reckless',
          getShotAnimProgress('enemy', idx),
          getHitAnimProgress('enemy', idx),
          getMoveAnimProgress('enemy', idx)
        );
        if (hit && en.alive) {
          lastEnemyHitboxes.push({ idx, cx: hit.centerX / dpr, cy: hit.aimY / dpr, r: hit.radius / dpr });
        }
      }

      if (eDestr) {
        drawBattleDestrOverlay(ctx, ex, ey, eScale, eDestr);
      }
      
    });
    drawBattleFloatingTextsForSide(ctx, 'enemy', dpr, (enIdx) => {
      const pos = slots[enIdx] || slots[0];
      if (!pos) return null;
      return {
        x: Math.round(w * pos.x),
        y: Math.round(h * pos.y) - Math.round(48 * pos.s * dpr)
      };
    });

  }
}
