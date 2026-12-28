import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/game/GameRules.js';
import { chooseMove } from '../src/game/ComputerAI.js';

function winRate(a, b, games = 600) {
  let wins = 0;
  for (let n = 0; n < games; n++) {
    const s = R.createState(2), levels = n % 2 ? [a, b] : [b, a]; // swap who starts
    while (!s.winner) {
      const r = R.applyRoll(s, R.rollDie());
      if (r === 'none') R.pass(s);
      if (r === 'move') R.applyMove(s, chooseMove(s, levels[s.turn]));
    }
    if (levels[s.players.findIndex(p => p.color === s.winner)] === a) wins++;
  }
  return wins / games;
}

test('takes a capture', () => {
  const s = R.createState(2);
  s.players[0].tokens = [1, 30, -1, -1];
  s.players[1].tokens = [29, -1, -1, -1];
  R.applyRoll(s, 2);
  for (const level of ['medium', 'hard']) assert.equal(chooseMove(s, level), 0);
});
test('levels get stronger', () => {
  for (const [a, b] of [['medium', 'easy'], ['hard', 'easy'], ['hard', 'medium']]) {
    const rate = winRate(a, b, 2000);
    console.log(`${a} beats ${b}: ${Math.round(rate * 100)}%`);
    assert.ok(rate > 0.5);
  }
});
