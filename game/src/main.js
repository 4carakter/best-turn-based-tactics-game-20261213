// Benteng Senja — game state machine: title, player phase, enemy AI phase,
// chapter victory / defeat, campaign flow. Input: mouse, touch, keyboard.
import { COLS, ROWS, CLASSES } from './config.js';
import { LEVELS, loadLevel } from './world.js';
import { key, unitAt, reachableTiles, targetsFrom, forecastDamage, planEnemyMove } from './tactics.js';
import { computeLayout, drawGame } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { makeRng, seedFromUrl } from './random.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const rng = makeRng(seedFromUrl());

const state = {
  screen: 'title', levelIndex: 0, level: LEVELS[0], map: [], units: [],
  turn: 1, phase: 'player', selected: null, reachable: null, targets: [],
  hoverUnit: null, cursor: { x: 1, y: 3 }, log: [], floaters: [],
  banner: null, buttons: [], muted: false, busy: false, kills: 0,
};

function announce(text) { statusEl.textContent = text; }
function log(text) { state.log.push(text); announce(text); }
function floater(x, y, text, color) { state.floaters.push({ x, y, text, color, age: 0 }); }

function startLevel(index) {
  const loaded = loadLevel(index);
  state.levelIndex = index;
  state.level = loaded.level;
  state.map = loaded.map;
  state.units = loaded.units;
  state.turn = 1;
  state.phase = 'player';
  state.selected = null; state.reachable = null; state.targets = [];
  state.floaters = []; state.busy = false;
  state.screen = 'play';
  state.banner = { title: loaded.level.name.split('·')[1]?.trim() || 'Battle', sub: loaded.level.objective };
  state.log = [];
  log(loaded.level.name + ' — your move, commander.');
  setTimeout(() => { if (state.screen === 'play') state.banner = null; }, 2200);
}

function heroesAlive() { return state.units.some((u) => u.side === 'player' && u.hp > 0); }
function foesAlive() { return state.units.some((u) => u.side === 'enemy' && u.hp > 0); }

function checkEnd() {
  if (!foesAlive()) {
    if (state.levelIndex + 1 < LEVELS.length) {
      state.screen = 'chapter-clear';
      sfx.win();
      log('Chapter clear!');
    } else {
      state.screen = 'victory';
      sfx.win();
      log('Duskhold is safe. Victory!');
    }
    return true;
  }
  if (!heroesAlive()) {
    state.screen = 'defeat';
    sfx.lose();
    log('The heroes have fallen…');
    return true;
  }
  return false;
}

function selectUnit(unit) {
  state.selected = unit;
  state.cursor = { x: unit.x, y: unit.y };
  if (unit.side === 'player' && !unit.acted && !unit.moved) {
    state.reachable = reachableTiles(state, unit);
    state.targets = targetsFrom(state, unit, unit.x, unit.y);
  } else if (unit.side === 'player' && !unit.acted && unit.moved) {
    state.reachable = null;
    state.targets = targetsFrom(state, unit, unit.x, unit.y);
  } else {
    state.reachable = null;
    state.targets = [];
  }
  sfx.select();
}

function clearSelection() {
  state.selected = null; state.reachable = null; state.targets = [];
}

