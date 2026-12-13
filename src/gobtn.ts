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
<radialGradient id="cbGl"><stop offset="0" stop-color="#9dff7a" stop-opacity=".75"/><stop offset=".5" stop-color="#6fe04f" stop-opacity=".3"/><stop offset="1" stop-color="#6fe04f" stop-opacity="0"/></radialGradient>
</defs>
<g class="cb-sh"><ellipse cx="100" cy="192" rx="92" ry="18" fill="url(#cbGl)"/><ellipse cx="100" cy="192" rx="62" ry="10" fill="url(#cbSh)"/></g>
<g class="cb-hov"><g class="cb-btn" filter="url(#cbN)">
 <path d="M18 92 C18 132 50 156 100 156 C150 156 182 132 182 92 L182 112 C182 150 150 174 100 174 C50 174 18 150 18 112 Z" fill="url(#cbSd)"/>
 <path d="M18 92 L18 112 C18 150 50 174 100 174 C150 174 182 150 182 112 L182 92" fill="none" stroke="#123f18" stroke-width="5" stroke-linejoin="round"/>
 <path d="M100 20 C152 20 182 50 182 92 C182 132 150 156 100 156 C50 156 18 132 18 92 C18 50 48 20 100 20 Z" fill="url(#cbT)" stroke="#123f18" stroke-width="5"/>
 <path d="M34 104 C46 130 72 142 100 143 C130 142 156 130 168 104" fill="none" stroke="#2f8a2c" stroke-width="5" stroke-linecap="round" opacity=".45"/>
 <ellipse cx="70" cy="50" rx="42" ry="18" fill="url(#cbHi)" transform="rotate(-14 70 50)"/>
 <path d="M146 58 q6 6 4 14" fill="none" stroke="#2f8a2c" stroke-width="3" stroke-linecap="round" opacity=".4"/>
 <path d="M52 120 q5 3 10 1" fill="none" stroke="#2f8a2c" stroke-width="3" stroke-linecap="round" opacity=".35"/>
</g></g></svg>`;
export const GO_HTML = `${CLAY}<b>GO</b>`;
export function goCss(sel: string, pos: string) {
  return `${sel} { all:unset; box-sizing:border-box; position:${pos}; left:50%; bottom:calc(14px + env(safe-area-inset-bottom)); width:clamp(140px,44vw,184px); height:clamp(140px,44vw,184px); margin-left:calc(clamp(140px,44vw,184px) / -2); cursor:pointer; z-index:7;
  display:flex; align-items:center; justify-content:center; -webkit-tap-highlight-color:transparent; touch-action:manipulation;
  opacity:0; transform:scale(.3); pointer-events:none; transition:opacity .15s, transform .35s cubic-bezier(.2,1.8,.4,1); }
${sel}.on { opacity:1; transform:scale(1); pointer-events:auto; }
${sel} .cb { position:absolute; inset:0; width:100%; height:100%; overflow:visible; }
${sel} .cb-hov { animation:cbHov 2.2s ease-in-out infinite; }
${sel} .cb-sh { transform-origin:100px 192px; animation:cbSh 2.2s ease-in-out infinite; }
${sel} .cb-btn { transform-origin:100px 170px; transition:transform .1s; }
${sel} b { position:relative; z-index:2; font:400 clamp(52px,15vw,66px)/1 'Alfa Slab One','Londrina Solid',Georgia,serif; color:#fffbea; -webkit-text-stroke:5px #123f18; paint-order:stroke; text-shadow:0 5px 0 #123f18, 0 8px 6px rgba(0,0,0,.25); letter-spacing:.02em; margin-top:-22%; font-style:normal; animation:cbHovW 2.2s ease-in-out infinite; }
${sel}.press .cb-hov, ${sel}.press b { animation-play-state:paused; }
${sel}.press .cb-btn { transform:translateY(16px) scale(1.08,.84); }
${sel}.press b { transform:translateY(14px) scale(1.08,.86) !important; }
@keyframes cbHov { 0%,100% { transform:translateY(-26px); } 50% { transform:translateY(-14px); } }
@keyframes cbHovW { 0%,100% { transform:translateY(-24px); } 50% { transform:translateY(-13px); } }
@keyframes cbSh { 0%,100% { transform:scale(.8); opacity:.7; } 50% { transform:scale(.95); opacity:1; } }
${sel}.press .cb-sh { animation:none; transform:scale(1.1); opacity:1; }`;
}
