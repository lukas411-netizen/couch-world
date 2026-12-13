// FIRST TIME ON THE DRIVEWAY (Luke 2026-12-13): "the start of the driveway needs polish. It's the first thing people see."
// Two pieces, both OFF the play screen (first-time tags were taken out because they covered the game):
//  1. THE LESSON: after GO the very first time, the game holds still. A real hand comes up from the lower middle and flicks
//     toward the bug, over and over, until the player does it themselves (kids of 5 and 7 didn't know how to move).
//  2. HOW TO PLAY: the truck's OWNER'S MANUAL out of the glovebox (Luke 2026-12-13: "I like the owners manual, that's
//     clever"). One cream page, four taped photos that move (FLICK, SQUISH, GOO BELLIES, WATCH OUT) with Dad's marker notes.
//     SKIP or a tap closes it, the big GO starts. Opens by itself once, then from the "?" on every stop card.
// The hand is a THUMB (Luke: "an animated thumb doing the thumbing, that way you can hold the phone with the same hand"):
// it comes in from the bottom right like the hand holding the phone.
const P = 'plunge/ui/howto/';

/** wiper, hail, curve sign, pothole: little moving icons for the WATCH OUT card */
const HZ = [
  ['wiper', '<svg viewBox="0 0 60 60"><g class="hz-w"><path d="M10 50 A 36 36 0 0 1 50 10" fill="none" stroke="#1d1a14" stroke-width="7" stroke-linecap="round"/></g><circle cx="10" cy="50" r="6" fill="#555"/></svg>'],
  ['hail', '<svg viewBox="0 0 60 60"><g class="hz-h"><circle cx="18" cy="18" r="8" fill="#fff" stroke="#7a99aa" stroke-width="3"/><circle cx="40" cy="28" r="10" fill="#fff" stroke="#7a99aa" stroke-width="3"/><circle cx="20" cy="42" r="6" fill="#fff" stroke="#7a99aa" stroke-width="3"/></g></svg>'],
  ['curve', '<svg viewBox="0 0 60 60"><g class="hz-c"><rect x="12" y="12" width="36" height="36" rx="5" transform="rotate(45 30 30)" fill="#ff8a1f" stroke="#1d1a14" stroke-width="4"/><path d="M24 41 L24 31 Q24 23 32 23 L36 23" fill="none" stroke="#1d1a14" stroke-width="5"/><path d="M34 16 L42 23 L34 30 Z" fill="#1d1a14"/></g></svg>'],
  ['pothole', '<svg viewBox="0 0 60 60"><g class="hz-p"><ellipse cx="30" cy="36" rx="24" ry="12" fill="#3a3530"/><ellipse cx="30" cy="38" rx="18" ry="8" fill="#14110e"/><path d="M6 32 L2 26 M54 32 L58 24 M30 24 L28 16" stroke="#3a3530" stroke-width="3"/></g></svg>'],
];

const PHOTOS = [
  { w: 'flick it!', r: -4, art: `<div class="ha-scene"><img src="${P}scene.webp" alt=""><i class="ha-trail"></i><span class="ha-hand"><img src="${P}thumb.webp" alt=""></span></div>` },
  { w: 'squish!', r: 3, art: `<div class="ha-sq"><img class="b" src="${P}bug.webp" alt=""><img class="s" src="${P}splat.webp" alt=""></div>` },
  { w: 'keep the belly', r: 2, art: `<div class="ha-bel"><i style="background-image:url(plunge/belly/gold.webp)"></i><i style="background-image:url(plunge/belly/zap.webp)"></i></div>` },
  { w: 'watch out', r: -3, art: `<div class="ha-hz">${HZ.map(([k, s]) => `<span class="${k}">${s}</span>`).join('')}</div>` },
];

