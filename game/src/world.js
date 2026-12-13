// Campaign maps and unit rosters. Terrain chars are defined in config.js.
import { CLASSES } from './config.js';

export const LEVELS = [
  {
    name: 'Chapter 1 · River Crossing',
    objective: 'Defeat every raider. Forests give +2 DEF, hills extend bow range.',
    map: [
      '...F..~..F.',
      '.F....~....',
      '....H.B..F.',
      '..F...~....',
      '.....H~.F..',
      '.F....B....',
      '....F.~..H.',
      '...T..~....',
    ],
    heroes: [
      ['knight', 'Sena', 1, 3], ['archer', 'Laras', 1, 5],
      ['mage', 'Bimo', 0, 4], ['cleric', 'Ayu', 0, 2],
    ],
    foes: [
      ['raider', 'Raider', 8, 2], ['raider', 'Raider', 9, 5],
      ['slinger', 'Slinger', 10, 3], ['brute', 'Brute', 9, 4],
    ],
  },
  {
    name: 'Chapter 2 · Pine Ambush',
    objective: 'Hexers strike from range 2. Use the fort to heal 5 HP each turn.',
    map: [
      '.F.F...F.F.',
      'F..R.F...F.',
      '..F....H...',
      '.F..T...F..',
      '....F..R.F.',
      '.H...F.....',
      '..F..F..F..',
      '.F....H..F.',
    ],
    heroes: [
      ['knight', 'Sena', 1, 4], ['archer', 'Laras', 0, 5],
      ['mage', 'Bimo', 1, 6], ['cleric', 'Ayu', 0, 3],
    ],
    foes: [
      ['raider', 'Raider', 7, 2], ['hexer', 'Hexer', 9, 3],
      ['brute', 'Brute', 8, 5], ['slinger', 'Slinger', 10, 6],
      ['raider', 'Raider', 6, 6], ['hexer', 'Hexer', 10, 1],
    ],
  },
  {
    name: 'Chapter 3 · Duskhold Gate',
    objective: 'Break the Warlord at the gate. Survive — the fort is yours to hold.',
    map: [
      '..F..RRT...',
      '.F....TT.H.',
      '....F.R....',
      '.H....T..F.',
      '..F...R....',
      '.....F..H..',
      '.F....R..F.',
      '...H...T...',
    ],
    heroes: [
      ['knight', 'Sena', 1, 3], ['archer', 'Laras', 1, 5],
      ['mage', 'Bimo', 0, 4], ['cleric', 'Ayu', 0, 2],
    ],
    foes: [
      ['brute', 'Brute', 7, 2], ['hexer', 'Hexer', 9, 1],
      ['warlord', 'Warlord Bram', 8, 3], ['slinger', 'Slinger', 10, 4],
      ['raider', 'Raider', 7, 5], ['brute', 'Brute', 8, 6],
      ['hexer', 'Hexer', 9, 6],
    ],
  },
];

let nextId = 1;
export function makeUnit(cls, name, x, y, side) {
  const c = CLASSES[cls];
  return {
    id: nextId++, cls, name, x, y, side,
    hp: c.hp, maxHp: c.hp, atk: c.atk, def: c.def,
    move: c.move, range: c.range.slice(), acted: false, moved: false,
  };
}

export function loadLevel(index) {
  const lv = LEVELS[index];
  const units = [];
  for (const [cls, name, x, y] of lv.heroes) units.push(makeUnit(cls, name, x, y, 'player'));
  for (const [cls, name, x, y] of lv.foes) units.push(makeUnit(cls, name, x, y, 'enemy'));
  return { level: lv, map: lv.map.map((row) => row.split('')), units };
}
