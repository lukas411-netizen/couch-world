// THE BIG GREEN GO (Luke 2026-12-13): one word, there at once, a tap anywhere does the same.
// Its look, after a few rounds with Luke: not drips, not a balloon, not planted on the hood. A chunky button made of the
// SAME GOO as the bug splats (lime glow in the middle, deep green edges, glassy rim highlights, tiny bubbles), hovering
// above the hood and begging to be pressed (boing + ripple rings). The word is part of the button (inside the same SVG
// group), so it bobs, boings and squishes as one. Pressed: it squishes flat, then SPLATS into a goo splat (plunge/goo1.png).
// Shared by the windshield game (road.ts, inside #rd) and the couch climb (main.ts). `sel` is the button's selector.
// Both pages sit at the site root, so 'plunge/...' resolves on both.
export const GO_PRESS_MS = 230;   // squish + splat before the game goes
const TOP = 'M100 20 C152 20 182 50 182 92 C182 132 150 156 100 156 C50 156 18 132 18 92 C18 50 48 20 100 20 Z';
// the play triangle pressed into the goo (Luke 2026-12-13: "letters go, a classic play icon embossed into the button"). Luke picked the raised cream one; ?goi=in = pressed into the goo, ?goi=word = the old GO
const GOI = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('goi') : null;
const TRI = (dx: number, dy: number, fill: string, extra = '') => `<path d="M86 62 L86 118 L132 90 Z" transform="translate(${dx} ${dy})" fill="${fill}" stroke="${fill}" stroke-width="14" stroke-linejoin="round"${extra}/>`;
// ONE ICON PER ACTION (Luke 2026-12-13): play = first try at a stop, redo = try again / replay a stop you've made, next = on to
// the next stop. Same raised cream style as the approved play triangle. The button's data-ic picks which one shows (goIcon)
export type GoIcon = 'play' | 'redo' | 'next';
const RAISE = (d: string, stroke = false) => stroke
  ? `<path d="${d}" transform="translate(0 6)" fill="none" stroke="#173f05" stroke-width="25" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#173f05" stroke-width="25" stroke-linecap="round"/>`
  : `<path d="${d}" transform="translate(0 6)" fill="#173f05" stroke="#173f05" stroke-width="22" stroke-linejoin="round"/><path d="${d}" fill="#173f05" stroke="#173f05" stroke-width="22" stroke-linejoin="round"/>`;
