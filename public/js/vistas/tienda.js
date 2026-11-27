/* ============================================================
   Vista: Tienda / Catálogo de productos (RF03, RF04, RF05)
   ============================================================ */
(function () {
  "use strict";
  var A = App.ayudas, h = A.h, ui = App.ui;
  var filtro = { texto: "", categoria: "Todas", orden: "destacados" };

  function productosVisibles() {
    var lista = (App.almacen.obtener("productos") || []).filter(function (p) { return p.activo; });
    var t = A.normalizar(filtro.texto);
    if (t) lista = lista.filter(function (p) { return A.normalizar(p.nombre + " " + p.descripcion).indexOf(t) !== -1; });
    if (filtro.categoria !== "Todas") lista = lista.filter(function (p) { return p.categoria === filtro.categoria; });
    var orden = {
      destacados: function (a, b) { return (b.destacado ? 1 : 0) - (a.destacado ? 1 : 0) || a.nombre.localeCompare(b.nombre); },
      "precio-asc": function (a, b) { return a.precio - b.precio; },
      "precio-desc": function (a, b) { return b.precio - a.precio; },
      nombre: function (a, b) { return a.nombre.localeCompare(b.nombre); }
    };
    return lista.sort(orden[filtro.orden]);
  }

  function tarjeta(p) {
    return '<article class="producto">' +
      '<div class="producto-imagen" data-detalle="' + h(p.id) + '">' + ui.imagenProducto(p) +
      (p.destacado ? '<span class="etiqueta-destacado">⭐ Recomendado</span>' : "") + "</div>" +
      '<div class="producto-cuerpo"><span class="categoria-txt">' + h(p.categoria) + "</span>" +
      "<h3>" + h(p.nombre) + "</h3><p>" + h(p.descripcion) + "</p>" +
      '<div class="producto-pie"><span class="precio">' + A.dinero(p.precio) + "</span>" +
      '<button class="primario" data-agregar="' + h(p.id) + '">Agregar +</button></div></div></article>';
  }

  function dibujarProductos() {
    var lista = productosVisibles();
    document.getElementById("listaProductos").innerHTML = lista.length
      ? lista.map(tarjeta).join("")
      : '<div class="panel centro gris" style="grid-column:1/-1">No se encontraron productos con los filtros seleccionados.</div>';
    document.getElementById("conteoProductos").textContent = lista.length + (lista.length === 1 ? " producto" : " productos");
  }

  function agregar(idProducto, cantidad) {
    try {
      App.carrito.agregar(idProducto, cantidad || 1);
      var p = App.almacen.obtener("productos").find(function (x) { return x.id === idProducto; });
      ui.notificar("✔ " + p.nombre + " agregado al carrito.", "exito");
    } catch (e) {
      ui.notificar(e.message, "error");
    }
  }

  function verDetalle(idProducto) {
    var p = App.almacen.obtener("productos").find(function (x) { return x.id === idProducto; });
    if (!p) return;
    var cantidad = 1;
    var cuerpo = ui.abrirModal(p.nombre,
      '<div class="producto-imagen" style="height:220px;border-radius:12px;font-size:6rem;cursor:default">' + ui.imagenProducto(p) + "</div>" +
      '<p class="categoria-txt mt">' + h(p.categoria) + "</p><p>" + h(p.descripcion) + "</p>" +
      '<div class="producto-pie mt"><span class="precio" style="font-size:1.4rem">' + A.dinero(p.precio) + "</span>" +
      '<div class="cantidad"><button class="secundario" data-c="-1">−</button><b id="cantDetalle">1</b><button class="secundario" data-c="1">+</button></div></div>' +
      '<button class="primario btn-bloque mt" id="btnAgregarDetalle">Agregar al carrito · ' + A.dinero(p.precio) + "</button>",
      { sinFoco: true });
    function actualizar() {
      cuerpo.querySelector("#cantDetalle").textContent = cantidad;
      cuerpo.querySelector("#btnAgregarDetalle").textContent = "Agregar al carrito · " + A.dinero(p.precio * cantidad);
    }
    cuerpo.querySelectorAll("[data-c]").forEach(function (b) {
      b.onclick = function () {
        cantidad = Math.min(App.carrito.MAXIMO, Math.max(1, cantidad + Number(b.getAttribute("data-c"))));
        actualizar();
      };
    });
    cuerpo.querySelector("#btnAgregarDetalle").onclick = function () { agregar(p.id, cantidad); ui.cerrarModal(); };
  }

  App.vistas.tienda = {
    titulo: "Menú",
    render: async function (app) {
      await App.almacen.recargar("productos");
      var config = App.almacen.obtener("configuracion");
      var categorias = ["Todas"].concat(config.categorias || []);
      app.innerHTML =
        '<section class="portada"><div><h1>El sabor que reúne.</h1>' +
        "<p>Pollo crujiente, acompañamientos irresistibles y bebidas para completar tu pedido. Pide en línea y recíbelo en tu casa o recógelo en el restaurante.</p>" +
        '<a class="boton" href="#catalogo" id="btnVerMenu">Ver menú</a>' +
        '<div class="datos-local"><span>🕒 ' + h(config.horario) + "</span><span>📍 " + h(config.direccion) + "</span><span>📞 " + h(config.telefono) + "</span></div>" +
        '</div><div class="sello">🍗</div></section>' +
        '<div class="barra-filtros" id="catalogo">' +
        '<input id="buscador" type="search" placeholder="🔎 Buscar productos..." value="' + h(filtro.texto) + '">' +
        '<select id="orden"><option value="destacados">Recomendados primero</option><option value="precio-asc">Precio: menor a mayor</option><option value="precio-desc">Precio: mayor a menor</option><option value="nombre">Nombre (A-Z)</option></select></div>' +
        '<div class="chips">' + categorias.map(function (c) {
          return '<button class="chip ' + (c === filtro.categoria ? "activo" : "") + '" data-categoria="' + h(c) + '">' + h(c) + "</button>";
        }).join("") + "</div>" +
        '<div class="titulo-seccion"><h2>Nuestro menú</h2><span class="gris" id="conteoProductos"></span></div>' +
        '<div class="rejilla" id="listaProductos"></div>';

      document.getElementById("orden").value = filtro.orden;
      document.getElementById("btnVerMenu").onclick = function (e) { e.preventDefault(); document.getElementById("catalogo").scrollIntoView({ behavior: "smooth" }); };
      document.getElementById("buscador").oninput = function (e) { filtro.texto = e.target.value; dibujarProductos(); };
      document.getElementById("orden").onchange = function (e) { filtro.orden = e.target.value; dibujarProductos(); };
      app.querySelectorAll("[data-categoria]").forEach(function (b) {
        b.onclick = function () {
          filtro.categoria = b.getAttribute("data-categoria");
          app.querySelectorAll("[data-categoria]").forEach(function (x) { x.classList.toggle("activo", x === b); });
          dibujarProductos();
        };
      });
      document.getElementById("listaProductos").onclick = function (e) {
        var btn = e.target.closest("[data-agregar]");
        if (btn) { agregar(btn.getAttribute("data-agregar")); return; }
        var img = e.target.closest("[data-detalle]");
        if (img) verDetalle(img.getAttribute("data-detalle"));
      };
      dibujarProductos();
    }
  };
})();
