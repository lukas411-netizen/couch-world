// PICKUPS ARE A BIG MOMENT (Luke 2026-12-07: "in a lot of games when you find power ups or coins it's a big show. Like a big
// sound maybe an animation or something like a particle effect ... Otherwise they kinda get lost in the game. I wanna be
// reminded I have another button! Only need ten to buy the halfway mark").
// Everything here is screen-side (HTML over the game), so it stays sharp on a phone and costs the GPU nothing:
//   ring()     a thin ring that bursts out from where the thing was picked up
//   sparks()   a handful of little four-point glints thrown out of it
//   flyTo()    the picked-up button jumps up big, then flies into the counter at the top
//   toast()    the line under the counter: "7/10  3 more for halfway"
//   banner()   a big word stamped across the top (CHEESE PUFF!, HALFWAY READY!)
//   meter()    the ring round the counter's button, filling toward ten
//   puffTimer() the cheese puff's own little clock beside the counter, draining over its 9 seconds
// The look lives in keira.html, style#pk.

export const HALF_PRICE = 10;      // ten buttons buy a start at the halfway mark of a level
export const HALF_M = 500;         // the halfway mark of a 1000 m level

const at = (layer: HTMLElement, cls: string, x: number, y: number, life: number) => {
  const el = document.createElement('i'); el.className = cls; el.style.left = x + 'px'; el.style.top = y + 'px';
  layer.appendChild(el); setTimeout(() => el.remove(), life); return el;
};

export function ring(layer: HTMLElement, x: number, y: number, kind: 'btn' | 'gold' | 'puff' = 'btn') {
  at(layer, 'pk-ring ' + kind, x, y, 800);
  if (kind !== 'btn') setTimeout(() => at(layer, 'pk-ring ' + kind + ' two', x, y, 800), 90);
}
export function sparks(layer: HTMLElement, x: number, y: number, n: number, kind: 'btn' | 'gold' | 'puff' = 'btn', reach = 70) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.5, d = reach * (0.7 + Math.random() * 0.5);
    const el = at(layer, 'pk-spark ' + kind + (kind === 'btn' && i % 2 ? ' red' : ''), x, y, 750);
    el.style.setProperty('--dx', (Math.cos(a) * d).toFixed(0) + 'px'); el.style.setProperty('--dy', (Math.sin(a) * d * 0.85).toFixed(0) + 'px');
    el.style.setProperty('--s', (0.6 + Math.random() * 0.7).toFixed(2)); el.style.animationDelay = (Math.random() * 60).toFixed(0) + 'ms';
  }
}

