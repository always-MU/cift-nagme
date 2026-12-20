#!/usr/bin/env python3
"""Çift Nağme avatar yaması. Kullanım: python3 avatar-yamasi.py index.html"""
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'AVATARS' in s: sys.exit('zaten uygulanmış')
def rep(old, new, n=1):
    global s
    assert s.count(old) == n, (old, s.count(old)); s = s.replace(old, new)

CSS = """
.avatar{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:50%;background:rgba(20,35,58,.08);font-size:18px;line-height:1;overflow:hidden;vertical-align:middle;flex:none}
.avatar img{width:100%;height:100%;object-fit:cover}
.avatar.on{box-shadow:0 0 0 2px #2a8f7a}
.avatar.big{width:64px;height:64px;font-size:38px;display:flex;margin:4px auto 8px}
.profile{display:inline-flex;align-items:center;gap:8px;padding:4px 14px 4px 4px}
.avgrid{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin:4px 0 10px}
.avgrid button{aspect-ratio:1;border-radius:50%;font-size:22px;padding:0;display:flex;align-items:center;justify-content:center;overflow:hidden;background:rgba(20,35,58,.06);border:2px solid transparent}
.avgrid button[aria-pressed=true]{border-color:#2a8f7a;background:rgba(42,143,122,.15)}
.avgrid img{width:100%;height:100%;object-fit:cover}
.scores .avatar{margin-bottom:4px}
"""
i = s.rfind('</style>'); s = s[:i] + CSS + s[i:]

JS = r"""
/* ===== Avatar ===== */
const AVATARS = ['💿','🎧','🎤','🎸','🥁','🎹','🎷','🎺','🎻','🪕','🎼','🦊','🐼','🐱','🐶','🦁','🐸','🦄','🐙','👑','🌟','🔥','😎','🤖'];
function myAvatar() {
  const u = load('cn.user', null), v = load('cn.avatar', '');
  if (v === 'google' && u && u.photo) return { e: '💿', p: u.photo };
  return { e: AVATARS.includes(v) ? v : '💿', p: '' };
}
function avatarEl(a, cls) {
  const el = make('span', 'avatar' + (cls ? ' ' + cls : ''));
  a = a || {};
  if (a.p) { const im = document.createElement('img'); im.src = a.p; im.alt = ''; im.referrerPolicy = 'no-referrer';
    im.onerror = () => { el.textContent = a.e || '💿'; }; el.append(im); }
  else el.textContent = a.e || '💿';
  return el;
}
function avatarPicker(onPick) {
  const u = load('cn.user', null), cur = load('cn.avatar', '') || '💿', grid = make('div', 'avgrid');
  const opts = (u && u.photo ? ['google'] : []).concat(AVATARS);
  grid.append(...opts.map(v => {
    const b = make('button', '');
    if (v === 'google') { const im = document.createElement('img'); im.src = u.photo; im.alt = 'Google'; im.referrerPolicy = 'no-referrer'; b.append(im); }
    else b.textContent = v;
    b.setAttribute('aria-pressed', v === cur || (v === '💿' && !AVATARS.includes(cur) && cur !== 'google'));
    b.onclick = () => { save('cn.avatar', v); renderHome(); onPick(); };
    return b;
  }));
  return grid;
}
"""
i = s.rfind('</script>'); s = s[:i] + JS + s[i:]

# Ana ekran düğmesi
rep("""  $('#profile').textContent = `${load('cn.user', null) ? '🟢' : '👤'} ${load('cn.name', '') || tx('Adını yaz')} ✏️`;""",
    """  $('#profile').replaceChildren(avatarEl(myAvatar(), load('cn.user', null) ? 'on' : ''), document.createTextNode(`${load('cn.name', '') || tx('Adını yaz')} ✏️`));""")

# Girişte fotoğrafı sakla, avatar seçilmemişse Google fotoğrafı olsun
rep("""gname: j.displayName || res.name || '', refreshToken: j.refreshToken });""",
    """gname: j.displayName || res.name || '', photo: j.photoUrl || res.photo || '', refreshToken: j.refreshToken });
      if ((j.photoUrl || res.photo) && !load('cn.avatar', '')) save('cn.avatar', 'google');""")

# Profil penceresi: avatar seçici
rep("""  nodes.push(make('h3', '', '✏️ ' + tx('Oyundaki adın')), name, make('h3', '', 'Google'));""",
    """  nodes.push(avatarEl(myAvatar(), 'big'), make('h3', '', '🎭 ' + tx('Avatarın')), avatarPicker(() => { keep(); showProfile(); }),
    make('h3', '', '✏️ ' + tx('Oyundaki adın')), name, make('h3', '', 'Google'));""")

# Düello: avatarı odaya gönder
rep("""const me = () => ({ name: load('cn.name', tx('Oyuncu')), found: 0,""",
    """const me = () => ({ name: load('cn.name', tx('Oyuncu')), av: myAvatar().e, ph: myAvatar().p, found: 0,""")
rep("""(r.done ? '✓ ' : '') + (r.name || tx('rakip')).slice(0, 10);""",
    """(r.done ? '✓ ' : '') + (r.av && !r.ph ? r.av + ' ' : '') + (r.name || tx('rakip')).slice(0, 10);""")
rep("""  box.append(cell('me', load('cn.name', tx('Sen')), g), cell('', r.name || tx('Rakip'), r));""",
    """  const c1 = cell('me', load('cn.name', tx('Sen')), g), c2 = cell('', r.name || tx('Rakip'), r);
  c1.prepend(avatarEl(myAvatar())); c2.prepend(avatarEl({ e: r.av, p: r.ph }));
  box.append(c1, c2);""")

# Çeviriler
TR = {'en': 'Your avatar', 'de': 'Dein Avatar', 'es': 'Tu avatar', 'ru': 'Твой аватар', 'ar': 'صورتك الرمزية'}
add = "\nfor (const [k, v] of Object.entries(%s)) if (I18N[k]) I18N[k]['Avatarın'] = v;\n" % __import__('json').dumps(TR, ensure_ascii=False)
rep("\nfunction tx(s, v) {", add + "function tx(s, v) {")
open(p, 'w', encoding='utf-8').write(s); print('ok')
