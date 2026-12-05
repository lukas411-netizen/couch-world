// THE STUDIO (Luke 2026-12-05): the real game plays on the left, and on the right Luke changes how things look, live.
// Save writes src/tuning.json (vite.config.ts does the writing), which the game reads (tuning.ts). This page is only for
// Luke's PC: it is not part of the built game.
import * as THREE from 'three';
import { LIFE } from '../life';
import { Audio as GameAudio, SFX, SFX_ALL, STOCK, STYLES, type SfxGroup } from '../audio';
import { movesPanel } from './moves';
import { dadPanel, dadStage, dadBar, dadFile, pruneDad, dadPhoto } from './dad';
import { ideaPanel, ideaStage, addPhoto } from './ideas';
import './retarget';
import { TUNE, setTune, PRINTS, partsOf, type Tune, type PartTune, type Field } from '../tuning';

const NAMES: Record<string, string> = { trex: 'Toy T-rex', cookie: 'Bitten cookie', sock: 'Lone sock', honeyDo: 'Honey-do list', bill: 'The bill', phone: 'Work calling', garbage: 'Garbage night', vacuum: 'The vacuum', alarm: 'Alarm clock', chirper: 'Smoke detector', dishes: 'The dishes', engine: 'Check engine' };
const SHAPES: Record<string, string> = { RoundedBoxGeometry: 'block', BoxGeometry: 'bar', SphereGeometry: 'ball', CapsuleGeometry: 'pill', CylinderGeometry: 'tube', TorusGeometry: 'ring', PlaneGeometry: 'flat piece', ConeGeometry: 'cone', ShapeGeometry: 'flat shape', TubeGeometry: 'hose', CircleGeometry: 'disc', BufferGeometry: 'fold' };
const SWATCHES = ['#ffffff', '#f7f4ea', '#15121a', '#2a2d36', '#9aa0a8', '#d8342c', '#ff8a1f', '#ffe14a', '#35b06a', '#2f7fe0', '#7a3cff', '#ff5fa2'];

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> & { cls?: string } = {}, ...kids: (Node | string)[]) {
  const e = document.createElement(tag); const { cls, ...rest } = props as any; if (cls) e.className = cls; Object.assign(e, rest); for (const k of kids) e.append(k); return e;
}

// ---------------------------------------------------------------- what is being changed
const DRAFT = 'cw.studio.draft.v1';
let savedJson = JSON.stringify(TUNE);
let tune: Tune = JSON.parse(savedJson);
try { const d = JSON.parse(localStorage.getItem(DRAFT) || 'null'); if (d && typeof d.hassles === 'object') { tune = { hassles: d.hassles, sounds: d.sounds ?? {}, jump: d.jump ?? {}, dad: d.dad ?? {} }; setTune(tune); } } catch { /* no draft */ }
let tab: 'dad' | 'hassles' | 'sounds' | 'jump' | 'moves' | 'ideas' = 'hassles';
let tapping = false;
$('tapper').onclick = (e) => {
  const r = $('tapper').getBoundingClientRect(), hit = (() => { try { return game()?.__pick?.(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1)) ?? null; } catch { return null; } })();
  if (!hit) { status('Nothing to change there. Tap Dad or a hassle.'); setTimeout(() => status(), 2500); return; }
  tapping = false; $('tapper').classList.remove('on');
  if (hit.kind === 'hassle') { tab = 'hassles'; cur = hit.id; sel = null; } else if (hit.id === 'Dad') tab = 'dad'; else { status(hit.id + ' is not in the Studio yet'); setTimeout(() => status(), 2500); stageBar(); return; }
  tabs(); panel();
};
const gamePhoto = (): string | null => { try { return game()?.__snap?.() ?? null; } catch { return null; } };
const ideaCtx = { gamePhoto, dadPhoto, changes: () => tune, say: (m: string) => { status(m); setTimeout(() => status(), 2500); } };
const dadKey = (d: any) => JSON.stringify({ look: d?.look ?? {}, hat: d?.hat ?? {} });   // what his model file is built from (his pose is not: the game reads that itself)
let savedDad = dadKey(TUNE.dad);
const dadCtx = { get: () => (tune.dad ??= {}), changed: () => changed() };
let cur = 'sock';
let sel: number | null = null;
const frame = $<HTMLIFrameElement>('game');
const game = () => frame.contentWindow as any;

