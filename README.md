# Persona Steam Tema (P3R / P4G / P5R)

Windows Steam istemcisi için **Persona 3 Reload (`mavi`)**, **Persona 4 Golden (`sari`)** ve **Persona 5 Royal (`kirmizi`)** kostümlü, canlı arayüz teması.

**Steam'in hiçbir dosyasına dokunmaz.** Ek Python paketi istemez; yalnızca Python standart kütüphanesiyle çalışır.

## Özellikler
- **Üç kostüm:** Mavi (Persona 3 Reload), Sarı (Persona 4 Golden), Kırmızı (Persona 5 Royal) — Steam içinden tek düğmeyle değişir.
- **Canlı sayfa tespiti:** Steam güncellemesinde değişen rastgele CSS sınıf adlarına bağlı kalmadan kütüphane, oyun listesi ve üst menüyü canlı tanır.
- **Tarot & Social Link sahnesi:** Her kostümün kendi tarot kartları, karakter portreleri ve oyundan birebir replikleri.
- **Geçiş animasyonları & ses efektleri:** Oyunlar arası geçiş efektleri, tıklama/hover sesleri, arka plan paralaksı.
- **Yerel güvenlik bekçisi:** Steam'in yerel geliştirici kapısı (`127.0.0.1`) rastgele bir portta açılır; dışarıdan ya da başka bir uygulamadan bağlantı görülürse Steam'i otomatik kapatır.
- **Tek tıkla geri alma:** İstediğin zaman tek tıkla her şeyi sıfır izle eski haline döndürebilirsin.
- **Otomatik güncelleme kontrolü:** `BASLAT.bat` içinden GitHub'daki yeni değişiklikleri kontrol edip kişisel ayarlarını (`bag.json`, `secili.txt`, `ses.txt`) bozmadan güncelleyebilirsin.

## Gereksinimler
- Windows 10 / 11
- [Python 3.10+](https://www.python.org/downloads/) (`Add python.exe to PATH` işaretli)
- Steam (konumu Windows Kayıt Defteri'nden otomatik tespit edilir)

## Kullanım
1. Depoyu indir (`Code → Download ZIP` ya da `git clone https://github.com/lantimos/persona-steam-tema.git`).
2. **`BASLAT.bat`** dosyasına çift tıkla:
   - **`[1] Temayı Başlat (Geçici)`**: Siyah pencere açıkken tema aktif olur; kapatınca Steam eski haline döner.
   - **`[2] Kalıcı Kur`**: Windows başlangıcına sessiz nöbetçi + masaüstüne `Steam Temali` ve `Steam Temasiz` kısayollarını ekler.
   - **`[3] Steam'i Temasız Aç`**: CS2 gibi anti-cheat korumalı oyunlara girmeden önce Steam'i tamamen saf açar.
   - **`[4] Her Şeyi Geri Al`**: Başlangıç kaydını, kısayolları ve nöbetçiyi kaldırır (`KALICIYI_GERI_AL.bat` da aynı işi yapar).
   - **`[5] Güncelleme Kontrol Et`**: GitHub'daki son değişiklikleri kontrol eder ve istersen otomatik çeker.

## Kendi Kostümünü Ekleme
`temalar/` içinde yeni bir klasör açıp içine `ana.jpg` (1920×1080+) koyman yeterli; renk paleti resimden otomatik çıkarılır. İsteğe bağlı olarak `oyun.jpg`, `sol.jpg`, `oyna.png` ve `ayar.json` ekleyebilirsin.

## Uyarılar
- Anti-cheat korumalı rekabetçi oyunlara (ör. CS2) girmeden önce Steam'i kapatıp **`Steam Temasiz`** kısayolundan veya `BASLAT.bat → [3]` ile normal açman önerilir.
- Mağaza ve Topluluk web sayfalarına dokunulmaz; yalnızca yerel kütüphane ve arkadaş/sohbet pencereleri temalanır.
