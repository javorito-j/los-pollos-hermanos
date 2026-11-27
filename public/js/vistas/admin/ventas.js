/* ============================================================
   Administración: Historial de ventas (RF15)
   Se consideran ventas los pedidos entregados.
   ============================================================ */
(function () {
  "use strict";
  var A = App.ayudas, h = A.h, ui = App.ui, P = App.pedidos;
  var filtro = { desde: "", hasta: "", pago: "" };

  function ventas() {
    var lista = P.todos().filter(function (p) { return p.estado === "Entregado"; });
    if (filtro.pago) lista = lista.filter(function (p) { return p.pago === filtro.pago; });
    return P.enRango(lista, filtro.desde, filtro.hasta);
  }

  function fechaEntrega(p) {
    var e = p.historial.filter(function (x) { return x.estado === "Entregado"; }).pop();
    return e ? e.fecha : p.fecha;
  }

  function dibujar() {
    var lista = ventas();
    var total = lista.reduce(function (s, p) { return s + p.total; }, 0);
    var envios = lista.reduce(function (s, p) { return s + p.costoEnvio; }, 0);
    document.getElementById("resumenVentas").innerHTML =
      '<div class="indicador"><div class="etiqueta">Ventas registradas</div><div class="valor">' + lista.length + "</div></div>" +
      '<div class="indicador"><div class="etiqueta">Total vendido</div><div class="valor">' + A.dinero(total) + "</div></div>" +
      '<div class="indicador"><div class="etiqueta">Ingresos por envíos</div><div class="valor">' + A.dinero(envios) + "</div></div>" +
      '<div class="indicador"><div class="etiqueta">Ticket promedio</div><div class="valor">' + A.dinero(lista.length ? total / lista.length : 0) + "</div></div>";
    document.getElementById("tablaVentas").innerHTML = lista.length ? lista.map(function (p) {
      return "<tr><td><b>" + h(p.codigo) + "</b></td><td>" + A.fechaHora(p.fecha) + "</td><td>" + A.fechaHora(fechaEntrega(p)) + "</td><td>" + h(p.cliente.nombre) + "</td>" +
        '<td class="pequeno">' + p.items.map(function (i) { return i.cantidad + "× " + h(i.nombre); }).join(", ") + "</td>" +
        "<td>" + h(P.METODOS_PAGO[p.pago]) + '</td><td class="derecha"><b>' + A.dinero(p.total) + "</b></td></tr>";
    }).join("") : '<tr><td colspan="7" class="centro gris">No hay ventas en el periodo seleccionado.</td></tr>';
  }

  function exportar() {
    var filas = ventas().map(function (p) {
      return [p.codigo, A.fechaHora(p.fecha), A.fechaHora(fechaEntrega(p)), p.cliente.nombre, p.cliente.telefono, P.ENTREGAS[p.entrega], P.METODOS_PAGO[p.pago],
        p.items.map(function (i) { return i.cantidad + "x " + i.nombre; }).join(" | "), p.subtotal.toFixed(2), p.costoEnvio.toFixed(2), p.total.toFixed(2)];
    });
    A.descargar("historial_ventas_" + A.claveDia() + ".csv",
      A.csv(["Código", "Fecha pedido", "Fecha entrega", "Cliente", "Teléfono", "Entrega", "Pago", "Productos", "Subtotal (Bs)", "Envío (Bs)", "Total (Bs)"], filas), "text/csv;charset=utf-8");
  }

  App.vistasAdmin.ventas = {
    render: async function (c) {
      await App.almacen.recargar("pedidos");
      if (!filtro.desde) filtro.desde = A.claveDia(A.sumarDias(new Date(), -29));
      if (!filtro.hasta) filtro.hasta = A.claveDia();
      c.innerHTML = '<div class="titulo-seccion"><h2>Historial de ventas</h2><button class="secundario btn-chico" id="btnExportarVentas">⬇ Exportar CSV</button></div>' +
        '<div class="panel"><div class="fila">' +
        '<div><label>Desde</label><input type="date" id="vDesde" value="' + h(filtro.desde) + '"></div>' +
        '<div><label>Hasta</label><input type="date" id="vHasta" value="' + h(filtro.hasta) + '"></div>' +
        '<div><label>Método de pago</label><select id="vPago"><option value="">Todos</option>' +
        Object.keys(P.METODOS_PAGO).map(function (k) { return '<option value="' + k + '">' + h(P.METODOS_PAGO[k]) + "</option>"; }).join("") + "</select></div>" +
        '</div><p class="ayuda">Se consideran ventas los pedidos con estado "Entregado".</p></div>' +
        '<div class="indicadores" id="resumenVentas"></div>' +
        '<div class="panel tabla-contenedor"><table><thead><tr><th>Código</th><th>Pedido</th><th>Entrega</th><th>Cliente</th><th>Productos</th><th>Pago</th><th class="derecha">Total</th></tr></thead>' +
        '<tbody id="tablaVentas"></tbody></table></div>';
      document.getElementById("vPago").value = filtro.pago;
      ["vDesde", "vHasta", "vPago"].forEach(function (idc) {
        document.getElementById(idc).onchange = function (e) {
          filtro[{ vDesde: "desde", vHasta: "hasta", vPago: "pago" }[idc]] = e.target.value;
          dibujar();
        };
      });
      document.getElementById("btnExportarVentas").onclick = exportar;
      dibujar();
    }
  };
})();
