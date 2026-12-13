// THE BIG GREEN GO (Luke 2026-12-13): one word, there at once, a tap anywhere does the same.
// Its look, after a few rounds with Luke: not drips, not a balloon, not planted on the hood. A chunky PLAY-DOUGH button
// that hovers above the hood (its soft shadow on the paint below), bobbing gently, and squishes flat when pressed.
// Shared by the windshield game (road.ts, inside #rd) and the couch climb (main.ts). `sel` is the button's selector.
const CLAY = `<svg class="cb" viewBox="0 0 200 200" aria-hidden="true"><defs>
<filter id="cbN" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .22 0" result="g"/><feComposite in="g" in2="SourceGraphic" operator="in" result="gs"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="gs"/></feMerge></filter>
<radialGradient id="cbT" cx="38%" cy="30%" r="78%"><stop offset="0" stop-color="#a8ee7a"/><stop offset=".45" stop-color="#6fd34f"/><stop offset=".85" stop-color="#46b23a"/><stop offset="1" stop-color="#36992f"/></radialGradient>
<linearGradient id="cbSd" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#26782a"/><stop offset=".35" stop-color="#3a9c34"/><stop offset=".6" stop-color="#46ab3a"/><stop offset="1" stop-color="#22702a"/></linearGradient>
<radialGradient id="cbHi" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#f2ffd8" stop-opacity=".75"/><stop offset="1" stop-color="#f2ffd8" stop-opacity="0"/></radialGradient>
<radialGradient id="cbSh"><stop offset="0" stop-color="#000" stop-opacity=".65"/><stop offset=".6" stop-color="#000" stop-opacity=".3"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<radialGradient id="cbGl"><stop offset="0" stop-color="#b6ff8a" stop-opacity=".95"/><stop offset=".5" stop-color="#6fe04f" stop-opacity=".3"/><stop offset="1" stop-color="#6fe04f" stop-opacity="0"/></radialGradient>
<linearGradient id="cbGlint" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<radialGradient id="cbAo" cx="50%" cy="20%" r="80%"><stop offset=".6" stop-color="#0d3a12" stop-opacity="0"/><stop offset="1" stop-color="#0d3a12" stop-opacity=".35"/></radialGradient>
<clipPath id="cbTop"><path d="M100 20 C152 20 182 50 182 92 C182 132 150 156 100 156 C50 156 18 132 18 92 C18 50 48 20 100 20 Z"/></clipPath>
</defs>
<g class="cb-rp" fill="none" stroke="#b6ff8a" stroke-width="6"><ellipse cx="100" cy="92" rx="84" ry="68"/><ellipse cx="100" cy="92" rx="84" ry="68"/></g>
<g class="cb-sh"><ellipse cx="100" cy="192" rx="92" ry="18" fill="url(#cbGl)"/><ellipse cx="100" cy="192" rx="62" ry="10" fill="url(#cbSh)"/></g>
<g class="cb-hov"><g class="cb-btn" filter="url(#cbN)">
 <path d="M18 92 C18 132 50 156 100 156 C150 156 182 132 182 92 L182 112 C182 150 150 174 100 174 C50 174 18 150 18 112 Z" fill="url(#cbSd)"/>
 <path d="M18 92 L18 112 C18 150 50 174 100 174 C150 174 182 150 182 112 L182 92" fill="none" stroke="#123f18" stroke-width="5" stroke-linejoin="round"/>
 <path d="M100 20 C152 20 182 50 182 92 C182 132 150 156 100 156 C50 156 18 132 18 92 C18 50 48 20 100 20 Z" fill="url(#cbT)" stroke="#123f18" stroke-width="5"/>
 <path d="M100 20 C152 20 182 50 182 92 C182 132 150 156 100 156 C50 156 18 132 18 92 C18 50 48 20 100 20 Z" fill="url(#cbAo)"/>
 <path d="M22 118 C30 148 60 168 100 169 C140 168 170 148 178 118" fill="none" stroke="#8cf06a" stroke-width="3" stroke-linecap="round" opacity=".55"/>
 <path d="M24 99 C34 134 62 152 100 153 C138 152 166 134 176 99" fill="none" stroke="#0f3d14" stroke-width="4" stroke-linecap="round" opacity=".28"/>
 <path d="M30 78 C38 46 66 28 108 26" fill="none" stroke="#eaffd0" stroke-width="5" stroke-linecap="round" opacity=".75"/>
 <g clip-path="url(#cbTop)"><rect class="cb-gl" x="-60" y="0" width="46" height="200" fill="url(#cbGlint)" transform="skewX(-22)"/></g>
 <path d="M34 104 C46 130 72 142 100 143 C130 142 156 130 168 104" fill="none" stroke="#2f8a2c" stroke-width="5" stroke-linecap="round" opacity=".45"/>
 <ellipse cx="70" cy="50" rx="42" ry="18" fill="url(#cbHi)" transform="rotate(-14 70 50)"/>
 <path d="M146 58 q6 6 4 14" fill="none" stroke="#2f8a2c" stroke-width="3" stroke-linecap="round" opacity=".4"/>
 <path d="M52 120 q5 3 10 1" fill="none" stroke="#2f8a2c" stroke-width="3" stroke-linecap="round" opacity=".35"/>
</g></g>
<g class="cb-cr" fill="#5fc945" stroke="#123f18" stroke-width="3"><circle cx="20" cy="150" r="7"/><circle cx="182" cy="146" r="8"/><circle cx="44" cy="176" r="5"/><circle cx="160" cy="178" r="6"/><circle cx="100" cy="186" r="5"/></g></svg>`;
export const GO_HTML = `${CLAY}<b>GO</b>`;
export function goCss(sel: string, pos: string) {
  return `${sel} { all:unset; box-sizing:border-box; position:${pos}; left:50%; bottom:calc(14px + env(safe-area-inset-bottom)); width:clamp(140px,44vw,184px); height:clamp(140px,44vw,184px); margin-left:calc(clamp(140px,44vw,184px) / -2); cursor:pointer; z-index:7;
  display:flex; align-items:center; justify-content:center; -webkit-tap-highlight-color:transparent; touch-action:manipulation;
  opacity:0; transform:scale(.3); pointer-events:none; transition:opacity .12s; }
${sel}.on { opacity:1; transform:scale(1); pointer-events:auto; animation:cbIn .55s cubic-bezier(.3,1.4,.5,1); }
${sel} .cb { position:absolute; inset:0; width:100%; height:100%; overflow:visible; }
${sel} .cb-hov { transform-origin:100px 172px; animation:cbHov 2.2s ease-in-out infinite; }
${sel}.on .cb { animation:cbBoing 1.8s ease-in-out .6s infinite; transform-origin:50% 90%; }
${sel} .cb-rp ellipse { transform-origin:100px 92px; opacity:0; animation:cbRp 1.8s ease-out .6s infinite; }
${sel} .cb-rp ellipse + ellipse { animation-delay:.85s; }
${sel}.press .cb, ${sel}.press .cb-rp ellipse { animation:none; }
${sel} .cb-gl { animation:cbGl 3.6s ease-in-out infinite; }
${sel} .cb-cr circle { opacity:0; transform-origin:100px 150px; }
${sel}.press .cb-cr circle { animation:cbCr .32s ease-out forwards; }
${sel} .cb-sh { transform-origin:100px 192px; animation:cbSh 2.2s ease-in-out infinite; }
${sel} .cb-btn { transform-origin:100px 170px; transition:transform .1s; }
${sel} b { position:relative; z-index:2; font:400 clamp(52px,15vw,66px)/1 'Alfa Slab One','Londrina Solid',Georgia,serif; color:#fffbea; -webkit-text-stroke:5px #123f18; paint-order:stroke; text-shadow:0 5px 0 #123f18, 0 9px 8px rgba(0,0,0,.3), 0 -1px 0 #fff; letter-spacing:.02em; margin-top:-22%; font-style:normal; animation:cbHovW 2.2s ease-in-out infinite; }
${sel}.on b { animation:cbHovW 2.2s ease-in-out infinite, cbBoingW 1.8s ease-in-out .6s infinite; }
${sel}.press .cb-hov, ${sel}.press b { animation-play-state:paused; }
${sel}.press .cb-btn { transform:translateY(16px) scale(1.08,.84); }
${sel}.press b { transform:translateY(14px) scale(1.08,.86) !important; }
@keyframes cbHov { 0%,100% { transform:translateY(-26px) scale(.985,1.015); } 50% { transform:translateY(-14px) scale(1.025,.975); } }
@keyframes cbGl { 0%,55% { transform:skewX(-22deg) translateX(0); } 85%,100% { transform:skewX(-22deg) translateX(330px); } }
@keyframes cbIn { 0% { transform:scale(.2,.2); } 45% { transform:scale(1.14,.86); } 65% { transform:scale(.93,1.08); } 82% { transform:scale(1.03,.97); } 100% { transform:scale(1); } }
@keyframes cbBoing { 0%,40%,100% { transform:none; } 46% { transform:scale(1.1,.9); } 54% { transform:scale(.92,1.1) translateY(-10px); } 62% { transform:scale(1.05,.95); } 70% { transform:scale(.98,1.02); } }
@keyframes cbRp { 0%,38% { opacity:0; transform:scale(.95); } 44% { opacity:.9; transform:scale(1); } 80%,100% { opacity:0; transform:scale(1.5); } }
@keyframes cbBoingW { 0%,40%,100% { scale:1; translate:0 0; } 46% { scale:1.12 .88; translate:0 6px; } 54% { scale:.92 1.12; translate:0 -12px; } 62% { scale:1.05 .95; } 70% { scale:.98 1.02; } }
@keyframes cbCr { 0% { opacity:1; transform:scale(.6); } 100% { opacity:0; transform:scale(1.35) translateY(6px); } }
@keyframes cbHovW { 0%,100% { transform:translateY(-24px); } 50% { transform:translateY(-13px); } }
@keyframes cbSh { 0%,100% { transform:scale(.8); opacity:.7; } 50% { transform:scale(.95); opacity:1; } }
${sel}.press .cb-sh { animation:none; transform:scale(1.1); opacity:1; }`;
}
