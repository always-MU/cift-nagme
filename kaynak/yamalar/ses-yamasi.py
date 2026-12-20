import sys
p = sys.argv[1]
h = open(p, encoding='utf-8').read()
assert 'const Snd = ' not in h, 'zaten yamalı'
mod = open(sys.argv[2], encoding='utf-8').read()
def rep(old, new, n=1):
    global h
    c = h.count(old)
    assert c == n, (old, c)
    h = h.replace(old, new)
css = """.volrow{display:flex;align-items:center;gap:10px;margin-top:2px}
.volrow input{flex:1;accent-color:var(--gold);height:30px;min-width:0}
.volrow input:disabled{opacity:.35}
</style>"""
rep('</style>', css)
i18n = """
/* ses ayarları çevirileri */
Object.assign(I18N.en, { '🎵 Menü müziği': '🎵 Menu music', 'Sadece menülerde çalar, oyun başlayınca susar.': 'Plays only in menus and stops when the game starts.', '🔔 Tıklama ve efekt sesleri': '🔔 Clicks & sound effects' });
Object.assign(I18N.de, { '🎵 Menü müziği': '🎵 Menümusik', 'Sadece menülerde çalar, oyun başlayınca susar.': 'Läuft nur in Menüs und stoppt beim Spielstart.', '🔔 Tıklama ve efekt sesleri': '🔔 Klicks & Effekte' });
Object.assign(I18N.es, { '🎵 Menü müziği': '🎵 Música del menú', 'Sadece menülerde çalar, oyun başlayınca susar.': 'Suena solo en los menús y se calla al empezar.', '🔔 Tıklama ve efekt sesleri': '🔔 Clics y efectos' });
Object.assign(I18N.ru, { '🎵 Menü müziği': '🎵 Музыка меню', 'Sadece menülerde çalar, oyun başlayınca susar.': 'Играет только в меню и стихает, когда начинается игра.', '🔔 Tıklama ve efekt sesleri': '🔔 Клики и эффекты' });
Object.assign(I18N.ar, { '🎵 Menü müziği': '🎵 موسيقى القائمة', 'Sadece menülerde çalar, oyun başlayınca susar.': 'تعمل في القوائم فقط وتتوقف عند بدء اللعب.', '🔔 Tıklama ve efekt sesleri': '🔔 النقرات والمؤثرات' });
"""
rep("const navLang = (navigator.language || 'tr').slice(0, 2);", i18n.strip() + "\nconst navLang = (navigator.language || 'tr').slice(0, 2);")
rep('/* ===== Modlar ve ayarlar ===== */', mod + '\n/* ===== Modlar ve ayarlar ===== */')
rep("make('h3', '', tx('🃏 Joker taş')), make('p', 'note',", "...soundRows(),\n    make('h3', '', tx('🃏 Joker taş')), make('p', 'note',")
rep("  order = order || makeOrder(c, songs);\n", "  order = order || makeOrder(c, songs);\n  Snd.scene('game');\n")
rep("  duelStop(); game = null; stopAudio();\n", "  duelStop(); game = null; stopAudio(); Snd.scene('menu');\n")
rep("    a.el.classList.add('right'); b.el.classList.add('right');\n", "    a.el.classList.add('right'); b.el.classList.add('right'); Snd.fx('match');\n")
rep("    a.el.classList.add('wrong'); b.el.classList.add('wrong');\n", "    a.el.classList.add('wrong'); b.el.classList.add('wrong'); Snd.fx('wrong');\n")
rep("    if (!ok) b.classList.add('no');\n", "    if (!ok) b.classList.add('no');\n    Snd.fx(ok ? 'match' : 'wrong');\n")
rep("    if (btn && !ok) btn.classList.add('no');\n", "    if (btn && !ok) btn.classList.add('no');\n    Snd.fx(ok ? 'match' : 'wrong');\n")
rep("function win() {\n  const g = game;\n  stopAudio();\n", "function win() {\n  const g = game;\n  stopAudio(); Snd.fx('win');\n")
rep("  const st = countDuel(g, won), sc = scored(g.mode);", "  Snd.fx(won ? 'win' : 'lose');\n  const st = countDuel(g, won), sc = scored(g.mode);")
open(p, 'w', encoding='utf-8').write(h)
print('yamalandı', p)