export const HOWTO_CSS = `
/* ---- the lesson: a real hand flicks toward the bug until the player does it */
#rd .lsn { position:absolute; inset:0; z-index:4; pointer-events:none; opacity:0; transition:opacity .3s; }
#rd .lsn.on { opacity:1; }
#rd .lsn .dim { position:absolute; inset:0; background:radial-gradient(ellipse 62vw 30vh at var(--sx) var(--sy), transparent 55%, rgba(8,12,28,.62) 100%); }
#rd .lsn .ring { position:absolute; left:var(--bx); top:var(--by); width:132px; height:132px; margin:-66px; border-radius:50%; border:6px solid #c4f23e; box-shadow:0 0 0 4px #173f05, 0 0 26px #c4f23e, inset 0 0 0 4px #173f05; animation:lsnRing 1.1s ease-in-out infinite; }
#rd .lsn .ring + .ring { border-width:3px; box-shadow:none; border-color:rgba(196,242,62,.6); animation:lsnRing2 1.1s ease-out infinite; }
@keyframes lsnRing { 0%,100% { transform:scale(1); } 50% { transform:scale(1.08); } }
@keyframes lsnRing2 { 0% { transform:scale(1); opacity:.9; } 100% { transform:scale(1.55); opacity:0; } }
#rd .lsn .wd { position:absolute; left:0; right:0; top:17%; text-align:center; font:400 min(64px,16vw)/1 var(--slab); color:#c4f23e; -webkit-text-stroke:10px #173f05; paint-order:stroke fill; filter:drop-shadow(0 5px 0 #173f05) drop-shadow(0 12px 12px rgba(0,0,0,.35)); transform:rotate(-3deg); }
#rd .lsn .wd em { display:inline-block; font-style:normal; animation:gLet .55s cubic-bezier(.3,1.6,.5,1) calc(.1s + var(--j) * 60ms) backwards, lsnWave 2.4s ease-in-out calc(.8s + var(--j) * 90ms) infinite; }
@keyframes lsnWave { 0%,70%,100% { transform:translateY(0) scale(1); } 80% { transform:translateY(-8px) scale(1.08,.94); } 90% { transform:translateY(0) scale(.96,1.05); } }
#rd .lsn .hd { position:absolute; left:var(--hx); top:var(--hy); width:0; height:0; }
#rd .lsn .hd .tr { position:absolute; left:0; top:-8px; height:16px; width:var(--len); border-radius:8px; transform-origin:8px 8px; transform:rotate(var(--ang)) scaleX(0); background:linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,.95)); animation:lsnTr 1.8s ease-in infinite; }
#rd .lsn .hd .tp { position:absolute; left:-22px; top:-22px; width:44px; height:44px; border-radius:50%; border:4px solid #fff; opacity:0; animation:lsnTap 1.8s ease-out infinite; }
#rd .lsn .hd .hn { position:absolute; left:0; top:0; width:min(56vw,250px); animation:lsnHand 1.8s cubic-bezier(.45,0,.3,1) infinite; filter:drop-shadow(0 14px 14px rgba(0,0,0,.45)); }
#rd .lsn .hd .hn img { display:block; width:100%; margin:-8% 0 0 -12%; transform:rotate(var(--tilt)); transform-origin:12% 8%; }
@keyframes lsnHand { 0% { transform:translate(30px,60px) rotate(6deg); opacity:0; } 14% { transform:translate(0,0) scale(1); opacity:1; } 24% { transform:translate(0,0) scale(.97); } 46% { transform:translate(var(--dx),var(--dy)) scale(.97); opacity:1; } 62% { transform:translate(calc(var(--dx) * 1.15),calc(var(--dy) * 1.15 - 18px)) scale(1.06); opacity:1; } 78%,100% { transform:translate(calc(var(--dx) * 1.15),calc(var(--dy) * 1.15 - 30px)) scale(1.08); opacity:0; } }
@keyframes lsnTr { 0%,24% { transform:rotate(var(--ang)) scaleX(0); opacity:1; } 46% { transform:rotate(var(--ang)) scaleX(1); opacity:1; } 72%,100% { transform:rotate(var(--ang)) scaleX(1); opacity:0; } }
@keyframes lsnTap { 0%,14% { transform:scale(.4); opacity:0; } 20% { transform:scale(.8); opacity:.9; } 40%,100% { transform:scale(1.5); opacity:0; } }
#rd .lsn.nope .hd .hn { animation:lsnNope .4s ease-in-out, lsnHand 1.8s cubic-bezier(.45,0,.3,1) .4s infinite; }
@keyframes lsnNope { 0%,100% { transform:translate(0,0); opacity:1; } 25% { transform:translate(-14px,0) rotate(-6deg); } 75% { transform:translate(14px,0) rotate(6deg); } }

/* ---- the "?" on the stop card */
#rd .htq { all:unset; position:absolute; right:calc(14px + env(safe-area-inset-right)); top:calc(14px + env(safe-area-inset-top)); z-index:7; width:50px; height:50px; border-radius:50%; cursor:pointer; display:none; place-items:center;
  background:radial-gradient(circle at 34% 28%, #eaff8a, #9be02a 45%, #4f9e10 85%); box-shadow:inset 0 -6px 0 rgba(23,63,5,.45), inset 0 4px 8px rgba(255,255,255,.6), 0 5px 0 #173f05, 0 0 18px rgba(196,242,62,.5);
  font:400 30px/1 var(--slab); color:#fffbea; -webkit-text-stroke:6px #173f05; paint-order:stroke fill; animation:htqBob 2.4s ease-in-out infinite; touch-action:manipulation; }
#rd .htq.on { display:grid; }
#rd .htq:active { transform:scale(.88); }
@keyframes htqBob { 0%,100% { transform:translateY(0) rotate(-4deg); } 50% { transform:translateY(-4px) rotate(4deg); } }

/* ---- HOW TO PLAY: the owner's manual */
#rd .hto { position:absolute; inset:0; z-index:6; display:none; background:rgba(10,16,34,.55); -webkit-backdrop-filter:blur(9px) saturate(1.3); backdrop-filter:blur(9px) saturate(1.3); }
#rd .hto.on { display:block; animation:htoIn .3s ease-out; }
@keyframes htoIn { from { opacity:0; } to { opacity:1; } }
#rd .hto .skip { all:unset; position:absolute; right:calc(16px + env(safe-area-inset-right)); top:calc(18px + env(safe-area-inset-top)); z-index:2; padding:9px 18px; border-radius:99px; background:rgba(255,255,255,.16); border:2px solid rgba(255,255,255,.55); color:#fff; font:900 16px/1 'Nunito',sans-serif; letter-spacing:.08em; cursor:pointer; }
#rd .hto .man { position:absolute; left:50%; top:calc(66px + env(safe-area-inset-top)); width:min(92vw,370px); margin-left:calc(min(92vw,370px) / -2); padding:14px 12px 18px; border-radius:8px; color:#2a241b;
  background:linear-gradient(180deg,#f8f1dc,#efe5c8); box-shadow:0 2px 0 #d8cba6, 0 4px 0 #e9dfc1, 0 6px 0 #d8cba6, 0 18px 34px rgba(0,0,0,.5); animation:manIn .55s cubic-bezier(.3,1.4,.5,1); transform:rotate(-1.2deg); }
@keyframes manIn { 0% { transform:translateY(60vh) rotate(8deg); } 100% { transform:translateY(0) rotate(-1.2deg); } }
#rd .hto .man::before { content:''; position:absolute; left:0; top:0; bottom:0; width:16px; border-radius:8px 0 0 8px; background:repeating-linear-gradient(180deg, transparent 0 14px, rgba(80,60,30,.25) 14px 16px); }
#rd .hto .man h3 { margin:0; text-align:center; font:400 min(30px,7.6vw)/1 var(--slab); color:#c8352f; letter-spacing:.02em; }
#rd .hto .man .s { text-align:center; font:900 11px/1 'Nunito',sans-serif; letter-spacing:.2em; color:#7a6a5a; margin:6px 0 10px; }
#rd .hto .ps { position:relative; z-index:1; display:grid; grid-template-columns:1fr 1fr; gap:min(3.6vh,22px) 12px; padding:6px 6px 0 14px; }
#rd .hto .pol { position:relative; background:#fff; padding:7px 7px 0; box-shadow:0 4px 10px rgba(0,0,0,.28); transform:rotate(var(--r)); animation:polIn .5s cubic-bezier(.3,1.5,.5,1) calc(.25s + var(--i) * .12s) backwards; }
@keyframes polIn { 0% { transform:scale(.5) rotate(calc(var(--r) * 4)); opacity:0; } 100% { transform:scale(1) rotate(var(--r)); opacity:1; } }
#rd .hto .pol .art { position:relative; height:min(17vh,138px); overflow:hidden; background:#cfe4f7; }
#rd .hto .pol p { margin:0; height:min(4.8vh,36px); display:flex; align-items:center; justify-content:center; font:400 min(19px,4.6vw)/1 'Permanent Marker',cursive; color:#1d1a14; white-space:nowrap; }
#rd .hto .pol .tape { position:absolute; left:50%; top:-11px; width:64px; height:22px; margin-left:-32px; background:rgba(240,220,150,.82); transform:rotate(-4deg); box-shadow:0 1px 2px rgba(0,0,0,.15); z-index:2; }
#rd .hto .pol:nth-child(even) .tape { transform:rotate(5deg); }
#rd .hto .man::after { content:''; position:absolute; left:18px; bottom:10px; width:70px; height:70px; border-radius:50%; border:6px solid rgba(120,80,40,.16); box-shadow:inset 0 0 0 2px rgba(120,80,40,.08); transform:scaleY(.9) rotate(20deg); pointer-events:none; }   /* Dad's coffee ring */
#rd .hto .sig { margin:12px 10px 0 0; text-align:right; font:400 min(16px,4vw)/1 'Permanent Marker',cursive; color:#3a5ea8; transform:rotate(-3deg); }
/* card 1: the hand flicks across a real moment of the game */
#rd .ha-scene img { width:100%; height:100%; object-fit:cover; }
#rd .ha-scene .ha-hand { position:absolute; left:40%; top:66%; width:48%; animation:haHand 1.8s cubic-bezier(.45,0,.3,1) infinite; filter:drop-shadow(0 8px 8px rgba(0,0,0,.4)); }
#rd .ha-scene .ha-hand img { display:block; width:100%; height:auto; margin:-8% 0 0 -12%; transform-origin:12% 8%; }
#rd .ha-scene .ha-trail { position:absolute; left:40%; top:66%; width:26%; height:10px; margin-top:-5px; border-radius:6px; transform-origin:0 50%; transform:rotate(-24deg) scaleX(0); background:linear-gradient(90deg, rgba(255,255,255,0), #fff); animation:haTr 1.8s ease-in infinite; }
@keyframes haHand { 0% { transform:translate(10%,30%) rotate(8deg); opacity:0; } 14% { transform:translate(0,0) rotate(0); opacity:1; } 24% { transform:translate(0,0) scale(.98); } 48% { transform:translate(28%,-26%) rotate(-10deg) scale(.98); opacity:1; } 64% { transform:translate(32%,-30%) rotate(-12deg) scale(1.03); opacity:1; } 80%,100% { transform:translate(40%,0) rotate(-4deg); opacity:0; } }
@keyframes haTr { 0%,24% { transform:rotate(-24deg) scaleX(0); opacity:1; } 48% { transform:rotate(-24deg) scaleX(1); opacity:1; } 72%,100% { transform:rotate(-24deg) scaleX(1); opacity:0; } }
/* card 2: bug, then SQUISH */
#rd .ha-sq { position:absolute; inset:0; background:#cfe4f7; }
#rd .ha-sq img { position:absolute; left:50%; top:50%; width:auto; height:100%; transform:translate(-50%,-50%); }
#rd .ha-sq .b { animation:haBug 2.2s ease-in-out infinite; }
#rd .ha-sq .s { animation:haSplat 2.2s cubic-bezier(.3,1.6,.5,1) infinite; }
@keyframes haBug { 0%,8% { transform:translate(-50%,-50%) scale(1); opacity:1; } 20% { transform:translate(-50%,-50%) scale(1.04,.96) rotate(-4deg); } 32% { transform:translate(-50%,-50%) scale(.97,1.03) rotate(4deg); } 44% { transform:translate(-50%,-50%) scale(1.25,.6); opacity:1; } 48%,100% { transform:translate(-50%,-50%) scale(1.3,.5); opacity:0; } }
@keyframes haSplat { 0%,44% { transform:translate(-50%,-50%) scale(.2); opacity:0; } 54% { transform:translate(-50%,-50%) scale(1.15); opacity:1; } 64% { transform:translate(-50%,-50%) scale(.96); } 72%,90% { transform:translate(-50%,-50%) scale(1); opacity:1; } 100% { transform:translate(-50%,-50%) scale(1); opacity:0; } }
/* card 3: the bellies turning on their stands (24-frame sheets) */
#rd .ha-bel { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; gap:4%; background:radial-gradient(circle at 50% 60%, #3a4f78, #1c2742); }
#rd .ha-bel i { width:47%; aspect-ratio:1; background-size:2400% 100%; background-repeat:no-repeat; animation:haBel 2s steps(23) infinite; }
#rd .ha-bel i + i { animation-delay:-1s; }
@keyframes haBel { from { background-position:0 0; } to { background-position:100% 0; } }
/* card 4: hazards, each doing its thing */
#rd .ha-hz { position:absolute; inset:0; display:grid; grid-template-columns:1fr 1fr; place-items:center; background:#ffd23c; background:repeating-conic-gradient(from 0deg at 50% 50%, #ffcf3a 0 12deg, #ffb21f 12deg 24deg); }
#rd .ha-hz span { width:76%; aspect-ratio:1; border-radius:50%; background:#fffbea; border:3px solid #173f05; box-shadow:0 3px 0 #173f05; display:grid; place-items:center; }
#rd .ha-hz svg { width:72%; height:72%; overflow:visible; }
#rd .ha-hz .hz-w { transform-origin:10px 50px; animation:hzW 1.4s ease-in-out infinite; }
#rd .ha-hz .hz-h { animation:hzH .9s ease-in infinite; }
#rd .ha-hz .hz-c { transform-origin:30px 30px; animation:hzC 1.6s ease-in-out infinite; }
#rd .ha-hz .hz-p { transform-origin:30px 40px; animation:hzP 1.2s ease-in-out infinite; }
@keyframes hzW { 0%,100% { transform:rotate(-38deg); } 50% { transform:rotate(18deg); } }
@keyframes hzH { 0% { transform:translateY(-14px); opacity:0; } 30% { opacity:1; } 80% { transform:translateY(4px); } 90% { transform:translateY(1px) scale(1.04,.94); } 100% { transform:translateY(4px); opacity:0; } }
@keyframes hzC { 0%,100% { transform:rotate(-10deg); } 50% { transform:rotate(10deg); } }
@keyframes hzP { 0%,60%,100% { transform:scale(1); } 70% { transform:scale(1.12,.85); } 80% { transform:scale(.94,1.08); } }
`;

