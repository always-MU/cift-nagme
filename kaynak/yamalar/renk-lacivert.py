import sys
for p in sys.argv[1:]:
    h = open(p, encoding='utf-8').read()
    def rep(a, b):
        global h
        assert h.count(a) == 1, (p, a); h = h.replace(a, b)
    rep('--night:#21132f;--plum:#3a2250;', '--night:#0e1a2b;--plum:#1c3553;')
    rep('--muted:#c3aed6;', '--muted:#a9bdd3;')
    rep('repeating-radial-gradient(circle,#17101f 0 2px,#33253f 3px 4px)', 'repeating-radial-gradient(circle,#0a111c 0 2px,#26364d 3px 4px)')
    rep('.pick button.mode[data-m=quiz]{background:linear-gradient(145deg,#8b5cf6,#ec4899)}', '.pick button.mode[data-m=quiz]{background:linear-gradient(145deg,#facc15,#22c55e)}')
    open(p, 'w', encoding='utf-8').write(h); print('ok', p)
