import Phaser from 'phaser';
import './styles/main.css';
import GameScene from './game/GameScene.js';
import { createState, current } from './game/GameRules.js';

const $ = id => document.getElementById(id);
const NAMES = { red: 'Red', green: 'Green', yellow: 'Yellow', blue: 'Blue' };
const INK = { red: '#ff6b7d', green: '#4fe08a', yellow: '#ffd23f', blue: '#69adff' };
let game, scene, state, count, audio;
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

const ui = {
  sound,
  paused: () => !$('modal').hidden,
  say: text => ($('msg').textContent = text),
  rolling() { $('dice').disabled = true; $('dice').classList.add('rolling'); sound(220, 0.2); },
  rolled(v) { $('dice').classList.remove('rolling'); $('dice').textContent = '⚀⚁⚂⚃⚄⚅'[v - 1]; },
  refresh() {
    const c = current(state).color;
    $('turn').textContent = state.winner ? `${NAMES[state.winner]} wins!` : `${NAMES[c]}'s turn`;
    $('turn').style.color = INK[state.winner || c];
    $('dice').disabled = state.dice !== null || !!state.winner;
  },
  won() {
    const stats = state.players.map(p => `${NAMES[p.color]}: ${p.tokens.filter(t => t === 56).length}/4 home, ${p.captures} captures, ${p.turns} rolls`).join('\n');
    modal(`${NAMES[state.winner]} wins!`, stats, 'Play again', () => start(count), 'Home', home);
  }
};

function stop() { game?.destroy(true); game = scene = null; $('board').replaceChildren(); }
function home() { stop(); $('game').hidden = true; $('home').hidden = false; }
function start(n) {
  stop();
  count = n; state = createState(n);
  $('home').hidden = true; $('game').hidden = false;
  $('dice').classList.remove('rolling'); $('dice').textContent = '⚅'; ui.say('Roll the dice. A 6 opens your base.');
  scene = new GameScene(state, ui);
  game = new Phaser.Game({ type: Phaser.AUTO, parent: 'board', width: 600, height: 600, scene, banner: false, audio: { noAudio: true } });
}

document.querySelectorAll('[data-players]').forEach(b => (b.onclick = () => start(+b.dataset.players)));
$('dice').onclick = () => scene?.roll();
$('exit').onclick = () => modal('Exit match?', 'This match will not be saved.', 'Exit', home, 'Keep playing');
$('pause').onclick = () => modal('Paused', '', 'Resume');
$('sound').onclick = () => { muted = !muted; try { localStorage.setItem('muted', muted ? '1' : '0'); } catch {} label(); };
label();
