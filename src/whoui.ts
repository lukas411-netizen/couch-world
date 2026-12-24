// Choose your character (Luke 2026-12-22: "Can we have a choose your character added to the home page"). The round face on the road map opens it.
// The pick is kept in cw.road.who and the page loads again with that character (models load once, at the start).
import { CHARS, WHO, ONECAST } from './plunge';

export const WHO_CSS = `
#rd .map .who { position:absolute; z-index:6; left:8px; bottom:10px; width:74px; padding:0; border:0; background:none; cursor:pointer; text-align:center; animation:rdRwPop .45s .2s cubic-bezier(.2,1.6,.4,1) backwards; }
#rd .map .who i { display:block; width:66px; height:66px; margin:0 auto; border-radius:50%; background:#fbf8f0 center/cover no-repeat; border:4px solid #fbf8f0; box-shadow:0 4px 0 rgba(0,0,0,.35), 0 0 0 2px #14122a; }
#rd .map .who b { display:inline-block; margin-top:-9px; position:relative; padding:3px 8px 2px; border-radius:9px; background:#ffd23c; color:#14122a; font:400 10px/1 var(--slab); letter-spacing:.06em; box-shadow:0 2px 0 rgba(0,0,0,.3), 0 0 0 2px #14122a; }
#rd .whp { position:absolute; inset:0; z-index:30; display:grid; place-items:center; background:rgba(20,18,42,.72); animation:rdWhIn .2s ease-out; }
@keyframes rdWhIn { from { opacity:0; } }
#rd .whp .bx { width:min(92vw,380px); background:#fbf8f0; border-radius:22px; padding:16px 14px 14px; box-shadow:0 8px 0 rgba(0,0,0,.35), 0 0 0 3px #14122a; text-align:center; animation:rdRwPop .35s cubic-bezier(.2,1.6,.4,1) backwards; }
#rd .whp h3 { margin:0 0 12px; font:400 22px/1 var(--slab); color:#14122a; letter-spacing:.03em; }
#rd .whp .gr { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
#rd .whp button.ch { position:relative; padding:0 0 8px; border:0; border-radius:16px; background:#efe6cf; box-shadow:0 4px 0 rgba(0,0,0,.25), 0 0 0 2px #14122a; overflow:hidden; cursor:pointer; min-height:44px; }
#rd .whp button.ch i { display:block; width:100%; aspect-ratio:1; background:center/cover no-repeat; }
#rd .whp button.ch b { display:block; margin-top:8px; font:400 16px/1 var(--slab); color:#14122a; }
#rd .whp button.ch.on { background:#bff05a; box-shadow:0 4px 0 rgba(0,0,0,.25), 0 0 0 4px #2f8a1f; }
#rd .whp button.ch.on::after { content:'✓'; position:absolute; right:8px; top:8px; width:30px; height:30px; border-radius:50%; background:#3fb02a; color:#fff; font:900 20px/30px 'Nunito',system-ui,sans-serif; box-shadow:0 0 0 2px #14122a; }
#rd .whp button.ch.soon i { filter:grayscale(.85) brightness(.8); }
#rd .whp button.ch.soon::after { content:'COMING SOON'; position:absolute; left:50%; top:38%; transform:translate(-50%,-50%) rotate(-8deg); padding:5px 9px 4px; border-radius:8px; background:#14122a; color:#ffd23c; font:400 12px/1 var(--slab); white-space:nowrap; }
#rd .whp .x { margin-top:14px; padding:10px 26px; min-height:44px; border:0; border-radius:14px; background:#14122a; color:#fbf8f0; font:400 15px/1 var(--slab); cursor:pointer; }
`;

const pic = (id: string) => `plunge/who/${ONECAST ? 'one-' : ''}${id}.webp`;
export const whoButton = () => `<button class="who" aria-label="Choose your character"><i style="background-image:url(${pic(WHO)})"></i><b>CHANGE</b></button>`;

/** the picker card. A tap on another ready character keeps it and loads the game again as them */
export function whoPicker(host: HTMLElement, click: () => void) {
  host.querySelector('.whp')?.remove();
  const el = document.createElement('div'); el.className = 'whp';
  el.innerHTML = `<div class="bx"><h3>WHO'S ON THE PLUNGER?</h3><div class="gr">${CHARS.map((c) => `<button class="ch${c.id === WHO ? ' on' : ''}${c.soon ? ' soon' : ''}" data-id="${c.id}"><i style="background-image:url(${pic(c.id)})"></i><b>${c.name}</b></button>`).join('')}</div><button class="x">BACK</button></div>`;
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    const t = e.target as HTMLElement, b = t.closest('button.ch') as HTMLElement | null;
    if (b && !b.classList.contains('soon') && b.dataset.id !== WHO) {
      click(); try { localStorage.setItem('cw.road.who', b.dataset.id!); } catch { /* storage blocked */ }
      const u = new URL(location.href); u.searchParams.delete('who'); location.replace(u.toString()); return;
    }
    if (t === el || t.closest('.x') || (b && b.dataset.id === WHO)) { click(); el.remove(); }
  });
  for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend']) el.addEventListener(ev, (e) => e.stopPropagation());
  host.appendChild(el);
}
