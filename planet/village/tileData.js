export const TILE_TYPES = {
  GRASS: 'grass',
  WATER: 'water',
  DIRT:  'dirt',
  ICE:   'ice',
};

export const TILE_COLORS = {
  grass: { top: '#8b6e4e', left: '#5c3a28', right: '#7a5238', stroke: '#3e2215' }, // kara
  water: { top: '#5aa8e0', left: '#2a6eb5', right: '#3a8fd0', stroke: '#1a4a80' }, // deniz
  dirt:  { top: '#d4aa70', left: '#a07840', right: '#c09050', stroke: '#6a5030' }, // çöl
  ice:   { top: '#ddeeff', left: '#a8c8e8', right: '#c0d8f0', stroke: '#8090a0' }, // kutup
};

export const STRUCTURES = {
  OIL_WELL:     'oil_well',
  WIND_TURBINE: 'wind_turbine',
  DAM:          'dam',
  REFINERY:     'refinery',
  THERMAL:      'thermal',
};

export const STRUCTURE_LABELS = {
  oil_well:     'Petrol Kuyusu',
  wind_turbine: 'Rüzgar Türbini',
  dam:          'Baraj',
  refinery:     'Rafineri',
  thermal:      'Termik Santral',
};

export const STRUCTURE_ICONS = {
  oil_well:     '🛢️',
  wind_turbine: '💨',
  dam:          '🌊',
  refinery:     '🏭',
  thermal:      '⚡',
};

// Maximum number of each structure that can be built
export const STRUCTURE_MAX = {
  oil_well:     5,
  wind_turbine: 3,
  dam:          4,
  refinery:     2,
  thermal:      2,
};

export const STRUCTURE_COSTS = {
  oil_well:     { iron: 50,  copper: 20             },
  wind_turbine: { gold: 30,  copper: 40             },
  dam:          { gold: 20,  aluminum: 30           },
  refinery:     { iron: 80,  coal: 40,  copper: 30  },
  thermal:      { coal: 80,  iron: 60,  stone: 100  },
};
