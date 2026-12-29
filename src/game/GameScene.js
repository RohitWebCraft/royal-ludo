import Phaser from 'phaser';
import * as R from './GameRules.js';
import { t as tr } from '../i18n.js';
import { chooseMove } from './ComputerAI.js';
import { PAWN_W, PAWN_H, drawPawn } from './Pawn.js';
import { COLORS, drawBoard, position } from './Board.js';

export default class GameScene extends Phaser.Scene {
  constructor(state, ui, skin, net) { super('game'); this.net = net; this.ready = new Promise(done => (this.created = done)); this.skin = skin; this.state = state; this.ui = ui; this.busy = false; }

  create() {
    drawBoard(this, R.START, R.SAFE);
    this.cameras.main.setBackgroundColor('#fff8e6').setZoom(2).centerOn(300, 290); // drawn at double resolution, with headroom for top-row heads
    this.tokens = {};
    const w = PAWN_W * 1.15, h = PAWN_H * 1.15;
    const hit = new Phaser.Geom.Rectangle(0, -6, w, h);
    for (const p of this.state.players) {
      this.textures.addCanvas(p.color, drawPawn(p.color, p.color === 'red' ? this.skin : {}));
      this.tokens[p.color] = p.tokens.map((_, i) => {
        // Container origin is the tile centre; the pawn stands near the tile's lower edge.
        const pawn = this.add.image(0, 20, p.color).setOrigin(0.5, 1).setDisplaySize(w, h);
        const t = this.add.container(0, 0, [pawn]).setSize(w, h).setInteractive(hit, Phaser.Geom.Rectangle.Contains);
        t.on('pointerdown', () => { if (!R.current(this.state).bot) this.choose(p.color, i); });
        return t;
      });
    }
    this.layout();
    this.ui.refresh();
    this.next();
    this.created();
  }

  // Lets the computer roll when it is its turn. Scene timers stop while paused.
  next() {
    if (!this.state.winner && R.current(this.state).bot) this.time.delayedCall(600, () => this.roll(true));
  }

  // Place every token, fanning out those that share a square.
  layout() {
    const groups = {};
    for (const p of this.state.players) p.tokens.forEach((pr, i) => {
      const xy = position(p.color, pr, i, R.START[p.color]);
      (groups[xy.join()] ||= []).push({ t: this.tokens[p.color][i], xy });
    });
    for (const g of Object.values(groups)) {
      const n = g.length, cols = n > 4 ? 4 : Math.min(n, 2), rows = Math.ceil(n / cols);
      const size = n === 1 ? 1 : n === 2 ? 0.7 : n <= 4 ? 0.6 : 0.45;
      g.forEach(({ t, xy }, k) => {
        const col = k % cols, row = Math.floor(k / cols);
        const x = xy[0] + (col - (cols - 1) / 2) * (n > 4 ? 10 : 19);
        const y = xy[1] + 20 * (1 - size) - (rows - 1 - row) * 17; // feet stay inside the tile
        t.setPosition(x, y).setScale(size).setDepth(1 + y / 1000);
      });
    }
  }

  wait(ms) { return new Promise(done => this.time.delayedCall(ms, done)); }
  // Jump in an arc: the token rises and grows, then lands.
  hop(t, [x, y], ms, height = 26) {
    const x0 = t.x, y0 = t.y, size = t.scale;
    return new Promise(done => this.tweens.addCounter({
      from: 0, to: 1, duration: ms,
      onUpdate: tween => {
        const k = tween.getValue(), lift = Math.sin(Math.PI * k);
        t.setPosition(x0 + (x - x0) * k, y0 + (y - y0) * k - lift * height).setScale(size * (1 + lift * 0.35));
      },
      onComplete: () => { t.setPosition(x, y).setScale(size); done(); }
    }));
  }

  get mine() { return !this.net || this.state.turn === this.net.seat; }

