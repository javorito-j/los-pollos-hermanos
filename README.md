# Los Pollos Hermanos – Sistema Web de Ventas v1.0

Sistema web completo de ventas: tienda online para clientes y panel administrativo para el personal.
Funciona en **localhost**, **no usa base de datos** (guarda la información en archivos JSON) y **no requiere instalar ningún programa**.

---

## 1. Cómo ejecutar el sistema

### Windows (recomendado)
1. Descomprima el archivo `.zip` en cualquier carpeta (por ejemplo, el Escritorio).
2. Haga doble clic en **`INICIAR-WINDOWS.bat`**.
3. Se abrirá una ventana negra (el servidor) y el navegador con la dirección **http://localhost:8080/**.
4. **No cierre la ventana negra** mientras use el sistema. Para detenerlo, ciérrela o presione `Ctrl + C`.

> El servidor usa PowerShell, que viene incluido en Windows 10 y 11.
> Si el puerto 8080 está ocupado, el sistema usa automáticamente el siguiente (8081, 8082…). Revise la dirección que aparece en la ventana negra.
> Si Windows muestra "Windows protegió su PC", pulse **Más información → Ejecutar de todas formas**.

### macOS / Linux
1. Abra una terminal en la carpeta del sistema.
2. Ejecute: `sh iniciar-mac-linux.sh`
3. Abra **http://localhost:8080/** si el navegador no se abre solo.

> Usa Python 3, que viene incluido en Linux y en la mayoría de equipos Mac.

### Sin servidor (opción de respaldo)
Abra directamente `public/index.html` con doble clic. El sistema funciona igual, pero los datos se guardan solo en ese navegador (aparece un aviso amarillo en la parte superior).

---

## 2. Cuentas de demostración

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | admin@pollos.com | admin123 |
| Personal de ventas | ventas@pollos.com | ventas123 |
| Cliente | cliente@demo.com | cliente123 |

Los clientes nuevos pueden crear su propia cuenta desde **Ingresar → Crear cuenta**.

---

## 3. Funcionalidades

### Clientes (tienda online)
- Catálogo con búsqueda, filtro por categoría, orden por precio y detalle del producto.
- Registro de cuenta e inicio de sesión (contraseñas cifradas con SHA-256 y sal).
- Carrito: agregar, modificar cantidades, eliminar y calcular totales automáticamente.
- Confirmación del pedido: recojo o entrega a domicilio (con costo de envío), pago en efectivo, por transferencia o con QR.
- Código único de pedido (LPH-00001).
- "Mis pedidos": estado en tiempo real, historial, cancelación (mientras esté en "Recibido") y "Volver a pedir".
- "Seguir pedido": consulta por código y teléfono sin iniciar sesión.
- "Mi cuenta": edición de datos y cambio de contraseña.

### Personal (panel administrativo)
| Sección | Administrador | Personal de ventas |
|---|:---:|:---:|
| Resumen (ventas del día, pedidos en curso, gráficos) | ✔ | ✔ |
| Pedidos (filtros, cambio de estado, verificación de pago, ticket) | ✔ | ✔ |
| Clientes (historial de compras, exportación CSV) | ✔ | ✔ |
| Historial de ventas (por fechas y método de pago, CSV) | ✔ | ✔ |
| Productos (registrar, editar, imagen, activar/desactivar, eliminar) | ✔ | — |
| Reportes (por día, producto, categoría, pago, entrega y estado) | ✔ | — |
| Usuarios y permisos | ✔ | — |
| Configuración y copias de seguridad | ✔ | — |

**Flujo de estados del pedido:**
Recibido → En preparación → Listo para recojo / En camino → Entregado (o Cancelado).
Un pedido pagado por transferencia o QR no puede marcarse como entregado sin verificar antes el pago.

---

## 4. Estructura de carpetas

```
los-pollos-hermanos/
├── INICIAR-WINDOWS.bat        Inicia el sistema en Windows
├── iniciar-mac-linux.sh       Inicia el sistema en macOS / Linux
├── README.md                  Este documento
├── servidor/
│   ├── servidor.ps1           Servidor local para Windows (PowerShell)
│   └── servidor.py            Servidor local para macOS / Linux (Python 3)
├── datos/                     Archivos JSON con la información (se crean solos)
│   ├── productos.json
│   ├── usuarios.json
│   ├── pedidos.json
│   └── configuracion.json
└── public/                    Aplicación web
    ├── index.html
    ├── css/estilos.css
    ├── img/logo.svg
    └── js/
        ├── app.js                 Inicio de la aplicación
        ├── util/                  Utilidades (cifrado, formato, interfaz)
        ├── datos/semilla.js       Datos iniciales de demostración
        ├── nucleo/                Lógica: almacenamiento, sesión, carrito, pedidos, rutas
        └── vistas/                Pantallas del cliente
            └── admin/             Pantallas del panel administrativo
```

---

## 5. Datos y copias de seguridad
- La primera vez que se ejecuta, el sistema crea los archivos de `datos/` con productos, usuarios y pedidos de ejemplo.
- Para empezar desde cero con los datos de ejemplo: **Configuración → Restablecer datos de demostración** (o borre los archivos de `datos/` con el servidor detenido).
- Para guardar una copia: **Configuración → Descargar copia de seguridad** (archivo `.json`). Se restaura con **Restaurar copia**.

## 6. Usar el sistema desde otro dispositivo
Por seguridad, el servidor solo atiende al mismo equipo (`localhost`). Varias pestañas o navegadores del mismo equipo comparten los mismos datos. Por ejemplo, el cliente puede usar Chrome y el administrador Edge para ver cómo llegan los pedidos en tiempo real.

## 7. Notas técnicas
- Tecnologías: HTML5, CSS3 y JavaScript sin librerías externas; servidor con PowerShell (.NET HttpListener) o con la biblioteca estándar de Python.
- El texto que ingresan los usuarios se escapa antes de mostrarse, para evitar la inyección de código.
- Este sistema está pensado para uso local y académico. El control de acceso se realiza en el navegador. Para publicarlo en internet habría que validar los permisos también en un servidor con base de datos.
