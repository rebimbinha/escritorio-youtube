@echo off
chcp 65001 >nul
title Meu escritorio
cd /d "%~dp0"
if exist "escritorio\servidor.mjs" goto node
echo.
echo  Esta pasta ainda esta compactada.
echo  Clique com o botao direito no ZIP, escolha "Extrair tudo" e abra este arquivo na pasta nova.
echo.
pause
exit /b 1

:node
set "NODE=node"
call :serve
if not errorlevel 1 goto abrir
set "NODE=%ProgramFiles%\nodejs\node.exe"
call :serve
if not errorlevel 1 goto abrir
echo.
echo  Falta so um programa gratuito para o escritorio abrir: o Node.js.
echo  O Windows pode pedir a sua permissao.
echo.
choice /c SN /m "Posso instalar agora"
if errorlevel 2 goto sozinho
winget install --id OpenJS.NodeJS.LTS --exact --source winget --accept-package-agreements --accept-source-agreements
call :serve
if not errorlevel 1 goto abrir

:sozinho
echo.
echo  Sem o Node.js o escritorio nao abre. Baixe em https://nodejs.org e abra este arquivo de novo.
echo.
pause
exit /b 1

:abrir
"%NODE%" "escritorio\servidor.mjs" --abrir
if errorlevel 1 pause
exit /b

:serve
"%NODE%" -e "process.exit(parseInt(process.versions.node)>=20?0:1)" >nul 2>nul
exit /b
