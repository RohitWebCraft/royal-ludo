import Phaser from 'phaser';
import * as R from './GameRules.js';
import { t as tr } from '../i18n.js';
import { chooseMove } from './ComputerAI.js';
import { COLORS, drawBoard, position } from './Board.js';

export default class GameScene extends Phaser.Scene {
  constructor(state, ui, skin) { super('game'); this.skin = skin; this.state = state; this.ui = ui; this.busy = false; }

  create() {
    drawBoard(this, R.START, R.SAFE);
    if (this.skin.image) this.textures.addImage('photo', this.skin.image);
    this.tokens = {};
    for (const p of this.state.players) {
      this.tokens[p.color] = p.tokens.map((_, i) => {
        const shade = this.add.ellipse(2, 8, 30, 16, 0x000000, 0.35);
        const body = this.add.circle(0, 0, 15, COLORS[p.color]).setStrokeStyle(3, 0xffffff);
        const num = this.add.text(0, 0, String(i + 1), { fontSize: '15px', color: '#fff', fontStyle: 'bold' }).setOrigin(0.5);
        const t = this.add.container(0, 0, [shade, body, num]).setSize(40, 40).setInteractive();
        t.on('pointerdown', () => { if (!R.current(this.state).bot) this.choose(p.color, i); });
        if (p.color === 'red') {
          if (this.skin.image) {
            body.setRadius(18);
            num.destroy();
            t.add(this.add.image(0, 0, 'photo').setDisplaySize(30, 30));
          } else if (this.skin.icon) num.setText(this.skin.icon).setFontSize(20);
        }
        return t;
      });
    }
    this.layout();
    this.ui.refresh();
    this.next();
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
    for (const g of Object.values(groups)) g.forEach(({ t, xy }, k) => {
      const spread = g.length > 1 ? (k - (g.length - 1) / 2) * Math.min(12, 30 / (g.length - 1)) : 0;
      t.setPosition(xy[0] + spread, xy[1]).setScale(g.length > 1 ? 0.8 : 1).setDepth(1);
    });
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

  async roll(fromBot = false) {
    if (!!R.current(this.state).bot !== fromBot || this.busy || this.state.dice !== null || this.state.winner) return;
    this.busy = true;
    this.ui.rolling();
    await this.wait(600);
    const value = R.rollDie();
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
      // Only one real choice (tokens on the same spot count as one): move it automatically.
      const moves = R.legalMoves(this.state);
      if (new Set(moves.map(i => me.tokens[i])).size === 1) {
        this.busy = true;
        await this.wait(350);
        this.busy = false;
        return this.choose(me.color, moves[0]);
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

  celebrate() {
    this.ui.finished();
    for (let n = 0; n < 90; n++) {
      const bit = this.add.rectangle(Phaser.Math.Between(0, 600), -20, 8, 14, Phaser.Utils.Array.GetRandom(Object.values(COLORS))).setDepth(9);
      this.tweens.add({ targets: bit, y: 640, angle: 540, delay: n * 15, duration: 1400 });
    }
    [523, 659, 784, 1047].forEach((f, k) => this.time.delayedCall(k * 180, () => this.ui.sound(f, 0.25)));
    this.time.delayedCall(2200, () => this.ui.won());
  }
}
