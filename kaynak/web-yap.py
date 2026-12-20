import sys, re
src, dst = sys.argv[1], sys.argv[2]
h = open(src, encoding='utf-8').read()
head_add = '''<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<link rel="apple-touch-icon" href="icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Çift Nağme">
<meta name="theme-color" content="#f2e8d3">'''
old_vp = '<meta name="viewport" content="width=device-width, initial-scale=1">'
assert h.count(old_vp) == 1
h = h.replace(old_vp, head_add)
shim = r'''<script>
/* iPhone/web: Android köprüsü yoksa Deezer'a JSONP ile, paylaşıma Web Share ile gider */
if (!window.Nagme) window.Nagme = {
  get(id, url) {
    if (!url.startsWith('https://api.deezer.com/')) { setTimeout(() => window.onHttp(id, false), 0); return; }
    const cb = '__dz' + id + '_' + Date.now(), s = document.createElement('script');
    const done = () => { delete window[cb]; s.remove(); };
    window[cb] = data => { done(); window.onHttp(id, true, JSON.stringify(data)); };
    s.onerror = () => { done(); window.onHttp(id, false); };
    s.src = url + (url.includes('?') ? '&' : '?') + 'output=jsonp&callback=' + cb;
    document.head.appendChild(s);
  },
  share(text) {
    if (navigator.share) navigator.share({ text }).catch(() => {});
    else window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  }
};
</script>
'''
unlock = r'''
<script>
/* iOS sesi ancak dokunuşla açar: ilk dokunuşta çalar kilidini aç */
(() => {
  const silent = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  const unlock = () => {
    document.removeEventListener('pointerdown', unlock, true);
    document.removeEventListener('touchend', unlock, true);
    if (player.src) return;
    player.src = silent;
    player.play().then(() => { if (player.src === silent) player.pause(); }).catch(() => {});
  };
  document.addEventListener('pointerdown', unlock, true);
  document.addEventListener('touchend', unlock, true);
})();
</script>
'''
i = h.index('<script>\nconst $ =')
h = h[:i] + shim + h[i:]
j = h.rindex('</script>') + len('</script>')
h = h[:j] + unlock + h[j:]
open(dst, 'w', encoding='utf-8').write(h)
