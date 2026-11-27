@echo off
title Los Pollos Hermanos - Servidor
cd /d "%~dp0"
echo Iniciando el Sistema Web de Ventas - Los Pollos Hermanos...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0servidor\servidor.ps1"
pause