/** throw away anything that is back to how it was built, so the saved file only holds real changes */
function prune() {
  pruneDad(tune.dad ??= {});
  for (const [id, h] of Object.entries(tune.hassles)) {
    if (h.size !== undefined && Math.abs(h.size - 1) < 0.005) delete h.size;
    if (h.speed !== undefined && Math.abs(h.speed - 1) < 0.005) delete h.speed;
    if (h.print) { for (const f of PRINTS[id] ?? []) if (h.print[f.key] === f.def) delete h.print[f.key]; if (!Object.keys(h.print).length) delete h.print; }
    if (h.parts) {
      for (const [k, p] of Object.entries(h.parts)) {
        for (const a of ['dx', 'dy', 'dz'] as const) if (p[a] !== undefined && Math.abs(p[a]!) < 0.002) delete p[a];
        if (p.s !== undefined && Math.abs(p.s - 1) < 0.005) delete p.s;
        if (!p.hide) delete p.hide;
        if (Object.keys(p).length <= 1) delete h.parts[k];
      }
      if (!Object.keys(h.parts).length) delete h.parts;
    }
    if (!Object.keys(h).length) delete tune.hassles[id];
  }
  for (const [id, s] of Object.entries(tune.sounds)) {
    for (const a of ['vol', 'pitch', 'speed', 'every']) if (s[a] !== undefined && Math.abs(s[a] - 1) < 0.005) delete s[a];
    if (!Object.keys(s).length) delete tune.sounds[id];
  }
}
let pushT = 0;
function changed() {
  prune(); setTune(tune); drawLook(); status();
  try { localStorage.setItem(DRAFT, JSON.stringify(tune)); } catch { /* storage blocked */ }
  if (!pushT) pushT = window.setTimeout(() => { pushT = 0; pushToGame(cur); }, 70);
  for (const c of Array.from(document.querySelectorAll<HTMLElement>('.chip'))) c.classList.toggle('touched', !!tune.hassles[c.dataset.id!]);
}
const dirty = () => JSON.stringify(tune) !== savedJson;
function status(msg?: string) {
  const s = $('status'), d = dirty();
  s.textContent = msg ?? (d ? 'Changes not saved yet' : 'Everything is saved'); s.classList.toggle('dirty', d && !msg);
  $<HTMLButtonElement>('save').disabled = !d;
}