function strike(attacker, defender) {
  const healer = CLASSES[attacker.cls].healer && defender.side === attacker.side;
  if (healer) {
    const amount = Math.min(12, defender.maxHp - defender.hp);
    defender.hp += amount;
    floater(defender.x, defender.y, '+' + amount, '#57d977');
    log(`${attacker.name} heals ${defender.name} for ${amount}.`);
    sfx.heal();
    return;
  }
  const variance = Math.floor(rng() * 3); // 0..2 bonus damage
  const dmg = forecastDamage(state, attacker, defender) + variance;
  defender.hp = Math.max(0, defender.hp - dmg);
  floater(defender.x, defender.y, '-' + dmg, defender.side === 'enemy' ? '#ffd94d' : '#ff7a6e');
  log(`${attacker.name} hits ${defender.name} for ${dmg}.` + (defender.hp === 0 ? ` ${defender.name} falls!` : ''));
  if (defender.hp === 0 && defender.side === 'enemy') state.kills++;
  if (CLASSES[attacker.cls].range[1] > 1) sfx.shoot(); else sfx.hit();
  // Counterattack if defender survives and attacker is in defender range.
  if (defender.hp > 0) {
    const d = Math.abs(attacker.x - defender.x) + Math.abs(attacker.y - defender.y);
    const [lo, hi] = defender.range;
    if (d >= lo && d <= hi && !CLASSES[defender.cls].healer) {
      const counter = Math.max(1, Math.floor(forecastDamage(state, defender, attacker) / 2));
      attacker.hp = Math.max(0, attacker.hp - counter);
      floater(attacker.x, attacker.y, '-' + counter, '#ffb3ab');
      log(`${defender.name} counters for ${counter}.` + (attacker.hp === 0 ? ` ${attacker.name} falls!` : ''));
      sfx.hurt();
    }
  }
}

function finishUnit(unit) {
  unit.acted = true;
  clearSelection();
  if (checkEnd()) return;
  const pending = state.units.filter((u) => u.side === 'player' && u.hp > 0 && !u.acted);
  if (pending.length === 0 && state.phase === 'player') {
    log('All heroes acted — enemy phase.');
    setTimeout(enemyPhase, 450);
  } else if (pending.length) {
    log(`${pending.length} hero${pending.length > 1 ? 'es' : ''} still to act.`);
  }
}

function enemyPhase() {
  if (state.screen !== 'play') return;
  state.phase = 'enemy';
  clearSelection();
  const foes = state.units.filter((u) => u.side === 'enemy' && u.hp > 0);
  let i = 0;
  const step = () => {
    if (state.screen !== 'play') return;
    if (i >= foes.length) { startPlayerTurn(); return; }
    const foe = foes[i++];
    if (foe.hp <= 0) { step(); return; }
    const plan = planEnemyMove(state, foe);
    foe.x = plan.x; foe.y = plan.y;
    if (plan.targetId) {
      const target = state.units.find((u) => u.id === plan.targetId);
      if (target && target.hp > 0) strike(foe, target);
    } else {
      sfx.move();
    }
    if (checkEnd()) return;
    setTimeout(step, 620);
  };
  setTimeout(step, 350);
}

function startPlayerTurn() {
  state.turn++;
  state.phase = 'player';
  for (const u of state.units) {
    u.acted = false; u.moved = false;
    if (u.hp > 0 && state.map[u.y][u.x] === 'T') {
      const heal = Math.min(5, u.maxHp - u.hp);
      if (heal > 0) { u.hp += heal; floater(u.x, u.y, '+' + heal, '#57d977'); }
    }
  }
  log(`Turn ${state.turn} — your move.`);
  sfx.turn();
}

function endTurn() {
  if (state.phase !== 'player' || state.screen !== 'play') return;
  clearSelection();
  log('You end the turn.');
  enemyPhase();
}

function handleTile(x, y) {
  if (state.screen !== 'play' || state.phase !== 'player' || state.busy) return;
  state.cursor = { x, y };
  const clicked = unitAt(state.units, x, y);
  const sel = state.selected;
  // Attack / heal a highlighted target.
  if (sel && clicked && state.targets.some((t) => t.id === clicked.id)) {
    strike(sel, clicked);
    finishUnit(sel);
    return;
  }
  // Move selected hero onto a blue tile.
  if (sel && sel.side === 'player' && !sel.acted && !sel.moved &&
      state.reachable && state.reachable.has(key(x, y)) && !clicked) {
    sel.x = x; sel.y = y; sel.moved = true;
    sfx.move();
    state.reachable = null;
    state.targets = targetsFrom(state, sel, sel.x, sel.y);
    if (state.targets.length === 0) {
      log(`${sel.name} moves and waits.`);
      finishUnit(sel);
    } else {
      log(`${sel.name} moves — choose a target, or Wait.`);
    }
    return;
  }
  if (clicked) { selectUnit(clicked); return; }
  clearSelection();
}

