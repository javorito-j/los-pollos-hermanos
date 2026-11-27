/* ============================================================
   Administración: Usuarios y permisos (control de acceso)
   ============================================================ */
(function () {
  "use strict";
  var A = App.ayudas, h = A.h, ui = App.ui;
  var filtroRol = "personal";

  function lista() { return App.almacen.obtener("usuarios") || []; }

  function cantidadAdminsActivos(usuarios) {
    return usuarios.filter(function (u) { return u.rol === "admin" && u.activo; }).length;
  }

  function dibujarTabla() {
    var yo = App.auth.actual();
    var datos = lista().filter(function (u) {
      if (filtroRol === "personal") return u.rol !== "cliente";
      return !filtroRol || u.rol === filtroRol;
    }).sort(function (a, b) { return a.rol.localeCompare(b.rol) || a.nombre.localeCompare(b.nombre); });
    document.getElementById("tablaUsuarios").innerHTML = datos.map(function (u) {
      var esYo = u.id === yo.id;
      return "<tr><td><b>" + h(u.nombre) + "</b>" + (esYo ? ' <span class="gris pequeno">(usted)</span>' : "") + "</td><td>" + h(u.correo) + "</td>" +
        "<td>" + h(App.auth.NOMBRES_ROL[u.rol]) + "</td><td>" + (u.ultimoAcceso ? A.fechaHora(u.ultimoAcceso) : "—") + "</td>" +
        '<td><span class="estado estado-' + (u.activo ? "activo" : "inactivo") + '">' + (u.activo ? "Activo" : "Inactivo") + "</span></td>" +
        '<td class="acciones"><button class="secundario btn-chico" data-editar="' + h(u.id) + '">Editar</button> ' +
        (esYo ? "" : '<button class="secundario btn-chico" data-alternar="' + h(u.id) + '">' + (u.activo ? "Desactivar" : "Activar") + "</button>") + "</td></tr>";
    }).join("") || '<tr><td colspan="6" class="centro gris">Sin usuarios.</td></tr>';
  }

  function formulario(u) {
    var nuevo = !u;
    var yo = App.auth.actual();
    u = u || { nombre: "", correo: "", telefono: "", rol: "vendedor" };
    var cuerpo = ui.abrirModal(nuevo ? "Nuevo usuario del personal" : "Editar usuario",
      '<form id="formUsuario" novalidate>' +
      '<div class="campo"><label>Nombre completo</label><input name="nombre" value="' + h(u.nombre) + '" maxlength="80"></div>' +
      '<div class="campo"><label>Correo electrónico</label><input name="correo" type="email" value="' + h(u.correo) + '" ' + (nuevo ? "" : "readonly") + ' maxlength="100"></div>' +
      '<div class="campo"><label>Teléfono</label><input name="telefono" value="' + h(u.telefono) + '" maxlength="15"></div>' +
      '<div class="campo"><label>Rol</label><select name="rol" ' + (u.id === yo.id ? "disabled" : "") + ">" +
      ["admin", "vendedor", "cliente"].map(function (r) { return '<option value="' + r + '" ' + (r === u.rol ? "selected" : "") + ">" + h(App.auth.NOMBRES_ROL[r]) + "</option>"; }).join("") +
      '</select><div class="ayuda">Administrador: acceso total. Personal de ventas: pedidos, clientes e historial de ventas.</div></div>' +
      '<div class="fila"><div class="campo"><label>' + (nuevo ? "Contraseña" : "Nueva contraseña (opcional)") + '</label><input name="clave" type="password" autocomplete="new-password"></div>' +
      '<div class="campo"><label>Repetir contraseña</label><input name="clave2" type="password" autocomplete="new-password"></div></div>' +
      '<div class="grupo-botones mt" style="justify-content:flex-end"><button type="button" class="secundario" data-cerrar-modal>Cancelar</button>' +
      '<button class="primario">' + (nuevo ? "Crear usuario" : "Guardar cambios") + "</button></div></form>");

    cuerpo.querySelector("#formUsuario").onsubmit = async function (e) {
      e.preventDefault();
      var form = e.target;
      var d = ui.datosFormulario(form);
      if (u.id === yo.id) d.rol = u.rol;
      var cambiaClave = nuevo || d.clave;
      var errores = App.auth.validarDatos(d, cambiaClave);
      if (!ui.mostrarErrores(form, errores)) return;
      try {
        if (nuevo) {
          await App.auth.registrar(d, d.rol, false);
        } else {
          await App.almacen.modificar("usuarios", function (l) {
            var x = l.find(function (y) { return y.id === u.id; });
            if (!x) throw new Error("El usuario ya no existe.");
            if (x.rol === "admin" && d.rol !== "admin" && cantidadAdminsActivos(l) <= 1) throw new Error("Debe existir al menos un administrador activo.");
            x.nombre = d.nombre;
            x.telefono = A.limpiarTelefono(d.telefono);
            x.rol = d.rol;
            if (d.clave) { x.sal = A.sal(); x.claveHash = A.hashClave(d.clave, x.sal); }
          });
        }
        ui.cerrarModal();
        ui.notificar(nuevo ? "Usuario creado." : "Usuario actualizado.", "exito");
        dibujarTabla();
      } catch (err) { ui.notificar(err.message, "error"); }
    };
  }

  App.vistasAdmin.usuarios = {
    render: async function (c) {
      await App.almacen.recargar("usuarios");
      c.innerHTML = '<div class="titulo-seccion"><h2>Usuarios y permisos</h2><button class="primario" id="btnNuevoUsuario">+ Nuevo usuario</button></div>' +
        '<div class="panel"><label>Mostrar</label><select id="uRol" style="max-width:280px"><option value="personal">Personal (administradores y ventas)</option><option value="admin">Administradores</option><option value="vendedor">Personal de ventas</option><option value="cliente">Clientes</option><option value="">Todos</option></select></div>' +
        '<div class="panel tabla-contenedor"><table><thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Último acceso</th><th>Estado</th><th>Acciones</th></tr></thead><tbody id="tablaUsuarios"></tbody></table></div>';
      document.getElementById("uRol").value = filtroRol;
      document.getElementById("uRol").onchange = function (e) { filtroRol = e.target.value; dibujarTabla(); };
      document.getElementById("btnNuevoUsuario").onclick = function () { formulario(null); };
      document.getElementById("tablaUsuarios").onclick = async function (e) {
        var b = e.target.closest("button");
        if (!b) return;
        var idU = b.getAttribute("data-editar") || b.getAttribute("data-alternar");
        var u = lista().find(function (x) { return x.id === idU; });
        if (!u) return;
        if (b.hasAttribute("data-editar")) formulario(u);
        if (b.hasAttribute("data-alternar")) {
          try {
            await App.almacen.modificar("usuarios", function (l) {
              var x = l.find(function (y) { return y.id === u.id; });
              if (x.activo && x.rol === "admin" && cantidadAdminsActivos(l) <= 1) throw new Error("Debe existir al menos un administrador activo.");
              x.activo = !x.activo;
            });
            ui.notificar("Usuario " + (u.activo ? "desactivado." : "activado."), "exito");
            dibujarTabla();
          } catch (err) { ui.notificar(err.message, "error"); }
        }
      };
      dibujarTabla();
    }
  };
})();
