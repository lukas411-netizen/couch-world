// The listen page for the Road Trip mix pass (2026-12-14): /mix.html. Plays the game's own sound engine (roadsfx.ts and
// roadmusic.ts) through little scripted moments, with the approved mix (old) or the mix pass (new) side by side.
// tools/sfx/mixcheck.cjs drives the same scenes offline (window.mixRender) to measure them.
import { Audio } from './audio';
import { RoadSfx } from './roadsfx';
import { RoadMusic, type Track } from './roadmusic';

type Step = [number, string, Record<string, number>?];   // seconds, sound (or 'plunge'), options
interface Scene { title: string; say: string; music?: Track; line?: [number, number]; steps: () => Step[]; len: number }
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

const SCENES: Scene[] = [
  { title: '30 plunges in a row', say: 'A long streak. Listen for the same squish twice.', len: 13, steps: () =>
    Array.from({ length: 30 }, (_, i): Step => [0.2 + i * 0.4, 'plunge', { pitch: [0.7, 1, 1, 1.3][i % 4], chain: i }]) },
  { title: 'Power plunge burst', say: 'Ten bugs pop at once.', len: 3, steps: () => [[0.1, 'power_bam'],
    ...Array.from({ length: 10 }, (_, i): Step => [0.35 + i * 0.08, 'squish', { rate: 1 + i * 0.03 }])] },
  { title: 'Busy hailstorm', say: 'Hail, bugs landing, plunges, the wiper. Too much at once gets thinned.', music: 'hail', len: 7, steps: () => {
    const s: Step[] = [[0.2, 'hail_warn'], [5, 'wiper_warn'], [5.8, 'wiper_sweep'], [6.1, 'wiper_squash'], [6.2, 'wiper_squash']];
    for (let t = 0.8; t < 6; t += rnd(0.05, 0.2)) s.push([t, Math.random() < 0.15 ? 'hail_big' : 'hail']);
    for (let t = 1; t < 5.5; t += rnd(0.3, 0.6)) { s.push([t, 'plunge', { pitch: rnd(0.7, 1.3), chain: Math.floor(t * 2) }], [t + 0.12, 'coin'], [t + 0.05, 'tick']); }
    for (let t = 1.2; t < 5; t += rnd(0.4, 0.9)) s.push([t, Math.random() < 0.3 ? 'glass_big' : 'glass_mid'], [t, 'bug_splat']);
    return s; } },
  { title: 'Warnings on a phone', say: 'The puffer’s fuse, hail coming, the boss arriving. These were lost on a phone.', music: 'highway', len: 7, steps: () => [
    ...Array.from({ length: 8 }, (_, i): Step => [0.3 + i * 0.25, 'puff_tick']), [2.4, 'puff_pop'], [3.2, 'hail_warn'], [4.4, 'boss_in'], [6.2, 'slam']] },
  { title: 'Music under a line', say: 'Somebody talks: the music steps back. A big BAM dips it too.', music: 'driveway', line: [2, 3.2], len: 9, steps: () => [
    [1, 'plunge', { pitch: 1, chain: 1 }], [6.6, 'power_bam'], [7.6, 'plunge', { pitch: 1, chain: 2 }]] },
];

