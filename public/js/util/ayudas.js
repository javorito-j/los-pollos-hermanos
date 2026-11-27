/* ============================================================
   Funciones de ayuda generales: formato, validación, fechas,
   exportación de archivos e imágenes.
   ============================================================ */
window.App = window.App || {};

App.ayudas = (function () {
  "use strict";

  /** Escapa texto para insertarlo de forma segura en HTML (evita inyección de código). */
  function h(valor) {
    if (valor === null || valor === undefined) return "";
    return String(valor)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /** Redondea a 2 decimales evitando errores de coma flotante. */
  function redondear(n) {
    return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  }

  function dinero(n) {
    return "Bs " + redondear(n || 0).toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function id(prefijo) {
    return (prefijo || "id") + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  function sal() {
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  function hashClave(clave, salUsuario) {
    return App.sha256(salUsuario + "::" + clave);
  }

  function fechaHora(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    return d.toLocaleDateString("es-BO", { day: "2-digit", month: "2-digit", year: "numeric" }) +
      " " + d.toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit" });
  }

  function fecha(iso) {
    if (!iso) return "";
    return new Date(iso).toLocaleDateString("es-BO", { day: "2-digit", month: "2-digit", year: "numeric" });
  }

  /** Devuelve AAAA-MM-DD en hora local. */
  function claveDia(valor) {
    var d = valor ? new Date(valor) : new Date();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var dia = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + dia;
  }

  function sumarDias(fechaBase, dias) {
    var d = new Date(fechaBase);
    d.setDate(d.getDate() + dias);
    return d;
  }

  function slug(texto) {
    return String(texto || "")
      .toLowerCase()
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  }

  function normalizar(texto) {
    return String(texto || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  }

  var validar = {
    correo: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v).trim()); },
    /** Teléfonos de Bolivia: celulares de 8 dígitos (6 o 7 inicial) o fijos de 7 dígitos (2, 3 o 4 inicial). */
    telefono: function (v) {
      var limpio = String(v).replace(/[\s-]/g, "").replace(/^\+?591/, "");
      return /^[67]\d{7}$/.test(limpio) || /^[234]\d{6}$/.test(limpio);
    },
    clave: function (v) { return String(v).length >= 6; },
    texto: function (v, min) { return String(v || "").trim().length >= (min || 1); }
  };

  function limpiarTelefono(v) {
    return String(v).replace(/[\s-]/g, "").replace(/^\+?591/, "");
  }

  /** Descarga un texto como archivo. */
  function descargar(nombre, contenido, tipo) {
    var blob = new Blob([contenido], { type: tipo || "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 500);
  }

  /** Convierte filas en CSV (compatible con Excel en español: separador punto y coma). */
  function csv(encabezados, filas) {
    function celda(v) {
      var t = v === null || v === undefined ? "" : String(v);
      return /[";\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
    }
    var lineas = [encabezados.map(celda).join(";")];
    filas.forEach(function (f) { lineas.push(f.map(celda).join(";")); });
    return "﻿" + lineas.join("\r\n");
  }

  /** Reduce una imagen y la devuelve como texto base64 (para guardarla en JSON). */
  function reducirImagen(archivo, maximo) {
    maximo = maximo || 480;
    return new Promise(function (resolver, rechazar) {
      if (!archivo || !/^image\//.test(archivo.type)) { rechazar(new Error("El archivo no es una imagen.")); return; }
      var lector = new FileReader();
      lector.onerror = function () { rechazar(new Error("No se pudo leer la imagen.")); };
      lector.onload = function () {
        var img = new Image();
        img.onerror = function () { rechazar(new Error("Imagen no válida.")); };
        img.onload = function () {
          var escala = Math.min(1, maximo / Math.max(img.width, img.height));
          var lienzo = document.createElement("canvas");
          lienzo.width = Math.round(img.width * escala);
          lienzo.height = Math.round(img.height * escala);
          var ctx = lienzo.getContext("2d");
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, lienzo.width, lienzo.height);
          ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height);
          resolver(lienzo.toDataURL("image/jpeg", 0.8));
        };
        img.src = lector.result;
      };
      lector.readAsDataURL(archivo);
    });
  }

  function copiar(obj) { return JSON.parse(JSON.stringify(obj)); }

  return {
    h: h, redondear: redondear, dinero: dinero, id: id, sal: sal, hashClave: hashClave,
    fechaHora: fechaHora, fecha: fecha, claveDia: claveDia, sumarDias: sumarDias,
    slug: slug, normalizar: normalizar, validar: validar, limpiarTelefono: limpiarTelefono,
    descargar: descargar, csv: csv, reducirImagen: reducirImagen, copiar: copiar
  };
})();