// ---------------------------------------------------------------- the game on the left
function dispose(o: THREE.Object3D) {
  o.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh) return; m.geometry?.dispose(); for (const mt of Array.isArray(m.material) ? m.material : [m.material]) { (mt as any)?.map?.dispose?.(); mt?.dispose?.(); } });
}
/** hand the changes to the running game, and remake any of this hassle that are on screen so they show it at once */
function pushToGame(only?: string) {
  const w = game(); if (!w?.__tune) return;
  w.__tune.set(tune);
  if (tune.jump.steer) feelToGame();
  const g = w.__game, r = w.__r20; if (!g?.level || !r?.makeLife) return;
  for (const h of g.level.hazards) {
    if (h.kind !== 'life' || !h.alive || (only && h.life !== only)) continue;
    const d = r.LIFE.find((x: any) => x.id === h.life); if (!d) continue;
    const n = r.makeLife(d, h.plat ?? null, h.x, h.y, h.range); r.standOut(n);
    n.m.position.copy(h.m.position); g.scene.remove(h.m); dispose(h.m);
    h.m = n.m; h.parts = n.parts; if (n.shape) h.shape = n.shape; g.scene.add(h.m);
  }
}
frame.addEventListener('load', () => { let n = 0; const t = setInterval(() => { if (game()?.__game || ++n > 100) { clearInterval(t); pushToGame(); } }, 200); });
function sendOneIn() {
  const w = game(); if (!w?.__game) return;
  if (w.__game.state !== 'play') { status('Start a climb first, then send one in'); setTimeout(() => status(), 2500); return; }
  for (const o of sent) { o.alive = false; o.m.visible = false; } sent.length = 0;
  const g = w.__game, r = w.__r20, d = r.LIFE.find((x: any) => x.id === cur), floats = d.mode === 'float' || d.mode === 'hang';
  let h: any = null;
  if (floats) { h = r.makeLife(d, null, 0, g.B.y + 2.8, [-1.1, 1.1]); r.standOut(h); g.level.hazards.push(h); g.scene.add(h.m); }   // in the middle of the screen, just above him
  else h = w.__r19?.spawn(cur, false, 2.2);
  if (h) sent.push(h); else { status('No free seat just above. Try again in a second'); setTimeout(() => status(), 2500); }
}
const sent: any[] = [];
const SEATS: [string, string][] = [['', 'Seats: little couches (in the game)'], ...['corduroy', 'plump with a button', 'boxed with piping', 'striped', 'tufted', 'two seats', 'plaid', 'patched', 'quilted'].map((n, i) => ['&plat=a&cush=' + (i + 1), 'Seats: cushions, ' + n] as [string, string]), ['&plat=b', "Seats: Dad's stuff"], ['&plat=c', 'Seats: the couch insides'], ['&kinds=all', 'Seats: every old kind']];
let seatPick = ''; try { const v = localStorage.getItem('cw.studio.seats') ?? ''; if (SEATS.some((x) => x[0] === v)) seatPick = v; } catch { /* storage blocked */ }
if (seatPick) frame.src = 'keira.html?nointro&nohint&all&kick' + seatPick;
function stageBar() {
  const bar = $('stagebar'); bar.textContent = '';
  if (tab === 'ideas') return;
  // a photo of what is on screen, straight onto the idea board
  const snap = el('button', { cls: 'btn small', textContent: '📷 Photo for Ideas', title: 'Puts a photo of this on the idea board' }); snap.onclick = () => { const s = tab === 'dad' ? dadPhoto() : gamePhoto(); if (s) { addPhoto(s); ideaCtx.say('Photo is on the idea board'); } };
  if (tab === 'dad') { dadBar(bar); bar.append(snap); return; }
  const size = (name: string, tablet: boolean) => { const b = el('button', { cls: 'btn small size' + ($('frame').classList.contains('tablet') === tablet ? ' on' : ''), textContent: name }); b.onclick = () => { $('frame').classList.toggle('tablet', tablet); stageBar(); }; return b; };
  const again = el('button', { cls: 'btn small', textContent: 'Start over' }); again.onclick = () => { frame.src = frame.src; };
  const send = el('button', { cls: 'btn small go', textContent: `Send in: ${NAMES[cur] ?? cur}` }); send.onclick = sendOneIn;
  // seats to try (the game's own try-out switches; this only changes what you see here, it is not saved into the game)
  const seats = el('select', { cls: 'btn small' }); for (const [v, n] of SEATS) seats.append(el('option', { value: v, textContent: n })); seats.value = seatPick;
  seats.onchange = () => { seatPick = seats.value; try { localStorage.setItem('cw.studio.seats', seatPick); } catch { /* storage blocked */ } frame.src = 'keira.html?nointro&nohint&all&kick' + seatPick; };
  bar.append(size('Phone', false), size('Tablet', true), again, seats);
  if (tab === 'hassles') bar.append(send);
  // tap it in the game: the next tap on the game picks the thing under it and opens its controls
  const tapB = el('button', { cls: 'btn small' + (tapping ? ' go' : ''), textContent: tapping ? '👆 Now tap Dad or a hassle' : '👆 Tap to change' }); tapB.onclick = () => { tapping = !tapping; $('tapper').classList.toggle('on', tapping); stageBar(); };
  bar.append(tapB, snap);
}

