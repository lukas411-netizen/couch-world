// Mock-ups of the levels choice on the real start screen (pictures for Luke, not the built thing). MODE: 'A' | 'B' | 'B2'
(() => {
  const MODE = window.__mode, IMG = window.__img;
  const css = document.createElement('style'); css.textContent = `
    .lvA { display:flex; align-items:center; justify-content:center; gap:10px; }
    .lvA .ar { width:44px; height:44px; border-radius:50%; background:var(--card); color:var(--ink); font:400 24px/44px var(--slab); text-align:center; box-shadow:0 3px 0 rgba(0,0,0,.45); }
    .lvA .ar.off { opacity:.35; }
    .lvA .mid { padding:7px 14px 6px; background:rgba(24,16,26,.78); border-radius:4px; text-align:center; color:var(--card); }
    .lvA .mid small { display:block; font:400 12px/1.2 var(--type); color:var(--tick); letter-spacing:.08em; } .lvA .mid b { font:400 19px/1.2 var(--slab); letter-spacing:.02em; }
    #lvSheet { position:fixed; inset:0; z-index:50; background:rgba(12,8,14,.55); }
    #lvSheet .pg { position:absolute; top:0; bottom:0; right:0; width:92%; background:#efe4c8; box-shadow:-10px 0 30px rgba(0,0,0,.6); padding:18px 14px 0 16px; box-sizing:border-box; overflow:hidden;
      background-image:repeating-linear-gradient(0deg, rgba(90,60,20,.045) 0 1px, transparent 1px 4px); }
    #lvSheet h2 { margin:2px 0 12px; font:400 30px/1 var(--slab); color:#2a1a12; letter-spacing:.04em; display:flex; align-items:center; justify-content:space-between; }
    #lvSheet h2 span { font:400 15px/1 var(--type); background:#fff8e0; padding:12px 12px 9px; box-shadow:0 2px 0 rgba(0,0,0,.3); transform:rotate(2deg); letter-spacing:0; }
    .lv { position:relative; display:flex; gap:11px; background:#fffaf0; padding:8px; margin:0 0 12px; box-shadow:0 2px 0 rgba(0,0,0,.3), 0 6px 12px rgba(0,0,0,.18); }
    .lv .pic { flex:none; width:98px; height:118px; background:#222 center/cover no-repeat; }
    .lv .no { font:400 12px/1 var(--type); color:#8a5a26; letter-spacing:.1em; margin-top:3px; }
    .lv .nm { font:400 21px/1.05 var(--slab); color:#2a1a12; margin:4px 0 6px; }
    .lv .bs { font:400 13px/1.25 var(--type); color:#4a3a30; } .lv .bs b { color:#b3261c; font-weight:400; }
    .lv .dots { display:flex; gap:6px; margin-top:8px; align-items:center; }
    .lv .dots u { width:22px; height:22px; border-radius:50%; border:2px solid #2a1a12; box-sizing:border-box; font:400 13px/18px var(--slab); text-align:center; text-decoration:none; color:#2a1a12; }
    .lv .dots u.on { background:#3fae5a; color:#fff; } .lv .dots u.bg { width:30px; height:30px; line-height:26px; border-radius:6px; margin-left:4px; }
    .lv .dots small { font:400 12px/1 var(--type); color:#4a3a30; margin-left:6px; }
    .lv .go { position:absolute; right:-6px; top:-10px; background:var(--tick); color:var(--tickink); font:400 17px/1 var(--slab); padding:11px 14px 9px; transform:rotate(-3deg); box-shadow:0 3px 0 rgba(0,0,0,.4); letter-spacing:.05em; }
    .lv .st { position:absolute; right:8px; top:8px; font:400 12px/1 var(--slab); color:#b3261c; border:2px solid #b3261c; padding:4px 6px 3px; transform:rotate(7deg); letter-spacing:.06em; }
    .lv.lock { opacity:.62; padding:0 10px; height:52px; align-items:center; background:#e2d6b8; box-shadow:0 2px 0 rgba(0,0,0,.2); margin-bottom:8px; }
    .lv.lock .n { font:400 22px/1 var(--slab); color:#6a5a48; width:30px; text-align:center; } .lv.lock .q { flex:1; font:400 14px/1 var(--type); color:#6a5a48; }
    .lv.lock svg { width:20px; height:20px; fill:#6a5a48; }
  `; document.head.appendChild(css);
  const climb = document.getElementById('climb'), who = document.getElementById('who');
  if (MODE === 'A') {
    climb.style.cssText = 'background:none;padding:0;margin-bottom:4px'; climb.className = 'lvA';
    climb.innerHTML = '<span class="ar off">&#8249;</span><span class="mid"><small>LEVEL 1 OF 10</small><b>The Little Couches</b></span><span class="ar">&#8250;</span>';
    return;
  }
  climb.innerHTML = '<b>Level 1</b> &middot; The Little Couches';
  const b = document.createElement('button'); b.className = 'fam lvfam'; b.style.setProperty('--r', '-3deg'); b.style.marginLeft = '4px';
  b.innerHTML = '<i style="background:#2b2030;display:flex;align-items:center;justify-content:center;font:400 34px/1 var(--slab);color:var(--tick);font-style:normal">1<span style="font:400 13px/1 var(--type);color:#efe4c8;margin:12px 0 0 3px">/10</span></i><b style="color:var(--red)">Levels</b>';
  who.appendChild(b);
  if (MODE !== 'B2') return;
  const lock = '<svg viewBox="0 0 24 24"><path d="M7 10V7a5 5 0 0 1 10 0v3h1.5v11h-13V10zm2.2 0h5.6V7a2.8 2.8 0 0 0-5.6 0z"/></svg>';
  const s = document.createElement('div'); s.id = 'lvSheet';
  s.innerHTML = `<div class="pg"><h2>LEVELS <span>&#8249; Back</span></h2>
    <div class="lv"><div class="pic" style="background-image:url(${IMG.l1});background-size:250%;background-position:35% 33%"></div><div><div class="no">LEVEL 1</div><div class="nm">The Little Couches</div><div class="bs">Boss: <b>The Honey-Do List</b></div>
      <div class="dots"><u class="on">&#10003;</u><u class="on">&#10003;</u><u class="on">&#10003;</u><u class="bg on">&#10003;</u></div></div><div class="st">BEATEN</div></div>
    <div class="lv"><div class="pic" style="background-image:url(${IMG.l2});background-size:260%;background-position:22% 42%"></div><div><div class="no">LEVEL 2</div><div class="nm">Cheese and Crackers</div><div class="bs">Boss: <b>The Big Cheese</b></div>
      <div class="dots"><u>1</u><u>2</u><u>3</u><u class="bg">B</u></div></div><div class="go">JUMP IN</div></div>
    ${[3, 4, 5, 6, 7, 8, 9, 10].map((n) => `<div class="lv lock"><span class="n">${n}</span><span class="q">${n === 3 ? 'Beat The Big Cheese to open' : '? ? ?'}</span>${lock}</div>`).join('')}
  </div>`;
  document.body.appendChild(s);
})();
