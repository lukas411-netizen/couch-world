// The Book of Weird Things: a field guide that fills in as you meet the world's creatures
// and oddities. Rare ones only turn up high in the climb. Pictures are rendered from the
// game's own models the first time the book is opened.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { makePeeper, makeMoth, makeLantern, makeSnapper, Hazard, Platform } from './world';
import { makeBrickMan, makeCrumb, makeCrayon } from './lost';
import { wisp, door, stairs, whale } from './weird';
import { seamEye, lostPencil } from './couch';
import { FINDS, dustClump } from './couch';
import { freshPuff, makeZipper, makeThing, bunnyMesh, forkPic, makeComb, carKeys, homeThing, makeSockWorm, makeLolly, makeBall, makeTeeth } from './stuff';
import { overdueBook } from './weird';
import { K } from './save';
import { SOLO } from './solo';

interface Entry { id: string; name: string; text: string; where: string; rare?: boolean; creature?: boolean; find?: boolean; make: () => THREE.Object3D }

const fakePlat = { x: 0, y: 0, w: 1, broken: false, alive: true } as unknown as Platform;
const thing = (look: Parameters<typeof makeThing>[0], w: number, type: Parameters<typeof makeThing>[1] = 'normal') => () => makeThing(look, type, 0, 0, w, 0).group;
/** the page a creature is filed under */
export function bookId(h: Hazard) { return h.rare ?? (h.kind === 'snapper' ? 'flytrap' : h.kind === 'sock' ? 'sockworm' : h.kind); }
const shut = (h: Hazard) => { h.parts!.top.rotation.z = 1.0; h.parts!.bot.rotation.z = -1.0; h.parts!.head.rotation.y = 0.3; return h.m; };

