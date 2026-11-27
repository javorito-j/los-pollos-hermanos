/* ============================================================
   Vistas: Acceso (iniciar sesión / registrarse) y Mi cuenta
   (RF01, RF02)
   ============================================================ */
(function () {
  "use strict";
  var A = App.ayudas, h = A.h, ui = App.ui;

  function destinoTrasAcceso(usuario, volver) {
    if (volver && volver !== "acceso") return volver;
    return usuario.rol === "cliente" ? "tienda" : "admin/resumen";
  }

  App.vistas.acceso = {
    titulo: "Ingresar",
    render: async function (app, params) {
      var u = App.auth.actual();
      if (u) { App.enrutador.ir(destinoTrasAcceso(u, params.volver)); return; }
      var pestana = params.modo === "registro" ? "registro" : "ingreso";

      app.innerHTML = '<div class="caja-acceso"><div class="pestanas">' +
        '<button data-p="ingreso">Iniciar sesión</button><button data-p="registro">Crear cuenta</button></div>' +
        '<form class="panel" id="formIngreso" novalidate><h3>Iniciar sesión</h3>' +
        '<div class="campo"><label>Correo electrónico</label><input name="correo" type="email" autocomplete="username"></div>' +
        '<div class="campo"><label>Contraseña</label><input name="clave" type="password" autocomplete="current-password"></div>' +
        '<button class="primario btn-bloque mt">Ingresar</button>' +
        '<div class="credenciales-demo"><b>Cuentas de demostración</b><br>' +
        "Administrador: admin@pollos.com / admin123<br>Personal de ventas: ventas@pollos.com / ventas123<br>Cliente: cliente@demo.com / cliente123</div></form>" +
        '<form class="panel" id="formRegistro" novalidate><h3>Crear cuenta de cliente</h3>' +
        '<div class="campo"><label>Nombre completo</label><input name="nombre" maxlength="80" autocomplete="name"></div>' +
        '<div class="campo"><label>Correo electrónico</label><input name="correo" type="email" maxlength="100" autocomplete="email"></div>' +
        '<div class="campo"><label>Teléfono / celular</label><input name="telefono" inputmode="tel" maxlength="15" placeholder="71234567"></div>' +
        '<div class="campo"><label>Dirección (opcional)</label><input name="direccion" maxlength="150" placeholder="Zona, calle y número"></div>' +
        '<div class="fila"><div class="campo"><label>Contraseña</label><input name="clave" type="password" autocomplete="new-password"></div>' +
        '<div class="campo"><label>Repetir contraseña</label><input name="clave2" type="password" autocomplete="new-password"></div></div>' +
        '<div class="ayuda">Mínimo 6 caracteres. La contraseña se guarda cifrada.</div>' +
        '<button class="primario btn-bloque mt">Crear cuenta</button></form></div>';

      function cambiarPestana(p) {
        pestana = p;
        app.querySelectorAll("[data-p]").forEach(function (b) { b.classList.toggle("activo", b.getAttribute("data-p") === p); });
        document.getElementById("formIngreso").classList.toggle("oculto", p !== "ingreso");
        document.getElementById("formRegistro").classList.toggle("oculto", p !== "registro");
      }
      app.querySelectorAll("[data-p]").forEach(function (b) { b.onclick = function () { cambiarPestana(b.getAttribute("data-p")); }; });
      cambiarPestana(pestana);

      document.getElementById("formIngreso").onsubmit = async function (e) {
        e.preventDefault();
        var d = ui.datosFormulario(e.target);
        var errores = {};
        if (!A.validar.correo(d.correo)) errores.correo = "Ingrese su correo electrónico.";
        if (!d.clave) errores.clave = "Ingrese su contraseña.";
        if (!ui.mostrarErrores(e.target, errores)) return;
        try {
          var usuario = await App.auth.iniciarSesion(d.correo, d.clave);
          ui.notificar("Bienvenido(a), " + usuario.nombre + ".", "exito");
          App.enrutador.ir(destinoTrasAcceso(usuario, params.volver));
        } catch (err) {
          ui.mostrarErrores(e.target, { clave: err.message });
        }
      };

      document.getElementById("formRegistro").onsubmit = async function (e) {
        e.preventDefault();
        var d = ui.datosFormulario(e.target);
        if (!ui.mostrarErrores(e.target, App.auth.validarDatos(d, true))) return;
        try {
          var usuario = await App.auth.registrar(d, "cliente", true);
          ui.notificar("Cuenta creada. ¡Bienvenido(a), " + usuario.nombre + "!", "exito");
          App.enrutador.ir(destinoTrasAcceso(usuario, params.volver));
        } catch (err) {
          ui.mostrarErrores(e.target, { correo: err.message });
        }
      };
    }
  };

  App.vistas.cuenta = {
    titulo: "Mi cuenta",
    render: async function (app) {
      var u = App.auth.actual();
      var pedidos = App.pedidos.delCliente(u.id);
      var gastado = App.pedidos.validos(pedidos).reduce(function (s, p) { return s + p.total; }, 0);

      app.innerHTML = '<h2>Mi cuenta</h2><div class="indicadores mb">' +
        '<div class="indicador"><div class="etiqueta">Pedidos realizados</div><div class="valor">' + pedidos.length + "</div></div>" +
        '<div class="indicador"><div class="etiqueta">Total de compras</div><div class="valor">' + A.dinero(gastado) + "</div></div>" +
        '<div class="indicador"><div class="etiqueta">Cliente desde</div><div class="valor" style="font-size:1.2rem">' + A.fecha(u.creado) + "</div></div></div>" +
        '<div class="rejilla-2"><form class="panel" id="formPerfil" novalidate><h3>Datos personales</h3>' +
        '<div class="campo"><label>Nombre completo</label><input name="nombre" value="' + h(u.nombre) + '" maxlength="80"></div>' +
        '<div class="campo"><label>Correo electrónico</label><input value="' + h(u.correo) + '" disabled><div class="ayuda">El correo no se puede modificar.</div></div>' +
        '<input type="hidden" name="correo" value="' + h(u.correo) + '">' +
        '<div class="campo"><label>Teléfono / celular</label><input name="telefono" value="' + h(u.telefono) + '" maxlength="15"></div>' +
        '<div class="campo"><label>Dirección de entrega</label><input name="direccion" value="' + h(u.direccion) + '" maxlength="150"></div>' +
        '<button class="primario mt">Guardar cambios</button></form>' +
        '<form class="panel" id="formClave" novalidate><h3>Cambiar contraseña</h3>' +
        '<div class="campo"><label>Contraseña actual</label><input name="actual" type="password" autocomplete="current-password"></div>' +
        '<div class="campo"><label>Nueva contraseña</label><input name="clave" type="password" autocomplete="new-password"></div>' +
        '<div class="campo"><label>Repetir nueva contraseña</label><input name="clave2" type="password" autocomplete="new-password"></div>' +
        '<button class="primario mt">Actualizar contraseña</button></form></div>';

      document.getElementById("formPerfil").onsubmit = async function (e) {
        e.preventDefault();
        var d = ui.datosFormulario(e.target);
        if (!ui.mostrarErrores(e.target, App.auth.validarDatos(d, false))) return;
        try {
          await App.auth.actualizarPerfil(d);
          App.enrutador.refrescarNavegacion();
          ui.notificar("Datos actualizados correctamente.", "exito");
        } catch (err) { ui.notificar(err.message, "error"); }
      };

      document.getElementById("formClave").onsubmit = async function (e) {
        e.preventDefault();
        var d = ui.datosFormulario(e.target);
        var errores = {};
        if (!d.actual) errores.actual = "Ingrese su contraseña actual.";
        if (!A.validar.clave(d.clave)) errores.clave = "La nueva contraseña debe tener al menos 6 caracteres.";
        if (d.clave !== d.clave2) errores.clave2 = "Las contraseñas no coinciden.";
        if (!ui.mostrarErrores(e.target, errores)) return;
        try {
          await App.auth.cambiarClave(d.actual, d.clave);
          e.target.reset();
          ui.notificar("Contraseña actualizada.", "exito");
        } catch (err) { ui.mostrarErrores(e.target, { actual: err.message }); }
      };
    }
  };
})();
