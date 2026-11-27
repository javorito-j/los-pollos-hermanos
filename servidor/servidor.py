#!/usr/bin/env python3
"""
Los Pollos Hermanos - Sistema Web de Ventas
Servidor local para macOS y Linux (usa solo la biblioteca estandar de Python 3).
- Sirve la aplicacion web desde la carpeta "public"
- Guarda los datos en archivos JSON dentro de la carpeta "datos"
"""
import http.server
import json
import os
import socketserver
import sys
import threading
import webbrowser
from urllib.parse import unquote, urlparse

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLICA = os.path.join(RAIZ, "public")
DATOS = os.path.join(RAIZ, "datos")
COLECCIONES = {"productos", "usuarios", "pedidos", "configuracion"}
os.makedirs(DATOS, exist_ok=True)
BLOQUEO = threading.Lock()


class Manejador(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=PUBLICA, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, formato, *args):
        sys.stdout.write("  %s\n" % (formato % args))

    def _json(self, codigo, datos):
        cuerpo = json.dumps(datos).encode("utf-8")
        self.send_response(codigo)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(cuerpo)))
        self.end_headers()
        self.wfile.write(cuerpo)

    def _coleccion(self):
        ruta = unquote(urlparse(self.path).path)
        if not ruta.startswith("/api/datos/"):
            return None
        nombre = ruta[len("/api/datos/"):]
        return nombre if nombre in COLECCIONES else None

    def do_GET(self):
        ruta = urlparse(self.path).path
        if ruta == "/api/estado":
            return self._json(200, {"ok": True, "modo": "servidor", "servidor": "python"})
        if ruta.startswith("/api/"):
            nombre = self._coleccion()
            if not nombre:
                return self._json(404, {"error": "Coleccion no valida"})
            archivo = os.path.join(DATOS, nombre + ".json")
            if not os.path.exists(archivo):
                return self._json(200, None)
            with BLOQUEO, open(archivo, "rb") as f:
                cuerpo = f.read()
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(cuerpo)))
            self.end_headers()
            self.wfile.write(cuerpo)
            return
        return super().do_GET()

    def do_PUT(self):
        nombre = self._coleccion()
        if not nombre:
            return self._json(404, {"error": "Coleccion no valida"})
        largo = int(self.headers.get("Content-Length", 0))
        cuerpo = self.rfile.read(largo)
        if not cuerpo:
            return self._json(400, {"error": "Contenido vacio"})
        archivo = os.path.join(DATOS, nombre + ".json")
        with BLOQUEO:
            with open(archivo + ".tmp", "wb") as f:
                f.write(cuerpo)
            os.replace(archivo + ".tmp", archivo)
        return self._json(200, {"ok": True})


class Servidor(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def main():
    numeros = [a for a in sys.argv[1:] if a.isdigit()]
    puerto = int(numeros[0]) if numeros else 8080
    servidor = None
    for p in range(puerto, puerto + 20):
        try:
            servidor = Servidor(("localhost", p), Manejador)
            puerto = p
            break
        except OSError:
            continue
    if servidor is None:
        print("No se pudo iniciar el servidor: todos los puertos estan ocupados.")
        sys.exit(1)

    direccion = "http://localhost:%d/" % puerto
    print("")
    print("  ==============================================")
    print("   LOS POLLOS HERMANOS - Sistema Web de Ventas")
    print("  ==============================================")
    print("   Sistema disponible en: " + direccion)
    print("   Datos guardados en:    " + DATOS)
    print("   Para detener el servidor presione Ctrl + C.")
    print("")
    if "--sin-navegador" not in sys.argv:
        threading.Timer(1.0, lambda: webbrowser.open(direccion)).start()
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        print("\n  Servidor detenido.")
    finally:
        servidor.server_close()


if __name__ == "__main__":
    main()
