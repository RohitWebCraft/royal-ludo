// Player profile, kept only on this device.
export const SKINS = { classic: '', crown: '♛', star: '★', rocket: '🚀', football: '⚽', cat: '🐱', robot: '🤖', photo: '' };
const KEY = 'royal-ludo-profile';
const newId = () => 'RL-' + [...crypto.getRandomValues(new Uint8Array(4))].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();

export function loadProfile() {
  const base = { id: newId(), name: 'Guest', photo: '', skin: 'classic', played: 0, won: 0 };
  try { return { ...base, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return base; }
}
export function saveProfile(p) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); return true; } catch { return false; }
}
export function recordGame(p, won) { p.played++; if (won) p.won++; return p; }
export const winRate = p => (p.played ? Math.round((p.won / p.played) * 100) : 0);

export function photoError(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return 'Choose a JPG, PNG or WebP image.';
  if (file.size > 10 * 1024 * 1024) return 'Image must be 10 MB or smaller.';
  return '';
}
export const DEFAULT_CROP = { zoom: 1.3, x: 0, y: -0.3 }; // faces usually sit a little high
const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// Keeps a small copy of the upload so the face can be re-cropped later.
export async function shrinkPhoto(file) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1200 / Math.max(img.width, img.height));
  const canvas = canvasOf(Math.round(img.width * k), Math.round(img.height * k));
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.92);
}
export async function cropPhoto(source, { zoom, x, y }) {
  const img = new Image();
  img.src = source;
  await img.decode();
  const canvas = canvasOf(320, 320), c = canvas.getContext('2d'), side = Math.min(img.width, img.height) / zoom;
  c.imageSmoothingQuality = 'high';
  c.beginPath(); c.arc(160, 160, 160, 0, Math.PI * 2); c.clip();
  c.drawImage(img, ((img.width - side) / 2) * (1 + x), ((img.height - side) / 2) * (1 + y), side, side, 0, 0, 320, 320);
  return canvas.toDataURL('image/png');
}
