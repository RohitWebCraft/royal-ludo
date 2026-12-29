import { SKINS, saveProfile, winRate, photoError, cropPhoto, shrinkPhoto, DEFAULT_CROP } from './profile.js';
import { t } from '../i18n.js';
const $ = id => document.getElementById(id);

export function setupProfile(profile, onPhoto, onBack) {
  const save = () => { $('pNote').textContent = t(saveProfile(profile) ? 'Saved' : 'Could not save on this device.'); };
  const show = () => {
    $('pName').value = profile.name;
    $('pId').textContent = t('Player ID: {0}', profile.id);
    $('pStats').textContent = t('Played {0}, won {1}, win rate {2}%', profile.played, profile.won, winRate(profile));
    for (const o of $('pSkin').options) o.text = `${SKINS[o.value]} ${t(o.value)}`.trim();
    $('pSkin').value = profile.skin;
    $('pImg').hidden = !profile.photo;
    if (profile.photo) $('pImg').src = profile.photo;
    onPhoto(profile.photo);
    $('chipImg').src = profile.photo || './icon.png';
    $('chipName').textContent = profile.name === 'Guest' ? t('Guest') : profile.name;
    $('chipStat').textContent = `🏆 ${profile.won} · ${winRate(profile)}%`;
    $('pAdjust').hidden = !profile.source;
    const crop = profile.crop || DEFAULT_CROP;
    $('pZoom').value = crop.zoom; $('pX').value = crop.x; $('pY').value = crop.y;
  };
  for (const key of Object.keys(SKINS)) $('pSkin').add(new Option(`${SKINS[key]} ${key}`.trim(), key));
  $('pName').onchange = () => { profile.name = $('pName').value.trim() || 'Guest'; save(); show(); };
  $('pSkin').onchange = () => {
    profile.skin = $('pSkin').value; save();
    if (profile.skin === 'photo' && !profile.photo) $('pNote').textContent = t('Upload a photo to use this token.');
  };
  $('pFile').onchange = async () => {
    const file = $('pFile').files[0];
    if (!file) return;
    const error = photoError(file);
    if (error) return void ($('pNote').textContent = t(error));
    try {
      profile.source = await shrinkPhoto(file);
      profile.crop = { ...DEFAULT_CROP };
      profile.photo = await cropPhoto(profile.source, profile.crop);
    } catch { return void ($('pNote').textContent = t('That image could not be read.')); }
    profile.skin = 'photo'; save(); show();
    $('pFile').value = '';
  };
  $('pRemove').onclick = () => { profile.photo = profile.source = ''; if (profile.skin === 'photo') profile.skin = 'classic'; save(); show(); };
  for (const id of ['pZoom', 'pX', 'pY']) $(id).oninput = async () => {
    profile.crop = { zoom: +$('pZoom').value, x: +$('pX').value, y: +$('pY').value };
    profile.photo = await cropPhoto(profile.source, profile.crop);
    $('pImg').src = profile.photo;
  };
  for (const id of ['pZoom', 'pX', 'pY']) $(id).onchange = () => { save(); onPhoto(profile.photo); };
  $('pBack').onclick = onBack;
  show();
  return show;
}
