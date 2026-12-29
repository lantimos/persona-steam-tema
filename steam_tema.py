"""Steam'i temalı açar. Steam'in dosyalarına dokunmaz, ek paket istemez.
Steam'in kendi geliştirici girişini rastgele bir numarada, sadece bu bilgisayara açık açtırır."""
import base64, json, os, re, select, socket, struct, subprocess, sys, threading, time, urllib.request, datetime
BURASI = os.path.dirname(os.path.abspath(__file__)); WIN = os.name == 'nt'
GIZLI = {'creationflags': 0x08000000} if WIN else {}
gunluk = None
if '--sessiz' in sys.argv: sys.stdout = sys.stderr = open(os.devnull, 'w', encoding='utf8')      # görünmez çalışırken ekran yok, yazmaya kalkınca Windows hata verir
yazkilit = threading.Lock()
def dil_bul():
    """Steam'in dili Türkçeyse 'tr', değilse 'en'. dil.txt içine tr ya da en yazılırsa o geçerli."""
    try:
        with open(os.path.join(BURASI, 'dil.txt'), encoding='utf-8-sig') as f: a = f.read().strip().lower()[:2]
        if a in ('tr', 'en'): return a
    except OSError: pass
    try:
        import winreg
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, r'Software\Valve\Steam') as k: a = str(winreg.QueryValueEx(k, 'Language')[0]).lower()
        if a: return 'tr' if a == 'turkish' else 'en'
    except (OSError, ImportError): pass
    try: import ctypes; return 'tr' if ctypes.windll.kernel32.GetUserDefaultUILanguage() & 0x3ff == 0x1f else 'en'
    except (AttributeError, OSError, ImportError): return 'en'
