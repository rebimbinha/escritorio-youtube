@echo off
chcp 65001 >nul
title Meu escritorio
cd /d "%~dp0"
where node >nul 2>nul || (echo Falta instalar o Node, um programa gratuito. Baixe em https://nodejs.org e abra este arquivo de novo. & pause & exit /b 1)
node "escritorio\servidor.mjs" --ensaio --abrir
if errorlevel 1 pause
