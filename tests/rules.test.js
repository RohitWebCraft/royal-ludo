import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/game/GameRules.js';
const game = (red, yellow = [-1, -1, -1, -1]) => { const s = R.createState(2); s.players[0].tokens = red; s.players[1].tokens = yellow; return s; };

test('six needed to leave base', () => {
  const s = R.createState(2);
  assert.equal(R.applyRoll(s, 5), 'none'); R.pass(s); assert.equal(s.turn, 1);
  R.applyRoll(s, 6); R.applyMove(s, 0); assert.equal(s.turn, 1);
});
test('third six loses the turn', () => {
  const s = game([0, -1, -1, -1]);
  for (let i = 0; i < 2; i++) { R.applyRoll(s, 6); R.applyMove(s, 0); }
  assert.equal(R.applyRoll(s, 6), 'penalty'); assert.equal(s.turn, 1); assert.equal(s.players[0].tokens[0], 12);
});
test('capture sends home and gives extra turn', () => {
  const s = game([1, -1, -1, -1], [29, -1, -1, -1]); // yellow on square 3
  R.applyRoll(s, 2); R.applyMove(s, 0);
  assert.equal(s.players[1].tokens[0], -1); assert.equal(s.turn, 0);
});
test('safe square blocks capture', () => {
  const s = game([5, -1, -1, -1], [34, -1, -1, -1]); // yellow on star 8
  R.applyRoll(s, 3); R.applyMove(s, 0);
  assert.equal(s.players[1].tokens[0], 34); assert.equal(s.turn, 1);
});
test('exact number to finish, then winner stops play', () => {
  const s = game([54, 56, 56, 56]);
  assert.equal(R.applyRoll(s, 3), 'none'); R.pass(s); s.turn = 0;
  R.applyRoll(s, 2); R.applyMove(s, 0);
  assert.equal(s.winner, 'red'); assert.throws(() => R.applyRoll(s, 1));
});
test('random matches always finish', () => {
  for (let n = 0; n < 60; n++) {
    const s = R.createState(2 + (n % 3));
    let steps = 0;
    while (!s.winner && steps++ < 20000) {
      const r = R.applyRoll(s, R.rollDie());
      if (r === 'none') R.pass(s);
      if (r === 'move') R.applyMove(s, R.legalMoves(s)[0]);
    }
    assert.ok(s.winner);
  }
});