// ---------------------------------------------------------------- the close-up picture (tap a part to pick it, drag to move it)
const canvas = el('canvas', { id: 'look' });
const look = { r: null as THREE.WebGLRenderer | null, scene: new THREE.Scene(), cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60), holder: null as THREE.Group | null, model: null as THREE.Object3D | null, mark: null as THREE.BoxHelper | null, frames: new Map<string, THREE.Box3>(), queued: false };
look.scene.add(new THREE.HemisphereLight(0xffffff, 0x6a5a7a, 1.7)); { const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(2, 4, 6); look.scene.add(d); }
function drawLook() { if (look.queued) return; look.queued = true; requestAnimationFrame(() => { look.queued = false; drawLookNow(); }); }
function drawLookNow() {
  if (!canvas.isConnected || !canvas.clientWidth) return;
  if (!look.r) { look.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); look.r.setPixelRatio(Math.min(2, devicePixelRatio)); }
  const w = canvas.clientWidth, h = canvas.clientHeight; look.r.setSize(w, h, false);
  if (look.holder) { look.scene.remove(look.holder); dispose(look.holder); } if (look.mark) { look.scene.remove(look.mark); look.mark.geometry.dispose(); look.mark = null; }
  const d = LIFE.find((x) => x.id === cur)!; const l = d.make();
  const holder = new THREE.Group(); holder.add(l.g); look.holder = holder; look.model = l.g; look.scene.add(holder);
  let fr = look.frames.get(cur); if (!fr) { holder.updateMatrixWorld(true); fr = new THREE.Box3().setFromObject(holder, true); look.frames.set(cur, fr); }
  holder.updateMatrixWorld(true);   // always drawn to fit: the game on the left shows its real size
  const c = fr.getCenter(new THREE.Vector3()), s = fr.getSize(new THREE.Vector3()), a = w / h, half = Math.max(s.y, s.x / a) / 2 * 1.3;
  const cam = look.cam; cam.left = -half * a; cam.right = half * a; cam.top = half; cam.bottom = -half; cam.position.set(c.x, c.y, 20); cam.lookAt(c.x, c.y, 0); cam.updateProjectionMatrix();
  if (sel !== null) { const m = partsOf(l.g)[sel]; if (m) { look.mark = new THREE.BoxHelper(m, 0xffc53d); look.scene.add(look.mark); } }
  look.r.render(look.scene, cam);
}
new ResizeObserver(() => drawLook()).observe(canvas);
const meshOf = (i: number) => (look.model ? partsOf(look.model)[i] : undefined);
const isWriting = (m?: THREE.Mesh) => !!m && !!(m.material as THREE.MeshStandardMaterial).map && !!PRINTS[cur];
function part(i: number): PartTune { const h = (tune.hassles[cur] ??= {}), ps = (h.parts ??= {}); return (ps[i] ??= { sig: meshOf(i)?.userData.sig ?? '' }); }
function print(): Record<string, string | number> { const h = (tune.hassles[cur] ??= {}); return (h.print ??= {}); }
const printVal = (f: Field) => tune.hassles[cur]?.print?.[f.key] ?? f.def;

let drag: null | { id: number; x: number; y: number; moved: boolean; inv: THREE.Matrix3; base: [number, number, number]; writing: null | { w: number; h: number; x: number; y: number } } = null;
const ray = new THREE.Raycaster();
canvas.addEventListener('pointerdown', (e) => {
  if (!look.model) return;
  const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), look.cam);
  look.holder!.updateMatrixWorld(true);
  const hit = ray.intersectObjects(partsOf(look.model).filter((m) => m.visible), false)[0];
  const i = hit ? (hit.object.userData.part as number) : null;
  if (i !== sel) { sel = i; controls(); drawLook(); }
  if (i === null || !hit) return;
  const m = hit.object as THREE.Mesh, p = tune.hassles[cur]?.parts?.[i], pf = PRINTS[cur];
  const g = m.geometry as THREE.PlaneGeometry;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, inv: new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().copy(m.parent!.matrixWorld).invert()), base: [p?.dx ?? 0, p?.dy ?? 0, p?.dz ?? 0],
    writing: isWriting(m) && pf.some((f) => f.key === 'x') && pf.some((f) => f.key === 'y') ? { w: g.parameters.width, h: g.parameters.height, x: Number(printVal(pf.find((f) => f.key === 'x')!)), y: Number(printVal(pf.find((f) => f.key === 'y')!)) } : null };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id || sel === null) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.moved && Math.hypot(dx, dy) < 5) return; drag.moved = true;
  const r = canvas.getBoundingClientRect(), cam = look.cam;
  const v = new THREE.Vector3((dx / r.width) * (cam.right - cam.left), (-dy / r.height) * (cam.top - cam.bottom), 0).applyMatrix3(drag.inv);
  if (drag.writing) { const q = print(), cl = (n: number, f: Field) => Math.max(f.min!, Math.min(f.max!, n)), fx = PRINTS[cur].find((f) => f.key === 'x')!, fy = PRINTS[cur].find((f) => f.key === 'y')!; q.x = cl(drag.writing.x + v.x / drag.writing.w, fx); q.y = cl(drag.writing.y - v.y / drag.writing.h, fy); }
  else { const p = part(sel); p.dx = drag.base[0] + v.x; p.dy = drag.base[1] + v.y; p.dz = drag.base[2] + v.z; }
  changed();
});
const endDrag = (e: PointerEvent) => { if (drag && e.pointerId === drag.id) { const moved = drag.moved; drag = null; if (moved) controls(); } };
canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);

