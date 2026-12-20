/* ===== Uygulama sesleri: menü müziği + tıklama/efekt (Web Audio ile sentez, dosya yok, çevrimdışı) =====
   Müzik sadece menülerde çalar; oyun başlayınca susar ki şarkı kesitleri net duyulsun. */
const Snd = (() => {
  const st = Object.assign({ mOn: true, mVol: 50, sOn: true, sVol: 45 }, load('cn.snd', {}));
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null, musicVol, musicFade, sfxVol, noise, scene = 'menu', running = false, timer = 0, step = 0, nextAt = 0;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const curve = v => Math.pow(v / 100, 2);
  function init() {
    if (ctx || !AC) return ctx;
    try { ctx = new AC(); } catch { return null; }
    musicVol = ctx.createGain(); musicFade = ctx.createGain(); sfxVol = ctx.createGain();
    musicFade.gain.value = 0;
    musicFade.connect(musicVol).connect(ctx.destination); sfxVol.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.25, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    apply();
    return ctx;
  }
  function apply() {
    if (!ctx) return;
    musicVol.gain.setTargetAtTime(st.mOn ? curve(st.mVol) * 0.55 : 0, ctx.currentTime, 0.05);
    sfxVol.gain.setTargetAtTime(st.sOn ? curve(st.sVol) : 0, ctx.currentTime, 0.02);
  }
  function tone(out, f, t, dur, { type = 'triangle', peak = 0.2, attack = 0.005, to = 0, cut = 0 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (cut) { const f2 = ctx.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = cut; o.connect(f2); node = f2; }
    node.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
  }
  function hiss(out, t, dur, peak, type, freq) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + dur + 0.02);
  }

  /* "Plak Dükkânı" — 100 BPM, Am F C G | Am F G E (sondaki Mi majör hafif hicaz tadı verir) */
  const E8 = 0.3, _ = 0, H = -1;
  const CHORDS = [[57, 60, 64], [53, 57, 60], [55, 60, 64], [55, 59, 62], [57, 60, 64], [53, 57, 60], [55, 59, 62], [56, 59, 64]];
  const BASS = [45, 41, 48, 43, 45, 41, 43, 40];
  const MEL_A = [
    [76, H, 74, 72, 69, H, 72, _], [72, H, 74, 76, 77, H, 76, _], [79, H, 76, _, 72, 74, 76, _], [74, H, H, 71, 74, H, 79, _],
    [81, H, 79, 76, 74, H, 76, _], [77, 76, 74, 72, 69, H, 72, _], [71, H, 74, _, 79, 77, 76, 74], [76, H, H, 74, 71, H, 68, _]];
  const MEL_B = [
    [69, 72, 76, 81, 76, 72, _, _], [69, 72, 77, 81, 77, 72, _, _], [72, 76, 79, 84, 79, 76, _, _], [71, 74, 79, 83, 79, 74, _, _],
    [81, H, H, 79, 76, H, 72, _], [77, H, 76, H, 74, H, 72, _], [74, H, 76, H, 79, H, 83, _], [80, H, H, H, 76, H, H, _]];
  const BARS = 16, LOOP = BARS * 8;
  function len(row, i) { let n = 1; while (i + n < 8 && row[i + n] === H) n++; return n; }
  function playStep(s, t) {
    const bar = Math.floor(s / 8) % BARS, i = s % 8, b = bar % 8, out = musicFade;
    const mel = (bar < 8 ? MEL_A : MEL_B)[b];
    if (i === 0) {
      for (const m of CHORDS[b]) tone(out, hz(m), t, E8 * 8, { peak: 0.045, attack: 0.25, cut: 1400 });
    }
    if (i % 2 === 0) tone(out, hz(BASS[b] + (i === 4 && bar % 2 ? 12 : 0)), t, E8 * 1.8, { type: 'sine', peak: 0.16, attack: 0.01 });
    const n = mel[i];
    if (n > 0) {
      const d = len(mel, i) * E8 * 0.95;
      tone(out, hz(n), t, d, { type: 'triangle', peak: 0.11, attack: 0.012, cut: 2600 });
      tone(out, hz(n + 12), t, d * 0.6, { type: 'sine', peak: 0.018, attack: 0.01 });
    }
    if (bar >= 2) {
      if (i === 0 || i === 4) tone(out, 110, t, 0.22, { type: 'sine', peak: 0.22, to: 42 });
      if (i === 2 || i === 6) hiss(out, t, 0.12, 0.05, 'bandpass', 1800);
      hiss(out, t, 0.04, i % 2 ? 0.03 : 0.015, 'highpass', 7000);
    }
  }
  function pump() {
    if (!running) return;
    while (nextAt < ctx.currentTime + 0.25) { playStep(step, nextAt); step = (step + 1) % LOOP; nextAt += E8; }
  }
  function want() { return scene === 'menu' && st.mOn && st.mVol > 0 && !document.hidden && ctx && ctx.state === 'running'; }
  function update() {
    if (!ctx) return;
    if (want() && !running) {
      running = true; nextAt = ctx.currentTime + 0.08;
      musicFade.gain.cancelScheduledValues(ctx.currentTime);
      musicFade.gain.setTargetAtTime(1, ctx.currentTime, 0.4);
      timer = setInterval(pump, 60); pump();
    } else if (!want() && running) {
      running = false; clearInterval(timer);
      musicFade.gain.cancelScheduledValues(ctx.currentTime);
      musicFade.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    }
  }
  function unlock() {
    if (!init()) return;
    if (ctx.state !== 'running') ctx.resume().then(update, () => {}); else update();
  }

  const FX = {
    click: t => tone(sfxVol, 760, t, 0.035, { type: 'sine', peak: 0.09, to: 600 }),
    tap: t => tone(sfxVol, 520, t, 0.05, { type: 'triangle', peak: 0.08, to: 430 }),
    key: t => tone(sfxVol, 1050, t, 0.025, { type: 'sine', peak: 0.05 }),
    match: t => { tone(sfxVol, 880, t, 0.18, { peak: 0.13 }); tone(sfxVol, 1319, t + 0.09, 0.3, { peak: 0.12 }); },
    wrong: t => tone(sfxVol, 233, t, 0.22, { type: 'triangle', peak: 0.12, to: 175 }),
    win: t => [523, 659, 784, 1047].forEach((f, i) => tone(sfxVol, f, t + i * 0.11, i === 3 ? 0.6 : 0.2, { peak: 0.13 })),
    lose: t => [392, 330, 262].forEach((f, i) => tone(sfxVol, f, t + i * 0.16, i === 2 ? 0.5 : 0.22, { peak: 0.11 }))
  };
  function fx(name) {
    if (!st.sOn || !st.sVol || !init() || ctx.state !== 'running') return;
    try { FX[name](ctx.currentTime + 0.005); } catch {}
  }
  function set(p) { Object.assign(st, p); save('cn.snd', st); init(); apply(); update(); }
  function setScene(s) { scene = s; update(); }

  const onTouch = e => {
    unlock();
    if (e.type !== 'pointerdown') return;
    const b = e.target.closest && e.target.closest('button');
    if (b && !b.disabled) fx(b.classList.contains('tile') ? 'tap' : 'click');
  };
  document.addEventListener('pointerdown', onTouch, true);
  document.addEventListener('touchend', unlock, true);
  document.addEventListener('input', e => { if (e.target.matches && e.target.matches('input:not([type=range]),textarea')) fx('key'); }, true);
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) { update(); } else unlock(); });
  window.addEventListener('pagehide', () => { if (ctx) { running && (running = false, clearInterval(timer)); musicFade.gain.value = 0; } });
  setTimeout(unlock, 300);
  return { fx, set, scene: setScene, get: () => ({ ...st }) };
})();

