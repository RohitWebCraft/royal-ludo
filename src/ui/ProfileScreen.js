import { SKINS, saveProfile, winRate, photoError, cropPhoto } from './profile.js';
const $ = id => document.getElementById(id);

export function setupProfile(profile, onPhoto, onBack) {
  const save = () => { $('pNote').textContent = saveProfile(profile) ? 'Saved' : 'Could not save on this device.'; };
  const show = () => {
    $('pName').value = profile.name;
    $('pId').textContent = `Player ID: ${profile.id}`;
    $('pStats').textContent = `Played ${profile.played}, won ${profile.won}, win rate ${winRate(profile)}%`;
    $('pSkin').value = profile.skin;
    $('pImg').hidden = !profile.photo;
    if (profile.photo) $('pImg').src = profile.photo;
    onPhoto(profile.photo);
  };
  for (const key of Object.keys(SKINS)) $('pSkin').add(new Option(`${SKINS[key]} ${key}`.trim(), key));
  $('pName').onchange = () => { profile.name = $('pName').value.trim() || 'Guest'; save(); show(); };
  $('pSkin').onchange = () => {
    profile.skin = $('pSkin').value; save();
    if (profile.skin === 'photo' && !profile.photo) $('pNote').textContent = 'Upload a photo to use this token.';
  };
  $('pFile').onchange = async () => {
    const file = $('pFile').files[0];
    if (!file) return;
    const error = photoError(file);
    if (error) return void ($('pNote').textContent = error);
    try { profile.photo = await cropPhoto(file); } catch { return void ($('pNote').textContent = 'That image could not be read.'); }
    profile.skin = 'photo'; save(); show();
    $('pFile').value = '';
  };
  $('pRemove').onclick = () => { profile.photo = ''; if (profile.skin === 'photo') profile.skin = 'classic'; save(); show(); };
  $('pBack').onclick = onBack;
  show();
  return show;
}
