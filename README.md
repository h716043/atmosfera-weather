# Atmosfer — Kapsamlı Hava Durumu & Meteoroloji İstasyonu

React 19, TypeScript, Vite, Tailwind CSS v4, Recharts ve Leaflet ile geliştirilmiş; hiçbir API anahtarı gerektirmeyen kapsamlı, PWA uyumlu meteoroloji web uygulaması.

## Öne Çıkan Modüller
- **Genel Bakış:** Güncel durum, animasyonlu gökyüzü arka planı, 24 saatlik şerit, açılabilir 14 günlük tahmin, rüzgâr pusulası, güneş yörüngesi, ay evresi, akıllı öneriler, günlük brifing + soru-cevap + **sesli okuma (TTS)** ve özelleştirilebilir sürükle-bırak kart düzeni.
- **Grafik Stüdyosu:** Kombine grafik, özet istatistik şeridi, `<Brush />` yakınlaştırma, yağış/rüzgâr gülü/basınç/bulut/radyasyon grafikleri, PNG/CSV/JSON dışa aktarım.
- **14 Gün × 24 Saat Isı Haritası:** Sıcaklık, yağış, rüzgâr ve UV matrisi + En İyi Zaman Bulucu.
- **Çoklu Model Kıyas:** ECMWF, GFS, ICON ve GEM modellerinin 5 günlük uyumu ve güven skoru.
- **Canlı Radar & Harita:** Animasyonlu RainViewer yağış radarı, canlı rüzgâr akış çizgileri, sıcaklık alanı, rüzgâr okları, **USGS M4.5+ deprem** ve **NASA EONET** doğa olayları katmanları.
- **Rota Planlayıcı:** OSRM sürüş rotası üzerinde her durağın varış saatindeki (ETA) hava durumu ve risk analizi.
- **Hava Kalitesi & Sağlık:** EU/US AQI, kirleticiler, polen, UV güvenli süre hesaplayıcısı ve yaşam tarzı skorları.
- **Astronomi & Tarihçe:** Alacakaranlık, altın/mavi saat, Ay evreleri, ERA5 geçmiş yıl karşılaştırması, **1940'a kadar Zaman Makinesi** ve **12 aylık iklim profili / en iyi seyahat ayları**.
- **Enerji (PV & Rüzgâr):** Gerçek güneş ışınımı ve 80m rüzgâr verisiyle kWh üretim, tasarruf ve önlenen CO₂ tahmini.
- **Deniz · Tarım · Uçuş:** Dalga/SST/Beaufort, toprak sıcaklığı & nemi / ET₀ / VPD / GDD, METAR brifingi / LCL bulut tabanı / CAPE / rüzgâr kesmesi.
- **Şehirler & Kıyas:** Çoklu şehir yönetimi, highlight rozetleri ve 2–4 şehir yan yana kıyaslama.
- **3 Tema, 6 Dil (RTL dahil), `Ctrl+K`, Zen Modu, PWA & Bildirim Zamanlayıcısı:** Canlı / Pro / Minimal temalar; `TR / EN / DE / FR / ES / AR`.

## Geliştirme

```bash
npm install
npm run dev
npm test
npm run build
```

## Veri Kaynakları
- Open-Meteo (Forecast, Air Quality, Marine, Archive ERA5, Multi-Model, Geocoding)
- RainViewer Public Radar API
- OSRM Driving Routing API
- USGS Earthquakes & NASA EONET
- Esri World Gray / Imagery & OpenStreetMap
