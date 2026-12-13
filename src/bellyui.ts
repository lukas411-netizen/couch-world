// Goo bellies on screen (Luke 2026-12-13): the big catch moment, the quick zip home, and the glovebox they live in.
// The bellies are 3D toys (src/bellies.ts) baked into looping sprite strips (tools/belly/strip.cjs -> public/plunge/belly/<key>.webp).
import { BELLIES, BELLY_BY, type BellyKey } from './bellies';

const N = 24;   // frames in a strip
export const BELLY_KEYS = BELLIES.map((b) => b.key);
export const bellyTotal = () => BELLIES.length;

/** a looping belly sprite, px square */
export function bellySprite(key: BellyKey, px: number, cls = '') {
  return `<i class="gbs ${cls}" style="--s:${px}px;background-image:url(plunge/belly/${key}.webp)"></i>`;
}

export const BELLY_CSS = `
#rd .gbs { display:block; width:var(--s); height:var(--s); background-repeat:no-repeat; background-size:calc(${N} * var(--s)) var(--s); animation:rdGbS 1.6s steps(${N}) infinite; flex:none; }
@keyframes rdGbS { from { background-position:0 0; } to { background-position:calc(-${N} * var(--s)) 0; } }
#rd .gbs.sil { filter:brightness(0) opacity(.5); animation-play-state:paused; }
/* the quick zip home and the count chip */
#rd .gbz { position:absolute; z-index:7; left:0; top:0; pointer-events:none; filter:drop-shadow(0 0 12px var(--c)) drop-shadow(0 0 4px #fff); }
#rd .gbz s { position:absolute; left:50%; top:50%; width:14px; height:14px; margin:-7px; background:#fff4b8; clip-path:polygon(50% 0,61% 39%,100% 50%,61% 61%,50% 100%,39% 61%,0 50%,39% 39%); animation:rdSpk .9s ease-out infinite; transform:rotate(var(--a)) translateY(-50px); }
/* the end card: the belly you got this run */
#rd .gbr { display:flex; align-items:center; justify-content:center; gap:6px; margin:8px auto 4px; padding:4px 14px 4px 6px; border-radius:16px; background:radial-gradient(circle at 18% 50%, rgba(255,214,90,.45), rgba(255,214,90,0) 60%), #f3ead2; box-shadow:inset 0 0 0 2px #e2cf96; width:max-content; max-width:100%; animation:rdRwPop .5s .5s cubic-bezier(.2,1.6,.4,1) backwards; }
#rd .gbr .gbs { margin:-10px -6px -8px; filter:drop-shadow(0 0 8px rgba(255,220,120,.9)); }
#rd .gbr span { display:flex; flex-direction:column; align-items:flex-start; text-align:left; }
#rd .gbr small { font:900 11px/1 'Nunito',system-ui,sans-serif; letter-spacing:.14em; color:#2f8a4f; }
#rd .gbr b { font:400 20px/1.1 var(--slab); color:#231a1a; margin:2px 0; }
#rd .gbr i { font:900 10px/1 'Nunito',system-ui,sans-serif; letter-spacing:.14em; color:#8a7a68; font-style:normal; }
#rd .gbc { position:absolute; z-index:7; right:96px; bottom:calc(var(--dash, 120px) + 18px); display:flex; align-items:center; gap:4px; background:#fbf8f0; border-radius:20px; padding:3px 11px 3px 3px; font:400 18px/1 var(--slab); color:#231a1a; box-shadow:0 0 16px 4px var(--c), 0 3px 0 rgba(0,0,0,.3); pointer-events:none; animation:rdRwPop .4s cubic-bezier(.2,1.6,.4,1) backwards; }
#rd .gbc.out { opacity:0; transform:translateY(10px); transition:opacity .3s, transform .3s; }
/* the map's glovebox button */
#rd .map .ms .gbx { position:relative; width:46px; height:32px; border-radius:8px; background:linear-gradient(#7a3a2a,#4a2218); box-shadow:inset 0 2px 0 rgba(255,255,255,.18), 0 3px 0 rgba(0,0,0,.3); justify-content:center; cursor:pointer; }
#rd .map .ms .gbx:before { content:''; width:20px; height:5px; border-radius:3px; background:linear-gradient(#eef2f6,#8a9098); }
#rd .map .ms .gbx b { position:absolute; right:-8px; top:-9px; min-width:21px; height:21px; border-radius:11px; background:#c8352f; color:#fff; font:400 13px/21px var(--slab); text-align:center; padding:0 4px; box-shadow:0 2px 0 rgba(0,0,0,.3); }
#rd .map .ms .gbx.nw { animation:rdGbGlow .9s ease-in-out infinite alternate; }
@keyframes rdGbGlow { from { box-shadow:inset 0 2px 0 rgba(255,255,255,.18), 0 3px 0 rgba(0,0,0,.3), 0 0 6px 2px rgba(255,210,60,.5); } to { box-shadow:inset 0 2px 0 rgba(255,255,255,.18), 0 3px 0 rgba(0,0,0,.3), 0 0 22px 9px rgba(255,210,60,.95); } }
/* the glovebox */
#rd .gbo { position:absolute; inset:0; z-index:30; background:rgba(14,12,30,.84); display:flex; flex-direction:column; align-items:center; justify-content:center; animation:rdRwIn .2s ease-out; padding:0 14px; }
#rd .gbo.out { opacity:0; transition:opacity .2s; }
#rd .gbo h3 { margin:0; background:#231a1a; color:#fbf8f0; font:400 30px/1 var(--slab); padding:10px 14px 7px; border:3px solid #fbf8f0; transform:rotate(-1.5deg); }
#rd .gbo h4 { margin:9px 0 14px; color:#ffd23c; font:900 14px/1 'Nunito',system-ui,sans-serif; letter-spacing:.16em; }
#rd .gbo .fc { position:relative; width:min(92vw,360px); border-radius:22px 22px 8px 8px; background:linear-gradient(#7a3a2a,#5a2a1e 60%,#4a2218); box-shadow:inset 0 3px 0 rgba(255,255,255,.18), 0 6px 0 rgba(0,0,0,.35); padding:24px 16px 14px; animation:rdGbOpen .35s cubic-bezier(.2,1.4,.4,1) backwards; }
@keyframes rdGbOpen { from { transform:scale(.7) rotateX(30deg); opacity:0; } }
#rd .gbo .fc:before { content:''; position:absolute; left:10px; right:10px; top:9px; height:4px; border-radius:2px; background:linear-gradient(90deg,#9aa0a8,#eef2f6,#9aa0a8); }
#rd .gbo .cv { position:relative; border-radius:12px; background:radial-gradient(ellipse at 50% -10%,#ffe7a8 0,#b98a4a 24%,#3a2318 64%,#1e120c 100%); box-shadow:inset 0 10px 18px rgba(0,0,0,.6), inset 0 -6px 10px rgba(0,0,0,.5); padding:16px 6px 0; display:grid; grid-template-columns:repeat(4, 1fr); }
#rd .gbo .cv:after { content:''; position:absolute; left:0; right:0; bottom:0; height:36px; border-radius:0 0 12px 12px; background:linear-gradient(#3b5d3a,#2a4429); z-index:0; }
#rd .gbo .bl { all:unset; position:relative; z-index:1; display:flex; flex-direction:column; align-items:center; cursor:pointer; padding-bottom:8px; -webkit-tap-highlight-color:transparent; }
#rd .gbo .bl .q { position:absolute; top:28%; font:400 28px/1 var(--slab); color:#ffd23c; -webkit-text-stroke:3px #14122a; paint-order:stroke; }
#rd .gbo .bl em { position:absolute; top:2px; right:2px; font:400 13px/1 var(--slab); color:#fff; background:#c8352f; border-radius:10px; padding:4px 6px 3px; font-style:normal; }
#rd .gbo .tp { margin-top:-4px; background:#f1e3a8; font:400 13px/1 'Permanent Marker',var(--slab); color:#2a2118; padding:5px 6px 3px; transform:rotate(-2deg); box-shadow:0 1px 2px rgba(0,0,0,.25); white-space:nowrap; letter-spacing:.02em; }
#rd .gbo .bl:nth-child(even) .tp { transform:rotate(2.5deg); }
#rd .gbo .dr { width:min(96vw,372px); height:46px; margin-top:-2px; background:linear-gradient(#3e1d14,#5a2a1e); border-radius:0 0 18px 18px; transform:perspective(400px) rotateX(48deg); transform-origin:top; box-shadow:0 8px 0 rgba(0,0,0,.35); display:flex; align-items:center; justify-content:center; }
#rd .gbo .dr:after { content:''; width:70px; height:12px; border-radius:6px; background:linear-gradient(#eef2f6,#8a9098); }
#rd .gbo .gsay { margin-top:18px; min-height:62px; width:min(88vw,340px); background:#fbf8f0; border:3px solid #14122a; border-radius:14px; padding:8px 13px; font:800 16px/1.3 'Nunito',system-ui,sans-serif; color:#231a1a; box-shadow:0 4px 0 rgba(0,0,0,.3); }
#rd .gbo .gsay u { display:block; text-decoration:none; font:900 11px/1 'Nunito',system-ui,sans-serif; letter-spacing:.14em; color:#c8352f; margin-bottom:3px; }
#rd .gbo .x { all:unset; margin-top:18px; color:#fbf8f0; font:900 13px/1 'Nunito',system-ui,sans-serif; letter-spacing:.2em; opacity:.75; padding:10px 18px; cursor:pointer; }
`;

