// Intro scenes: the short story that plays the first time the girls find their way into a world.
// This file is the part every world shares and knows nothing about any one of them:
//   - a script of beats (somebody says a line, something happens, a pause),
//   - speech bubbles pinned over whoever is talking,
//   - movie bars, a fade to black, one Skip button, tap anywhere for the next line,
//   - remembering which intros have been seen (so the second visit goes straight in).
// A world supplies an IntroDef (its script) and an IntroHost (its stage: where the speakers are on
// screen and what each cue does). It runs on the game's own clock: call update(dt) every frame.
// It only touches the page, not the 3D engine, so the house can use the same file for the tunnel.

export interface Speaker { name: string; color: string }
export type Beat =
  | { who: string; say: string; cue?: string }   // a line of dialogue; the cue fires as the line appears
  | { cue: string; wait?: number }               // something happens on stage, then wait this many seconds
  | { wait: number };
export interface IntroDef {
  id: string;                          // 'couch', 'tunnel', ...: also the key it is remembered under
  speakers: Record<string, Speaker>;
  beats: Beat[];
}
export interface IntroHost {
  /** Where the speaker's bubble should point, in page pixels (the top of her head). */
  anchor(who: string): { x: number; y: number } | null;
  /** A cue from the script: move the actors, change the light, make a sound. */
  cue?(name: string, player: IntroPlayer): void;
  /** A line has appeared (a soft blip per speaker, if the world wants one). */
  spoke?(who: string): void;
}

// ---------------------------------------------------------------- which intros have been seen
const KEY = 'km.intros.v1';
function seenMap(): Record<string, number> {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; }
}
export function introSeen(id: string) { return !!seenMap()[id]; }
export function markIntroSeen(id: string) {
  try { const m = seenMap(); if (!m[id]) { m[id] = Date.now(); localStorage.setItem(KEY, JSON.stringify(m)); } } catch { /* storage blocked: it just plays again */ }
}

// ---------------------------------------------------------------- the page furniture
const CSS = `
#kmIntro { position:fixed; inset:0; z-index:40; overflow:hidden; touch-action:none; user-select:none; -webkit-user-select:none; cursor:pointer; }
#kmIntro .black { position:absolute; inset:0; background:#05030a; opacity:1; pointer-events:none; }
#kmIntro .bar { position:absolute; left:0; right:0; height:9vh; background:#05030a; transition:transform .7s ease; pointer-events:none; }
#kmIntro .bar.t { top:0; transform:translateY(-100%); } #kmIntro .bar.b { bottom:0; transform:translateY(100%); }
#kmIntro.on .bar { transform:none; }
#kmIntro .bub { position:absolute; left:0; top:0; max-width:min(300px,78vw); width:max-content; padding:11px 15px 10px; border-radius:16px;
  background:#fbf8f0; color:#231a1a; font:700 19px/1.25 'Nunito','Fredoka',system-ui,sans-serif; letter-spacing:.005em;
  box-shadow:0 3px 0 rgba(0,0,0,.4), 0 10px 22px rgba(0,0,0,.5); opacity:0; pointer-events:none; transform-origin:50% 100%; }
#kmIntro .bub.show { opacity:1; animation:introPop .22s cubic-bezier(.2,1.5,.4,1); }
#kmIntro .bub b { display:block; margin:0 0 3px; font:800 11px/1 'Nunito','Fredoka',system-ui,sans-serif; letter-spacing:.14em; text-transform:uppercase; color:var(--c,#c8352f); }
#kmIntro .bub i { position:absolute; left:var(--tail,50%); bottom:-9px; width:18px; height:18px; margin-left:-9px; background:#fbf8f0; transform:rotate(45deg); border-radius:3px; box-shadow:3px 3px 0 rgba(0,0,0,.4); z-index:-1; }
#kmIntro .bub u { position:absolute; right:10px; bottom:6px; width:0; height:0; border:5px solid transparent; border-top:7px solid currentColor; border-bottom:0; text-decoration:none; opacity:.4; animation:introNudge 1s ease-in-out infinite; }   /* a drawn arrow, not a typed one (6c) */
#kmIntro .skip { position:absolute; right:calc(env(safe-area-inset-right,0px) + 12px); top:calc(env(safe-area-inset-top,0px) + 12px); min-width:64px; min-height:44px; padding:0 14px;
  border:0; border-radius:99px; background:rgba(251,248,240,.14); color:#fbf8f0; font:800 14px/1 'Nunito','Fredoka',system-ui,sans-serif; letter-spacing:.06em;
  display:flex; align-items:center; gap:7px; cursor:pointer; pointer-events:auto; -webkit-tap-highlight-color:transparent; opacity:0; transition:opacity .5s .6s; }
#kmIntro.on .skip { opacity:1; }
#kmIntro .skip svg { width:15px; height:15px; fill:#fbf8f0; }
@keyframes introPop { from { scale:.7; opacity:0; } to { scale:1; opacity:1; } }
@keyframes introNudge { 50% { transform:translateY(2px); } }
`;

