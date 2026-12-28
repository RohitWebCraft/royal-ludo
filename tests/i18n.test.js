import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HI, t } from '../src/i18n.js';

test('every translated call has Hindi text', () => {
  for (const file of ['main.js', 'game/GameScene.js', 'ui/ProfileScreen.js']) {
    const source = readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8');
    for (const [, , key] of source.matchAll(/\b(?:t|tr)\((['"])(.*?)\1/g)) assert.ok(HI[key], `${file}: ${key}`);
  }
  assert.equal(t('Player ID: {0}', 7), 'Player ID: 7');
});