DIL = dil_bul(); cv = lambda tr, en: tr if DIL == 'tr' else en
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
TURLER = {'ana': 'resim', 'oyun': 'resim', 'sol': 'resim', 'oyna': 'resim', 'gecis': 'resim', 'gece': 'resim', 'oyunv': 'oyun.webm', 'anav': 'ana.webm', 'solv': 'sol.webm', 'sis': 'sis.webm', 'ozelv': 'ozel.webm', 'kostum': 'kostum.webm', 'oynav': 'oyna.webm', 'karanlikv': 'karanlik.webm', 'ses_karanlik': 'ses_karanlik.wav', 'ses_hover': 'ses_hover.wav', 'ses_tik': 'ses_tik.wav', 'ses_oyna': 'ses_oyna.wav', 'ses_kostum': 'ses_kostum.wav', 'ses_bag': 'ses_bag.wav'}
MIME = {'.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.webm': 'video/webm', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2'}
def ekler(kl):
    """Sayısı değişen resimler: sol_1, sol_2... ve takvim klasöründeki parçalar."""
    l = {os.path.splitext(f)[0]: f for f in sorted(os.listdir(kl)) if re.fullmatch(r'sol_\d+\.(jpg|jpeg|png|webp)', f)}; t = os.path.join(kl, 'takvim')
    l.update({'gecisv_' + f[6:-5]: f for f in os.listdir(kl) if re.fullmatch(r'gecis_\d+\.webm', f)})
    l.update({f[:-4]: f for f in os.listdir(kl) if re.fullmatch(r'ses_(tik|oyna|kostum|bag|hover|gecis|tepki)_\d+\.wav', f)})
    if os.path.isdir(t): l.update({'tk_' + os.path.splitext(f)[0]: os.path.join('takvim', f) for f in os.listdir(t) if os.path.splitext(f)[1] in MIME})
    return l
def varlik_yolu(kl, tur):
    if tur not in TURLER: return os.path.join(kl, ekler(kl)[tur])
    ne = TURLER[tur]
    for a in ([tur + u for u in ('.jpg', '.jpeg', '.png', '.webp')] if ne == 'resim' else [ne]):
        y = os.path.join(kl, a)
        if os.path.exists(y): return y
def jojo_kok():
    for y in (os.path.join(BURASI, 'jojo_varliklar'), os.path.join(os.path.dirname(BURASI), 'jojo_varliklar')):
        if os.path.isdir(os.path.join(y, 'temalar')): return y
    return None
def varyasyonlar():
    return ['persona', 'jojo'] if jojo_kok() else ['persona']
def varyasyon_kok(var='persona'):
    return jojo_kok() if var == 'jojo' and jojo_kok() else BURASI
def varyasyon_oku():
    y = os.path.join(BURASI, 'varyasyon.txt')
    v = oku(y).strip().lower() if os.path.exists(y) else 'persona'
    return v if v in varyasyonlar() else 'persona'
def varyasyon_yaz(v):
    with open(os.path.join(BURASI, 'varyasyon.txt'), 'w', encoding='utf8') as f: f.write(v)
def secili_dosya(var='persona'):
    return os.path.join(BURASI, 'secili.txt' if var == 'persona' else f'secili_{var}.txt')
def kostumler(var='persona'):
    kok = os.path.join(varyasyon_kok(var), 'temalar'); l = []
    if not os.path.isdir(kok): return l
    for ad in sorted(os.listdir(kok)):
        kl = os.path.join(kok, ad)
        if not os.path.isdir(kl) or not resim(kl, 'ana'): continue
        ay = os.path.join(kl, 'ayar.json'); b = {}
        if os.path.exists(ay):
            try: b = json.loads(oku(ay))
            except ValueError as e: soyle(cv(f'{ad}/ayar.json bozuk, resimdeki renkleri kullanıyorum: {e}', f'{ad}/ayar.json is broken, using the colors of the picture: {e}'))
        l.append((ad, b, kl))
    return sorted(l, key=lambda x: x[1].get('sira', 99))

def son_kostum(var):
    adlar = [k[0] for k in kostumler(var)]; sf = secili_dosya(var); a = oku(sf).strip() if os.path.exists(sf) else ''
    return a if a in adlar else adlar[0] if adlar else ''
def varyasyonu(ad, yoksa): return next((v for v in varyasyonlar() if any(k[0] == ad for k in kostumler(v))), yoksa)

def ses_ayari():
    y = os.path.join(BURASI, 'ses.txt'); return 0 if os.path.exists(y) and oku(y).strip() == '0' else 1
def ses_duzeyleri():
    """Ses ayarı panelindeki seviyeler, yüzde olarak."""
    try: b = json.loads(oku(os.path.join(BURASI, 'ses_ayari.json')))
    except (OSError, ValueError): return {}
    return {k: v for k, v in b.items() if isinstance(v, (int, float))} if isinstance(b, dict) else {}
def bag_oku():
    """Oyunların son görülen seviyesi. Silersen kayıt baştan başlar."""
    try: b = json.loads(oku(os.path.join(BURASI, 'bag.json')))
    except (OSError, ValueError): return {}
    return b if isinstance(b, dict) else {}
def bag_yaz(b):
    y = os.path.join(BURASI, 'bag.json'); g = y + '.yeni'
    with open(g, 'w', encoding='utf8') as f: json.dump(b, f, ensure_ascii=False)
    os.replace(g, y)
PARCA = 192 * 1024          # 3'e bölünür: her parça kendi başına çözülür, pencere hiç uzun süre beklemez
def tarot_varliklari(var):
    """Fal kartları, karakterler, replikler ve rank up sahneleri."""
    fal = os.path.join(varyasyon_kok(var), 'tarot'); l = []; laf = {}
    if not os.path.isdir(fal): return l, laf
    dosyalar = lambda k: sorted(os.listdir(k)) if os.path.isdir(k) else ()
    l += [(('ses' if f == 'ses_karistir.wav' else os.path.splitext(f)[0]), os.path.join(fal, f)) for f in dosyalar(fal)]
    for tur in ('kart', 'kisi'):                                                      # tarot/kisi/<tema>/07.webp, tarot/kart/<tema>/07.webp ve arka.webp
        for tema in dosyalar(os.path.join(fal, tur)):
            for f in dosyalar(os.path.join(fal, tur, tema)):
                if m := re.match(r'(\d+|arka)', f): l.append((f'{tur}_{tema}_{int(m[1]) if m[1].isdigit() else m[1]}', os.path.join(fal, tur, tema, f)))
    for tema in dosyalar(os.path.join(fal, 'ses')):                                   # tarot/ses/<tema>/7_1.ogg, bag.ogg, max.ogg
        for f in dosyalar(os.path.join(fal, 'ses', tema)):
            if m := re.fullmatch(r'(\d+_(?:\d+|t)|bag|max)\.(ogg|wav|m4a|mp3)', f): l.append((f'dil_{tema}_{m[1]}', os.path.join(fal, 'ses', tema, f)))
    rk = os.path.join(fal, 'rank'); rkb = {}                                          # tarot/rank/<tema>/film.webm, ses.wav, rk.json ve yazı tipleri
    for f in dosyalar(rk):
        y = os.path.join(rk, f)
        if f.endswith('.woff2'): l.append(('rkfont_' + f[:-6], y)); continue
        if not os.path.isdir(y): continue
        l += [(f'rk_{f}_{os.path.splitext(g)[0]}', os.path.join(y, g)) for g in dosyalar(y)]
        try: rkb[f] = json.loads(oku(os.path.join(y, 'rk.json')))
        except (OSError, ValueError) as e: soyle(cv(f'tarot/rank/{f}/rk.json okunamadı:', f'could not read tarot/rank/{f}/rk.json:'), e)
    try:
        laf = json.loads(oku(os.path.join(fal, 'laflar.json'))); laf = laf if isinstance(laf, dict) else {}
    except OSError: pass
    except ValueError as e: soyle(cv('tarot/laflar.json bozuk, atlıyorum:', 'tarot/laflar.json is broken, skipping it:'), e)
    laf['rk'] = rkb
    return [(t, y) for t, y in l if os.path.isfile(y) and os.path.splitext(y)[1].lower() in MIME and os.path.getsize(y) <= 8_000_000], laf
def liste_yap(var, secili, ana, buyuk):
    """[(öncelik, tema, tür, dosya)]: 0 ilk karede lazım, 1 seçili kostümün geri kalanı, 2 ötekiler, 3 fal ve rank up."""
    l = []
    for ad, bilgi, res in kostumler(var):
        for t in [*TURLER, *(ekler(res) if ana and buyuk else ())]:
            # film ve sesler sadece ana pencereye gider; menülere hiçbir şey, sohbete yalnızca resim
            if (not buyuk and (t != 'ana' or bilgi.get('renk'))) or (not ana and t not in ('ana', 'oyun', 'sol')): continue
            y = varlik_yolu(res, t)
            if y: l.append((0 if t == 'ana' or not ana or ad == secili and (t in ('oyun', 'sol') or t.startswith('sol_')) else 1 if ad == secili else 2, ad, t, y))
    laf = {}
    if ana and buyuk:
        t, laf = tarot_varliklari(var); l += [(3, 'ortak', a, y) for a, y in t]
    for u in ('font.ttf', 'font.otf', 'font.woff2'):
        if os.path.exists(os.path.join(BURASI, u)): l.append((0, 'ortak', 'zxfont', os.path.join(BURASI, u))); break
    return sorted(l, key=lambda x: x[0]), laf
def anahtar(y):
    b = os.stat(y); return f'{os.path.relpath(y, os.path.dirname(BURASI))}|{b.st_mtime_ns}|{b.st_size}'
def yolla_varlik(hat, y, k):
    """Bir dosyayı pencereye lokma lokma verir. Her lokmadan sonra durur ki araya başka iş girebilsin."""
    v = oku(y, True)
    for i in range(0, len(v), PARCA): hat.js(f'__zx.parca({json.dumps(k)},"{base64.b64encode(v[i:i + PARCA]).decode()}")'); yield
    u = os.path.splitext(y)[1].lower(); hat.js(f'__zx.bitir({json.dumps(k)},"{MIME.get(u, "font/ttf")}",{json.dumps(u in (".wav", ".ogg", ".m4a", ".mp3", ".ttf", ".otf", ".woff2"))})', True); yield
def giydir(hat, secili, ana, var='persona'):
    """Temayı ilk kare için gerekenlerle hemen giydirir; kalanı arkadan getirecek üreteci de verir."""
    d = hat.js(oku(os.path.join(BURASI, 'tema.js')))
    if d != 'yuklendi': return d, None
    hat.js(f'__zx.dil({json.dumps(dil_bul())})')
    hat.js(f'__zx.varyasyon({json.dumps(var)},{json.dumps(varyasyonlar())})')
    buyuk = hat.js('innerWidth>=700&&innerHeight>=420'); l, laf = liste_yap(var, secili, ana, buyuk); l = [(o, ad, t, y, anahtar(y)) for o, ad, t, y in l]
    var_olan = set(hat.js('__zx.depoda()'))
    for o, ad, t, y, k in l:
        if o == 0 and k not in var_olan:
            for _ in yolla_varlik(hat, y, k): pass
            var_olan.add(k)
    hat.js(f'__zx.laflar({json.dumps(laf)})')
    hat.js(f'__zx.bagla({json.dumps([(ad, t, k) for _, ad, t, _, k in l if k in var_olan])})')
    for ad, bilgi, _ in kostumler(var): hat.js(f'__zx.ekle({json.dumps(ad)},{json.dumps(bilgi)},{json.dumps(var)})', True)
    hat.js(f'__zx.sonlar({json.dumps({v: son_kostum(v) for v in varyasyonlar()})})')
    if ana:
        hat.js('__zx.dizinle()', True); hat.js(f'__zx.baglar({json.dumps(bag_oku())})'); hat.js(f'__zx.sesler({json.dumps(ses_duzeyleri())})')
    d = hat.js(f'__zx.basla({json.dumps(secili)},{json.dumps(ana)},{ses_ayari()})')
    def kalani():
        gorulen = {k for *_, k in l}
        for o, ad, t, y, k in l:
            if k in var_olan: continue
            try: yield from yolla_varlik(hat, y, k)
            except OSError: continue
            var_olan.add(k); hat.js(f'__zx.bagla({json.dumps([(ad, t, k)])})'); yield
        for v in varyasyonlar():                                                      # öteki varyasyon da burada hazır beklesin: geçiş kostüm değiştirmek kadar hafif olur
            if v == var: continue
            q, laf2 = liste_yap(v, son_kostum(v), ana, buyuk); bag = []
            for _, ad, t, y in q:
                try: k = anahtar(y)
                except OSError: continue
                gorulen.add(k)
                if k not in var_olan:
                    try: yield from yolla_varlik(hat, y, k)
                    except OSError: continue
                    var_olan.add(k)
                bag.append((ad, t, k))
            for i in range(0, len(bag), 60): hat.js(f'__zx.bagla({json.dumps(bag[i:i + 60])})'); yield
            hat.js(f'__zx.laflar({json.dumps(laf2)})'); yield
            for ad, bilgi, _ in kostumler(v): hat.js(f'__zx.ekle({json.dumps(ad)},{json.dumps(bilgi)},{json.dumps(v)})', True); yield
        hat.js(f'__zx.depoTemizle({json.dumps(sorted(gorulen))})'); yield
    return d, kalani()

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
            if disari: s.alarm = cv('Kapı dışarıya açık çıktı', 'The debug port is reachable from outside')
            elif y: s.alarm = cv('Kapıya bizden başka biri bağlandı: ', 'Another program connected to the debug port: ') + ', '.join(f'{program_adi(p)} ({p})' for p in y)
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
            except Exception as e:
                if not s.dur and not s.o.dur:
                    if s.hazir is None: s.kotu += 1; soyle(cv('pencere atlandı:', 'window skipped:'), s.ad[:40], type(e).__name__, str(e)[:160])
            s.hazir = False
            if s.h: s.h.kapat()
            time.sleep(.6)
    def calis(s):
        o = s.o; surum = o.surum; s.hazir = None
        s.h = h = Hat(s.x['webSocketDebuggerUrl'], 3600)       # donmuş pencere uyanınca cevap verir, sabırla bekle
        if h.js('document.readyState') != 'complete' or not h.js('document.body&&document.body.children.length&&document.styleSheets.length'): s.hazir = False; return
        while not s.dur:
            surum = o.surum; d, kalan = giydir(h, o.secili, s.ana, o.var); s.hazir = True
            if kalan is None: raise RuntimeError(d)
            if s.ana: soyle('[Steam]', d, f'({o.var})')
            if not s.isle(h, o, surum, kalan) or not s.ana: return      # ana pencere varyasyon değişince aynı bağlantıdan devam eder
    def isle(s, h, o, surum, kalan):
        """Pencere kapanana ya da tema yenilenene kadar döner. Aynı bağlantıdan yeniden giydirilecekse True verir."""
        h.kulak(); giyen = o.secili; son = time.time(); cop = True; verilen = None; boyaci = None; basi = time.time(); sakin = 0; varyasyon_basi = o.var
        while not s.dur and o.surum == surum:
            if giyen != o.secili and (not kalan or o.var == varyasyon_basi): giyen = o.secili; sakin = time.time() + 1.2; h.yolla_js(f'window.__zx&&__zx.giy({json.dumps(giyen)})')
            if s.ana and o.hava is not verilen: verilen = o.hava; h.yolla_js(f'window.__zx&&__zx.hava({json.dumps(verilen)})')
            if s.ana and not boyaci and o.istek and time.time() > sakin:                  # bir menü renk istiyor
                a = o.istek.pop(); boyaci = s.boya_cek(h, o, *a) if a not in o.boyalar else None
            is_var = boyaci or kalan
            if is_var:
                bit = time.time() + .012
                try:
                    while time.time() < bit: next(is_var)
                except StopIteration:
                    if boyaci: boyaci = None
                    else:
                        kalan = None
                        if s.ana: soyle(f'hepsi yüklendi, {time.time() - basi:.1f} sn', sessiz=True)
            e = h.olay(.014 if is_var else 1)
            if e:
                if e.get('bitti'): return False                      # pencere yenilenmiş, baştan giydir
                h.kulak()
                if e.get('ses') is not None: open(os.path.join(BURASI, 'ses.txt'), 'w', encoding='utf8').write(str(e['ses']))
                if isinstance(e.get('sesler'), dict):
                    with open(os.path.join(BURASI, 'ses_ayari.json'), 'w', encoding='utf8') as f: json.dump(e['sesler'], f)
                if e.get('olcum'): soyle('ölçüm', json.dumps(e['olcum'], ensure_ascii=False), sessiz=True)
                if e.get('bag'): bag_yaz({**bag_oku(), **e['bag']})
                if e.get('onayIstek'): o.onay_iste(str(e['onayIstek']), s)
                if e.get('oyuncuIstek'): o.oyuncu_iste(str(e['oyuncuIstek']), s)
                if e.get('varyasyon') and e['varyasyon'] != o.var:
                    o.varyasyon_degis(e['varyasyon'], s); return True
                if e.get('ad') and e['ad'] != o.secili: giyen = e['ad']; sakin = time.time() + 1.2; o.sec(e['ad'], s)
                if e.get('s') is not None: h.yolla_js(f'window.__zx&&__zx.giydir({json.dumps(o.boya(e["kostum"], e["s"]))},{json.dumps(e["kostum"])})')
            if time.time() - son > 5:
                son = time.time()
                if h.js('window.__zx?__zx.nabiz():null') is None: return False
                if s.ana: s.bak()
                if cop and not is_var: cop = False; h.sor('HeapProfiler.collectGarbage')      # hazırlıktan kalan çöpü attır
        return s.ana and not s.dur
    def boya_cek(s, h, o, var, ad):
        """Bir kostümün boyalı kurallarını ana pencereden avuç avuç alır; menüler bunu kullanır."""
        i = 0; l = []
        while i >= 0:
            c = json.loads(h.js(f'__zx.tumu({json.dumps(ad)},{i})'))
            if not c: return
            i, q = c; l += [(frozenset(a.split()), b) for a, b in q]; yield
        o.stil = h.js('__zx.stil()')
        with o.kosul: o.boyalar[(var, ad)] = l; o.kosul.notify_all()
    def bak(s):
        o = s.o; du = json.loads(s.h.js('__zx.durum()')); ad = 'iskelet_oyun.json' if du['oyunSayfasi'] else 'iskelet.json'
        if o.stil and s.h.js('__zx.stil()') != o.stil: o.stil = 0; o.boyalar.clear()      # Steam yeni stil yükledi, sırası gelince baştan alınır
        if ad not in o.yazilan and du['sol']:
            o.yazilan.add(ad); open(os.path.join(BURASI, ad), 'w', encoding='utf8').write(s.h.js('__zx.iskelet()')); soyle('durum', json.dumps(du), 'kare hızı', s.h.js('__zx.kare()', True), sessiz=True)

def json_al(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'ters-kose-steam-temasi'}), timeout=15) as r: return json.loads(r.read())
def onay_al(appid):
    """Oyunun Steam'deki olumlu inceleme yüzdesi ve toplam oy sayısı (resmi histogram JSON)."""
    v = json_al(f'https://store.steampowered.com/appreviewhistogram/{appid}?l=english'); r = v.get('results') or {}
    l = r.get('rollups') or r.get('recent') or r.get('weeks') or []
    up = sum(int(x.get('recommendations_up') or 0) for x in l); tot = up + sum(int(x.get('recommendations_down') or 0) for x in l)
    return {'y': round(up * 1000 / tot) / 10, 'oy': tot} if tot else {'y': None, 'oy': 0}
