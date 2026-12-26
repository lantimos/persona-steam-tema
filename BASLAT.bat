@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion
cd /d "%~dp0"
title Persona Steam Tema - Yonetici

set "REPO_OWNER=lantimos"
set "REPO_NAME=persona-steam-tema"
set "REPO_URL=https://github.com/%REPO_OWNER%/%REPO_NAME%"

:kontrol
where python >nul 2>&1
if errorlevel 1 (
    echo [HATA] Python bulunamadi.
    echo Lutfen Python 3.10+ kurun (kurulumda "Add python.exe to PATH" isaretli olsun):
    echo   https://www.python.org/downloads/
    echo.
    pause
    exit /b 1
)

set "STEAM_EXE="
for /f "tokens=2,*" %%A in ('reg query "HKCU\Software\Valve\Steam" /v SteamExe 2^>nul ^| find /i "SteamExe"') do set "STEAM_EXE=%%B"

:menu
cls
echo ============================================================
echo        PERSONA STEAM TEMA (P3R / P4G / P5R)
echo ============================================================
if defined STEAM_EXE (
    echo  Steam  : !STEAM_EXE!
) else (
    echo  Steam  : [UYARI] Kayit defterinde bulunamadi!
)
if exist "kurulum.json" (
    findstr /i "\"kalici\": true" "kurulum.json" >nul 2>&1 && (
        echo  Durum  : Kalici nobetci KURULU
    ) || (
        echo  Durum  : Yalnizca gecici mod
    )
) else (
    echo  Durum  : Yalnizca gecici mod
)
echo ============================================================
echo.
echo   [1] Temayi Baslat (Gecici - kapatinca iz kalmaz)
echo   [2] Kalici Kur (Steam acilinca otomatik tema + kisayollar)
echo   [3] Steam'i Temasiz Ac (CS2 / Anti-Cheat oyunlari icin)
echo   [4] Her Seyi Geri Al (Kisayollari ve nobetciyi kaldir)
echo   [5] GitHub'dan Degisiklik / Guncelleme Kontrol Et
echo   [0] Cikis
echo.
set "SEC="
set /p "SEC=Seciminiz (0-5): "

if "%SEC%"=="1" goto gecici
if "%SEC%"=="2" goto kalici_kur
if "%SEC%"=="3" goto temasiz
if "%SEC%"=="4" goto geri_al
if "%SEC%"=="5" goto guncelle
if "%SEC%"=="0" exit /b 0
goto menu

:gecici
cls
echo [1] Tema gecici modda baslatiliyor...
echo     Siyah pencereyi kapatinca tema otomatik kalkar.
echo     Steam dosyalarina hicbir degisiklik yapilmaz.
echo.
set "EK="
:gecici_dongu
python steam_tema.py %EK%
if errorlevel 42 (
    set "EK=--devam"
    goto gecici_dongu
)
echo.
pause
goto menu

:kalici_kur
cls
echo [2] Kalici nobetci ve kisayollar kuruluyor...
python steam_nobetci.pyw --kur
echo.
echo Tamamlandi! Masaustune "Steam Temali" ve "Steam Temasiz"
echo kisayollari eklendi; Steam acildiginda tema otomatik giydirilir.
echo.
echo Istedigin zaman [4] Her Seyi Geri Al veya KALICIYI_GERI_AL.bat ile
echo tek tikla sifir izle eski haline donebilirsin.
echo.
pause
goto menu

:temasiz
cls
echo [3] Steam tamamen temasiz ve kapisiz aciliyor...
python steam_nobetci.pyw --temasiz
echo.
echo Tamamlandi. Anti-cheat korumali oyunlara guvenle girebilirsin.
echo.
pause
goto menu

:geri_al
cls
echo [4] Kalici kurulum, baslangic kaydi ve kisayollar kaldiriliyor...
python steam_nobetci.pyw --kaldir
echo.
set "YENIDEN="
set /p "YENIDEN=Steam'i simdi normal (temasiz) olarak yeniden baslatayim mi? (E/H): "
if /i "%YENIDEN%"=="E" (
    python steam_nobetci.pyw --temasiz
    echo Steam normal haliyle yeniden acildi.
)
echo.
pause
goto menu

