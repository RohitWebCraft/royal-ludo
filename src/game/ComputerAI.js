import { BASE, FINISH, LAST_TRACK, SAFE, current, legalMoves, target, trackIndex } from './GameRules.js';

// Number of opponent tokens that could hit this progress with their next roll.
function threats(state, me, progress) {
  const square = trackIndex(me.color, progress);
  if (square === null || SAFE.includes(square)) return 0;
  let n = 0;
  for (const foe of state.players) {
    if (foe === me) continue;
    for (const q of foe.tokens) {
      const at = trackIndex(foe.color, q);
      if (at === null) continue;
      const d = (square - at + 52) % 52;
      if (d >= 1 && d <= 6 && q + d <= LAST_TRACK) n++;
    }
  }
  return n;
}

// Progress the opponents would lose if we landed here.
function victims(state, me, progress) {
  const square = trackIndex(me.color, progress);
  if (square === null || SAFE.includes(square)) return 0;
  return state.players.filter(p => p !== me)
    .flatMap(p => p.tokens.filter(q => trackIndex(p.color, q) === square))
    .reduce((sum, q) => sum + 20 + q, 0);
}

function score(state, i, level) {
  const me = current(state), from = me.tokens[i], to = target(from, state.dice);
  const hit = victims(state, me, to);
  let value = to - Math.max(from, 0);
  if (to === FINISH) value += 100;
  if (hit) value += 60 + (level === 'hard' ? hit : 0);
  if (from === BASE) value += 40;
  if (level === 'hard') {
    const worth = 20 + Math.max(from, 0);
    value += threats(state, me, from) ? worth : 0;            // escape danger
    value -= threats(state, me, to) * (20 + to);              // avoid danger
    if (to > LAST_TRACK && from <= LAST_TRACK) value += 30;   // reach home column
    if (SAFE.includes(trackIndex(me.color, to))) value += 15;
    value += from * 0.1;                                      // prefer leading token
  }
  return value;
}

export function chooseMove(state, level = 'medium', random = Math.random) {
  const moves = legalMoves(state);
  if (!moves.length) return null;
  if (level === 'easy') return moves[Math.floor(random() * moves.length)];
  return moves.reduce((best, i) => (score(state, i, level) > score(state, best, level) ? i : best));
}
