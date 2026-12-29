# Persona + JoJo Steam Theme

**English** | [Türkçe](README.tr.md)

A costumed, voiced and animated theme for the Windows Steam client, based on **Persona** (`P3R` / `P4G` / `P5R`) and **JoJo's Bizarre Adventure** (`Part 2` / `Part 5` / `Part 7`).

**It does not touch any Steam files.** It needs no extra Python packages, only the standard library.

## Features
- **6 costumes in 2 sets:** switch between **Persona** (`Makoto` / `Yu` / `Joker`) and **JoJo** (`Joseph` / `Giorno` / `Johnny`) with one click inside Steam.
- **Real Rank Up scenes:** every game goes from Rank 1 to Rank Max as you play it. Persona costumes use the Rank Up animations of P3R, P4G and P5R with your game's name and card. JoJo costumes use eyecatch scenes from the anime and character lines.
- **Tarot reading ("What to play?"):** the cards are shuffled and pick a game from your library. The character on the card speaks Japanese, with the line in English on screen.
- **Live player count:** the game page shows how many people are playing right now, next to your play time.
- **Dark Hour:** with the Makoto costume, P3R's Dark Hour transition plays at midnight and Steam stays green for an hour. Click the date in the top right corner to preview it.
- **Sound panel:** separate levels for master, clicks, transitions, play button, characters and tarot / Rank Up, or mute everything.
- **Security watchdog:** Steam's local developer port (`127.0.0.1`) is opened on a random port. If anything else connects to it, Steam is closed automatically.
- **One-click undo and updates** from `START.bat`. Updates keep your personal settings.

## Requirements
- Windows 10 / 11
- [Python 3.10+](https://www.python.org/downloads/) (tick `Add python.exe to PATH`)
- Steam (found automatically through the Windows registry)

## How to use
1. Download the repository (`Code → Download ZIP`, or `git clone https://github.com/lantimos/persona-steam-tema.git`).
2. If you downloaded the ZIP, extract it, then double-click **`START.bat`**:
   - **`[1] Start the theme`**: temporary. The theme is on while the black window is open.
   - **`[2] Install permanently`**: the theme loads whenever Steam starts. Adds `Steam Themed` and `Steam Unthemed` shortcuts to your desktop.
   - **`[3] Open Steam without the theme`**: use this before playing games with anti-cheat, such as CS2.
   - **`[4] Undo everything`**: removes the startup entry, the shortcuts and the watcher (`UNINSTALL.bat` does the same).
   - **`[5] Check GitHub for updates`**
   - **`[6] Debug report`**: if something is wrong, run this and paste the output into an issue.

## Language
The theme is Turkish if your Steam is in Turkish, and English otherwise. To choose yourself, put a file called `dil.txt` containing `en` or `tr` in the theme folder.

Play time and ranks are read from the game page, so for now they only work when Steam itself is in English or Turkish.

## Adding your own costume
Create a new folder in `temalar/` and put a picture called `ana.jpg` (1920×1080 or larger) in it. The colors are taken from the picture. You can also add `oyun.jpg`, `sol.jpg`, `oyna.webp`, animated `.webm` clips, sounds and an `ayar.json`.

## Notes
- Before playing competitive games with anti-cheat (such as CS2), close Steam and open it with the **`Steam Unthemed`** shortcut or `START.bat → [3]`.
- The Store and Community web pages are not themed, only the library and the friends / chat windows.