function tileFromEvent(ev) {
  const rect = canvas.getBoundingClientRect();
  const px = (ev.clientX - rect.left) * (canvas.width / rect.width);
  const py = (ev.clientY - rect.top) * (canvas.height / rect.height);
  const layout = computeLayout(canvas.width, canvas.height);
  for (const b of state.buttons) {
    if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return { button: b.id };
  }
  const x = Math.floor((px - layout.ox) / layout.tile);
  const y = Math.floor((py - layout.oy) / layout.tile);
  if (x >= 0 && y >= 0 && x < COLS && y < ROWS) return { x, y };
  return null;
}

function primaryAction() {
  if (state.screen === 'title') { state.kills = 0; startLevel(0); sfx.turn(); }
  else if (state.screen === 'chapter-clear') startLevel(state.levelIndex + 1);
  else if (state.screen === 'victory' || state.screen === 'defeat') {
    state.screen = 'title';
    const loaded = loadLevel(0);
    state.level = loaded.level; state.map = loaded.map; state.units = loaded.units;
  }
}

canvas.addEventListener('pointerdown', (ev) => {
  ev.preventDefault();
  if (state.screen !== 'play') { primaryAction(); return; }
  const hit = tileFromEvent(ev);
  if (!hit) return;
  if (hit.button === 'end') endTurn();
  else if (hit.button === 'wait') {
    if (state.selected && state.selected.side === 'player' && !state.selected.acted) {
      log(`${state.selected.name} waits.`);
      finishUnit(state.selected);
    }
  } else if (hit.button === 'mute') {
    state.muted = !state.muted;
    setMuted(state.muted);
  } else handleTile(hit.x, hit.y);
});

canvas.addEventListener('pointermove', (ev) => {
  if (state.screen !== 'play') return;
  const hit = tileFromEvent(ev);
  state.hoverUnit = hit && hit.x !== undefined ? unitAt(state.units, hit.x, hit.y) : null;
  if (hit && hit.x !== undefined) state.cursor = { x: hit.x, y: hit.y };
});

window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (state.screen !== 'play') {
    if (k === 'enter' || k === ' ') { ev.preventDefault(); primaryAction(); }
    return;
  }
  const dirs = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0],
                 a: [-1, 0], s: [0, 1], d: [1, 0] };
  if (k === 'x' && state.selected && !state.selected.acted) {
    log(`${state.selected.name} waits.`);
    finishUnit(state.selected);
  } else if (k === 'e') endTurn();
  else if (k === 'm') { state.muted = !state.muted; setMuted(state.muted); }
  else if (k === 'tab') {
    ev.preventDefault();
    const pending = state.units.filter((u) => u.side === 'player' && u.hp > 0 && !u.acted);
    if (pending.length) {
      const idx = state.selected ? pending.findIndex((u) => u.id === state.selected.id) : -1;
      selectUnit(pending[(idx + 1) % pending.length]);
    }
  } else if (k === 'enter' || k === ' ') {
    ev.preventDefault();
    handleTile(state.cursor.x, state.cursor.y);
  } else if (k === 'escape') clearSelection();
  else if (dirs[k]) {
    ev.preventDefault();
    state.cursor = {
      x: Math.min(COLS - 1, Math.max(0, state.cursor.x + dirs[k][0])),
      y: Math.min(ROWS - 1, Math.max(0, state.cursor.y + dirs[k][1])),
    };
    state.hoverUnit = unitAt(state.units, state.cursor.x, state.cursor.y);
  }
});

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

// Title backdrop: chapter 1 board behind the title panel.
{
  const loaded = loadLevel(0);
  state.level = loaded.level; state.map = loaded.map; state.units = loaded.units;
}
applyShot(state, { startLevel, selectUnit, handleTile, strike, finishUnit, log, floater });