const ARC = 'M19.9 -16.7 A26 26 0 1 1 -4.5 -25.6', HEAD = 'M8 -27.8 L-2.6 -14.8 L-6.4 -36.4 Z', FF = 'M-30 -22 L-30 22 L-2 0 Z M-2 -22 L-2 22 L26 0 Z';
const REDO = `<g class="cb-w cb-i" data-i="redo"><g transform="translate(100 90) scale(1.2 1.1)">${RAISE(ARC, true)}${RAISE(HEAD)}<path d="${ARC}" fill="none" stroke="#fffbea" stroke-width="12" stroke-linecap="round"/><path d="${HEAD}" fill="#fffbea" stroke="#fffbea" stroke-width="11" stroke-linejoin="round"/><path d="M-25 -6 A26 26 0 0 1 -14 -21" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".9"/></g></g>`;
const NEXT = `<g class="cb-w cb-i" data-i="next"><g transform="translate(102 90) scale(1.2 1.1)">${RAISE(FF)}<path d="${FF}" fill="#fffbea" stroke="#fffbea" stroke-width="11" stroke-linejoin="round"/><path d="M-32 -17 L-32 2" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/></g></g>`;
// THE BEETLE (Luke 2026-12-13, picked "Beetle B" from round 2 of housings): a goo dome bursting out of a cartoon beetle's
// open shell, googly eyes, little legs. The art is a 3D render with the baked icon painted out (public/plunge/ui/go-beetle.webp,
// source art/pipeline/world/src/gob-b1.png); the icons are drawn on top in the shell's teal with a cream rim, so the button can
// show play / try again / next. ?go=goo = the goo button before it.
const BEETLE = (typeof location !== 'undefined' ? new URLSearchParams(location.search).get('go') : null) !== 'goo';
// ONE GO BUG PER STOP (Luke 2026-12-13): each stop's button is a bug that's new at that stop, made on the beetle's recipe (its
// own body cups the goo like hands, head low at the front, colour that pops on the lime, no clothes). Art: renders with the
// baked icon painted out (art/pipeline/world/gobugs.py -> public/plunge/ui/go-<k>.webp); the icons are drawn on top, tinted to
// the bug with a cream rim. Index = stop (0 Driveway); later stops use the beetle until they get theirs. goSkin(btn, stop).
const SKINS = [
  { k: 'beetle', x: 2.0, y: 14.3, w: 196.0, h: 167.7, ix: 105.8, iy: 62.5, s: 0.922, c: ['#7cf0d2', '#1fa88e', '#0b5c50'], side: '#073f37', hi: '#e9fff8' },
  { k: 'bee', x: 2.8, y: 10, w: 194.4, h: 172, ix: 114.5, iy: 62.8, s: 0.907, c: ['#ffe680', '#f2b01c', '#8e5205'], side: '#3a2306', hi: '#fff6d0' },
  { k: 'gord', x: 2.0, y: 13.3, w: 196.0, h: 168.7, ix: 103.5, iy: 60.1, s: 0.899, c: ['#ffd27e', '#f08a1e', '#8a3e06'], side: '#4a1e02', hi: '#fff3dc' },
  { k: 'gus', x: 2.0, y: 16.3, w: 196.0, h: 165.7, ix: 104.9, iy: 82.8, s: 0.724, c: ['#f0c494', '#a8653a', '#4d2a12'], side: '#2c170a', hi: '#fff0e0' },
  { k: 'gail', x: 2.0, y: 31.0, w: 196.0, h: 151.0, ix: 104.5, iy: 73.7, s: 0.812, c: ['#9af4ff', '#2ab4d8', '#22307a'], side: '#0e1440', hi: '#e8fdff' },
];
const BEETLE_DEFS = `<filter id="cbBs" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5"/></filter>`
  + SKINS.map((k) => `<linearGradient id="cbB-${k.k}" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${k.c[0]}"/><stop offset=".45" stop-color="${k.c[1]}"/><stop offset="1" stop-color="${k.c[2]}"/></linearGradient><clipPath id="cbD-${k.k}"><circle cx="${k.ix}" cy="${k.iy}" r="${(k.s * 78).toFixed(1)}"/></clipPath>`).join('');
const bugIcon = (sk: typeof SKINS[number], k: GoIcon) => {
  const f = k === 'play' ? 'M-13 -27 L-13 27 L31 0 Z' : k === 'next' ? FF : HEAD;
  const lay = (dx: number, dy: number, col: string, w: number, extra = '') => `<path d="${f}" transform="translate(${dx} ${dy})" fill="${col}" stroke="${col}" stroke-width="${w}" stroke-linejoin="round"${extra}/>`
    + (k === 'redo' ? `<path d="${ARC}" transform="translate(${dx} ${dy})" fill="none" stroke="${col}" stroke-width="${w + 4}" stroke-linecap="round"${extra}/>` : '');
  const hi = k === 'play' ? 'M-15 -20 L-15 4' : k === 'next' ? 'M-32 -16 L-32 2' : 'M-25 -6 A26 26 0 0 1 -14 -21';
  return `<g class="cb-w${k === 'play' ? '' : ' cb-i'}"${k === 'play' ? '' : ` data-i="${k}"`}><g transform="translate(${sk.ix} ${sk.iy}) scale(${sk.s} ${(sk.s * 0.93).toFixed(3)})">`
    + lay(3, 9, '#0b3a10', 14, ' opacity=".45" filter="url(#cbBs)"') + lay(0, 0, '#f3efcf', 17) + lay(0, 5, sk.side, 10) + lay(0, 0, `url(#cbB-${sk.k})`, 9)
    + `<path d="${hi}" fill="none" stroke="${sk.hi}" stroke-width="4" stroke-linecap="round" opacity=".9"/></g></g>`;
};
const BEETLE_BTN = SKINS.map((sk) => `<g class="cb-sk" data-s="${sk.k}"><image href="plunge/ui/go-${sk.k}.webp" x="${sk.x}" y="${sk.y}" width="${sk.w}" height="${sk.h}"/>
 <g clip-path="url(#cbD-${sk.k})"><rect class="cb-gl" x="-60" y="0" width="46" height="200" fill="url(#cbGlint)" transform="skewX(-22)"/></g>
 ${bugIcon(sk, 'play')}${bugIcon(sk, 'redo')}${bugIcon(sk, 'next')}</g>`).join('');