function soundRows() {
  const st = Snd.get();
  const row = (label, onKey, volKey, preview) => {
    const range = make('input', 'range');
    range.type = 'range'; range.min = 0; range.max = 100; range.step = 5; range.value = st[volKey]; range.disabled = !st[onKey];
    range.setAttribute('aria-label', label);
    range.oninput = () => Snd.set({ [volKey]: +range.value });
    range.onchange = preview;
    const pick = make('div', 'pick two');
    const bs = [[tx('Açık'), true], [tx('Kapalı'), false]].map(([l, v]) => {
      const b = make('button', '', l); b.setAttribute('aria-pressed', st[onKey] === v);
      b.onclick = () => { Snd.set({ [onKey]: v }); bs.forEach(x => x.setAttribute('aria-pressed', x === b)); range.disabled = !v; if (v) preview(); };
      return b;
    });
    pick.append(...bs);
    const vol = make('div', 'volrow'); vol.append(make('span', '', '🔈'), range, make('span', '', '🔊'));
    return [make('h3', '', label), pick, vol];
  };
  return [...row(tx('🎵 Menü müziği'), 'mOn', 'mVol', () => {}), make('p', 'note', tx('Sadece menülerde çalar, oyun başlayınca susar.')),
    ...row(tx('🔔 Tıklama ve efekt sesleri'), 'sOn', 'sVol', () => Snd.fx('match'))];
}
