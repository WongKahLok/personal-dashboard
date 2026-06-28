============================================================
 PERSONAL DASHBOARD - WINDOWS SETUP (no installs needed)
============================================================

This runs the FULL version on http://localhost so the
Excel-sync and "save document to a folder" features work.
It uses PowerShell, which is already built into Windows -
you do NOT need to install Python or anything else.


-------------------------------------------------
STEP 1 - Put the folder somewhere permanent
-------------------------------------------------
1. Unzip this folder if you haven't already.
2. Move the whole folder to a place you won't delete,
   for example:   Documents\Dashboard
   (Keep all the files together - index.html, the .jsx
    files, serve.ps1 and start-dashboard.bat must stay
    in the same folder.)


-------------------------------------------------
STEP 2 - Test it
-------------------------------------------------
1. Double-click  start-dashboard.bat
2. A small minimised window appears (that's the server -
   leave it running) and your browser opens the dashboard.
3. Use Microsoft Edge or Google Chrome as your browser so
   the "Sync to Excel" and "Save to laptop" folder pickers
   work. (Everything else works in any browser.)

   If Windows shows a blue "Windows protected your PC" box
   the first time, click "More info" -> "Run anyway".
   (This happens because the file came from a download.)


-------------------------------------------------
STEP 3 - Make it start automatically at login (GUI)
-------------------------------------------------
1. Right-click  start-dashboard.bat
      -> Show more options (Windows 11)
      -> Send to  ->  Desktop (create shortcut)
2. Press  Windows key + R , type:   shell:startup   , press Enter.
   (This opens your Startup folder.)
3. Drag the shortcut you made on the Desktop INTO that
   Startup folder.

Done. From now on, every time you log into Windows, the
server starts and the dashboard opens by itself.


-------------------------------------------------
To STOP it / undo autostart
-------------------------------------------------
- To stop the server now: close the minimised
  "Dashboard server" window in your taskbar.
- To stop it launching at login: go back to
  shell:startup  and delete the shortcut.


-------------------------------------------------
Notes
-------------------------------------------------
- Your data lives in the browser on this PC. Use
  "Sync to Excel" / "Save to laptop" to keep file copies.
- If port 8000 is ever busy, open start-dashboard.bat in
  Notepad and change 8000 to another number (e.g. 8080)
  in BOTH lines, then save.
- Prefer the one-file version instead? Use
  "Dashboard (standalone).html" - just double-click it.
  (Folder-picker saving is limited in that mode.)
============================================================
