import sys
CSS = r"""
/* ===== Açık tema: kırık beyaz zemin + süzülen notalar ===== */
:root{--ink:#14233a;--muted:#5d6b80;--paper:#f6f3ec;--soft:rgba(20,35,58,.06);--teal:#0e9a83;color-scheme:light}
body{background:radial-gradient(120% 80% at 50% 0,#fffdf8,var(--paper) 60%,#ece6da);background-color:var(--paper)}
#notes{position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none}
.screen{position:relative;z-index:1}
.hero h1{text-shadow:3px 3px 0 var(--night)}
.panel h2,.card h3{color:var(--teal)}
.pick button,.btn.opt{background:rgba(255,255,255,.72);box-shadow:0 1px 0 rgba(20,35,58,.08),0 0 0 1px rgba(20,35,58,.08) inset;backdrop-filter:blur(2px);-webkit-backdrop-filter:blur(2px)}
.pick button[aria-pressed="true"]{background:var(--plum);color:#fff;box-shadow:3px 3px 0 var(--gold)}
.ghost{border-color:rgba(20,35,58,.25)}
.startbar{background:linear-gradient(rgba(246,243,236,0),var(--paper) 35%)}
.profile,.corner{background:rgba(255,255,255,.75);box-shadow:0 0 0 1px rgba(20,35,58,.08) inset}
.hud button,.now,.song,.scores div{background:rgba(255,255,255,.8);box-shadow:0 0 0 1px rgba(20,35,58,.08) inset}
#modal{background:rgba(20,30,45,.55)}
.card{background:#fffdf8;box-shadow:0 18px 40px rgba(0,0,0,.25)}
.field{background:#fff;border-color:rgba(20,35,58,.25);color:var(--ink)}
.tile{box-shadow:3px 3px 0 var(--edge),4px 6px 10px rgba(20,35,58,.22)}
.tile.playing{box-shadow:0 0 0 3px var(--plum),0 0 20px 6px var(--gold)}
#mute{background:var(--plum);color:#fff}
.song button{background:var(--plum);color:#fff}
.song a{color:#c97800}
.bar{background:rgba(20,35,58,.1)}
.pick button.mode[aria-pressed="true"]{box-shadow:0 0 0 3px #fff,0 0 0 5px var(--plum),0 6px 14px rgba(20,35,58,.3)}
.pick button.mode{opacity:.8;box-shadow:0 4px 0 rgba(20,35,58,.18)}
.btn.opt.ok,.btn.opt.no{box-shadow:none}
.code{text-shadow:3px 3px 0 var(--night)}
</style>"""
JS = r"""
<canvas id="notes" aria-hidden="true"></canvas>
<script>
/* Menü arka planı: yüzlerce minik nota rastgele süzülür, kenara ve birbirine çarpıp yön değiştirir */
(() => {
  const cv = document.getElementById('notes'), cx = cv.getContext('2d');
  const GL = ['♪', '♫', '♩', '♬'], COL = ['#ff5d73', '#ffb42e', '#0e9a83', '#3b82f6', '#1c3553'];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, notes = [], sprites = [], last = 0;
  function sprite(g, c, px) {
    const s = document.createElement('canvas'), n = Math.ceil(px * 1.6 * dpr);
    s.width = s.height = n; const x = s.getContext('2d');
    x.font = `${px * dpr}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = c;
    x.fillText(g, n / 2, n / 2); return s;
  }
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    sprites = []; for (const g of GL) for (const c of COL) for (const px of [7, 9, 11]) sprites.push({ img: sprite(g, c, px), px });
    const want = Math.min(320, Math.round(W * H / 1500));
    while (notes.length < want) {
      const sp = sprites[Math.floor(Math.random() * sprites.length)], a = Math.random() * Math.PI * 2, v = 6 + Math.random() * 12;
      notes.push({ x: Math.random() * W, y: Math.random() * H, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: sp.px * 0.45, si: sprites.indexOf(sp), al: .22 + Math.random() * .3, rot: (Math.random() - .5) * .6 });
    }
    notes.length = want;
    for (const n of notes) { n.x = Math.min(n.x, W - n.r); n.y = Math.min(n.y, H - n.r); n.si = Math.min(n.si, sprites.length - 1); }
  }
  function collide() {
    const cell = 16, grid = new Map();
    for (const n of notes) { const k = (Math.floor(n.x / cell) << 12) | Math.floor(n.y / cell); (grid.get(k) || grid.set(k, []).get(k)).push(n); }
    for (const n of notes) {
      const gx = Math.floor(n.x / cell), gy = Math.floor(n.y / cell);
      for (let dx = 0; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        if (!dx && dy < 0) continue;
        const list = grid.get(((gx + dx) << 12) | (gy + dy)); if (!list) continue;
        for (const m of list) {
          if (m === n || (!dx && !dy && m.x < n.x)) continue;
          const ex = m.x - n.x, ey = m.y - n.y, d2 = ex * ex + ey * ey, rr = n.r + m.r;
          if (d2 === 0 || d2 > rr * rr) continue;
          const d = Math.sqrt(d2), ux = ex / d, uy = ey / d, rel = (m.vx - n.vx) * ux + (m.vy - n.vy) * uy;
          if (rel < 0) { n.vx += rel * ux; n.vy += rel * uy; m.vx -= rel * ux; m.vy -= rel * uy; }
          const push = (rr - d) / 2; n.x -= ux * push; n.y -= uy * push; m.x += ux * push; m.y += uy * push;
        }
      }
    }
  }
  function frame(t) {
    requestAnimationFrame(frame);
    const show = !document.getElementById('home').hidden && !document.hidden;
    cv.style.visibility = show ? 'visible' : 'hidden';
    const dt = Math.min((t - last) / 1000, 0.05); last = t;
    if (!show) return;
    const k = calm ? 0.25 : 1;
    for (const n of notes) {
      n.x += n.vx * dt * k; n.y += n.vy * dt * k;
      if (n.x < n.r) { n.x = n.r; n.vx = Math.abs(n.vx); } else if (n.x > W - n.r) { n.x = W - n.r; n.vx = -Math.abs(n.vx); }
      if (n.y < n.r) { n.y = n.r; n.vy = Math.abs(n.vy); } else if (n.y > H - n.r) { n.y = H - n.r; n.vy = -Math.abs(n.vy); }
    }
    collide();
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height);
    for (const n of notes) {
      const s = sprites[n.si].img; cx.globalAlpha = n.al;
      cx.drawImage(s, n.x * dpr - s.width / 2, n.y * dpr - s.height / 2);
    }
  }
  addEventListener('resize', size); size(); requestAnimationFrame(t => { last = t; frame(t); });
})();
</script>
</body>"""
for p in sys.argv[1:]:
    h = open(p, encoding='utf-8').read()
    assert h.count('</style>') == 1 and h.count('</body>') == 1 and 'id="notes"' not in h
    h = h.replace('</style>', CSS.lstrip('\n')).replace('</body>', JS.lstrip('\n'))
    open(p, 'w', encoding='utf-8').write(h); print('ok', p)