export const LESSON_HTML = `<div class="lsn"><div class="dim"></div><div class="ring"></div><div class="ring"></div><div class="wd">${[...'FLICK!'].map((c, j) => `<em style="--j:${j}">${c}</em>`).join('')}</div><div class="hd"><i class="tr"></i><i class="tp"></i><span class="hn"><img src="${P}thumb.webp" alt=""></span></div></div>`;
export const HOWTO_HTML = `<button class="htq" aria-label="How to play">?</button><div class="hto" role="dialog" aria-label="How to play"><button class="skip">SKIP</button><div class="man"><h3>OWNER’S MANUAL</h3><div class="s">ROAD TRIP · KEEP IN GLOVEBOX</div><div class="ps">${PHOTOS.map((c, i) => `<div class="pol" style="--r:${c.r}deg;--i:${i}"><i class="tape"></i><div class="art">${c.art}</div><p>${c.w}</p></div>`).join('')}</div><div class="sig">— Dad</div></div></div>`;

/** the manual: a tap anywhere or SKIP closes it; the big GO sits on top and starts */
export class HowTo {
  private el: HTMLElement; private q: HTMLElement;
  open = false;
  constructor(root: HTMLElement, private o: { click: () => void; closed: () => void }) {
    this.el = root.querySelector('.hto') as HTMLElement; this.q = root.querySelector('.htq') as HTMLElement;
    for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchmove']) this.el.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    this.q.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); this.o.click(); this.show(); });
    this.el.addEventListener('click', () => { this.o.click(); this.hide(); });
  }
  show() { this.open = true; this.el.classList.remove('on'); void this.el.offsetWidth; this.el.classList.add('on'); this.q.classList.remove('on'); }
  hide() { if (!this.open) return; this.open = false; this.el.classList.remove('on'); this.o.closed(); }
  /** the "?" shows on the stop card only */
  ask(on: boolean) { this.q.classList.toggle('on', on && !this.open); }
}