// ---------------------------------------------------------------- the controls
function slider(label: string, value: number, min: number, max: number, step: number, on: (v: number) => void, fmt: (v: number) => string = (v) => v.toFixed(2)) {
  const out = el('output', { textContent: fmt(value) });
  const inp = el('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(value) });
  inp.oninput = () => { const v = Number(inp.value); out.textContent = fmt(v); on(v); };
  return el('div', { cls: 'row' }, el('label', { textContent: label }), inp, out);
}
function textRow(label: string, value: string, on: (v: string) => void) { const inp = el('input', { type: 'text', value, maxLength: 16 }); inp.oninput = () => on(inp.value); return el('div', { cls: 'row' }, el('label', { textContent: label }), inp); }
function colorRow(label: string, value: string, on: (v: string) => void) { const inp = el('input', { type: 'color', value }); inp.oninput = () => on(inp.value); return el('div', { cls: 'row' }, el('label', { textContent: label }), inp); }
const pct = (v: number) => Math.round(v * 100) + '%';
const card = (title: string, ...kids: (Node | string)[]) => el('div', { cls: 'card' }, el('h3', { textContent: title }), ...kids);
function fieldRow(f: Field) {
  const set = (v: string | number) => { print()[f.key] = v; changed(); };
  if (f.type === 'text') return textRow(f.label, String(printVal(f)), set);
  if (f.type === 'color') return colorRow(f.label, String(printVal(f)), set);
  if (f.step === 1 && f.min === 0 && f.max === 1) { const b = el('button', { cls: 'btn small' + (printVal(f) ? ' on' : ''), textContent: printVal(f) ? 'On' : 'Off' }); b.onclick = () => { set(printVal(f) ? 0 : 1); controls(); }; return el('div', { cls: 'row' }, el('label', { textContent: f.label }), b); }
  return slider(f.label, Number(printVal(f)), f.min!, f.max!, f.step!, set, f.key === 'size' ? pct : (v) => (v > 0 ? '+' : '') + v.toFixed(2));
}
function controls() {
  const box = $('controls'); if (!box) return; box.textContent = '';
  const h = tune.hassles[cur];
  box.append(card('The whole thing',
    slider('Size', h?.size ?? 1, 0.5, 2, 0.01, (v) => { (tune.hassles[cur] ??= {}).size = v; changed(); }, pct),
    slider('Speed', h?.speed ?? 1, 0, 2.5, 0.01, (v) => { (tune.hassles[cur] ??= {}).speed = v; changed(); }, pct)));
  if (PRINTS[cur]) box.append(card('The writing on it', ...PRINTS[cur].map(fieldRow)));
  const m = sel !== null ? meshOf(sel) : undefined;
  if (sel === null || !m) box.append(card('One part', el('div', { cls: 'hint', textContent: 'Tap any part in the picture above to pick it. Drag it to move it.' })));
  else {
    const i = sel, p = tune.hassles[cur]?.parts?.[i], kids: Node[] = [];
    if (isWriting(m)) kids.push(el('div', { cls: 'hint', textContent: 'This is the writing. Drag it in the picture, or use the sliders above.' }));
    else {
      const now = p?.color ?? '#' + (m.material as THREE.MeshStandardMaterial).color.getHexString();
      const sw = el('div', { cls: 'swatches' }); for (const c of SWATCHES) { const b = el('button', { cls: 'sw', title: c }); b.style.background = c; b.onclick = () => { part(i).color = c; changed(); controls(); }; sw.append(b); }
      kids.push(colorRow('Colour', now, (v) => { part(i).color = v; changed(); }), sw);
    }
    kids.push(slider('Left / right', p?.dx ?? 0, -0.8, 0.8, 0.005, (v) => { part(i).dx = v; changed(); }, (v) => (v > 0 ? '+' : '') + v.toFixed(2)),
      slider('Up / down', p?.dy ?? 0, -0.8, 0.8, 0.005, (v) => { part(i).dy = v; changed(); }, (v) => (v > 0 ? '+' : '') + v.toFixed(2)),
      slider('Size', p?.s ?? 1, 0.2, 3, 0.01, (v) => { part(i).s = v; changed(); }, pct));
    const hide = el('button', { cls: 'btn small', textContent: 'Hide this part' }); hide.onclick = () => { part(i).hide = true; sel = null; changed(); controls(); };
    const back = el('button', { cls: 'btn small', textContent: 'Put this part back' }); back.onclick = () => { delete tune.hassles[cur]?.parts?.[i]; changed(); controls(); };
    kids.push(el('div', { cls: 'btns' }, hide, back));
    box.append(card(`Picked: ${SHAPES[m.geometry.type] ?? 'part'}`, ...kids));
  }
  const btns = el('div', { cls: 'btns' });
  if (Object.values(h?.parts ?? {}).some((p) => p.hide)) { const b = el('button', { cls: 'btn small', textContent: 'Bring back hidden parts' }); b.onclick = () => { for (const p of Object.values(tune.hassles[cur]?.parts ?? {})) delete p.hide; changed(); controls(); }; btns.append(b); }
  if (h) { const b = el('button', { cls: 'btn small', textContent: `Put ${NAMES[cur]} back how it was` }); b.onclick = () => { delete tune.hassles[cur]; sel = null; changed(); controls(); }; btns.append(b); }
  box.append(btns);
}

function panel() {
  const p = $('panel'); p.textContent = '';
  if (tab === 'hassles') {
    const chips = el('div', { cls: 'chips' });
    for (const d of LIFE) { const b = el('button', { cls: 'chip' + (d.id === cur ? ' on' : '') + (tune.hassles[d.id] ? ' touched' : ''), textContent: NAMES[d.id] ?? d.id }); b.dataset.id = d.id; b.onclick = () => { cur = d.id; sel = null; for (const o of Array.from(chips.children)) o.classList.toggle('on', o === b); controls(); drawLook(); stageBar(); }; chips.append(b); }
    p.append(chips, canvas, el('div', { cls: 'hint', textContent: 'Tap a part to pick it. Drag to move it. The game on the left changes as you go.' }), el('div', { id: 'controls' }));
    controls(); drawLook();
  } else if (tab === 'sounds') soundPanel(p); else if (tab === 'jump') jumpPanel(p); else if (tab === 'dad') dadPanel(p, dadCtx); else if (tab === 'ideas') ideaPanel(p, ideaCtx); else movesPanel(p);
  document.body.classList.toggle('dadtab', tab === 'dad');
  document.body.classList.toggle('ideatab', tab === 'ideas');
  if (tab === 'dad') dadStage($('dadstage'), dadCtx);
  if (tab === 'ideas') ideaStage($('ideastage'));
  stageBar();
}
function tabs() {
  const t = $('tabs'); t.textContent = '';
  for (const [id, name] of [['dad', 'Dad'], ['hassles', 'Hassles'], ['sounds', 'Sounds'], ['jump', 'Jump feel'], ['moves', 'Moves'], ['ideas', 'Ideas']] as const) { const b = el('button', { cls: 'tab' + (tab === id ? ' on' : ''), textContent: name }); b.onclick = () => { tab = id; tabs(); panel(); }; t.append(b); }
}

// ---------------------------------------------------------------- the sound board: every sound the game makes
// (round 21's sound board, plus every other sound, each with a shelf of stock sounds and styles to try on it)
const ear = new GameAudio();
const HASSLE = new Set(LIFE.map((d) => d.id));
const CATS = Array.from(new Set(SFX_ALL.map((g) => g.cat ?? 'Other')));
let soundCat = CATS[0], soundOpen = '';
const pickNow = (g: SfxGroup) => { const k = tune.sounds[g.id]?.pick; return typeof k === 'string' ? -1 : Number.isInteger(k) && k >= 0 && k < g.opts.length ? (k as number) : ear.pickOf(g.id); };
function hear(g: SfxGroup) { ear.unlock(); if (g.opts.length > 1 || SFX.includes(g)) ear.sfx(g.id, 1, 1, Math.max(0, pickNow(g))); else (ear as any)[g.id](); }
function gamePick(id: string, k: number) { ear.setPick(id, k); try { game()?.__game?.audio?.setPick(id, k); } catch { /* game not up yet */ } }
function selectRow(label: string, value: string, items: [string, string][], on: (v: string) => void) { const sel = el('select'); for (const [v, n] of items) sel.append(el('option', { value: v, textContent: n })); sel.value = value; sel.onchange = () => on(sel.value); return el('div', { cls: 'row' }, el('label', { textContent: label }), sel); }
function soundCard(g: SfxGroup): HTMLElement {
  const s = () => (tune.sounds[g.id] ??= {}), now = tune.sounds[g.id], open = soundOpen === g.id;
  const redo = () => { c.replaceWith(soundCard(g)); };
  const name = el('span', { textContent: g.name + (now ? '  •' : '') }); name.style.cursor = 'pointer'; name.style.flex = '1';
  const play = el('button', { cls: 'btn small go', textContent: 'Play' }); play.onclick = () => hear(g);
  const chg = el('button', { cls: 'btn small' + (open ? ' on' : ''), textContent: open ? 'Close' : 'Change' });
  const head = el('h3', {}, name, chg, play); name.onclick = chg.onclick = () => { soundOpen = open ? '' : g.id; soundList(); };
  const c = el('div', { cls: 'card' + (open ? '' : ' shut') }, head);
  if (!open) return c;
  if (g.opts.length > 1) { const opts = el('div', { cls: 'opts' }); g.opts.forEach(([n], k) => { const b = el('button', { cls: 'btn small' + (pickNow(g) === k ? ' on' : ''), textContent: n }); b.onclick = () => { s().pick = k; gamePick(g.id, k); changed(); hear(g); redo(); }; opts.append(b); }); c.append(opts); }
  c.append(
    selectRow('Swap for', typeof now?.pick === 'string' ? now.pick : '', [['', g.opts.length > 1 ? 'Its own sound (above)' : 'Its own sound'], ...STOCK.map((o) => [o[0], o[0]] as [string, string])], (v) => { if (v) s().pick = v; else delete s().pick; changed(); hear(g); redo(); }),
    selectRow('Style', now?.style ?? '', [['', 'Plain'], ...STYLES.map((x) => [x.id, x.name] as [string, string])], (v) => { if (v) s().style = v; else delete s().style; changed(); hear(g); }),
    slider('Loudness', now?.vol ?? 1, 0, 2.5, 0.01, (v) => { s().vol = v; changed(); }, pct),
    slider('Pitch', now?.pitch ?? 1, 0.4, 2.5, 0.01, (v) => { s().pitch = v; changed(); }, pct),
    slider('Speed', now?.speed ?? 1, 0.4, 2.5, 0.01, (v) => { s().speed = v; changed(); }, pct));
  if (HASSLE.has(g.id)) c.append(slider('Wait between', now?.every ?? 1, 0.4, 3, 0.01, (v) => { s().every = v; changed(); }, pct),
    slider('Heard from (metres above the screen)', now?.lead ?? 8, 0, 20, 0.5, (v) => { s().lead = v; changed(); }, (v) => v.toFixed(1) + ' m'));
  const again = el('button', { cls: 'btn small go', textContent: 'Play it' }); again.onclick = () => hear(g);
  const back = el('button', { cls: 'btn small', textContent: 'Put it back' }); back.onclick = () => { delete tune.sounds[g.id]; gamePick(g.id, g.def); changed(); redo(); };
  c.append(el('div', { cls: 'btns' }, again, back));
  return c;
}
function soundList() { const box = $('soundList'); if (!box) return; box.textContent = ''; for (const g of SFX_ALL) if ((g.cat ?? 'Other') === soundCat) box.append(soundCard(g)); }
function soundPanel(p: HTMLElement) {
  const chips = el('div', { cls: 'chips' });
  for (const cat of CATS) { const n = SFX_ALL.filter((g) => (g.cat ?? 'Other') === cat).length; const b = el('button', { cls: 'chip' + (cat === soundCat ? ' on' : ''), textContent: `${cat} (${n})` }); b.onclick = () => { soundCat = cat; soundOpen = ''; for (const o of Array.from(chips.children)) o.classList.toggle('on', o === b); soundList(); }; chips.append(b); }
  p.append(chips, el('div', { cls: 'hint', textContent: `Every sound in the game (${SFX_ALL.length}). Play one, or tap Change to swap it for any of ${STOCK.length} stock sounds, put a style on it, and set its loudness, pitch and speed. The game on the left uses it straight away.` }), el('div', { id: 'soundList' }));
  soundList();
  const back = el('button', { cls: 'btn small', textContent: 'Put all the sounds back how they were' }); back.onclick = () => { for (const g of SFX) gamePick(g.id, g.def); tune.sounds = {}; changed(); panel(); };
  p.append(el('div', { cls: 'btns' }, back));
}

// ---------------------------------------------------------------- jump feel (round 21's ten feels, and sliders to make your own)
const TILT_NAMES: Record<string, string> = { both: 'Steady, fast on a big lean', snappy: 'Snappy', steady: 'Steady', now: 'Plain', keys: 'All or nothing', doodle: 'The lean is the speed' };
function feelToGame() { const w = game(), j = tune.jump; if (!w?.__r21) return; w.__r21.feelSet(j.steer ? { id: 'studio', name: 'Studio', tilt: j.tilt ?? 'both', steer: j.steer, grip: j.grip ?? 1, tempo: j.tempo ?? 1, bounce: j.bounce ?? 1 } : w.__r21.FEELS[0]); }
function jumpPanel(p: HTMLElement) {
  const feels = game()?.__r21?.FEELS as any[] | undefined;
  if (!feels) { p.append(el('div', { cls: 'soon', textContent: 'Waiting for the game to load...' })); setTimeout(() => { if (tab === 'jump') panel(); }, 600); return; }
  const j = tune.jump, set = (o: Record<string, any>) => { const c = tune.jump; tune.jump = { from: c.from ?? 'now', tilt: c.tilt ?? 'both', steer: c.steer ?? 1, grip: c.grip ?? 1, tempo: c.tempo ?? 1, bounce: c.bounce ?? 1, ...o }; changed(); feelToGame(); };
  p.append(el('div', { cls: 'hint', textContent: 'Pick a feel to start from, then nudge the sliders. Play on the left to feel it: arrow keys on the PC, tilt on a phone.' }));
  const row = el('div', { cls: 'opts' });
  for (const f of feels) { const b = el('button', { cls: 'btn small' + ((j.from ?? 'now') === f.id ? ' on' : ''), textContent: f.name }); b.onclick = () => { if (f.id === 'now') { tune.jump = {}; changed(); feelToGame(); } else set({ from: f.id, tilt: f.tilt, steer: f.steer, grip: f.grip, tempo: f.tempo, bounce: f.bounce }); panel(); }; row.append(b); }
  p.append(card('Start from', row));
  p.append(card('Make it yours',
    slider('Sideways speed', j.steer ?? 1, 0.5, 2, 0.01, (v) => set({ steer: v }), pct),
    slider('Grip', j.grip ?? 1, 0.2, 3.5, 0.01, (v) => set({ grip: v }), pct),
    slider('Tempo', j.tempo ?? 1, 0.7, 1.4, 0.01, (v) => set({ tempo: v }), pct),
    slider('Bounce height', j.bounce ?? 1, 1, 1.25, 0.005, (v) => set({ bounce: v }), pct),
    el('div', { cls: 'hint', textContent: 'Grip is how fast he gets up to speed. Low is slidey, high is tight. Tempo is how quick the whole jump plays.' })));
  const tr = el('div', { cls: 'opts two' });
  for (const t of Array.from(new Set(feels.map((f) => f.tilt as string)))) { const b = el('button', { cls: 'btn small' + ((j.tilt ?? 'both') === t ? ' on' : ''), textContent: TILT_NAMES[t] ?? t }); b.onclick = () => { set({ tilt: t }); panel(); }; tr.append(b); }
  p.append(card('How tilting steers (phones and tablets)', tr));
}

// ---------------------------------------------------------------- save
async function save() {
  if (!dirty()) return;
  status('Saving...');
  try {
    const body = JSON.stringify(tune);
    const r = await fetch('/__studio/save', { method: 'POST', headers: { 'content-type': 'application/json', 'x-studio': '1' }, body });
    if (!r.ok) throw new Error(String(r.status));
    savedJson = body; try { localStorage.removeItem(DRAFT); } catch { /* storage blocked */ }
    // Dad himself changed: build his model file at full quality and hand it to the game (an untouched Dad puts the shipped one back)
    const dadNow = dadKey(tune.dad);
    if (dadNow !== savedDad) {
      status('Building Dad for the game...'); await new Promise((r2) => setTimeout(r2, 50));
      const file = dadNow === dadKey({}) ? new ArrayBuffer(0) : await dadFile(tune.dad);
      const r3 = await fetch('/__studio/dad', { method: 'POST', headers: { 'content-type': 'application/octet-stream', 'x-studio': '1' }, body: file });
      if (!r3.ok) throw new Error('dad ' + r3.status);
      savedDad = dadNow; setTimeout(() => { frame.src = frame.src; }, 400);
    }
    status('Saved into the game'); setTimeout(() => status(), 2500);
  } catch { status('Could not save. Is the Studio running on the PC?'); }
}
$('save').onclick = save;
window.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); save(); } });
$('drawer').onclick = () => { $('panel').classList.toggle('down'); $('drawer').classList.toggle('down'); };

tabs(); panel(); status();
(window as any).__studio = { get tune() { return tune; }, save, pushToGame, pick: (id: string, part: number | null = null) => { cur = id; sel = part; panel(); } };
