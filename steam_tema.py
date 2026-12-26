"""Steam'i temalı açar. Steam'in dosyalarına dokunmaz, ek paket istemez.
Steam'in kendi geliştirici girişini rastgele bir numarada, sadece bu bilgisayara açık açtırır."""
import base64, json, os, re, select, socket, struct, subprocess, sys, threading, time, urllib.request, datetime
BURASI = os.path.dirname(os.path.abspath(__file__)); WIN = os.name == 'nt'
GIZLI = {'creationflags': 0x08000000} if WIN else {}
gunluk = None
yazkilit = threading.Lock()
def soyle(*a, sessiz=False):
  with yazkilit:
    s = ' '.join(map(str, a)); sessiz or print(s, flush=True); gunluk and gunluk.write(f'{datetime.datetime.now():%H:%M:%S} {s}\n'); gunluk and gunluk.flush()

class Hat:
    """Bir Steam penceresine bağlantı (WebSocket). Yollamak her koldan serbest, okumak tek koldan."""
    def __init__(s, url, sabir=20):
        _, _, yer, yol = url.split('/', 3); h, p = yer.split(':'); s.k = socket.create_connection((h, int(p)), 8); s.k.settimeout(20); s.n = 0; s.t = b''; s.gelen = {}; s.beklenen = set(); s.nobet = None; s.kilit = threading.Lock()
        s.k.sendall((f'GET /{yol} HTTP/1.1\r\nHost: {yer}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {base64.b64encode(os.urandom(16)).decode()}\r\nSec-WebSocket-Version: 13\r\n\r\n').encode())
        while b'\r\n\r\n' not in s.t:
            d = s.k.recv(4096)
            if not d: raise ConnectionError('el sıkışma yarım kaldı')
            s.t += d
        bas, s.t = s.t.split(b'\r\n\r\n', 1)
        if b' 101 ' not in bas.split(b'\r\n')[0]: raise ConnectionError('pencere bağlantıyı kabul etmedi')
        s.k.settimeout(sabir)
    def _al(s, n):
        while len(s.t) < n:
            d = s.k.recv(1 << 16)
            if not d: raise ConnectionError('pencere kapandı')
            s.t += d
        r, s.t = s.t[:n], s.t[n:]; return r
    def _yolla(s, op, d):
        n = len(d); b = bytes([0x80 | op]) + (bytes([0x80 | n]) if n < 126 else b'\xfe' + struct.pack('>H', n) if n < 65536 else b'\xff' + struct.pack('>Q', n))
        m = os.urandom(4); uz = (m * (n // 4 + 1))[:n]; x = (int.from_bytes(d, 'big') ^ int.from_bytes(uz, 'big')).to_bytes(n, 'big') if n else b''
        s.k.sendall(b + m + x)
    def _mesaj(s):
        tum = b''
        while True:
            a, b = s._al(2); n = b & 127
            if n == 126: n = struct.unpack('>H', s._al(2))[0]
            elif n == 127: n = struct.unpack('>Q', s._al(8))[0]
            d = s._al(n); op = a & 15
            if op == 9: s._yolla(10, d); continue
            if op == 8: raise ConnectionError('pencere kapandı')
            if op == 10: continue
            tum += d
            if a & 128: return json.loads(tum)
    def gonder(s, komut, bekle=False, **k):
        with s.kilit:
            s.n += 1; n = s.n
            if bekle: s.beklenen.add(n)
            s._yolla(1, json.dumps({'id': n, 'method': komut, 'params': k}).encode()); return n
    def yolla_js(s, kod): s.gonder('Runtime.evaluate', expression=kod)       # cevabını beklemez
    def _sakla(s, c):
        if c.get('id') in s.beklenen: s.beklenen.discard(c['id']); s.gelen[c['id']] = c
    def al(s, n):
        while n not in s.gelen: s._sakla(s._mesaj())
        c = s.gelen.pop(n)
        if 'error' in c: raise RuntimeError(c['error'].get('message'))
        return c['result']
    def sor(s, komut, **k): return s.al(s.gonder(komut, True, **k))
    def kulak(s):
        """Pencerede bir şey olunca anında cevap verecek bir soru bırakır."""
        s.nobet = s.gonder('Runtime.evaluate', True, expression='window.__zx?__zx.bekle():null', returnByValue=True, awaitPromise=True)
    def olay(s, sure):
        """Kulağa haber gelene kadar en çok `sure` saniye bekler."""
        son = time.time() + sure
        while s.nobet not in s.gelen:
            kalan = son - time.time()
            if not s.t and (kalan <= 0 or not select.select([s.k], [], [], kalan)[0]): return None
            s._sakla(s._mesaj())
        r = s.al(s.nobet)['result'].get('value'); return r or {'bitti': 1}
    def js(s, kod, bekle=False):
        r = s.sor('Runtime.evaluate', expression=kod, returnByValue=True, awaitPromise=bekle)
        if 'exceptionDetails' in r: raise RuntimeError(r['exceptionDetails'].get('exception', {}).get('description', 'js hatası')[:300])
        return r['result'].get('value')
    def kapat(s):
        try: s.k.close()
        except OSError: pass

def oku(yol, ikili=False):
    with open(yol, 'rb' if ikili else 'r', **({} if ikili else {'encoding': 'utf-8-sig'})) as f: return f.read()
def resim(kl, ad):
    for u in ('.jpg', '.jpeg', '.png', '.webp'):
        y = os.path.join(kl, ad + u)
        if os.path.exists(y): return oku(y, True)
TURLER = {'ana': 'resim', 'oyun': 'resim', 'sol': 'resim', 'oyna': 'resim', 'gecis': 'resim', 'gece': 'resim', 'oyunv': 'oyun.webm', 'anav': 'ana.webm', 'solv': 'sol.webm', 'sis': 'sis.webm', 'ozelv': 'ozel.webm', 'kostum': 'kostum.webm', 'oynav': 'oyna.webm', 'ses_hover': 'ses_hover.wav', 'ses_tik': 'ses_tik.wav', 'ses_oyna': 'ses_oyna.wav', 'ses_kostum': 'ses_kostum.wav', 'ses_bag': 'ses_bag.wav'}
MIME = {'.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.webm': 'video/webm', '.wav': 'audio/wav'}
def ekler(kl):
    """Sayısı değişen resimler: sol_1, sol_2... ve takvim klasöründeki parçalar."""
    l = {os.path.splitext(f)[0]: f for f in sorted(os.listdir(kl)) if re.fullmatch(r'sol_\d+\.(jpg|jpeg|png|webp)', f)}; t = os.path.join(kl, 'takvim')
    l.update({'gecisv_' + f[6:-5]: f for f in os.listdir(kl) if re.fullmatch(r'gecis_\d+\.webm', f)})
    if os.path.isdir(t): l.update({'tk_' + os.path.splitext(f)[0]: os.path.join('takvim', f) for f in os.listdir(t) if os.path.splitext(f)[1] in MIME})
    return l
def varlik(kl, tur):
    if tur not in TURLER:
        y = os.path.join(kl, ekler(kl)[tur]); return oku(y, True), MIME[os.path.splitext(y)[1]]
    ne = TURLER[tur]; adaylar = [tur + u for u in ('.jpg', '.jpeg', '.png', '.webp')] if ne == 'resim' else [ne]
    for a in adaylar:
        y = os.path.join(kl, a)
        if os.path.exists(y): return oku(y, True), MIME[os.path.splitext(a)[1]]
def kostumler():
    kok = os.path.join(BURASI, 'temalar'); l = []
    for ad in sorted(os.listdir(kok)):
        kl = os.path.join(kok, ad)
        if not os.path.isdir(kl) or not resim(kl, 'ana'): continue
        ay = os.path.join(kl, 'ayar.json'); b = {}
        if os.path.exists(ay):
            try: b = json.loads(oku(ay))
            except ValueError as e: soyle(f'{ad}/ayar.json bozuk, resimdeki renkleri kullanıyorum: {e}')
        l.append((ad, b, kl))
    return sorted(l, key=lambda x: x[1].get('sira', 99))

def ses_ayari():
    y = os.path.join(BURASI, 'ses.txt'); return 0 if os.path.exists(y) and oku(y).strip() == '0' else 1
def bag_oku():
    """Oyunların son görülen seviyesi. Silersen kayıt baştan başlar."""
    try: b = json.loads(oku(os.path.join(BURASI, 'bag.json')))
    except (OSError, ValueError): return {}
    return b if isinstance(b, dict) else {}
def bag_yaz(b):
    y = os.path.join(BURASI, 'bag.json'); g = y + '.yeni'
    with open(g, 'w', encoding='utf8') as f: json.dump(b, f, ensure_ascii=False)
    os.replace(g, y)
def giydir(hat, secili, ana):
    d = hat.js(oku(os.path.join(BURASI, 'tema.js')))
    if d != 'yuklendi': return d
    buyuk = hat.js('innerWidth>=700&&innerHeight>=420')
    for ad, bilgi, res in kostumler():
        for t in [*TURLER, *(ekler(res) if ana and buyuk else ())]:
            # film ve sesler sadece ana pencereye gider; menülere hiçbir şey, sohbete yalnızca resim
            if (not buyuk and (t != 'ana' or bilgi.get('renk'))) or (not ana and t not in ('ana', 'oyun', 'sol')): continue
            v = varlik(res, t)
            if not v: continue
            m = base64.b64encode(v[0]).decode()
            for i in range(0, len(m), 400_000): hat.js(f'__zx.parca({json.dumps(ad)},"{t}","{m[i:i+400_000]}","{v[1]}")')
        hat.js(f'__zx.ekle({json.dumps(ad)},{json.dumps(bilgi)})', True)
    fal = os.path.join(BURASI, 'tarot')
    if ana and buyuk and os.path.isdir(fal):
        kisi = os.path.join(fal, 'kisi'); l = [(('ses' if f.endswith('.wav') else os.path.splitext(f)[0]), os.path.join(fal, f)) for f in sorted(os.listdir(fal))]
        for tur, kok in (('kisi', kisi), ('kart', os.path.join(fal, 'kart'))):        # tarot/kisi/<tema>/07.webp, tarot/kart/<tema>/07.webp ve arka.webp
            for tema in (sorted(os.listdir(kok)) if os.path.isdir(kok) else ()):
                if os.path.isdir(os.path.join(kok, tema)): l += [(f'{tur}_{tema}_{int(m[1]) if m[1].isdigit() else m[1]}', os.path.join(kok, tema, f)) for f in sorted(os.listdir(os.path.join(kok, tema))) if (m := re.match(r'(\d+|arka)', f))]
        try: laf = json.loads(oku(os.path.join(fal, 'laflar.json'))); hat.js(f'__zx.parca("ortak","laflar","{base64.b64encode(json.dumps(laf).encode()).decode()}","")') if isinstance(laf, dict) else None
        except OSError: pass
        except ValueError as e: soyle('tarot/laflar.json bozuk, atlıyorum:', e)
        for ad, y in l:
            u = os.path.splitext(y)[1].lower()
            if u not in MIME or os.path.getsize(y) > 8_000_000: continue
            m = base64.b64encode(oku(y, True)).decode()
            for i in range(0, len(m), 400_000): hat.js(f'__zx.parca("ortak",{json.dumps(ad)},"{m[i:i+400_000]}","{MIME[u]}")')
        hat.js('__zx.ortak()')
    for u in ('font.ttf', 'font.otf', 'font.woff2'):
        y = os.path.join(BURASI, u)
        if os.path.exists(y):
            try: hat.js(f'__zx.font("{base64.b64encode(oku(y, True)).decode()}")', True)
            except RuntimeError as e: soyle('yazı tipi yüklenmedi:', e)
            break
    if ana: hat.js(f'__zx.baglar({json.dumps(bag_oku())})')
    return hat.js(f'__zx.basla({json.dumps(secili)},{json.dumps(ana)},{ses_ayari()})')

# ---- Windows tarafı
def calistir(*a): return subprocess.run(a, capture_output=True, text=True, errors='replace', **GIZLI).stdout
def steam_yolu():
    import winreg
    with winreg.OpenKey(winreg.HKEY_CURRENT_USER, r'Software\Valve\Steam') as k: return os.path.normpath(winreg.QueryValueEx(k, 'SteamExe')[0])
def acik_mi(): return 'steam.exe' in calistir('tasklist', '/FI', 'IMAGENAME eq steam.exe', '/NH').lower()
def bos_port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p
def baglar(cikti, port):
    """netstat satırlarından: dışarı açık mı, bizden başka bağlanan var mı."""
    disari = False; pidler = set()
    for l in cikti.splitlines():
        p = l.split()
        if len(p) < 5 or p[0] != 'TCP' or not p[-1].isdigit(): continue
        yerel, uzak, pid = p[1], p[2], int(p[-1])
        if yerel.endswith(f':{port}') and uzak.endswith(':0') and not yerel.startswith(('127.', '[::1]')): disari = True
        if uzak.endswith(f':{port}') and uzak.startswith(('127.', '[::1]')) and pid: pidler.add(pid)
    return disari, pidler
def program_adi(pid):
    c = calistir('tasklist', '/FI', f'PID eq {pid}', '/NH', '/FO', 'CSV').strip(); return c.split('","')[0].strip('"') if c.startswith('"') else '?'
def birak_yaz():
    """Nöbetçiye haber: bu açılışta temayı geri getirme."""
    import winreg
    try:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, r'Software\Valve\Steam\ActiveProcess') as k, open(os.path.join(BURASI, 'birak.txt'), 'w') as f: f.write(str(winreg.QueryValueEx(k, 'pid')[0]))
    except OSError: pass
def tut():
    """Tema çalıştığı sürece bir dosyayı tutar, nöbetçi buna bakıp araya girmez."""
    import msvcrt
    f = open(os.path.join(BURASI, 'calisan.kilit'), 'a+')
    for _ in range(20):
        try: f.seek(0); msvcrt.locking(f.fileno(), msvcrt.LK_NBLCK, 1); return f
        except OSError: time.sleep(.25)
    return f
def tus():
    if not WIN or SESSIZ: return ''
    import msvcrt
    return msvcrt.getwch().lower() if msvcrt.kbhit() else ''

def pencereler(port):
    ac = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    with ac.open(f'http://127.0.0.1:{port}/json', timeout=4) as r: l = json.loads(r.read())
    return [t for t in l if t.get('type') == 'page' and t.get('webSocketDebuggerUrl')]
PIDLER = {}
def oyun_ici(url):
    """Oyunun içinde açılan Steam penceresi (overlay) mi? Adresinde oyunun pid'i yazar. Onlara hiç bağlanmıyoruz."""
    m = re.search(r'[?&]pid=([1-9]\d*)', url)
    if not m: return False
    p = int(m[1])
    if p not in PIDLER: PIDLER[p] = not program_adi(p).lower().startswith('steam')
    return PIDLER[p]
def uygun(t):
    # arka plandaki ana beyne ve internet sayfalarına (mağaza, topluluk) hiç bağlanmıyoruz
    return t['title'] != 'SharedJSContext' and t['url'].startswith('about:blank') and not oyun_ici(t['url'])

class Bekci(threading.Thread):
    """Kapıyı ve RAM'i ayrı kolda izler, temayı bekletmez."""
    def __init__(s, port): super().__init__(daemon=True); s.port = port; s.alarm = None; s.dur = False; s.ram = 0
    def run(s):
        son = 0
        while not s.dur and not s.alarm:
            disari, pidler = baglar(calistir('netstat', '-ano', '-p', 'TCP'), s.port); y = pidler - {os.getpid()}
            if disari: s.alarm = 'Kapı dışarıya açık çıktı'
            elif y: s.alarm = 'Kapıya bizden başka biri bağlandı: ' + ', '.join(f'{program_adi(p)} ({p})' for p in y)
            if time.time() - son > 20: son = time.time(); s.ram = steam_ram()
            time.sleep(1)
def steam_ram():
    t = 0
    for ad in ('steam.exe', 'steamwebhelper.exe'):
        for l in calistir('tasklist', '/FI', f'IMAGENAME eq {ad}', '/NH', '/FO', 'CSV').splitlines():
            if l.startswith('"'): t += int(''.join(c for c in l.split('","')[-1] if c.isdigit()) or 0)
    return round(t / 1024)

HATA = (OSError, RuntimeError, ValueError)
class Pencere(threading.Thread):
    """Her Steam penceresinin kendi kolu var: biri donarsa ötekiler etkilenmez."""
    def __init__(s, ofis, x): super().__init__(daemon=True); s.o = ofis; s.x = x; s.ad = x['title']; s.ana = s.ad == 'Steam'; s.h = None; s.hazir = False; s.dur = False; s.kotu = 0
    def kes(s):
        s.hazir = False
        if s.h:
            try: s.h.k.shutdown(socket.SHUT_RDWR)      # bekleyen kolu uyandırır
            except OSError: pass
            s.h.kapat()
    def run(s):
        while not s.dur and s.kotu < 6:
            try: s.calis()
            except HATA as e:
                if not s.dur and not s.o.dur:
                    if s.hazir is None: s.kotu += 1; soyle('pencere atlandı:', s.ad[:40], str(e)[:120])
            s.hazir = False
            if s.h: s.h.kapat()
            time.sleep(.6)
    def calis(s):
        o = s.o; surum = o.surum; s.hazir = None
        s.h = h = Hat(s.x['webSocketDebuggerUrl'], 3600)       # donmuş pencere uyanınca cevap verir, sabırla bekle
        if h.js('document.readyState') != 'complete' or not h.js('document.body&&document.body.children.length&&document.styleSheets.length'): s.hazir = False; return
        d = giydir(h, o.secili, s.ana); s.hazir = True
        if s.ana: soyle('[Steam]', d); s.boyalari_cek()
        h.kulak(); giyen = o.secili; son = time.time(); cop = True; verilen = None
        while not s.dur and o.surum == surum:
            if giyen != o.secili: giyen = o.secili; h.yolla_js(f'window.__zx&&__zx.giy({json.dumps(giyen)})')
            if s.ana and o.hava is not verilen: verilen = o.hava; h.yolla_js(f'window.__zx&&__zx.hava({json.dumps(verilen)})')
            e = h.olay(1)
            if e:
                if e.get('bitti'): return                      # pencere yenilenmiş, baştan giydir
                h.kulak()
                if e.get('ses') is not None: open(os.path.join(BURASI, 'ses.txt'), 'w', encoding='utf8').write(str(e['ses']))
                if e.get('bag'): bag_yaz({**bag_oku(), **e['bag']})
                if e.get('ad') and e['ad'] != o.secili: giyen = e['ad']; o.sec(e['ad'], s)
                if e.get('s') is not None: h.yolla_js(f'window.__zx&&__zx.giydir({json.dumps(o.boya(e["kostum"], e["s"]))},{json.dumps(e["kostum"])})')
            if time.time() - son > 5:
                son = time.time()
                if h.js('window.__zx?__zx.nabiz():null') is None: return
                if s.ana: s.bak()
                if cop: cop = False; h.sor('HeapProfiler.collectGarbage')      # hazırlıktan kalan çöpü attır
    def boyalari_cek(s):
        """Ana pencereden her kostümün boyalı kurallarını alır; menüler sonra bunu kullanır."""
        n = s.h.js('__zx.stil()'); yeni = {}
        for ad, _, _ in kostumler(): yeni[ad] = [(frozenset(c.split()), k) for c, k in json.loads(s.h.js(f'__zx.tumu({json.dumps(ad)})') or '[]')]
        s.o.boyalar = yeni; s.o.stil = n; s.o.boyahazir.set()
    def bak(s):
        o = s.o; du = json.loads(s.h.js('__zx.durum()')); ad = 'iskelet_oyun.json' if du['oyunSayfasi'] else 'iskelet.json'
        if s.h.js('__zx.stil()') != o.stil: s.boyalari_cek()
        if ad not in o.yazilan and du['sol']:
            o.yazilan.add(ad); open(os.path.join(BURASI, ad), 'w', encoding='utf8').write(s.h.js('__zx.iskelet()')); soyle('durum', json.dumps(du), 'kare hızı', s.h.js('__zx.kare()', True), sessiz=True)

def json_al(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'ters-kose-steam-temasi'}), timeout=15) as r: return json.loads(r.read())
def konum_bul():
    """Kabaca nerede olduğunu internet adresinden bulur. Yaklaşık 10 km'ye yuvarlar, diske ve kayda yazmaz."""
    for url in ('https://ipwho.is/?fields=success,latitude,longitude', 'https://free.freeipapi.com/api/json'):
        try:
            v = json_al(url)
            if v.get('success') is not False: return round(float(v['latitude']), 1), round(float(v['longitude']), 1)
        except (OSError, ValueError, KeyError, TypeError): continue
    raise OSError('konum bulunamadı')
