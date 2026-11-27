/* ============================================================
   Vista: Confirmación del pedido (RF08, RF09, RF10)
   ============================================================ */
(function () {
  "use strict";
  var A = App.ayudas, h = A.h, ui = App.ui, P = App.pedidos;

  function infoPago(config, metodo) {
    if (metodo === "transferencia") {
      return '<div class="aviso aviso-info pequeno"><b>Datos para la transferencia</b><br>Banco: ' + h(config.banco) +
        "<br>Cuenta: " + h(config.cuentaBancaria) + "<br>Titular: " + h(config.titularCuenta) +
        "<br>Envíe el comprobante al " + h(config.telefono) + " indicando su código de pedido. El pago se verifica manualmente.</div>";
    }
    if (metodo === "qr") {
      var qr = config.qrImagen
        ? '<img src="' + h(config.qrImagen) + '" alt="Código QR de pago" style="max-width:180px">'
        : ui.qrReferencial("LPH-" + config.cuentaBancaria) + '<div class="gris pequeno">QR referencial: el administrador puede cargar el QR real en Configuración.</div>';
      return '<div class="caja-qr">' + qr + '<p class="pequeno">Escanee el QR desde la aplicación de su banco y envíe el comprobante al ' + h(config.telefono) + ". El pago se verifica manualmente.</p></div>";
    }
    return '<div class="aviso aviso-info pequeno">Pagará en efectivo al recibir o recoger su pedido.</div>';
  }

  function pantallaExito(app, pedido) {
    app.innerHTML = '<div class="panel centro" style="max-width:620px;margin:20px auto">' +
      '<p style="font-size:3.5rem;margin:6px 0">✅</p><h2>¡Pedido registrado!</h2>' +
      '<p>Tu código de pedido es</p><p style="font-size:2rem;font-weight:900;color:var(--rojo);margin:4px 0">' + h(pedido.codigo) + "</p>" +
      '<p class="gris">Total: <b>' + A.dinero(pedido.total) + "</b> · " + h(P.ENTREGAS[pedido.entrega]) + " · " + h(P.METODOS_PAGO[pedido.pago]) + "</p>" +
      (pedido.pago !== "efectivo" ? '<div class="aviso">Recuerda enviar el comprobante de pago indicando tu código de pedido.</div>' : "") +
      '<div class="grupo-botones" style="justify-content:center"><a class="boton primario" href="#/mis-pedidos">Ver mis pedidos</a>' +
      '<a class="boton secundario" href="#/tienda">Volver al menú</a></div></div>';
  }

  App.vistas.pago = {
    titulo: "Confirmar pedido",
    render: async function (app) {
      await App.almacen.recargar("productos");
      await App.almacen.recargar("configuracion");
      var lineas = App.carrito.lineas();
      if (!lineas.length) { App.enrutador.ir("carrito"); return; }
      var u = App.auth.actual();
      var config = App.almacen.obtener("configuracion");
      var subtotal = App.carrito.subtotal();

      app.innerHTML = '<h2>Confirmar pedido</h2><div class="rejilla-pago">' +
        '<form class="panel" id="formPedido" novalidate>' +
        "<h3>1. Datos de contacto</h3>" +
        '<div class="fila"><div class="campo"><label>Nombre de quien recibe</label><input name="nombre" value="' + h(u.nombre) + '" maxlength="80"></div>' +
        '<div class="campo"><label>Teléfono / celular</label><input name="telefono" value="' + h(u.telefono) + '" inputmode="tel" maxlength="15"></div></div>' +
        '<h3 class="mt">2. Modalidad de entrega</h3><div class="opciones">' +
        '<label class="opcion"><input type="radio" name="entrega" value="recojo" checked><span><b>Recojo en el establecimiento</b><span class="gris pequeno">' + h(config.direccion) + "</span></span></label>" +
        '<label class="opcion"><input type="radio" name="entrega" value="domicilio"><span><b>Entrega a domicilio</b><span class="gris pequeno">Costo de envío: ' + A.dinero(config.costoEnvio) + "</span></span></label></div>" +
        '<div id="camposDomicilio" class="oculto"><div class="campo"><label>Dirección de entrega</label><input name="direccion" value="' + h(u.direccion) + '" placeholder="Zona, calle y número" maxlength="150"></div>' +
        '<div class="campo"><label>Referencia (opcional)</label><input name="referencia" placeholder="Ej.: frente al parque, puerta verde" maxlength="120"></div></div>' +
        '<h3 class="mt">3. Método de pago</h3><div class="opciones">' +
        Object.keys(P.METODOS_PAGO).map(function (k, i) {
          return '<label class="opcion"><input type="radio" name="pago" value="' + k + '" ' + (i === 0 ? "checked" : "") + "><span><b>" + h(P.METODOS_PAGO[k]) + "</b></span></label>";
        }).join("") + '</div><div id="infoPago"></div>' +
        '<div class="campo mt"><label>Notas para el pedido (opcional)</label><textarea name="notas" rows="2" maxlength="250" placeholder="Ej.: sin ensalada, salsa picante aparte"></textarea></div>' +
        '<button class="primario btn-bloque mt" id="btnConfirmar">Confirmar pedido</button>' +
        "</form>" +
        '<div class="panel"><h3>Tu pedido</h3>' +
        lineas.map(function (l) {
          return '<div class="resumen-linea"><span>' + l.cantidad + " × " + h(l.producto.nombre) + "</span><span>" + A.dinero(l.subtotal) + "</span></div>";
        }).join("") +
        '<div class="resumen-linea mt"><span>Subtotal</span><b>' + A.dinero(subtotal) + "</b></div>" +
        '<div class="resumen-linea"><span>Envío</span><b id="txtEnvio">' + A.dinero(0) + "</b></div>" +
        '<div class="resumen-linea resumen-total"><span>Total a pagar</span><span id="txtTotal">' + A.dinero(subtotal) + "</span></div>" +
        '<p class="mt"><a href="#/carrito">← Modificar carrito</a></p></div></div>';

      var form = document.getElementById("formPedido");
      function actualizar() {
        var datos = ui.datosFormulario(form);
        var envio = datos.entrega === "domicilio" ? Number(config.costoEnvio || 0) : 0;
        document.getElementById("camposDomicilio").classList.toggle("oculto", datos.entrega !== "domicilio");
        document.getElementById("txtEnvio").textContent = A.dinero(envio);
        document.getElementById("txtTotal").textContent = A.dinero(subtotal + envio);
        document.getElementById("infoPago").innerHTML = infoPago(config, datos.pago);
      }
      form.addEventListener("change", actualizar);
      actualizar();

      form.onsubmit = async function (e) {
        e.preventDefault();
        var datos = ui.datosFormulario(form);
        if (!ui.mostrarErrores(form, P.validarDatosPedido(datos))) return;
        var boton = document.getElementById("btnConfirmar");
        boton.disabled = true;
        boton.textContent = "Registrando pedido...";
        try {
          var pedido = await P.crear(datos);
          ui.notificar("Pedido " + pedido.codigo + " registrado correctamente.", "exito");
          pantallaExito(app, pedido);
        } catch (err) {
          ui.notificar(err.message, "error");
          boton.disabled = false;
          boton.textContent = "Confirmar pedido";
        }
      };
    }
  };
})();
