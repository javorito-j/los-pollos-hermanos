/* ============================================================
   Punto de inicio de la aplicación.
   ============================================================ */
(function () {
  "use strict";

  App.aplicarMarca = function () {
    var cf = App.almacen.obtener("configuracion") || {};
    var marca = document.querySelector(".marca span");
    if (marca) marca.innerHTML = App.ayudas.h((cf.nombreTienda || "Los Pollos Hermanos").toUpperCase()) + "<small>" + App.ayudas.h((cf.eslogan || "").toUpperCase()) + "</small>";
    document.getElementById("pieTexto").textContent = (cf.nombreTienda || "Los Pollos Hermanos") + " · " + (cf.direccion || "") + " · Tel. " + (cf.telefono || "") + " · Sistema Web de Ventas v1.0";
  };

  async function iniciar() {
    try {
      var modo = await App.almacen.iniciar();
      if (modo === "local") {
        var aviso = document.getElementById("avisoModo");
        aviso.textContent = "Modo sin servidor: los datos se guardan solo en este navegador. Para usar el sistema completo, inícielo con INICIAR-WINDOWS.bat (o iniciar-mac-linux.sh).";
        aviso.classList.remove("oculto");
      }
      App.aplicarMarca();
      App.enrutador.iniciar();
    } catch (e) {
      console.error(e);
      document.getElementById("app").innerHTML = '<div class="panel aviso-error"><h3>No se pudo iniciar el sistema</h3><p>' + App.ayudas.h(e.message) +
        "</p><p>Verifique que la ventana del servidor siga abierta y recargue la página.</p></div>";
    }
  }

  document.addEventListener("DOMContentLoaded", iniciar);
})();
