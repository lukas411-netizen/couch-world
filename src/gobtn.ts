// THE BIG GREEN GO (Luke 2026-12-13): one word, there at once, a tap anywhere does the same. Round and made of jelly,
// the same glossy goo as the splats: a wobble while it waits, drips hanging off the bottom, a squish when it is pressed.
// Shared by the windshield game (road.ts, inside #rd) and the couch climb (main.ts). `sel` is the button's selector.
export const GO_HTML = '<i class="jl-hl"></i><i class="jl-hl2"></i><s class="jl-d jl-d1"></s><s class="jl-d jl-d2"></s><s class="jl-d jl-d3"></s><b>GO</b>';
export function goCss(sel: string, pos: string) {
  return `${sel} { all:unset; box-sizing:border-box; position:${pos}; left:50%; bottom:calc(30px + env(safe-area-inset-bottom)); width:clamp(128px,38vw,160px); height:clamp(128px,38vw,160px); margin-left:calc(clamp(128px,38vw,160px) / -2); cursor:pointer; z-index:7;
  border-radius:50%; display:flex; align-items:center; justify-content:center; transform-origin:50% 92%;
  background:radial-gradient(circle at 36% 30%, #d9ff8a 0 8%, #92f04e 26%, #3fc43a 55%, #1f9a2c 78%, #137323 100%);
  box-shadow:inset 0 -14px 22px rgba(8,70,20,.55), inset 0 10px 18px rgba(230,255,170,.55), inset 0 0 0 4px rgba(20,90,30,.35), 0 10px 0 -2px rgba(10,60,20,.55), 0 18px 30px rgba(0,0,0,.45), 0 0 28px rgba(120,240,90,.45);
  opacity:0; transform:scale(.3); pointer-events:none; transition:opacity .15s, transform .35s cubic-bezier(.2,1.8,.4,1); -webkit-tap-highlight-color:transparent; touch-action:manipulation; }
${sel}.on { opacity:1; transform:scale(1); pointer-events:auto; animation:jlWob 1.5s ease-in-out .35s infinite; }
${sel} b { position:relative; z-index:2; font:400 clamp(50px,15vw,64px)/1 'Alfa Slab One','Londrina Solid',Georgia,serif; color:#fff; -webkit-text-stroke:5px #0f4a1a; paint-order:stroke; text-shadow:0 4px 0 #0f4a1a; letter-spacing:.02em; margin-top:-4px; font-style:normal; }
${sel} .jl-hl { position:absolute; left:20%; top:11%; width:34%; height:20%; border-radius:50%; background:radial-gradient(closest-side, rgba(255,255,255,.95), rgba(255,255,255,.35) 60%, rgba(255,255,255,0)); transform:rotate(-28deg); z-index:1; pointer-events:none; }
${sel} .jl-hl2 { position:absolute; right:22%; bottom:20%; width:12%; height:8%; border-radius:50%; background:rgba(255,255,255,.5); transform:rotate(-30deg); z-index:1; pointer-events:none; }
${sel} .jl-d { position:absolute; top:78%; width:16%; border-radius:0 0 999px 999px; background:linear-gradient(90deg,#1f9a2c,#4fd03e 45%,#1a8a28); box-shadow:inset 0 -5px 6px rgba(8,70,20,.5); z-index:0; transform-origin:50% 0; pointer-events:none; }
${sel} .jl-d::after { content:''; position:absolute; left:28%; bottom:24%; width:26%; height:22%; border-radius:50%; background:rgba(255,255,255,.55); }
${sel} .jl-d1 { left:22%; height:26%; animation:jlDrip 2.3s ease-in-out infinite; }
${sel} .jl-d2 { left:56%; height:36%; width:13%; animation:jlDrip 2.9s ease-in-out .6s infinite; }
${sel} .jl-d3 { left:69%; height:20%; width:10%; animation:jlDrip 2.1s ease-in-out 1.1s infinite; }
${sel}:active, ${sel}.press { animation:jlPress .45s cubic-bezier(.3,1.6,.5,1) !important; }
@keyframes jlWob { 0%,100% { transform:scale(1,1); } 22% { transform:scale(1.07,.93); } 44% { transform:scale(.95,1.06); } 62% { transform:scale(1.03,.97); } 80% { transform:scale(.99,1.01); } }
@keyframes jlPress { 0% { transform:scale(1.22,.74); } 40% { transform:scale(.88,1.14); } 70% { transform:scale(1.06,.95); } 100% { transform:scale(1,1); } }
@keyframes jlDrip { 0%,100% { transform:scaleY(.75); } 55% { transform:scaleY(1.18); } }`;
}