/** which stop's bug the button wears (0 = the Driveway's beetle; past the last one, the beetle) */
export function goSkin(btn: HTMLElement, stop: number) { btn.dataset.skin = (SKINS[stop] ?? SKINS[0]).k; }
export function goIcon(btn: HTMLElement, k: GoIcon) { btn.dataset.ic = k; btn.setAttribute('aria-label', k === 'redo' ? 'Try again' : k === 'next' ? 'Next stop' : 'Go'); }
const PLAY0 = GOI === 'word' ? `<g class="cb-w" font-family="'Alfa Slab One','Londrina Solid',Georgia,serif" font-size="68" text-anchor="middle" letter-spacing="1">
  <text x="100" y="114" fill="#173f05" stroke="#173f05" stroke-width="11" stroke-linejoin="round">GO</text>
  <text x="100" y="108" fill="#fffbea" stroke="#173f05" stroke-width="10" stroke-linejoin="round" paint-order="stroke">GO</text>
 </g>` : GOI !== 'in' ? `<g class="cb-w">${TRI(0, 6, '#173f05')}<path d="M86 62 L86 118 L132 90 Z" fill="#fffbea" stroke="#173f05" stroke-width="22" stroke-linejoin="round" paint-order="stroke"/><path d="M86 62 L86 118 L132 90 Z" fill="#fffbea" stroke="#fffbea" stroke-width="12" stroke-linejoin="round"/><path d="M84 66 L84 92" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/></g>`
  : `<g class="cb-w">${TRI(2.5, 4, '#efffa8', ' opacity=".9"')}${TRI(-2, -3.5, '#173f05', ' opacity=".9"')}${TRI(0, 0, 'url(#cbPl)')}<path d="M86 62 L86 118 L132 90 Z" fill="url(#cbPs)" stroke="url(#cbPs)" stroke-width="14" stroke-linejoin="round"/></g>`;
