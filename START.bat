@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion
cd /d "%~dp0"
title Persona Steam Theme - Manager

set "REPO_OWNER=lantimos"
set "REPO_NAME=persona-steam-tema"
set "REPO_URL=https://github.com/%REPO_OWNER%/%REPO_NAME%"

:: 1. Warn if started from inside the ZIP
if not exist "steam_tema.py" (
    echo ============================================================
    echo [ERROR] steam_tema.py not found!
    echo ============================================================
    echo You probably started this from inside the ZIP file.
    echo.
    echo Fix:
    echo   1. Right-click the ZIP you downloaded -^> "Extract All"
    echo   2. Open the extracted folder and double-click START.bat.
    echo.
    pause
    exit /b 1
)

:: 2. Find the real Python (not the Windows Store stub)
set "PY_CMD="
set "PY_VER="

for %%P in (python py python3) do (
    if not defined PY_CMD (
        if "%%P"=="py" (
            for /f "delims=" %%V in ('py -3 -c "import sys; print(sys.version.split()[0])" 2^>nul') do (
                set "PY_CMD=py -3"
                set "PY_VER=%%V"
            )
        ) else (
            for /f "delims=" %%V in ('%%P -c "import sys; print(sys.version.split()[0])" 2^>nul') do (
                set "PY_CMD=%%P"
                set "PY_VER=%%V"
            )
        )
    )
)

:: If it is not on PATH, look in the usual install folders
if not defined PY_CMD (
    for /d %%D in ("%LOCALAPPDATA%\Programs\Python\Python3*" "C:\Python3*") do (
        if not defined PY_CMD if exist "%%~fD\python.exe" (
            for /f "delims=" %%V in ('"%%~fD\python.exe" -c "import sys; print(sys.version.split()[0])" 2^>nul') do (
                set "PY_CMD="%%~fD\python.exe""
                set "PY_VER=%%V"
            )
        )
    )
)

if not defined PY_CMD (
    echo ============================================================
    echo [ERROR] Python 3 is not installed on this PC!
    echo ============================================================
    echo The Microsoft Store shortcut that ships with Windows is not
    echo enough, the theme needs a real Python install.
    echo.
    where winget >nul 2>&1
    if not errorlevel 1 (
        set "PYKUR="
        set /p "PYKUR=Install Python 3.12 now with winget? [Y/N]: "
        if /i "!PYKUR!"=="Y" (
            echo Installing Python 3.12, please wait...
            winget install -e --id Python.Python.3.12 --accept-package-agreements --accept-source-agreements
            echo.
            echo When it is done, close this window and open START.bat again.
            pause
            exit /b 0
        )
    )
    echo To install it yourself: https://www.python.org/downloads/
    echo Tick "Add python.exe to PATH" at the bottom of the installer!
    echo.
    pause
    exit /b 1
)

set "STEAM_EXE="
for /f "tokens=2,*" %%A in ('reg query "HKCU\Software\Valve\Steam" /v SteamExe 2^>nul ^| find /i "SteamExe"') do set "STEAM_EXE=%%B"

:menu
cls
echo ============================================================
echo        PERSONA + JOJO STEAM THEME (P3R / P4G / P5R + JoJo)
echo ============================================================
echo  Python : !PY_VER! (!PY_CMD!)
if defined STEAM_EXE (
    echo  Steam  : !STEAM_EXE!
) else (
    echo  Steam  : [WARNING] Not found in the registry!
)
if exist "kurulum.json" (
    findstr /i "\"kalici\": true" "kurulum.json" >nul 2>&1 && (
        echo  Status : INSTALLED permanently
    ) || (
        echo  Status : Temporary mode only
    )
) else (
    echo  Status : Temporary mode only
)
echo ============================================================
echo.
echo   [1] Start the theme (temporary, gone when you close it)
echo   [2] Install permanently (starts with Steam + adds shortcuts)
echo   [3] Open Steam without the theme (for CS2 / anti-cheat games)
echo   [4] Undo everything (remove shortcuts and the watcher)
echo   [5] Check GitHub for updates
echo   [6] Debug report (run this if something is wrong)
echo   [0] Exit
echo.
set "SEC="
set /p "SEC=Your choice (0-6): "

if "%SEC%"=="1" goto gecici
if "%SEC%"=="2" goto kalici_kur
if "%SEC%"=="3" goto temasiz
if "%SEC%"=="4" goto geri_al
if "%SEC%"=="5" goto guncelle
if "%SEC%"=="6" goto tani
if "%SEC%"=="0" exit /b 0
goto menu

:gecici
cls
echo [1] Starting the theme in temporary mode...
echo     Close this black window to remove the theme.
echo     No Steam files are changed.
echo.
set "EK="
:gecici_dongu
%PY_CMD% steam_tema.py %EK%
set "RC=%ERRORLEVEL%"
if "%RC%"=="42" (
    set "EK=--devam"
    goto gecici_dongu
)
if not "%RC%"=="0" if not "%RC%"=="43" (
    echo.
    echo [WARNING] The program exited with error code: %RC%
    echo Use [6] Debug report in the menu for details.
)
echo.
pause
goto menu

:kalici_kur
cls
echo [2] Installing the watcher and the shortcuts...
%PY_CMD% steam_nobetci.pyw --kur
if errorlevel 1 (
    echo.
    echo [ERROR] The install failed! See the error above.
) else (
    echo.
    echo Done! "Steam Themed" and "Steam Unthemed" shortcuts were added
    echo to your desktop. The theme now loads whenever Steam starts.
    echo.
    echo You can go back at any time with [4] Undo everything
    echo or by running UNINSTALL.bat.
)
echo.
pause
goto menu