def oyuncu_al(appid):
    """Oyunu şu an kaç kişi oynuyor (Steam'in açık servisi, anahtar istemez). Sayı yoksa None."""
    try: r = json_al(f'https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid={appid}').get('response') or {}
    except urllib.error.HTTPError as e:
        if e.code == 404: return None                          # bu numaranın oyuncu sayısı tutulmuyor
        raise
    return int(r['player_count']) if r.get('result') == 1 and 'player_count' in r else None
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
    def __init__(s, secili, var='persona'): s.var = var; s.hava = None; s.secili = secili; s.pencereler = {}; s.boyalar = {}; s.stil = 0; s.kosul = threading.Condition(); s.istek = set(); s.surum = 0; s.dur = False; s.yazilan = set(); s.onay = {}; s.onay_bek = set(); s.onay_kilit = threading.Lock()
    def onay_iste(s, appid, kimden):
        if not appid.isdigit(): return
        with s.onay_kilit:
            if appid in s.onay: val = s.onay[appid]; hazir = True
            elif appid in s.onay_bek: return
            else: s.onay_bek.add(appid); hazir = False
        if hazir:
            try: kimden.h.yolla_js(f'window.__zx&&__zx.onay({json.dumps(appid)},{json.dumps(val)})')
            except HATA: pass
            return
        def cek():
            try: val = onay_al(appid); ok = True
            except (OSError, ValueError, KeyError, TypeError): val = 'hata'; ok = False
            with s.onay_kilit:
                s.onay_bek.discard(appid)
                if ok: s.onay[appid] = val
            h = kimden.h
            if not s.dur and kimden.hazir and h:
                try: h.yolla_js(f'window.__zx&&__zx.onay({json.dumps(appid)},{json.dumps(val)})')
                except HATA: pass
        threading.Thread(target=cek, daemon=True).start()
    def oyuncu_iste(s, appid, kimden):
        if not appid.isdigit(): return
        def cek():
            try: val = oyuncu_al(appid)
            except (OSError, ValueError, KeyError, TypeError, AttributeError) as e: val = 'hata'; soyle('oyuncu sayısı alınamadı:', str(e)[:100], sessiz=True)
            h = kimden.h
            if not s.dur and kimden.hazir and h:
                try: h.yolla_js(f'window.__zx&&__zx.oyuncu({json.dumps(appid)},{json.dumps(val)})')
                except HATA: pass
        threading.Thread(target=cek, daemon=True).start()
    def boya(s, ad, siniflar):
        k = set(siniflar); a = (varyasyonu(ad, s.var), ad)
        if a not in s.boyalar: s.istek.add(a)
        with s.kosul: s.kosul.wait_for(lambda: a in s.boyalar or s.dur, 30)
        return '\n'.join(q for c, q in s.boyalar.get(a, []) if not c or not c.isdisjoint(k))
    def sec(s, ad, kimden):
        v = varyasyonu(ad, s.var)
        if v != s.var: s.var = v; varyasyon_yaz(v); soyle(cv('varyasyon:', 'set:'), v)
        s.secili = ad; soyle(cv('kostüm:', 'costume:'), ad)
        for p in list(s.pencereler.values()):
            if p is not kimden and p.hazir:
                try: p.h.yolla_js(f'window.__zx&&__zx.giy({json.dumps(ad)})')
                except HATA: pass
    def varyasyon_degis(s, yeni, kimden=None):
        if yeni not in varyasyonlar(): return
        adlar = [k[0] for k in kostumler(yeni)]
        if not adlar: return
        sf = secili_dosya(yeni); son_ad = oku(sf).strip() if os.path.exists(sf) else ''
        s.var = yeni; varyasyon_yaz(yeni); s.secili = son_ad if son_ad in adlar else adlar[0]
        s.yazilan.clear(); s.surum += 1
        soyle(f'varyasyon: {yeni} ({s.secili})')
        for p in list(s.pencereler.values()):
            if p is kimden: continue
            try: p.kes()
            except HATA: pass

