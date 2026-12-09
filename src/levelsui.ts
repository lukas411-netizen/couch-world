// THE LEVELS BUTTON AND PAGE (Luke 2026-12-05 picked "B. Levels button and page"): a Levels photo beside Shop on the start
// screen, and a paper page that slides in from the right with all ten levels: the two built ones as cards, the rest locked.
// Its own piece: nothing here knows about the climb. main.ts hands it what is beaten and what to do when a level is picked.
import { LEVELS, isOpen, isBeaten, type LevelDef } from './levels';
import { kit } from './levelkit';
import pic1 from './levelpics/level1.jpg?inline';
import pic2 from './levelpics/level2.jpg?inline';
const PICS: Record<number, string> = { 1: pic1, 2: pic2 };
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1.5v11h-13V10zm2.2 0h5.6V7a2.8 2.8 0 0 0-5.6 0z"/></svg>';
const CSS = `
  .fam.lvfam { margin-left:4px; } .fam.lvfam b { color:var(--red); }
  .fam.lvfam i { background:#2b2030; display:flex; align-items:center; justify-content:center; font:400 34px/1 var(--slab); color:var(--tick); font-style:normal; }
  .fam.lvfam i small { font:400 13px/1 var(--type); color:#efe4c8; margin:12px 0 0 3px; }
  #lvSheet { position:fixed; inset:0; z-index:50; background:rgba(12,8,14,0); transition:background .25s; pointer-events:none; }
  #lvSheet.on { background:rgba(12,8,14,.55); pointer-events:auto; }
  #lvSheet .pg { position:absolute; top:0; bottom:0; right:0; width:min(92%, 430px); background:#efe4c8; box-shadow:-10px 0 30px rgba(0,0,0,.6); padding:calc(var(--safe-top, 0px) + 18px) 14px calc(var(--safe-bot, 0px) + 16px) 16px; box-sizing:border-box; overflow-y:auto; -webkit-overflow-scrolling:touch;
    background-image:repeating-linear-gradient(0deg, rgba(90,60,20,.045) 0 1px, transparent 1px 4px); transform:translateX(104%); transition:transform .28s cubic-bezier(.2,.9,.3,1); }
  #lvSheet.on .pg { transform:none; }
  #lvSheet h2 { margin:2px 0 14px; font:400 30px/1 var(--slab); color:#2a1a12; letter-spacing:.04em; display:flex; align-items:center; justify-content:space-between; }
  #lvBack { all:unset; cursor:pointer; box-sizing:border-box; min-height:44px; font:400 16px/1 var(--type); color:#2a1a12; background:#fff8e0; padding:14px 14px 10px; box-shadow:0 2px 0 rgba(0,0,0,.3); transform:rotate(2deg); letter-spacing:0; }
  .lv { all:unset; box-sizing:border-box; position:relative; display:flex; gap:11px; width:100%; background:#fffaf0; padding:8px; margin:0 0 20px; box-shadow:0 2px 0 rgba(0,0,0,.3), 0 6px 12px rgba(0,0,0,.18); cursor:pointer; }
  .lv:active { transform:scale(.98); }
  .lv .pic { flex:none; width:98px; height:118px; background:#222 center/cover no-repeat; }
  .lv .no { display:block; font:400 12px/1 var(--type); color:#8a5a26; letter-spacing:.1em; margin-top:3px; }
  .lv .nm { display:block; font:400 21px/1.05 var(--slab); color:#2a1a12; margin:9px 0 6px; }
  .lv .sy { display:block; font:italic 400 12px/1.25 var(--type); color:#6a5646; margin:2px 0 3px; }
  .lv .bs { display:block; font:400 13px/1.25 var(--type); color:#4a3a30; } .lv .bs b { color:#b3261c; font-weight:400; }
  .lv .dots { display:flex; gap:6px; margin-top:8px; align-items:center; }
  .lv .dots u { width:22px; height:22px; border-radius:50%; border:2px solid #2a1a12; box-sizing:border-box; font:400 13px/18px var(--slab); text-align:center; text-decoration:none; color:#2a1a12; }
  .lv .dots u.on { background:#3fae5a; color:#fff; } .lv .dots u.bg { width:30px; height:30px; line-height:26px; border-radius:6px; margin-left:4px; }
  .lv .go { position:absolute; right:-6px; top:-16px; background:var(--tick); color:var(--tickink); font:400 17px/1 var(--slab); padding:11px 14px 9px; transform:rotate(-3deg); box-shadow:0 3px 0 rgba(0,0,0,.4); letter-spacing:.05em; }
  .lv .st { position:absolute; right:8px; bottom:8px; font:400 12px/1 var(--slab); color:#b3261c; border:2px solid #b3261c; padding:4px 6px 3px; transform:rotate(-6deg); letter-spacing:.06em; }
  .lv.lock { cursor:default; opacity:.62; padding:0 10px; height:52px; align-items:center; background:#e2d6b8; box-shadow:0 2px 0 rgba(0,0,0,.2); margin-bottom:8px; }
  .lv.lock .n { font:400 22px/1 var(--slab); color:#6a5a48; width:30px; text-align:center; } .lv.lock .q { flex:1; font:400 14px/1 var(--type); color:#6a5a48; }
  .lv.lock svg { width:20px; height:20px; fill:#6a5a48; }
`;
export interface LevelsUi { button: HTMLButtonElement; open(): void; close(): void; isOpen(): boolean; setNow(n: number): void }
/** oldBoss: the height of the highest boss beaten before there were levels. minisDone(n): how many of that level's mini bosses are beaten (0 to 3) */
export function makeLevelsUi(o: { oldBoss: () => number; minisDone: (n: number) => number; pick: (d: LevelDef) => void; opened?: () => void; closed?: () => void }): LevelsUi {
  const st = document.createElement('style'); st.id = 'levelsCss'; st.textContent = CSS; document.head.appendChild(st);
  const button = document.createElement('button'); button.className = 'fam lvfam'; button.id = 'levelsBtn'; button.style.setProperty('--r', '-3deg'); button.setAttribute('aria-label', 'Levels');
  button.innerHTML = `<i><span id="lvNow">1</span><small>/${LEVELS.length}</small></i><b>Levels</b>`;
  const sheet = document.createElement('div'); sheet.id = 'lvSheet'; sheet.innerHTML = '<div class="pg"></div>'; document.body.appendChild(sheet);
  const pg = sheet.firstElementChild as HTMLElement;
  let up = false;
  const close = () => { if (!up) return; up = false; sheet.classList.remove('on'); o.closed?.(); };
  const draw = () => {
    const old = o.oldBoss(); pg.innerHTML = '<h2>LEVELS <button id="lvBack">&#8249; Back</button></h2>';
    (pg.querySelector('#lvBack') as HTMLElement).onclick = close;
    let lastOpen = 1;
    for (const d of LEVELS) {
      if (isOpen(d.n, old)) {
        lastOpen = d.n; const won = isBeaten(d.n, old), m = won ? 3 : o.minisDone(d.n);
        const b = document.createElement('button'); b.className = 'lv';
        b.innerHTML = `<span class="pic" style="background-image:url(${PICS[d.n] ?? ''})"></span><span><span class="no">LEVEL ${d.n}</span><span class="nm">${d.name}</span>${kit(d.n).story ? `<span class="sy">${kit(d.n).story}</span>` : ''}<span class="bs">Boss: <b>${d.bossName}</b></span>`
          + `<span class="dots">${[0, 1, 2].map((k) => (k < m ? '<u class="on">&#10003;</u>' : `<u>${k + 1}</u>`)).join('')}${won ? '<u class="bg on">&#10003;</u>' : '<u class="bg">B</u>'}</span></span>`
          + `<span class="go">JUMP IN</span>${won ? '<span class="st">BEATEN</span>' : ''}`;
        b.onclick = () => { close(); o.pick(d); };
        pg.appendChild(b);
      } else {
        const r = document.createElement('div'); r.className = 'lv lock';
        const prev = LEVELS[d.n - 2];
        r.innerHTML = `<span class="n">${d.n}</span><span class="q">${d.n === lastOpen + 1 && prev?.bossName ? `Beat ${prev.bossName} to open` : '? ? ?'}</span>${LOCK}`;
        pg.appendChild(r);
      }
    }
  };
  sheet.addEventListener('pointerdown', (e) => { if (e.target === sheet) close(); });
  const open = () => { if (up) return; up = true; draw(); pg.scrollTop = 0; void sheet.offsetWidth; sheet.classList.add('on'); o.opened?.(); };
  button.onclick = open;
  return { button, open, close, isOpen: () => up, setNow: (n) => { const el = button.querySelector('#lvNow'); if (el) el.textContent = String(n); } };
}