const css = (c: number) => '#' + c.toString(16).padStart(6, '0');
const SPK = (n: number, d = 0.2) => Array.from({ length: n }, (_, i) => `<s style="--a:${i * (360 / n) + 15}deg;animation-delay:${(d + i * 0.07).toFixed(2)}s"></s>`).join('');

/** you got one: the belly pops out of the bug, spins, and flies down into the glovebox while the game goes on */
export function bellyZip(root: HTMLElement, key: BellyKey, from: { x: number; y: number }, to: { x: number; y: number }, done?: () => void) {
  const d = BELLY_BY[key], r = root.getBoundingClientRect(), px = 96, fx = from.x - r.left - px / 2, fy = from.y - r.top - px / 2, tx = to.x - r.left - px / 2, ty = to.y - r.top - px / 2;
  const e = document.createElement('div'); e.className = 'gbz'; e.style.setProperty('--c', css(d.col)); e.innerHTML = bellySprite(key, px) + SPK(6, 0);
  root.appendChild(e);
  e.animate([
    { transform: `translate(${fx}px, ${fy}px) scale(.2) rotate(0deg)`, opacity: 1 },
    { transform: `translate(${fx}px, ${fy - 46}px) scale(1.2) rotate(-20deg)`, opacity: 1, offset: 0.22, easing: 'ease-in-out' },
    { transform: `translate(${fx}px, ${fy - 52}px) scale(1.05) rotate(20deg)`, opacity: 1, offset: 0.38, easing: 'cubic-bezier(.5,0,.8,.5)' },
    { transform: `translate(${tx}px, ${ty}px) scale(.3) rotate(560deg)`, opacity: 1, offset: 0.94 },
    { transform: `translate(${tx}px, ${ty}px) scale(.1) rotate(600deg)`, opacity: 0 },
  ], { duration: 1150, fill: 'forwards' });
  setTimeout(() => { e.remove(); done?.(); }, 1150);
}

