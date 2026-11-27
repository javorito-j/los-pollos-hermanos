/* ============================================================
   Reglas de negocio de los pedidos: creación, estados,
   verificación de pagos y cálculos.
   ============================================================ */
window.App = window.App || {};

App.pedidos = (function () {
  "use strict";
  var A = App.ayudas;

  var ESTADOS = ["Recibido", "En preparación", "Listo para recojo", "En camino", "Entregado", "Cancelado"];

  var METODOS_PAGO = {
    efectivo: "Efectivo al recibir",
    transferencia: "Transferencia bancaria",
    qr: "Pago con QR"
  };

  var ENTREGAS = { recojo: "Recojo en el establecimiento", domicilio: "Entrega a domicilio" };

  /** Estados a los que puede pasar un pedido desde su estado actual. */
  function siguientesEstados(pedido) {
    switch (pedido.estado) {
      case "Recibido": return ["En preparación", "Cancelado"];
      case "En preparación": return [pedido.entrega === "domicilio" ? "En camino" : "Listo para recojo", "Cancelado"];
      case "Listo para recojo":
      case "En camino": return ["Entregado"];
      default: return [];
    }
  }

  /** Pasos que se muestran en la barra de progreso del cliente. */
  function pasos(pedido) {
    return ["Recibido", "En preparación", pedido.entrega === "domicilio" ? "En camino" : "Listo para recojo", "Entregado"];
  }

  function todos() {
    return (App.almacen.obtener("pedidos") || []).slice().sort(function (a, b) { return new Date(b.fecha) - new Date(a.fecha); });
  }

  function delCliente(idCliente) { return todos().filter(function (p) { return p.clienteId === idCliente; }); }

  function validos(lista) { return (lista || todos()).filter(function (p) { return p.estado !== "Cancelado"; }); }

  function validarDatosPedido(datos) {
    var errores = {};
    if (!A.validar.texto(datos.nombre, 3)) errores.nombre = "Ingrese el nombre de quien recibe el pedido.";
    if (!A.validar.telefono(datos.telefono)) errores.telefono = "Ingrese un teléfono válido de Bolivia (ej.: 71234567).";
    if (!ENTREGAS[datos.entrega]) errores.entrega = "Seleccione la modalidad de entrega.";
    if (datos.entrega === "domicilio" && !A.validar.texto(datos.direccion, 8)) errores.direccion = "Ingrese la dirección completa (zona, calle y número).";
    if (!METODOS_PAGO[datos.pago]) errores.pago = "Seleccione un método de pago.";
    return errores;
  }

  /** Registra un nuevo pedido con los productos del carrito. */
  async function crear(datos) {
    var usuario = App.auth.actual();
    if (!usuario) throw new Error("Debe iniciar sesión para confirmar el pedido.");
    await App.almacen.recargar("productos");
    var lineas = App.carrito.lineas();
    if (!lineas.length) throw new Error("El carrito está vacío.");

    var config = App.almacen.obtener("configuracion");
    var items = lineas.map(function (l) {
      return { productoId: l.producto.id, nombre: l.producto.nombre, precio: l.producto.precio, cantidad: l.cantidad, subtotal: l.subtotal };
    });
    var subtotal = A.redondear(items.reduce(function (s, i) { return s + i.subtotal; }, 0));
    if (subtotal < Number(config.pedidoMinimo || 0)) throw new Error("El pedido mínimo es de " + A.dinero(config.pedidoMinimo) + ".");
    var envio = datos.entrega === "domicilio" ? A.redondear(config.costoEnvio || 0) : 0;
    var ahora = new Date().toISOString();

    var pedido = {
      id: A.id("ped"),
      codigo: "",
      fecha: ahora,
      clienteId: usuario.id,
      cliente: { nombre: datos.nombre.trim(), telefono: A.limpiarTelefono(datos.telefono), correo: usuario.correo },
      entrega: datos.entrega,
      direccion: datos.entrega === "domicilio" ? datos.direccion.trim() : "",
      referencia: (datos.referencia || "").trim(),
      pago: datos.pago,
      pagoVerificado: false,
      notas: (datos.notas || "").trim(),
      items: items,
      subtotal: subtotal,
      costoEnvio: envio,
      total: A.redondear(subtotal + envio),
      estado: "Recibido",
      historial: [{ estado: "Recibido", fecha: ahora, usuario: usuario.nombre }]
    };

    await App.almacen.modificar("pedidos", function (lista) {
      var mayor = lista.reduce(function (m, p) {
        var n = parseInt(String(p.codigo).replace(/\D/g, ""), 10) || 0;
        return Math.max(m, n);
      }, 0);
      pedido.codigo = "LPH-" + String(mayor + 1).padStart(5, "0");
      lista.push(pedido);
    });

    // Guarda los datos de entrega en el perfil para la próxima compra
    if (!usuario.direccion && pedido.direccion) {
      await App.almacen.modificar("usuarios", function (lista) {
        var u = lista.find(function (x) { return x.id === usuario.id; });
        if (u) u.direccion = pedido.direccion;
      });
    }
    App.carrito.vaciar();
    return pedido;
  }

  async function cambiarEstado(idPedido, nuevoEstado, motivo) {
    var usuario = App.auth.actual();
    var resultado = await App.almacen.modificar("pedidos", function (lista) {
      var p = lista.find(function (x) { return x.id === idPedido; });
      if (!p) throw new Error("El pedido no existe.");
      var permitido = siguientesEstados(p).indexOf(nuevoEstado) !== -1;
      if (!permitido) throw new Error("No se puede cambiar de \"" + p.estado + "\" a \"" + nuevoEstado + "\".");
      if (nuevoEstado === "Entregado" && p.pago !== "efectivo" && !p.pagoVerificado) {
        throw new Error("Antes de entregar, debe verificar el pago (" + METODOS_PAGO[p.pago] + ") desde el detalle del pedido.");
      }
      p.estado = nuevoEstado;
      if (nuevoEstado === "Entregado" && p.pago === "efectivo") p.pagoVerificado = true;
      p.historial.push({ estado: nuevoEstado, fecha: new Date().toISOString(), usuario: usuario ? usuario.nombre : "Sistema", motivo: motivo || "" });
      return p;
    });
    return resultado;
  }

  /** El cliente puede cancelar mientras el pedido sigue en estado "Recibido". */
  async function cancelarPorCliente(idPedido) {
    var usuario = App.auth.actual();
    await App.almacen.recargar("pedidos");
    var p = (App.almacen.obtener("pedidos") || []).find(function (x) { return x.id === idPedido; });
    if (!p || !usuario || p.clienteId !== usuario.id) throw new Error("Pedido no encontrado.");
    if (p.estado !== "Recibido") throw new Error("El pedido ya está en preparación y no puede cancelarse. Comuníquese con el restaurante.");
    return cambiarEstado(idPedido, "Cancelado", "Cancelado por el cliente");
  }

  async function verificarPago(idPedido) {
    var usuario = App.auth.actual();
    return App.almacen.modificar("pedidos", function (lista) {
      var p = lista.find(function (x) { return x.id === idPedido; });
      if (!p) throw new Error("El pedido no existe.");
      p.pagoVerificado = true;
      p.historial.push({ estado: p.estado, fecha: new Date().toISOString(), usuario: usuario ? usuario.nombre : "Sistema", motivo: "Pago verificado" });
      return p;
    });
  }

  function buscarPorCodigo(codigo, telefono) {
    var c = String(codigo || "").trim().toUpperCase();
    var t = A.limpiarTelefono(telefono || "");
    return todos().find(function (p) { return p.codigo === c && p.cliente.telefono === t; }) || null;
  }

  function enRango(lista, desde, hasta) {
    return lista.filter(function (p) {
      var dia = A.claveDia(p.fecha);
      return (!desde || dia >= desde) && (!hasta || dia <= hasta);
    });
  }

  return {
    ESTADOS: ESTADOS, METODOS_PAGO: METODOS_PAGO, ENTREGAS: ENTREGAS,
    siguientesEstados: siguientesEstados, pasos: pasos, todos: todos, delCliente: delCliente, validos: validos,
    validarDatosPedido: validarDatosPedido, crear: crear, cambiarEstado: cambiarEstado,
    cancelarPorCliente: cancelarPorCliente, verificarPago: verificarPago, buscarPorCodigo: buscarPorCodigo, enRango: enRango
  };
})();
