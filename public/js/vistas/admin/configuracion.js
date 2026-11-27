/* ============================================================
   Administración: Configuración del negocio y copias de
   seguridad (RNF09)
   ============================================================ */
(function () {
  "use strict";
  var A = App.ayudas, h = A.h, ui = App.ui;

  App.vistasAdmin.configuracion = {
    render: async function (c) {
      await App.almacen.recargar("configuracion");
      var cf = App.almacen.obtener("configuracion");
      var qr = cf.qrImagen || "";
      var modo = App.almacen.modo();

      c.innerHTML = '<h2>Configuración</h2>' +
        '<form class="panel" id="formConfig" novalidate><h3>Datos del negocio</h3>' +
        '<div class="fila"><div class="campo"><label>Nombre del negocio</label><input name="nombreTienda" value="' + h(cf.nombreTienda) + '" maxlength="60"></div>' +
        '<div class="campo"><label>Eslogan</label><input name="eslogan" value="' + h(cf.eslogan) + '" maxlength="80"></div></div>' +
        '<div class="fila"><div class="campo"><label>Teléfono de contacto</label><input name="telefono" value="' + h(cf.telefono) + '" maxlength="15"></div>' +
        '<div class="campo"><label>Dirección del local</label><input name="direccion" value="' + h(cf.direccion) + '" maxlength="120"></div></div>' +
        '<div class="campo"><label>Horario de atención</label><input name="horario" value="' + h(cf.horario) + '" maxlength="80"></div>' +
        '<h3 class="mt">Ventas</h3><div class="fila">' +
        '<div class="campo"><label>Costo de envío a domicilio (Bs)</label><input name="costoEnvio" type="number" min="0" step="0.5" value="' + h(cf.costoEnvio) + '"></div>' +
        '<div class="campo"><label>Pedido mínimo (Bs)</label><input name="pedidoMinimo" type="number" min="0" step="0.5" value="' + h(cf.pedidoMinimo) + '"></div></div>' +
        '<div class="campo"><label>Categorías del menú (una por línea)</label><textarea name="categorias" rows="5">' + h((cf.categorias || []).join("\n")) + "</textarea></div>" +
        '<h3 class="mt">Pagos por transferencia y QR</h3><div class="fila">' +
        '<div class="campo"><label>Banco</label><input name="banco" value="' + h(cf.banco) + '" maxlength="60"></div>' +
        '<div class="campo"><label>Número de cuenta</label><input name="cuentaBancaria" value="' + h(cf.cuentaBancaria) + '" maxlength="40"></div>' +
        '<div class="campo"><label>Titular</label><input name="titularCuenta" value="' + h(cf.titularCuenta) + '" maxlength="80"></div></div>' +
        '<div class="campo"><label>Imagen del QR de cobro</label><input type="file" id="archivoQr" accept="image/*"><div class="ayuda">Cargue el QR generado por su banco. Si no se carga, se muestra un QR referencial.</div></div>' +
        '<div id="vistaQr"></div>' +
        '<button class="primario mt">Guardar configuración</button></form>' +
        '<div class="panel"><h3>Datos y copias de seguridad</h3>' +
        '<p class="pequeno">Modo de almacenamiento actual: <b>' + (modo === "servidor"
          ? "Servidor local: los datos se guardan en archivos JSON en la carpeta <code>datos/</code> del sistema."
          : "Navegador: los datos se guardan en el almacenamiento local de este navegador (inicie el sistema con el servidor para compartir datos entre equipos).") + "</b></p>" +
        '<div class="grupo-botones"><button class="secundario" id="btnExportar">⬇ Descargar copia de seguridad</button>' +
        '<label class="boton secundario" style="margin:0">⬆ Restaurar copia<input type="file" id="archivoRespaldo" accept=".json,application/json" class="oculto"></label>' +
        '<button class="peligro" id="btnRestablecer">Restablecer datos de demostración</button></div>' +
        '<p class="ayuda">Se recomienda descargar una copia de seguridad al finalizar cada jornada.</p></div>';

      function vistaQr() {
        document.getElementById("vistaQr").innerHTML = qr
          ? '<div class="grupo-botones mb"><img src="' + h(qr) + '" alt="QR" style="width:110px;border:1px solid var(--borde);border-radius:8px"><button type="button" class="peligro btn-chico" id="btnQuitarQr">Quitar QR</button></div>'
          : "";
        var b = document.getElementById("btnQuitarQr");
        if (b) b.onclick = function () { qr = ""; document.getElementById("archivoQr").value = ""; vistaQr(); };
      }
      vistaQr();
      document.getElementById("archivoQr").onchange = async function (e) {
        try { qr = await A.reducirImagen(e.target.files[0], 400); vistaQr(); }
        catch (err) { ui.notificar(err.message, "error"); }
      };

      document.getElementById("formConfig").onsubmit = async function (e) {
        e.preventDefault();
        var form = e.target;
        var d = ui.datosFormulario(form);
        var categorias = d.categorias.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean)
          .filter(function (x, i, arr) { return arr.indexOf(x) === i; });
        var errores = {};
        if (!A.validar.texto(d.nombreTienda, 3)) errores.nombreTienda = "Ingrese el nombre del negocio.";
        if (!A.validar.telefono(d.telefono)) errores.telefono = "Ingrese un teléfono válido.";
        if (!(Number(d.costoEnvio) >= 0)) errores.costoEnvio = "Ingrese un costo válido.";
        if (!(Number(d.pedidoMinimo) >= 0)) errores.pedidoMinimo = "Ingrese un monto válido.";
        if (!categorias.length) errores.categorias = "Debe existir al menos una categoría.";
        var productos = App.almacen.obtener("productos") || [];
        var enUso = productos.filter(function (p) { return categorias.indexOf(p.categoria) === -1; }).map(function (p) { return p.categoria; });
        if (enUso.length) errores.categorias = "No puede quitar categorías con productos registrados: " + enUso.filter(function (x, i, a) { return a.indexOf(x) === i; }).join(", ") + ".";
        if (!ui.mostrarErrores(form, errores)) return;
        try {
          await App.almacen.modificar("configuracion", function (x) {
            Object.assign(x, {
              nombreTienda: d.nombreTienda, eslogan: d.eslogan, telefono: A.limpiarTelefono(d.telefono), direccion: d.direccion,
              horario: d.horario, costoEnvio: A.redondear(d.costoEnvio), pedidoMinimo: A.redondear(d.pedidoMinimo), categorias: categorias,
              banco: d.banco, cuentaBancaria: d.cuentaBancaria, titularCuenta: d.titularCuenta, qrImagen: qr
            });
          });
          App.aplicarMarca();
          ui.notificar("Configuración guardada.", "exito");
        } catch (err) { ui.notificar(err.message, "error"); }
      };

      document.getElementById("btnExportar").onclick = async function () {
        var copia = await App.almacen.exportar();
        A.descargar("respaldo_pollos_hermanos_" + A.claveDia() + ".json", JSON.stringify(copia, null, 2), "application/json");
        ui.notificar("Copia de seguridad descargada.", "exito");
      };

      document.getElementById("archivoRespaldo").onchange = function (e) {
        var archivo = e.target.files[0];
        if (!archivo) return;
        var lector = new FileReader();
        lector.onload = async function () {
          try {
            var copia = JSON.parse(lector.result);
            if (!(await ui.confirmar("Se reemplazarán TODOS los datos actuales por los de la copia del " + A.fechaHora(copia.fecha) + ". ¿Continuar?", "Restaurar", true))) return;
            await App.almacen.importar(copia);
            ui.notificar("Datos restaurados correctamente.", "exito");
            if (!App.auth.actual()) { App.enrutador.ir("acceso"); return; }
            App.enrutador.mostrar();
          } catch (err) { ui.notificar("Archivo no válido: " + err.message, "error"); }
          e.target.value = "";
        };
        lector.readAsText(archivo);
      };

      document.getElementById("btnRestablecer").onclick = async function () {
        if (!(await ui.confirmar("Se borrarán todos los productos, pedidos, usuarios y configuraciones actuales y se cargarán los datos de demostración. ¿Continuar?", "Restablecer", true))) return;
        await App.almacen.restablecer();
        App.auth.cerrarSesion();
        App.carrito.vaciar();
        ui.notificar("Datos de demostración restablecidos. Inicie sesión nuevamente.", "exito");
        App.enrutador.ir("acceso");
      };
    }
  };
})();