let flying = 0;
/** the button itself pops up big where it was grabbed, holds a beat, then flies into the counter; land() when it gets there */
export function flyTo(layer: HTMLElement, from: { x: number; y: number }, target: HTMLElement | null, land: () => void, cls = 'pk-fly nut') {
  const r = target?.getBoundingClientRect();
  if (!r || !r.width || flying >= 6) { land(); return; }
  const el = at(layer, cls, from.x, from.y, 1600); flying++;
  const tx = (cls === 'pk-fly nut' ? r.left + 16 : r.left + r.width / 2) - from.x, ty = r.top + r.height / 2 - from.y;
  // a button (Luke 2026-12-07: "spins around ... then shoots to the button tally"): up big, spins on the spot like a tossed coin,
  // then shoots into the tally. Anything else just arcs over.
  const btn = cls === 'pk-fly nut';
  const a = el.animate(btn ? [
    { transform: 'translate(-50%,-50%) perspective(240px) scale(.4) rotateY(0deg)', offset: 0, easing: 'cubic-bezier(.2,1.4,.5,1)' },
    { transform: 'translate(-50%,-50%) translateY(-46px) perspective(240px) scale(2.3) rotateY(180deg)', offset: 0.22 },
    { transform: 'translate(-50%,-50%) translateY(-50px) perspective(240px) scale(2.2) rotateY(720deg)', offset: 0.6, easing: 'cubic-bezier(.6,0,.9,.6)' },
    { transform: `translate(-50%,-50%) translate(${tx}px, ${ty}px) perspective(240px) scale(.9) rotateY(1080deg)`, offset: 1 },
  ] : [
    { transform: 'translate(-50%,-50%) scale(.4) rotate(0deg)', offset: 0 },
    { transform: 'translate(-50%,-50%) translateY(-26px) scale(1.5) rotate(200deg)', offset: 0.3 },
    { transform: 'translate(-50%,-50%) translateY(-22px) scale(1.4) rotate(260deg)', offset: 0.45 },
    { transform: `translate(-50%,-50%) translate(${tx}px, ${ty}px) scale(.8) rotate(540deg)`, offset: 1 },
  ], { duration: btn ? 1050 : 640, easing: btn ? 'linear' : 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' });
  let done = false; const fin = () => { if (done) return; done = true; flying--; el.remove(); land(); };
  a.onfinish = fin; setTimeout(fin, 1400);   // in case the page is hidden and the animation never ends
}

let toastEl: HTMLElement | null = null, toastT = 0;
/** the reminder under the counter. big = the count, small = what it is for */
export function toast(hud: HTMLElement, chip: HTMLElement | null, big: string, small: string, cls = '') {
  if (!toastEl) { toastEl = document.createElement('div'); toastEl.id = 'pkToast'; }
  if (toastEl.parentElement !== hud) hud.appendChild(toastEl);   // the climb's hud, or the start screen (document.body)
  toastEl.className = cls; toastEl.innerHTML = `<b>${big}</b><small>${small}</small>`;
  const r = chip?.getBoundingClientRect(); if (r && r.width) {   // under the counter, kept on the screen
    const w = toastEl.offsetWidth, vw = window.innerWidth; toastEl.style.left = Math.min(vw - w / 2 - 8, Math.max(w / 2 + 8, r.left + r.width / 2)) + 'px'; toastEl.style.top = (r.bottom + 8) + 'px'; }
  void toastEl.offsetWidth; toastEl.classList.add('on');
  clearTimeout(toastT); toastT = window.setTimeout(() => toastEl?.classList.remove('on'), 2200);
}
export function toastOff() { clearTimeout(toastT); toastEl?.classList.remove('on'); }

/** "7/10  3 more for halfway", or "Halfway ready" once there are ten */
export function buttonLine(have: number): [string, string, string] {
  if (have < HALF_PRICE) return [`${have}<i>/${HALF_PRICE}</i>`, `${HALF_PRICE - have} more for halfway`, ''];
  return ['Halfway ready', `${HALF_PRICE} buttons = start at ${HALF_M} m`, 'ready'];
}

let bannerEl: HTMLElement | null = null, bannerT = 0;
export function banner(text: string, sub = '', cls = '') {
  if (!bannerEl) { bannerEl = document.createElement('div'); bannerEl.id = 'pkBanner'; document.body.appendChild(bannerEl); }
  bannerEl.className = cls; bannerEl.innerHTML = `<b>${text}</b>${sub ? `<small>${sub}</small>` : ''}`;
  void bannerEl.offsetWidth; bannerEl.classList.add('on');
  clearTimeout(bannerT); bannerT = window.setTimeout(() => bannerEl?.classList.remove('on'), 1500);
}
export function bannerOff() { clearTimeout(bannerT); bannerEl?.classList.remove('on'); }

/** the ring round the counter's button: how far to the next ten */
export function meter(chip: HTMLElement | null, have: number) {
  if (!chip) return;
  const k = have >= HALF_PRICE ? HALF_PRICE : have % HALF_PRICE;
  chip.style.setProperty('--k', String(k)); chip.classList.toggle('pk-full', have >= HALF_PRICE);
}

let timerEl: HTMLElement | null = null;
/** the cheese puff's clock: left = seconds still to go of max. 0 hides it */
export function puffTimer(hud: HTMLElement, chip: HTMLElement | null, left: number, max: number) {
  if (left <= 0) { if (timerEl?.classList.contains('on')) timerEl.classList.remove('on'); document.body.classList.remove('pk-cheesy'); return; }
  if (!timerEl) { timerEl = document.createElement('div'); timerEl.id = 'pkPuff'; timerEl.innerHTML = '<u></u><i></i>'; hud.appendChild(timerEl); const g = document.createElement('div'); g.id = 'pkGlow'; document.body.appendChild(g); }
  if (!timerEl.classList.contains('on')) { const r = chip?.getBoundingClientRect(); if (r && r.width) { timerEl.style.left = (r.left - 52) + 'px'; timerEl.style.top = (r.top + r.height / 2) + 'px'; } }
  timerEl.classList.add('on'); document.body.classList.add('pk-cheesy');
  timerEl.style.setProperty('--f', Math.max(0, Math.min(1, left / max)).toFixed(3));
  timerEl.classList.toggle('low', left < 2.2);
}

/** a word stamped on the spot where something was picked up (BUTTON COLLECTED!), kept on the screen */
export function callout(layer: HTMLElement, x: number, y: number, text: string, cls = '') {
  const el = document.createElement('div'); el.className = 'pk-call ' + cls; el.textContent = text; layer.appendChild(el);
  const w = el.offsetWidth, vw = window.innerWidth; el.style.left = Math.min(vw - w / 2 - 8, Math.max(w / 2 + 8, x)) + 'px'; el.style.top = y + 'px';
  setTimeout(() => el.remove(), 1300);
}