class Hava(threading.Thread):
    """P4 göstergesi için hava durumu (veri: Open-Meteo.com, CC BY 4.0). Anahtar istemez.
    hava.json: {"acik": false} kapatır; {"enlem": 47.5, "boylam": 19.0} konumu elle sabitler."""
    def __init__(s, o): super().__init__(daemon=True); s.o = o
    def run(s):
        konum = None; bulundu = 0
        while not s.o.dur:
            try:
                y = os.path.join(BURASI, 'hava.json'); a = json.loads(oku(y)) if os.path.exists(y) else {}
                if a.get('acik') is False: s.o.hava = None; bekle = 60
                else:
                    if a.get('enlem') is not None and a.get('boylam') is not None: konum = (float(a['enlem']), float(a['boylam']))
                    elif not konum or time.time() - bulundu > 6 * 3600: konum = konum_bul(); bulundu = time.time()      # yolculukta kendi güncellensin
                    v = json_al(f'https://api.open-meteo.com/v1/forecast?latitude={konum[0]}&longitude={konum[1]}&current=temperature_2m,weather_code&daily=weather_code&timezone=auto&forecast_days=2')
                    s.o.hava = {'derece': float(v['current']['temperature_2m']), 'kod': int(v['current']['weather_code']), 'yarin': int(v['daily']['weather_code'][1])}; bekle = 1800; soyle('hava alındı', sessiz=True)
            except (OSError, ValueError, KeyError, IndexError, TypeError) as e: soyle('hava durumu alınamadı:', str(e)[:100], sessiz=True); bekle = 300
            for _ in range(bekle):
                if s.o.dur: return
                time.sleep(1)
