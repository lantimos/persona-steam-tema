"""Steam'i bekler, açılınca temayı giydirir. Windows'la birlikte görünmeden açılır.
  --kur      Başlangıç klasörüne ve masaüstüne kısayolları koyar, nöbeti başlatır
  --kaldir   hepsini geri alır
  --temasiz  Steam'i kapatıp temasız ve kapısız açar (hile korumalı oyunlar için)"""
import datetime, json, os, re, subprocess, sys, time
BURASI = os.path.dirname(os.path.abspath(__file__)); GIZLI = {'creationflags': 0x08000000} if os.name == 'nt' else {}
Y = lambda ad: os.path.join(BURASI, ad); GUNCELLENDI, KAPANDI = 42, 43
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
def yaz(*a):
    y = Y('nobetci_kayit.txt'); buyuk = os.path.exists(y) and os.path.getsize(y) > 200_000
    with open(y, 'w' if buyuk else 'a', encoding='utf8') as f: f.write(f'{datetime.datetime.now():%d.%m %H:%M:%S} ' + ' '.join(map(str, a)) + '\n')
def calistir(*a): return subprocess.run(a, capture_output=True, text=True, errors='replace', stdin=subprocess.DEVNULL, **GIZLI).stdout or ''
def ps(kod): return calistir('powershell', '-NoProfile', '-NonInteractive', '-Command', kod)
def pythonw():
    k = os.path.dirname(sys.executable); w = os.path.join(k, 'pythonw.exe'); return w if os.path.exists(w) else sys.executable
def kayit(yol, ad):
    import winreg
    with winreg.OpenKey(winreg.HKEY_CURRENT_USER, yol) as k: return winreg.QueryValueEx(k, ad)[0]
def steam_exe(): return os.path.normpath(kayit(r'Software\Valve\Steam', 'SteamExe'))
def steam_pid():
    """Steam açıksa numarası. Kayıt defterinden okur, saniyede bir bakmak bile bedava sayılır."""
    try: return int(kayit(r'Software\Valve\Steam\ActiveProcess', 'pid') or 0)
    except OSError: return 0
def acik(pid=None): return 'steam.exe' in calistir('tasklist', '/FI', f'PID eq {pid}' if pid else 'IMAGENAME eq steam.exe', '/NH').lower()
def komut(pid): return ps(f"(Get-CimInstance Win32_Process -Filter 'ProcessId={int(pid)}').CommandLine").strip()
def kilitle(ad):
    """Dosyayı tutar. Tutan varsa None. Program kapanınca Windows kendisi bırakır."""
    import msvcrt
    f = open(Y(ad), 'a+')
    try: f.seek(0); msvcrt.locking(f.fileno(), msvcrt.LK_NBLCK, 1); return f
    except OSError: f.close(); return None
def tutan_var(ad):
    f = kilitle(ad)
    if f is None: return True
    import msvcrt
    f.seek(0); msvcrt.locking(f.fileno(), msvcrt.LK_UNLCK, 1); f.close(); return False
def oku(ad):
    try:
        with open(Y(ad), encoding='utf8') as f: return f.read().strip()
    except OSError: return ''
def karar(k):
    """Steam'in nasıl açıldığına bakar: 'giy', 'birak' ya da 'bekle'."""
    if not k: return 'bekle'
    if '-devtools-port' in k: return 'giy'
    if re.search(r'-temasiz|steam://|-applaunch', k, re.I): return 'birak'      # oyun kısayolundan ya da temasız açıldıysa elleme
    return 'giy'

def nobet():
    kilit = kilitle('nobetci.kilit')
    if kilit is None: return
    ben = os.path.getmtime(__file__); birak = 0; bos = 0; okunmadi = 0; tekrar = (0, 0); yaz('nöbet başladı, no', os.getpid())
    while True:
        time.sleep(3)
        if os.path.exists(Y('nobetci.dur')): yaz('nöbet durduruldu'); return
        if os.path.getmtime(__file__) != ben:
            try: compile(open(__file__, encoding='utf8').read(), __file__, 'exec')
            except SyntaxError as e: yaz('yeni nöbetçi bozuk, eskisiyle devam:', e); ben = os.path.getmtime(__file__); continue
            yaz('nöbetçi güncellendi'); kilit.close(); subprocess.Popen([pythonw(), os.path.abspath(__file__)], cwd=BURASI, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, **GIZLI); return
        pid = steam_pid()
        if not pid or pid == birak or oku('birak.txt') == str(pid): bos = 0; continue
        if tutan_var('calisan.kilit'): bos = 0; continue                       # tema zaten çalışıyor
        bos += 1
        if bos < (3 if oku('nobetci_ilk.txt') == str(pid) else 1): continue
        if not acik(pid): continue                                             # Steam çökmüş, eski numara kalmış
        k = komut(pid); ne = karar(k)
        if ne == 'bekle':
            okunmadi += 1
            if okunmadi > 4: birak = pid; okunmadi = 0; yaz('Steam\'in nasıl açıldığı okunamadı, dokunmuyorum')
            continue
        okunmadi = 0
        if ne == 'birak': birak = pid; yaz('Steam temasız istenmiş, dokunmuyorum'); continue
        yaz('Steam açık, tema giydiriliyor'); ek = ['--sessiz'] + (['--arkada'] if re.search(r'\s-silent\b', k) else []); bos = 0
        with open(Y('nobetci_ilk.txt'), 'w') as f: f.write(str(pid))
        while True:
            kod = subprocess.run([pythonw(), Y('steam_tema.py'), *ek], cwd=BURASI, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, **GIZLI).returncode
            if kod != GUNCELLENDI or os.path.exists(Y('nobetci.dur')): break
            ek = ['--sessiz', '--devam']
        yaz('tema bitti, kod', kod)
        if kod not in (0, KAPANDI, GUNCELLENDI):                               # çökmüş: hemen küsme, iki kere daha dene
            pid = steam_pid(); tekrar = (pid, tekrar[1] + 1 if tekrar[0] == pid else 1)
            if tekrar[1] < 3: yaz('tema çöktü, yeniden deneniyor', tekrar[1]); time.sleep(5); continue
        if kod != KAPANDI: birak = steam_pid()                                 # elle çıkarıldı ya da olmadı: bu açılışta bir daha deneme

