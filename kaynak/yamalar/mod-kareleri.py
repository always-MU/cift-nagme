import sys
for p in sys.argv[1:]:
    h = open(p, encoding='utf-8').read()
    def rep(a, b):
        global h
        assert h.count(a) == 1, (p, a); h = h.replace(a, b)
    rep('.pick button.mode{text-align:start;padding:10px 14px;min-height:62px}\n.pick button.mode small{margin-top:2px}',
""".pick button.mode{aspect-ratio:1;min-height:0;border-radius:22px;padding:8px 6px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.35);opacity:.7;transform:scale(.94);transition:transform .15s,opacity .15s,box-shadow .15s;box-shadow:0 4px 0 rgba(0,0,0,.25)}
.pick button.mode .ico{font-size:clamp(30px,10vw,42px);line-height:1;text-shadow:none}
.pick button.mode .nm{font-size:clamp(13px,3.8vw,15px);line-height:1.15}
.pick button.mode[data-m=match]{background:linear-gradient(145deg,#ff5d73,#ffb42e)}
.pick button.mode[data-m=quiz]{background:linear-gradient(145deg,#8b5cf6,#ec4899)}
.pick button.mode[data-m=finish]{background:linear-gradient(145deg,#22c3a6,#3b82f6)}
.pick button.mode[aria-pressed="true"]{color:#fff;opacity:1;transform:scale(1);box-shadow:0 0 0 3px var(--cream),0 6px 14px rgba(0,0,0,.45)}
#modedesc{margin-top:8px;min-height:2.8em}""")
    rep('#modes{grid-template-columns:1fr}', '#modes{grid-template-columns:1fr 1fr 1fr;gap:10px}')
    rep('<div class="pick" id="modes"></div>', '<div class="pick" id="modes"></div><p class="note" id="modedesc"></p>')
    rep("const b = make('button', 'mode', tx(M.name)); b.append(make('small', '', tx(M.desc)));",
        "const label = tx(M.name), sp = label.indexOf(' '), b = make('button', 'mode');\n    b.dataset.m = key; b.append(make('span', 'ico', label.slice(0, sp)), make('span', 'nm', label.slice(sp + 1)));")
    rep("  $('#sources').replaceChildren(", "  $('#modedesc').textContent = tx(MODES[mode].desc);\n  $('#sources').replaceChildren(")
    open(p, 'w', encoding='utf-8').write(h); print('ok', p)