class Ofis:
    def __init__(s, secili): s.hava = None; s.secili = secili; s.pencereler = {}; s.boyalar = {}; s.stil = 0; s.boyahazir = threading.Event(); s.surum = 0; s.dur = False; s.yazilan = set()
    def boya(s, ad, siniflar):
        s.boyahazir.wait(30); k = set(siniflar); return '\n'.join(q for c, q in s.boyalar.get(ad, []) if not c or not c.isdisjoint(k))
    def sec(s, ad, kimden):
        s.secili = ad; soyle('kostüm:', ad)
        for p in list(s.pencereler.values()):
            if p is not kimden and p.hazir:
                try: p.h.yolla_js(f'window.__zx&&__zx.giy({json.dumps(ad)})')
                except HATA: pass

def imza():
    l = {}
    for kok, _, ds in os.walk(BURASI):
        if '_gecici' in kok or '__pycache__' in kok: continue
        for f in ds:
            if f.endswith(('.js', '.py', '.jpg', '.jpeg', '.png', '.webp', '.webm', '.wav', '.ttf', '.otf', '.woff2')) and f != 'foto.png' or f in ('ayar.json', 'hava.json', 'laflar.json'):
                try: l[os.path.join(kok, f)] = os.stat(os.path.join(kok, f)).st_mtime_ns
                except OSError: pass
    return l
