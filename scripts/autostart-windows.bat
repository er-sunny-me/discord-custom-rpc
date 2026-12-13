@echo off
rem Xyz RPC - start automatically when you log in to Windows.
rem Creates a shortcut in your Startup folder. Run once; delete the
rem shortcut from shell:startup to undo. No admin rights needed.
setlocal
set "APP_DIR=%~dp0.."
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ws = New-Object -ComObject WScript.Shell;" ^
  "$startup = [IO.Path]::Combine($env:APPDATA,'Microsoft\Windows\Start Menu\Programs\Startup');" ^
  "$old = [IO.Path]::Combine($startup,'Discord Custom RPC.lnk');" ^
  "if (Test-Path $old) { Remove-Item $old };" ^
  "$lnk = $ws.CreateShortcut([IO.Path]::Combine($startup,'Xyz RPC.lnk'));" ^
  "$lnk.TargetPath = 'pythonw.exe';" ^
  "$lnk.Arguments = '\"%APP_DIR%\main.py\" run';" ^
  "$lnk.WorkingDirectory = '%APP_DIR%';" ^
  "$lnk.Save()"
echo Done. Xyz RPC will start on login (config.json in %APP_DIR%).
echo Tip: use "main.py dashboard" in the shortcut if you want the web UI too.
pause