export const ENTRIES: Entry[] = [
  { id: 'peeper', name: 'Lint Peeper', creature: true, where: 'Everywhere', text: 'A clump of lint with one big eye. It drifts after you and never blinks first. Not to be mixed up with a dust bunny.', make: () => makePeeper(0, 0, [0, 0]).m },
  { id: 'moth', name: 'Dust Moth', creature: true, where: 'Everywhere', text: 'Lost letters, mostly. The writing on their wings is what they said.', make: () => makeMoth(0, 0, [0, 0]).m },
  { id: 'flytrap', name: 'Snap Cushion', creature: true, where: 'Everywhere', text: 'A throw pillow with a zipper for a mouth. Zipped shut, it is only a pillow. Unzipped, it is hungry.', make: () => { const h = makeSnapper(fakePlat); h.parts!.top.rotation.x = -0.9; h.m.rotation.y = 0.25; return h.m; } },
  { id: 'brick', name: 'Brick Man', creature: true, where: 'Everywhere', text: 'One toy brick that went down the cushions years ago and never stopped walking. Arms out. Eyes glazed. He wants your seat.', make: () => makeBrickMan(fakePlat).m },
  { id: 'crumb', name: 'Crumb', creature: true, where: 'Everywhere', text: 'A bit of toast from a breakfast long ago. It has been running ever since.', make: () => makeCrumb(0, 0, [0, 0]).m },
  { id: 'crayon', name: 'Crayon Guy', creature: true, where: 'Everywhere', text: 'He scribbles a zigzag through the air. Nobody has ever seen what he is drawing.', make: () => makeCrayon(0, 0, [0, 0]).m },
  { id: 'lantern', name: 'Lint Angler', creature: true, where: 'Above 180 m', text: 'A fish knitted from lint, with a button for an eye. The glowing lure gives pennies. The fish bites.', make: () => makeLantern(0, 0, [0, 0]).m },
  { id: 'golden', name: 'Golden Peeper', creature: true, rare: true, where: 'Rare, above 350 m', text: 'Lint spun from gold. Poke one for 25 pennies, if you can catch it.', make: () => makePeeper(0, 0, [0, 0], true).m },
  { id: 'ghost', name: 'Ghost Moth', creature: true, rare: true, where: 'Rare, above 600 m', text: 'Pale, quick and only half there. Worth 15 pennies.', make: () => makeMoth(0, 0, [0, 0], true).m },
  { id: 'sockworm', name: 'Inchworm Sock', creature: true, where: 'Everywhere', text: 'Lost its pair so long ago it learned to walk. It is in no hurry.', make: () => makeSockWorm(fakePlat).m },
  { id: 'lolly', name: 'Fuzzy Lollipop', creature: true, where: 'Everywhere', text: 'Cherry, once. Step on it and you are going nowhere fast.', make: () => makeLolly(fakePlat).m },
  { id: 'ball', name: 'The Empty Hamster Ball', creature: true, where: 'Above 60 m', text: 'It rolls back and forth, back and forth. Nobody is inside. Somebody was.', make: () => makeBall(0, 0, [0, 0]).m },
  { id: 'teeth', name: "Grandpa's Other Teeth", creature: true, where: 'Above 80 m', text: 'He lost them laughing. They are still laughing.', make: () => makeTeeth(0, 0, [0, 0]).m },
  { id: 'bunny', name: 'Dust Bunny', where: 'Above 40 m', text: 'Round, soft and pleased to see you. Land on one. It goes boing.', make: () => bunnyMesh().g },
  { id: 'home', name: 'A Lost Thing Going Home', where: 'Above 40 m', text: 'Somebody upstairs has gone looking for it. So up it goes. Grab on.', make: () => homeThing('kite') },
  { id: 'breath', name: 'The Warm Breath', rare: true, where: 'Rare, above 120 m', text: 'Warm air from somewhere far below. It smells a little of lake. Somebody very big just sighed.', make: thing('breath', 1.8, 'star') },
  { id: 'kernel', name: 'Popcorn Kernel', where: 'Everywhere', text: 'Still waiting to pop. One bounce does it.', make: thing('kernel', 0.85, 'popcorn') },
  { id: 'fork', name: 'The Fork', where: 'Everywhere', text: 'Stuck fast. The far end is the springy end.', make: forkPic },
  { id: 'spoon', name: 'The Spoon', where: 'Above 28 m', text: 'Balanced on a thimble. Sit in the bowl and hold on.', make: thing('spoon', 1.05, 'spoon') },
  { id: 'footrest', name: 'The Footrest', where: 'Above 50 m', text: 'Off a recliner nobody has seen in years. Land on it and it still snaps up.', make: thing('footrest', 1.5) },
  { id: 'band', name: 'The Rubber Band', where: 'Above 24 m', text: 'Pinned at both ends. The middle has the most twang.', make: thing('band', 2.1) },
  { id: 'wrap', name: 'Bubble Wrap', where: 'Above 16 m', text: 'From a parcel nobody remembers. Three good bounces in it, then it is just wrap.', make: thing('wrap', 1.6) },
  { id: 'spinner', name: 'The Spinning Quarter', where: 'Above 120 m', text: 'Somebody spun it in 1974. It has not stopped. It throws you off the way it leans.', make: thing('quarter', 1.5) },
  { id: 'battery', name: 'The Battery', where: 'Above 90 m', text: 'Out of the remote. Still rolling, still a little bit charged.', make: thing('battery', 1.5, 'moving') },
  { id: 'slipper', name: "Dad's Slipper", where: 'Above 70 m', text: 'Still warm. Nobody knows how. It gives a little every time you land.', make: thing('slipper', 1.4) },
  { id: 'zipper', name: 'The Cushion Zipper', where: 'Above 150 m', text: 'Grab the pull and up you go. Do not look at what is inside the cushion.', make: () => makeZipper(0, 0, 2.2).m },
  { id: 'comb', name: 'The Comb', where: 'Above 54 m', text: 'Climb the teeth. There is a hair from everyone who ever lived here.', make: () => makeComb(0, 0, 2.2, 1).m },
  { id: 'oldremote', name: 'The Old Remote', where: 'Everywhere', text: 'From the TV before this one. Every button still works. Channel 7 has one dot too many.', make: thing('remote', 2.3) },
  { id: 'king', name: 'The Missing King', where: 'Above 60 m', text: 'Every deck in the house has fifty-one cards. This is the other one. It is always the king.', make: thing('card', 1.5, 'moving') },
  { id: 'freshpuff', name: 'Fresh Cheese Puff', where: 'Everywhere', text: 'Grab one out of the air. Three big bounces. Orange fingers for a week.', make: freshPuff },
  { id: 'puff', name: 'Stale Cheese Puff', where: 'Above 120 m', text: 'It will hold you once. Orange fingers forever.', make: thing('puff', 1.3, 'crumble') },
  { id: 'tvdinner', name: 'TV Dinner, 1974', where: 'Above 72 m', text: 'Peas, mash and a brownie. Still warm. Nobody knows who is keeping it warm.', make: thing('tray', 2.5) },
  { id: 'carkeys', name: "Grandpa's Car Keys", where: 'Above 110 m', text: 'They jingle, drop a little change and slip away. Not yet, they say. Not yet.', make: carKeys },
  { id: 'overdue', name: 'The Overdue Book', rare: true, where: 'Rare, above 150 m', text: 'Fifty-one years late, and too far back to reach. Its pages fell out on the way down. You have been picking them up.', make: overdueBook },
  { id: 'jelly', name: 'Dust Clump', where: 'Everywhere', text: 'Drifts upward forever. Nobody knows where it goes.', make: dustClump },
  { id: 'pencil', name: 'The Chewed Pencil', where: 'Everywhere', text: 'Somebody lost this years ago. Somebody much bigger chews it when he is thinking.', make: () => { const p = lostPencil(); p.scale.setScalar(0.35); return p; } },
  { id: 'wisp', name: 'Lantern Wisp', where: 'Everywhere', text: 'A warm little light that bobs along beside the climb, keeping you company.', make: wisp },
  { id: 'door', name: 'The Little Door', where: 'Above 100 m', text: 'A door, inside the couch, with light behind it. It is never open when you get close.', make: door },
  { id: 'stairs', name: 'Stairs to Nowhere', where: 'Above 100 m', text: 'Someone built these once. They stop halfway, with a lamp still lit at the top.', make: stairs },
  { id: 'eye', name: 'The Eye in the Seam', where: 'Above 90 m', text: 'Somebody very big is looking for something very small. When the eye opens wide, keep moving. He thinks you are lost, and he sends lost things back down.', make: () => { const e = seamEye(); e.userData.setOpen(1); return e; } },
  { id: 'whale', name: 'Behind the Fabric', rare: true, where: 'Rare, above 500 m', text: 'Something enormous moves slowly behind the fabric wall. It does not seem to notice you. Yet.', make: whale },
  ...FINDS.map((f) => ({ id: f.id, name: f.name, text: f.text, find: true, rare: f.minM >= 200, where: f.minM ? `Found above ${f.minM} m` : 'Lost down the couch', make: f.make })),
];
// the standalone app: Grandpa's car keys and the overdue book belong to the house story, and Grandpa is not in it
if (SOLO) {
  for (const id of ['carkeys', 'overdue']) { const at = ENTRIES.findIndex((e) => e.id === id); if (at >= 0) ENTRIES.splice(at, 1); }
  const t = ENTRIES.find((e) => e.id === 'teeth'); if (t) { t.name = 'Somebody\'s Other Teeth'; t.text = 'Somebody lost them laughing. They are still laughing.'; }
}

