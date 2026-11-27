/* ============================================================
   Administración: Gestión de productos (RF12)
   ============================================================ */
(function () {
  "use strict";
  var A = App.ayudas, h = A.h, ui = App.ui;
  var filtro = { texto: "", categoria: "", estado: "" };

  function lista() { return App.almacen.obtener("productos") || []; }

  function dibujarTabla() {
    var t = A.normalizar(filtro.texto);
    var datos = lista().filter(function (p) {
      return (!t || A.normalizar(p.nombre).indexOf(t) !== -1) &&
        (!filtro.categoria || p.categoria === filtro.categoria) &&
        (!filtro.estado || (filtro.estado === "activo") === p.activo);
    }).sort(function (a, b) { return a.categoria.localeCompare(b.categoria) || a.nombre.localeCompare(b.nombre); });

    document.getElementById("conteoProductosAdmin").textContent = datos.length + " de " + lista().length + " producto(s)";
    document.getElementById("tablaProductos").innerHTML = datos.length ? datos.map(function (p) {
      return '<tr><td><div class="miniatura">' + ui.imagenProducto(p) + "</div></td>" +
        "<td><b>" + h(p.nombre) + "</b>" + (p.destacado ? " ⭐" : "") + '<div class="gris pequeno">' + h(p.descripcion) + "</div></td>" +
        "<td>" + h(p.categoria) + "</td><td><b>" + A.dinero(p.precio) + "</b></td>" +
        '<td><span class="estado estado-' + (p.activo ? "activo" : "inactivo") + '">' + (p.activo ? "Activo" : "Inactivo") + "</span></td>" +
        '<td class="acciones"><button class="secundario btn-chico" data-editar="' + h(p.id) + '">Editar</button> ' +
        '<button class="secundario btn-chico" data-alternar="' + h(p.id) + '">' + (p.activo ? "Desactivar" : "Activar") + "</button> " +
        '<button class="peligro btn-chico" data-eliminar="' + h(p.id) + '">Eliminar</button></td></tr>';
    }).join("") : '<tr><td colspan="6" class="centro gris">No hay productos con los filtros seleccionados.</td></tr>';
  }

  function formulario(p) {
    var config = App.almacen.obtener("configuracion");
    var nuevo = !p;
    p = p || { nombre: "", categoria: config.categorias[0], precio: "", descripcion: "", emoji: "🍗", imagen: "", destacado: false, activo: true };
    var imagen = p.imagen;

    var cuerpo = ui.abrirModal(nuevo ? "Nuevo producto" : "Editar producto",
      '<form id="formProducto" novalidate>' +
      '<div class="campo"><label>Nombre del producto</label><input name="nombre" value="' + h(p.nombre) + '" maxlength="60"></div>' +
      '<div class="fila"><div class="campo"><label>Categoría</label><select name="categoria">' +
      config.categorias.map(function (c) { return "<option " + (c === p.categoria ? "selected" : "") + ">" + h(c) + "</option>"; }).join("") +
      '</select></div><div class="campo"><label>Precio (Bs)</label><input name="precio" type="number" min="0.5" max="10000" step="0.5" value="' + h(p.precio) + '"></div></div>' +
      '<div class="campo"><label>Descripción</label><textarea name="descripcion" rows="2" maxlength="200">' + h(p.descripcion) + "</textarea></div>" +
      '<div class="fila"><div class="campo"><label>Ícono (emoji)</label><input name="emoji" value="' + h(p.emoji) + '" maxlength="4"><div class="ayuda">Se muestra si no hay imagen.</div></div>' +
      '<div class="campo"><label>Imagen (opcional)</label><input type="file" id="archivoImagen" accept="image/*"><div class="ayuda">Se reduce automáticamente.</div></div></div>' +
      '<div id="vistaImagen" class="mb"></div>' +
      '<label class="check"><input type="checkbox" name="destacado" ' + (p.destacado ? "checked" : "") + "> Mostrar como recomendado</label>" +
      '<label class="check"><input type="checkbox" name="activo" ' + (p.activo ? "checked" : "") + "> Disponible en el menú</label>" +
      '<div class="grupo-botones mt" style="justify-content:flex-end"><button type="button" class="secundario" data-cerrar-modal>Cancelar</button>' +
      '<button class="primario">' + (nuevo ? "Registrar producto" : "Guardar cambios") + "</button></div></form>");

    function vistaPrevia() {
      cuerpo.querySelector("#vistaImagen").innerHTML = imagen
        ? '<div class="grupo-botones"><div class="miniatura" style="width:90px;height:90px"><img src="' + h(imagen) + '" alt=""></div><button type="button" class="peligro btn-chico" id="btnQuitarImagen">Quitar imagen</button></div>'
        : "";
      var b = cuerpo.querySelector("#btnQuitarImagen");
      if (b) b.onclick = function () { imagen = ""; cuerpo.querySelector("#archivoImagen").value = ""; vistaPrevia(); };
    }
    vistaPrevia();

    cuerpo.querySelector("#archivoImagen").onchange = async function (e) {
      try { imagen = await A.reducirImagen(e.target.files[0], 480); vistaPrevia(); }
      catch (err) { ui.notificar(err.message, "error"); e.target.value = ""; }
    };

    cuerpo.querySelector("#formProducto").onsubmit = async function (e) {
      e.preventDefault();
      var form = e.target;
      var d = ui.datosFormulario(form);
      var precio = Number(d.precio);
      var errores = {};
      if (!A.validar.texto(d.nombre, 3)) errores.nombre = "Ingrese el nombre del producto (mínimo 3 caracteres).";
      var repetido = lista().some(function (x) { return A.normalizar(x.nombre) === A.normalizar(d.nombre) && (nuevo || x.id !== p.id); });
      if (repetido) errores.nombre = "Ya existe un producto con ese nombre.";
      if (!(precio > 0) || precio > 10000) errores.precio = "Ingrese un precio válido mayor a 0.";
      if (!A.validar.texto(d.descripcion, 5)) errores.descripcion = "Ingrese una descripción breve.";
      if (!ui.mostrarErrores(form, errores)) return;

      var datos = {
        nombre: d.nombre, categoria: d.categoria, precio: A.redondear(precio), descripcion: d.descripcion,
        emoji: d.emoji || "🍗", imagen: imagen || "", destacado: !!form.destacado.checked, activo: !!form.activo.checked
      };
      try {
        await App.almacen.modificar("productos", function (l) {
          if (nuevo) {
            datos.id = A.id("prd");
            datos.creado = new Date().toISOString();
            l.push(datos);
          } else {
            var x = l.find(function (y) { return y.id === p.id; });
            if (!x) throw new Error("El producto ya no existe.");
            Object.assign(x, datos, { modificado: new Date().toISOString() });
          }
        });
        ui.cerrarModal();
        ui.notificar(nuevo ? "Producto registrado." : "Producto actualizado.", "exito");
        dibujarTabla();
      } catch (err) { ui.notificar(err.message, "error"); }
    };
  }

  App.vistasAdmin.productos = {
    render: async function (c) {
      await App.almacen.recargar("productos");
      var config = App.almacen.obtener("configuracion");
      c.innerHTML = '<div class="titulo-seccion"><h2>Productos</h2><div class="grupo-botones"><span class="gris pequeno" id="conteoProductosAdmin"></span>' +
        '<button class="primario" id="btnNuevoProducto">+ Nuevo producto</button></div></div>' +
        '<div class="panel"><div class="fila">' +
        '<div><label>Buscar</label><input id="pTexto" placeholder="Nombre del producto" value="' + h(filtro.texto) + '"></div>' +
        '<div><label>Categoría</label><select id="pCategoria"><option value="">Todas</option>' +
        config.categorias.map(function (x) { return "<option>" + h(x) + "</option>"; }).join("") + "</select></div>" +
        '<div><label>Estado</label><select id="pEstado"><option value="">Todos</option><option value="activo">Activos</option><option value="inactivo">Inactivos</option></select></div>' +
        "</div></div>" +
        '<div class="panel tabla-contenedor"><table><thead><tr><th></th><th>Producto</th><th>Categoría</th><th>Precio</th><th>Estado</th><th>Acciones</th></tr></thead>' +
        '<tbody id="tablaProductos"></tbody></table></div>';

      document.getElementById("pCategoria").value = filtro.categoria;
      document.getElementById("pEstado").value = filtro.estado;
      document.getElementById("pTexto").oninput = function (e) { filtro.texto = e.target.value; dibujarTabla(); };
      document.getElementById("pCategoria").onchange = function (e) { filtro.categoria = e.target.value; dibujarTabla(); };
      document.getElementById("pEstado").onchange = function (e) { filtro.estado = e.target.value; dibujarTabla(); };
      document.getElementById("btnNuevoProducto").onclick = function () { formulario(null); };

      document.getElementById("tablaProductos").onclick = async function (e) {
        var b = e.target.closest("button");
        if (!b) return;
        var idP = b.getAttribute("data-editar") || b.getAttribute("data-alternar") || b.getAttribute("data-eliminar");
        var p = lista().find(function (x) { return x.id === idP; });
        if (!p) return;
        if (b.hasAttribute("data-editar")) formulario(p);
        if (b.hasAttribute("data-alternar")) {
          await App.almacen.modificar("productos", function (l) {
            var x = l.find(function (y) { return y.id === p.id; });
            if (x) x.activo = !x.activo;
          });
          ui.notificar(p.nombre + (p.activo ? " desactivado." : " activado."), "exito");
          dibujarTabla();
        }
        if (b.hasAttribute("data-eliminar")) {
          var ok = await ui.confirmar("¿Eliminar definitivamente \"" + p.nombre + "\"? Los pedidos anteriores conservarán su información. Si solo desea ocultarlo, use \"Desactivar\".", "Eliminar", true);
          if (!ok) return;
          await App.almacen.modificar("productos", function (l) {
            var i = l.findIndex(function (y) { return y.id === p.id; });
            if (i !== -1) l.splice(i, 1);
          });
          ui.notificar("Producto eliminado.", "exito");
          dibujarTabla();
        }
      };
      dibujarTabla();
    }
  };
})();
