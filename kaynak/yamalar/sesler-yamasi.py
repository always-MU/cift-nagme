"""Çift Nağme: vanilya zemin + büyük notalar + ses kategorileri (Ritim, Doğa, Hayvanlar, 8-Bit Oyun).
Kullanım: python3 sesler-yamasi.py <index.html>   (yerinde değiştirir; sesler-modulu.js aynı klasörde olmalı)
Her değişiklik tam metin eşleşmesiyle yapılır; eşleşmezse hiçbir şey yazılmaz."""
import sys, os
p = sys.argv[1]
h = open(p, encoding='utf-8').read()
assert 'FxSounds' not in h, 'yama zaten uygulanmış'
mod = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sesler-modulu.js'), encoding='utf-8').read()

def rep(old, new, count=1):
    global h
    n = h.count(old)
    assert n == count, f'{n} eşleşme (beklenen {count}): {old[:70]!r}'
    h = h.replace(old, new)

# 1) Vanilya zemin, net butonlar, Şarkılar sekmeleri 2x2
rep('</style>', '''/* ===== Vanilya zemin + net butonlar (2026-12-20) ===== */
:root{--paper:#f2e8d3}
body{background:radial-gradient(120% 80% at 50% 0,#fbf4e4,var(--paper) 58%,#e8d9bc);background-color:var(--paper)}
.startbar{background:linear-gradient(rgba(242,232,211,0),var(--paper) 35%)}
.pick button,.btn.opt{background:#fffdf7;box-shadow:0 2px 0 rgba(20,35,58,.13),0 0 0 1.5px rgba(20,35,58,.13) inset}
.profile,.corner,.hud button,.now,.song,.scores div{background:#fffdf7;box-shadow:0 2px 0 rgba(20,35,58,.1),0 0 0 1.5px rgba(20,35,58,.12) inset}
.pick button[aria-pressed="true"]{background:var(--plum);color:#fff;box-shadow:3px 3px 0 var(--gold)}
#sources{grid-template-columns:1fr 1fr}
</style>''')

# 2) Notalar: daha büyük, biraz daha seyrek (tarz aynı)
rep("for (const px of [7, 9, 11])", "for (const px of [13, 16, 20])")
rep("const want = Math.min(320, Math.round(W * H / 1500));", "const want = Math.min(150, Math.round(W * H / 3600));")
rep("const cell = 16, grid = new Map();", "const cell = 30, grid = new Map();")
rep("al: .22 + Math.random() * .3,", "al: .3 + Math.random() * .3,")

# 3) Ses modülü + kategoriler
rep("const make = (tag, cls, text) =>", mod + "\nconst make = (tag, cls, text) =>")
rep("GENRES.custom.artists = load('cn.custom', []);",
    "GENRES.custom.artists = load('cn.custom', []);\n"
    "for (const [k, C] of Object.entries(FxSounds.CATS)) GENRES[k] = { name: C.name, fx: true, items: C.items.map(i => i[0]) };")

# 4) Toplama: ses kategorileri Deezer'a gitmez, telefonda üretilir
rep("const G = GENRES[genreKey], pool = G.songs ? G.songs.length : (G.artists || []).length * 12;",
    "const G = GENRES[genreKey], pool = G.songs ? G.songs.length : G.items ? G.items.length : (G.artists || []).length * 12;")
rep("  if (GENRES[genreKey].mix) return collectMix(need, alive, progress);",
    "  if (GENRES[genreKey].mix) return collectMix(need, alive, progress);\n"
    "  if (GENRES[genreKey].fx) return collectFx(genreKey, need, alive, progress);")
rep("/* Karışık: her turda her türden 1-2 şarkı */", '''async function collectFx(genreKey, need, alive, progress) {
  const G = GENRES[genreKey], recent = new Set(load(recentKey(genreKey), [])), ids = shuffled(G.items);
  const order = [...ids.filter(i => !recent.has(i)), ...ids.filter(i => recent.has(i))].slice(0, need), songs = [];
  for (const id of order) {
    if (!alive()) break;
    const s = FxSounds.song(id, lang, tx(G.name));
    try { s.preview = await FxSounds.url(id); songs.push(s); progress(songs.length); } catch {}
  }
  remember(genreKey, songs);
  return songs;
}

/* Karışık: her turda her türden 1-2 şarkı */''')
rep("const pool = Object.keys(GENRES).filter(k => !GENRES[k].mix && k !== 'custom'),",
    "const pool = Object.keys(GENRES).filter(k => !GENRES[k].mix && !GENRES[k].fx && k !== 'custom'),")

