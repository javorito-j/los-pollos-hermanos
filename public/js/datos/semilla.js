/* ============================================================
   Datos iniciales del sistema.
   Se cargan automáticamente la primera vez que se ejecuta
   (o al usar "Restablecer datos de demostración").
   ============================================================ */
window.App = window.App || {};

App.semilla = (function () {
  "use strict";
  var A = App.ayudas;

  var CATEGORIAS = ["Combos", "Pollo", "Acompañamientos", "Postres", "Bebidas"];

  var PRODUCTOS = [
    { nombre: "Combo Hermanos", categoria: "Combos", precio: 42, emoji: "🍗", destacado: true, descripcion: "2 piezas de pollo crujiente, papas medianas y gaseosa de 500 ml." },
    { nombre: "Combo Familiar", categoria: "Combos", precio: 135, emoji: "🍗", destacado: true, descripcion: "10 piezas de pollo, papas familiares, ensalada y gaseosa de 2 litros." },
    { nombre: "Combo Sándwich", categoria: "Combos", precio: 38, emoji: "🥪", destacado: false, descripcion: "Sándwich de pollo crispy, papas medianas y gaseosa de 500 ml." },
    { nombre: "Combo Alitas", categoria: "Combos", precio: 45, emoji: "🍗", destacado: false, descripcion: "8 alitas picantes o BBQ, papas medianas y gaseosa de 500 ml." },
    { nombre: "Bucket 8 piezas", categoria: "Pollo", precio: 89, emoji: "🍗", destacado: true, descripcion: "8 piezas de pollo crujiente con la receta secreta de la casa." },
    { nombre: "Pieza de pollo", categoria: "Pollo", precio: 13, emoji: "🍗", destacado: false, descripcion: "Una pieza de pollo crujiente (pierna, muslo, pecho o ala)." },
    { nombre: "Sándwich de pollo", categoria: "Pollo", precio: 29, emoji: "🥪", destacado: false, descripcion: "Pollo crispy, lechuga, tomate y salsa de la casa en pan brioche." },
    { nombre: "Nuggets x10", categoria: "Pollo", precio: 32, emoji: "🍗", destacado: false, descripcion: "10 nuggets de pollo con salsa a elección." },
    { nombre: "Papas doradas", categoria: "Acompañamientos", precio: 15, emoji: "🍟", destacado: false, descripcion: "Porción mediana de papas fritas sazonadas." },
    { nombre: "Ensalada fresca", categoria: "Acompañamientos", precio: 18, emoji: "🥗", destacado: false, descripcion: "Lechuga, tomate, zanahoria y aderezo de la casa." },
    { nombre: "Arroz con choclo", categoria: "Acompañamientos", precio: 12, emoji: "🍚", destacado: false, descripcion: "Porción de arroz graneado con choclo." },
    { nombre: "Helado de vainilla", categoria: "Postres", precio: 12, emoji: "🍦", destacado: false, descripcion: "Cono de helado suave de vainilla." },
    { nombre: "Brownie", categoria: "Postres", precio: 14, emoji: "🍫", destacado: false, descripcion: "Brownie de chocolate con nueces." },
    { nombre: "Gaseosa 500 ml", categoria: "Bebidas", precio: 10, emoji: "🥤", destacado: false, descripcion: "Bebida gaseosa fría de 500 ml." },
    { nombre: "Gaseosa 2 litros", categoria: "Bebidas", precio: 18, emoji: "🥤", destacado: false, descripcion: "Bebida gaseosa de 2 litros para compartir." },
    { nombre: "Limonada natural", categoria: "Bebidas", precio: 12, emoji: "🍋", destacado: false, descripcion: "Limonada preparada al momento, 500 ml." }
  ];

  function crearUsuario(datos, clave) {
    var s = A.sal();
    return {
      id: A.id("usr"),
      nombre: datos.nombre,
      correo: datos.correo.toLowerCase(),
      telefono: datos.telefono || "",
      direccion: datos.direccion || "",
      rol: datos.rol,
      activo: true,
      sal: s,
      claveHash: A.hashClave(clave, s),
      creado: (datos.creado || new Date()).toISOString()
    };
  }

  function generar() {
    var ahora = new Date();
    var productos = PRODUCTOS.map(function (p, i) {
      return {
        id: "prd-" + String(i + 1).padStart(3, "0"),
        nombre: p.nombre,
        categoria: p.categoria,
        precio: p.precio,
        descripcion: p.descripcion,
        emoji: p.emoji,
        imagen: "",
        destacado: p.destacado,
        activo: true,
        creado: ahora.toISOString()
      };
    });

    var usuarios = [
      crearUsuario({ nombre: "Administrador General", correo: "admin@pollos.com", telefono: "70000001", rol: "admin" }, "admin123"),
      crearUsuario({ nombre: "Personal de Ventas", correo: "ventas@pollos.com", telefono: "70000002", rol: "vendedor" }, "ventas123"),
      crearUsuario({ nombre: "Cliente de Prueba", correo: "cliente@demo.com", telefono: "71234567", direccion: "Av. Principal 123, zona Centro", rol: "cliente", creado: A.sumarDias(ahora, -20) }, "cliente123"),
      crearUsuario({ nombre: "María Fernández", correo: "maria@demo.com", telefono: "76543210", direccion: "Calle Los Pinos 45, zona Sur", rol: "cliente", creado: A.sumarDias(ahora, -18) }, "cliente123"),
      crearUsuario({ nombre: "Carlos Rojas", correo: "carlos@demo.com", telefono: "68889900", direccion: "Av. Los Álamos 780, zona Norte", rol: "cliente", creado: A.sumarDias(ahora, -15) }, "cliente123")
    ];

    // Pedidos de ejemplo de los últimos 14 días (para que los reportes muestren información)
    var semilla = 7;
    function azar() { semilla = (semilla * 9301 + 49297) % 233280; return semilla / 233280; }
    var clientes = usuarios.filter(function (u) { return u.rol === "cliente"; });
    var pagos = ["efectivo", "transferencia", "qr"];
    var pedidos = [];
    var numero = 0;

    for (var dia = 14; dia >= 0; dia--) {
      var cantidadPedidos = dia === 0 ? 3 : 1 + Math.floor(azar() * 3);
      for (var k = 0; k < cantidadPedidos; k++) {
        numero++;
        var cliente = clientes[Math.floor(azar() * clientes.length)];
        var fechaPedido = A.sumarDias(ahora, -dia);
        fechaPedido.setHours(11 + Math.floor(azar() * 9), Math.floor(azar() * 60), 0, 0);
        if (fechaPedido > ahora) fechaPedido = new Date(ahora.getTime() - (k + 1) * 600000);

        var items = [];
        var usados = {};
        var lineas = 1 + Math.floor(azar() * 3);
        for (var l = 0; l < lineas; l++) {
          var p = productos[Math.floor(azar() * productos.length)];
          if (usados[p.id]) continue;
          usados[p.id] = true;
          var cant = 1 + Math.floor(azar() * 3);
          items.push({ productoId: p.id, nombre: p.nombre, precio: p.precio, cantidad: cant, subtotal: A.redondear(p.precio * cant) });
        }
        var domicilio = azar() > 0.5;
        var subtotal = A.redondear(items.reduce(function (s, it) { return s + it.subtotal; }, 0));
        var envio = domicilio ? 10 : 0;

        var estado, recorrido;
        if (dia === 0) {
          recorrido = k === 0 ? ["Recibido"] : k === 1 ? ["Recibido", "En preparación"] : ["Recibido", "En preparación", domicilio ? "En camino" : "Listo para recojo"];
        } else if (azar() < 0.08) {
          recorrido = ["Recibido", "Cancelado"];
        } else {
          recorrido = ["Recibido", "En preparación", domicilio ? "En camino" : "Listo para recojo", "Entregado"];
        }
        estado = recorrido[recorrido.length - 1];
        var historial = recorrido.map(function (e, idx) {
          return { estado: e, fecha: new Date(fechaPedido.getTime() + idx * 12 * 60000).toISOString(), usuario: idx === 0 ? cliente.nombre : "Personal de Ventas" };
        });
        var pago = pagos[Math.floor(azar() * pagos.length)];

        pedidos.push({
          id: A.id("ped"),
          codigo: "LPH-" + String(numero).padStart(5, "0"),
          fecha: fechaPedido.toISOString(),
          clienteId: cliente.id,
          cliente: { nombre: cliente.nombre, telefono: cliente.telefono, correo: cliente.correo },
          entrega: domicilio ? "domicilio" : "recojo",
          direccion: domicilio ? cliente.direccion : "",
          referencia: "",
          pago: pago,
          pagoVerificado: estado === "Entregado",
          notas: "",
          items: items,
          subtotal: subtotal,
          costoEnvio: envio,
          total: A.redondear(subtotal + envio),
          estado: estado,
          historial: historial
        });
      }
    }

    var configuracion = {
      nombreTienda: "Los Pollos Hermanos",
      eslogan: "La calidad es lo primero",
      telefono: "70000000",
      direccion: "Av. Principal 500, zona Centro",
      horario: "Lunes a domingo de 11:00 a 22:00",
      costoEnvio: 10,
      pedidoMinimo: 15,
      categorias: CATEGORIAS.slice(),
      banco: "Banco Ejemplo S.A.",
      cuentaBancaria: "1000-2000-3000",
      titularCuenta: "Los Pollos Hermanos S.R.L.",
      qrImagen: "",
      version: 1
    };

    return { productos: productos, usuarios: usuarios, pedidos: pedidos, configuracion: configuracion };
  }

  return { generar: generar, CATEGORIAS: CATEGORIAS };
})();
