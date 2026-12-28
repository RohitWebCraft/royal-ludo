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
  if (file.size > 5 * 1024 * 1024) return 'Image must be 5 MB or smaller.';
  return '';
}
// Centre-crop into a small circle so it fits in local storage.
export async function cropPhoto(file) {
  const img = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d'), side = Math.min(img.width, img.height);
  c.beginPath(); c.arc(64, 64, 64, 0, Math.PI * 2); c.clip();
  c.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 128, 128);
  return canvas.toDataURL('image/png');
}