def imza(var='persona'):
    l = {}
    kokler = [BURASI]
    if jojo_kok() and jojo_kok() != BURASI: kokler.append(jojo_kok())
    for taban in kokler:
        for kok, _, ds in os.walk(taban):
            if '_gecici' in kok or '__pycache__' in kok: continue
            for f in ds:
                if f.endswith(('.js', '.py', '.jpg', '.jpeg', '.png', '.webp', '.webm', '.wav', '.ogg', '.m4a', '.mp3', '.ttf', '.otf', '.woff2')) and f != 'foto.png' or f in ('ayar.json', 'hava.json', 'laflar.json', 'rk.json', 'dil.txt'):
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
    if SESSIZ and WIN: import ctypes; ctypes.windll.user32.MessageBoxW(0, m, cv('Ters Köşe, Steam teması', 'Persona Steam theme'), 0x40030)

def main():
    deneme = int(sys.argv[2]) if len(sys.argv) > 2 and sys.argv[1] == '--deneme' else 0
    exe = None; port = deneme
    if not deneme:
        exe = steam_yolu(); port = acik_mi() and acik_kapi()
        if port: soyle(cv('Steam zaten temaya hazır açık, bağlanıyorum.', 'Steam is already running with the theme port, connecting.'))
        else:
            if acik_mi():
                if oyun_acik():
                    soyle(cv('Steam temasız açık ve bir oyun çalışıyor görünüyor.', 'Steam is open without the theme and a game seems to be running.'))
                    if SESSIZ: return
                    if input(cv('Steam\'i yine de kapatayım mı? (e/h): ', 'Close Steam anyway? (y/n): ')).strip().lower() not in ('e', 'y'): return
                soyle(cv('Steam kapatılıp temalı açılıyor...', 'Restarting Steam with the theme...')); subprocess.Popen([exe, '-shutdown']); son = time.time() + 60
                while acik_mi() and time.time() < son: time.sleep(1)
                if acik_mi(): soyle(cv('Steam kapanmadı. Elle kapatıp tekrar dene.', 'Steam did not close. Close it yourself and try again.')); return
                time.sleep(2)
            port = bos_port(); subprocess.Popen([exe, '-cef-enable-debugging', '-devtools-port', str(port), *(['-silent'] if '--arkada' in sys.argv else [])], cwd=os.path.dirname(exe)); soyle(cv('Steam açılıyor, bekliyorum...', 'Waiting for Steam to start...'))
    var = varyasyon_oku(); sf = secili_dosya(var); adlar = [k[0] for k in kostumler(var)]
    if not adlar: var = 'persona'; sf = secili_dosya(var); adlar = [k[0] for k in kostumler(var)]
    if not adlar: soyle(cv('temalar klasöründe "ana" resmi olan kostüm yok.', 'No costume with an "ana" (main) picture in the temalar folder.')); return
    son_ad = oku(sf).strip() if os.path.exists(sf) else ''
    o = Ofis(son_ad if son_ad in adlar else adlar[0], var); bekci = Bekci(port)
    if not deneme: bekci.start()
    Hava(o).start()
    baslangic = time.time(); cevap = 0; eski = imza(o.var); degisim = 0; bekleyen = None; imzabak = 0; yazildi = o.secili; yazilan_var = o.var; cik = 0
    try:
        while True:
            t = tus(); simdi = time.time()
            if t == 'q': soyle(cv('Tema çıkarılıyor. Kapı Steam kapanana kadar açık kalır; işin bitince Steam\'i kapatıp aç.', 'Removing the theme. The port stays open until Steam closes, so restart Steam when you are done.')); birak_yaz(); break
            if t == 'f':
                a = next((p for p in o.pencereler.values() if p.ana and p.hazir), None)
                if a:
                    try: h = Hat(a.x['webSocketDebuggerUrl'], 6); open(os.path.join(BURASI, 'foto.png'), 'wb').write(base64.b64decode(h.sor('Page.captureScreenshot', format='png')['data'])); h.kapat(); o.yazilan.clear(); soyle(cv('foto.png kaydedildi', 'Saved foto.png'))
                    except HATA as e: soyle(cv('fotoğraf çekilemedi, Steam penceresi önde olsun:', 'Could not take a screenshot, bring the Steam window to the front:'), e)
            if t == 'r': soyle(cv(f'Steam toplam {steam_ram()} MB, temalı pencere {sum(bool(p.hazir) for p in o.pencereler.values())}', f'Steam uses {steam_ram()} MB in total, themed windows: {sum(bool(p.hazir) for p in o.pencereler.values())}'))
            if bekci.alarm: soyle(cv(f'!!! {bekci.alarm}. Steam\'i kapatıyorum.', f'!!! {bekci.alarm}. Closing Steam.')); subprocess.Popen([exe, '-shutdown']); uyar(cv(f'{bekci.alarm}.\n\nGüvenlik için Steam kapatıldı. Tanımadığın bir program görüyorsan kontrol et.', f'{bekci.alarm}.\n\nSteam was closed for safety. If you see a program you do not recognise, check it.')); return
            if o.var != yazilan_var: yazilan_var = o.var; yazildi = o.secili; open(secili_dosya(o.var), 'w', encoding='utf8').write(yazildi)
            elif o.secili != yazildi: yazildi = o.secili; open(secili_dosya(o.var), 'w', encoding='utf8').write(yazildi)
            # dosya güncellendi mi: yazma bitsin diye 1,5 sn bekle, sonra kendini yenile
            if simdi - imzabak > 2:
                imzabak = simdi; y = imza(o.var)
                if y != eski:
                    if degisim and y == bekleyen and simdi - degisim > 1.8:
                        py = os.path.abspath(__file__); pydegisti = y.get(py) != eski.get(py); eski = y; degisim = 0
                        try:
                            if pydegisti: compile(oku(py), py, 'exec'); soyle(cv('Program güncellendi, yeniden başlıyor. Steam açık kalıyor.', 'Program updated, restarting. Steam stays open.')); cik = YENIDEN; return cik
                            soyle(cv('Tema güncellendi, yenileniyor.', 'Theme updated, reloading.')); o.surum += 1; o.yazilan.clear()
                        except SyntaxError as e: soyle(cv('yeni program bozuk geldi, eskisiyle devam:', 'The new program is broken, keeping the old one:'), e)
                    elif not degisim or y != bekleyen: degisim = simdi; bekleyen = y
            try: liste = pencereler(port); cevap = simdi
            except (OSError, ValueError):
                if cevap and simdi - cevap > 12: soyle(cv('Steam kapandı.', 'Steam closed.')); return KAPANDI
                if not cevap and simdi - baslangic > 240: soyle(cv('Steam 4 dakikada kapıyı açmadı, bırakıyorum.', 'Steam did not open the port within 4 minutes, giving up.')); return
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
    if WIN and not SESSIZ: os.system(cv('title Ters Kose - Steam temasi', 'title Persona Steam Theme'))
    print(cv('TERS KÖŞE\n  f = fotoğraf çek (foto.png)\n  r = Steam kaç RAM yiyor\n  q = temayı çıkar, Steam açık kalsın\nBu pencere açık kaldığı sürece tema durur, güncelleme gelince kendi yenilenir.\n', 'PERSONA STEAM THEME\n  f = take a screenshot (foto.png)\n  r = show how much RAM Steam uses\n  q = remove the theme, keep Steam open\nThe theme stays on while this window is open, and reloads itself when files change.\n'))
    n = otekileri_kapat() if WIN else 0
    tutulan = tut() if WIN else None
    gunluk = open(os.path.join(BURASI, 'kayit.txt'), 'a' if '--devam' in sys.argv else 'w', encoding='utf8')
    soyle(cv('Başladı, sürüm 29, no ', 'Started, version 29, pid ') + str(os.getpid()) + (cv(' (görünmez)', ' (hidden)') if SESSIZ else '') + (cv(', eski kopya kapatıldı: ', ', closed old copies: ') + str(n) if n else ''), sessiz=not n)
    if WIN and not os.path.exists(os.path.join(BURASI, 'kurulum.json')):
        r = subprocess.run([sys.executable, os.path.join(BURASI, 'steam_nobetci.pyw'), '--kur'], capture_output=True, text=True, errors='replace', stdin=subprocess.DEVNULL, **GIZLI); soyle(cv('Kalıcı kurulum yapıldı', 'Installed permanently') if not r.returncode else cv('Kalıcı kurulum olmadı: ', 'Permanent install failed: ') + r.stderr[-300:])
    try: kod = main()
    except KeyboardInterrupt: kod = 0
    except Exception as e: import traceback; soyle(cv('Hata:', 'Error:'), type(e).__name__, e, traceback.format_exc()[-900:]); raise
    sys.stdout and sys.stdout.flush(); os._exit(kod or 0)