type Log = Record<string, { seen: number; stomp: number }>;

export class Book {
  log: Log = {};
  private pics: Record<string, string> = {};
  onNew?: (e: Entry) => void;
  constructor() {
    try { this.log = JSON.parse(localStorage.getItem(K('ung_book')) || '{}'); } catch { this.log = {}; }
    this.forHouse();
  }
  private save() { try { localStorage.setItem(K('ung_book'), JSON.stringify(this.log)); } catch { /* storage blocked */ } this.forHouse(); }
  /** Ship round 6c (S14): the house notebook can read the Book too. It has none of these models or words, so the pages
   *  found so far are left for it as plain words (name, text, kind, seen, stomped) next to the book's own save. */
  private forHouse() {
    if (SOLO) return;
    try {
      const pages = ENTRIES.filter((e) => this.log[e.id]).map((e) => [e.id, e.name, e.text, e.creature ? 'c' : e.find ? 'f' : '', this.log[e.id].seen, this.log[e.id].stomp]);
      localStorage.setItem(K('ung_book') + '.pages', JSON.stringify({ total: ENTRIES.length, pages }));
    } catch { /* storage blocked */ }
  }
  has(id: string) { return !!this.log[id]; }
  get found() { return ENTRIES.filter((e) => this.has(e.id)).length; }

