/* ============================================================
   Componentes de interfaz: notificaciones, ventanas modales,
   confirmaciones y fragmentos HTML reutilizables.
   ============================================================ */
window.App = window.App || {};

App.ui = (function () {
  "use strict";
  var h = App.ayudas.h;

  function notificar(mensaje, tipo) {
    var caja = document.getElementById("notificaciones");
    var el = document.createElement("div");
    el.className = "notificacion " + (tipo || "");
    el.textContent = mensaje;
    caja.appendChild(el);
    setTimeout(function () { el.style.opacity = "0"; el.style.transition = "opacity .3s"; }, 3200);
    setTimeout(function () { el.remove(); }, 3600);
  }

  var alCerrar = null;

  function abrirModal(titulo, contenidoHtml, opciones) {
    opciones = opciones || {};
    var fondo = document.getElementById("modal");
    fondo.innerHTML =
      '<div class="modal ' + (opciones.ancho ? "ancho" : "") + '">' +
      '<div class="modal-cabecera"><h3>' + h(titulo) + '</h3>' +
      '<button class="modal-cerrar no-imprimir" data-cerrar-modal aria-label="Cerrar">×</button></div>' +
      '<div class="modal-cuerpo">' + contenidoHtml + "</div></div>";
    fondo.classList.remove("oculto");
    document.body.style.overflow = "hidden";
    alCerrar = opciones.alCerrar || null;
    var primero = fondo.querySelector("input, select, textarea");
    if (primero && !opciones.sinFoco) setTimeout(function () { primero.focus(); }, 50);
    return fondo.querySelector(".modal-cuerpo");
  }

  function cerrarModal() {
    var fondo = document.getElementById("modal");
    if (fondo.classList.contains("oculto")) return;
    fondo.classList.add("oculto");
    fondo.innerHTML = "";
    document.body.style.overflow = "";
    if (alCerrar) { var f = alCerrar; alCerrar = null; f(); }
  }

  document.addEventListener("click", function (e) {
    if (e.target.matches("[data-cerrar-modal]") || e.target.id === "modal") cerrarModal();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") cerrarModal(); });

  /** Confirmación con ventana propia. Devuelve una promesa con true/false. */
  function confirmar(mensaje, textoBoton, peligro) {
    return new Promise(function (resolver) {
      var resuelto = false;
      var cuerpo = abrirModal("Confirmar acción",
        "<p>" + h(mensaje) + "</p>" +
        '<div class="grupo-botones derecha" style="justify-content:flex-end">' +
        '<button class="secundario" data-r="no">Cancelar</button>' +
        '<button class="' + (peligro ? "peligro" : "primario") + '" data-r="si">' + h(textoBoton || "Aceptar") + "</button></div>",
        { sinFoco: true, alCerrar: function () { if (!resuelto) { resuelto = true; resolver(false); } } });
      cuerpo.querySelectorAll("[data-r]").forEach(function (b) {
        b.onclick = function () {
          resuelto = true;
          var r = b.getAttribute("data-r") === "si";
          cerrarModal();
          resolver(r);
        };
      });
    });
  }

  /** Obtiene los valores de un formulario como objeto. */
  function datosFormulario(form) {
    var datos = {};
    new FormData(form).forEach(function (valor, clave) { datos[clave] = typeof valor === "string" ? valor.trim() : valor; });
    return datos;
  }

  /** Muestra los errores de validación debajo de cada campo. Devuelve true si no hay errores. */
  function mostrarErrores(form, errores) {
    form.querySelectorAll(".error-campo").forEach(function (e) { e.remove(); });
    var claves = Object.keys(errores || {});
    claves.forEach(function (clave) {
      var campo = form.querySelector('[name="' + clave + '"]');
      var div = document.createElement("div");
      div.className = "error-campo";
      div.textContent = errores[clave];
      if (campo) {
        var destino = campo.closest(".opciones") || campo;
        destino.insertAdjacentElement("afterend", div);
      } else {
        form.insertAdjacentElement("afterbegin", div);
      }
    });
    if (claves.length) {
      var primero = form.querySelector('[name="' + claves[0] + '"]');
      if (primero && primero.focus) primero.focus();
    }
    return claves.length === 0;
  }

  function imagenProducto(p, clase) {
    if (p && p.imagen) return '<img src="' + h(p.imagen) + '" alt="' + h(p.nombre) + '" class="' + (clase || "") + '">';
    return h((p && p.emoji) || "🍗");
  }

  function etiquetaEstado(estado) {
    return '<span class="estado estado-' + App.ayudas.slug(estado) + '">' + h(estado) + "</span>";
  }

  /** Dibujo de barras horizontales simple. */
  function barras(filas, formato) {
    if (!filas.length) return '<p class="gris">Sin datos para el periodo seleccionado.</p>';
    var max = Math.max.apply(null, filas.map(function (f) { return f.valor; })) || 1;
    return '<div class="barras">' + filas.map(function (f) {
      var ancho = f.valor > 0 ? Math.max(2, Math.round((f.valor / max) * 100)) : 0;
      return '<div class="barra-fila"><span title="' + h(f.etiqueta) + '">' + h(f.etiqueta) + "</span>" +
        '<div class="barra-fondo"><div class="barra-relleno" style="width:' + ancho + '%"></div></div>' +
        '<span class="derecha negrita">' + h(formato ? formato(f.valor) : f.valor) + "</span></div>";
    }).join("") + "</div>";
  }

  /** Código QR de referencia (decorativo) cuando el administrador aún no cargó el QR real. */
  function qrReferencial(texto) {
    var n = 25, celda = 4, semilla = 0, i;
    for (i = 0; i < texto.length; i++) semilla = (semilla * 31 + texto.charCodeAt(i)) >>> 0;
    function azar() { semilla = (semilla * 1103515245 + 12345) >>> 0; return semilla / 4294967296; }
    var rects = "";
    function esquina(x, y) {
      rects += '<rect x="' + x * celda + '" y="' + y * celda + '" width="' + 7 * celda + '" height="' + 7 * celda + '" fill="#111"/>' +
        '<rect x="' + (x + 1) * celda + '" y="' + (y + 1) * celda + '" width="' + 5 * celda + '" height="' + 5 * celda + '" fill="#fff"/>' +
        '<rect x="' + (x + 2) * celda + '" y="' + (y + 2) * celda + '" width="' + 3 * celda + '" height="' + 3 * celda + '" fill="#111"/>';
    }
    for (var y = 0; y < n; y++) {
      for (var x = 0; x < n; x++) {
        var enEsquina = (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
        if (!enEsquina && azar() > 0.52) rects += '<rect x="' + x * celda + '" y="' + y * celda + '" width="' + celda + '" height="' + celda + '" fill="#111"/>';
      }
    }
    esquina(0, 0); esquina(n - 7, 0); esquina(0, n - 7);
    return '<svg viewBox="-4 -4 ' + (n * celda + 8) + " " + (n * celda + 8) + '" xmlns="http://www.w3.org/2000/svg"><rect x="-4" y="-4" width="' + (n * celda + 8) + '" height="' + (n * celda + 8) + '" fill="#fff"/>' + rects + "</svg>";
  }

  return {
    notificar: notificar, abrirModal: abrirModal, cerrarModal: cerrarModal, confirmar: confirmar,
    datosFormulario: datosFormulario, mostrarErrores: mostrarErrores, imagenProducto: imagenProducto, etiquetaEstado: etiquetaEstado,
    barras: barras, qrReferencial: qrReferencial
  };
})();
