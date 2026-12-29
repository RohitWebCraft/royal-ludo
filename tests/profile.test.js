import test from 'node:test';
import assert from 'node:assert/strict';
import { recordGame, winRate, photoError } from '../src/ui/profile.js';

test('stats and win rate', () => {
  const p = { played: 0, won: 0 };
  assert.equal(winRate(p), 0);
  recordGame(p, true); recordGame(p, false); recordGame(p, false);
  assert.deepEqual([p.played, p.won, winRate(p)], [3, 1, 33]);
});
test('photo validation', () => {
  assert.ok(photoError({ type: 'image/gif', size: 10 }));
  assert.ok(photoError({ type: 'image/png', size: 11 * 1024 * 1024 }));
  assert.equal(photoError({ type: 'image/jpeg', size: 1000 }), '');
});
