/* ============================================================
   Administración: Información de clientes (RF17)
   ============================================================ */
(function () {
  "use strict";
  var A = App.ayudas, h = A.h, ui = App.ui, P = App.pedidos;
  var texto = "";

  function datosClientes() {
    var pedidos = P.todos();
    return (App.almacen.obtener("usuarios") || []).filter(function (u) { return u.rol === "cliente"; }).map(function (u) {
      var suyos = pedidos.filter(function (p) { return p.clienteId === u.id; });
      var validos = P.validos(suyos);
      return {
        usuario: u,
        pedidos: suyos,
        cantidad: suyos.length,
        total: A.redondear(validos.reduce(function (s, p) { return s + p.total; }, 0)),
        ultimo: suyos.length ? suyos[0].fecha : null
      };
    }).sort(function (a, b) { return b.total - a.total; });
  }

  function dibujarTabla() {
    var t = A.normalizar(texto);
    var lista = datosClientes().filter(function (c) {
      return !t || A.normalizar(c.usuario.nombre + " " + c.usuario.correo + " " + c.usuario.telefono).indexOf(t) !== -1;
    });
    document.getElementById("conteoClientes").textContent = lista.length + " cliente(s)";
    document.getElementById("tablaClientes").innerHTML = lista.length ? lista.map(function (c) {
      var u = c.usuario;
      return "<tr><td><b>" + h(u.nombre) + '</b><div class="gris pequeno">' + h(u.correo) + "</div></td><td>" + h(u.telefono) + "</td>" +
        '<td class="pequeno">' + h(u.direccion || "—") + "</td><td>" + A.fecha(u.creado) + "</td><td>" + c.cantidad + "</td>" +
        "<td><b>" + A.dinero(c.total) + "</b></td><td>" + (c.ultimo ? A.fecha(c.ultimo) : "—") + "</td>" +
        '<td><span class="estado estado-' + (u.activo ? "activo" : "inactivo") + '">' + (u.activo ? "Activo" : "Inactivo") + "</span></td>" +
        '<td><button class="secundario btn-chico" data-ver="' + h(u.id) + '">Ver historial</button></td></tr>';
    }).join("") : '<tr><td colspan="9" class="centro gris">No se encontraron clientes.</td></tr>';
  }

  function verCliente(idUsuario) {
    var c = datosClientes().find(function (x) { return x.usuario.id === idUsuario; });
    if (!c) return;
    var u = c.usuario;
    ui.abrirModal(u.nombre,
      '<div class="indicadores mb"><div class="indicador"><div class="etiqueta">Pedidos</div><div class="valor">' + c.cantidad + "</div></div>" +
      '<div class="indicador"><div class="etiqueta">Total comprado</div><div class="valor">' + A.dinero(c.total) + "</div></div>" +
      '<div class="indicador"><div class="etiqueta">Ticket promedio</div><div class="valor">' + A.dinero(P.validos(c.pedidos).length ? c.total / P.validos(c.pedidos).length : 0) + "</div></div></div>" +
      '<p class="pequeno"><b>Correo:</b> ' + h(u.correo) + "<br><b>Teléfono:</b> " + h(u.telefono) + "<br><b>Dirección:</b> " + h(u.direccion || "—") +
      "<br><b>Registrado:</b> " + A.fechaHora(u.creado) + (u.ultimoAcceso ? "<br><b>Último acceso:</b> " + A.fechaHora(u.ultimoAcceso) : "") + "</p>" +
      "<h4>Historial de pedidos</h4>" +
      (c.pedidos.length ? '<div class="tabla-contenedor"><table><thead><tr><th>Código</th><th>Fecha</th><th>Productos</th><th>Total</th><th>Estado</th></tr></thead><tbody>' +
        c.pedidos.map(function (p) {
          return "<tr><td>" + h(p.codigo) + "</td><td>" + A.fechaHora(p.fecha) + '</td><td class="pequeno">' +
            p.items.map(function (i) { return i.cantidad + "× " + h(i.nombre); }).join(", ") + "</td><td>" + A.dinero(p.total) + "</td><td>" + ui.etiquetaEstado(p.estado) + "</td></tr>";
        }).join("") + "</tbody></table></div>" : '<p class="gris">Este cliente aún no realizó pedidos.</p>'),
      { ancho: true, sinFoco: true });
  }

  function exportar() {
    var filas = datosClientes().map(function (c) {
      return [c.usuario.nombre, c.usuario.correo, c.usuario.telefono, c.usuario.direccion, A.fecha(c.usuario.creado), c.cantidad, c.total.toFixed(2), c.ultimo ? A.fecha(c.ultimo) : ""];
    });
    A.descargar("clientes_" + A.claveDia() + ".csv", A.csv(["Nombre", "Correo", "Teléfono", "Dirección", "Registrado", "Pedidos", "Total (Bs)", "Último pedido"], filas), "text/csv;charset=utf-8");
  }

  App.vistasAdmin.clientes = {
    render: async function (c) {
      await App.almacen.recargar("usuarios");
      await App.almacen.recargar("pedidos");
      c.innerHTML = '<div class="titulo-seccion"><h2>Clientes</h2><div class="grupo-botones"><span class="gris pequeno" id="conteoClientes"></span>' +
        '<button class="secundario btn-chico" id="btnExportarClientes">⬇ Exportar CSV</button></div></div>' +
        '<div class="panel"><label>Buscar cliente</label><input id="cTexto" placeholder="Nombre, correo o teléfono" value="' + h(texto) + '"></div>' +
        '<div class="panel tabla-contenedor"><table><thead><tr><th>Cliente</th><th>Teléfono</th><th>Dirección</th><th>Registro</th><th>Pedidos</th><th>Total</th><th>Último pedido</th><th>Estado</th><th></th></tr></thead>' +
        '<tbody id="tablaClientes"></tbody></table></div>';
      document.getElementById("cTexto").oninput = function (e) { texto = e.target.value; dibujarTabla(); };
      document.getElementById("btnExportarClientes").onclick = exportar;
      document.getElementById("tablaClientes").onclick = function (e) {
        var b = e.target.closest("[data-ver]");
        if (b) verCliente(b.getAttribute("data-ver"));
      };
      dibujarTabla();
    }
  };
})();
