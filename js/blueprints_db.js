const BLUEPRINTS_DB = {
  // --- Ходовые ---
    bp_chassis_mop: {
    id: 'bp_chassis_mop',
    moduleId: 'mod_chassis_mop',
    dropWeight: 100,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
    bp_hull_cis: {
    id: 'bp_hull_cis',
    moduleId: 'mod_hull_cis',
    dropWeight: 100,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
    bp_turret_cis: {
    id: 'bp_turret_cis',
    moduleId: 'mod_turret_cis',
    dropWeight: 100,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
    bp_gun_20: {
    id: 'bp_gun_20',
    moduleId: 'mod_gun_20',
    dropWeight: 100,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
    bp_eng_sh: {
    id: 'bp_eng_sh',
    moduleId: 'mod_eng_sh',
    dropWeight: 100,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
    bp_battery_scb70: {
    id: 'bp_battery_scb70',
    moduleId: 'mod_battery_scb70',
    dropWeight: 100,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
    bp_braincase_ban: {
    id: 'bp_braincase_ban',
    moduleId: 'mod_braincase_ban',
    dropWeight: 100,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
  bp_chassis_bt5: {
    id: 'bp_chassis_bt5',
    moduleId: 'mod_chassis_bt5',
    dropWeight: 95,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
  bp_chassis_t34obr41k: {
    id: 'bp_chassis_t34obr41k',
    moduleId: 'mod_chassis_t34obr41k',
    dropWeight: 65,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },

  // --- Корпуса ---
  bp_hull_bt2: {
    id: 'bp_hull_bt2',
    moduleId: 'mod_hull_bt2',
    dropWeight: 90,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
  bp_hull_t28: {
    id: 'bp_hull_t28',
    moduleId: 'mod_hull_t28',
    dropWeight: 45,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
  bp_hull_t34obr41k: {
    id: 'bp_hull_t34obr41k',
    moduleId: 'mod_hull_t34obr41k',
    dropWeight: 55,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },

  // --- Башни ---
  bp_turret_ms1: {
    id: 'bp_turret_ms1',
    moduleId: 'mod_turret_ms1',
    dropWeight: 100,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
  bp_turret_bt2: {
    id: 'bp_turret_bt2',
    moduleId: 'mod_turret_bt2',
    dropWeight: 80,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
  bp_turret_t34obr40k: {
    id: 'bp_turret_t34obr40k',
    moduleId: 'mod_turret_t34obr40k',
    dropWeight: 60,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },

  // --- Орудия ---
  bp_gun_37_goch: {
    id: 'bp_gun_37_goch',
    moduleId: 'mod_gun_37_goch',
    dropWeight: 100,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
  bp_gun_45_obr32: {
    id: 'bp_gun_45_obr32',
    moduleId: 'mod_gun_45_obr32',
    dropWeight: 90,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
  bp_gun_37_b3: {
    id: 'bp_gun_37_b3',
    moduleId: 'mod_gun_37_b3',
    dropWeight: 85,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 90; }
  },
  bp_gun_45_20kb3: {
    id: 'bp_gun_45_20kb3',
    moduleId: 'mod_gun_45_20kb3',
    dropWeight: 75,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
  bp_gun_76_l11: {
    id: 'bp_gun_76_l11',
    moduleId: 'mod_gun_76_l11',
    dropWeight: 55,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },

  // --- Внутренние узлы и обвес ---
  bp_eng_b234: {
    id: 'bp_eng_b234',
    moduleId: 'mod_eng_b234',
    dropWeight: 50,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
  bp_battery_lead: {
    id: 'bp_battery_lead',
    moduleId: 'mod_battery_lead',
    dropWeight: 85,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
  bp_braincase_mk1: {
    id: 'bp_braincase_mk1',
    moduleId: 'mod_braincase_mk1',
    dropWeight: 12,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
  bp_ext_wood_box: {
    id: 'bp_ext_wood_box',
    moduleId: 'ext_wood_box',
    dropWeight: 100,
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 90; }
  }
};
