import Phaser from 'phaser';
import './styles/main.css';
import GameScene from './game/GameScene.js';
import { SKINS, loadProfile, saveProfile, recordGame } from './ui/profile.js';
import { setupProfile } from './ui/ProfileScreen.js';
import { createState, current } from './game/GameRules.js';

const $ = id => document.getElementById(id);
const NAMES = { red: 'Red', green: 'Green', yellow: 'Yellow', blue: 'Blue' };
const INK = { red: '#ff6b7d', green: '#4fe08a', yellow: '#ffd23f', blue: '#69adff' };
const FILL = { red: '#d7263d', green: '#16924a', yellow: '#f2b807', blue: '#1769d2' };
let game, scene, state, count, level, audio;
let muted = false;
try { muted = localStorage.getItem('muted') === '1'; } catch {}
const label = () => ($('sound').textContent = muted ? 'Sound off' : 'Sound on');

function sound(freq, secs) {
  if (muted) return;
  audio ||= new AudioContext();
  const o = audio.createOscillator(), g = audio.createGain();
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.15, audio.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + secs);
  o.connect(g).connect(audio.destination);
  o.start(); o.stop(audio.currentTime + secs);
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
  if (state.players.find(p => p.color === color).bot) return `Computer (${NAMES[color]})`;
  return level ? profile.name : NAMES[color];
};

const ui = {
  sound,
  paused: () => !$('modal').hidden,
  say: text => ($('msg').textContent = text),
  rolling() { $('dice').disabled = true; $('dice').classList.add('rolling'); sound(220, 0.2); },
  rolled(v) { $('dice').classList.remove('rolling'); $('dice').textContent = '⚀⚁⚂⚃⚄⚅'[v - 1]; },
  refresh() {
    const c = current(state).color;
    $('turn').textContent = state.winner ? `${who(state.winner)} wins!` : `${who(c)}'s turn`;
    $('turn').style.color = INK[state.winner || c];
    $('dice').style.background = FILL[state.winner || c];
    $('dice').style.color = (state.winner || c) === 'yellow' ? '#2b1400' : '#fff';
    $('dice').disabled = state.dice !== null || !!state.winner || !!current(state).bot;
  },
  finished() { if (level) saveProfile(recordGame(profile, state.winner === 'red')); },
  won() {
    const stats = state.players.map(p => `${who(p.color)}: ${p.tokens.filter(t => t === 56).length}/4 home, ${p.captures} captures, ${p.turns} rolls`).join('\n');
    modal(`${who(state.winner)} wins!`, stats, 'Play again', () => start(count, level), 'Home', home);
  }
};

function stop() { game?.destroy(true); game = scene = null; $('board').replaceChildren(); }
function home() { stop(); $('game').hidden = true; $('home').hidden = false; }
function start(n, botLevel = null) {
  stop();
  count = n; level = botLevel; state = createState(n);
  if (level) state.players.slice(1).forEach(p => (p.bot = level)); // you are Red
  $('home').hidden = true; $('game').hidden = false;
  $('dice').classList.remove('rolling'); $('dice').textContent = '⚅'; ui.say('Roll the dice. A 6 opens your base.');
  const image = profile.skin === 'photo' && photo?.complete && photo.naturalWidth ? photo : null;
  scene = new GameScene(state, ui, { image, icon: SKINS[profile.skin] });
  game = new Phaser.Game({ type: Phaser.AUTO, parent: 'board', width: 600, height: 600, scene, banner: false, audio: { noAudio: true } });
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
$('exit').onclick = () => modal('Exit match?', 'This match will not be saved.', 'Exit', home, 'Keep playing');
$('pause').onclick = () => modal('Paused', '', 'Resume');
$('sound').onclick = () => { muted = !muted; try { localStorage.setItem('muted', muted ? '1' : '0'); } catch {} label(); };
label();
