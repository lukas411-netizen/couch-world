// The very first thing Couch World does (ship round 6b), before any other file has run: find out who the two kids
// are from the house's save, and start putting the game's words into the player's words (src/kids.ts, the same file
// as the house's). The house also leaves the made-up kids' portraits for the name tags and the swap badges.
import './app';     // ship round 8: the installed app's save copy must hear every write, so it comes before everything
import './store';
import { K } from './save';
import { setKids, kidsMade, installText } from './kids';

const read = (key: string): any => { try { return JSON.parse(localStorage.getItem(K(key)) || 'null'); } catch { return null; } };
import { SOLO, SOLO_KIDS } from './solo';
setKids(SOLO ? SOLO_KIDS : read('kmhouse.v1')?.kids);
installText();
// the two name tags are filled in here and not in the page, so a made-up pair never sees the ready-made names first
for (const [id, n] of [['pickKeira', SOLO ? SOLO_KIDS.keira.name : 'Keira'], ['pickMila', SOLO ? SOLO_KIDS.mila.name : 'Mila']]) { const b = document.querySelector(`#${id} b`); if (b) b.textContent = n; }
if (kidsMade() && !SOLO) {
  const f = read('kmhouse.kidfaces') || {};
  for (const who of ['keira', 'mila']) document.querySelectorAll<HTMLElement>(`.hero.${who} .face`).forEach((el) => { el.style.backgroundImage = typeof f[who] === 'string' && f[who].startsWith('data:image/') ? `url(${f[who]})` : 'none'; });
}
