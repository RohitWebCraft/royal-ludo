// Central rules module: pure logic, no UI. Progress: -1 base, 0..50 track, 51..55 home column, 56 finished.
export const BASE = -1, LAST_TRACK = 50, FINISH = 56;
export const START = { red: 0, green: 13, yellow: 26, blue: 39 };
export const SAFE = [0, 8, 13, 21, 26, 34, 39, 47];
export const CONFIG = { maxSixes: 3 };
const SEATS = { 2: ['red', 'yellow'], 3: ['red', 'green', 'yellow'], 4: ['red', 'green', 'yellow', 'blue'] };

export function createState(count) {
  if (!SEATS[count]) throw new Error('Players must be 2, 3 or 4');
  return {
    players: SEATS[count].map(color => ({ color, tokens: [BASE, BASE, BASE, BASE], captures: 0, turns: 0 })),
    turn: 0, dice: null, sixes: 0, winner: null
  };
}
export const current = s => s.players[s.turn];
export const trackIndex = (color, p) => (p >= 0 && p <= LAST_TRACK ? (START[color] + p) % 52 : null);

export function rollDie() {
  const b = new Uint8Array(1);
  do crypto.getRandomValues(b); while (b[0] >= 252); // avoid modulo bias
  return (b[0] % 6) + 1;
}
export function target(p, dice) {
  if (p === BASE) return dice === 6 ? 0 : null;
  return p + dice <= FINISH ? p + dice : null; // exact number needed; finished never moves
}
export function legalMoves(s) {
  if (s.dice === null || s.winner) return [];
  return current(s).tokens.flatMap((p, i) => (target(p, s.dice) === null ? [] : [i]));
}
function nextTurn(s) {
  s.turn = (s.turn + 1) % s.players.length;
  s.sixes = 0;
  s.dice = null;
}
/** Returns 'penalty' (third six), 'none' (no legal move; call pass) or 'move'. */
export function applyRoll(s, value) {
  if (s.winner || s.dice !== null) throw new Error('Cannot roll now');
  if (!Number.isInteger(value) || value < 1 || value > 6) throw new Error('Bad dice value');
  current(s).turns++;
  s.sixes = value === 6 ? s.sixes + 1 : 0;
  if (s.sixes >= CONFIG.maxSixes) { nextTurn(s); return 'penalty'; }
  s.dice = value;
  return legalMoves(s).length ? 'move' : 'none';
}
export function pass(s) {
  if (s.dice === null || legalMoves(s).length) throw new Error('Cannot pass');
  if (s.dice === 6) s.dice = null; // a six still grants another roll
  else nextTurn(s);
}
export function applyMove(s, i) {
  if (!legalMoves(s).includes(i)) throw new Error('Illegal move');
  const me = current(s), from = me.tokens[i], to = target(from, s.dice), dice = s.dice;
  me.tokens[i] = to;
  const captured = [];
  const square = trackIndex(me.color, to);
  if (square !== null && !SAFE.includes(square)) {
    for (const foe of s.players) {
      if (foe === me) continue;
      foe.tokens.forEach((p, t) => {
        if (trackIndex(foe.color, p) === square) { foe.tokens[t] = BASE; captured.push({ color: foe.color, token: t }); }
      });
    }
  }
  me.captures += captured.length;
  if (me.tokens.every(p => p === FINISH)) { s.winner = me.color; s.dice = null; }
  else if (dice === 6) s.dice = null;
  else if (captured.length) { s.dice = null; s.sixes = 0; }
  else nextTurn(s);
  return { color: me.color, token: i, from, to, captured };
}