const PLAY = PLAY0 + REDO + NEXT;
const GOO = `<svg class="cb" viewBox="0 0 200 200" aria-hidden="true"><defs>
<radialGradient id="cbT" cx="46%" cy="44%" r="66%"><stop offset="0" stop-color="#eaff8a"/><stop offset=".3" stop-color="#c4f23e"/><stop offset=".68" stop-color="#86d21c"/><stop offset=".9" stop-color="#4f9e10"/><stop offset="1" stop-color="#3a840c"/></radialGradient>
<linearGradient id="cbSd" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2c6e08"/><stop offset=".3" stop-color="#58aa14"/><stop offset=".55" stop-color="#7cc61c"/><stop offset="1" stop-color="#2a6a08"/></linearGradient>
<radialGradient id="cbIn" cx="50%" cy="58%" r="45%"><stop offset="0" stop-color="#f6ffb0" stop-opacity=".7"/><stop offset="1" stop-color="#f6ffb0" stop-opacity="0"/></radialGradient>
<radialGradient id="cbAo" cx="50%" cy="40%" r="62%"><stop offset=".72" stop-color="#1d5205" stop-opacity="0"/><stop offset="1" stop-color="#1d5205" stop-opacity=".55"/></radialGradient>
<radialGradient id="cbSh"><stop offset="0" stop-color="#000" stop-opacity=".6"/><stop offset=".6" stop-color="#000" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<radialGradient id="cbGl"><stop offset="0" stop-color="#d4ff6a" stop-opacity=".95"/><stop offset=".5" stop-color="#9be02a" stop-opacity=".35"/><stop offset="1" stop-color="#9be02a" stop-opacity="0"/></radialGradient>
<linearGradient id="cbGlint" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="cbPl" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#2f7408"/><stop offset=".55" stop-color="#4f9e10"/><stop offset="1" stop-color="#7cc61c"/></linearGradient>
<radialGradient id="cbPs" cx="30%" cy="20%" r="80%"><stop offset="0" stop-color="#0d2e02" stop-opacity=".55"/><stop offset=".5" stop-color="#0d2e02" stop-opacity="0"/></radialGradient>
<clipPath id="cbTop"><path d="${TOP}"/></clipPath>${BEETLE ? BEETLE_DEFS : ''}
</defs>
<g class="cb-rp" fill="none" stroke="#d4ff6a" stroke-width="6">${BEETLE ? '<ellipse cx="102" cy="96" rx="96" ry="80"/><ellipse cx="102" cy="96" rx="96" ry="80"/>' : '<ellipse cx="100" cy="92" rx="84" ry="68"/><ellipse cx="100" cy="92" rx="84" ry="68"/>'}</g>
<g class="cb-sh"><ellipse cx="100" cy="192" rx="92" ry="18" fill="url(#cbGl)"/><ellipse cx="100" cy="192" rx="62" ry="10" fill="url(#cbSh)"/></g>
<g class="cb-sp"><image href="plunge/goo1.png" x="-20" y="-10" width="240" height="240"/></g>
<g class="cb-hov"><g class="cb-btn">
${BEETLE ? BEETLE_BTN : ` <path d="M18 92 C18 132 50 156 100 156 C150 156 182 132 182 92 L182 112 C182 150 150 174 100 174 C50 174 18 150 18 112 Z" fill="url(#cbSd)"/>
 <path d="M24 118 C32 148 62 166 100 167 C138 166 168 148 176 118" fill="none" stroke="#e6ff9a" stroke-width="3" stroke-linecap="round" opacity=".7"/>
 <path d="M18 92 L18 112 C18 150 50 174 100 174 C150 174 182 150 182 112 L182 92" fill="none" stroke="#173f05" stroke-width="5" stroke-linejoin="round"/>
 <path d="${TOP}" fill="url(#cbT)"/>
 <path d="${TOP}" fill="url(#cbIn)"/>
 <path d="${TOP}" fill="url(#cbAo)"/>
 <g fill="#f4ffc8" opacity=".55"><circle cx="58" cy="112" r="2.6"/><circle cx="66" cy="120" r="1.6"/><circle cx="142" cy="116" r="2.2"/><circle cx="132" cy="128" r="1.4"/><circle cx="40" cy="86" r="1.8"/><circle cx="160" cy="80" r="2"/><circle cx="118" cy="136" r="1.8"/><circle cx="84" cy="134" r="1.3"/></g>
 <g fill="none" stroke="#d9ff7a" stroke-width="1.4" opacity=".7"><circle cx="150" cy="104" r="5"/><circle cx="50" cy="128" r="4"/><circle cx="104" cy="142" r="3"/></g>
 <path d="${TOP}" fill="none" stroke="#173f05" stroke-width="5"/>
 <path d="M30 80 C38 46 66 28 110 26" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".85"/>
 <path d="M126 30 C150 36 166 50 172 66" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".6"/>
 <path d="M168 112 C160 128 146 140 128 146" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45"/>
 <ellipse cx="58" cy="48" rx="13" ry="6" fill="#fff" opacity=".8" transform="rotate(-32 58 48)"/>
 <circle cx="80" cy="36" r="3.4" fill="#fff" opacity=".85"/>
 <g clip-path="url(#cbTop)"><rect class="cb-gl" x="-60" y="0" width="46" height="200" fill="url(#cbGlint)" transform="skewX(-22)"/></g>
 ${PLAY}`}
</g></g></svg>`;
export const GO_HTML = GOO;
const SKIN_CSS = (sel: string) => SKINS.map((k) => `${sel}[data-skin="${k.k}"] .cb-sk[data-s="${k.k}"]`).join(', ') + ' { display:inline; }';
export function goCss(sel: string, pos: string) {
  return `${sel} { all:unset; box-sizing:border-box; position:${pos}; left:50%; bottom:calc(14px + env(safe-area-inset-bottom)); width:clamp(140px,44vw,184px); height:clamp(140px,44vw,184px); margin-left:calc(clamp(140px,44vw,184px) / -2); cursor:pointer; z-index:7;
  display:flex; align-items:center; justify-content:center; -webkit-tap-highlight-color:transparent; touch-action:manipulation;
  opacity:0; transform:scale(.3); pointer-events:none; transition:opacity .18s; }
${sel}.on { opacity:1; transform:scale(1); pointer-events:auto; animation:cbIn .55s cubic-bezier(.3,1.4,.5,1); }
${sel} .cb-sk { display:none; }
${sel}:not([data-skin]) .cb-sk[data-s="beetle"], ${SKIN_CSS(sel)}
${sel} .cb-i { display:none; }
${sel}[data-ic="redo"] .cb-w:not(.cb-i), ${sel}[data-ic="next"] .cb-w:not(.cb-i) { display:none; }
${sel}[data-ic="redo"] .cb-i[data-i="redo"], ${sel}[data-ic="next"] .cb-i[data-i="next"] { display:inline; }
${sel} .cb { position:absolute; inset:0; width:100%; height:100%; overflow:visible; }
${sel}.on .cb { animation:cbBoing 1.8s ease-in-out .6s infinite; transform-origin:50% 90%; }
${sel} .cb-hov { transform-origin:100px 172px; animation:cbHov 2.2s ease-in-out infinite; }
${sel} .cb-sh { transform-origin:100px 192px; animation:cbSh 2.2s ease-in-out infinite; }
${sel} .cb-btn { transform-origin:100px 172px; transition:transform .09s cubic-bezier(.3,0,.6,1), opacity .1s .1s; }
${sel} .cb-rp ellipse { transform-origin:100px 92px; opacity:0; animation:cbRp 1.8s ease-out .6s infinite; }
${sel} .cb-rp ellipse + ellipse { animation-delay:.85s; }
${sel} .cb-gl { animation:cbGl 3.6s ease-in-out infinite; }
${sel} .cb-sp { transform-origin:100px 150px; transform:scale(0); opacity:0; }
${sel}.press .cb, ${sel}.press .cb-rp ellipse, ${sel}.press .cb-hov { animation-play-state:paused; }
${sel}.press .cb { animation:none; }
${sel}.press .cb-rp { display:none; }
${sel}.press .cb-btn { transform:translateY(18px) scale(1.14,.72); opacity:0; }
${sel}.press .cb-sh { animation:none; opacity:0; transition:opacity .15s; }
${sel}.press .cb-sp { animation:cbSp .3s cubic-bezier(.2,1.5,.4,1) .08s forwards; }
@keyframes cbHov { 0%,100% { transform:translateY(-26px) scale(.985,1.015); } 50% { transform:translateY(-14px) scale(1.025,.975); } }
@keyframes cbSh { 0%,100% { transform:scale(.8); opacity:.7; } 50% { transform:scale(.95); opacity:1; } }
@keyframes cbGl { 0%,55% { transform:skewX(-22deg) translateX(0); } 85%,100% { transform:skewX(-22deg) translateX(330px); } }
@keyframes cbIn { 0% { transform:scale(.2,.2); } 45% { transform:scale(1.14,.86); } 65% { transform:scale(.93,1.08); } 82% { transform:scale(1.03,.97); } 100% { transform:scale(1); } }
@keyframes cbBoing { 0%,40%,100% { transform:none; } 46% { transform:scale(1.1,.9); } 54% { transform:scale(.92,1.1) translateY(-10px); } 62% { transform:scale(1.05,.95); } 70% { transform:scale(.98,1.02); } }
@keyframes cbRp { 0%,38% { opacity:0; transform:scale(.95); } 44% { opacity:.9; transform:scale(1); } 80%,100% { opacity:0; transform:scale(1.5); } }
@keyframes cbSp { 0% { transform:scale(.4,.25); opacity:1; } 60% { transform:scale(1.2,.95); opacity:1; } 100% { transform:scale(1.1,.9); opacity:1; } }`;
}