  async roll(fromBot = false, forced) {
    if (!!R.current(this.state).bot !== fromBot || this.busy || this.state.dice !== null || this.state.winner) return;
    if (this.net && !forced) { // online: ask the server; the roll comes back as an event
      if (this.mine) { this.ui.rolling(); this.net.send({ at: this.ui.serverTime }); }
      return;
    }
    this.busy = true;
    this.ui.rolling();
    await this.wait(600);
    const value = forced || R.rollDie();
    const result = R.applyRoll(this.state, value);
    this.ui.rolled(value);
    if (result === 'penalty') { this.ui.say(tr('Three sixes in a row. Turn lost.')); await this.wait(1100); }
    if (result === 'none') { this.ui.say(tr('{0}: no legal move.', value)); await this.wait(1100); R.pass(this.state); }
    this.busy = false;
    this.ui.refresh();
    if (result === 'move') {
      const me = R.current(this.state);
      if (me.bot) {
        this.ui.say(tr('Computer rolled {0}.', value));
        this.busy = true;
        await this.wait(600);
        this.busy = false;
        return this.choose(me.color, chooseMove(this.state, me.bot), true);
      }
      if (!this.mine) return this.ui.refresh();
      // Only one real choice (tokens on the same spot count as one): move it automatically.
      const moves = R.legalMoves(this.state);
      if (new Set(moves.map(i => me.tokens[i])).size === 1) {
        this.busy = true;
        await this.wait(350);
        this.busy = false;
        return void this.choose(me.color, moves[0]);
      }
      this.ui.say(tr('Rolled {0}. Tap a glowing token.', value));
      for (const i of R.legalMoves(this.state)) {
        const t = this.tokens[R.current(this.state).color][i].setDepth(3);
        this.tweens.add({ targets: t, scale: t.scale * 1.25, yoyo: true, repeat: -1, duration: 350 });
      }
    } else this.next();
  }

  async choose(color, i, fromBot = false) {
    if (this.busy || (!fromBot && this.ui.paused()) || color !== R.current(this.state).color || !R.legalMoves(this.state).includes(i)) return;
    if (this.net && !fromBot) { if (this.mine) this.net.send({ k: i }); return; }
    this.busy = true;
    this.tweens.killAll();
    const move = R.applyMove(this.state, i);
    const t = this.tokens[color][i].setDepth(4).setScale(1);
    for (let p = move.from === R.BASE ? 0 : move.from + 1; p <= move.to; p++) {
      this.ui.sound(440, 0.05);
      await this.hop(t, position(color, p, i, R.START[color]), 220);
    }
    for (const c of move.captured) {
      this.ui.sound(140, 0.3);
      await this.hop(this.tokens[c.color][c.token], position(c.color, R.BASE, c.token), 600, 90);
    }
    if (move.to === R.FINISH) this.ui.sound(880, 0.3);
    this.layout();
    this.busy = false;
    this.ui.say(move.captured.length ? tr('Captured!') : '');
    this.ui.refresh();
    if (this.state.winner) this.celebrate();
    else this.next();
  }

// Fills the whole board with the winner: the player's own photo for Red, otherwise a giant pawn.
  showWinner() {
    const color = this.state.winner, photo = this.skin.big;
    this.add.rectangle(300, 300, 612, 612, 0x1b0b33, 0.85).setDepth(5);
    let picture;
    if (color === 'red' && photo?.complete && photo.naturalWidth) {
      this.textures.addImage('winner', photo);
      const { naturalWidth: w, naturalHeight: h } = photo, side = Math.min(w, h);
      picture = this.add.image(300, 300, 'winner').setCrop((w - side) / 2, (h - side) / 2, side, side).setScale(600 / side);
    } else {
      this.textures.addCanvas('winner', drawPawn(color, color === 'red' ? this.skin : {}, 12));
      picture = this.add.image(300, 290, 'winner').setDisplaySize(PAWN_W * 10.5, PAWN_H * 10.5);
    }
    const size = picture.scale;
    picture.setDepth(6).setScale(0);
    this.tweens.add({ targets: picture, scale: size, duration: 700, ease: 'Back.out' });
    this.add.text(300, 565, this.ui.winText(), { fontFamily: 'Georgia, serif', fontSize: '44px', fontStyle: 'bold', color: '#ffcc45', stroke: '#2b1400', strokeThickness: 8 }).setResolution(2).setOrigin(0.5).setDepth(8);
  }

  celebrate() {
    this.ui.finished();
    this.showWinner();
    for (let n = 0; n < 90; n++) {
      const bit = this.add.rectangle(Phaser.Math.Between(0, 600), -20, 8, 14, Phaser.Utils.Array.GetRandom(Object.values(COLORS))).setDepth(9);
      this.tweens.add({ targets: bit, y: 640, angle: 540, delay: n * 15, duration: 1400 });
    }
    [523, 659, 784, 1047].forEach((f, k) => this.time.delayedCall(k * 180, () => this.ui.sound(f, 0.25)));
    this.time.delayedCall(4500, () => this.ui.won());
  }
}
