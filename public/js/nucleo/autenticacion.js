/* ============================================================
   Autenticación y control de acceso por roles.
   Roles: "admin" (administrador), "vendedor" (personal de ventas)
          y "cliente".
   ============================================================ */
window.App = window.App || {};

App.auth = (function () {
  "use strict";
  var A = App.ayudas;
  var CLAVE_SESION = "lph_sesion";

  var PERMISOS = {
    admin: ["resumen", "pedidos", "productos", "clientes", "ventas", "reportes", "usuarios", "configuracion"],
    vendedor: ["resumen", "pedidos", "clientes", "ventas"],
    cliente: []
  };

  var NOMBRES_ROL = { admin: "Administrador", vendedor: "Personal de ventas", cliente: "Cliente" };

  function usuarios() { return App.almacen.obtener("usuarios") || []; }

  function actual() {
    var idSesion = localStorage.getItem(CLAVE_SESION);
    if (!idSesion) return null;
    var u = usuarios().find(function (x) { return x.id === idSesion; });
    if (!u || !u.activo) { localStorage.removeItem(CLAVE_SESION); return null; }
    return u;
  }

  function esPersonal() { var u = actual(); return !!u && (u.rol === "admin" || u.rol === "vendedor"); }
  function esAdmin() { var u = actual(); return !!u && u.rol === "admin"; }
  function puede(seccion) { var u = actual(); return !!u && (PERMISOS[u.rol] || []).indexOf(seccion) !== -1; }

  async function iniciarSesion(correo, clave) {
    await App.almacen.recargar("usuarios");
    var c = String(correo || "").trim().toLowerCase();
    var u = usuarios().find(function (x) { return x.correo === c; });
    if (!u || u.claveHash !== A.hashClave(clave, u.sal)) throw new Error("Correo o contraseña incorrectos.");
    if (!u.activo) throw new Error("La cuenta está desactivada. Comuníquese con el administrador.");
    localStorage.setItem(CLAVE_SESION, u.id);
    await App.almacen.modificar("usuarios", function (lista) {
      var x = lista.find(function (y) { return y.id === u.id; });
      if (x) x.ultimoAcceso = new Date().toISOString();
    });
    return u;
  }

  function cerrarSesion() { localStorage.removeItem(CLAVE_SESION); }

  function validarDatos(datos, conClave) {
    var errores = {};
    if (!A.validar.texto(datos.nombre, 3)) errores.nombre = "Ingrese su nombre completo (mínimo 3 caracteres).";
    if (!A.validar.correo(datos.correo)) errores.correo = "Ingrese un correo electrónico válido.";
    if (!A.validar.telefono(datos.telefono)) errores.telefono = "Ingrese un teléfono válido de Bolivia (ej.: 71234567).";
    if (conClave) {
      if (!A.validar.clave(datos.clave)) errores.clave = "La contraseña debe tener al menos 6 caracteres.";
      if (datos.clave !== datos.clave2) errores.clave2 = "Las contraseñas no coinciden.";
    }
    return errores;
  }

  /** Crea una cuenta. Si "rol" no se indica, se crea como cliente. */
  async function registrar(datos, rol, iniciar) {
    var s = A.sal();
    var nuevo = {
      id: A.id("usr"),
      nombre: datos.nombre.trim(),
      correo: datos.correo.trim().toLowerCase(),
      telefono: A.limpiarTelefono(datos.telefono),
      direccion: (datos.direccion || "").trim(),
      rol: rol || "cliente",
      activo: true,
      sal: s,
      claveHash: A.hashClave(datos.clave, s),
      creado: new Date().toISOString()
    };
    await App.almacen.modificar("usuarios", function (lista) {
      if (lista.some(function (x) { return x.correo === nuevo.correo; })) throw new Error("Ya existe una cuenta con ese correo electrónico.");
      lista.push(nuevo);
    });
    if (iniciar) localStorage.setItem(CLAVE_SESION, nuevo.id);
    return nuevo;
  }

  async function actualizarPerfil(datos) {
    var u = actual();
    if (!u) throw new Error("Debe iniciar sesión.");
    await App.almacen.modificar("usuarios", function (lista) {
      var x = lista.find(function (y) { return y.id === u.id; });
      x.nombre = datos.nombre.trim();
      x.telefono = A.limpiarTelefono(datos.telefono);
      x.direccion = (datos.direccion || "").trim();
    });
  }

  async function cambiarClave(claveActual, nueva) {
    var u = actual();
    if (!u) throw new Error("Debe iniciar sesión.");
    if (u.claveHash !== A.hashClave(claveActual, u.sal)) throw new Error("La contraseña actual es incorrecta.");
    if (!A.validar.clave(nueva)) throw new Error("La nueva contraseña debe tener al menos 6 caracteres.");
    await App.almacen.modificar("usuarios", function (lista) {
      var x = lista.find(function (y) { return y.id === u.id; });
      x.sal = A.sal();
      x.claveHash = A.hashClave(nueva, x.sal);
    });
  }

  return {
    actual: actual, esPersonal: esPersonal, esAdmin: esAdmin, puede: puede,
    iniciarSesion: iniciarSesion, cerrarSesion: cerrarSesion, registrar: registrar,
    validarDatos: validarDatos, actualizarPerfil: actualizarPerfil, cambiarClave: cambiarClave,
    NOMBRES_ROL: NOMBRES_ROL, PERMISOS: PERMISOS
  };
})();
