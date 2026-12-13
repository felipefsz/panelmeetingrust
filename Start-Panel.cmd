@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Control-Panel.ps1" -Action health
if not errorlevel 1 goto connected

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Control-Panel.ps1" -Action start
set "exitCode=%ERRORLEVEL%"
if not "%exitCode%"=="0" goto startup_error
goto connected

:startup_error
echo(
echo(O painel não conseguiu iniciar. Código: %exitCode%
echo(Verifique a mensagem acima e mantenha esta janela aberta para consulta.
pause
endlocal
exit /b %exitCode%

:connected
cls
echo(Painel OBS Reunião está em execução.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Control-Panel.ps1" -Action info
set "openPanel="
set /p "openPanel=Deseja abrir o painel no navegador agora? [S/n]: "
if "%openPanel%"=="" goto open_panel
if /I "%openPanel%"=="s" goto open_panel
if /I "%openPanel%"=="sim" goto open_panel
goto menu

:open_panel
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Control-Panel.ps1" -Action open

:menu
echo(
echo([1] Abrir painel no navegador
echo([2] Abrir saída do OBS para teste
echo([3] Atualizar semana agora
echo([4] Ver informações
echo([0] Encerrar servidor
set "menuOption="
set /p "menuOption=Digite uma opção: "
if "%menuOption%"=="1" goto menu_open
if "%menuOption%"=="2" goto menu_overlay
if "%menuOption%"=="3" goto menu_refresh
if "%menuOption%"=="4" goto menu_info
if "%menuOption%"=="0" goto menu_shutdown
echo(Opção inválida.
goto menu

:menu_open
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Control-Panel.ps1" -Action open
goto menu

:menu_refresh
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Control-Panel.ps1" -Action refresh
goto menu

:menu_overlay
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Control-Panel.ps1" -Action overlay
goto menu

:menu_info
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Control-Panel.ps1" -Action info
goto menu

:menu_shutdown
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Control-Panel.ps1" -Action shutdown
endlocal
exit /b 0
