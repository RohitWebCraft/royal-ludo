export const CELL = 40;
export const COLORS = { red: 0xd7263d, green: 0x16924a, yellow: 0xf2b807, blue: 0x1769d2 };
export const TRACK = ('1,6 2,6 3,6 4,6 5,6 6,5 6,4 6,3 6,2 6,1 6,0 7,0 8,0 8,1 8,2 8,3 8,4 8,5 9,6 10,6 11,6 12,6 13,6 14,6 14,7 14,8 ' +
  '13,8 12,8 11,8 10,8 9,8 8,9 8,10 8,11 8,12 8,13 8,14 7,14 6,14 6,13 6,12 6,11 6,10 6,9 5,8 4,8 3,8 2,8 1,8 0,8 0,7 0,6')
  .split(' ').map(c => c.split(',').map(Number));
const HOME = { red: k => [1 + k, 7], green: k => [7, 1 + k], yellow: k => [13 - k, 7], blue: k => [7, 13 - k] };
const YARD = { red: [0, 0], green: [9, 0], yellow: [9, 9], blue: [0, 9] };
const DONE = { red: [6.3, 7], green: [7, 6.3], yellow: [7.7, 7], blue: [7, 7.7] };
const mid = ([x, y]) => [(x + 0.5) * CELL, (y + 0.5) * CELL];

export function position(color, progress, token, start) {
  if (progress === -1) {
    const [x, y] = YARD[color];
    return [(x + 2 + (token % 2) * 2) * CELL, (y + 2 + Math.floor(token / 2) * 2) * CELL];
  }
  if (progress <= 50) return mid(TRACK[(start + progress) % 52]);
  return mid(progress === 56 ? DONE[color] : HOME[color](progress - 51));
}

export function drawBoard(scene, start, safe) {
  const g = scene.add.graphics();
  const cell = ([x, y], fill) => {
    g.fillStyle(fill).fillRect(x * CELL, y * CELL, CELL, CELL);
    g.lineStyle(2.5, 0x6b5a3a).strokeRect(x * CELL, y * CELL, CELL, CELL);
  };
  g.fillStyle(0xfff8e6).fillRect(0, 0, 600, 600);
  TRACK.forEach(c => cell(c, 0xffffff));
  for (const [color, [x, y]] of Object.entries(YARD)) {
    g.fillStyle(COLORS[color]).fillRect(x * CELL, y * CELL, 240, 240);
    g.fillStyle(0xfff8e6).fillRoundedRect(x * CELL + 35, y * CELL + 35, 170, 170, 24);
    for (let t = 0; t < 4; t++) {
      const [px, py] = position(color, -1, t);
      g.fillStyle(COLORS[color], 0.3).fillCircle(px, py, 24);
    }
    cell(TRACK[start[color]], COLORS[color]);
    for (let k = 0; k < 5; k++) cell(HOME[color](k), COLORS[color]);
  }
  const tri = (c, ...p) => g.fillStyle(COLORS[c]).fillTriangle(...p, 300, 300);
  tri('red', 240, 240, 240, 360); tri('green', 240, 240, 360, 240);
  tri('yellow', 360, 240, 360, 360); tri('blue', 240, 360, 360, 360);
  safe.forEach(i => scene.add.text(...mid(TRACK[i]), '★', { fontSize: '30px', color: '#8a6d1d' }).setResolution(2).setOrigin(0.5));
}