export class IntroPlayer {
  done = false;
  /** how the intro ended, once done */
  ended: 'end' | 'skip' | null = null;
  private root: HTMLElement; private blackEl: HTMLElement; private bub: HTMLElement;
  private i = -1; private left = 0; private who = '';
  private black = 1; private blackTo = 1; private blackRate = 1;
  private closing = false;
  private onEnd: (how: 'end' | 'skip') => void;

  constructor(private def: IntroDef, private host: IntroHost, onEnd: (how: 'end' | 'skip') => void, parent: HTMLElement = document.body) {
    this.onEnd = onEnd;
    if (!document.getElementById('introCss')) { const s = document.createElement('style'); s.id = 'introCss'; s.textContent = CSS; document.head.appendChild(s); }
    const r = this.root = document.createElement('div'); r.id = 'kmIntro';
    r.innerHTML = '<div class="black"></div><div class="bar t"></div><div class="bar b"></div><div class="bub"></div>'
      + '<button class="skip" aria-label="Skip the story">Skip<svg viewBox="0 0 24 24"><path d="M3 5l8 7-8 7zM12 5l8 7-8 7z"/></svg></button>';
    parent.appendChild(r);
    this.blackEl = r.querySelector('.black')!; this.bub = r.querySelector('.bub')!;
    const skip = r.querySelector('.skip') as HTMLElement;
    const stop = (e: Event) => { e.preventDefault(); e.stopPropagation(); };
    skip.addEventListener('pointerdown', (e) => { stop(e); this.skip(); });
    r.addEventListener('pointerdown', (e) => { stop(e); this.next(); });
    requestAnimationFrame(() => r.classList.add('on'));
    this.advance();
  }

  /** Fade the black sheet over the scene: 1 = all black, 0 = clear. */
  fadeTo(a: number, seconds: number) { this.blackTo = a; this.blackRate = 1 / Math.max(0.01, seconds); }

  /** A tap: straight on to the next line. Round 21 (Luke: "skip directly to the next dialog box"): the pause before the next
   *  line is cut short too (never to nothing, so whatever the cue started still gets a moment). */
  private hurry = false;
  next() {
    if (this.closing || this.done) return;
    const b = this.def.beats[this.i];
    if (b && 'say' in b && this.left > 0.25) { this.left = Math.min(this.left, 0.02); this.hurry = true; }
  }

  /** The Skip button: one tap, the story is over and the world starts. */
  skip() {
    if (this.closing || this.done) return;
    this.close('skip', 0.35);
  }

  private close(how: 'end' | 'skip', fade: number) {
    this.closing = true; this.ended = how;
    this.bub.classList.remove('show'); this.who = '';
    this.root.classList.remove('on');
    if (how === 'skip') { this.fadeTo(1, fade); this.left = fade + 0.05; } else this.left = 0;
  }

  private advance() {
    this.i++;
    const b = this.def.beats[this.i];
    this.bub.classList.remove('show'); this.who = '';
    if (!b) { this.close('end', 0); return; }
    if ('cue' in b && b.cue) this.host.cue?.(b.cue, this);
    if ('say' in b) {
      const sp = this.def.speakers[b.who] ?? { name: b.who, color: '#c8352f' };
      this.bub.innerHTML = `<b></b><span></span><i></i><u></u>`;
      (this.bub.firstElementChild as HTMLElement).textContent = sp.name;
      (this.bub.children[1] as HTMLElement).textContent = b.say;
      this.bub.style.setProperty('--c', sp.color);
      this.who = b.who;
      void this.bub.offsetWidth; this.bub.classList.add('show');
      // long enough for a six-year-old to read it, or to have it read to her
      this.left = Math.max(2.5, 1.3 + b.say.split(/\s+/).length * 0.38);
      this.host.spoke?.(b.who);
      this.place();
      this.hurry = false;
    } else this.left = this.hurry ? Math.min(b.wait ?? 0, 0.3) : b.wait ?? 0;
  }

  private place() {
    if (!this.who) return;
    const a = this.host.anchor(this.who); if (!a) return;
    const W = this.root.clientWidth, w = this.bub.offsetWidth, h = this.bub.offsetHeight;
    const x = Math.max(10, Math.min(W - w - 10, a.x - w / 2));
    const y = Math.max(this.root.clientHeight * 0.1, a.y - h - 16);
    this.bub.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    this.bub.style.setProperty('--tail', Math.max(22, Math.min(w - 22, a.x - x)).toFixed(0) + 'px');
  }

  update(dt: number) {
    if (this.done) return;
    if (this.black !== this.blackTo) {
      const d = this.blackRate * dt;
      this.black = this.black < this.blackTo ? Math.min(this.blackTo, this.black + d) : Math.max(this.blackTo, this.black - d);
      this.blackEl.style.opacity = this.black.toFixed(3);
    }
    this.left -= dt;
    if (this.closing) {
      if (this.left <= 0) { this.done = true; this.onEnd(this.ended!); }
      return;
    }
    this.place();
    while (!this.closing && this.left <= 0) this.advance();
  }

  /** The world has swapped its scene in underneath: lift the black and take the page furniture away. */
  dispose(fade = 0.6) {
    const r = this.root;
    r.style.pointerEvents = 'none';
    this.blackEl.style.transition = `opacity ${fade}s ease`; this.blackEl.style.opacity = '0';
    setTimeout(() => r.remove(), fade * 1000 + 80);
  }
}
