import { COLORS } from './Board.js';
export const PAWN_W = 36, PAWN_H = 52;
const HAIR = { red: '#3b2417', green: '#6b3f1d', yellow: '#2a1a3d', blue: '#8a4b20' };

// Draws one chibi royal pawn. face: photo image (Red), emoji, or nothing for the default face.
export function drawPawn(color, { image, icon } = {}, scale = 8) {
  const canvas = document.createElement('canvas');
  canvas.width = PAWN_W * scale; canvas.height = PAWN_H * scale;
  const c = canvas.getContext('2d');
  c.scale(scale, scale);
  const team = '#' + COLORS[color].toString(16).padStart(6, '0');
  const fill = (style, path) => { c.fillStyle = style; c.beginPath(); path(); c.fill(); };
  const oval = (style, x, y, rx, ry = rx, from = 0, to = 7) => fill(style, () => c.ellipse(x, y, rx, ry, 0, from, to));
  const box = (style, x, y, w, h, r) => fill(style, () => c.roundRect(x, y, w, h, r));

  oval('#0004', 18, 49, 15, 3);                       // shadow
  oval(team, 18, 47.5, 13, 3.5); oval('#fff6', 15, 46.8, 6, 1.2); // glossy base
  box('#4a2a12', 11, 43, 6, 5, 2); box('#4a2a12', 19, 43, 6, 5, 2); // boots
  oval(team, 8.5, 38, 3, 5); oval(team, 27.5, 38, 3, 5);            // arms
  fill(team, () => { c.moveTo(12, 31); c.lineTo(24, 31); c.lineTo(28, 45); c.lineTo(8, 45); });
  box('#ffcc45', 10, 39, 16, 2.6, 1); box('#fff', 16.5, 38.6, 3, 3.4, 1); // belt

  oval('#fff', 18, 20, 14); oval(team, 18, 20, 13.2);  // head ring
  c.save(); c.beginPath(); c.arc(18, 20, 12, 0, 7); c.clip();
  if (image) c.drawImage(image, 6, 8, 24, 24);
  else {
    oval('#ffd9b3', 18, 20, 12);
    if (icon) { c.font = '17px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = team; c.fillText(icon, 18, 21); }
    else {
      oval(HAIR[color], 18, 13, 13, 7);
      for (const x of [13, 23]) { oval('#24150c', x, 21, 1.8, 2.3); oval('#fff', x + 0.6, 20.2, 0.7); }
      oval('#ff8a8a88', 10.5, 25, 2.2, 1.4); oval('#ff8a8a88', 25.5, 25, 2.2, 1.4);
      c.strokeStyle = '#8a3b2a'; c.lineWidth = 1.1; c.beginPath(); c.arc(18, 24, 3, 0.3, 2.84); c.stroke();
    }
  }
  c.restore();

  fill('#ffcc45', () => {                              // crown
    [[11, 9], [10, 1], [14.5, 4.5], [18, 0], [21.5, 4.5], [26, 1], [25, 9]].forEach(([x, y]) => c.lineTo(x, y));
  });
  box('#a66d00', 11, 8, 14, 1.8, 0.8); oval(team, 18, 6, 1.3);
  return canvas;
}