def acik_kapi():
    """Steam zaten bizim kapımızla açıldıysa numarasını bulur, kapatıp açmaya gerek kalmaz."""
    c = calistir('powershell', '-NoProfile', '-Command', "(Get-CimInstance Win32_Process -Filter \"name='steam.exe'\").CommandLine")
    m = re.search(r'-devtools-port\s+(\d+)', c)
    if m:
        try: pencereler(int(m[1])); return int(m[1])
        except (OSError, ValueError): pass
def otekileri_kapat():
    """Arkada kalmış eski bir kopya varsa kapatır: en son açılan kazanır."""
    c = calistir('powershell', '-NoProfile', '-Command', "Get-CimInstance Win32_Process -Filter \"name like 'py%'\" | ForEach-Object { \"$($_.ProcessId)|$($_.CommandLine)\" }"); n = 0
    for l in c.splitlines():
        pid, _, komut = l.partition('|')
        if 'steam_tema.py' in komut and '--kur' not in komut and pid.strip().isdigit() and int(pid) not in (os.getpid(), os.getppid()): calistir('taskkill', '/F', '/PID', pid.strip()); n += 1
    return n
def oyun_acik():
    import winreg
    try:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, r'Software\Valve\Steam') as k: return winreg.QueryValueEx(k, 'RunningAppID')[0]
    except OSError: return 0
