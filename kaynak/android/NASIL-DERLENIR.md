# Çift Nağme derleme notu (1.2)
- Oyun kodu: index.html (APK içinde assets/index.html). classes.dex/resources.arsc eski 1.1 APK'dan aynen alındı.
- Adımlar: 1.1/1.2 APK'yı aç, assets/index.html'i değiştir, META-INF'i sil, resources.arsc'ı sıkıştırmadan zip'le, zipalign -p 4, apksigner sign --ks nagme.jks (şifre ve alias repoda değil; anahtar dosyası sende).
- 1.2'den itibaren imza anahtarı bu nagme.jks. 1.1'in anahtarı kayboldu (1.1 → 1.2 geçişinde eskisi kaldırılmalı).
- Düello sunucusu: index.html içinde DB_DEFAULT (boşsa oyun adresi ekrandan sorar).
- 1.5: MainActivity.java yeniden yazıldı (share köprüsü eklendi). Derleme: apt install android-sdk-platform-23 dalvik-exchange; javac --release 8 -cp /usr/lib/android-sdk/platforms/android-23/android.jar; dalvik-exchange --dex --min-sdk-version=23 --output=classes.dex classes; classes.dex'i APK'da değiştir.
- Sürüm: AndroidManifest (binary) içinde versionCode ve versionName '1.x' (UTF-16) baytları değiştirilerek artırılıyor.