# 5) Çalma: ses taşları için 'yenile' = yeniden üret (düelloda rakibin telefonu da kendisi üretir)
rep("const refresh = async song => {", "const refresh = async song => { if (song.fx) { song.preview = await FxSounds.url(song.fx); return; }")
rep("if (attempt || expired(song.preview)) await refresh(song);",
    "if (attempt || expired(song.preview) || (song.fx && !song.preview)) await refresh(song);")
rep("info.append(make('span', '', song.artist)); link.href = `https://www.deezer.com/track/${song.id}`;",
    "info.append(make('span', '', song.artist)); link.href = `https://www.deezer.com/track/${song.id}`; if (song.fx) link.hidden = true;")
rep("function begin(c, songs, order, duel) {\n",
    "function begin(c, songs, order, duel) {\n"
    "  songs = songs.map(s => s.fx ? Object.assign(FxSounds.song(s.fx, lang, tx(GENRES[c.genre] ? GENRES[c.genre].name : '')), { preview: duel ? '' : s.preview }) : s);\n")

# 6) Ana ekran: 🔊 Sesler sekmesi
rep("const SOURCES = { genres: '🎼 Türler', mix: '🎲 Karışık', custom: '🤝 Kendi Listem' };",
    "const SOURCES = { genres: '🎼 Türler', sounds: '🔊 Sesler', mix: '🎲 Karışık', custom: '🤝 Kendi Listem' };")
rep("if (isReal(k)) save('cn.lastgenre', k);", "if (isReal(k)) save(GENRES[k].fx ? 'cn.lastfx' : 'cn.lastgenre', k);")
rep("const src = GENRES[genre].mix ? 'mix' : genre === 'custom' ? 'custom' : 'genres';",
    "const src = GENRES[genre].mix ? 'mix' : genre === 'custom' ? 'custom' : GENRES[genre].fx ? 'sounds' : 'genres';")
rep("setGenre(key === 'genres' ? load('cn.lastgenre', 'pop90') : key);",
    "setGenre(key === 'genres' ? load('cn.lastgenre', 'pop90') : key === 'sounds' ? load('cn.lastfx', 'rhythm') : key);")
rep("$('#genres').hidden = src !== 'genres';\n  $('#genres').replaceChildren(...Object.keys(GENRES).filter(isReal).map(key => {",
    "$('#genres').hidden = src !== 'genres' && src !== 'sounds';\n  $('#genres').replaceChildren(...Object.keys(GENRES).filter(k => isReal(k) && !GENRES[k].fx === (src !== 'sounds')).map(key => {")
rep("  $('#howto').hidden = !$('#howto').textContent;\n}",
    "  $('#howto').hidden = !$('#howto').textContent;\n"
    "  $('.startbar .note').textContent = tx(GENRES[genre].fx ? 'İnternetsiz çalışır · Sesler telefonda üretilir' : 'İnternet gerekir · Şarkı kesitleri: Deezer');\n}")

# 7) Ses kategorisinde "şarkı" yerine "ses" diyen metinler
rep("function tx(s, v) {\n", '''const FX_ALT = { 'Bu hangi şarkı? 🎤': 'Bu hangi ses? 🎤', 'Çalan şarkı hangisi? 🎵': 'Çalan ses hangisi? 🔊', '🃏 Joker! Çalan şarkı hangisi?': '🃏 Joker! Çalan ses hangisi?',
  'İkisi aynı şarkı mı?': 'İkisi aynı ses mi?', 'Olmadı, farklı şarkılar 🙃': 'Olmadı, farklı sesler 🙃', '{n} / {m} şarkı hazır': '{n} / {m} ses hazır', 'Şarkılar aranıyor…': 'Sesler hazırlanıyor…',
  'Şarkı açılamadı 📡': 'Ses çalınamadı 🔇', 'İnterneti kontrol edip taşa tekrar dokun.': 'Taşa tekrar dokun.', 'Eş doğru, ad yanlış 😅 +100': 'Eş doğru, ses yanlış 😅 +100' };
function fxNow() { try { const k = game ? game.genre : genre; return !!(GENRES[k] && GENRES[k].fx); } catch { return false; } }
function tx(s, v) {
  if (FX_ALT[s] && fxNow()) s = FX_ALT[s];
''')

