// Benteng Senja — shared constants: board size, terrain rules, unit classes.
export const COLS = 11;
export const ROWS = 8;

export const TERRAIN = {
  '.': { name: 'Plain',  cost: 1, def: 0, color: '#7fae5a', dark: '#6f9c4d' },
  'F': { name: 'Forest', cost: 2, def: 2, color: '#3e7a44', dark: '#346a3b' },
  'H': { name: 'Hill',   cost: 2, def: 1, color: '#b09a63', dark: '#9d8755' },
  '~': { name: 'River',  cost: 99, def: 0, color: '#3d7ea6', dark: '#356f92' },
  'B': { name: 'Bridge', cost: 1, def: 0, color: '#a9805a', dark: '#94704e' },
  'T': { name: 'Fort',   cost: 1, def: 3, color: '#9a93a8', dark: '#86809a' },
  'R': { name: 'Rocks',  cost: 99, def: 0, color: '#6e6a78', dark: '#5d5968' },
};

// glyph drawn on the unit token, stats per class. range = [min, max] Manhattan.
export const CLASSES = {
  knight: { label: 'Knight', glyph: 'K', hp: 30, atk: 11, def: 4, move: 4, range: [1, 1], color: '#3b82c4' },
  archer: { label: 'Archer', glyph: 'A', hp: 20, atk: 9,  def: 1, move: 4, range: [2, 3], color: '#2ea67c' },
  mage:   { label: 'Mage',   glyph: 'M', hp: 18, atk: 13, def: 0, move: 3, range: [1, 2], color: '#8b5cc7' },
  cleric: { label: 'Cleric', glyph: 'C', hp: 22, atk: 6,  def: 2, move: 4, range: [1, 2], color: '#e0b84f', healer: true },
  brute:  { label: 'Brute',  glyph: 'B', hp: 34, atk: 12, def: 3, move: 3, range: [1, 1], color: '#c4453c' },
  raider: { label: 'Raider', glyph: 'R', hp: 22, atk: 10, def: 1, move: 5, range: [1, 1], color: '#d2691e' },
  hexer:  { label: 'Hexer',  glyph: 'H', hp: 18, atk: 11, def: 0, move: 3, range: [1, 2], color: '#a03d7a' },
  slinger:{ label: 'Slinger',glyph: 'S', hp: 19, atk: 8,  def: 1, move: 4, range: [2, 3], color: '#b5542d' },
  warlord:{ label: 'Warlord',glyph: 'W', hp: 46, atk: 14, def: 5, move: 3, range: [1, 1], color: '#7d1f2b' },
};