/** the little chip that lands on the dash: the belly and how many */
export function bellyChip(root: HTMLElement, key: BellyKey, txt: string) {
  root.querySelector('.gbc')?.remove();
  const e = document.createElement('div'); e.className = 'gbc'; e.style.setProperty('--c', css(BELLY_BY[key].col) + 'aa'); e.innerHTML = `${bellySprite(key, 34)}${txt}`; root.appendChild(e);
  setTimeout(() => { e.classList.add('out'); setTimeout(() => e.remove(), 320); }, 1800);
}

/** the glovebox: every belly you have, the ones you don't as shadows */
export function glovebox(root: HTMLElement, got: Record<string, number>, onClose: () => void, click?: () => void) {
  const have = BELLIES.filter((b) => got[b.key]).length;
  const e = document.createElement('div'); e.className = 'gbo';
  const cells = BELLIES.map((b, i) => { const n = got[b.key] || 0; return `<button class="bl" data-i="${i}">${bellySprite(b.key, 86, n ? '' : 'sil')}${n ? (n > 1 ? `<em>×${n}</em>` : '') : '<span class="q">?</span>'}<span class="tp">${n ? b.tag : '???'}</span></button>`; }).join('');
  const intro = have ? 'Tap one.' : 'Empty. Except for a napkin and a fuse.';
  e.innerHTML = `<h3>THE GLOVEBOX</h3><h4>${have} OF ${BELLIES.length} GOO BELLIES</h4><div class="fc"><div class="cv">${cells}</div></div><div class="dr"></div><div class="gsay"><u>DAD</u>${intro}</div><button class="x">CLOSE</button>`;
  const sayEl = e.querySelector(".gsay") as HTMLElement;
  const close = () => { e.classList.add('out'); setTimeout(() => { e.remove(); onClose(); }, 200); };
  e.addEventListener('pointerdown', (ev) => ev.stopPropagation());
  e.addEventListener('click', (ev) => {
    ev.stopPropagation(); const t = ev.target as HTMLElement, bl = t.closest('.bl') as HTMLElement | null; click?.();
    if (bl) { const b = BELLIES[+bl.dataset.i!], n = got[b.key] || 0; sayEl.innerHTML = n ? `<u>${b.name}</u>From ${b.who}. ${n > 1 ? `Got ${n} of these.` : 'Only got the one.'} ${b.about}` : `<u>???</u>${b.hint}`; return; }
    if (t.closest('.x') || t === e) close();
  });
  root.appendChild(e);
}