ADLAR = {'tr': ('Steam Tema Nobetcisi', 'Steam Temali', 'Steam Temasiz'), 'en': ('Steam Theme Watcher', 'Steam Themed', 'Steam Unthemed')}
def kisayollar(d=None):
    ps_yol = lambda s: "'" + s.replace("'", "''") + "'"; w = pythonw(); ben = os.path.abspath(__file__); a = ADLAR[d or DIL]
    l = [('Startup', a[0], w, f'"{ben}"'), ('Desktop', a[1], w, f'"{Y("steam_tema.py")}" --sessiz'), ('Desktop', a[2], w, f'"{ben}" --temasiz')]
    return l, ps_yol
def kisayol_sil(d):
    l, _ = kisayollar(d)
    ps(';'.join(f"Remove-Item -LiteralPath (Join-Path ([Environment]::GetFolderPath('{yer}')) '{ad}.lnk') -ErrorAction SilentlyContinue" for yer, ad, _, _ in l))
def kur():
    if os.path.exists(Y('nobetci.dur')): os.remove(Y('nobetci.dur'))
    kisayol_sil('en' if DIL == 'tr' else 'tr')                                 # öteki dilde kurulmuşsa çift kısayol kalmasın
    l, q = kisayollar(); ikon = steam_exe() + ',0'; kod = "$w=New-Object -ComObject WScript.Shell;"
    for yer, ad, hedef, arg in l: kod += f"$s=$w.CreateShortcut((Join-Path ([Environment]::GetFolderPath('{yer}')) '{ad}.lnk'));$s.TargetPath={q(hedef)};$s.Arguments={q(arg)};$s.WorkingDirectory={q(BURASI)};$s.IconLocation={q(ikon)};$s.WindowStyle=7;$s.Save();"
    ps(kod); var = [ad for ad, v in zip([x[1] for x in l], durum()) if v]; yaz('kuruldu:', ', '.join(var) or 'HİÇBİRİ')
    with open(Y('kurulum.json'), 'w', encoding='utf8') as f: json.dump({'kalici': bool(var and l[0][1] in var), 'kisayollar': var}, f, ensure_ascii=False)
    subprocess.Popen([pythonw(), os.path.abspath(__file__)], cwd=BURASI, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, **GIZLI)
def durum():
    l, _ = kisayollar(); return [x.strip() == 'True' for x in ps(';'.join(f"Test-Path (Join-Path ([Environment]::GetFolderPath('{yer}')) '{ad}.lnk')" for yer, ad, _, _ in l)).split()] + [False] * 3
def kaldir():
    open(Y('nobetci.dur'), 'w').close()
    for x in ADLAR: kisayol_sil(x)
    with open(Y('kurulum.json'), 'w', encoding='utf8') as f: json.dump({'kalici': False, 'kisayollar': []}, f)
    yaz('kaldırıldı'); print(cv('Tamam. Tema artık kendiliğinden açılmayacak. Steam\'i kapatıp açınca eski haline döner.', 'Done. The theme will no longer start by itself. Restart Steam and it goes back to normal.'))
def temasiz():
    exe = steam_exe()
    if acik():
        subprocess.Popen([exe, '-shutdown']); son = time.time() + 60
        while acik() and time.time() < son: time.sleep(1)
        if acik(): yaz('temasız açılamadı, Steam kapanmadı'); return
        time.sleep(2)
    subprocess.Popen([exe, '-temasiz'], cwd=os.path.dirname(exe)); yaz('Steam temasız açıldı')

if __name__ == '__main__':
    a = sys.argv[1:]
    try: kur() if '--kur' in a else kaldir() if '--kaldir' in a else temasiz() if '--temasiz' in a else nobet()
    except Exception as e: yaz('HATA', type(e).__name__, e); raise