:guncelle
cls
echo [5] GitHub degisiklikleri kontrol ediliyor...
echo     Repo: %REPO_URL%
echo.

if exist ".git" (
    where git >nul 2>&1
    if not errorlevel 1 (
        echo [Git] Uzak depo kontrol ediliyor...
        git fetch origin main
        if errorlevel 1 (
            echo [HATA] GitHub'a baglanilamadi.
            pause
            goto menu
        )
        for /f %%C in ('git rev-list HEAD..origin/main --count 2^>nul') do set "YENI=%%C"
        if "!YENI!"=="0" (
            echo [OK] Zaten en guncel surumdesin.
            echo.
            echo Yerel degisiklik durumu:
            git status -s
        ) else (
            echo [!] GitHub'da !YENI! yeni degisiklik tespit edildi:
            git log --oneline HEAD..origin/main
            echo.
            set "CEK="
            set /p "CEK=Guncellemeyi simdi cekeyim mi? (E/H): "
            if /i "!CEK!"=="E" (
                git pull --ff-only origin main
                if errorlevel 1 (
                    echo [UYARI] Yerel dosyalarda cakisma var. Manuel kontrol gerekebilir.
                ) else (
                    echo [OK] Guncellendi! Nobetci aciksa degisikligi otomatik algilar.
                )
            )
        )
        echo.
        pause
        goto menu
    )
)

echo [ZIP Modu] GitHub API uzerinden son surum kontrol ediliyor...
powershell -NoProfile -Command "$u='https://api.github.com/repos/%REPO_OWNER%/%REPO_NAME%/commits/main'; try { $r=Invoke-RestMethod -Uri $u -Headers @{'User-Agent'='persona-steam-tema'}; $sha=$r.sha.Substring(0,7); $msg=($r.commit.message -split \"`n\")[0]; $dt=$r.commit.committer.date; $loc=if(Test-Path '.surum.txt'){(Get-Content '.surum.txt' -Raw).Trim()}else{''}; Write-Host ('GitHub son surum : ' + $sha + ' (' + $dt + ') - ' + $msg); if($loc){Write-Host ('Kurulu surum     : ' + $loc)}; if($loc -eq $sha){Write-Host '[OK] Zaten guncelsin.'} else {Write-Host '[!] Yeni surum veya degisiklik mevcut.'} } catch { Write-Host ('[HATA] Kontrol edilemedi: ' + $_.Exception.Message) }"
echo.
set "INDIR="
set /p "INDIR=Son surumu indirip dosyalari guncelleyeyim mi? (Kisisel kayitlarin korunur) (E/H): "
if /i "%INDIR%"=="E" (
    powershell -NoProfile -Command "$ErrorActionPreference='Stop'; $zip=Join-Path $env:TEMP 'pst_upd.zip'; $ext=Join-Path $env:TEMP 'pst_ext'; if(Test-Path $ext){Remove-Item $ext -Recurse -Force}; Invoke-WebRequest -Uri 'https://github.com/%REPO_OWNER%/%REPO_NAME%/archive/refs/heads/main.zip' -OutFile $zip -Headers @{'User-Agent'='persona-steam-tema'}; Expand-Archive -Path $zip -DestinationPath $ext -Force; $src=(Get-ChildItem $ext -Directory | Select-Object -First 1).FullName; $koru=@('bag.json','hava.json','kurulum.json','secili.txt','ses.txt','kayit.txt','nobetci_kayit.txt'); Get-ChildItem $src | Where-Object { $koru -notcontains $_.Name } | Copy-Item -Destination '.' -Recurse -Force; $r=Invoke-RestMethod -Uri 'https://api.github.com/repos/%REPO_OWNER%/%REPO_NAME%/commits/main' -Headers @{'User-Agent'='persona-steam-tema'}; Set-Content -Path '.surum.txt' -Value $r.sha.Substring(0,7); Remove-Item $zip,$ext -Recurse -Force; Write-Host '[OK] Guncelleme tamamlandi!'"
)
echo.
pause
goto menu
