const BLUEPRINTS_DB = {
  bp_chassis_t34obr41k: {
    id: 'bp_chassis_t34obr41k',
    moduleId: 'mod_chassis_t34obr41k',
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
  bp_hull_t34obr41k: {
    id: 'bp_hull_t34obr41k',
    moduleId: 'mod_hull_t34obr41k',
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
  bp_turret_t34obr40k: {
    id: 'bp_turret_t34obr40k',
    moduleId: 'mod_turret_t34obr40k',
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
  bp_gun_76_l11: {
    id: 'bp_gun_76_l11',
    moduleId: 'mod_gun_76_l11',
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
  bp_eng_b234: {
    id: 'bp_eng_b234',
    moduleId: 'mod_eng_b234',
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
  bp_battery_lead: {
    id: 'bp_battery_lead',
    moduleId: 'mod_battery_lead',
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
  bp_braincase_mk1: {
    id: 'bp_braincase_mk1',
    moduleId: 'mod_braincase_mk1',
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 100; }
  },
  bp_ext_wood_box: { 
    id: 'bp_ext_wood_box', 
    moduleId: 'ext_wood_box', 
    dropWeight: 100, // Самый частый
    get price() { return TANK_MODULES_DB[this.moduleId]?.price || 90; } }
};
