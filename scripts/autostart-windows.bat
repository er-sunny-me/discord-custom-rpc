@echo off
rem Discord Custom RPC - start automatically when you log in to Windows.
rem Creates a shortcut in your Startup folder. Run once; delete the
rem shortcut from shell:startup to undo. No admin rights needed.
setlocal
set "APP_DIR=%~dp0.."
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ws = New-Object -ComObject WScript.Shell;" ^
  "$lnk = $ws.CreateShortcut([IO.Path]::Combine($env:APPDATA,'Microsoft\Windows\Start Menu\Programs\Startup','Discord Custom RPC.lnk'));" ^
  "$lnk.TargetPath = 'pythonw.exe';" ^
  "$lnk.Arguments = '\"%APP_DIR%\main.py\" run';" ^
  "$lnk.WorkingDirectory = '%APP_DIR%';" ^
  "$lnk.Save()"
echo Done. Discord Custom RPC will start on login (config.json in %APP_DIR%).
echo Tip: use "main.py dashboard" in the shortcut if you want the web UI too.
pause
