/* ============================================================
   Vista: Seguimiento de pedido por código (sin iniciar sesión)
   ============================================================ */
(function () {
  "use strict";
  var h = App.ayudas.h, ui = App.ui;

  App.vistas.seguimiento = {
    titulo: "Seguir pedido",
    render: async function (app, params) {
      app.innerHTML = '<div style="max-width:640px;margin:0 auto"><h2>Seguir mi pedido</h2>' +
        '<form class="panel" id="formSeguimiento" novalidate><p class="gris">Ingrese el código de su pedido y el teléfono registrado.</p>' +
        '<div class="fila"><div class="campo"><label>Código de pedido</label><input name="codigo" placeholder="LPH-00001" value="' + h(params.codigo || "") + '"></div>' +
        '<div class="campo"><label>Teléfono</label><input name="telefono" inputmode="tel" placeholder="71234567"></div></div>' +
        '<button class="primario">Buscar pedido</button></form><div id="resultadoSeguimiento"></div></div>';

      var form = document.getElementById("formSeguimiento");
      form.onsubmit = async function (e) {
        e.preventDefault();
        var d = ui.datosFormulario(form);
        var errores = {};
        if (!/^LPH-\d{5}$/i.test(d.codigo)) errores.codigo = "El código tiene el formato LPH-00000.";
        if (!App.ayudas.validar.telefono(d.telefono)) errores.telefono = "Ingrese el teléfono usado en el pedido.";
        if (!ui.mostrarErrores(form, errores)) return;
        await App.almacen.recargar("pedidos");
        var p = App.pedidos.buscarPorCodigo(d.codigo, d.telefono);
        var caja = document.getElementById("resultadoSeguimiento");
        if (!p) {
          caja.innerHTML = '<div class="aviso aviso-error">No se encontró un pedido con esos datos. Verifique el código y el teléfono.</div>';
          return;
        }
        caja.innerHTML = App.vistasComunes.tarjetaPedido(p, false) +
          '<div class="panel">' + App.vistasComunes.detallePedido(p) + "</div>";
      };
    }
  };
})();
