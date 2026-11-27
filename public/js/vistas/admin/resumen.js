/* ============================================================
   Administración: Resumen general (tablero)
   ============================================================ */
(function () {
  "use strict";
  var A = App.ayudas, h = A.h, ui = App.ui, P = App.pedidos;
  var temporizador = null;

  async function dibujar(c) {
    await App.almacen.recargar("pedidos");
    var todos = P.todos();
    var hoy = A.claveDia();
    var deHoy = todos.filter(function (p) { return A.claveDia(p.fecha) === hoy; });
    var validosHoy = P.validos(deHoy);
    var pendientes = todos.filter(function (p) { return ["Entregado", "Cancelado"].indexOf(p.estado) === -1; });
    var hace30 = A.claveDia(A.sumarDias(new Date(), -29));
    var ultimos30 = P.validos(P.enRango(todos, hace30, hoy));
    var ventas30 = ultimos30.reduce(function (s, p) { return s + p.total; }, 0);
    var porVerificar = todos.filter(function (p) { return p.pago !== "efectivo" && !p.pagoVerificado && p.estado !== "Cancelado"; });

    var dias = [];
    for (var i = 6; i >= 0; i--) {
      var d = A.sumarDias(new Date(), -i);
      var clave = A.claveDia(d);
      var total = P.validos(todos).filter(function (p) { return A.claveDia(p.fecha) === clave; }).reduce(function (s, p) { return s + p.total; }, 0);
      dias.push({ etiqueta: d.toLocaleDateString("es-BO", { weekday: "short", day: "2-digit" }), valor: A.redondear(total) });
    }

    var conteo = {};
    ultimos30.forEach(function (p) { p.items.forEach(function (it) { conteo[it.nombre] = (conteo[it.nombre] || 0) + it.cantidad; }); });
    var top = Object.keys(conteo).map(function (k) { return { etiqueta: k, valor: conteo[k] }; })
      .sort(function (a, b) { return b.valor - a.valor; }).slice(0, 5);

    c.innerHTML = '<div class="titulo-seccion"><h2>Resumen general</h2><span class="gris pequeno">Actualizado: ' + new Date().toLocaleTimeString("es-BO") + "</span></div>" +
      '<div class="indicadores">' +
      '<div class="indicador"><div class="etiqueta">Ventas de hoy</div><div class="valor">' + A.dinero(validosHoy.reduce(function (s, p) { return s + p.total; }, 0)) + "</div></div>" +
      '<div class="indicador"><div class="etiqueta">Pedidos de hoy</div><div class="valor">' + deHoy.length + "</div></div>" +
      '<div class="indicador"><div class="etiqueta">Pedidos en curso</div><div class="valor">' + pendientes.length + "</div></div>" +
      '<div class="indicador"><div class="etiqueta">Ventas últimos 30 días</div><div class="valor">' + A.dinero(ventas30) + "</div></div>" +
      '<div class="indicador"><div class="etiqueta">Ticket promedio (30 días)</div><div class="valor">' + A.dinero(ultimos30.length ? ventas30 / ultimos30.length : 0) + "</div></div>" +
      "</div>" +
      (porVerificar.length ? '<div class="aviso">Hay <b>' + porVerificar.length + '</b> pago(s) por transferencia o QR pendientes de verificación. <a href="#/admin/pedidos?pago=pendiente">Revisar</a></div>' : "") +
      '<div class="rejilla-2"><div class="panel"><h3>Ventas de los últimos 7 días</h3>' + ui.barras(dias, A.dinero) + "</div>" +
      '<div class="panel"><h3>Productos más vendidos (30 días)</h3>' + ui.barras(top, function (v) { return v + " u."; }) + "</div></div>" +
      '<div class="panel"><div class="titulo-seccion"><h3>Pedidos en curso</h3><a href="#/admin/pedidos">Ver todos →</a></div>' +
      (pendientes.length ? '<div class="tabla-contenedor"><table><thead><tr><th>Código</th><th>Hora</th><th>Cliente</th><th>Entrega</th><th>Total</th><th>Estado</th></tr></thead><tbody>' +
        pendientes.slice(0, 8).map(function (p) {
          return "<tr><td><b>" + h(p.codigo) + "</b></td><td>" + A.fechaHora(p.fecha) + "</td><td>" + h(p.cliente.nombre) + "</td><td>" +
            h(p.entrega === "domicilio" ? "Domicilio" : "Recojo") + "</td><td>" + A.dinero(p.total) + "</td><td>" + ui.etiquetaEstado(p.estado) + "</td></tr>";
        }).join("") + "</tbody></table></div>" : '<p class="gris">No hay pedidos en curso.</p>') + "</div>";
  }

  App.vistasAdmin.resumen = {
    render: async function (c) {
      await dibujar(c);
      temporizador = setInterval(function () { if (document.body.contains(c)) dibujar(c); }, 15000);
    },
    salir: function () { clearInterval(temporizador); }
  };
})();
