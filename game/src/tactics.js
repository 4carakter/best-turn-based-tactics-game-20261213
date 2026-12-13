// Pure tactics rules: movement flood-fill, attack ranges, damage, enemy AI.
import { COLS, ROWS, TERRAIN, CLASSES } from './config.js';

export const key = (x, y) => x + ',' + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;

export function unitAt(units, x, y) {
  return units.find((u) => u.hp > 0 && u.x === x && u.y === y) || null;
}

// Dijkstra over terrain costs; occupied tiles block, own tile is free.
export function reachableTiles(state, unit) {
  const best = new Map();
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  best.set(key(unit.x, unit.y), 0);
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (cur.cost > best.get(key(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBounds(nx, ny)) continue;
      const occ = unitAt(state.units, nx, ny);
      if (occ && occ.id !== unit.id) continue;
      const step = TERRAIN[state.map[ny][nx]].cost;
      if (step >= 99) continue;
      const total = cur.cost + step;
      if (total > unit.move) continue;
      if (total < (best.get(key(nx, ny)) ?? Infinity)) {
        best.set(key(nx, ny), total);
        queue.push({ x: nx, y: ny, cost: total });
      }
    }
  }
  return best;
}

// Hills give ranged units +1 max range.
export function effectiveRange(state, unit) {
  const [lo, hi] = unit.range;
  const onHill = state.map[unit.y][unit.x] === 'H';
  return [lo, hi + (onHill && hi > 1 ? 1 : 0)];
}

export function targetsFrom(state, unit, x, y) {
  const probe = { ...unit, x, y };
  const [lo, hi] = effectiveRange(state, probe);
  return state.units.filter((u) => {
    if (u.hp <= 0 || u.id === unit.id) return false;
    const d = Math.abs(u.x - x) + Math.abs(u.y - y);
    if (CLASSES[unit.cls].healer && u.side === unit.side) return d >= 1 && d <= hi && u.hp < u.maxHp;
    return u.side !== unit.side && d >= lo && d <= hi;
  });
}

export function forecastDamage(state, attacker, defender) {
  const terrainDef = TERRAIN[state.map[defender.y][defender.x]].def;
  return Math.max(1, attacker.atk - defender.def - terrainDef);
}

// One enemy activation: pick the reachable tile + target with the best trade.
export function planEnemyMove(state, unit) {
  const tiles = reachableTiles(state, unit);
  let best = null;
  for (const k of tiles.keys()) {
    const [x, y] = k.split(',').map(Number);
    for (const target of targetsFrom(state, unit, x, y)) {
      if (target.side === unit.side) continue;
      const dmg = forecastDamage(state, unit, target);
      const kill = dmg >= target.hp ? 100 : 0;
      const score = kill + dmg * 3 - target.hp * 0.1;
      if (!best || score > best.score) best = { x, y, targetId: target.id, score };
    }
  }
  if (best) return best;
  // No attack available: advance toward the nearest living hero.
  const heroes = state.units.filter((u) => u.side === 'player' && u.hp > 0);
  if (!heroes.length) return { x: unit.x, y: unit.y, targetId: null };
  let bestTile = { x: unit.x, y: unit.y }, bestD = Infinity;
  for (const k of tiles.keys()) {
    const [x, y] = k.split(',').map(Number);
    const d = Math.min(...heroes.map((h) => Math.abs(h.x - x) + Math.abs(h.y - y)));
    if (d < bestD) { bestD = d; bestTile = { x, y }; }
  }
  return { ...bestTile, targetId: null };
}
