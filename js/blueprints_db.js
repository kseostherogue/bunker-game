const BLUEPRINTS_DB = {
  // --- Ходовые ---
  bp_chassis_mop: {
    id: 'bp_chassis_mop',
    moduleId: 'mod_chassis_mop',
    dropWeight: 100,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 30; }
  },
  bp_chassis_t60: {
    id: 'bp_chassis_t60',
    moduleId: 'mod_chassis_t60',
    dropWeight: 95,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 180; }
  },
  bp_chassis_pz2f: {
    id: 'bp_chassis_pz2f',
    moduleId: 'mod_chassis_pz2f',
    dropWeight: 90,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 190; }
  },
  bp_chassis_bt5: {
    id: 'bp_chassis_bt5',
    moduleId: 'mod_chassis_bt5',
    dropWeight: 90,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 200; }
  },
  bp_chassis_mk1: {
    id: 'bp_chassis_mk1',
    moduleId: 'mod_chassis_mk1',
    dropWeight: 85,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 250; }
  },
  bp_chassis_t34obr41k: {
    id: 'bp_chassis_t34obr41k',
    moduleId: 'mod_chassis_t34obr41k',
    dropWeight: 65,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 600; }
  },

  // --- Корпуса ---
  bp_hull_cis: {
    id: 'bp_hull_cis',
    moduleId: 'mod_hull_cis',
    dropWeight: 100,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 40; }
  },
  bp_hull_cru1: {
    id: 'bp_hull_cru1',
    moduleId: 'mod_hull_cru1',
    dropWeight: 95,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 180; }
  },
  bp_hull_t60: {
    id: 'bp_hull_t60',
    moduleId: 'mod_hull_t60',
    dropWeight: 95,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 200; }
  },
  bp_hull_bt2: {
    id: 'bp_hull_bt2',
    moduleId: 'mod_hull_bt2',
    dropWeight: 85,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 300; }
  },
  bp_hull_pz2: {
    id: 'bp_hull_pz2',
    moduleId: 'mod_hull_pz2',
    dropWeight: 85,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 310; }
  },
  bp_hull_t28: {
    id: 'bp_hull_t28',
    moduleId: 'mod_hull_t28',
    dropWeight: 45,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 1000; }
  },
  bp_hull_t34obr41k: {
    id: 'bp_hull_t34obr41k',
    moduleId: 'mod_hull_t34obr41k',
    dropWeight: 55,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 1000; }
  },

  // --- Башни ---
  bp_turret_cis: {
    id: 'bp_turret_cis',
    moduleId: 'mod_turret_cis',
    dropWeight: 100,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 20; }
  },
  bp_turret_t1e1: {
    id: 'bp_turret_t1e1',
    moduleId: 'mod_turret_t1e1',
    dropWeight: 100,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 90; }
  },
  bp_turret_ms1: {
    id: 'bp_turret_ms1',
    moduleId: 'mod_turret_ms1',
    dropWeight: 100,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
  bp_turret_mk1: {
    id: 'bp_turret_mk1',
    moduleId: 'mod_turret_mk1',
    dropWeight: 95,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 120; }
  },
  bp_turret_t40: {
    id: 'bp_turret_t40',
    moduleId: 'mod_turret_t40',
    dropWeight: 95,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 150; }
  },
  bp_turret_t1: {
    id: 'bp_turret_t1',
    moduleId: 'mod_turret_t1',
    dropWeight: 95,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 150; }
  },
  bp_turret_t60: {
    id: 'bp_turret_t60',
    moduleId: 'mod_turret_t60',
    dropWeight: 90,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 200; }
  },
  bp_turret_bt2: {
    id: 'bp_turret_bt2',
    moduleId: 'mod_turret_bt2',
    dropWeight: 85,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 220; }
  },
  bp_turret_pz2ab: {
    id: 'bp_turret_pz2ab',
    moduleId: 'mod_turret_pz2ab',
    dropWeight: 85,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 240; }
  },
  bp_turret_t34obr40k: {
    id: 'bp_turret_t34obr40k',
    moduleId: 'mod_turret_t34obr40k',
    dropWeight: 65,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 400; }
  },

  // --- Орудия ---
  bp_gun_20: {
    id: 'bp_gun_20',
    moduleId: 'mod_gun_20',
    dropWeight: 100,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 20; }
  },
  bp_gun_37_m1916: {
    id: 'bp_gun_37_m1916',
    moduleId: 'mod_gun_37_m1916',
    dropWeight: 100,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 45; }
  },
  bp_gun_20_tnsh: {
    id: 'bp_gun_20_tnsh',
    moduleId: 'mod_gun_20_tnsh',
    dropWeight: 100,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 50; }
  },
  bp_gun_37_goch: {
    id: 'bp_gun_37_goch',
    moduleId: 'mod_gun_37_goch',
    dropWeight: 100,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 50; }
  },
  bp_gun_37_m1924: {
    id: 'bp_gun_37_m1924',
    moduleId: 'mod_gun_37_m1924',
    dropWeight: 100,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 55; }
  },
  bp_gun_20_kwk38: {
    id: 'bp_gun_20_kwk38',
    moduleId: 'mod_gun_20_kwk38',
    dropWeight: 100,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 60; }
  },
  bp_gun_45_obr32: {
    id: 'bp_gun_45_obr32',
    moduleId: 'mod_gun_45_obr32',
    dropWeight: 95,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 60; }
  },
  bp_gun_37_b3: {
    id: 'bp_gun_37_b3',
    moduleId: 'mod_gun_37_b3',
    dropWeight: 95,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 70; }
  },
  bp_gun_20_2br: {
    id: 'bp_gun_20_2br',
    moduleId: 'mod_gun_20_2br',
    dropWeight: 95,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 75; }
  },
  bp_gun_37_kwk36: {
    id: 'bp_gun_37_kwk36',
    moduleId: 'mod_gun_37_kwk36',
    dropWeight: 90,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
  bp_gun_20_flack38: {
    id: 'bp_gun_20_flack38',
    moduleId: 'mod_gun_20_flack38',
    dropWeight: 90,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 120; }
  },
  bp_gun_40_qf2pdr: {
    id: 'bp_gun_40_qf2pdr',
    moduleId: 'mod_gun_40_qf2pdr',
    dropWeight: 90,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 120; }
  },
  bp_gun_40_pp: {
    id: 'bp_gun_40_pp',
    moduleId: 'mod_gun_40_pp',
    dropWeight: 85,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 125; }
  },
  bp_gun_45_20kb3: {
    id: 'bp_gun_45_20kb3',
    moduleId: 'mod_gun_45_20kb3',
    dropWeight: 85,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 125; }
  },
  bp_gun_76_l11: {
    id: 'bp_gun_76_l11',
    moduleId: 'mod_gun_76_l11',
    dropWeight: 60,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 380; }
  },

  // --- Двигатели и ёмкость мозга ---
  bp_eng_sh: {
    id: 'bp_eng_sh',
    moduleId: 'mod_eng_sh',
    dropWeight: 100,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 50; }
  },
  bp_eng_b234: {
    id: 'bp_eng_b234',
    moduleId: 'mod_eng_b234',
    dropWeight: 55,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 500; }
  },
  bp_braincase_ban: {
    id: 'bp_braincase_ban',
    moduleId: 'mod_braincase_ban',
    dropWeight: 100,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 50; }
  },

  // --- Навесное оборудование ---
  bp_ext_sidor: {
    id: 'bp_ext_sidor',
    moduleId: 'ext_sidor',
    dropWeight: 100,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 10; }
  },
  bp_ext_wood_box: {
    id: 'bp_ext_wood_box',
    moduleId: 'ext_wood_box',
    dropWeight: 100,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 90; }
  },
  bp_ext_wood_box2: {
    id: 'bp_ext_wood_box2',
    moduleId: 'ext_wood_box2',
    dropWeight: 90,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 120; }
  },
  bp_ext_wood_box3: {
    id: 'bp_ext_wood_box3',
    moduleId: 'ext_wood_box3',
    dropWeight: 90,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 120; }
  },
  bp_ext_helm: {
    id: 'bp_ext_helm',
    moduleId: 'ext_helm',
    dropWeight: 85,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 150; }
  },

  // --- Артефакты ---
  bp_art_scb70: {
    id: 'bp_art_scb70',
    moduleId: 'art_scb70',
    dropWeight: 45,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 450; }
  },
  bp_art_zst80: {
    id: 'bp_art_zst80',
    moduleId: 'art_zst80',
    dropWeight: 30,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 650; }
  },
  bp_art_6st80: {
    id: 'bp_art_6st80',
    moduleId: 'art_6st80',
    dropWeight: 18,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 850; }
  }
};
