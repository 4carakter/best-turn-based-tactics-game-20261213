// Screenshot staging via ?shot= : puts the real game into a readable state
// (title / movement range / combat targets / chapter victory) for captures.
export function applyShot(state, api) {
  const q = new URLSearchParams(location.search);
  const shot = q.get('shot');
  if (!shot) return;
  if (shot === 'start') {
    state.screen = 'title';
  } else if (shot === 'move') {
    api.startLevel(0);
    state.banner = null;
    const knight = state.units.find((u) => u.name === 'Sena');
    api.selectUnit(knight);
    api.log('Sena selected — blue tiles are her movement range.');
  } else if (shot === 'combat') {
    api.startLevel(1);
    state.banner = null;
    state.turn = 3;
    // Stage a mid-battle moment: heroes advanced, archer lining up a shot.
    const pos = { Sena: [5, 4], Laras: [5, 5], Bimo: [4, 6], Ayu: [4, 3] };
    for (const u of state.units) {
      if (pos[u.name]) { u.x = pos[u.name][0]; u.y = pos[u.name][1]; }
    }
    const brute = state.units.find((u) => u.cls === 'brute');
    brute.hp = 19;
    const raider = state.units.find((u) => u.cls === 'raider');
    raider.x = 7; raider.y = 5; raider.hp = 14;
    const archer = state.units.find((u) => u.name === 'Laras');
    api.selectUnit(archer);
    api.floater(brute.x, brute.y, '-9', '#ffd94d');
    state.floaters[state.floaters.length - 1].age = -600;
    api.log('Laras lines up a shot — red frames mark targets in range 2-3.');
  } else if (shot === 'victory') {
    api.startLevel(2);
    state.banner = null;
    state.turn = 7;
    state.kills = 17;
    for (const u of state.units) if (u.side === 'enemy') u.hp = 0;
    state.screen = 'victory';
  }
}
