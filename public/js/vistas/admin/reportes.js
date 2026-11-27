/* ============================================================
   Administración: Reportes de ventas (RF16)
   ============================================================ */
(function () {
  "use strict";
  var A = App.ayudas, h = A.h, ui = App.ui, P = App.pedidos;
  var periodo = { desde: "", hasta: "" };

  function agrupar(lista, clave, valor) {
    var mapa = {};
    lista.forEach(function (x) { var k = clave(x); mapa[k] = (mapa[k] || 0) + valor(x); });
    return Object.keys(mapa).map(function (k) { return { etiqueta: k, valor: A.redondear(mapa[k]) }; })
      .sort(function (a, b) { return b.valor - a.valor; });
  }

  function calcular() {
    var enPeriodo = P.enRango(P.todos(), periodo.desde, periodo.hasta);
    var validos = P.validos(enPeriodo);
    var productos = App.almacen.obtener("productos") || [];
    var lineas = [];
    validos.forEach(function (p) {
      p.items.forEach(function (it) {
        var prod = productos.find(function (x) { return x.id === it.productoId; });
        lineas.push({ nombre: it.nombre, categoria: prod ? prod.categoria : "Otros", cantidad: it.cantidad, subtotal: it.subtotal });
      });
    });

    var dias = [];
    var inicio = new Date(periodo.desde + "T00:00:00"), fin = new Date(periodo.hasta + "T00:00:00");
    for (var d = new Date(inicio); d <= fin && dias.length < 92; d = A.sumarDias(d, 1)) {
      var clave = A.claveDia(d);
      var delDia = validos.filter(function (p) { return A.claveDia(p.fecha) === clave; });
      dias.push({ clave: clave, etiqueta: d.toLocaleDateString("es-BO", { day: "2-digit", month: "2-digit" }), pedidos: delDia.length, valor: A.redondear(delDia.reduce(function (s, p) { return s + p.total; }, 0)) });
    }

    var porProducto = {};
    lineas.forEach(function (l) {
      porProducto[l.nombre] = porProducto[l.nombre] || { nombre: l.nombre, categoria: l.categoria, cantidad: 0, monto: 0 };
      porProducto[l.nombre].cantidad += l.cantidad;
      porProducto[l.nombre].monto = A.redondear(porProducto[l.nombre].monto + l.subtotal);
    });

    var total = validos.reduce(function (s, p) { return s + p.total; }, 0);
    return {
      enPeriodo: enPeriodo, validos: validos, total: A.redondear(total),
      cancelados: enPeriodo.length - validos.length,
      unidades: lineas.reduce(function (s, l) { return s + l.cantidad; }, 0),
      dias: dias,
      productos: Object.keys(porProducto).map(function (k) { return porProducto[k]; }).sort(function (a, b) { return b.monto - a.monto; }),
      categorias: agrupar(lineas, function (l) { return l.categoria; }, function (l) { return l.subtotal; }),
      pagos: agrupar(validos, function (p) { return P.METODOS_PAGO[p.pago]; }, function (p) { return p.total; }),
      entregas: agrupar(validos, function (p) { return P.ENTREGAS[p.entrega]; }, function () { return 1; }),
      estados: agrupar(enPeriodo, function (p) { return p.estado; }, function () { return 1; })
    };
  }

  function dibujar() {
    var r = calcular();
    var tasa = r.enPeriodo.length ? (r.cancelados / r.enPeriodo.length) * 100 : 0;
    document.getElementById("contenidoReporte").innerHTML =
      '<p class="gris">Periodo: <b>' + A.fecha(periodo.desde + "T12:00:00") + "</b> al <b>" + A.fecha(periodo.hasta + "T12:00:00") + "</b> · Se excluyen los pedidos cancelados de los montos.</p>" +
      '<div class="indicadores">' +
      '<div class="indicador"><div class="etiqueta">Ventas del periodo</div><div class="valor">' + A.dinero(r.total) + "</div></div>" +
      '<div class="indicador"><div class="etiqueta">Pedidos válidos</div><div class="valor">' + r.validos.length + "</div></div>" +
      '<div class="indicador"><div class="etiqueta">Ticket promedio</div><div class="valor">' + A.dinero(r.validos.length ? r.total / r.validos.length : 0) + "</div></div>" +
      '<div class="indicador"><div class="etiqueta">Unidades vendidas</div><div class="valor">' + r.unidades + "</div></div>" +
      '<div class="indicador"><div class="etiqueta">Pedidos cancelados</div><div class="valor">' + r.cancelados + ' <span class="pequeno gris">(' + tasa.toFixed(1) + "%)</span></div></div></div>" +
      '<div class="panel"><h3>Ventas por día</h3>' + ui.barras(r.dias.map(function (d) { return { etiqueta: d.etiqueta, valor: d.valor }; }), A.dinero) + "</div>" +
      '<div class="panel"><h3>Ventas por producto</h3><div class="tabla-contenedor"><table><thead><tr><th>#</th><th>Producto</th><th>Categoría</th><th>Unidades</th><th class="derecha">Monto</th><th class="derecha">% del total</th></tr></thead><tbody>' +
      (r.productos.length ? r.productos.map(function (p, i) {
        return "<tr><td>" + (i + 1) + "</td><td>" + h(p.nombre) + "</td><td>" + h(p.categoria) + "</td><td>" + p.cantidad + '</td><td class="derecha">' + A.dinero(p.monto) +
          '</td><td class="derecha">' + (r.total ? ((p.monto / r.total) * 100).toFixed(1) : "0.0") + "%</td></tr>";
      }).join("") : '<tr><td colspan="6" class="centro gris">Sin ventas en el periodo.</td></tr>') + "</tbody></table></div></div>" +
      '<div class="rejilla-2"><div class="panel"><h3>Ventas por categoría</h3>' + ui.barras(r.categorias, A.dinero) + "</div>" +
      '<div class="panel"><h3>Ventas por método de pago</h3>' + ui.barras(r.pagos, A.dinero) + "</div>" +
      '<div class="panel"><h3>Pedidos por modalidad de entrega</h3>' + ui.barras(r.entregas) + "</div>" +
      '<div class="panel"><h3>Pedidos por estado</h3>' + ui.barras(r.estados) + "</div></div>";
    return r;
  }

  function exportar() {
    var r = calcular();
    var filas = [["REPORTE DE VENTAS", "Del " + periodo.desde + " al " + periodo.hasta, "", ""], ["", "", "", ""], ["Fecha", "Pedidos", "Ventas (Bs)", ""]];
    r.dias.forEach(function (d) { filas.push([d.clave, d.pedidos, d.valor.toFixed(2), ""]); });
    filas.push(["TOTAL", r.validos.length, r.total.toFixed(2), ""], ["", "", "", ""], ["Producto", "Categoría", "Unidades", "Monto (Bs)"]);
    r.productos.forEach(function (p) { filas.push([p.nombre, p.categoria, p.cantidad, p.monto.toFixed(2)]); });
    A.descargar("reporte_ventas_" + periodo.desde + "_" + periodo.hasta + ".csv", A.csv(["Los Pollos Hermanos", "", "", ""], filas), "text/csv;charset=utf-8");
  }

  function aplicarPreset(valor) {
    var hoy = new Date();
    if (valor === "hoy") { periodo.desde = A.claveDia(hoy); periodo.hasta = A.claveDia(hoy); }
    if (valor === "7") { periodo.desde = A.claveDia(A.sumarDias(hoy, -6)); periodo.hasta = A.claveDia(hoy); }
    if (valor === "30") { periodo.desde = A.claveDia(A.sumarDias(hoy, -29)); periodo.hasta = A.claveDia(hoy); }
    if (valor === "mes") { periodo.desde = A.claveDia(new Date(hoy.getFullYear(), hoy.getMonth(), 1)); periodo.hasta = A.claveDia(hoy); }
    document.getElementById("rDesde").value = periodo.desde;
    document.getElementById("rHasta").value = periodo.hasta;
  }

  App.vistasAdmin.reportes = {
    render: async function (c) {
      await App.almacen.recargar("pedidos");
      await App.almacen.recargar("productos");
      c.innerHTML = '<div class="titulo-seccion"><h2>Reportes de ventas</h2><div class="grupo-botones no-imprimir">' +
        '<button class="secundario btn-chico" id="btnExportarReporte">⬇ Exportar CSV</button><button class="secundario btn-chico" id="btnImprimirReporte">🖨 Imprimir</button></div></div>' +
        '<div class="panel no-imprimir"><div class="fila">' +
        '<div><label>Periodo</label><select id="rPreset"><option value="7">Últimos 7 días</option><option value="hoy">Hoy</option><option value="30" selected>Últimos 30 días</option><option value="mes">Este mes</option><option value="otro">Personalizado</option></select></div>' +
        '<div><label>Desde</label><input type="date" id="rDesde"></div><div><label>Hasta</label><input type="date" id="rHasta"></div></div></div>' +
        '<div id="contenidoReporte"></div>';
      var habiaPeriodo = !!periodo.desde;
      aplicarPreset(habiaPeriodo ? "otro" : "30");
      if (habiaPeriodo) document.getElementById("rPreset").value = "otro";
      document.getElementById("rPreset").onchange = function (e) { if (e.target.value !== "otro") { aplicarPreset(e.target.value); dibujar(); } };
      ["rDesde", "rHasta"].forEach(function (idc) {
        document.getElementById(idc).onchange = function () {
          var d = document.getElementById("rDesde").value, hh = document.getElementById("rHasta").value;
          if (!d || !hh) return;
          if (d > hh) { ui.notificar("La fecha inicial no puede ser mayor que la final.", "error"); return; }
          periodo.desde = d; periodo.hasta = hh;
          document.getElementById("rPreset").value = "otro";
          dibujar();
        };
      });
      document.getElementById("btnExportarReporte").onclick = exportar;
      document.getElementById("btnImprimirReporte").onclick = function () { window.print(); };
      dibujar();
    }
  };
})();
