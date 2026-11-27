/* ============================================================
   Enrutador: muestra la vista según la dirección (#/ruta),
   arma el menú de navegación y protege las rutas por rol.
   ============================================================ */
window.App = window.App || {};
App.vistas = App.vistas || {};
App.vistasAdmin = App.vistasAdmin || {};

App.enrutador = (function () {
  "use strict";
  var h = App.ayudas.h;
  var vistaActual = null;

  var MENU_ADMIN = [
    { id: "resumen", texto: "📊 Resumen" },
    { id: "pedidos", texto: "🧾 Pedidos" },
    { id: "productos", texto: "🍗 Productos" },
    { id: "clientes", texto: "👥 Clientes" },
    { id: "ventas", texto: "💰 Historial de ventas" },
    { id: "reportes", texto: "📈 Reportes" },
    { id: "usuarios", texto: "🔐 Usuarios" },
    { id: "configuracion", texto: "⚙️ Configuración" }
  ];

  var RUTAS_PROTEGIDAS = ["pago", "mis-pedidos", "cuenta"];

  function leerRuta() {
    var hash = location.hash.replace(/^#\/?/, "");
    var partes = hash.split("?");
    var segmentos = partes[0].split("/").filter(Boolean);
    var parametros = {};
    new URLSearchParams(partes[1] || "").forEach(function (v, k) { parametros[k] = v; });
    return { segmentos: segmentos, parametros: parametros, completa: hash };
  }

  function ir(ruta) {
    var destino = "#/" + ruta.replace(/^#?\/?/, "");
    if (location.hash === destino) mostrar();
    else location.hash = destino;
  }

  function dibujarNavegacion(segmentos) {
    var u = App.auth.actual();
    var principal = segmentos[0] || "tienda";
    var enlaces = [
      { ruta: "tienda", texto: "Menú" },
      { ruta: "seguimiento", texto: "Seguir pedido" },
      { ruta: "carrito", texto: 'Carrito <span class="contador" id="contadorCarrito">' + App.carrito.cantidadTotal() + "</span>" }
    ];
    if (u && u.rol === "cliente") {
      enlaces.push({ ruta: "mis-pedidos", texto: "Mis pedidos" });
      enlaces.push({ ruta: "cuenta", texto: "Mi cuenta" });
    }
    if (u && (u.rol === "admin" || u.rol === "vendedor")) enlaces.push({ ruta: "admin/resumen", texto: "Administración" });

    var html = enlaces.map(function (e) {
      var activo = e.ruta.split("/")[0] === principal ? "activo" : "";
      return '<a href="#/' + e.ruta + '" class="' + activo + '">' + e.texto + "</a>";
    }).join("");
    if (u) {
      html += '<span class="usuario-nav">👤 ' + h(u.nombre.split(" ")[0]) + "</span>" +
        '<a href="#/salir">Salir</a>';
    } else {
      html += '<a href="#/acceso" class="' + (principal === "acceso" ? "activo" : "") + '">Ingresar</a>';
    }
    document.getElementById("navegacion").innerHTML = html;
  }

  function dibujarAdmin(app, seccion) {
    var u = App.auth.actual();
    var opciones = MENU_ADMIN.filter(function (m) { return App.auth.puede(m.id); });
    app.innerHTML =
      '<div class="admin"><aside class="menu-admin">' +
      '<div class="rol">Sesión: <b>' + h(u.nombre) + "</b><br>" + h(App.auth.NOMBRES_ROL[u.rol]) + "</div>" +
      opciones.map(function (m) {
        return '<a href="#/admin/' + m.id + '" class="' + (m.id === seccion ? "activo" : "") + '">' + m.texto + "</a>";
      }).join("") +
      '</aside><section id="contenidoAdmin"></section></div>';
    return document.getElementById("contenidoAdmin");
  }

  async function mostrar() {
    var ruta = leerRuta();
    var seg = ruta.segmentos;
    var nombre = seg[0] || "tienda";
    var app = document.getElementById("app");

    if (vistaActual && vistaActual.salir) { try { vistaActual.salir(); } catch (e) { /* sin acción */ } }
    vistaActual = null;
    App.ui.cerrarModal();
    document.getElementById("navegacion").classList.remove("abierto");

    if (nombre === "salir") {
      App.auth.cerrarSesion();
      App.ui.notificar("Sesión cerrada correctamente.");
      ir("tienda");
      return;
    }

    var usuario = App.auth.actual();

    if (RUTAS_PROTEGIDAS.indexOf(nombre) !== -1 && !usuario) {
      App.ui.notificar("Inicie sesión o cree una cuenta para continuar.");
      ir("acceso?volver=" + encodeURIComponent(ruta.completa));
      return;
    }

    dibujarNavegacion(seg);

    try {
      if (nombre === "admin") {
        var seccion = seg[1] || "resumen";
        if (!usuario) { ir("acceso?volver=" + encodeURIComponent(ruta.completa)); return; }
        if (!App.auth.esPersonal()) {
          app.innerHTML = '<div class="panel centro"><h2>Acceso restringido</h2><p class="gris">Esta sección es solo para el personal autorizado de Los Pollos Hermanos.</p><a class="boton primario" href="#/tienda">Volver al menú</a></div>';
          return;
        }
        if (!App.auth.puede(seccion) || !App.vistasAdmin[seccion]) { ir("admin/resumen"); return; }
        var contenedor = dibujarAdmin(app, seccion);
        vistaActual = App.vistasAdmin[seccion];
        document.title = "Administración | Los Pollos Hermanos";
        await vistaActual.render(contenedor, ruta.parametros);
      } else {
        var vista = App.vistas[nombre];
        if (!vista) { ir("tienda"); return; }
        vistaActual = vista;
        document.title = (vista.titulo ? vista.titulo + " | " : "") + "Los Pollos Hermanos";
        await vista.render(app, ruta.parametros);
      }
      window.scrollTo(0, 0);
    } catch (e) {
      console.error(e);
      app.innerHTML = '<div class="panel aviso-error"><b>Ocurrió un error al mostrar la página.</b><p>' + h(e.message) + "</p></div>";
    }
  }

  function iniciar() {
    window.addEventListener("hashchange", mostrar);
    document.addEventListener("carrito-cambio", function () {
      var c = document.getElementById("contadorCarrito");
      if (c) c.textContent = App.carrito.cantidadTotal();
    });
    document.getElementById("btnMenu").onclick = function () {
      document.getElementById("navegacion").classList.toggle("abierto");
    };
    mostrar();
  }

  return { iniciar: iniciar, ir: ir, mostrar: mostrar, refrescarNavegacion: function () { dibujarNavegacion(leerRuta().segmentos); } };
})();