const audio = new Audio();
const sx = new RoadSfx(audio), mu = new RoadMusic(audio);
sx.onHero = (at, k) => mu.duck(at, k); sx.onBig = (at, d, h) => mu.big(at, d, h);
mu.watchTalk([document.getElementById('line')!]);
let timers: number[] = [];
const st = document.getElementById('st')!;
let bp: BiquadFilterNode | null = null, bp2: BiquadFilterNode | null = null;
function start() {
  audio.unlock(); sx.init(); mu.level = 0.7; mu.init();
  const ctx = audio.ctx!;
  if (!bp) {   // the phone speaker: 350 Hz - 5 kHz, between the buses and the master
    const mk = () => { const a = ctx.createBiquadFilter(); a.type = 'highpass'; a.frequency.value = 350; a.Q.value = 0.9; const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = 5000; a.connect(b); b.connect(audio.master); return a; };
    bp = mk(); bp2 = mk(); phone();
  }
}
function phone() {
  const on = (document.getElementById('phone') as HTMLInputElement).checked;
  if (!bp) return;
  audio.sfxBus.disconnect(); audio.musicBus.disconnect();
  audio.sfxBus.connect(on ? bp : audio.master); audio.musicBus.connect(on ? bp2! : audio.master);
  sx.phone = on || matchMedia('(pointer: coarse)').matches;
}
function stop() { for (const t of timers) clearTimeout(t); timers = []; mu.stop(0.3); document.getElementById('line')!.classList.remove('on'); }
function fire(s: Step) {
  const [, n, o = {}] = s;
  if (n === 'plunge') sx.plunge(o.pitch ?? 1, o.chain ?? 0, rnd(-0.4, 0.4)); else sx.play(n, { ...o, pan: rnd(-0.4, 0.4) });
}
async function run(sc: Scene, old: boolean) {
  start(); stop(); sx.oldMix = old; mu.oldMix = old; sx.dropped = 0;
  const wait = Date.now(); while (!sx.ready && Date.now() - wait < 6000) await new Promise((r) => setTimeout(r, 100));
  const lead = sc.music ? 1.2 : 0;
  if (sc.music) mu.play(sc.music);
  if (sc.line) { const l = document.getElementById('line')!; timers.push(window.setTimeout(() => l.classList.add('on'), (lead + sc.line[0]) * 1000), window.setTimeout(() => l.classList.remove('on'), (lead + sc.line[0] + sc.line[1]) * 1000)); }
  for (const s of sc.steps()) timers.push(window.setTimeout(() => fire(s), (lead + s[0]) * 1000));
  timers.push(window.setTimeout(() => { mu.stop(1); st.textContent = old ? '' : `${sx.dropped} small sounds skipped so the big ones read`; }, (lead + sc.len) * 1000));
  st.textContent = (old ? 'OLD mix: ' : 'NEW mix: ') + sc.title;
}

const cards = document.getElementById('cards')!;
for (const sc of SCENES) {
  const c = document.createElement('div'); c.className = 'card';
  c.innerHTML = `<h2>${sc.title}</h2><p>${sc.say}</p><div class="row"><button class="old">Old</button><button class="new">New</button></div>`;
  c.querySelector('.old')!.addEventListener('click', () => void run(sc, true));
  c.querySelector('.new')!.addEventListener('click', () => void run(sc, false));
  cards.appendChild(c);
}
document.getElementById('stop')!.addEventListener('click', stop);
document.getElementById('phone')!.addEventListener('change', () => { start(); phone(); });
void fetch((import.meta as any).env?.BASE_URL + 'sfx/road/manifest.json').then((r) => r.json()).then((man: Record<string, number>) => {
  const all = document.getElementById('all')!;
  for (const n of Object.keys(man).sort()) {
    const b = document.createElement('button'); b.textContent = n.replace(/_/g, ' ');
    b.addEventListener('click', async () => { start(); sx.oldMix = false; const w = Date.now(); while (!sx.ready && Date.now() - w < 6000) await new Promise((r) => setTimeout(r, 100)); sx.play(n); });
    all.appendChild(b);
  }
});

// ---------------------------------------------------------------- offline check (tools/sfx/mixcheck.cjs)
// Renders sounds through the real engine into an OfflineAudioContext, no speakers needed: each 'name:take' in the list
// starts gap seconds after the one before (no random pitch or level, so old and new compare fairly).
(window as any).mixRender = async (list: string[], old: boolean, ph: boolean, gap = 2.5) => {
  const sr = 44100, ctx = new OfflineAudioContext(1, Math.ceil(sr * gap * list.length), sr);
  const fake: any = { ctx, muted: false, sfxOff: false, sfxBus: ctx.createGain(), musicBus: ctx.createGain() };
  fake.sfxBus.connect(ctx.destination); fake.musicBus.connect(ctx.destination);
  const s = new RoadSfx(fake); s.oldMix = old; s.phone = ph; s.init();
  const w = Date.now(); while (!s.ready && Date.now() - w < 30000) await new Promise((r) => setTimeout(r, 50));
  const R = Math.random; Math.random = () => 0.5;   // no nudges: jit 0, vj 0.5 for every sound, tone 0
  list.forEach((e, i) => { const [n, t] = e.split(':'); s.forget(); s.play(n, { at: i * gap + 0.02, take: +t }); });
  Math.random = R;
  const d = (await ctx.startRendering()).getChannelData(0);
  let b = ''; const u8 = new Uint8Array(d.buffer); for (let i = 0; i < u8.length; i += 0x8000) b += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return b && btoa(b);
};