  see(id: string) {
    const e = ENTRIES.find((x) => x.id === id);
    if (!e) return;
    const first = !this.log[id];
    this.log[id] = this.log[id] ?? { seen: 0, stomp: 0 };
    this.log[id].seen++;
    this.save();
    if (first) this.onNew?.(e);
  }
  stomp(h: Hazard) {
    const id = bookId(h);
    if (!ENTRIES.some((e) => e.id === id)) return;
    if (!this.log[id]) this.see(id);
    this.log[id].stomp++;
    this.save();
  }

  // render each entry's model once into a little picture
  private renderPics() {
    if (Object.keys(this.pics).length) return;
    const size = 192;
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setSize(size, size); r.setPixelRatio(1);
    r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
    const sc = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(r);
    sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    sc.add(new THREE.HemisphereLight(0xcfe0ff, 0x302040, 1.4));
    const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(2, 3, 4); sc.add(key);
    const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 500);
    for (const e of ENTRIES) {
      const obj = e.make();
      obj.position.set(0, 0, 0); obj.rotation.set(0, e.creature ? 0.35 : 0.25, 0);
      if (e.id === 'lantern') obj.rotation.y = 0.5;
      sc.add(obj);
      obj.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(obj);
      const c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
      const rad = Math.max(sz.x, sz.y) * 0.62;
      cam.position.set(c.x, c.y + rad * 0.15, c.z + rad / Math.tan(THREE.MathUtils.degToRad(16)) + sz.z / 2);
      cam.lookAt(c);
      r.render(sc, cam);
      this.pics[e.id] = r.domElement.toDataURL('image/png');
      sc.remove(obj);
    }
    pm.dispose(); r.dispose(); r.forceContextLoss();
  }

  /** a little picture of one entry (rendered once, then kept) */
  pic(id: string): string | undefined { try { this.renderPics(); } catch { /* no pictures */ } return this.pics[id]; }
  name(id: string) { return ENTRIES.find((e) => e.id === id)?.name ?? id; }

  build(grid: HTMLElement, count: HTMLElement) {
    try { this.renderPics(); } catch (err) { console.warn('book pictures failed', err); }
    grid.innerHTML = '';
    for (const e of ENTRIES) {
      const got = this.log[e.id];
      const card = document.createElement('div');
      card.className = 'page' + (got ? '' : ' locked') + (e.rare ? ' rare' : '');
      const img = this.pics[e.id] ? `<img src="${this.pics[e.id]}" alt="">` : '<div class="noimg"></div>';
      const stats = got ? (e.creature ? `Seen ${got.seen} · Stomped ${got.stomp}` : e.find ? `Found ${got.seen}` : `Seen ${got.seen}`) : e.where;
      card.innerHTML = `${img}<b>${got ? e.name : '???'}</b><p>${got ? e.text : (e.rare ? 'Something rare lives up here.' : 'Not found yet.')}</p><small>${stats}</small>`;
      grid.appendChild(card);
    }
    count.textContent = `${this.found} / ${ENTRIES.length} found`;
  }
}