YENIDEN = 42; KAPANDI = 43; SESSIZ = '--sessiz' in sys.argv
def uyar(m):
    if SESSIZ and WIN: import ctypes; ctypes.windll.user32.MessageBoxW(0, m, 'Ters Köşe, Steam teması', 0x40030)

def main():
    deneme = int(sys.argv[2]) if len(sys.argv) > 2 and sys.argv[1] == '--deneme' else 0
    exe = None; port = deneme
    if not deneme:
        exe = steam_yolu(); port = acik_mi() and acik_kapi()
        if port: soyle('Steam zaten temaya hazır açık, bağlanıyorum.')
        else:
            if acik_mi():
                if oyun_acik():
                    soyle('Steam temasız açık ve bir oyun çalışıyor görünüyor.')
                    if SESSIZ: return
                    if input('Steam\'i yine de kapatayım mı? (e/h): ').strip().lower() != 'e': return
                soyle('Steam kapatılıp temalı açılıyor...'); subprocess.Popen([exe, '-shutdown']); son = time.time() + 60
                while acik_mi() and time.time() < son: time.sleep(1)
                if acik_mi(): soyle('Steam kapanmadı. Elle kapatıp tekrar dene.'); return
                time.sleep(2)
            port = bos_port(); subprocess.Popen([exe, '-cef-enable-debugging', '-devtools-port', str(port), *(['-silent'] if '--arkada' in sys.argv else [])], cwd=os.path.dirname(exe)); soyle('Steam açılıyor, bekliyorum...')
    sf = os.path.join(BURASI, 'secili.txt'); adlar = [k[0] for k in kostumler()]
    if not adlar: soyle('temalar klasöründe "ana" resmi olan kostüm yok.'); return
    son_ad = oku(sf).strip() if os.path.exists(sf) else ''
    o = Ofis(son_ad if son_ad in adlar else adlar[0]); bekci = Bekci(port)
    if not deneme: bekci.start()
    Hava(o).start()
    baslangic = time.time(); cevap = 0; eski = imza(); degisim = 0; bekleyen = None; imzabak = 0; yazildi = son_ad; cik = 0
    try:
        while True:
            t = tus(); simdi = time.time()
            if t == 'q': soyle('Tema çıkarılıyor. Kapı Steam kapanana kadar açık kalır; işin bitince Steam\'i kapatıp aç.'); birak_yaz(); break
            if t == 'f':
                a = next((p for p in o.pencereler.values() if p.ana and p.hazir), None)
                if a:
                    try: h = Hat(a.x['webSocketDebuggerUrl'], 6); open(os.path.join(BURASI, 'foto.png'), 'wb').write(base64.b64decode(h.sor('Page.captureScreenshot', format='png')['data'])); h.kapat(); o.yazilan.clear(); soyle('foto.png kaydedildi')
                    except HATA as e: soyle('fotoğraf çekilemedi, Steam penceresi önde olsun:', e)
            if t == 'r': soyle(f'Steam toplam {steam_ram()} MB, temalı pencere {sum(bool(p.hazir) for p in o.pencereler.values())}')
            if bekci.alarm: soyle(f'!!! {bekci.alarm}. Steam\'i kapatıyorum.'); subprocess.Popen([exe, '-shutdown']); uyar(f'{bekci.alarm}.\n\nGüvenlik için Steam kapatıldı. Tanımadığın bir program görüyorsan Claude\'a sor.'); return
            if o.secili != yazildi: yazildi = o.secili; open(sf, 'w', encoding='utf8').write(yazildi)
            # dosya güncellendi mi: yazma bitsin diye 1,5 sn bekle, sonra kendini yenile
            if simdi - imzabak > 1:
                imzabak = simdi; y = imza()
                if y != eski:
                    if degisim and y == bekleyen and simdi - degisim > 1.5:
                        py = os.path.abspath(__file__); pydegisti = y.get(py) != eski.get(py); eski = y; degisim = 0
                        try:
                            if pydegisti: compile(oku(py), py, 'exec'); soyle('Program güncellendi, yeniden başlıyor. Steam açık kalıyor.'); cik = YENIDEN; return cik
                            soyle('Tema güncellendi, yenileniyor.'); o.surum += 1; o.yazilan.clear()
                        except SyntaxError as e: soyle('yeni program bozuk geldi, eskisiyle devam:', e)
                    elif not degisim or y != bekleyen: degisim = simdi; bekleyen = y
            try: liste = pencereler(port); cevap = simdi
            except (OSError, ValueError):
                if cevap and simdi - cevap > 12: soyle('Steam kapandı.'); return KAPANDI
                if not cevap and simdi - baslangic > 240: soyle('Steam 4 dakikada kapıyı açmadı, bırakıyorum.'); return
                time.sleep(1); continue
            canli = {x['id'] for x in liste}
            for i in [i for i in o.pencereler if i not in canli]: p = o.pencereler.pop(i); p.dur = True; p.kes()
            if any(x['title'] == 'Steam' and uygun(x) for x in liste):          # giriş ekranı açıkken hiçbir pencereye dokunma
                for x in liste:
                    if x['id'] not in o.pencereler and uygun(x) and 'Giriş Yap' not in x['title'] and 'Sign in' not in x['title']: o.pencereler[x['id']] = p = Pencere(o, x); p.start()
            time.sleep(.25)
    finally:
        o.dur = True; bekci.dur = True
        for p in o.pencereler.values():
            p.dur = True
            if p.hazir and cik != YENIDEN:
                try: p.h.yolla_js('window.__zx&&__zx.kapat()')
                except HATA: pass
        time.sleep(.4)
        for p in o.pencereler.values(): p.kes()

