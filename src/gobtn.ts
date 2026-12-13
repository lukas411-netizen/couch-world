// THE BIG GREEN GO (Luke 2026-12-13): one word, there at once, a tap anywhere does the same. Luke picked the WATER
// BALLOON from five takes: a tied-off green jelly balloon, goo sloshing inside, wobbling like one poke would burst it.
// Shared by the windshield game (road.ts, inside #rd) and the couch climb (main.ts). `sel` is the button's selector.
const BALLOON = `<svg class="wb" viewBox="0 0 200 220" aria-hidden="true"><defs>
<clipPath id="wbC"><path d="M100 8 C150 8 188 44 188 96 C188 148 146 186 100 190 C54 186 12 148 12 96 C12 44 50 8 100 8 Z"/></clipPath>
<radialGradient id="wbS" cx="36%" cy="28%" r="80%"><stop offset="0" stop-color="#e9ffc4" stop-opacity=".95"/><stop offset=".35" stop-color="#9df06a" stop-opacity=".7"/><stop offset=".75" stop-color="#35b83c" stop-opacity=".85"/><stop offset="1" stop-color="#11682a" stop-opacity="1"/></radialGradient>
<linearGradient id="wbL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fd04a"/><stop offset=".5" stop-color="#1f9a34"/><stop offset="1" stop-color="#0b5a22"/></linearGradient>
<radialGradient id="wbH"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<radialGradient id="wbG" cx="50%" cy="80%" r="60%"><stop offset="0" stop-color="#e2ff8a" stop-opacity=".55"/><stop offset="1" stop-color="#e2ff8a" stop-opacity="0"/></radialGradient>
<radialGradient id="wbSh"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
</defs>
<ellipse class="wb-sh" cx="100" cy="212" rx="62" ry="8" fill="url(#wbSh)"/>
<g class="wb-body">
<path d="M88 192 C92 186 108 186 112 192 C114 198 108 204 100 204 C92 204 86 198 88 192 Z" fill="#1c8a30" stroke="#0b4a17" stroke-width="4" stroke-linejoin="round"/>
<path d="M92 196 q8 5 16 0" fill="none" stroke="#7fe05a" stroke-width="2.5" stroke-linecap="round" opacity=".8"/>
<path d="M98 204 q-6 8 2 12" fill="none" stroke="#0b4a17" stroke-width="3.5" stroke-linecap="round"/>
<path d="M100 8 C150 8 188 44 188 96 C188 148 146 186 100 190 C54 186 12 148 12 96 C12 44 50 8 100 8 Z" fill="url(#wbS)"/>
<g clip-path="url(#wbC)">
 <g class="wb-liq">
  <path d="M-40 112 C0 98 30 126 70 112 C110 98 140 126 180 112 C210 102 230 114 250 112 V260 H-40 Z" fill="url(#wbL)" opacity=".9"/>
  <path d="M-40 112 C0 98 30 126 70 112 C110 98 140 126 180 112 C210 102 230 114 250 112" fill="none" stroke="#d6ff9a" stroke-width="4" opacity=".85"/>
  <circle class="wb-bub" cx="58" cy="150" r="5" fill="#d6ff9a" opacity=".75"/><circle class="wb-bub b2" cx="128" cy="162" r="4" fill="#d6ff9a" opacity=".7"/><circle class="wb-bub b3" cx="96" cy="172" r="3" fill="#d6ff9a" opacity=".7"/><circle class="wb-bub b4" cx="146" cy="140" r="2.5" fill="#d6ff9a" opacity=".7"/>
 </g>
 <rect x="0" y="0" width="200" height="200" fill="url(#wbG)"/>
 <path d="M70 18 C66 30 66 40 70 50 M100 12 C98 26 98 36 101 46 M130 18 C134 30 134 40 130 50" fill="none" stroke="#f4ffd8" stroke-width="1.6" stroke-linecap="round" opacity=".45"/>
</g>
<path d="M100 8 C150 8 188 44 188 96 C188 148 146 186 100 190 C54 186 12 148 12 96 C12 44 50 8 100 8 Z" fill="none" stroke="#0b4a17" stroke-width="5"/>
<path d="M160 120 C154 146 138 164 116 174" fill="none" stroke="#c8ff9a" stroke-width="3.5" stroke-linecap="round" opacity=".6"/>
<ellipse cx="62" cy="46" rx="34" ry="17" fill="url(#wbH)" transform="rotate(-32 62 46)"/>
<ellipse cx="44" cy="80" rx="5" ry="9" fill="#fff" opacity=".85" transform="rotate(-20 44 80)"/>
</g></svg>`;
export const GO_HTML = `${BALLOON}<b>GO</b>`;
export function goCss(sel: string, pos: string) {
  return `${sel} { all:unset; box-sizing:border-box; position:${pos}; left:50%; bottom:calc(16px + env(safe-area-inset-bottom)); width:clamp(132px,40vw,172px); height:calc(clamp(132px,40vw,172px) * 1.1); margin-left:calc(clamp(132px,40vw,172px) / -2); cursor:pointer; z-index:7;
  display:flex; align-items:center; justify-content:center; -webkit-tap-highlight-color:transparent; touch-action:manipulation;
  opacity:0; transform:scale(.3); pointer-events:none; transition:opacity .15s, transform .35s cubic-bezier(.2,1.8,.4,1); }
${sel}.on { opacity:1; transform:scale(1); pointer-events:auto; }
${sel} .wb { position:absolute; inset:0; width:100%; height:100%; overflow:visible; filter:drop-shadow(0 0 14px rgba(140,240,100,.35)); }
${sel} .wb-body { transform-origin:100px 196px; animation:wbWob 1.6s ease-in-out infinite; }
${sel} .wb-liq { animation:wbSlosh 1.6s ease-in-out infinite; transform-origin:100px 130px; }
${sel} .wb-bub { animation:wbBub 2.2s ease-in infinite; } ${sel} .wb-bub.b2 { animation-delay:-.7s; } ${sel} .wb-bub.b3 { animation-delay:-1.3s; } ${sel} .wb-bub.b4 { animation-delay:-1.8s; }
${sel} .wb-sh { transform-origin:100px 212px; animation:wbShad 1.6s ease-in-out infinite; }
${sel} b { position:relative; z-index:2; font:400 clamp(48px,14vw,62px)/1 'Alfa Slab One','Londrina Solid',Georgia,serif; color:#fff; -webkit-text-stroke:5px #0f4a1a; paint-order:stroke; text-shadow:0 4px 0 #0f4a1a; letter-spacing:.02em; margin-top:-14%; font-style:normal; animation:wbWord 1.6s ease-in-out infinite; }
${sel}:active .wb-body, ${sel}.press .wb-body { animation:wbPress .45s cubic-bezier(.3,1.6,.5,1); }
@keyframes wbWob { 0%,100% { transform:scale(1,1) rotate(0); } 25% { transform:scale(1.06,.94) rotate(-2deg); } 50% { transform:scale(.96,1.05) rotate(0); } 75% { transform:scale(1.04,.97) rotate(2deg); } }
@keyframes wbSlosh { 0%,100% { transform:translateX(-22px) rotate(-7deg); } 50% { transform:translateX(22px) rotate(7deg); } }
@keyframes wbBub { 0% { transform:translateY(0); opacity:0; } 15% { opacity:.8; } 100% { transform:translateY(-60px); opacity:0; } }
@keyframes wbShad { 0%,100% { transform:scale(1); } 25% { transform:scale(1.08,1); } 50% { transform:scale(.94,1); } }
@keyframes wbWord { 0%,100% { transform:translate(0,0) rotate(0); } 25% { transform:translate(-2px,2px) rotate(-2deg); } 50% { transform:translate(0,-2px) rotate(0); } 75% { transform:translate(2px,1px) rotate(2deg); } }
@keyframes wbPress { 0% { transform:scale(1.25,.72); } 40% { transform:scale(.86,1.16); } 70% { transform:scale(1.06,.95); } 100% { transform:scale(1,1); } }`;
}
