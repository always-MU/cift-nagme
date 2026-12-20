/* ===== Ses kategorileri: 🥁 Ritim · 🌩️ Doğa · 🦁 Hayvanlar · 👾 8-Bit Oyun =====
   Bütün sesler telefonda Web Audio (OfflineAudioContext) ile üretilir: dosya yok, internet yok, lisans derdi yok.
   Her ses kendi kimliğinden tohumlanır; iki telefonda (düello) aynı ses aynı duyulur. */
const FxSounds = (() => {
  const SR = 22050, cache = new Map();
  const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  /* --- küçük ses atölyesi: her render için yeni bir tane --- */
  function kit(ctx, R, dur) {
    const master = ctx.createGain(); master.connect(ctx.destination);
    const len = Math.ceil(ctx.sampleRate * Math.min(dur + 0.5, 6));
    const bufs = {};
    function nbuf(kind) {
      if (bufs[kind]) return bufs[kind];
      const b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, last = 0;
      for (let i = 0; i < len; i++) {
        const w = R() * 2 - 1;
        if (kind === 'white') d[i] = w;
        else if (kind === 'pink') { b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2; }
        else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      }
      return bufs[kind] = b;
    }
    let revNode = null;
    function reverb(sec = 1.6, mix = 0.3) {
      const c = ctx.createConvolver(), n = Math.ceil(ctx.sampleRate * sec), ir = ctx.createBuffer(1, n, ctx.sampleRate), d = ir.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (R() * 2 - 1) * Math.pow(1 - i / n, 3);
      c.buffer = ir; const g = ctx.createGain(); g.gain.value = mix; c.connect(g).connect(master);
      return revNode = c;
    }
    const dest = () => master;
    function env(g, t, a, peak, hold, rel, curve = 'exp') {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + a);
      g.gain.setValueAtTime(peak, t + a + hold);
      if (curve === 'exp') g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel);
      else g.gain.linearRampToValueAtTime(0.0001, t + a + hold + rel);
    }
    function route(node, o) {
      node.connect(o.to || master);
      if (o.rev && revNode) { const s = ctx.createGain(); s.gain.value = o.rev; node.connect(s).connect(revNode); }
    }
    /* filtreli gürültü: o = {kind, type, f, Q, f2, peak, a, hold, rel, curve} */
    function noise(t, o = {}) {
      const s = ctx.createBufferSource(); s.buffer = nbuf(o.kind || 'white'); s.loop = true;
      const total = (o.a || 0.005) + (o.hold || 0) + (o.rel || 0.2);
      let node = s, f = null;
      if (o.type) {
        f = ctx.createBiquadFilter(); f.type = o.type; f.frequency.setValueAtTime(o.f || 1000, t); f.Q.value = o.Q || 0.7;
        if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + total);
        node.connect(f); node = f;
      }
      if (o.type2) { const f2 = ctx.createBiquadFilter(); f2.type = o.type2; f2.frequency.value = o.ff2 || 200; node.connect(f2); node = f2; }
      const g = ctx.createGain(); env(g, t, o.a || 0.005, o.peak || 0.5, o.hold || 0, o.rel || 0.2, o.curve);
      node.connect(g); route(g, o);
      s.start(t, R() * 1.5); s.stop(t + total + 0.05);
      return { f, g };
    }
    /* osilatör: o = {type, f2, glide, peak, a, hold, rel, vib:[hz,cents], filt:[type,f,Q], pts:[[dt,f],...]} */
    function tone(t, f, o = {}) {
      const s = ctx.createOscillator(); s.type = o.type || 'sine';
      const total = (o.a || 0.005) + (o.hold || 0) + (o.rel || 0.2);
      s.frequency.setValueAtTime(f, t);
      if (o.pts) for (const [dt, v] of o.pts) s.frequency.exponentialRampToValueAtTime(v, t + dt);
      else if (o.f2) s.frequency.exponentialRampToValueAtTime(o.f2, t + (o.glide || total));
      if (o.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg).connect(s.detune); l.start(t); l.stop(t + total + 0.05); }
      let node = s;
      if (o.filt) { const fl = ctx.createBiquadFilter(); fl.type = o.filt[0]; fl.frequency.value = o.filt[1]; fl.Q.value = o.filt[2] || 0.7; node.connect(fl); node = fl; }
      const g = ctx.createGain(); env(g, t, o.a || 0.005, o.peak || 0.3, o.hold || 0, o.rel || 0.2, o.curve);
      node.connect(g); route(g, o);
      s.start(t); s.stop(t + total + 0.05);
      return { s, g };
    }
    /* ses telleri: testere dişi + formant süzgeçleri (hayvan sesleri) */
    function voice(t, pts, o = {}) {
      const dur = pts[pts.length - 1][0], s = ctx.createOscillator(); s.type = o.type || 'sawtooth';
      s.frequency.setValueAtTime(pts[0][1], t);
      for (const [dt, v] of pts.slice(1)) s.frequency.linearRampToValueAtTime(v, t + dt);
      if (o.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg).connect(s.detune); l.start(t); l.stop(t + dur + 0.1); }
      const sum = ctx.createGain(); sum.gain.value = 1;
      for (const [ff, q, gg, ff2] of o.form || [[700, 4, 1]]) {
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(ff, t); bp.Q.value = q;
        if (ff2) bp.frequency.linearRampToValueAtTime(ff2, t + dur);
        const fg = ctx.createGain(); fg.gain.value = gg; s.connect(bp).connect(fg).connect(sum);
      }
      let node = sum;
      if (o.rough) { /* hırıltı: düzensiz genlik */
        const am = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
        l.type = 'square'; l.frequency.value = o.rough[0]; lg.gain.value = o.rough[1]; am.gain.value = 1 - o.rough[1] / 2;
        l.connect(lg).connect(am.gain); sum.connect(am); node = am; l.start(t); l.stop(t + dur + 0.1);
      }
      const g = ctx.createGain(); env(g, t, o.a || 0.05, o.peak || 0.5, Math.max(0, dur - (o.a || 0.05) - (o.rel || 0.15)), o.rel || 0.15);
      node.connect(g); route(g, o);
      if (o.breath) noise(t, { type: 'bandpass', f: o.breath[0], Q: 1, peak: o.breath[1], a: o.a || 0.05, hold: Math.max(0, dur - 0.2), rel: 0.15, to: o.to, rev: o.rev });
      s.start(t); s.stop(t + dur + 0.1);
    }
    return { R, ctx, noise, tone, voice, reverb, dest, master };
  }

  /* ===== 🥁 Ritim: davul seti + pattern dili ===== */
  const DRUM = {
    k: (K, t, v) => { K.tone(t, 150, { f2: 45, glide: 0.12, peak: 0.9 * v, a: 0.002, rel: 0.28 }); K.noise(t, { type: 'lowpass', f: 900, peak: 0.25 * v, rel: 0.02 }); },
    s: (K, t, v) => { K.tone(t, 220, { f2: 160, peak: 0.35 * v, a: 0.002, rel: 0.1, type: 'triangle' }); K.noise(t, { type: 'highpass', f: 1500, peak: 0.55 * v, rel: 0.17 }); },
    h: (K, t, v) => K.noise(t, { type: 'highpass', f: 7000, peak: 0.28 * v, rel: 0.04 }),
    o: (K, t, v) => K.noise(t, { type: 'highpass', f: 6500, peak: 0.25 * v, rel: 0.32 }),
    c: (K, t, v) => { for (const d of [0, 0.011, 0.023]) K.noise(t + d, { type: 'bandpass', f: 1200, Q: 1.2, peak: 0.6 * v, rel: d ? 0.03 : 0.13 }); },
    r: (K, t, v) => { K.tone(t, 1700, { peak: 0.3 * v, rel: 0.03, type: 'square', filt: ['bandpass', 1700, 6] }); K.noise(t, { type: 'bandpass', f: 3000, Q: 3, peak: 0.2 * v, rel: 0.02 }); },
    t: (K, t, v) => K.tone(t, 210, { f2: 120, peak: 0.6 * v, rel: 0.3 }),
    m: (K, t, v) => K.tone(t, 150, { f2: 85, peak: 0.65 * v, rel: 0.35 }),
    b: (K, t, v) => { K.tone(t, 800, { peak: 0.18 * v, rel: 0.18, type: 'square', filt: ['bandpass', 800, 3] }); K.tone(t, 540, { peak: 0.18 * v, rel: 0.18, type: 'square', filt: ['bandpass', 540, 3] }); },
    x: (K, t, v) => K.noise(t, { type: 'bandpass', f: 6000, Q: 1.5, peak: 0.3 * v, a: 0.02, rel: 0.06 }),
    q: (K, t, v) => K.tone(t, 2500, { peak: 0.35 * v, rel: 0.05, filt: ['bandpass', 2500, 8] }),
    D: (K, t, v) => { K.tone(t, 95, { f2: 55, glide: 0.2, peak: 0.95 * v, a: 0.003, rel: 0.55 }); K.noise(t, { type: 'lowpass', f: 400, peak: 0.4 * v, rel: 0.15 }); },
    T: (K, t, v) => { K.tone(t, 650, { f2: 520, peak: 0.3 * v, rel: 0.09, filt: ['bandpass', 600, 4], type: 'triangle' }); K.noise(t, { type: 'bandpass', f: 3500, Q: 2, peak: 0.35 * v, rel: 0.05 }); },
    z: (K, t, v) => K.noise(t, { type: 'highpass', f: 4000, peak: 0.35 * v, rel: 1.1 }),
    n: (K, t, v) => K.noise(t, { type: 'bandpass', f: 7000, Q: 0.8, peak: 0.25 * v, rel: 0.12 }),
    g: (K, t, v) => K.tone(t, 330, { f2: 300, peak: 0.55 * v, rel: 0.22, filt: ['lowpass', 900] }),
    G: (K, t, v) => K.tone(t, 200, { f2: 170, peak: 0.6 * v, rel: 0.3, filt: ['lowpass', 700] })
  };
  /* her satır: enstrüman harfi → adımlar. X güçlü, x normal, - hafif, . sus */
  function rhythm(bpm, div, lines, swing = 0) {
    return K => {
      const step = 60 / bpm / div, n = Math.max(...Object.values(lines).map(l => l.length));
      const loops = Math.max(1, Math.round(4 / (n * step)));
      for (let L = 0; L < loops; L++) for (const [ins, pat] of Object.entries(lines)) for (let i = 0; i < pat.length; i++) {
        const ch = pat[i]; if (ch === '.') continue;
        const v = ch === 'X' ? 1 : ch === 'x' ? 0.7 : 0.4, sw = (i % 2 && swing) ? step * swing : 0;
        DRUM[ins](K, 0.05 + (L * n + i) * step + sw, v * (0.92 + K.R() * 0.16));
      }
      return 0.05 + loops * n * step + 0.4;
    };
  }

  /* ===== Doğa ===== */
  function thunder(K, t, { crack = 0, far = 0, len = 3 }) {
    if (crack) for (let i = 0; i < 9; i++) K.noise(t + i * 0.012 + K.R() * 0.01, { type: 'highpass', f: 1800, peak: 0.6 * crack, rel: 0.04 + K.R() * 0.05 });
    if (crack) K.noise(t, { kind: 'pink', type: 'lowpass', f: 2500, f2: 300, peak: 0.8 * crack, a: 0.005, hold: 0.05, rel: 0.6 });
    const cut = far ? 250 : 600;
    let x = t + (crack ? 0.08 : 0.1);
    while (x < t + len) {
      const d = 0.25 + K.R() * 0.6;
      K.noise(x, { kind: 'brown', type: 'lowpass', f: cut + K.R() * 300, peak: (far ? 0.6 : 0.9) * (0.5 + K.R() * 0.5) * (1 - (x - t) / (len + 0.5)), a: 0.08 + K.R() * 0.2, hold: d * 0.3, rel: d, rev: 0.6 });
      x += d * (0.35 + K.R() * 0.4);
    }
    return t + len + 0.8;
  }
  function rain(K, t, len, { drops = 60, heavy = 0, tin = 0 }) {
    K.noise(t, { kind: 'pink', type: 'bandpass', f: heavy ? 1500 : 3500, Q: 0.5, peak: heavy ? 0.5 : 0.15, a: 0.4, hold: len - 0.8, rel: 0.4, curve: 'lin' });
    for (let i = 0; i < drops * len; i++) {
      const x = t + K.R() * len;
      if (tin) K.tone(x, 1800 + K.R() * 2600, { peak: 0.06 + K.R() * 0.12, rel: 0.05 + K.R() * 0.08, type: 'triangle' });
      else K.noise(x, { type: 'bandpass', f: 2000 + K.R() * 5000, Q: 2, peak: 0.1 + K.R() * 0.25, rel: 0.015 + K.R() * 0.02 });
    }
    return t + len;
  }
  function wind(K, t, len, { f = 500, Q = 1.5, peak = 0.6, howl = 0, gusts = 3 }) {
    const n = K.noise(t, { kind: 'pink', type: 'bandpass', f, Q, peak, a: 0.6, hold: len - 1.2, rel: 0.6, curve: 'lin' });
    for (let i = 0; i <= gusts; i++) n.f.frequency.linearRampToValueAtTime(f * (0.6 + K.R() * 1.1), t + i * len / gusts);
    if (howl) {
      const w = K.tone(t, f * 1.2, { type: 'sine', peak: 0.05 * howl, a: 0.8, hold: len - 1.6, rel: 0.8, vib: [0.7, 60], curve: 'lin' });
      for (let i = 0; i <= gusts; i++) w.s.frequency.linearRampToValueAtTime(f * (1 + K.R() * 1.2), t + i * len / gusts);
    }
    return t + len;
  }
  function bubbles(K, t, len, rate, lo, hi) {
    for (let i = 0; i < rate * len; i++) { const x = t + K.R() * len, f = lo + K.R() * (hi - lo); K.tone(x, f, { f2: f * (1.6 + K.R()), glide: 0.03, peak: 0.05 + K.R() * 0.08, rel: 0.03 + K.R() * 0.04 }); }
  }
  function waves(K, t, len, { crash = 0, n = 2 }) {
    for (let i = 0; i < n; i++) {
      const x = t + i * len / n, d = len / n;
      K.noise(x, { kind: 'pink', type: 'lowpass', f: 300, f2: crash ? 5000 : 1800, peak: crash ? 0.9 : 0.5, a: d * 0.45, hold: 0.1, rel: d * 0.55, curve: 'lin', rev: 0.3 });
      if (crash) K.noise(x + d * 0.42, { type: 'highpass', f: 2500, peak: 0.4, a: 0.02, rel: 0.9 });
    }
    return t + len;
  }

  /* ===== 8-bit ===== */
  const sq = (K, t, f, d, o = {}) => K.tone(t, f, Object.assign({ type: 'square', peak: 0.16, a: 0.003, hold: d, rel: 0.03, curve: 'lin' }, o));
  const arp = (K, t, notes, d, o) => { notes.forEach((f, i) => sq(K, t + i * d, f, d * 0.9, o)); return t + notes.length * d + 0.3; };

  /* Her ses: [kimlik, {tr,en,de,es,ru,ar}, üretici(K) → bitiş saniyesi] */
  const N = (tr, en, de, es, ru, ar) => ({ tr, en, de, es, ru, ar });
  const CATS = {
    rhythm: {
      name: '🥁 Ritim', items: [
        ['rock', N('Rock ritmi', 'Rock beat', 'Rock-Beat', 'Ritmo rock', 'Рок-ритм', 'إيقاع روك'), rhythm(110, 4, { k: 'X.......X.x.....', s: '....X.......X...', h: 'x.x.x.x.x.x.x.x.' })],
        ['disco', N('Disko', 'Disco', 'Disco', 'Disco', 'Диско', 'ديسكو'), rhythm(120, 4, { k: 'X...X...X...X...', s: '....x.......x...', o: '..x...x...x...x.', h: 'x...x...x...x...' })],
        ['boombap', N('Boom bap (hip-hop)', 'Boom bap (hip-hop)', 'Boom Bap (Hip-Hop)', 'Boom bap (hip-hop)', 'Бум-бэп (хип-хоп)', 'بوم باب (هيب هوب)'), rhythm(90, 4, { k: 'X.....x...X.....', s: '....X.......X...', h: 'x.x.x.x.x.x.x.x.' }, 0.25)],
        ['trap', N('Trap', 'Trap', 'Trap', 'Trap', 'Трэп', 'تراب'), rhythm(70, 8, { k: 'X...........x.......X...........', c: '................X...............', h: 'x.x.x.x.xxxxx.x.x.x.x.x.x-x-xxxx' })],
        ['reggaeton', N('Reggaeton', 'Reggaeton', 'Reggaeton', 'Reguetón', 'Реггетон', 'ريغيتون'), rhythm(95, 4, { k: 'X...X...X...X...', s: '...x..x....x..x.', h: '..x...x...x...x.' })],
        ['bossa', N('Bossa nova', 'Bossa nova', 'Bossa Nova', 'Bossa nova', 'Босса-нова', 'بوسا نوفا'), rhythm(130, 4, { r: 'x..x..x...x..x..', k: 'x..x....x..x....', x: 'x.x.x.x.x.x.x.x.' })],
        ['samba', N('Samba', 'Samba', 'Samba', 'Samba', 'Самба', 'سامبا'), rhythm(100, 4, { m: 'x...X...x...X...', x: 'xxxxxxxxxxxxxxxx', r: 'x.x..x.x.x..x.x.', b: '..x.....x.x.....' })],
        ['waltz', N('Vals (3/4)', 'Waltz (3/4)', 'Walzer (3/4)', 'Vals (3/4)', 'Вальс (3/4)', 'فالس (3/4)'), rhythm(150, 1, { k: 'X..X..', s: '.xx.xx', h: '.xx.xx' })],
        ['roman', N('Roman havası 9/8', 'Romani 9/8', 'Roma-Rhythmus 9/8', 'Ritmo gitano 9/8', 'Цыганский 9/8', 'إيقاع غجري 9/8'), rhythm(260, 1, { g: 'X.x.X.x.x...X.x.X.x.x.', G: 'X...X.......X...X.....', n: '..x...x.x.....x...x.x.' })],
        ['ciftetelli', N('Çiftetelli', 'Chiftetelli', 'Çiftetelli', 'Chiftetelli', 'Чифтетелли', 'تشيفتيتيلي'), rhythm(105, 4, { G: 'X..x..x.X...x...', g: '...x..x.....x...', T: '.x.x.xx..xx.x.xx' })],
        ['halay', N('Davul-zurna halayı', 'Halay drum', 'Halay-Trommel', 'Tambor de halay', 'Барабан халай', 'طبل الهالاي'), rhythm(125, 2, { D: 'X..X..X.X..X..X.', T: '.xx.x.x..xx.x.xx' })],
        ['mehter', N('Mehter yürüyüşü', 'Janissary march', 'Janitscharenmarsch', 'Marcha jenízara', 'Марш янычар', 'مارش المهتر'), rhythm(88, 2, { D: 'X...X...X.X.X...', z: '....X.......X...', m: 'x.x.x.x.x.x.x.x.' })],
        ['march', N('Trampet marşı', 'Snare march', 'Marschtrommel', 'Marcha de tambor', 'Марш на барабане', 'مارش الطبل'), rhythm(116, 4, { s: 'X.xxX.x.X.xxX.x.X.xxX.x.xxxxX...', k: 'X.......X.......X.......X.......' })],
        ['swing', N('Caz swing', 'Jazz swing', 'Jazz-Swing', 'Swing de jazz', 'Джаз-свинг', 'سوينغ جاز'), rhythm(140, 2, { n: 'x.xxx.xxx.xxx.xx', k: '-...-...-...-...', h: '..x...x...x...x.' }, 0.33)],
        ['funk', N('Funk', 'Funk', 'Funk', 'Funk', 'Фанк', 'فانك'), rhythm(100, 4, { k: 'X..x..X...X..x..', s: '....X..-.-..X..-', h: 'xxxxxxxoxxxxxxxx'.replace(/o/g, 'x') })],
        ['shuffle', N('Blues shuffle', 'Blues shuffle', 'Blues-Shuffle', 'Shuffle de blues', 'Блюз-шаффл', 'شافل بلوز'), rhythm(95, 3, { k: 'X..x..X..x..', s: '...X.....X..', h: 'x.xx.xx.xx.x' })],
        ['techno', N('Tekno', 'Techno', 'Techno', 'Tecno', 'Техно', 'تكنو'), rhythm(130, 4, { k: 'X...X...X...X...', o: '..x...x...x...x.', c: '....x.......x...', h: 'xxxxxxxxxxxxxxxx'.replace(/x(?=x)/g, '-') })],
        ['dnb', N("Drum'n'bass", "Drum'n'bass", "Drum'n'Bass", "Drum'n'bass", 'Драм-н-бейс', 'درام أند بيس'), rhythm(172, 4, { k: 'X.........X.....', s: '....X.......X...', h: 'x.x.x.x.x.xxx.x.' })],
        ['tango', N('Tango', 'Tango', 'Tango', 'Tango', 'Танго', 'تانغو'), rhythm(116, 4, { k: 'X..x..x.X...X...', s: '........X...X.x.', r: 'x...x...x...x...' })],
        ['flamenco', N('Flamenko alkışı', 'Flamenco claps', 'Flamenco-Klatschen', 'Palmas flamencas', 'Хлопки фламенко', 'تصفيق فلامنكو'), rhythm(200, 1, { c: 'X..X..X.X.X.', q: 'x.xx.xx.x.x.' })],
        ['darbuka', N('Darbuka solo', 'Darbuka solo', 'Darbuka-Solo', 'Solo de darbuka', 'Соло на дарбуке', 'سولو دربكة'), rhythm(95, 4, { G: 'X.....X.X.......', T: '...X......X.X.X.', g: '.x.x.x.x.x.x.xx.' })],
        ['afro', N('Afro bongolar', 'Afro bongos', 'Afro-Bongos', 'Bongós afro', 'Афро-бонго', 'بونغو أفريقي'), rhythm(110, 4, { t: 'x..x..x...x.x...', m: '....X.......X..x', b: 'x.x.xx.x.x.xx.x.', x: 'x.xxx.xxx.xxx.xx' })],
        ['heart', N('Kalp atışı', 'Heartbeat', 'Herzschlag', 'Latido', 'Сердцебиение', 'نبض القلب'), rhythm(72, 4, { k: 'Xx..............' })],
        ['clock', N('Saat tik-tak', 'Clock tick-tock', 'Uhr Tick-Tack', 'Tic-tac de reloj', 'Тик-так часов', 'تك تك الساعة'), rhythm(60, 1, { r: 'xx' })]
      ]
    },
    nature: {
      name: '🌩️ Doğa', items: [
        ['thunder_near', N('Yakın gök gürültüsü', 'Close thunder', 'Naher Donner', 'Trueno cercano', 'Близкий гром', 'رعد قريب'), K => { K.reverb(2.5, 0.4); return thunder(K, 0.05, { crack: 0.8, len: 3.2 }); }],
        ['thunder_far', N('Uzak gök gürültüsü', 'Distant thunder', 'Ferner Donner', 'Trueno lejano', 'Далёкий гром', 'رعد بعيد'), K => { K.reverb(3, 0.5); return thunder(K, 0.3, { far: 1, len: 3.5 }); }],
        ['thunder_roll', N('Yuvarlanan gök gürültüsü', 'Rolling thunder', 'Rollender Donner', 'Trueno retumbante', 'Раскатистый гром', 'رعد متدحرج'), K => { K.reverb(3, 0.5); thunder(K, 0.05, { len: 2 }); return thunder(K, 1.6, { far: 1, len: 2.4 }); }],
        ['lightning', N('Yıldırım çakması', 'Lightning strike', 'Blitzeinschlag', 'Rayo', 'Удар молнии', 'صاعقة'), K => { K.reverb(2, 0.35); return thunder(K, 0.05, { crack: 1.3, len: 1.8 }); }],
        ['lightning2', N('Çifte yıldırım', 'Double lightning', 'Doppelblitz', 'Rayo doble', 'Двойная молния', 'صاعقة مزدوجة'), K => { K.reverb(2, 0.35); thunder(K, 0.05, { crack: 1.1, len: 1.2 }); return thunder(K, 1.3, { crack: 1, len: 1.8 }); }],
        ['rain_light', N('Hafif yağmur', 'Light rain', 'Leichter Regen', 'Lluvia ligera', 'Лёгкий дождь', 'مطر خفيف'), K => rain(K, 0.05, 3.5, { drops: 40 })],
        ['rain_heavy', N('Sağanak yağmur', 'Downpour', 'Platzregen', 'Aguacero', 'Ливень', 'مطر غزير'), K => rain(K, 0.05, 3.5, { drops: 160, heavy: 1 })],
        ['rain_tin', N('Teneke çatıda yağmur', 'Rain on a tin roof', 'Regen auf Blechdach', 'Lluvia en techo de chapa', 'Дождь по жестяной крыше', 'مطر على سقف صفيح'), K => rain(K, 0.05, 3.5, { drops: 45, tin: 1 })],
        ['hail', N('Dolu', 'Hail', 'Hagel', 'Granizo', 'Град', 'برَد'), K => { for (let i = 0; i < 260; i++) K.noise(0.05 + K.R() * 3.2, { type: 'bandpass', f: 1500 + K.R() * 3000, Q: 4, peak: 0.2 + K.R() * 0.4, rel: 0.012 }); return 3.4; }],
        ['waterfall_big', N('Büyük şelale', 'Big waterfall', 'Großer Wasserfall', 'Gran cascada', 'Большой водопад', 'شلال كبير'), K => { K.noise(0.05, { kind: 'pink', type: 'lowpass', f: 2200, peak: 0.9, a: 0.5, hold: 2.6, rel: 0.5, curve: 'lin' }); K.noise(0.05, { kind: 'brown', type: 'lowpass', f: 300, peak: 0.7, a: 0.5, hold: 2.6, rel: 0.5, curve: 'lin' }); return 3.7; }],
        ['waterfall_small', N('Küçük çağlayan', 'Small cascade', 'Kleiner Wasserfall', 'Pequeña cascada', 'Маленький каскад', 'شلال صغير'), K => { K.noise(0.05, { type: 'bandpass', f: 3000, Q: 0.6, peak: 0.35, a: 0.4, hold: 2.6, rel: 0.4, curve: 'lin' }); bubbles(K, 0.1, 3.2, 40, 500, 1500); return 3.6; }],
        ['brook', N('Dere şırıltısı', 'Babbling brook', 'Plätschernder Bach', 'Arroyo', 'Журчащий ручей', 'خرير جدول'), K => { K.noise(0.05, { kind: 'pink', type: 'bandpass', f: 1200, Q: 0.8, peak: 0.12, a: 0.4, hold: 2.8, rel: 0.4, curve: 'lin' }); bubbles(K, 0.1, 3.4, 22, 300, 900); return 3.7; }],
        ['breeze', N('Hafif esinti', 'Gentle breeze', 'Sanfte Brise', 'Brisa suave', 'Лёгкий ветерок', 'نسيم خفيف'), K => wind(K, 0.05, 3.8, { f: 700, Q: 0.6, peak: 0.35, gusts: 2 })],
        ['wind_howl', N('Uğuldayan rüzgar', 'Howling wind', 'Heulender Wind', 'Viento aullante', 'Воющий ветер', 'رياح عاوية'), K => wind(K, 0.05, 3.8, { f: 450, Q: 6, peak: 0.9, howl: 1, gusts: 4 })],
        ['wind_gust', N('Sert rüzgar', 'Strong gusts', 'Starke Böen', 'Ráfagas fuertes', 'Порывы ветра', 'هبات رياح قوية'), K => { for (let i = 0; i < 3; i++) { const n = K.noise(0.05 + i * 1.2, { kind: 'pink', type: 'bandpass', f: 400, Q: 1.2, peak: 0.9, a: 0.45, rel: 0.75, curve: 'lin' }); n.f.frequency.linearRampToValueAtTime(1400, 0.5 + i * 1.2); n.f.frequency.linearRampToValueAtTime(500, 1.25 + i * 1.2); } return 3.8; }],
        ['storm', N('Fırtına', 'Storm', 'Sturm', 'Tormenta', 'Буря', 'عاصفة'), K => { K.reverb(2.5, 0.35); wind(K, 0.05, 4, { f: 500, Q: 3, peak: 0.6, howl: 0.6, gusts: 4 }); rain(K, 0.05, 4, { drops: 110, heavy: 1 }); thunder(K, 1.4, { crack: 0.6, len: 2.2 }); return 4.1; }],
        ['hurricane', N('Kasırga', 'Hurricane', 'Orkan', 'Huracán', 'Ураган', 'إعصار'), K => { wind(K, 0.05, 4, { f: 350, Q: 2, peak: 1, howl: 1.4, gusts: 7 }); wind(K, 0.05, 4, { f: 1500, Q: 1, peak: 0.35, gusts: 6 }); return 4.1; }],
        ['waves_calm', N('Sakin dalgalar', 'Calm waves', 'Ruhige Wellen', 'Olas tranquilas', 'Спокойные волны', 'أمواج هادئة'), K => { K.reverb(2, 0.3); return waves(K, 0.05, 4, { n: 2 }); }],
        ['waves_crash', N('Kayaya vuran dalga', 'Waves crashing on rocks', 'Brandung an Felsen', 'Olas contra las rocas', 'Волны о скалы', 'أمواج تتكسر على الصخور'), K => { K.reverb(2, 0.35); return waves(K, 0.05, 4, { crash: 1, n: 2 }); }],
        ['fire', N('Çıtırdayan ateş', 'Crackling fire', 'Knisterndes Feuer', 'Fuego crepitante', 'Треск костра', 'نار تطقطق'), K => { K.noise(0.05, { kind: 'brown', type: 'lowpass', f: 500, peak: 0.35, a: 0.3, hold: 3, rel: 0.3, curve: 'lin' }); for (let i = 0; i < 70; i++) K.noise(0.1 + K.R() * 3.3, { type: 'highpass', f: 1500 + K.R() * 3000, peak: 0.2 + K.R() * 0.6, rel: 0.004 + K.R() * 0.012 }); return 3.6; }],
        ['cave', N('Mağarada su damlası', 'Cave drips', 'Tropfen in der Höhle', 'Gotas en una cueva', 'Капли в пещере', 'قطرات في كهف'), K => { K.reverb(3, 0.7); for (let i = 0; i < 9; i++) { const f = 900 + K.R() * 1300; K.tone(0.1 + i * 0.4 + K.R() * 0.15, f, { f2: f * 1.8, glide: 0.04, peak: 0.35, rel: 0.12, rev: 1 }); } return 4.3; }],
        ['quake', N('Deprem gürlemesi', 'Earthquake rumble', 'Erdbebengrollen', 'Estruendo de terremoto', 'Гул землетрясения', 'هدير زلزال'), K => { K.noise(0.05, { kind: 'brown', type: 'lowpass', f: 120, peak: 1, a: 0.6, hold: 2.2, rel: 1, curve: 'lin' }); for (let i = 0; i < 40; i++) K.noise(0.4 + K.R() * 3, { kind: 'brown', type: 'lowpass', f: 800, peak: 0.25, rel: 0.08 }); return 3.9; }]
      ]
    },
    animals: {
      name: '🦁 Hayvanlar', items: [
        ['lion', N('Aslan kükremesi', 'Lion roar', 'Löwengebrüll', 'Rugido de león', 'Рык льва', 'زئير أسد'), K => { K.reverb(1.8, 0.35); K.voice(0.05, [[0, 90], [0.3, 150], [1.2, 135], [2.2, 70]], { form: [[300, 3, 1.4], [750, 4, 1, 500], [1800, 6, 0.4]], rough: [38, 0.9], peak: 0.9, a: 0.18, rel: 0.7, breath: [900, 0.25], vib: [7, 40], rev: 0.5 }); return 2.9; }],
        ['lion2', N('Aslan homurtusu', 'Lion grunts', 'Löwengrunzen', 'Gruñidos de león', 'Ворчание льва', 'همهمة أسد'), K => { K.reverb(1.5, 0.3); for (let i = 0; i < 4; i++) K.voice(0.05 + i * 0.85, [[0, 85], [0.2, 120], [0.55, 70]], { form: [[280, 3, 1.5], [650, 4, 0.9]], rough: [32, 0.9], peak: 0.9, a: 0.06, rel: 0.25, breath: [700, 0.2] }); return 3.8; }],
        ['bear', N('Ayı böğürmesi', 'Bear roar', 'Bärengebrüll', 'Rugido de oso', 'Рёв медведя', 'زئير دب'), K => { K.voice(0.05, [[0, 70], [0.5, 110], [1.4, 95], [2.4, 55]], { form: [[220, 2.5, 1.6], [520, 3, 1, 380], [1200, 5, 0.3]], rough: [24, 1], peak: 0.95, a: 0.3, rel: 0.6, breath: [500, 0.35], vib: [5, 50] }); return 2.8; }],
        ['wolf', N('Kurt uluması', 'Wolf howl', 'Wolfsgeheul', 'Aullido de lobo', 'Вой волка', 'عواء ذئب'), K => { K.reverb(3, 0.55); K.voice(0.05, [[0, 380], [0.6, 620], [2.4, 600], [3.3, 420]], { type: 'triangle', form: [[800, 2, 1.4], [1600, 4, 0.3]], peak: 0.7, a: 0.4, rel: 0.7, vib: [5, 18], rev: 0.8 }); return 3.8; }],
        ['cat', N('Kedi miyavlaması', 'Cat meow', 'Katzenmiauen', 'Maullido de gato', 'Мяуканье кошки', 'مواء قطة'), K => { for (let i = 0; i < 2; i++) K.voice(0.1 + i * 1.3, [[0, 520], [0.25, 720], [0.85, 460]], { form: [[700, 4, 1, 1700], [2400, 6, 0.5, 2800]], peak: 0.6, a: 0.08, rel: 0.3, vib: [6, 25] }); return 2.6; }],
        ['dog', N('Köpek havlaması', 'Dog bark', 'Hundebellen', 'Ladrido de perro', 'Лай собаки', 'نباح كلب'), K => { for (const x of [0.05, 0.4, 1.4, 1.75, 2.1]) { K.voice(x, [[0, 480], [0.05, 620], [0.16, 340]], { form: [[900, 3, 1.2], [1900, 5, 0.6]], rough: [60, 0.6], peak: 0.9, a: 0.01, rel: 0.08 }); K.noise(x, { type: 'bandpass', f: 1500, Q: 1, peak: 0.3, rel: 0.12 }); } return 2.6; }],
        ['cow', N('İnek böğürmesi', 'Cow moo', 'Kuhmuhen', 'Mugido de vaca', 'Мычание коровы', 'خوار بقرة'), K => { K.voice(0.05, [[0, 115], [0.3, 135], [1.5, 125], [2.2, 100]], { form: [[300, 3, 1.4, 650], [900, 5, 0.6, 1100]], peak: 0.9, a: 0.2, rel: 0.5, vib: [4, 15], breath: [600, 0.06] }); return 2.6; }],
        ['sheep', N('Koyun melemesi', 'Sheep bleat', 'Schafblöken', 'Balido de oveja', 'Блеяние овцы', 'ثغاء خروف'), K => { for (let i = 0; i < 2; i++) K.voice(0.05 + i * 1.4, [[0, 330], [0.2, 360], [1.0, 300]], { form: [[900, 4, 1], [2300, 6, 0.5]], rough: [11, 0.95], peak: 0.7, a: 0.05, rel: 0.25 }); return 2.6; }],
        ['horse_gallop', N('Dörtnala at', 'Galloping horse', 'Galoppierendes Pferd', 'Caballo al galope', 'Скачущая лошадь', 'حصان يعدو'), K => { const hoof = (t, v) => { K.noise(t, { type: 'bandpass', f: 1100 + K.R() * 500, Q: 3, peak: 0.55 * v, rel: 0.05 }); K.tone(t, 140, { f2: 70, peak: 0.6 * v, rel: 0.09 }); }; for (let b = 0; b < 8; b++) { const t = 0.05 + b * 0.42; hoof(t, 0.8); hoof(t + 0.09, 0.7); hoof(t + 0.18, 1); } return 3.6; }],
        ['horse_trot', N('Tırısta at', 'Trotting horse', 'Trabendes Pferd', 'Caballo al trote', 'Лошадь рысью', 'حصان يخبّ'), K => { for (let i = 0; i < 14; i++) { const t = 0.05 + i * 0.26; K.noise(t, { type: 'bandpass', f: 2200, Q: 5, peak: 0.5, rel: 0.05 }); K.tone(t, 900 - (i % 2) * 150, { peak: 0.25, rel: 0.05, filt: ['bandpass', 900, 8] }); } return 3.8; }],
        ['horse_neigh', N('At kişnemesi', 'Horse neigh', 'Pferdewiehern', 'Relincho', 'Ржание лошади', 'صهيل حصان'), K => { K.reverb(1.5, 0.3); K.voice(0.05, [[0, 900], [0.25, 1150], [0.7, 800], [1.4, 520], [1.8, 350]], { form: [[1100, 3, 1.2, 700], [2400, 5, 0.6]], rough: [24, 0.7], vib: [16, 120], peak: 0.7, a: 0.05, rel: 0.3, breath: [2000, 0.12] }); return 2.3; }],
        ['elephant', N('Fil borusu', 'Elephant trumpet', 'Elefantentrompeten', 'Barrito de elefante', 'Трубный рёв слона', 'صياح فيل'), K => { K.reverb(1.5, 0.3); K.voice(0.05, [[0, 400], [0.15, 700], [1.1, 650], [1.5, 480]], { form: [[1200, 3, 1.2], [2600, 5, 0.7]], rough: [45, 0.5], vib: [9, 70], peak: 0.7, a: 0.08, rel: 0.3, breath: [1500, 0.25] }); return 2; }],
        ['sparrow', N('Serçe cıvıltısı', 'Sparrow chirps', 'Spatzengezwitscher', 'Gorrión piando', 'Чириканье воробья', 'زقزقة عصفور'), K => { let x = 0.05; while (x < 3.2) { const f = 3000 + K.R() * 1500; K.tone(x, f, { f2: f * (0.7 + K.R() * 0.6), glide: 0.06, peak: 0.25, rel: 0.07 }); x += 0.1 + K.R() * (K.R() < 0.2 ? 0.6 : 0.12); } return 3.4; }],
        ['canary', N('Kanarya ötüşü', 'Canary song', 'Kanariengesang', 'Canto de canario', 'Пение канарейки', 'تغريد كناري'), K => { let x = 0.05; for (let p = 0; p < 4; p++) { const f = 2500 + K.R() * 2000, n = 6 + Math.floor(K.R() * 8), d = 0.035 + K.R() * 0.03; for (let i = 0; i < n; i++) K.tone(x + i * d, f, { f2: f * 1.25, glide: d * 0.8, peak: 0.2, rel: d * 0.8 }); x += n * d + 0.15; } return x + 0.2; }],
        ['cuckoo', N('Guguk kuşu', 'Cuckoo', 'Kuckuck', 'Cuco', 'Кукушка', 'طائر الوقواق'), K => { K.reverb(2, 0.4); for (let i = 0; i < 3; i++) { K.tone(0.05 + i * 1.1, 780, { a: 0.03, hold: 0.12, rel: 0.12, peak: 0.45, rev: 0.6 }); K.tone(0.33 + i * 1.1, 630, { a: 0.03, hold: 0.22, rel: 0.18, peak: 0.45, rev: 0.6 }); } return 3.5; }],
        ['owl', N('Baykuş ötüşü', 'Owl hoot', 'Eulenruf', 'Ulular de búho', 'Уханье совы', 'نعيق بومة'), K => { K.reverb(2.5, 0.5); for (const [x, d] of [[0.05, 0.35], [0.7, 0.18], [0.95, 0.18], [1.25, 0.6]]) { K.tone(x, 360, { f2: 330, a: 0.05, hold: d, rel: 0.15, peak: 0.55, vib: [12, 15], rev: 0.6 }); K.noise(x, { type: 'bandpass', f: 400, Q: 3, peak: 0.05, a: 0.05, hold: d, rel: 0.1 }); } return 2.5; }],
        ['crow', N('Karga gaklaması', 'Crow caw', 'Krähenruf', 'Graznido de cuervo', 'Карканье вороны', 'نعيق غراب'), K => { for (const x of [0.05, 0.6, 1.15]) K.voice(x, [[0, 620], [0.08, 680], [0.35, 520]], { form: [[1300, 3, 1.2], [2600, 4, 0.7]], rough: [70, 0.8], peak: 0.7, a: 0.02, rel: 0.1, breath: [1800, 0.2] }); return 1.8; }],
        ['seagull', N('Martı çığlığı', 'Seagull cries', 'Möwenschreie', 'Gaviotas', 'Крики чаек', 'صياح نوارس'), K => { K.reverb(2, 0.35); for (let i = 0; i < 5; i++) K.voice(0.05 + i * (i < 2 ? 0.45 : 0.28), [[0, 1500], [0.06, 1700], [0.3, 1100]], { form: [[1800, 3, 1.2], [3200, 5, 0.5]], peak: 0.55, a: 0.02, rel: 0.1, rev: 0.4 }); return 2.2; }],
        ['woodpecker', N('Ağaçkakan', 'Woodpecker', 'Specht', 'Pájaro carpintero', 'Дятел', 'نقار الخشب'), K => { K.reverb(1.5, 0.35); for (const s of [0.05, 1.5]) for (let i = 0; i < 16; i++) K.tone(s + i * 0.045, 1100, { peak: 0.5 * (1 - i / 22), rel: 0.03, type: 'triangle', filt: ['bandpass', 1100, 5], rev: 0.4 }); return 2.6; }],
        ['rooster', N('Horoz ötüşü', 'Rooster crow', 'Hahnenschrei', 'Canto de gallo', 'Крик петуха', 'صياح ديك'), K => { K.voice(0.05, [[0, 500], [0.15, 750], [0.3, 640], [0.45, 760], [1.2, 820], [1.7, 560]], { form: [[1000, 3, 1.2, 1400], [2500, 5, 0.6]], rough: [55, 0.5], vib: [8, 30], peak: 0.7, a: 0.04, rel: 0.3 }); return 2; }],
        ['wings_small', N('Kuş kanat çırpması', 'Small bird wings', 'Kleine Flügelschläge', 'Aleteo de pájaro', 'Взмахи крыльев птички', 'رفرفة عصفور'), K => { for (let i = 0; i < 26; i++) K.noise(0.05 + i * 0.07 + (i > 13 ? 1 : 0), { type: 'bandpass', f: 1400, Q: 1.2, peak: 0.45, a: 0.015, rel: 0.04 }); return 3; }],
        ['wings_big', N('Kartal kanat çırpması', 'Eagle wing flaps', 'Adlerflügelschläge', 'Aleteo de águila', 'Взмахи крыльев орла', 'رفرفة نسر'), K => { for (let i = 0; i < 6; i++) { const n = K.noise(0.05 + i * 0.55, { kind: 'pink', type: 'bandpass', f: 350, Q: 0.9, peak: 0.95, a: 0.12, rel: 0.25 }); n.f.frequency.linearRampToValueAtTime(900, 0.2 + i * 0.55); } return 3.6; }],
        ['pigeon', N('Güvercin guruldaması', 'Pigeon coo', 'Taubengurren', 'Arrullo de paloma', 'Воркование голубя', 'هديل حمامة'), K => { for (let i = 0; i < 3; i++) K.voice(0.05 + i * 1.1, [[0, 300], [0.15, 360], [0.55, 280], [0.8, 250]], { type: 'triangle', form: [[450, 3, 1.5], [900, 4, 0.4]], rough: [28, 0.5], peak: 0.7, a: 0.08, rel: 0.2 }); return 3.3; }],
        ['frog', N('Kurbağa vraklaması', 'Frog croak', 'Froschquaken', 'Croar de rana', 'Кваканье лягушки', 'نقيق ضفدع'), K => { for (const s of [0.05, 0.9, 1.6, 2.6]) for (let i = 0; i < 7; i++) K.voice(s + i * 0.035, [[0, 220], [0.03, 180]], { form: [[600, 4, 1.4], [1400, 5, 0.6]], peak: 0.6, a: 0.004, rel: 0.02 }); return 3.1; }],
        ['cricket', N('Cırcır böceği', 'Cricket chirp', 'Grillenzirpen', 'Grillo', 'Стрекот сверчка', 'صرصار الليل'), K => { for (let c = 0; c < 8; c++) for (let i = 0; i < 4; i++) K.tone(0.05 + c * 0.45 + i * 0.04, 4300, { peak: 0.22, a: 0.004, hold: 0.012, rel: 0.012 }); return 3.8; }],
        ['bee', N('Arı vızıltısı', 'Buzzing bee', 'Summende Biene', 'Zumbido de abeja', 'Жужжание пчелы', 'طنين نحلة'), K => { const b = K.tone(0.05, 230, { type: 'sawtooth', a: 0.4, hold: 2.6, rel: 0.5, peak: 0.25, vib: [9, 35], filt: ['bandpass', 900, 1.5], curve: 'lin' }); for (let i = 1; i <= 6; i++) b.s.frequency.linearRampToValueAtTime(210 + K.R() * 50, 0.05 + i * 0.55); return 3.6; }],
        ['mosquito', N('Sivrisinek', 'Mosquito', 'Mücke', 'Mosquito', 'Комар', 'بعوضة'), K => { const b = K.tone(0.05, 620, { type: 'sawtooth', a: 0.6, hold: 1.6, rel: 0.8, peak: 0.12, vib: [5, 25], filt: ['highpass', 900], curve: 'lin' }); b.g.gain.linearRampToValueAtTime(0.18, 1.4); return 3.1; }],
        ['snake', N('Yılan tıslaması', 'Snake hiss', 'Schlangenzischen', 'Silbido de serpiente', 'Шипение змеи', 'فحيح أفعى'), K => { for (const [x, d] of [[0.05, 1.1], [1.5, 1.6]]) K.noise(x, { type: 'highpass', f: 3500, peak: 0.5, a: 0.15, hold: d, rel: 0.3 }); return 3.6; }],
        ['duck', N('Ördek vaklaması', 'Duck quack', 'Entenquaken', 'Graznido de pato', 'Кряканье утки', 'بطبطة بطة'), K => { for (const x of [0.05, 0.4, 0.75, 1.6, 1.95]) K.voice(x, [[0, 380], [0.05, 420], [0.2, 330]], { form: [[1100, 7, 1.4], [2400, 8, 0.6]], rough: [80, 0.5], peak: 0.7, a: 0.01, rel: 0.08 }); return 2.4; }],
        ['dolphin', N('Yunus ıslıkları', 'Dolphin whistles', 'Delfinpfiffe', 'Silbidos de delfín', 'Свист дельфина', 'صفير دلفين'), K => { K.reverb(2, 0.4); let x = 0.05; for (let i = 0; i < 6; i++) { const f = 6000 + K.R() * 4000, d = 0.2 + K.R() * 0.3; K.tone(x, f, { pts: [[d * 0.5, f * (1.2 + K.R() * 0.4)], [d, f * 0.8]], a: 0.02, hold: d * 0.6, rel: d * 0.4, peak: 0.2, rev: 0.5 }); x += d + 0.15; } for (let i = 0; i < 20; i++) K.noise(x + i * 0.03, { type: 'highpass', f: 3000, peak: 0.3, rel: 0.005 }); return x + 0.9; }],
        ['whale', N('Balina şarkısı', 'Whale song', 'Walgesang', 'Canto de ballena', 'Песня кита', 'غناء الحوت'), K => { K.reverb(3.5, 0.8); K.tone(0.05, 180, { pts: [[0.8, 340], [1.8, 260], [2.6, 140]], type: 'triangle', a: 0.4, hold: 1.8, rel: 0.6, peak: 0.6, vib: [3, 30], filt: ['lowpass', 900], rev: 1 }); K.tone(2.4, 90, { pts: [[1, 70]], a: 0.3, hold: 0.6, rel: 0.4, peak: 0.6, rev: 1 }); return 4.2; }]
      ]
    },
    retro: {
      name: '👾 8-Bit Oyun', items: [
        ['coin', N('Altın toplama', 'Coin pickup', 'Münze sammeln', 'Recoger moneda', 'Сбор монеты', 'جمع عملة'), K => { for (let r = 0; r < 3; r++) { sq(K, 0.05 + r * 0.6, 988, 0.07); sq(K, 0.12 + r * 0.6, 1319, 0.3, { rel: 0.2, curve: 'exp' }); } return 2; }],
        ['jump', N('Zıplama', 'Jump', 'Sprung', 'Salto', 'Прыжок', 'قفزة'), K => { for (let r = 0; r < 3; r++) sq(K, 0.05 + r * 0.6, 260, 0.25, { f2: 780, glide: 0.25, type: 'square' }); return 2; }],
        ['powerup', N('Güçlenme', 'Power-up', 'Power-up', 'Potenciador', 'Усиление', 'تقوية'), K => { let x = 0.05; for (let r = 0; r < 3; r++) for (const f of [392, 494, 587, 784]) { sq(K, x, f * (1 + r * 0.25), 0.05, { type: 'triangle', peak: 0.3 }); x += 0.055; } return x + 0.4; }],
        ['oneup', N('Ekstra can', 'Extra life', 'Extraleben', 'Vida extra', 'Доп. жизнь', 'حياة إضافية'), K => arp(K, 0.05, [1319, 1568, 2637, 2093, 2349, 3136], 0.11)],
        ['laser', N('Lazer silahı', 'Laser blaster', 'Laserkanone', 'Láser', 'Лазер', 'مسدس ليزر'), K => { for (let i = 0; i < 5; i++) sq(K, 0.05 + i * 0.35, 1800, 0.18, { f2: 200, glide: 0.18, type: 'sawtooth', peak: 0.2 }); return 2; }],
        ['explosion', N('8-bit patlama', '8-bit explosion', '8-Bit-Explosion', 'Explosión 8 bits', '8-битный взрыв', 'انفجار 8 بت'), K => { K.noise(0.05, { type: 'lowpass', f: 3000, f2: 120, peak: 0.9, a: 0.005, hold: 0.1, rel: 1.4 }); sq(K, 0.05, 120, 0.4, { f2: 40, glide: 0.4, peak: 0.25 }); return 1.8; }],
        ['hurt', N('Hasar alma', 'Taking damage', 'Schaden nehmen', 'Recibir daño', 'Получение урона', 'تلقي ضرر'), K => { for (let r = 0; r < 3; r++) { sq(K, 0.05 + r * 0.55, 600, 0.06, { f2: 300 }); sq(K, 0.13 + r * 0.55, 400, 0.12, { f2: 150, type: 'sawtooth' }); } return 1.9; }],
        ['gameover', N('Oyun bitti', 'Game over', 'Game Over', 'Fin del juego', 'Игра окончена', 'انتهت اللعبة'), K => arp(K, 0.05, [784, 740, 698, 659, 0.0001 + 554, 523, 466, 392], 0.22, { type: 'triangle', peak: 0.35 })],
        ['levelup', N('Seviye atlama', 'Level up', 'Level-up', 'Subir de nivel', 'Новый уровень', 'ترقية المستوى'), K => { const e = arp(K, 0.05, [523, 659, 784, 1047, 784, 1047], 0.09); sq(K, e - 0.3, 1568, 0.6, { rel: 0.3, curve: 'exp' }); return e + 0.7; }],
        ['menu', N('Menü seçimi', 'Menu select', 'Menüauswahl', 'Selección de menú', 'Выбор в меню', 'اختيار القائمة'), K => { for (let i = 0; i < 6; i++) sq(K, 0.05 + i * 0.3, i % 3 === 2 ? 1320 : 880, 0.04, { peak: 0.2 }); return 2; }],
        ['teleport', N('Işınlanma', 'Teleport', 'Teleport', 'Teletransporte', 'Телепорт', 'انتقال آني'), K => { sq(K, 0.05, 200, 1.2, { f2: 2400, glide: 1.2, vib: [30, 400], peak: 0.18 }); sq(K, 0.05, 300, 1.2, { f2: 3000, glide: 1.2, type: 'triangle', peak: 0.2 }); return 1.6; }],
        ['bomb', N('Düşen bomba', 'Falling bomb', 'Fallende Bombe', 'Bomba cayendo', 'Падающая бомба', 'قنبلة تسقط'), K => { K.tone(0.05, 2200, { f2: 300, glide: 1.6, type: 'square', peak: 0.13, hold: 1.6, rel: 0.02, curve: 'lin' }); K.noise(1.7, { type: 'lowpass', f: 2500, f2: 100, peak: 0.9, rel: 1.1 }); return 3; }],
        ['spring', N('Yay sesi (boing)', 'Spring boing', 'Feder-Boing', 'Muelle (boing)', 'Пружина (бойнг)', 'صوت نابض'), K => { for (let r = 0; r < 2; r++) K.tone(0.05 + r * 0.9, 150, { pts: [[0.1, 500], [0.7, 260]], type: 'square', vib: [16, 300], peak: 0.18, hold: 0.5, rel: 0.2, filt: ['lowpass', 2500] }); return 2; }],
        ['pipe', N('Boruya girme', 'Down the pipe', 'In die Röhre', 'Bajar por la tubería', 'Вниз по трубе', 'دخول الأنبوب'), K => { for (let r = 0; r < 3; r++) sq(K, 0.05 + r * 0.18, 500, 0.12, { f2: 120, glide: 0.12, type: 'square', peak: 0.2 }); for (let r = 0; r < 3; r++) sq(K, 1 + r * 0.18, 500, 0.12, { f2: 120, glide: 0.12, type: 'square', peak: 0.2 }); return 1.8; }],
        ['alarm', N('Boss alarmı', 'Boss alarm', 'Boss-Alarm', 'Alarma de jefe', 'Тревога: босс', 'إنذار الزعيم'), K => { for (let i = 0; i < 4; i++) { sq(K, 0.05 + i * 0.7, 880, 0.3, { peak: 0.15 }); sq(K, 0.4 + i * 0.7, 660, 0.3, { peak: 0.15 }); } return 3; }],
        ['typing', N('Diyalog yazısı', 'Dialogue text blips', 'Dialogtext-Blips', 'Texto de diálogo', 'Текст диалога', 'كتابة الحوار'), K => { let x = 0.05; for (let i = 0; i < 26; i++) { if (i % 7 === 6) { x += 0.25; continue; } sq(K, x, 440 + (i * 37 % 5) * 60, 0.03, { peak: 0.14 }); x += 0.075; } return x + 0.2; }],
        ['shield', N('Kalkan açma', 'Shield on', 'Schild an', 'Escudo activado', 'Щит включён', 'تفعيل الدرع'), K => { K.tone(0.05, 300, { type: 'triangle', a: 0.05, hold: 1.5, rel: 0.3, peak: 0.25, vib: [8, 120], curve: 'lin' }); sq(K, 0.05, 600, 0.4, { f2: 1200, peak: 0.1 }); return 2.1; }],
        ['secret', N('Gizli yer bulundu', 'Secret found', 'Geheimnis gefunden', 'Secreto encontrado', 'Секрет найден', 'تم العثور على سر'), K => arp(K, 0.05, [784, 740, 622, 440, 415, 659, 831, 1047], 0.13, { type: 'triangle', peak: 0.3 })],
        ['racecar', N('Yarış arabası', 'Race car', 'Rennauto', 'Coche de carreras', 'Гоночная машина', 'سيارة سباق'), K => { const c = K.tone(0.05, 80, { type: 'square', a: 0.05, hold: 2.6, rel: 0.2, peak: 0.16, filt: ['lowpass', 1200], curve: 'lin' }); c.s.frequency.linearRampToValueAtTime(220, 1.2); c.s.frequency.linearRampToValueAtTime(120, 1.4); c.s.frequency.linearRampToValueAtTime(260, 2.7); return 3; }],
        ['ghost', N('Hayalet', 'Ghost', 'Geist', 'Fantasma', 'Призрак', 'شبح'), K => { K.tone(0.05, 500, { type: 'triangle', pts: [[0.8, 900], [1.6, 450], [2.4, 800]], vib: [6, 200], a: 0.3, hold: 1.8, rel: 0.4, peak: 0.3, curve: 'lin' }); return 2.7; }],
        ['robot', N('Robot bip-bop', 'Robot beeps', 'Roboter-Piepen', 'Pitidos de robot', 'Робот бип-боп', 'روبوت بيب بوب'), K => { let x = 0.05; for (let i = 0; i < 14; i++) { sq(K, x, [220, 330, 880, 660, 440, 1320][Math.floor(K.R() * 6)], 0.08, { type: K.R() < 0.5 ? 'square' : 'sawtooth', peak: 0.16 }); x += 0.12 + (i % 4 === 3 ? 0.2 : 0); } return x + 0.2; }]
      ]
    }
  };
  /* üreticiler bitiş saniyesi döndürür; arp vb. bazıları dönmeyebilir */
  const ITEM = {};
  for (const [ck, C] of Object.entries(CATS)) for (const [id, names, gen] of C.items) ITEM[id] = { id, cat: ck, names, gen };

  function wav(f32, sr) {
    let peak = 0, sum = 0;
    for (const v of f32) { const a = Math.abs(v); if (a > peak) peak = a; sum += v * v; }
    const rms = Math.sqrt(sum / f32.length) || 1e-6, gain = Math.min(0.89 / (peak || 1), 0.16 / rms);
    const n = f32.length, buf = new ArrayBuffer(44 + n * 2), d = new DataView(buf);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) d.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); d.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
    d.setUint32(24, sr, true); d.setUint32(28, sr * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, n * 2, true);
    const fade = Math.floor(sr * 0.03);
    for (let i = 0; i < n; i++) { let v = f32[i] * gain; if (i > n - fade) v *= (n - i) / fade; d.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true); }
    return new Blob([buf], { type: 'audio/wav' });
  }
  async function render(id) {
    const it = ITEM[id]; if (!it) throw new Error('ses yok');
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OAC) throw new Error('Web Audio yok');
    const MAX = 6, ctx = new OAC(1, SR * MAX, SR), K = kit(ctx, rng(hash(id)), MAX);
    let end = it.gen(K);
    end = Math.min(MAX, Math.max(0.5, (typeof end === 'number' ? end : 3) + 0.15));
    const buf = await new Promise((ok, no) => { ctx.oncomplete = e => ok(e.renderedBuffer); const p = ctx.startRendering(); if (p && p.then) p.then(ok, no); });
    return URL.createObjectURL(wav(buf.getChannelData(0).subarray(0, Math.floor(end * SR)), SR));
  }
  function url(id) {
    if (!cache.has(id)) cache.set(id, render(id).catch(e => { cache.delete(id); throw e; }));
    return cache.get(id);
  }
  const nameOf = (id, lang) => { const it = ITEM[id]; return it ? it.names[lang] || it.names.tr : id; };
  const song = (id, lang, catName) => ({ id: 'fx:' + id, fx: id, title: nameOf(id, lang), artist: catName, key: id, preview: '' });
  return { CATS, ITEM, url, nameOf, song };
})();
