// THE BIG GREEN GO (Luke 2026-12-13): one word, there at once, a tap anywhere does the same. Luke picked the WATER
// BALLOON from five takes: a green jelly dome, goo sloshing inside, wobbling like one poke would burst it. Then ("make it look
// like an actual button you press"): it sits on a chunky arcade-button base, and sinks into it when pressed.
// Shared by the windshield game (road.ts, inside #rd) and the couch climb (main.ts). `sel` is the button's selector.
const BALLOON = `<svg class="wb" viewBox="0 0 200 210" aria-hidden="true"><defs>
<clipPath id="wbHole"><path d="M-20 -40 H220 V150 H180 A80 24 0 0 1 20 150 H-20 Z"/></clipPath><clipPath id="wbC"><circle cx="100" cy="86" r="72"/></clipPath>
<radialGradient id="wbS" cx="36%" cy="26%" r="80%"><stop offset="0" stop-color="#f4ffe0" stop-opacity=".92"/><stop offset=".4" stop-color="#b8f78e" stop-opacity=".6"/><stop offset=".8" stop-color="#5cc75a" stop-opacity=".8"/><stop offset="1" stop-color="#1a7a30" stop-opacity="1"/></radialGradient>
<linearGradient id="wbL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2fbf3a"/><stop offset=".45" stop-color="#138a2c"/><stop offset="1" stop-color="#06461a"/></linearGradient>
<linearGradient id="wbSide" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0d5a22"/><stop offset=".3" stop-color="#2a9a38"/><stop offset=".55" stop-color="#46b84a"/><stop offset="1" stop-color="#0d5a22"/></linearGradient>
<linearGradient id="wbRim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a5f78"/><stop offset=".35" stop-color="#2a2d44"/><stop offset="1" stop-color="#11121f"/></linearGradient>
<linearGradient id="wbChrome" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a90a8"/><stop offset=".3" stop-color="#e8ecf6"/><stop offset=".55" stop-color="#9aa0b8"/><stop offset="1" stop-color="#5a6078"/></linearGradient>
<radialGradient id="wbH"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<radialGradient id="wbG" cx="50%" cy="85%" r="60%"><stop offset="0" stop-color="#e2ff8a" stop-opacity=".5"/><stop offset="1" stop-color="#e2ff8a" stop-opacity="0"/></radialGradient>
<radialGradient id="wbSh"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
</defs>
<ellipse cx="100" cy="196" rx="96" ry="12" fill="url(#wbSh)"/>
<path d="M8 150 L8 168 A92 30 0 0 0 192 168 L192 150 Z" fill="url(#wbRim)" stroke="#0b0c18" stroke-width="4"/>
<ellipse cx="100" cy="150" rx="92" ry="30" fill="url(#wbChrome)" stroke="#0b0c18" stroke-width="4"/>
<ellipse cx="100" cy="150" rx="80" ry="24" fill="#0b0c18"/>
<g clip-path="url(#wbHole)"><g class="wb-cap">
 <path d="M28 104 L28 150 A72 22 0 0 0 172 150 L172 104 Z" fill="url(#wbSide)" stroke="#0b4a17" stroke-width="4" stroke-linejoin="round"/>
 <path d="M34 140 A66 18 0 0 0 166 140" fill="none" stroke="#a6f27a" stroke-width="2.5" opacity=".55"/>
 <g class="wb-body">
  <circle cx="100" cy="86" r="72" fill="url(#wbS)"/>
  <g clip-path="url(#wbC)">
   <g class="wb-liq">
    <path d="M-40 104 C0 90 30 118 70 104 C110 90 140 118 180 104 C210 94 230 106 250 104 V260 H-40 Z" fill="url(#wbL)" opacity=".96"/>
    <path d="M-40 104 C0 90 30 118 70 104 C110 90 140 118 180 104 C210 94 230 106 250 104" fill="none" stroke="#eaffb0" stroke-width="5" opacity=".95"/>
    <circle class="wb-bub" cx="58" cy="140" r="5" fill="#d6ff9a" opacity=".75"/><circle class="wb-bub b2" cx="128" cy="148" r="4" fill="#d6ff9a" opacity=".7"/><circle class="wb-bub b3" cx="96" cy="152" r="3" fill="#d6ff9a" opacity=".7"/><circle class="wb-bub b4" cx="146" cy="128" r="2.5" fill="#d6ff9a" opacity=".7"/>
   </g>
   <rect x="0" y="0" width="200" height="200" fill="url(#wbG)"/>
  </g>
  <circle cx="100" cy="86" r="72" fill="none" stroke="#0b4a17" stroke-width="5"/>
  <path d="M152 110 C146 132 130 148 110 154" fill="none" stroke="#c8ff9a" stroke-width="3.5" stroke-linecap="round" opacity=".6"/>
  <ellipse cx="66" cy="42" rx="32" ry="15" fill="url(#wbH)" transform="rotate(-30 66 42)"/>
  <ellipse cx="44" cy="74" rx="5" ry="9" fill="#fff" opacity=".85" transform="rotate(-20 44 74)"/>
 </g>
</g></g></svg>`;
export const GO_HTML = `${BALLOON}<b>GO</b>`;
export function goCss(sel: string, pos: string) {
  return `${sel} { all:unset; box-sizing:border-box; position:${pos}; left:50%; bottom:calc(16px + env(safe-area-inset-bottom)); width:clamp(132px,40vw,172px); height:calc(clamp(132px,40vw,172px) * 1.05); margin-left:calc(clamp(132px,40vw,172px) / -2); cursor:pointer; z-index:7;
  display:flex; align-items:center; justify-content:center; -webkit-tap-highlight-color:transparent; touch-action:manipulation;
  opacity:0; transform:scale(.3); pointer-events:none; transition:opacity .15s, transform .35s cubic-bezier(.2,1.8,.4,1); }
${sel}.on { opacity:1; transform:scale(1); pointer-events:auto; }
${sel} .wb { position:absolute; inset:0; width:100%; height:100%; overflow:visible; filter:drop-shadow(0 0 14px rgba(140,240,100,.35)); }
${sel} .wb-body { transform-origin:100px 150px; animation:wbWob 1.6s ease-in-out infinite; } ${sel} .wb-cap { transition:transform .08s; }
${sel} .wb-liq { animation:wbSlosh 1.6s ease-in-out infinite; transform-origin:100px 130px; }
${sel} .wb-bub { animation:wbBub 2.2s ease-in infinite; } ${sel} .wb-bub.b2 { animation-delay:-.7s; } ${sel} .wb-bub.b3 { animation-delay:-1.3s; } ${sel} .wb-bub.b4 { animation-delay:-1.8s; }
${sel} b { position:relative; z-index:2; font:400 clamp(48px,14vw,62px)/1 'Alfa Slab One','Londrina Solid',Georgia,serif; color:#fff; -webkit-text-stroke:5px #0f4a1a; paint-order:stroke; text-shadow:0 4px 0 #0f4a1a; letter-spacing:.02em; margin-top:-24%; transition:margin .08s; font-style:normal; animation:wbWord 1.6s ease-in-out infinite; }
${sel}:active .wb-cap, ${sel}.press .wb-cap { transform:translateY(26px); } ${sel}:active b, ${sel}.press b { margin-top:-0%; } ${sel}:active .wb-body, ${sel}.press .wb-body { animation:wbPress .45s cubic-bezier(.3,1.6,.5,1); }
@keyframes wbWob { 0%,100% { transform:scale(1,1); } 25% { transform:scale(1.05,.95); } 50% { transform:scale(.97,1.04); } 75% { transform:scale(1.03,.98); } }
@keyframes wbSlosh { 0%,100% { transform:translateX(-22px) rotate(-7deg); } 50% { transform:translateX(22px) rotate(7deg); } }
@keyframes wbBub { 0% { transform:translateY(0); opacity:0; } 15% { opacity:.8; } 100% { transform:translateY(-60px); opacity:0; } }
@keyframes wbShad { 0%,100% { transform:scale(1); } 25% { transform:scale(1.08,1); } 50% { transform:scale(.94,1); } }
@keyframes wbWord { 0%,100% { transform:translate(0,0) rotate(0); } 25% { transform:translate(-2px,2px) rotate(-2deg); } 50% { transform:translate(0,-2px) rotate(0); } 75% { transform:translate(2px,1px) rotate(2deg); } }
@keyframes wbPress { 0% { transform:scale(1.25,.72); } 40% { transform:scale(.86,1.16); } 70% { transform:scale(1.06,.95); } 100% { transform:scale(1,1); } }`;
}
