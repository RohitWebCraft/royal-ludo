// Hindi strings, keyed by the English text.
export const HI = {
  'Opponents': 'विरोधी', 'Players on this phone': 'इस फ़ोन पर खिलाड़ी', 'Online rooms: coming soon': 'ऑनलाइन रूम: जल्द आ रहा है', 'Play online': 'ऑनलाइन खेलें', 'Create room': 'रूम बनाएँ', 'Join': 'जुड़ें', 'Sign in with Google': 'Google से लॉगिन', 'Room code': 'रूम कोड', 'Ready': 'तैयार', 'Share code': 'कोड भेजें', 'Start game': 'खेल शुरू करें', 'Leave': 'छोड़ें', 'ready': 'तैयार', 'waiting': 'इंतज़ार', 'offline': 'ऑफ़लाइन', 'Connected': 'जुड़ गए', 'Reconnecting…': 'दोबारा जुड़ रहे हैं…', 'Please wait…': 'रुकिए…', 'Zoom': 'ज़ूम', 'Left / right': 'बाएँ / दाएँ', 'Up / down': 'ऊपर / नीचे', 'My profile': 'मेरी प्रोफ़ाइल', 'Play with computer': 'कंप्यूटर के साथ खेलें', 'Difficulty': 'कठिनाई', 'Easy': 'आसान', 'Medium': 'मध्यम', 'Hard': 'कठिन',
  '1 computer': '1 कंप्यूटर', '2 computers': '2 कंप्यूटर', '3 computers': '3 कंप्यूटर', 'Play with friends': 'दोस्तों के साथ खेलें',
  '2 players': '2 खिलाड़ी', '3 players': '3 खिलाड़ी', '4 players': '4 खिलाड़ी', 'Name': 'नाम', 'Token': 'गोटी', 'Photo': 'फ़ोटो',
  'Remove photo': 'फ़ोटो हटाएँ', 'Back': 'वापस',
  'Your token and photo are used by Red. Stats count finished matches against the computer.': 'आपकी गोटी और फ़ोटो लाल रंग पर लगती है। आँकड़ों में कंप्यूटर के साथ पूरे हुए मैच गिने जाते हैं।',
  'Exit': 'बाहर', 'Pause': 'रोकें', 'Sound on': 'आवाज़ चालू', 'Sound off': 'आवाज़ बंद', 'Red': 'लाल', 'Green': 'हरा', 'Yellow': 'पीला', 'Blue': 'नीला',
  'Computer ({0})': 'कंप्यूटर ({0})', 'Guest': 'मेहमान', '{0} wins!': '{0} की जीत!', "{0}'s turn": '{0} की बारी',
  '{0}: {1}/4 home, {2} captures, {3} rolls': '{0}: {1}/4 घर पहुँची, {2} गोटी काटी, {3} चाल',
  'Play again': 'फिर खेलें', 'Home': 'होम', 'Exit match?': 'मैच छोड़ें?', 'This match will not be saved.': 'यह मैच सेव नहीं होगा।', 'Keep playing': 'खेलते रहें',
  'Paused': 'खेल रुका है', 'Resume': 'जारी रखें', 'Roll the dice. A 6 opens your base.': 'पासा फेंकें। 6 आने पर गोटी बाहर निकलेगी।',
  'Three sixes in a row. Turn lost.': 'लगातार तीन छक्के। बारी गई।', '{0}: no legal move.': '{0}: कोई चाल नहीं।', 'Computer rolled {0}.': 'कंप्यूटर को {0} आया।',
  'Rolled {0}. Tap a glowing token.': '{0} आया। चमकती गोटी दबाएँ।', 'Captured!': 'गोटी कट गई!',
  'Player ID: {0}': 'खिलाड़ी ID: {0}', 'Played {0}, won {1}, win rate {2}%': 'खेले {0}, जीते {1}, जीत {2}%',
  'Saved': 'सेव हो गया', 'Could not save on this device.': 'इस डिवाइस पर सेव नहीं हुआ।', 'Upload a photo to use this token.': 'इस गोटी के लिए फ़ोटो डालें।',
  'Choose a JPG, PNG or WebP image.': 'JPG, PNG या WebP फ़ोटो चुनें।', 'Image must be 10 MB or smaller.': 'फ़ोटो 10 MB से छोटी होनी चाहिए।', 'That image could not be read.': 'यह फ़ोटो पढ़ी नहीं जा सकी।',
  'classic': 'क्लासिक', 'crown': 'ताज', 'star': 'सितारा', 'rocket': 'रॉकेट', 'football': 'फ़ुटबॉल', 'cat': 'बिल्ली', 'robot': 'रोबोट', 'photo': 'फ़ोटो'
};
let lang = 'en';
try { lang = localStorage.getItem('lang') || 'en'; } catch {}

export const t = (text, ...args) => ((lang === 'hi' && HI[text]) || text).replace(/\{(\d)\}/g, (_, i) => args[i]);
export const getLang = () => lang;

// Remember the fixed page text once, before any script changes it.
const fixed = [];
if (typeof document !== 'undefined') {
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) if (HI[walk.currentNode.nodeValue.trim()]) fixed.push([walk.currentNode, walk.currentNode.nodeValue.trim()]);
}
export function setLang(next) {
  lang = next;
  try { localStorage.setItem('lang', next); } catch {}
  document.documentElement.lang = next;
  for (const [node, en] of fixed) node.nodeValue = t(en) + ' ';
}