if __name__ == '__main__':
    if WIN and not SESSIZ: os.system('title Ters Kose - Steam temasi')
    print('TERS KÖŞE\n  f = fotoğraf çek (foto.png)\n  r = Steam kaç RAM yiyor\n  q = temayı çıkar, Steam açık kalsın\nBu pencere açık kaldığı sürece tema durur, güncelleme gelince kendi yenilenir.\n')
    n = otekileri_kapat() if WIN else 0
    tutulan = tut() if WIN else None
    gunluk = open(os.path.join(BURASI, 'kayit.txt'), 'a' if '--devam' in sys.argv else 'w', encoding='utf8')
    soyle(f'Başladı, sürüm 15, no {os.getpid()}' + (' (görünmez)' if SESSIZ else '') + (f', eski kopya kapatıldı: {n}' if n else ''), sessiz=not n)
    if WIN and not os.path.exists(os.path.join(BURASI, 'kurulum.json')):
        r = subprocess.run([sys.executable, os.path.join(BURASI, 'steam_nobetci.pyw'), '--kur'], capture_output=True, text=True, errors='replace', stdin=subprocess.DEVNULL, **GIZLI); soyle('Kalıcı kurulum yapıldı' if not r.returncode else 'Kalıcı kurulum olmadı: ' + r.stderr[-300:])
    try: kod = main()
    except KeyboardInterrupt: kod = 0
    except Exception as e: soyle('Hata:', type(e).__name__, e); raise
    sys.stdout and sys.stdout.flush(); os._exit(kod or 0)
