/* ============================================================
   Vista: Mis pedidos del cliente (RF11)
   ============================================================ */
(function () {
  "use strict";
  var A = App.ayudas, h = A.h, ui = App.ui, P = App.pedidos;
  var temporizador = null;

  /** Tarjeta de pedido reutilizada también en "Seguir pedido". */
  function tarjetaPedido(p, conAcciones) {
    var pasos = P.pasos(p);
    var indice = pasos.indexOf(p.estado);
    var progreso = p.estado === "Cancelado" ? "" :
      '<div class="progreso">' + pasos.map(function (_, i) { return '<span class="' + (i <= indice ? "hecho" : "") + '"></span>'; }).join("") + "</div>" +
      '<div class="gris pequeno">' + pasos.map(function (s, i) { return i === indice ? "<b>" + h(s) + "</b>" : h(s); }).join(" → ") + "</div>";
    return '<div class="tarjeta-pedido"><div class="cabecera"><div><b style="font-size:1.1rem">' + h(p.codigo) + "</b> · " +
      '<span class="gris">' + A.fechaHora(p.fecha) + "</span></div>" + ui.etiquetaEstado(p.estado) + "</div>" + progreso +
      '<p class="gris pequeno mt">' + p.items.map(function (i) { return i.cantidad + " × " + h(i.nombre); }).join(", ") + "</p>" +
      '<div class="cabecera"><span class="pequeno">' + h(P.ENTREGAS[p.entrega]) + " · " + h(P.METODOS_PAGO[p.pago]) +
      (p.pago !== "efectivo" ? (p.pagoVerificado ? ' · <span style="color:var(--verde)">Pago verificado</span>' : " · Pago pendiente de verificación") : "") +
      '</span><b class="precio">' + A.dinero(p.total) + "</b></div>" +
      (conAcciones ? '<div class="grupo-botones mt">' +
        '<button class="secundario btn-chico" data-detalle="' + h(p.id) + '">Ver detalle</button>' +
        '<button class="secundario btn-chico" data-repetir="' + h(p.id) + '">Volver a pedir</button>' +
        (p.estado === "Recibido" ? '<button class="peligro btn-chico" data-cancelar="' + h(p.id) + '">Cancelar pedido</button>' : "") +
        "</div>" : "") + "</div>";
  }

  function detallePedido(p) {
    return '<table><thead><tr><th>Producto</th><th>Cant.</th><th>Precio</th><th class="derecha">Subtotal</th></tr></thead><tbody>' +
      p.items.map(function (i) {
        return "<tr><td>" + h(i.nombre) + "</td><td>" + i.cantidad + "</td><td>" + A.dinero(i.precio) + '</td><td class="derecha">' + A.dinero(i.subtotal) + "</td></tr>";
      }).join("") +
      '<tr><td colspan="3">Subtotal</td><td class="derecha">' + A.dinero(p.subtotal) + "</td></tr>" +
      '<tr><td colspan="3">Envío</td><td class="derecha">' + A.dinero(p.costoEnvio) + "</td></tr>" +
      '<tr><td colspan="3"><b>Total</b></td><td class="derecha"><b>' + A.dinero(p.total) + "</b></td></tr></tbody></table>" +
      '<p class="pequeno mt"><b>Recibe:</b> ' + h(p.cliente.nombre) + " · " + h(p.cliente.telefono) +
      (p.entrega === "domicilio" ? "<br><b>Dirección:</b> " + h(p.direccion) + (p.referencia ? " (" + h(p.referencia) + ")" : "") : "") +
      (p.notas ? "<br><b>Notas:</b> " + h(p.notas) : "") + "</p>" +
      "<h4>Historial del pedido</h4><ul class=\"linea-tiempo\">" +
      p.historial.map(function (x) {
        return "<li><b>" + h(x.motivo || x.estado) + '</b><div class="gris pequeno">' + A.fechaHora(x.fecha) + "</div></li>";
      }).join("") + "</ul>";
  }

  async function dibujar(app) {
    await App.almacen.recargar("pedidos");
    var u = App.auth.actual();
    var lista = P.delCliente(u.id);
    var activos = lista.filter(function (p) { return ["Entregado", "Cancelado"].indexOf(p.estado) === -1; });
    var anteriores = lista.filter(function (p) { return ["Entregado", "Cancelado"].indexOf(p.estado) !== -1; });

    app.innerHTML = '<div class="titulo-seccion"><h2>Mis pedidos</h2><button class="secundario btn-chico" id="btnActualizar">↻ Actualizar</button></div>' +
      (lista.length ? "" : '<div class="panel centro"><p>Aún no realizaste pedidos.</p><a class="boton primario" href="#/tienda">Ver el menú</a></div>') +
      (activos.length ? "<h3>En curso</h3>" + activos.map(function (p) { return tarjetaPedido(p, true); }).join("") : "") +
      (anteriores.length ? '<h3 class="mt">Anteriores</h3>' + anteriores.map(function (p) { return tarjetaPedido(p, true); }).join("") : "");

    document.getElementById("btnActualizar").onclick = function () { dibujar(app); };
    app.onclick = async function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      var idP = b.getAttribute("data-detalle") || b.getAttribute("data-repetir") || b.getAttribute("data-cancelar");
      var p = lista.find(function (x) { return x.id === idP; });
      if (!p) return;
      if (b.hasAttribute("data-detalle")) ui.abrirModal("Pedido " + p.codigo, detallePedido(p), { sinFoco: true });
      if (b.hasAttribute("data-repetir")) {
        var agregados = 0;
        p.items.forEach(function (i) {
          var prod = App.almacen.obtener("productos").find(function (x) { return x.id === i.productoId && x.activo; });
          if (prod) { App.carrito.fijar(prod.id, i.cantidad); agregados++; }
        });
        if (agregados) { ui.notificar("Productos agregados al carrito con los precios actuales.", "exito"); App.enrutador.ir("carrito"); }
        else ui.notificar("Los productos de este pedido ya no están disponibles.", "error");
      }
      if (b.hasAttribute("data-cancelar")) {
        if (!(await ui.confirmar("¿Desea cancelar el pedido " + p.codigo + "?", "Cancelar pedido", true))) return;
        try {
          await P.cancelarPorCliente(p.id);
          ui.notificar("Pedido cancelado.", "exito");
          dibujar(app);
        } catch (err) { ui.notificar(err.message, "error"); }
      }
    };
  }

  App.vistasComunes = { tarjetaPedido: tarjetaPedido, detallePedido: detallePedido };

  App.vistas["mis-pedidos"] = {
    titulo: "Mis pedidos",
    render: async function (app) {
      await App.almacen.recargar("productos");
      await dibujar(app);
      temporizador = setInterval(function () {
        if (document.getElementById("modal").classList.contains("oculto")) dibujar(app);
      }, 20000);
    },
    salir: function () { clearInterval(temporizador); document.getElementById("app").onclick = null; }
  };
})();
