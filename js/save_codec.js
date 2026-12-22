const SaveCodec = (() => {
  const RARITY_LIST = ['trash', 'common', 'rare', 'epic', 'legendary', 'unique'];
  const ROOM_LIST = [
    'power_plant', 'storage', 'server_room', 'oil_rig',
    'enricher', 'canteen', 'y_collider'
  ];

  function getModIds() {
    return typeof TANK_MODULES_DB !== 'undefined' ? Object.keys(TANK_MODULES_DB) : [];
  }

  function getBpIds() {
    return typeof BLUEPRINTS_DB !== 'undefined' ? Object.keys(BLUEPRINTS_DB) : [];
  }

  function getPicIds() {
    return typeof DRAWINGS_DB !== 'undefined' ? Object.keys(DRAWINGS_DB) : [];
  }

  function bytesToBase64(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin);
  }

  function base64ToBytes(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }

  // 1. Упаковка объекта gameState в компактный массив/словарь с короткими ключами
  function packState(st) {
    const modIds = getModIds();
    const bpIds = getBpIds();
    const picIds = getPicIds();

    const r = st.resources || {};
    const sk = st.skills || {};
    const it = st.items || {};
    const cr = st.crates || {};
    const rt = st.rations || {};
    const t = st.tank || {};

    // Упаковка инвентаря craftedItems: [uid, modIdx_or_str, rarityIdx, raids]
    const packedCrafted = (Array.isArray(st.craftedItems) ? st.craftedItems : []).map(entry => {
      if (!entry || typeof entry !== 'object') return entry;
      const mIdx = modIds.indexOf(entry.id);
      const rIdx = RARITY_LIST.indexOf(entry.rarity || 'common');
      const row = [
        entry.uid,
        mIdx !== -1 ? mIdx : entry.id,
        rIdx !== -1 ? rIdx : 1
      ];
      if (entry.raids !== undefined) {
        row.push(Number(entry.raids));
      }
      return row;
    });

    // Упаковка бункера: 0 для пустого, либо [roomIdx_or_str, level, lastCollect]
    const packedBunker = (Array.isArray(st.bunker) ? st.bunker : []).map(slot => {
      if (!slot) return 0;
      const rmIdx = ROOM_LIST.indexOf(slot.type);
      return [
        rmIdx !== -1 ? rmIdx : slot.type,
        slot.level || 1,
        slot.lastCollect || 0
      ];
    });

    // Упаковка чертежей и раскрасок по индексам
    const packedBps = (Array.isArray(st.unlockedBlueprints) ? st.unlockedBlueprints : []).map(id => {
      const idx = bpIds.indexOf(id);
      return idx !== -1 ? idx : id;
    });

    const packedPics = (Array.isArray(st.unlockedPictures) ? st.unlockedPictures : []).map(id => {
      const idx = picIds.indexOf(id);
      return idx !== -1 ? idx : id;
    });

    // Фильтруем только ненулевые предметы на складе
    const nonZeroItems = {};
    Object.entries(it).forEach(([k, v]) => {
      if (Number(v) > 0) nonZeroItems[k] = Number(v);
    });

    const compact = {
      l: Number(st.level) || 1,
      x: Number(st.xp) || 0,
      rc: Number(st.raidCount) || 0,
      ad: Number(st.lastAdTime) || 0,
      ls: Number(st.lastSaveTime) || Date.now(),
      r: [
        Number(r.credits) || 0,
        Number(r.fuel) || 0,
        Number(r.isotope) || 0
      ],
      s: [
        Number(sk.intelligence) || 1,
        Number(sk.charisma) || 1,
        Number(sk.luck) || 1
      ],
      i: nonZeroItems,
      c: [1, 2, 3, 4, 5].map(tier => Number(cr[tier]) || 0),
      d: Number(st.docs?.techDoc) || 0,
      rt: [
        Number(rt.rusk) || 0,
        Number(rt.ration) || 0,
        Number(rt.potato) || 0,
        Number(rt.choco) || 0
      ],
      ci: packedCrafted,
      ub: packedBps,
      up: packedPics,
      col: Array.isArray(st.collection) ? st.collection : [],
      ach: Array.isArray(st.achievements) ? st.achievements : [],
      pk: st.perks && typeof st.perks === 'object' ? st.perks : {},
      b: packedBunker,
      t: {
        ch: t.chassis || null,
        hu: t.hull || null,
        hg: t.hullGun || null,
        tu: t.turret || null,
        gu: t.gun || null,
        en: t.engine || null,
        ba: t.battery || null,
        br: t.brainCase || null,
        he: Array.isArray(t.hullExternal) ? t.hullExternal : [],
        te: Array.isArray(t.turretExternal) ? t.turretExternal : [],
        sg: t.subTurretGuns && typeof t.subTurretGuns === 'object' ? t.subTurretGuns : {},
        ar: Array.isArray(t.artifacts) ? t.artifacts : []
      },
      ex: st.activeExpedition || null
    };

    return JSON.stringify(compact);
  }

  // 2. Распаковка компактного объекта обратно в структуру gameState
  function unpackState(compact) {
    const modIds = getModIds();
    const bpIds = getBpIds();
    const picIds = getPicIds();

    const rArr = Array.isArray(compact.r) ? compact.r : [];
    const sArr = Array.isArray(compact.s) ? compact.s : [];
    const cArr = Array.isArray(compact.c) ? compact.c : [];
    const rtArr = Array.isArray(compact.rt) ? compact.rt : [];
    const t = compact.t || {};

    const craftedItems = (Array.isArray(compact.ci) ? compact.ci : []).map(row => {
      if (!Array.isArray(row)) return row;
      const [uid, mRef, rRef, raids] = row;
      const modId = typeof mRef === 'number' ? (modIds[mRef] || String(mRef)) : mRef;
      const rarity = typeof rRef === 'number' ? (RARITY_LIST[rRef] || 'common') : (rRef || 'common');
      const obj = { uid, id: modId, rarity };
      if (raids !== undefined) obj.raids = raids;
      return obj;
    });

    const bunker = (Array.isArray(compact.b) ? compact.b : []).map(slot => {
      if (!slot || slot === 0) return null;
      if (Array.isArray(slot)) {
        const [rmRef, level, lastCollect] = slot;
        const type = typeof rmRef === 'number' ? (ROOM_LIST[rmRef] || String(rmRef)) : rmRef;
        return { type, level: level || 1, lastCollect: lastCollect || 0 };
      }
      return slot;
    });

    const unlockedBlueprints = (Array.isArray(compact.ub) ? compact.ub : []).map(ref =>
      typeof ref === 'number' ? (bpIds[ref] || String(ref)) : ref
    );

    const unlockedPictures = (Array.isArray(compact.up) ? compact.up : []).map(ref =>
      typeof ref === 'number' ? (picIds[ref] || String(ref)) : ref
    );

    return {
      level: Number(compact.l) || 1,
      xp: Number(compact.x) || 0,
      raidCount: Number(compact.rc) || 0,
      lastAdTime: Number(compact.ad) || 0,
      lastSaveTime: Number(compact.ls) || 0,
      resources: {
        credits: Number(rArr[0]) || 0,
        fuel: Number(rArr[1]) || 0,
        isotope: Number(rArr[2]) || 0
      },
      skills: {
        intelligence: Number(sArr[0]) || 1,
        charisma: Number(sArr[1]) || 1,
        luck: Number(sArr[2]) || 1
      },
      items: compact.i && typeof compact.i === 'object' ? compact.i : {},
      crates: {
        1: Number(cArr[0]) || 0,
        2: Number(cArr[1]) || 0,
        3: Number(cArr[2]) || 0,
        4: Number(cArr[3]) || 0,
        5: Number(cArr[4]) || 0
      },
      docs: {
        techDoc: Number(compact.d) || 0
      },
      rations: {
        rusk: Number(rtArr[0]) || 0,
        ration: Number(rtArr[1]) || 0,
        potato: Number(rtArr[2]) || 0,
        choco: Number(rtArr[3]) || 0
      },
      craftedItems,
      unlockedBlueprints,
      unlockedPictures,
      collection: Array.isArray(compact.col) ? compact.col : [],
      achievements: Array.isArray(compact.ach) ? compact.ach : [],
      perks: compact.pk && typeof compact.pk === 'object' ? compact.pk : {},
      bunker,
      tank: {
        chassis: t.ch || null,
        hull: t.hu || null,
        hullGun: t.hg || null,
        turret: t.tu || null,
        gun: t.gu || null,
        engine: t.en || null,
        battery: t.ba || null,
        brainCase: t.br || null,
        hullExternal: Array.isArray(t.he) ? t.he : [],
        turretExternal: Array.isArray(t.te) ? t.te : [],
        subTurretGuns: t.sg && typeof t.sg === 'object' ? t.sg : {},
        artifacts: Array.isArray(t.ar) ? t.ar : []
      },
      activeExpedition: compact.ex || null
    };
  }

  // Асинхронное сжатие в строку (v2:<base64> или p1:<packedJson>)
  async function encode(stateObj) {
    const packedJson = packState(stateObj);
    if (typeof CompressionStream !== 'undefined') {
      try {
        const stream = new Blob([packedJson]).stream().pipeThrough(new CompressionStream('deflate-raw'));
        const buf = await new Response(stream).arrayBuffer();
        const b64 = bytesToBase64(new Uint8Array(buf));
        const compressed = 'v2:' + b64;
        // Возвращаем сжатый вариант, если он короче несжатого
        if (compressed.length < packedJson.length + 3) {
          return compressed;
        }
      } catch (e) {}
    }
    return 'p1:' + packedJson;
  }

  // Асинхронная распаковка (поддерживает v2:, p1: и старый чистый JSON)
  async function decode(rawStr) {
    if (!rawStr || typeof rawStr !== 'string') return null;

    if (rawStr.startsWith('v2:') && typeof DecompressionStream !== 'undefined') {
      const b64 = rawStr.slice(3);
      const bytes = base64ToBytes(b64);
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      const jsonStr = await new Response(stream).text();
      return unpackState(JSON.parse(jsonStr));
    }

    if (rawStr.startsWith('p1:')) {
      return unpackState(JSON.parse(rawStr.slice(3)));
    }

    // Старый формат (обычный JSON) — возвращаем как есть для обратной совместимости
    return JSON.parse(rawStr);
  }

  return { encode, decode };
})();