:temasiz
cls
echo [3] Opening Steam without the theme or the debug port...
%PY_CMD% steam_nobetci.pyw --temasiz
if errorlevel 1 (
    echo [ERROR] That did not work!
) else (
    echo Done. Steam is running normally, without the theme.
)
echo.
pause
goto menu

:geri_al
cls
echo [4] Removing the watcher, the startup entry and the shortcuts...
%PY_CMD% steam_nobetci.pyw --kaldir
echo.
set "YENIDEN="
set /p "YENIDEN=Restart Steam now without the theme? (Y/N): "
if /i "%YENIDEN%"=="Y" (
    %PY_CMD% steam_nobetci.pyw --temasiz
    echo Steam was restarted normally.
)
echo.
pause
goto menu

:guncelle
cls
echo [5] Checking GitHub for changes...
echo     Repo: %REPO_URL%
echo.

if exist ".git" (
    where git >nul 2>&1
    if not errorlevel 1 (
        echo [Git] Checking the remote repository...
        git fetch origin main
        if errorlevel 1 (
            echo [ERROR] Could not reach GitHub.
            pause
            goto menu
        )
        for /f %%C in ('git rev-list HEAD..origin/main --count 2^>nul') do set "YENI=%%C"
        if "!YENI!"=="0" (
            echo [OK] You already have the latest version.
            echo.
            echo Local changes:
            git status -s
        ) else (
            echo [!] New commits on GitHub: !YENI!
            git log --oneline HEAD..origin/main
            echo.
            set "CEK="
            set /p "CEK=Pull the update now? (Y/N): "
            if /i "!CEK!"=="Y" (
                git pull --ff-only origin main
                if errorlevel 1 (
                    echo [WARNING] Your local files conflict with the update. Check them by hand.
                ) else (
                    echo [OK] Updated! If the watcher is running it picks up the change by itself.
                )
            )
        )
        echo.
        pause
        goto menu
    )
)

echo [ZIP mode] Checking the latest version through the GitHub API...
powershell -NoProfile -Command "$u='https://api.github.com/repos/%REPO_OWNER%/%REPO_NAME%/commits/main'; try { $r=Invoke-RestMethod -Uri $u -Headers @{'User-Agent'='persona-steam-tema'}; $sha=$r.sha.Substring(0,7); $msg=($r.commit.message -split \"`n\")[0]; $dt=$r.commit.committer.date; $loc=if(Test-Path '.surum.txt'){(Get-Content '.surum.txt' -Raw).Trim()}else{''}; Write-Host ('Latest on GitHub : ' + $sha + ' (' + $dt + ') - ' + $msg); if($loc){Write-Host ('Installed        : ' + $loc)}; if($loc -eq $sha){Write-Host '[OK] You are up to date.'} else {Write-Host '[!] A new version is available.'} } catch { Write-Host ('[ERROR] Could not check: ' + $_.Exception.Message) }"
echo.
set "INDIR="
set /p "INDIR=Download and install the latest version? (your settings are kept) (Y/N): "
if /i "%INDIR%"=="Y" (
    powershell -NoProfile -Command "$ErrorActionPreference='Stop'; $zip=Join-Path $env:TEMP 'pst_upd.zip'; $ext=Join-Path $env:TEMP 'pst_ext'; if(Test-Path $ext){Remove-Item $ext -Recurse -Force}; Invoke-WebRequest -Uri 'https://github.com/%REPO_OWNER%/%REPO_NAME%/archive/refs/heads/main.zip' -OutFile $zip -Headers @{'User-Agent'='persona-steam-tema'}; Expand-Archive -Path $zip -DestinationPath $ext -Force; $src=(Get-ChildItem $ext -Directory | Select-Object -First 1).FullName; $koru=@('bag.json','hava.json','kurulum.json','secili.txt','secili_jojo.txt','ses.txt','ses_ayari.json','varyasyon.txt','birak.txt','kayit.txt','nobetci_kayit.txt','nobetci_ilk.txt'); Get-ChildItem $src | Where-Object { $koru -notcontains $_.Name } | Copy-Item -Destination '.' -Recurse -Force; $r=Invoke-RestMethod -Uri 'https://api.github.com/repos/%REPO_OWNER%/%REPO_NAME%/commits/main' -Headers @{'User-Agent'='persona-steam-tema'}; Set-Content -Path '.surum.txt' -Value $r.sha.Substring(0,7); Remove-Item $zip,$ext -Recurse -Force; Write-Host '[OK] Update finished!'"
)
echo.
pause
goto menu

:tani
cls
echo [6] Preparing the debug report...
echo.
%PY_CMD% -c "import os, sys, winreg, subprocess; print('Python:', sys.executable, sys.version.split()[0]); print('CWD:', os.getcwd()); print('Files:', [f for f in ('steam_tema.py','tema.js','steam_nobetci.pyw','kayit.txt','nobetci_kayit.txt','kurulum.json') if os.path.exists(f)]); k=winreg.OpenKey(winreg.HKEY_CURRENT_USER, r'Software\Valve\Steam'); exe=winreg.QueryValueEx(k,'SteamExe')[0]; print('SteamExe:', exe, 'exists=', os.path.exists(exe)); out=subprocess.run(['powershell','-NoProfile','-Command',\"(Get-CimInstance Win32_Process -Filter \\\"name='steam.exe'\\\").CommandLine\"], capture_output=True, text=True).stdout.strip(); print('Steam cmd:', out or '(closed, or could not be read - it may run as admin)'); [print(f'\n--- {fn} (last 15 lines) ---\n' + ''.join(open(fn,encoding='utf8',errors='replace').readlines()[-15:])) for fn in ('kayit.txt','nobetci_kayit.txt') if os.path.exists(fn)]"
echo.
echo You can copy the output above and send it.
pause
goto menu
