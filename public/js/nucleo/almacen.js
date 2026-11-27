/* ============================================================
   Almacén de datos.
   - Modo servidor: los datos se guardan en archivos JSON de la
     carpeta "datos" mediante el servidor local (/api/datos/...).
   - Modo local: si se abre index.html sin servidor, los datos se
     guardan en el almacenamiento del navegador (localStorage).
   No se utiliza ninguna base de datos.
   ============================================================ */
window.App = window.App || {};

App.almacen = (function () {
  "use strict";

  var COLECCIONES = ["productos", "usuarios", "pedidos", "configuracion"];
  var PREFIJO_LOCAL = "lph_datos_";
  var modo = "local";
  var cache = {};

  async function detectarServidor() {
    if (location.protocol === "file:") return false;
    try {
      var r = await fetch("api/estado", { cache: "no-store" });
      if (!r.ok) return false;
      var d = await r.json();
      return !!d.ok;
    } catch (e) {
      return false;
    }
  }

  async function leer(nombre) {
    if (modo === "servidor") {
      var r = await fetch("api/datos/" + nombre, { cache: "no-store" });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error("No se pudo leer " + nombre + " (código " + r.status + ")");
      var texto = await r.text();
      return texto ? JSON.parse(texto) : null;
    }
    var bruto = localStorage.getItem(PREFIJO_LOCAL + nombre);
    return bruto ? JSON.parse(bruto) : null;
  }

  async function escribir(nombre, datos) {
    var texto = JSON.stringify(datos, null, 2);
    if (modo === "servidor") {
      var r = await fetch("api/datos/" + nombre, {
        method: "PUT",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: texto
      });
      if (!r.ok) throw new Error("No se pudo guardar " + nombre + " (código " + r.status + ")");
    } else {
      try {
        localStorage.setItem(PREFIJO_LOCAL + nombre, texto);
      } catch (e) {
        throw new Error("El almacenamiento del navegador está lleno. Use imágenes más pequeñas o el servidor local.");
      }
    }
  }

  async function iniciar() {
    modo = (await detectarServidor()) ? "servidor" : "local";
    var semilla = null;
    for (var i = 0; i < COLECCIONES.length; i++) {
      var nombre = COLECCIONES[i];
      var datos = await leer(nombre);
      if (datos === null) {
        semilla = semilla || App.semilla.generar();
        datos = semilla[nombre];
        await escribir(nombre, datos);
      }
      cache[nombre] = datos;
    }
    return modo;
  }

  /** Devuelve los datos en memoria de una colección. */
  function obtener(nombre) { return cache[nombre]; }

  /** Vuelve a leer una colección desde su origen (útil para ver pedidos nuevos). */
  async function recargar(nombre) {
    var datos = await leer(nombre);
    if (datos !== null) cache[nombre] = datos;
    return cache[nombre];
  }

  /**
   * Modifica una colección de forma segura:
   * 1) lee la versión más reciente, 2) aplica el cambio, 3) la guarda.
   * La función "cambio" recibe los datos y puede devolver un resultado.
   */
  async function modificar(nombre, cambio) {
    var actuales = await leer(nombre);
    if (actuales === null) actuales = cache[nombre];
    var resultado = cambio(actuales);
    await escribir(nombre, actuales);
    cache[nombre] = actuales;
    return resultado;
  }

  /** Copia de seguridad completa en un solo objeto. */
  async function exportar() {
    var copia = { sistema: "Los Pollos Hermanos - Sistema Web de Ventas", fecha: new Date().toISOString() };
    for (var i = 0; i < COLECCIONES.length; i++) copia[COLECCIONES[i]] = await recargar(COLECCIONES[i]);
    return copia;
  }

  async function importar(copia) {
    COLECCIONES.forEach(function (n) {
      if (copia[n] === undefined) throw new Error("La copia de seguridad no contiene la colección \"" + n + "\".");
    });
    for (var i = 0; i < COLECCIONES.length; i++) {
      await escribir(COLECCIONES[i], copia[COLECCIONES[i]]);
      cache[COLECCIONES[i]] = copia[COLECCIONES[i]];
    }
  }

  async function restablecer() {
    var semilla = App.semilla.generar();
    for (var i = 0; i < COLECCIONES.length; i++) {
      await escribir(COLECCIONES[i], semilla[COLECCIONES[i]]);
      cache[COLECCIONES[i]] = semilla[COLECCIONES[i]];
    }
  }

  return {
    iniciar: iniciar, obtener: obtener, recargar: recargar, modificar: modificar,
    exportar: exportar, importar: importar, restablecer: restablecer,
    modo: function () { return modo; }
  };
})();
