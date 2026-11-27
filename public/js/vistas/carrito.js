/* ============================================================
   Vista: Carrito de compras (RF05, RF06, RF07)
   ============================================================ */
(function () {
  "use strict";
  var A = App.ayudas, h = A.h, ui = App.ui;

  function dibujar(app) {
    var lineas = App.carrito.lineas();
    var config = App.almacen.obtener("configuracion");
    if (!lineas.length) {
      app.innerHTML = '<h2>Tu carrito</h2><div class="panel centro"><p style="font-size:3rem;margin:10px 0">🛒</p>' +
        '<p>Tu carrito está vacío.</p><a class="boton primario" href="#/tienda">Ver el menú</a></div>';
      return;
    }
    var subtotal = App.carrito.subtotal();
    var falta = A.redondear(Number(config.pedidoMinimo || 0) - subtotal);

    app.innerHTML = '<div class="titulo-seccion"><h2>Tu carrito</h2><button class="peligro btn-chico" id="btnVaciar">Vaciar carrito</button></div>' +
      '<div class="rejilla-pago"><div class="panel">' +
      lineas.map(function (l) {
        var p = l.producto;
        return '<div class="linea-carrito">' +
          '<div class="miniatura">' + ui.imagenProducto(p) + "</div>" +
          "<div><b>" + h(p.nombre) + '</b><div class="gris pequeno">' + A.dinero(p.precio) + " c/u</div></div>" +
          '<div class="cantidad"><button class="secundario" data-cambiar="' + h(p.id) + '" data-d="-1" aria-label="Quitar uno">−</button>' +
          "<b>" + l.cantidad + "</b>" +
          '<button class="secundario" data-cambiar="' + h(p.id) + '" data-d="1" aria-label="Agregar uno" ' + (l.cantidad >= App.carrito.MAXIMO ? "disabled" : "") + ">+</button>" +
          '<button class="peligro btn-chico" data-quitar="' + h(p.id) + '">Eliminar</button></div>' +
          '<b class="derecha">' + A.dinero(l.subtotal) + "</b></div>";
      }).join("") +
      '<p class="mt"><a href="#/tienda">← Seguir comprando</a></p></div>' +
      '<div class="panel"><h3>Resumen</h3>' +
      '<div class="resumen-linea"><span>Productos (' + App.carrito.cantidadTotal() + ")</span><b>" + A.dinero(subtotal) + "</b></div>" +
      '<div class="resumen-linea gris"><span>Envío a domicilio</span><span>' + A.dinero(config.costoEnvio) + " (si corresponde)</span></div>" +
      '<div class="resumen-linea resumen-total"><span>Subtotal</span><span>' + A.dinero(subtotal) + "</span></div>" +
      (falta > 0 ? '<div class="aviso">El pedido mínimo es de ' + A.dinero(config.pedidoMinimo) + ". Te faltan " + A.dinero(falta) + ".</div>" : "") +
      '<button class="primario btn-bloque mt" id="btnContinuar" ' + (falta > 0 ? "disabled" : "") + ">Continuar con la compra</button>" +
      (App.auth.actual() ? "" : '<p class="gris pequeno centro">Para confirmar el pedido deberás iniciar sesión o crear una cuenta.</p>') +
      "</div></div>";

    app.querySelectorAll("[data-cambiar]").forEach(function (b) {
      b.onclick = function () { App.carrito.cambiar(b.getAttribute("data-cambiar"), Number(b.getAttribute("data-d"))); dibujar(app); };
    });
    app.querySelectorAll("[data-quitar]").forEach(function (b) {
      b.onclick = function () { App.carrito.quitar(b.getAttribute("data-quitar")); ui.notificar("Producto eliminado del carrito."); dibujar(app); };
    });
    document.getElementById("btnVaciar").onclick = async function () {
      if (await ui.confirmar("¿Desea quitar todos los productos del carrito?", "Vaciar", true)) { App.carrito.vaciar(); dibujar(app); }
    };
    document.getElementById("btnContinuar").onclick = function () { App.enrutador.ir("pago"); };
  }

  App.vistas.carrito = {
    titulo: "Carrito",
    render: async function (app) {
      await App.almacen.recargar("productos");
      dibujar(app);
    }
  };
})();
