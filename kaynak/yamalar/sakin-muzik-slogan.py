import sys, re
NEW = r'''  /* "Sakin Plak" — vurgusuz ambient: yavaş açılan yumuşak akorlar, derin bas, seyrek cam notalar, hafif yankı.
     Davul ve kısa vurgulu ses yok. Am9 · Fmaj7 · Cmaj7 · G6, akor başı 4 sn. */
  const E8 = 0.5, BARS = 8, LOOP = BARS * 8;
  const CHORDS = [[57, 60, 64, 71], [53, 57, 60, 64], [48, 55, 59, 64], [55, 59, 62, 64], [57, 60, 64, 67], [53, 57, 60, 69], [48, 52, 55, 62], [50, 55, 59, 62]];
  const BASS = [33, 29, 36, 31, 33, 29, 36, 38];
  const BELLS = [[4, 76], [6, 72], [], [2, 79, 6, 76], [4, 81], [], [3, 79, 6, 74], [5, 71]];
  let bus = null;
  function out() {
    if (bus) return bus;
    bus = ctx.createGain(); bus.gain.value = 0.9;
    const d = ctx.createDelay(2), fb = ctx.createGain(), lp = ctx.createBiquadFilter();
    d.delayTime.value = 0.75; fb.gain.value = 0.4; lp.type = 'lowpass'; lp.frequency.value = 1500;
    bus.connect(musicFade); bus.connect(d); d.connect(lp); lp.connect(fb).connect(d); lp.connect(musicFade);
    return bus;
  }
  function pad(f, t, dur, peak, type, cut, detune) {
    const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = type; o.frequency.value = f; o.detune.value = detune || 0;
    lp.type = 'lowpass'; lp.frequency.value = cut;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + 1.6);
    g.gain.setValueAtTime(peak, t + dur);
    g.gain.linearRampToValueAtTime(0, t + dur + 2.2);
    o.connect(lp).connect(g).connect(out()); o.start(t); o.stop(t + dur + 2.4);
  }
  function bell(f, t) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.03, t + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
    o.connect(g).connect(out()); o.start(t); o.stop(t + 3.3);
  }
  function playStep(s, t) {
    const b = Math.floor(s / 8) % BARS, i = s % 8, len = E8 * 8;
    if (i === 0) {
      for (const m of CHORDS[b]) { pad(hz(m), t, len, 0.022, 'sine', 1200, -4); pad(hz(m), t, len, 0.014, 'triangle', 800, 5); }
      pad(hz(BASS[b]), t, len, 0.05, 'sine', 400, 0);
    }
    const bl = BELLS[b];
    for (let k = 0; k < bl.length; k += 2) if (bl[k] === i) bell(hz(bl[k + 1]), t);
  }
'''
FX = '''  const FX = {
    click: t => tone(sfxVol, 560, t, 0.06, { type: 'sine', peak: 0.04, attack: 0.012, to: 480 }),
    tap: t => tone(sfxVol, 440, t, 0.07, { type: 'sine', peak: 0.04, attack: 0.012, to: 390 }),
    key: t => tone(sfxVol, 700, t, 0.05, { type: 'sine', peak: 0.022, attack: 0.01 }),
    match: t => { tone(sfxVol, 784, t, 0.35, { type: 'sine', peak: 0.08, attack: 0.03 }); tone(sfxVol, 1175, t + 0.12, 0.5, { type: 'sine', peak: 0.07, attack: 0.03 }); },
    wrong: t => tone(sfxVol, 262, t, 0.3, { type: 'sine', peak: 0.08, attack: 0.03, to: 220 }),
    win: t => [523, 659, 784, 1047].forEach((f, i) => tone(sfxVol, f, t + i * 0.14, i === 3 ? 0.9 : 0.4, { type: 'sine', peak: 0.08, attack: 0.03 })),
    lose: t => [392, 330, 262].forEach((f, i) => tone(sfxVol, f, t + i * 0.2, i === 2 ? 0.7 : 0.35, { type: 'sine', peak: 0.07, attack: 0.03 }))
  };'''
SLOGAN = [("Taşlar ikiz gibi. Eşini kulağınla bul.", "Her taşta bir şarkı saklı."),
  ("'Tiles look like twins. Find each pair by ear.'", "'A song hides in every tile.'"),
  ("'Alle Steine sehen gleich aus. Finde die Paare mit dem Ohr.'", "'In jedem Stein steckt ein Lied.'"),
  ('"Las fichas parecen gemelas. Encuentra cada pareja de oído."', '"Cada ficha esconde una canción."'),
  ('"Все фишки одинаковые. Найди пары на слух."', '"В каждой фишке спрятана песня."'),
  ('"كل الأحجار متشابهة. اعثر على الأزواج بأذنك."', '"في كل حجر أغنية مخبأة."')]
for p in sys.argv[1:]:
    h = open(p, encoding='utf-8').read()
    a = h.index('  /* "Plak Dükkânı"'); b = h.index('  function pump() {')
    h = h[:a] + NEW + h[b:]
    a = h.index('  const FX = {'); b = h.index('  };', a) + 4
    h = h[:a] + FX + h[b:]
    for o, n in SLOGAN:
        assert o in h, (p, o); h = h.replace(o, n)
    open(p, 'w', encoding='utf-8').write(h); print('ok', p)
