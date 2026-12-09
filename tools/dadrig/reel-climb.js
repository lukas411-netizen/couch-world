// a climb reel: two plain bounces, a kick at the top, a spring flip, a hassle hit
if (!s.init) { s.init = 1; s.y = 0; s.vy = 0; s.ground = true; s.n = 0; s.land = 0; s.spinT = -1; s.hitT = -1; h.play('idle', 0); }
const G = 26, V = [11.5, 11.5, 11.5, 15.5, 11.5][s.n] ?? 11.5;
if (s.ground) { s.land += dt; if (s.land > 0.09) { s.ground = false; s.vy = V; h.play('jump', 0.05); h.kick(s.n === 3 ? -7 : -5);
    if (s.n === 3) { h.play('flip', 0.05); s.spinT = 0; } s.n++; } }
else {
  s.vy -= G * dt; s.y += s.vy * dt;
  if (!h.moveK) h.play(s.vy > 1 ? 'jump' : 'fall', 0.1); h.airVy = s.vy;
  if (s.n === 3 && s.vy < 0.5 && !s.kicked) { s.kicked = 1; h.move('kick', 0.34, 1); }
  if (s.spinT >= 0) { s.spinT += dt; h.spin = Math.min(1, s.spinT / 0.85) * Math.PI * 2; if (s.spinT > 0.85) { h.spin = 0; s.spinT = -1; } }
  if (s.n === 5 && s.vy < 2 && s.hitT < 0) { s.hitT = 0; h.flailOut?.(-1, 2.2, 0.6); h.kick(-6); }
  if (s.y <= 0 && s.vy < 0) { s.y = 0; s.ground = true; s.land = 0; h.airVy = null; h.play('land', 0.06); h.kick(14); h.spin = 0; }
}
h.root.position.y = s.y;
s.camY = s.y + (s.spinT >= 0 ? 0.35 : 1.05);
