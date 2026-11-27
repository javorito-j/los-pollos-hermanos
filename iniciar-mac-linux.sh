#!/bin/sh
# Inicia el Sistema Web de Ventas - Los Pollos Hermanos (macOS / Linux)
cd "$(dirname "$0")"
if command -v python3 >/dev/null 2>&1; then
  python3 servidor/servidor.py "$@"
elif command -v python >/dev/null 2>&1; then
  python servidor/servidor.py "$@"
else
  echo "No se encontro Python 3. Abra el archivo public/index.html directamente en el navegador (modo local)."
fi
