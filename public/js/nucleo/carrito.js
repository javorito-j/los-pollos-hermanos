/* ============================================================
   Carrito de compras (se guarda en el navegador del cliente).
   ============================================================ */
window.App = window.App || {};

App.carrito = (function () {
  "use strict";
  var A = App.ayudas;
  var CLAVE = "lph_carrito";
  var MAXIMO_POR_PRODUCTO = 20;

  function leer() {
    try { return JSON.parse(localStorage.getItem(CLAVE) || "{}") || {}; } catch (e) { return {}; }
  }

  function guardar(c) {
    localStorage.setItem(CLAVE, JSON.stringify(c));
    document.dispatchEvent(new CustomEvent("carrito-cambio"));
  }

  function fijar(idProducto, cantidad) {
    var c = leer();
    cantidad = Math.floor(Number(cantidad) || 0);
    if (cantidad <= 0) delete c[idProducto];
    else c[idProducto] = Math.min(cantidad, MAXIMO_POR_PRODUCTO);
    guardar(c);
    return c[idProducto] || 0;
  }

  function agregar(idProducto, cantidad) {
    var c = leer();
    var actual = c[idProducto] || 0;
    if (actual >= MAXIMO_POR_PRODUCTO) throw new Error("Puede pedir como máximo " + MAXIMO_POR_PRODUCTO + " unidades de un mismo producto.");
    return fijar(idProducto, actual + (cantidad || 1));
  }

  function cambiar(idProducto, delta) {
    var c = leer();
    return fijar(idProducto, (c[idProducto] || 0) + delta);
  }

  function quitar(idProducto) { fijar(idProducto, 0); }
  function vaciar() { guardar({}); }

  /** Líneas del carrito con los datos y precios vigentes del catálogo. */
  function lineas() {
    var c = leer();
    var productos = App.almacen.obtener("productos") || [];
    var resultado = [];
    var cambio = false;
    Object.keys(c).forEach(function (idP) {
      var p = productos.find(function (x) { return x.id === idP; });
      if (!p || !p.activo) { delete c[idP]; cambio = true; return; }
      resultado.push({ producto: p, cantidad: c[idP], subtotal: A.redondear(p.precio * c[idP]) });
    });
    if (cambio) guardar(c);
    return resultado;
  }

  function subtotal() { return A.redondear(lineas().reduce(function (s, l) { return s + l.subtotal; }, 0)); }
  function cantidadTotal() { var c = leer(); return Object.keys(c).reduce(function (s, k) { return s + c[k]; }, 0); }

  return {
    agregar: agregar, cambiar: cambiar, fijar: fijar, quitar: quitar, vaciar: vaciar,
    lineas: lineas, subtotal: subtotal, cantidadTotal: cantidadTotal, MAXIMO: MAXIMO_POR_PRODUCTO
  };
})();