# 8) Çeviriler
I = {
 '🔊 Sesler': ('🔊 Sounds', '🔊 Klänge', '🔊 Sonidos', '🔊 Звуки', '🔊 أصوات'),
 '🥁 Ritim': ('🥁 Rhythm', '🥁 Rhythmus', '🥁 Ritmo', '🥁 Ритм', '🥁 إيقاع'),
 '🌩️ Doğa': ('🌩️ Nature', '🌩️ Natur', '🌩️ Naturaleza', '🌩️ Природа', '🌩️ الطبيعة'),
 '🦁 Hayvanlar': ('🦁 Animals', '🦁 Tiere', '🦁 Animales', '🦁 Животные', '🦁 حيوانات'),
 '👾 8-Bit Oyun': ('👾 8-Bit Game', '👾 8-Bit-Spiel', '👾 Juego 8 bits', '👾 8-битная игра', '👾 لعبة 8 بت'),
 'İnternetsiz çalışır · Sesler telefonda üretilir': ('Works offline · Sounds are made on your phone', 'Läuft offline · Klänge entstehen auf dem Handy', 'Funciona sin internet · Los sonidos se crean en el móvil', 'Работает без интернета · Звуки создаются на телефоне', 'تعمل دون إنترنت · تُصنع الأصوات على هاتفك'),
 'Bu hangi ses? 🎤': ('Which sound is this? 🎤', 'Welcher Klang ist das? 🎤', '¿Qué sonido es? 🎤', 'Что это за звук? 🎤', 'ما هذا الصوت؟ 🎤'),
 'Çalan ses hangisi? 🔊': ('Which sound is playing? 🔊', 'Welcher Klang läuft? 🔊', '¿Qué sonido suena? 🔊', 'Какой звук играет? 🔊', 'ما الصوت الذي يُشغَّل؟ 🔊'),
 '🃏 Joker! Çalan ses hangisi?': ('🃏 Joker! Which sound is playing?', '🃏 Joker! Welcher Klang läuft?', '🃏 ¡Comodín! ¿Qué sonido suena?', '🃏 Джокер! Какой звук играет?', '🃏 جوكر! ما الصوت الذي يُشغَّل؟'),
 'İkisi aynı ses mi?': ('Same sound?', 'Derselbe Klang?', '¿Es el mismo sonido?', 'Один и тот же звук?', 'هل هو الصوت نفسه؟'),
 'Olmadı, farklı sesler 🙃': ('Nope, different sounds 🙃', 'Nein, verschiedene Klänge 🙃', 'No, sonidos distintos 🙃', 'Нет, разные звуки 🙃', 'لا، أصوات مختلفة 🙃'),
 '{n} / {m} ses hazır': ('{n} / {m} sounds ready', '{n} / {m} Klänge bereit', '{n} / {m} sonidos listos', '{n} / {m} звуков готово', '{n} / {m} أصوات جاهزة'),
 'Sesler hazırlanıyor…': ('Making the sounds…', 'Klänge werden erzeugt…', 'Creando los sonidos…', 'Готовим звуки…', 'جارٍ تجهيز الأصوات…'),
 'Ses çalınamadı 🔇': ("Sound couldn't play 🔇", 'Klang ließ sich nicht abspielen 🔇', 'No se pudo reproducir 🔇', 'Звук не воспроизвёлся 🔇', 'تعذّر تشغيل الصوت 🔇'),
 'Taşa tekrar dokun.': ('Tap the tile again.', 'Tippe die Karte noch einmal an.', 'Toca la ficha otra vez.', 'Нажми на фишку ещё раз.', 'المس الحجر مرة أخرى.'),
 'Eş doğru, ses yanlış 😅 +100': ('Right pair, wrong sound 😅 +100', 'Paar richtig, Klang falsch 😅 +100', 'Pareja bien, sonido mal 😅 +100', 'Пара верна, звук нет 😅 +100', 'الزوج صحيح والصوت خطأ 😅 +100'),
}
import json
langs = ['en', 'de', 'es', 'ru', 'ar']
lines = ['/* ses kategorisi çevirileri */']
for i, L in enumerate(langs):
    lines.append(f'Object.assign(I18N.{L}, ' + json.dumps({k: v[i] for k, v in I.items()}, ensure_ascii=False) + ');')
rep("const navLang = (navigator.language || 'tr').slice(0, 2);", '\n'.join(lines) + "\nconst navLang = (navigator.language || 'tr').slice(0, 2);")

open(p, 'w', encoding='utf-8').write(h)
print('tamam:', p)
