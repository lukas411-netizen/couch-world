// THE STUDIO, Ideas tab (Luke 2026-12-05: "i just want a place i can tinker visually with ideas not using usage before i
// send them to you"). A board: drop in photos of the game or of Dad, draw on them, stick notes on, and Send to Claude.
// Send writes the board as a picture, with the notes and whatever is changed in the Studio right now, into the ideas folder
// on this PC (the Studio's own server does it), and copies the picture so it can be pasted straight into the chat.
type Pic = { kind: 'pic'; id: number; src: string; x: number; y: number; w: number; h: number };
type Note = { kind: 'note'; id: number; text: string; x: number; y: number; color: string };
type Stroke = { kind: 'stroke'; id: number; color: string; width: number; pts: number[] };
type Item = Pic | Note | Stroke;
const W = 1200, H = 800;   // the board's own size; it is shown scaled to fit
const KEY = 'cw.studio.ideas.v1';
const PENS = ['#e23b3b', '#17141a', '#2f7fe0', '#3f8f4f', '#ffc23d', '#ffffff'], STICKY = ['#fff3b0', '#c9f2ff', '#ffd1e3', '#d6f5c9'];
let items: Item[] = [], nextId = 1, mode: 'move' | 'draw' = 'move', pen = PENS[0], sel: number | null = null;
try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Array.isArray(j)) { items = j; nextId = 1 + Math.max(0, ...items.map((i) => i.id)); } } catch { /* a new board */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* too big to keep between visits: it still works until the Studio is closed */ } };

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const board = el('div'); board.id = 'ideaboard';
const ink = el('canvas'); ink.width = W; ink.height = H; ink.className = 'ink';
const empty = el('div', 'ideaempty', 'Your idea board. Add a photo of the game, draw on it, stick a note on it.');
board.append(empty, ink);
let panelHost: HTMLElement | null = null, ctxNow: IdeaCtx | null = null;

function scale() { return board.clientWidth / W || 1; }
function drawInk() {
  const c = ink.getContext('2d')!; c.clearRect(0, 0, W, H); c.lineCap = 'round'; c.lineJoin = 'round';
  for (const s of items) if (s.kind === 'stroke') { c.strokeStyle = s.color; c.lineWidth = s.width; c.beginPath(); for (let i = 0; i < s.pts.length; i += 2) { if (i === 0) c.moveTo(s.pts[0], s.pts[1]); else c.lineTo(s.pts[i], s.pts[i + 1]); } if (s.pts.length === 2) c.lineTo(s.pts[0] + 0.1, s.pts[1]); c.stroke(); }
}
function place(n: HTMLElement, i: Pic | Note) { n.style.left = (i.x / W * 100) + '%'; n.style.top = (i.y / H * 100) + '%'; if (i.kind === 'pic') { n.style.width = (i.w / W * 100) + '%'; } }
function render() {
  for (const n of Array.from(board.querySelectorAll('.it'))) n.remove();
  for (const i of items) {
    if (i.kind === 'stroke') continue;
    let n: HTMLElement;
    if (i.kind === 'pic') { const im = el('img', 'it pic'); im.src = i.src; im.draggable = false; n = im; }
    else { n = el('div', 'it note'); n.style.background = i.color; const t = el('div', 'txt'); t.contentEditable = 'true'; t.textContent = i.text; t.oninput = () => { i.text = t.innerText; keep(); }; t.onpointerdown = (e) => { if (sel === i.id) e.stopPropagation(); }; const grip = el('div', 'grip', 'drag me'); n.append(grip, t); }
    n.dataset.id = String(i.id); if (sel === i.id) n.classList.add('sel'); place(n, i);
    n.addEventListener('pointerdown', (e) => {
      if (mode !== 'move') return; e.preventDefault(); sel = i.id; for (const o of Array.from(board.querySelectorAll('.it'))) o.classList.toggle('sel', o === n); refreshPanel();
      const s = scale(), x0 = e.clientX, y0 = e.clientY, ix = i.x, iy = i.y; n.setPointerCapture(e.pointerId);
      const mv = (m: PointerEvent) => { i.x = ix + (m.clientX - x0) / s; i.y = iy + (m.clientY - y0) / s; place(n, i); };
      const up = () => { n.removeEventListener('pointermove', mv); n.removeEventListener('pointerup', up); n.removeEventListener('pointercancel', up); keep(); };
      n.addEventListener('pointermove', mv); n.addEventListener('pointerup', up); n.addEventListener('pointercancel', up);
    });
    board.insertBefore(n, ink);
  }
  empty.style.display = items.length ? 'none' : ''; ink.style.pointerEvents = mode === 'draw' ? 'auto' : 'none'; board.classList.toggle('drawing', mode === 'draw');
  drawInk();
}
let live: Stroke | null = null;
ink.addEventListener('pointerdown', (e) => { if (mode !== 'draw') return; const r = ink.getBoundingClientRect(), s = W / r.width; live = { kind: 'stroke', id: nextId++, color: pen, width: 7, pts: [(e.clientX - r.left) * s, (e.clientY - r.top) * s] }; items.push(live); ink.setPointerCapture(e.pointerId); drawInk(); });
ink.addEventListener('pointermove', (e) => { if (!live) return; const r = ink.getBoundingClientRect(), s = W / r.width; live.pts.push((e.clientX - r.left) * s, (e.clientY - r.top) * s); drawInk(); });
const endStroke = () => { if (live) { live = null; keep(); empty.style.display = 'none'; } }; ink.addEventListener('pointerup', endStroke); ink.addEventListener('pointercancel', endStroke);