let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last);
  last = now;
  for (const f of state.floaters) f.age += dt;
  state.floaters = state.floaters.filter((f) => f.age < 1150);
  const layout = computeLayout(canvas.width, canvas.height);
  drawGame(ctx, state, layout, now);
  if (state.screen !== 'play') drawOverlay(now);
  requestAnimationFrame(frame);
}

function drawOverlay(now) {
  const w = canvas.width, h = canvas.height;
  ctx.fillStyle = 'rgba(10,7,22,0.62)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const cx = (w - Math.min(300, Math.max(210, w * 0.24))) / 2;
  if (state.screen === 'title') {
    ctx.fillStyle = '#ffe9bd';
    ctx.font = '900 64px Georgia, serif';
    ctx.fillText('BENTENG SENJA', cx, h * 0.3);
    ctx.font = '700 22px system-ui, sans-serif'; ctx.fillStyle = '#e8c97a';
    ctx.fillText('— Duskhold Tactics —', cx, h * 0.3 + 48);
    ctx.font = '500 17px system-ui, sans-serif'; ctx.fillStyle = '#e6defc';
    const lines = [
      'Lead Sena, Laras, Bimo and Ayu across three chapters.',
      'Click a hero → blue tiles show movement → red targets to strike.',
      'Forest +2 DEF · Hill +1 bow range · Fort heals · Cleric mends allies.',
      'Keys: arrows/WASD cursor · Enter select · Tab next hero · X wait · E end turn',
    ];
    lines.forEach((line, i) => ctx.fillText(line, cx, h * 0.48 + i * 28));
    pulseButton(cx, h * 0.72, '▶  BEGIN THE CAMPAIGN', now);
  } else if (state.screen === 'chapter-clear') {
    ctx.fillStyle = '#ffe9bd'; ctx.font = '900 52px Georgia, serif';
    ctx.fillText('CHAPTER CLEAR!', cx, h * 0.38);
    ctx.font = '600 19px system-ui, sans-serif'; ctx.fillStyle = '#e6defc';
    ctx.fillText(`${state.level.name} won on turn ${state.turn}.`, cx, h * 0.38 + 52);
    pulseButton(cx, h * 0.6, '▶  NEXT CHAPTER', now);
  } else if (state.screen === 'victory') {
    ctx.fillStyle = '#ffe9bd'; ctx.font = '900 58px Georgia, serif';
    ctx.fillText('DUSKHOLD SAVED!', cx, h * 0.36);
    ctx.font = '600 19px system-ui, sans-serif'; ctx.fillStyle = '#e6defc';
    ctx.fillText(`The Warlord has fallen. ${state.kills} foes defeated across the campaign.`, cx, h * 0.36 + 56);
    pulseButton(cx, h * 0.6, '▶  PLAY AGAIN', now);
  } else if (state.screen === 'defeat') {
    ctx.fillStyle = '#ff9d94'; ctx.font = '900 58px Georgia, serif';
    ctx.fillText('THE FORT HAS FALLEN', cx, h * 0.36);
    ctx.font = '600 19px system-ui, sans-serif'; ctx.fillStyle = '#e6defc';
    ctx.fillText('Dusk swallows the banner… regroup and try a new formation.', cx, h * 0.36 + 56);
    pulseButton(cx, h * 0.6, '▶  TRY AGAIN', now);
  }
}

function pulseButton(cx, cy, label, now) {
  const scale = 1 + Math.sin(now / 300) * 0.03;
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(scale, scale);
  ctx.fillStyle = '#b8862b';
  ctx.beginPath(); ctx.roundRect(-190, -30, 380, 60, 14); ctx.fill();
  ctx.strokeStyle = '#ffe9bd'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(-190, -30, 380, 60, 14); ctx.stroke();
  ctx.fillStyle = '#fff7e0'; ctx.font = '900 21px system-ui, sans-serif';
  ctx.fillText(label, 0, 1);
  ctx.restore();
}

requestAnimationFrame(frame);
