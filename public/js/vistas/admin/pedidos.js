/* ============================================================
   Administración: Gestión de pedidos (RF13, RF14)
   ============================================================ */
(function () {
  "use strict";
  var A = App.ayudas, h = A.h, ui = App.ui, P = App.pedidos;
  var temporizador = null;
  var filtro = { texto: "", estado: "activos", entrega: "", pago: "", desde: "", hasta: "" };
  var cantidadAnterior = null;

  function filtrar() {
    var lista = P.todos();
    var t = A.normalizar(filtro.texto);
    if (t) lista = lista.filter(function (p) { return A.normalizar(p.codigo + " " + p.cliente.nombre + " " + p.cliente.telefono).indexOf(t) !== -1; });
    if (filtro.estado === "activos") lista = lista.filter(function (p) { return ["Entregado", "Cancelado"].indexOf(p.estado) === -1; });
    else if (filtro.estado) lista = lista.filter(function (p) { return p.estado === filtro.estado; });
    if (filtro.entrega) lista = lista.filter(function (p) { return p.entrega === filtro.entrega; });
    if (filtro.pago === "pendiente") lista = lista.filter(function (p) { return p.pago !== "efectivo" && !p.pagoVerificado && p.estado !== "Cancelado"; });
    else if (filtro.pago) lista = lista.filter(function (p) { return p.pago === filtro.pago; });
    return P.enRango(lista, filtro.desde, filtro.hasta);
  }

  function dibujarTabla() {
    var lista = filtrar();
    var cuerpo = document.getElementById("tablaPedidos");
    if (!cuerpo) return;
    document.getElementById("conteoPedidos").textContent = lista.length + " pedido(s)";
    cuerpo.innerHTML = lista.length ? lista.map(function (p) {
      var siguientes = P.siguientesEstados(p);
      var pagoTxt = p.pago === "efectivo" ? "Efectivo" : (p.pago === "qr" ? "QR" : "Transferencia");
      var pagoEstado = p.pago === "efectivo" ? "" : (p.pagoVerificado ? ' <span title="Pago verificado" style="color:var(--verde)">✔</span>' : ' <span title="Pago pendiente de verificación" style="color:var(--naranja)">⏳</span>');
      return "<tr><td><b>" + h(p.codigo) + '</b></td><td class="pequeno">' + A.fechaHora(p.fecha) + "</td><td>" + h(p.cliente.nombre) +
        '<div class="gris pequeno">' + h(p.cliente.telefono) + "</div></td><td>" + (p.entrega === "domicilio" ? "🛵 Domicilio" : "🏪 Recojo") + "</td>" +
        "<td>" + pagoTxt + pagoEstado + "</td><td><b>" + A.dinero(p.total) + "</b></td><td>" + ui.etiquetaEstado(p.estado) + "</td>" +
        '<td class="acciones"><button class="secundario btn-chico" data-ver="' + h(p.id) + '">Ver</button> ' +
        siguientes.filter(function (s) { return s !== "Cancelado"; }).map(function (s) {
          return '<button class="exito btn-chico" data-estado="' + h(s) + '" data-id="' + h(p.id) + '">→ ' + h(s) + "</button>";
        }).join(" ") + "</td></tr>";
    }).join("") : '<tr><td colspan="8" class="centro gris">No hay pedidos con los filtros seleccionados.</td></tr>';
  }

  async function cambiar(idPedido, estado) {
    var motivo = "";
    if (estado === "Cancelado") {
      var ok = await ui.confirmar("¿Confirma la cancelación del pedido? Esta acción no se puede deshacer.", "Cancelar pedido", true);
      if (!ok) return false;
      motivo = "Cancelado por el restaurante";
    }
    try {
      var p = await P.cambiarEstado(idPedido, estado, motivo);
      ui.notificar("Pedido " + p.codigo + ": " + estado + ".", "exito");
      dibujarTabla();
      return true;
    } catch (e) {
      ui.notificar(e.message, "error");
      return false;
    }
  }

  function imprimirTicket(p) {
    var config = App.almacen.obtener("configuracion");
    var ventana = window.open("", "_blank", "width=380,height=640");
    if (!ventana) { ui.notificar("Permita las ventanas emergentes para imprimir.", "error"); return; }
    var lineas = p.items.map(function (i) {
      return "<tr><td>" + i.cantidad + " x " + h(i.nombre) + '</td><td style="text-align:right">' + A.dinero(i.subtotal) + "</td></tr>";
    }).join("");
    ventana.document.write('<html><head><title>' + h(p.codigo) + '</title><style>body{font-family:"Courier New",monospace;font-size:13px;padding:10px}table{width:100%}h2,p{text-align:center;margin:4px 0}hr{border:0;border-top:1px dashed #000}</style></head><body>' +
      "<h2>" + h(config.nombreTienda) + "</h2><p>" + h(config.direccion) + "</p><p>Tel. " + h(config.telefono) + "</p><hr>" +
      "<p><b>Pedido " + h(p.codigo) + "</b></p><p>" + A.fechaHora(p.fecha) + "</p><hr>" +
      "Cliente: " + h(p.cliente.nombre) + "<br>Teléfono: " + h(p.cliente.telefono) + "<br>Entrega: " + h(P.ENTREGAS[p.entrega]) +
      (p.direccion ? "<br>Dirección: " + h(p.direccion) : "") + (p.notas ? "<br>Notas: " + h(p.notas) : "") + "<hr><table>" + lineas +
      '<tr><td>Subtotal</td><td style="text-align:right">' + A.dinero(p.subtotal) + "</td></tr>" +
      '<tr><td>Envío</td><td style="text-align:right">' + A.dinero(p.costoEnvio) + "</td></tr>" +
      '<tr><td><b>TOTAL</b></td><td style="text-align:right"><b>' + A.dinero(p.total) + "</b></td></tr></table><hr>" +
      "Pago: " + h(P.METODOS_PAGO[p.pago]) + (p.pago !== "efectivo" ? (p.pagoVerificado ? " (verificado)" : " (pendiente)") : "") +
      "<hr><p>¡Gracias por su compra!</p><script>window.onload=function(){window.print()}<\/script></body></html>");
    ventana.document.close();
  }

  function verPedido(idPedido) {
    if (!document.getElementById("tablaPedidos")) return; // el usuario ya cambió de pantalla
    var p = P.todos().find(function (x) { return x.id === idPedido; });
    if (!p) return;
    var siguientes = P.siguientesEstados(p);
    var cuerpo = ui.abrirModal("Pedido " + p.codigo,
      '<div class="cabecera" style="display:flex;justify-content:space-between;align-items:center;gap:10px">' + ui.etiquetaEstado(p.estado) +
      '<span class="gris pequeno">' + A.fechaHora(p.fecha) + "</span></div>" +
      '<p class="pequeno"><b>Cliente:</b> ' + h(p.cliente.nombre) + " · " + h(p.cliente.telefono) + " · " + h(p.cliente.correo) + "<br>" +
      "<b>Pago:</b> " + h(P.METODOS_PAGO[p.pago]) + (p.pago !== "efectivo" ? (p.pagoVerificado ? ' <span style="color:var(--verde)">(verificado)</span>' : ' <span style="color:var(--naranja)">(pendiente de verificación)</span>') : "") + "</p>" +
      App.vistasComunes.detallePedido(p) +
      '<div class="grupo-botones mt no-imprimir">' +
      (p.pago !== "efectivo" && !p.pagoVerificado && p.estado !== "Cancelado" ? '<button class="primario" id="btnVerificarPago">✔ Verificar pago</button>' : "") +
      siguientes.map(function (s) {
        return '<button class="' + (s === "Cancelado" ? "peligro" : "exito") + '" data-estado-modal="' + h(s) + '">' + (s === "Cancelado" ? "Cancelar pedido" : "→ " + h(s)) + "</button>";
      }).join("") +
      '<button class="secundario" id="btnTicket">🖨 Imprimir ticket</button></div>',
      { ancho: true, sinFoco: true });

    var btnPago = cuerpo.querySelector("#btnVerificarPago");
    if (btnPago) btnPago.onclick = async function () {
      try { await P.verificarPago(p.id); ui.notificar("Pago verificado.", "exito"); ui.cerrarModal(); dibujarTabla(); verPedido(p.id); }
      catch (e) { ui.notificar(e.message, "error"); }
    };
    cuerpo.querySelectorAll("[data-estado-modal]").forEach(function (b) {
      b.onclick = async function () {
        var estado = b.getAttribute("data-estado-modal");
        ui.cerrarModal();
        if (await cambiar(p.id, estado)) verPedido(p.id);
      };
    });
    cuerpo.querySelector("#btnTicket").onclick = function () { imprimirTicket(p); };
  }

  async function refrescar() {
    await App.almacen.recargar("pedidos");
    var cantidad = (App.almacen.obtener("pedidos") || []).length;
    if (cantidadAnterior !== null && cantidad > cantidadAnterior) ui.notificar("🔔 Llegó un nuevo pedido.", "exito");
    cantidadAnterior = cantidad;
    dibujarTabla();
  }

  App.vistasAdmin.pedidos = {
    render: async function (c, params) {
      if (params.pago) { filtro.pago = params.pago; filtro.estado = ""; }
      await App.almacen.recargar("pedidos");
      cantidadAnterior = (App.almacen.obtener("pedidos") || []).length;

      c.innerHTML = '<div class="titulo-seccion"><h2>Gestión de pedidos</h2><div class="grupo-botones"><span class="gris pequeno" id="conteoPedidos"></span>' +
        '<button class="secundario btn-chico" id="btnRefrescar">↻ Actualizar</button></div></div>' +
        '<div class="panel"><div class="fila">' +
        '<div><label>Buscar</label><input id="fTexto" placeholder="Código, cliente o teléfono" value="' + h(filtro.texto) + '"></div>' +
        '<div><label>Estado</label><select id="fEstado"><option value="activos">En curso</option><option value="">Todos</option>' +
        P.ESTADOS.map(function (e) { return "<option>" + h(e) + "</option>"; }).join("") + "</select></div>" +
        '<div><label>Entrega</label><select id="fEntrega"><option value="">Todas</option><option value="recojo">Recojo</option><option value="domicilio">Domicilio</option></select></div>' +
        '<div><label>Pago</label><select id="fPago"><option value="">Todos</option><option value="pendiente">Pendientes de verificar</option><option value="efectivo">Efectivo</option><option value="transferencia">Transferencia</option><option value="qr">QR</option></select></div>' +
        '<div><label>Desde</label><input type="date" id="fDesde" value="' + h(filtro.desde) + '"></div>' +
        '<div><label>Hasta</label><input type="date" id="fHasta" value="' + h(filtro.hasta) + '"></div>' +
        "</div></div>" +
        '<div class="panel tabla-contenedor"><table><thead><tr><th>Código</th><th>Fecha</th><th>Cliente</th><th>Entrega</th><th>Pago</th><th>Total</th><th>Estado</th><th>Acciones</th></tr></thead>' +
        '<tbody id="tablaPedidos"></tbody></table></div>';

      document.getElementById("fEstado").value = filtro.estado;
      document.getElementById("fEntrega").value = filtro.entrega;
      document.getElementById("fPago").value = filtro.pago;
      var mapa = { fTexto: "texto", fEstado: "estado", fEntrega: "entrega", fPago: "pago", fDesde: "desde", fHasta: "hasta" };
      Object.keys(mapa).forEach(function (idCampo) {
        var el = document.getElementById(idCampo);
        el.addEventListener(el.tagName === "INPUT" && el.type !== "date" ? "input" : "change", function () { filtro[mapa[idCampo]] = el.value; dibujarTabla(); });
      });
      document.getElementById("btnRefrescar").onclick = refrescar;
      document.getElementById("tablaPedidos").onclick = function (e) {
        var b = e.target.closest("button");
        if (!b) return;
        if (b.hasAttribute("data-ver")) verPedido(b.getAttribute("data-ver"));
        if (b.hasAttribute("data-estado")) cambiar(b.getAttribute("data-id"), b.getAttribute("data-estado"));
      };
      dibujarTabla();
      temporizador = setInterval(function () {
        if (document.getElementById("modal").classList.contains("oculto")) refrescar();
      }, 10000);
    },
    salir: function () { clearInterval(temporizador); }
  };
})();