/** a photo for the board (from the game, or from the Dad tab) */
export function addPhoto(src: string) {
  const im = new Image();
  im.onload = () => {
    const pics = items.filter((i) => i.kind === 'pic').length, h = Math.min(H * 0.86, 640), w = h * im.width / im.height;
    items.push({ kind: 'pic', id: nextId++, src, x: 40 + (pics % 3) * 70, y: 40 + (pics % 3) * 30, w, h }); sel = null; keep(); render();
  };
  im.src = src;
}
export const ideaCount = () => items.length;

/** the whole board as one picture */
async function picture(): Promise<HTMLCanvasElement> {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
  g.fillStyle = '#f4ecdf'; g.fillRect(0, 0, W, H);
  for (const i of items) if (i.kind === 'pic') { const im = new Image(); im.src = i.src; await im.decode().catch(() => {}); const r = 16; g.save(); g.beginPath(); g.roundRect(i.x, i.y, i.w, i.w * im.height / im.width, r); g.clip(); g.drawImage(im, i.x, i.y, i.w, i.w * im.height / im.width); g.restore(); }
  for (const i of items) if (i.kind === 'note') {
    const w = 260, pad = 14; g.font = '600 22px "Segoe Print", "Comic Sans MS", cursive'; const lines: string[] = [];
    for (const para of (i.text || ' ').split('\n')) { let line = ''; for (const word of para.split(' ')) { const t = line ? line + ' ' + word : word; if (g.measureText(t).width > w - pad * 2 && line) { lines.push(line); line = word; } else line = t; } lines.push(line); }
    const h = pad * 2 + lines.length * 30 + 18; g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(i.x + 4, i.y + 6, w, h); g.fillStyle = i.color; g.fillRect(i.x, i.y, w, h); g.fillStyle = '#3a2f12'; lines.forEach((l, k) => g.fillText(l, i.x + pad, i.y + pad + 18 + 22 + k * 30));
  }
  g.drawImage(ink, 0, 0);
  return c;
}

