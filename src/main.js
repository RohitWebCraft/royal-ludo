import Phaser from 'phaser';
import './styles/main.css';
import GameScene from './game/GameScene.js';
import { SKINS, loadProfile, saveProfile, recordGame } from './ui/profile.js';
import { setupProfile } from './ui/ProfileScreen.js';
import { t, getLang, setLang } from './i18n.js';
import { createState, current } from './game/GameRules.js';

const $ = id => document.getElementById(id);
const NAMES = { red: 'Red', green: 'Green', yellow: 'Yellow', blue: 'Blue' };
const INK = { red: '#ff6b7d', green: '#4fe08a', yellow: '#ffd23f', blue: '#69adff' };
const FILL = { red: '#d7263d', green: '#16924a', yellow: '#f2b807', blue: '#1769d2' };
let net = null, online;
let game, scene, state, count, level, audio;
let muted = false;
try { muted = localStorage.getItem('muted') === '1'; } catch {}
const label = () => ($('sound').textContent = t(muted ? 'Sound off' : 'Sound on'));

function sound(freq, secs) {
  if (muted) return;
  audio ||= new AudioContext();
  audio.resume();
  const o = audio.createOscillator(), g = audio.createGain();
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.15, audio.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + secs);
  o.connect(g).connect(audio.destination);
  o.start(); o.stop(audio.currentTime + secs);
}

function diceSound() {
  if (muted) return;
  audio ||= new AudioContext();
  audio.resume();
  for (let n = 0; n < 8; n++) { // short noise clicks that sound like a rattling die
    const at = audio.currentTime + n * 0.07, size = Math.floor(audio.sampleRate * 0.045);
    const buffer = audio.createBuffer(1, size, audio.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / size) ** 3;
    const src = audio.createBufferSource(), filter = audio.createBiquadFilter();
    src.buffer = buffer; filter.type = 'bandpass'; filter.frequency.value = 1400 + Math.random() * 1800;
    src.connect(filter).connect(audio.destination);
    src.start(at);
  }
}
// Spoken number, where the device supports speech (many Android WebViews do not).
function announce(value) {
  if (muted || !window.speechSynthesis) return;
  speechSynthesis.cancel();
  const words = new SpeechSynthesisUtterance(String(value));
  words.lang = getLang() === 'hi' ? 'hi-IN' : 'en-IN';
  speechSynthesis.speak(words);
}

function modal(title, text, yes, onYes, no, onNo) {
  $('mTitle').textContent = title; $('mText').textContent = text;
  for (const [id, name, fn] of [['mYes', yes, onYes], ['mNo', no, onNo]]) {
    $(id).textContent = name || ''; $(id).hidden = !name;
    $(id).onclick = () => { $('modal').hidden = true; scene?.scene.resume(); fn?.(); };
  }
  $('modal').hidden = false;
  scene?.scene.pause();
}

const who = color => {
  if (net) return net.names[state.players.findIndex(p => p.color === color)];
  if (state.players.find(p => p.color === color).bot) return t('Computer ({0})', t(NAMES[color]));
  if (!level) return t(NAMES[color]);
  return profile.name === 'Guest' ? t('Guest') : profile.name;
};

const ui = {
  sound,
  paused: () => !$('modal').hidden,
  say: text => ($('msg').textContent = text),
  rolling() { $('dice').disabled = true; $('dice').classList.add('rolling'); diceSound(); },
  rolled(v) { announce(v); $('dice').classList.remove('rolling'); $('dice').textContent = '⚀⚁⚂⚃⚄⚅'[v - 1]; },
  refresh() {
    const c = current(state).color;
    $('turn').textContent = state.winner ? t('{0} wins!', who(state.winner)) : t("{0}'s turn", who(c));
    $('turn').style.color = INK[state.winner || c];
    $('dice').style.background = FILL[state.winner || c];
    $('dice').style.color = (state.winner || c) === 'yellow' ? '#2b1400' : '#fff';
    $('dice').disabled = state.dice !== null || !!state.winner || !!current(state).bot || (!!net && state.turn !== net.seat);
  },
  winText: () => t('{0} wins!', who(state.winner)),
  finished() { if (level || net) saveProfile(recordGame(profile, state.winner === (net ? state.players[net.seat].color : 'red'))); },
  won() {
    const stats = state.players.map(p => t('{0}: {1}/4 home, {2} captures, {3} rolls', who(p.color), p.tokens.filter(v => v === 56).length, p.captures, p.turns)).join('\n');
    modal(t('{0} wins!', who(state.winner)), stats, net ? '' : t('Play again'), () => start(count, level), t('Home'), home);
  }
};

function stop() { game?.destroy(true); game = scene = null; $('board').replaceChildren(); }
function home() { online?.leave(); net = null; stop(); $('online').hidden = true; $('game').hidden = true; $('home').hidden = false; }
function start(n, botLevel = null, link = null) {
  stop();
  net = link; $('online').hidden = true;
  count = n; level = botLevel; state = createState(n);
  if (level) state.players.slice(1).forEach(p => (p.bot = level)); // you are Red
  $('home').hidden = true; $('game').hidden = false;
  $('dice').classList.remove('rolling'); $('dice').textContent = '⚅'; ui.say(t('Roll the dice. A 6 opens your base.'));
  const image = profile.skin === 'photo' && photo?.complete && photo.naturalWidth ? photo : null;
  const upload = profile.source || profile.photo;
  const big = upload ? Object.assign(new Image(), { src: upload }) : null;
  scene = new GameScene(state, ui, net ? {} : { image, big, icon: SKINS[profile.skin] }, net);
  window.ludo = { scene, state }; // used by the browser test
  game = new Phaser.Game({ type: Phaser.AUTO, parent: 'board', width: 1200, height: 1240, scene, banner: false, audio: { noAudio: true } });
}

const profile = loadProfile();
saveProfile(profile); // keeps the same player ID next time
let photo;
const goHome = () => { $('profile').hidden = true; $('home').hidden = false; };
const showProfile = setupProfile(profile, src => { photo = src ? Object.assign(new Image(), { src }) : null; }, goHome);
$('openProfile').onclick = () => { showProfile(); $('pNote').textContent = ''; $('home').hidden = true; $('profile').hidden = false; };
document.querySelectorAll('[data-players]').forEach(b => (b.onclick = () => start(+b.dataset.players)));
document.querySelectorAll('[data-bots]').forEach(b => (b.onclick = () => start(+b.dataset.bots + 1, $('level').value)));
$('dice').onclick = () => scene?.roll();
$('exit').onclick = () => modal(t('Exit match?'), t('This match will not be saved.'), t('Exit'), home, t('Keep playing'));
$('pause').onclick = () => modal(t('Paused'), '', t('Resume'));
$('sound').onclick = () => { muted = !muted; try { localStorage.setItem('muted', muted ? '1' : '0'); } catch {} label(); };
label();
setLang(getLang()); label();
$('lang').value = getLang();
$('lang').onchange = () => { setLang($('lang').value); label(); showProfile(); };
// Firebase is loaded only when online play is opened.
$('openOnline').onclick = async () => {
  $('home').hidden = true; $('online').hidden = false;
  const [module, db] = await Promise.all([import('./online/Online.js'), import('firebase/database')]);
  online = module; ui.serverTime = db.serverTimestamp();
  online.open(profile, { start: (n, link) => { start(n, null, link); return scene; } });
};
$('oBack').onclick = home;
