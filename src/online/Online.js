import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { getDatabase, ref, get, set, update, remove, onValue, onDisconnect, runTransaction, serverTimestamp } from 'firebase/database';
import config from './firebaseConfig.js';
import { t } from '../i18n.js';

const $ = id => document.getElementById(id);
const app = initializeApp(config), auth = getAuth(app), db = getDatabase(app);
// The die comes from the server's clock, so a player cannot choose the number.
export const die = (at, n) => ((Math.imul((at % 2147483647) ^ (n * 7919), 2654435761) >>> 8) % 6) + 1;

let code, room, profile, game, scene, stops = [], done = 0, chain = Promise.resolve();
const say = text => ($('oNote').textContent = t(text));
const at = path => ref(db, `rooms/${code}${path}`);
const me = () => auth.currentUser.uid;
const fail = () => say('Could not connect. Check internet and Firebase setup.');

async function signIn() {
  await auth.authStateReady();
  if (!auth.currentUser) await signInAnonymously(auth);
}
export function leave() {
  stops.forEach(stop => stop()); stops = []; room = scene = null; done = 0;
}
export function open(p, api) {
  profile = p; game = api; leave(); $('lobby').hidden = true; $('entry').hidden = false; say('');
  try { $('oCode').value = localStorage.getItem('room') || ''; } catch {}
}
async function enter(next) {
  code = next;
  const mine = at(`/players/${me()}`);
  if (!(await get(mine)).exists()) await set(mine, { name: profile.name, ready: false, online: true, joined: serverTimestamp() });
  try { localStorage.setItem('room', code); } catch {}
  $('entry').hidden = true; $('lobby').hidden = false; say('');
  stops.push(onValue(ref(db, '.info/connected'), snap => {
    if (!snap.val()) return say('Reconnecting…');
    onDisconnect(at(`/players/${me()}/online`)).set(false);
    set(at(`/players/${me()}/online`), true).then(() => say('Connected'));
  }));
  stops.push(onValue(at(''), snap => { room = snap.val(); render(); }, fail));
}
const joined = () => Object.entries(room.players || {}).sort((a, b) => a[1].joined - b[1].joined);

function render() {
  if (!room) { leave(); $('lobby').hidden = true; $('entry').hidden = false; return say('The room was closed.'); }
  if (room.status === 'playing') return sync();
  const list = joined(), host = room.host === me();
  if (!host && room.players?.[room.host]?.online === false) set(at('/host'), me()).catch(() => {});
  $('roomCode').textContent = code;
  $('oPlayers').replaceChildren(...list.map(([id, p]) => Object.assign(document.createElement('li'), {
    textContent: `${p.name}${id === room.host ? ' ♛' : ''}: ${t(!p.online ? 'offline' : p.ready ? 'ready' : 'waiting')}`
  })));
  $('oStart').hidden = !host;
  $('oStart').disabled = list.length < 2 || list.length > 4 || !list.every(([, p]) => p.ready && p.online);
}

function sync() {
  const order = Object.values(room.order);
  if (!order.includes(me())) return say('This match started without you.');
  if (!scene) {
    const net = { names: order.map(id => room.players[id].name), seat: order.indexOf(me()), send };
    scene = game.start(order.length, net);
  }
  const events = Object.values(room.events || {}), playing = scene;
  for (; done < events.length; done++) {
    const event = events[done], n = done;
    chain = chain.then(async () => {
      if (playing !== scene) return;
      await playing.ready;
      const speed = events.length - n > 3 ? 20 : 1; // catch up quickly after rejoining
      playing.time.timeScale = playing.tweens.timeScale = speed;
      const seat = order.indexOf(event.u), state = playing.state;
      if (seat !== state.turn) return; // not this player's turn: ignore
      const color = state.players[seat].color;
      if ('k' in event) await playing.choose(color, event.k, true);
      else await playing.roll(false, die(event.at, n));
    });
  }
}
// Each event takes the next free slot; a duplicate tap cannot overwrite it.
function send(data) {
  return runTransaction(at(`/events/${done}`), old => (old === null ? { u: me(), ...data } : undefined), { applyLocally: false }).catch(fail);
}

const guard = fn => async () => { try { say('Please wait…'); await fn(); } catch (e) { console.error(e); fail(); } };
$('oCreate').onclick = guard(async () => {
  await signIn();
  code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
  if ((await get(at(''))).exists()) return say('Please try again.');
  await set(at(''), { host: me(), status: 'lobby', created: serverTimestamp() });
  await enter(code);
});
$('oJoin').onclick = guard(async () => {
  const wanted = $('oCode').value.trim();
  if (!/^\d{6}$/.test(wanted)) return say('Enter the 6-digit room code.');
  await signIn(); code = wanted;
  const found = (await get(at(''))).val();
  if (!found) return say('No room with this code.');
  if (!found.players?.[me()] && (found.status !== 'lobby' || Object.keys(found.players || {}).length >= 4)) return say('This room is full or already playing.');
  await enter(wanted);
});
$('oGoogle').onclick = guard(async () => {
  const { user } = await signInWithPopup(auth, new GoogleAuthProvider());
  profile.name = (user.displayName || profile.name).slice(0, 16);
  say('Signed in with Google.');
});
$('oReady').onclick = () => set(at(`/players/${me()}/ready`), !room.players[me()].ready);
$('oStart').onclick = () => update(at(''), { order: joined().map(([id]) => id), status: 'playing' }).catch(fail);
$('oShare').onclick = () => {
  const text = `Royal Ludo room code: ${code}`;
  if (navigator.share) navigator.share({ text }).catch(() => {});
  else navigator.clipboard.writeText(text).then(() => say('Code copied.'));
};
$('oLeave').onclick = async () => {
  const lobby = room?.status === 'lobby', host = room?.host === me();
  leave();
  if (lobby) await remove(host ? at('') : at(`/players/${me()}`)).catch(() => {});
  $('lobby').hidden = true; $('entry').hidden = false; say('');
};
