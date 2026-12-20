# Çift Nağme 🎶

Müzik ve ses eşleştirme oyunu. Bu repo oyunun tek ana kaynağı.

Oyna (iPhone/web): https://always-mu.github.io/cift-nagme/

## Klasörler
- `index.html`, `fonts/`, `icon.png`: web sürümü (GitHub Pages kökten yayınlar).
- `kaynak/android/index.html`: Android APK'nın `assets/index.html` dosyası (asıl kaynak). Web sürümü bundan üretilir:
  `python3 kaynak/web-yap.py kaynak/android/index.html index.html`
- `kaynak/android/MainActivity.java`, `NASIL-DERLENIR.md`: eski (1.x) WebView kabuğu ve derleme notu. 2.x Gradle projesi geliştiricinin bilgisayarında.
- `kaynak/android-res/`: uygulama ikonları (mipmap-*).
- `kaynak/yamalar/`: özellikleri ekleyen betikler ve modüller (ses, tema, avatar, 🔊 Sesler kategorileri).

İmza anahtarı (`.jks`) ve şifreler bilerek repoda yok.
