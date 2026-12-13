// Canvas renderer: dusk battlefield, terrain icons, unit tokens, HUD panels.
import { COLS, ROWS, TERRAIN, CLASSES } from './config.js';
import { key, effectiveRange, forecastDamage } from './tactics.js';

export function computeLayout(w, h) {
  const hudW = Math.min(300, Math.max(210, w * 0.24));
  const boardW = w - hudW;
  const tile = Math.floor(Math.min(boardW / COLS, (h - 64) / ROWS));
  const bw = tile * COLS, bh = tile * ROWS;
  return {
    tile, hudW,
    ox: Math.floor((boardW - bw) / 2), oy: Math.floor((h - bh) / 2) + 18,
    bw, bh, hudX: w - hudW,
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTerrainIcon(ctx, ch, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  if (ch === 'F') {
    ctx.fillStyle = '#274d2c';
    for (const [ox, oy, s] of [[0.3, 0.62, 0.34], [0.62, 0.55, 0.42], [0.46, 0.34, 0.36]]) {
      ctx.beginPath();
      ctx.moveTo(ox * t, (oy - s) * t);
      ctx.lineTo((ox - s * 0.42) * t, oy * t);
      ctx.lineTo((ox + s * 0.42) * t, oy * t);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#5a3d24';
    ctx.fillRect(0.44 * t, 0.6 * t, 0.1 * t, 0.18 * t);
  } else if (ch === 'H') {
    ctx.fillStyle = '#8a744a';
    ctx.beginPath();
    ctx.moveTo(0.12 * t, 0.78 * t); ctx.lineTo(0.5 * t, 0.28 * t); ctx.lineTo(0.88 * t, 0.78 * t);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8e2d0';
    ctx.beginPath();
    ctx.moveTo(0.42 * t, 0.4 * t); ctx.lineTo(0.5 * t, 0.28 * t); ctx.lineTo(0.58 * t, 0.4 * t);
    ctx.closePath(); ctx.fill();
  } else if (ch === '~') {
    ctx.strokeStyle = 'rgba(220,240,255,0.75)';
    ctx.lineWidth = Math.max(2, t * 0.045);
    for (const yy of [0.35, 0.58]) {
      ctx.beginPath();
      ctx.moveTo(0.12 * t, yy * t);
      ctx.quadraticCurveTo(0.35 * t, (yy - 0.12) * t, 0.55 * t, yy * t);
      ctx.quadraticCurveTo(0.72 * t, (yy + 0.1) * t, 0.9 * t, yy * t);
      ctx.stroke();
    }
  } else if (ch === 'B') {
    ctx.fillStyle = '#7c5a38';
    for (let i = 0; i < 4; i++) ctx.fillRect(0.08 * t, (0.18 + i * 0.2) * t, 0.84 * t, 0.11 * t);
  } else if (ch === 'T') {
    ctx.fillStyle = '#6d6782';
    ctx.fillRect(0.2 * t, 0.34 * t, 0.6 * t, 0.48 * t);
    for (let i = 0; i < 3; i++) ctx.fillRect((0.2 + i * 0.22) * t, 0.2 * t, 0.14 * t, 0.18 * t);
    ctx.fillStyle = '#3c3750';
    ctx.fillRect(0.43 * t, 0.58 * t, 0.15 * t, 0.24 * t);
    ctx.fillStyle = '#e0b84f';
    ctx.beginPath();
    ctx.moveTo(0.5 * t, 0.06 * t); ctx.lineTo(0.72 * t, 0.14 * t); ctx.lineTo(0.5 * t, 0.22 * t);
    ctx.closePath(); ctx.fill();
  } else if (ch === 'R') {
    ctx.fillStyle = '#55515f';
    ctx.beginPath();
    ctx.moveTo(0.14 * t, 0.8 * t); ctx.lineTo(0.34 * t, 0.34 * t); ctx.lineTo(0.62 * t, 0.5 * t);
    ctx.lineTo(0.86 * t, 0.8 * t); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawUnit(ctx, state, unit, x, y, t, time) {
  const cls = CLASSES[unit.cls];
  const cx = x + t / 2, cy = y + t / 2;
  const bob = state.screen === 'play' && !unit.acted && unit.side === 'player'
    ? Math.sin(time / 350 + unit.id) * t * 0.02 : 0;
  ctx.save();
  ctx.globalAlpha = unit.acted && unit.side === 'player' ? 0.55 : 1;
  // shadow + token
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(cx, y + t * 0.86, t * 0.3, t * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  const grad = ctx.createRadialGradient(cx - t * 0.12, cy - t * 0.18 + bob, t * 0.08, cx, cy + bob, t * 0.42);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.25, cls.color);
  grad.addColorStop(1, cls.color);
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(cx, cy + bob, t * 0.37, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = Math.max(2, t * 0.055);
  ctx.strokeStyle = unit.side === 'player' ? '#dff2ff' : '#ffd9d4';
  ctx.stroke();
  // class glyph
  ctx.fillStyle = '#fff';
  ctx.font = `900 ${Math.floor(t * 0.4)}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 3;
  ctx.fillText(cls.glyph, cx, cy + bob + 1);
  ctx.shadowBlur = 0;
  // HP bar
  const bw = t * 0.78, bx = cx - bw / 2, by = y + t * 0.88;
  ctx.fillStyle = 'rgba(10,8,20,0.75)';
  roundRect(ctx, bx - 1, by - 1, bw + 2, t * 0.11 + 2, 3); ctx.fill();
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = frac > 0.5 ? '#57d977' : frac > 0.25 ? '#f2c94c' : '#eb5757';
  if (frac > 0) { roundRect(ctx, bx, by, bw * frac, t * 0.11, 3); ctx.fill(); }
  ctx.restore();
}

export function drawGame(ctx, state, layout, time) {
  const { width: w, height: h } = ctx.canvas;
  const { tile: t, ox, oy, bw, bh, hudX, hudW } = layout;
  // dusk sky backdrop
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#241a3f'); sky.addColorStop(0.55, '#3a2653'); sky.addColorStop(1, '#191228');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,214,150,0.9)';
  ctx.beginPath(); ctx.arc(ox + bw * 0.86, 34, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 40; i++) {
    const sx = ((i * 173) % Math.max(1, hudX)), sy = (i * 97) % 90;
    ctx.fillRect(sx, sy, 2, 2);
  }
  // title strip
  ctx.fillStyle = '#ffe9bd';
  ctx.font = '900 26px Georgia, serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('BENTENG SENJA', ox, 30);
  ctx.font = '600 13px system-ui, sans-serif'; ctx.fillStyle = '#cfc3ec';
  ctx.fillText(state.level.name + '   ·   Turn ' + state.turn + '   ·   ' +
    (state.phase === 'player' ? 'Your move' : 'Enemy move'), ox + 235, 31);

  // board frame
  ctx.fillStyle = '#0f0b1e';
  roundRect(ctx, ox - 8, oy - 8, bw + 16, bh + 16, 14); ctx.fill();
  ctx.strokeStyle = '#e0b84f'; ctx.lineWidth = 2;
  roundRect(ctx, ox - 8, oy - 8, bw + 16, bh + 16, 14); ctx.stroke();

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const ch = state.map[y][x];
      const terr = TERRAIN[ch];
      ctx.fillStyle = (x + y) % 2 ? terr.color : terr.dark;
      ctx.fillRect(ox + x * t, oy + y * t, t, t);
      drawTerrainIcon(ctx, ch, ox + x * t, oy + y * t, t);
    }
  }
  // move range overlay
  if (state.reachable) {
    for (const k of state.reachable.keys()) {
      const [x, y] = k.split(',').map(Number);
      ctx.fillStyle = 'rgba(80,180,255,0.42)';
      ctx.fillRect(ox + x * t + 2, oy + y * t + 2, t - 4, t - 4);
      ctx.strokeStyle = 'rgba(210,240,255,0.85)'; ctx.lineWidth = 1.5;
      ctx.strokeRect(ox + x * t + 2.5, oy + y * t + 2.5, t - 5, t - 5);
    }
  }
  // attack targets
  for (const target of state.targets) {
    const pulse = 0.5 + 0.5 * Math.sin(time / 180);
    ctx.strokeStyle = target.side === 'enemy' ? `rgba(255,70,60,${0.65 + pulse * 0.35})` : 'rgba(90,255,150,0.95)';
    ctx.lineWidth = 3.5;
    roundRect(ctx, ox + target.x * t + 3, oy + target.y * t + 3, t - 6, t - 6, 8); ctx.stroke();
    ctx.fillStyle = target.side === 'enemy' ? '#ff463c' : '#39d98a';
    ctx.font = `900 ${Math.floor(t * 0.34)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(target.side === 'enemy' ? '⚔' : '+', ox + target.x * t + t / 2, oy + target.y * t + t * 0.2);
  }
  // cursor + selection
  if (state.cursor) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
    ctx.strokeRect(ox + state.cursor.x * t + 1, oy + state.cursor.y * t + 1, t - 2, t - 2);
  }
  if (state.selected) {
    const u = state.selected;
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(ox + u.x * t + t / 2, oy + u.y * t + t / 2, t * 0.46, 0, Math.PI * 2); ctx.stroke();
  }
  for (const unit of state.units) {
    if (unit.hp > 0) drawUnit(ctx, state, unit, ox + unit.x * t, oy + unit.y * t, t, time);
  }
  // floating combat text
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1100);
    ctx.font = `900 ${Math.floor(t * 0.42)}px system-ui, sans-serif`;
    ctx.fillStyle = f.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 4;
    const fx = ox + f.x * t + t / 2, fy = oy + f.y * t - f.age * 0.035;
    ctx.strokeText(f.text, fx, fy); ctx.fillText(f.text, fx, fy);
  }
  ctx.globalAlpha = 1;

  drawHud(ctx, state, hudX, hudW, h);
  if (state.banner) drawBanner(ctx, state, layout);
}

function drawHud(ctx, state, hudX, hudW, h) {
  ctx.fillStyle = 'rgba(18,13,34,0.92)';
  ctx.fillRect(hudX, 0, hudW, h);
  ctx.strokeStyle = 'rgba(224,184,79,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(hudX, 0); ctx.lineTo(hudX, h); ctx.stroke();
  const x = hudX + 16;
  let y = 26;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9bd'; ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText('Objective', x, y); y += 22;
  ctx.fillStyle = '#d9d2f2'; ctx.font = '500 12.5px system-ui, sans-serif';
  for (const line of wrapText(state.level.objective, 34)) { ctx.fillText(line, x, y); y += 16; }
  y += 8;
  // turn order
  ctx.fillStyle = '#ffe9bd'; ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText('Turn order', x, y); y += 24;
  const order = [...state.units].filter((u) => u.hp > 0)
    .sort((a, b) => (a.side === b.side ? a.id - b.id : a.side === 'player' ? -1 : 1));
  for (const u of order) {
    const cls = CLASSES[u.cls];
    ctx.globalAlpha = u.acted ? 0.45 : 1;
    ctx.fillStyle = cls.color;
    ctx.beginPath(); ctx.arc(x + 10, y, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '900 11px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(cls.glyph, x + 10, y + 0.5);
    ctx.textAlign = 'left'; ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillStyle = u.side === 'player' ? '#bfe3ff' : '#ffc9c2';
    ctx.fillText(`${u.name}  ${u.hp}/${u.maxHp}`, x + 28, y);
    ctx.globalAlpha = 1;
    y += 24;
  }
  y += 6;
  // selected unit card
  const sel = state.selected || state.hoverUnit;
  ctx.fillStyle = '#ffe9bd'; ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText(sel ? sel.name + ' · ' + CLASSES[sel.cls].label : 'Select a unit', x, y); y += 22;
  ctx.fillStyle = '#d9d2f2'; ctx.font = '500 12.5px system-ui, sans-serif';
  if (sel) {
    const [lo, hi] = effectiveRange(state, sel);
    const terr = TERRAIN[state.map[sel.y][sel.x]];
    const lines = [
      `HP ${sel.hp}/${sel.maxHp}   ATK ${sel.atk}   DEF ${sel.def}`,
      `Move ${sel.move}   Range ${lo}-${hi}   on ${terr.name} (+${terr.def} DEF)`,
      sel.side === 'player'
        ? (sel.acted ? 'Already acted this turn.' : 'Click a blue tile to move,')
        : 'Enemy — defeat them all!',
    ];
    if (sel.side === 'player' && !sel.acted) lines.push('then a red target to attack.');
    for (const line of lines) { ctx.fillText(line, x, y); y += 17; }
    // Damage forecast for the first highlighted target.
    const tgt = state.targets.find((u) => u.side === 'enemy');
    if (state.selected && tgt) {
      ctx.fillStyle = '#ffd94d'; ctx.font = '700 12.5px system-ui, sans-serif';
      ctx.fillText(`Forecast vs ${tgt.name}: ${forecastDamage(state, state.selected, tgt)}+ dmg`, x, y);
      y += 17;
    }
  } else {
    for (const line of ['Blue heroes act first.', 'Move, then attack or heal.', 'Forest +2 DEF · Fort heals.']) {
      ctx.fillText(line, x, y); y += 17;
    }
  }
  y += 10;
  // battle log
  ctx.fillStyle = '#ffe9bd'; ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText('Battle log', x, y); y += 22;
  ctx.font = '500 12px system-ui, sans-serif'; ctx.fillStyle = '#bdb2e0';
  for (const line of state.log.slice(-5)) {
    for (const part of wrapText(line, 36)) { ctx.fillText(part, x, y); y += 15; }
  }
  // buttons (rects shared with input via state.buttons)
  const bw2 = hudW - 32;
  const endY = h - 118;
  state.buttons = [
    { id: 'end', x, y: endY, w: bw2, h: 44, label: state.phase === 'player' ? '▶  END TURN  (E)' : 'Enemy moving…' },
    { id: 'wait', x, y: endY + 52, w: (bw2 - 8) / 2, h: 36, label: 'Wait (X)' },
    { id: 'mute', x: x + (bw2 + 8) / 2, y: endY + 52, w: (bw2 - 8) / 2, h: 36, label: state.muted ? 'Sound: off' : 'Sound: on' },
  ];
  for (const b of state.buttons) {
    const active = b.id !== 'end' || state.phase === 'player';
    ctx.fillStyle = b.id === 'end' ? (active ? '#b8862b' : '#5c4a26') : '#2c2150';
    roundRect(ctx, b.x, b.y, b.w, b.h, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(255,233,189,0.65)'; ctx.lineWidth = 1.5;
    roundRect(ctx, b.x, b.y, b.w, b.h, 9); ctx.stroke();
    ctx.fillStyle = '#fff7e0'; ctx.font = '800 14px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2);
    ctx.textAlign = 'left';
  }
}

function wrapText(text, max) {
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const word of words) {
    if ((cur + ' ' + word).trim().length > max) { lines.push(cur.trim()); cur = word; }
    else cur += ' ' + word;
  }
  if (cur.trim()) lines.push(cur.trim());
  return lines;
}

function drawBanner(ctx, state, layout) {
  const cx = layout.ox + layout.bw / 2;
  const cy = layout.oy + layout.bh / 2;
  ctx.fillStyle = 'rgba(12,8,26,0.72)';
  ctx.fillRect(layout.ox, cy - 52, layout.bw, 104);
  ctx.strokeStyle = '#e0b84f'; ctx.lineWidth = 2;
  ctx.strokeRect(layout.ox, cy - 52, layout.bw, 104);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9bd'; ctx.font = '900 40px Georgia, serif';
  ctx.fillText(state.banner.title, cx, cy - 14);
  ctx.fillStyle = '#d9d2f2'; ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText(state.banner.sub, cx, cy + 26);
}
