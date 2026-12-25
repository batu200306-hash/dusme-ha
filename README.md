# DÜŞME HA! — V6 Fizik
V5 web sürümünün güncellemesi. V4 Godot ve V5 yedekleri değiştirilmedi.
## Yeni fizik
Rapier 3D (Apache-2.0) katı cisim fiziği, 9.81 birim/s² yer çekimi, blok kütlesi, sürtünme, çarpışmalar, açısal hareket ve fiziksel destek. Hamle sonucu artık rastgele belirlenmiyor. Fizik her hamlede hesaplanıp blokların pozisyon ve dönüşleri kare kare gösterilir. Kule hareketliyse ek süre boyunca simülasyon yapılır. Online oyunda sunucu hesaplar, aynı fizik karelerini bütün oyunculara yollar. Bu bir fizik simülasyonudur, gerçek ahşabın birebir ölçümü değildir.
## Güncelleme
Arşivin tüm dosyalarını mevcut GitHub deposunun **ana dizinine** yükle ve Commit changes'e bas. Render otomatik başlamazsa Manual Deploy → Deploy latest commit seç. Önceki oyun bağlantısı değişmez. Güncellenirken mevcut odalar kapanabilir.
Render build: npm install
Render start: npm start
Free ($0) compute seçeneğini değiştirme. Ücretsiz sunucu uyandırma ve fizik hesaplama gecikmesi olabilir.
## Yerel
Node 20+ ile npm install, npm start; http://localhost:3000.
Fizik motoru ve sunucu API'si yerel testte doğrulandı. Render ve iOS üzerinde son sürümün canlı testi henüz yapılmadı.
