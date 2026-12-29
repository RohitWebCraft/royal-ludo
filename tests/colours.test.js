import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/game/GameRules.js';
import { TRACK, position } from '../src/game/Board.js';
const move = (s, turn, dice, i) => { s.turn = turn; s.dice = null; s.sixes = 0; R.applyRoll(s, dice); return R.applyMove(s, i); };

test('all 16 tokens: leave base, walk every square, enter home exactly', () => {
  for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) {
    const s = R.createState(4), mine = s.players[c].tokens;
    move(s, c, 6, i); assert.equal(mine[i], 0);
    while (mine[i] < R.FINISH) move(s, c, 1, i);
    assert.equal(R.target(mine[i], 1), null);
  }
});
test('every colour captures every other colour, except on safe squares', () => {
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let square = 0; square < 52; square++) {
    if (a === b) continue;
    const s = R.createState(4), [me, foe] = [s.players[a], s.players[b]];
    const rel = color => (square - R.START[color] + 52) % 52;
    if (rel(me.color) < 1 || rel(me.color) > 50 || rel(foe.color) > 50) continue;
    me.tokens[0] = rel(me.color) - 1; foe.tokens[0] = rel(foe.color);
    const { captured } = move(s, a, 1, 0), safe = R.SAFE.includes(square);
    assert.equal(captured.length, safe ? 0 : 1);
    if (!safe) assert.equal(s.turn, a, 'capture gives another turn');
  }
});
test('each colour can win', () => {
  for (let c = 0; c < 4; c++) {
    const s = R.createState(4); s.players[c].tokens = [55, 56, 56, 56];
    move(s, c, 1, 0); assert.equal(s.winner, s.players[c].color);
  }
});
test('board path is continuous and home columns join it', () => {
  const near = (a, b) => Math.abs(a[0] - b[0]) <= 40 && Math.abs(a[1] - b[1]) <= 40;
  assert.equal(new Set(TRACK.map(String)).size, 52);
  for (const color of Object.keys(R.START)) for (let p = 0; p < 55; p++)
    assert.ok(near(position(color, p, 0, R.START[color]), position(color, p + 1, 0, R.START[color])), `${color} ${p}`);
});
