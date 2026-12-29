# Persona + JoJo Steam Tema

[English](README.md) | **Türkçe**

Windows Steam istemcisi için **Persona (`P3R` / `P4G` / `P5R`)** ve **JoJo's Bizarre Adventure (`Part 2` / `Part 5` / `Part 7`)** kostümlü, sesli ve hareketli arayüz teması.

**Steam'in hiçbir dosyasına dokunmaz.** Ek Python paketi istemez; yalnızca Python standart kütüphanesiyle çalışır.

## Özellikler
- **6 kostüm, 2 varyasyon:** Steam içinden tek tıkla **Persona** (`Makoto` / `Yu` / `Joker`) ve **JoJo** (`Joseph` / `Giorno` / `Johnny`) arasında geçiş yapabilirsin.
- **Gerçek Rank Up sahneleri:** Her oyun oynama sürene göre 1'den 10'a (`Rank Max`) yükselir; Persona'da P3R/P4G/P5R'nin kendi Rank Up animasyonları oyununun adı ve kartıyla oynar, JoJo'da animeden eyecatch sahneleri ve karakter replikleri girer.
- **Tarot falı ("Ne oynasam?"):** Kartlar P3R ses efektleriyle karılır, kütüphanenden bir oyun seçer; karttaki karakter Japonca konuşur, İngilizce repliği ekranda çıkar.
- **Anlık oyuncu sayısı:** Oyun sayfasında oynama sürenin yanında o an kaç kişinin oynadığını gösterir.
- **Karanlık Saat:** Makoto kostümünde gece yarısı P3R'nin Karanlık Saat geçişi oynar, Steam bir saat yeşil kalır. Sağ üstteki tarihe tıklayıp önceden görebilirsin.
- **Türkçe ve İngilizce:** Steam'in dili Türkçeyse Türkçe, değilse İngilizce açılır. Elle seçmek için klasöre içinde `tr` ya da `en` yazan bir `dil.txt` koy.
- **6 kanallı ses ayar paneli:** Sağ alttaki `Ses ayarı` düğmesiyle Hepsi, Tıklama, Geçişler, Oyna tuşu, Karakterler ve Fal/Rank Up seviyelerini ayrı ayrı ayarlayabilir veya tamamen kapatabilirsin.
- **Canlı sayfa tespiti & akıcı geçişler:** Steam güncellemesinde değişen rastgele CSS sınıf adlarına bağlı kalmadan arayüzü tanır; kostüm/varyasyon geçişleri önceden hazır tutulduğu için takılmadan değişir.
- **Yerel güvenlik bekçisi:** Steam'in yerel geliştirici kapısı (`127.0.0.1`) rastgele bir portta açılır; dışarıdan ya da başka bir uygulamadan bağlantı görülürse Steam'i otomatik kapatır.
- **Tek tıkla geri alma & güncelleme kontrolü:** `BASLAT.bat` içinden tek tıkla her şeyi sıfır izle kaldırabilir veya kişisel kayıtlarını bozmadan GitHub'dan güncelleyebilirsin.

## Gereksinimler
- Windows 10 / 11
- [Python 3.10+](https://www.python.org/downloads/) (`Add python.exe to PATH` işaretli)
- Steam (konumu Windows Kayıt Defteri'nden otomatik tespit edilir)

## Kullanım
1. Depoyu indir (`Code → Download ZIP` ya da `git clone https://github.com/lantimos/persona-steam-tema.git`).
2. ZIP indirdiysen klasöre ayıkla ve **`BASLAT.bat`** dosyasına çift tıkla:
   - **`[1] Temayı Başlat (Geçici)`**: Siyah pencere açıkken tema aktif olur; kapatınca Steam eski haline döner.
   - **`[2] Kalıcı Kur`**: Windows başlangıcına sessiz nöbetçi + masaüstüne `Steam Temali` ve `Steam Temasiz` kısayollarını ekler.
   - **`[3] Steam'i Temasız Aç`**: CS2 gibi anti-cheat korumalı oyunlara girmeden önce Steam'i tamamen saf açar.
   - **`[4] Her Şeyi Geri Al`**: Başlangıç kaydını, kısayolları ve nöbetçiyi kaldırır (`KALICIYI_GERI_AL.bat` da aynı işi yapar).
   - **`[5] Güncelleme Kontrol Et`**: GitHub'daki son değişiklikleri kontrol eder ve istersen kişisel kayıtlarını koruyarak çeker.
   - **`[6] Tanı / Debug Raporu`**: Sorun yaşarsan Python, Steam ve son kayıt bilgilerini özetler.

## Kendi Kostümünü Ekleme
`temalar/` içinde yeni bir klasör açıp içine `ana.jpg` (1920×1080+) koyman yeterli; renk paleti resimden otomatik çıkarılır. İsteğe bağlı olarak `oyun.jpg`, `sol.jpg`, `oyna.webp`, hareketli `.webm` klipleri, sesler ve `ayar.json` ekleyebilirsin.

## Uyarılar
- Anti-cheat korumalı rekabetçi oyunlara (ör. CS2) girmeden önce Steam'i kapatıp **`Steam Temasiz`** kısayolundan veya `BASLAT.bat → [3]` ile normal açman önerilir.
- Mağaza ve Topluluk web sayfalarına dokunulmaz; yalnızca yerel kütüphane ve arkadaş/sohbet pencereleri temalanır.
