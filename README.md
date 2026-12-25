# DÜŞME HA! — V5 Online Web
Telefon tarayıcısında çalışan ayrı web sürümü. V4 Godot LAN sürümüne dokunulmadı.
Kule Canvas üzerinde perspektifli 3B olarak çizilir. Denge, düzeye ve komşu bloklara bağlı olasılıkla simüle edilir; Godot/Jolt fizik motoru kullanılmaz.
## GitHub ve Render
ZIP'i çıkart. İçindeki tüm dosyaları aynı GitHub deposunun ana dizinine yükle (alt klasör yok).
Render'da Node Web Service veya render.yaml Blueprint seç. Ücretsiz plan varsa onu seç.
Build Command: npm install
Start Command: npm start
Health Check Path: /health
Render'ın yayınladığı HTTPS adresini arkadaşına gönder. Oda oluştur, arkadaşın aynı adresi açıp kodu girsin. En az iki, en fazla dört oyuncu desteklenir.
Ücretsiz sunucu uykuya geçebilir ve ilk bağlantı gecikebilir. Odalar bellekte tutulur, sunucu yeniden başlatılırsa silinir. Canlı Render ve iOS testi henüz yapılmadı.
## Yerel çalıştırma
Node.js 20+ ile npm start. Varsayılan port 3000. Dış paket gerektirmez.