export interface IdeaCtx { gamePhoto(): string | null; dadPhoto(): string | null; changes(): unknown; say(msg: string): void }
export function ideaStage(host: HTMLElement) { if (board.parentElement !== host) host.append(board); render(); }
function refreshPanel() { if (panelHost && ctxNow) { panelHost.textContent = ''; ideaPanel(panelHost, ctxNow); } }
export function ideaPanel(p: HTMLElement, ctx: IdeaCtx) {
  panelHost = p; ctxNow = ctx;
  const big = (icon: string, name: string, cls = '') => { const b = el('button', 'tile ' + cls); b.append(el('span', 'ic', icon), el('span', '', name)); return b; };
  const tiles = el('div', 'tiles');
  const game = big('📷', 'Game photo'); game.onclick = () => { const s = ctx.gamePhoto(); if (s) addPhoto(s); else ctx.say('The game is not ready yet'); };
  const dad = big('🧔', 'Dad photo'); dad.onclick = () => { const s = ctx.dadPhoto(); if (s) addPhoto(s); else ctx.say('Open the Dad tab once first, then come back'); };
  const note = big('🗒', 'Note'); note.onclick = () => { const n = items.filter((i) => i.kind === 'note').length; const it: Note = { kind: 'note', id: nextId++, text: '', x: 760 + (n % 3) * 30, y: 80 + (n % 5) * 110, color: STICKY[n % STICKY.length] }; items.push(it); sel = it.id; mode = 'move'; keep(); render(); refreshPanel(); (board.querySelector(`.it[data-id="${it.id}"] .txt`) as HTMLElement | null)?.focus(); };
  const draw = big('✏', 'Draw', mode === 'draw' ? 'on' : ''); draw.onclick = () => { mode = mode === 'draw' ? 'move' : 'draw'; sel = null; render(); refreshPanel(); };
  const undo = big('↩', 'Undo'); undo.onclick = () => { items.pop(); sel = null; keep(); render(); refreshPanel(); };
  const fresh = big('🧽', 'Wipe board'); fresh.onclick = () => { if (!items.length) return; items = []; sel = null; keep(); render(); refreshPanel(); };
  tiles.append(game, dad, note, draw, undo, fresh); p.append(tiles);
  if (mode === 'draw') { const row = el('div', 'card big'); row.append(el('div', 'nm', 'Pen colour')); const dots = el('div', 'dots'); for (const c of PENS) { const b = el('button', 'dot' + (c === pen ? ' on' : '')); b.style.background = c; b.onclick = () => { pen = c; refreshPanel(); }; dots.append(b); } row.append(dots); p.append(row); }
  const cur = items.find((i) => i.id === sel);
  if (cur && cur.kind !== 'stroke') {
    const row = el('div', 'card big'); row.append(el('div', 'nm', cur.kind === 'pic' ? 'This photo' : 'This note')); const o = el('div', 'opts');
    if (cur.kind === 'pic') { for (const [t, k] of [['Smaller', 0.85], ['Bigger', 1.18]] as const) { const b = el('button', 'btn', t); b.onclick = () => { cur.w *= k; cur.h *= k; keep(); render(); }; o.append(b); } }
    else for (const c of STICKY) { const b = el('button', 'dot' + (c === cur.color ? ' on' : '')); b.style.background = c; b.onclick = () => { cur.color = c; keep(); render(); refreshPanel(); }; o.append(b); }
    const front = el('button', 'btn', 'To the front'); front.onclick = () => { items = items.filter((i) => i !== cur); items.push(cur); keep(); render(); };
    const bin = el('button', 'btn', 'Remove'); bin.onclick = () => { items = items.filter((i) => i !== cur); sel = null; keep(); render(); refreshPanel(); };
    o.append(front, bin); row.append(o); p.append(row);
  }
  const what = el('textarea', 'ideatext'); what.placeholder = 'What is the idea? (you can leave this empty)'; what.value = sessionStorage.getItem('cw.studio.ideatext') ?? ''; what.oninput = () => sessionStorage.setItem('cw.studio.ideatext', what.value);
  const send = el('button', 'sendbig', '✉  Send to Claude');
  send.onclick = async () => {
    if (!items.length && !what.value.trim()) { ctx.say('The board is empty'); return; }
    send.disabled = true; ctx.say('Sending...');
    try {
      const c = await picture(), png = c.toDataURL('image/png');
      const notes = items.filter((i): i is Note => i.kind === 'note' && !!i.text.trim()).map((i) => i.text.trim());
      const r = await fetch('/__studio/idea', { method: 'POST', headers: { 'content-type': 'application/json', 'x-studio': '1' }, body: JSON.stringify({ png, text: what.value.trim(), notes, changes: ctx.changes() }) });
      if (!r.ok) throw new Error(String(r.status)); const j = await r.json();
      let copied = false; try { const blob: Blob = await new Promise((res) => c.toBlob((b) => res(b!), 'image/png')); await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); copied = true; } catch { /* the browser would not copy it: it is still saved */ }
      done.textContent = `Saved as idea ${j.name}. ` + (copied ? 'The picture is copied too: paste it in the chat with Claude, or just say "look at my new idea".' : 'Tell Claude "look at my new idea".'); done.style.display = ''; ctx.say('Sent');
    } catch { ctx.say('Could not send. Is the Studio running on the PC?'); }
    send.disabled = false;
  };
  const done = el('div', 'hint'); done.style.display = 'none';
  p.append(what, send, done, el('div', 'hint', mode === 'draw' ? 'Drawing is on. Tap Draw again to move things.' : 'Drag photos and notes to move them. Tap one to make it bigger or remove it.'));
}
