# ============================================================
#  Los Pollos Hermanos - Sistema Web de Ventas
#  Servidor local para Windows (usa PowerShell, incluido en Windows)
#  - Sirve la aplicacion web desde la carpeta "public"
#  - Guarda los datos en archivos JSON dentro de la carpeta "datos"
#  No requiere base de datos ni instalar ningun programa.
# ============================================================
param([int]$Puerto = 8080)

$ErrorActionPreference = 'Stop'

$CarpetaServidor = Split-Path -Parent $MyInvocation.MyCommand.Path
$CarpetaRaiz     = Split-Path -Parent $CarpetaServidor
$CarpetaPublica  = [System.IO.Path]::GetFullPath((Join-Path $CarpetaRaiz 'public'))
$CarpetaDatos    = [System.IO.Path]::GetFullPath((Join-Path $CarpetaRaiz 'datos'))

if (-not (Test-Path $CarpetaDatos)) { New-Item -ItemType Directory -Path $CarpetaDatos | Out-Null }

$Colecciones = @('productos', 'usuarios', 'pedidos', 'configuracion')

$TiposMime = @{
    '.html' = 'text/html; charset=utf-8'
    '.css'  = 'text/css; charset=utf-8'
    '.js'   = 'application/javascript; charset=utf-8'
    '.json' = 'application/json; charset=utf-8'
    '.svg'  = 'image/svg+xml'
    '.png'  = 'image/png'
    '.jpg'  = 'image/jpeg'
    '.jpeg' = 'image/jpeg'
    '.gif'  = 'image/gif'
    '.ico'  = 'image/x-icon'
    '.webp' = 'image/webp'
    '.txt'  = 'text/plain; charset=utf-8'
}

function Enviar-Bytes($Respuesta, [int]$Codigo, [string]$Tipo, [byte[]]$Bytes) {
    $Respuesta.StatusCode = $Codigo
    $Respuesta.ContentType = $Tipo
    $Respuesta.Headers.Add('Cache-Control', 'no-store')
    $Respuesta.ContentLength64 = $Bytes.Length
    if ($Bytes.Length -gt 0) { $Respuesta.OutputStream.Write($Bytes, 0, $Bytes.Length) }
    $Respuesta.OutputStream.Close()
}

function Enviar-Texto($Respuesta, [int]$Codigo, [string]$Tipo, [string]$Texto) {
    $Bytes = [System.Text.Encoding]::UTF8.GetBytes($Texto)
    Enviar-Bytes $Respuesta $Codigo $Tipo $Bytes
}

function Atender-Api($Peticion, $Respuesta, [string]$Ruta) {
    $Tipo = 'application/json; charset=utf-8'

    if ($Ruta -eq '/api/estado') {
        Enviar-Texto $Respuesta 200 $Tipo '{"ok":true,"modo":"servidor","servidor":"powershell"}'
        return
    }

    $Nombre = ''
    if ($Ruta.StartsWith('/api/datos/')) { $Nombre = $Ruta.Substring('/api/datos/'.Length) }
    if ($Colecciones -notcontains $Nombre) {
        Enviar-Texto $Respuesta 404 $Tipo '{"error":"Coleccion no valida"}'
        return
    }
    $Archivo = Join-Path $CarpetaDatos ($Nombre + '.json')

    if ($Peticion.HttpMethod -eq 'GET') {
        if (Test-Path $Archivo) {
            Enviar-Bytes $Respuesta 200 $Tipo ([System.IO.File]::ReadAllBytes($Archivo))
        } else {
            Enviar-Texto $Respuesta 200 $Tipo 'null'
        }
        return
    }

    if ($Peticion.HttpMethod -eq 'PUT') {
        $Memoria = New-Object System.IO.MemoryStream
        $Peticion.InputStream.CopyTo($Memoria)
        $Bytes = $Memoria.ToArray()
        if ($Bytes.Length -eq 0) {
            Enviar-Texto $Respuesta 400 $Tipo '{"error":"Contenido vacio"}'
            return
        }
        # Escritura segura: primero a un archivo temporal y luego se reemplaza
        $Temporal = $Archivo + '.tmp'
        [System.IO.File]::WriteAllBytes($Temporal, $Bytes)
        if (Test-Path $Archivo) { Remove-Item $Archivo -Force }
        Move-Item $Temporal $Archivo -Force
        Enviar-Texto $Respuesta 200 $Tipo '{"ok":true}'
        return
    }

    Enviar-Texto $Respuesta 405 $Tipo '{"error":"Metodo no permitido"}'
}

function Atender-Archivo($Respuesta, [string]$Ruta) {
    if ($Ruta -eq '/' -or $Ruta -eq '') { $Ruta = '/index.html' }
    $Relativa = $Ruta.TrimStart('/').Replace('/', [System.IO.Path]::DirectorySeparatorChar)
    $Completa = [System.IO.Path]::GetFullPath((Join-Path $CarpetaPublica $Relativa))

    # Evita salir de la carpeta publica
    if (-not $Completa.StartsWith($CarpetaPublica, [System.StringComparison]::OrdinalIgnoreCase)) {
        Enviar-Texto $Respuesta 403 'text/plain; charset=utf-8' 'Acceso denegado'
        return
    }
    if (-not (Test-Path $Completa -PathType Leaf)) {
        Enviar-Texto $Respuesta 404 'text/plain; charset=utf-8' 'Archivo no encontrado'
        return
    }
    $Extension = [System.IO.Path]::GetExtension($Completa).ToLower()
    $Tipo = $TiposMime[$Extension]
    if (-not $Tipo) { $Tipo = 'application/octet-stream' }
    Enviar-Bytes $Respuesta 200 $Tipo ([System.IO.File]::ReadAllBytes($Completa))
}

# ---- Inicio del servidor (si el puerto esta ocupado prueba el siguiente) ----
$Escucha = $null
for ($p = $Puerto; $p -lt ($Puerto + 20); $p++) {
    try {
        $Intento = New-Object System.Net.HttpListener
        $Intento.Prefixes.Add("http://localhost:$p/")
        $Intento.Start()
        $Escucha = $Intento
        $Puerto = $p
        break
    } catch {
        try { $Intento.Close() } catch {}
    }
}
if ($null -eq $Escucha) {
    Write-Host 'No se pudo iniciar el servidor: todos los puertos estan ocupados.' -ForegroundColor Red
    exit 1
}

$Direccion = "http://localhost:$Puerto/"
Write-Host ''
Write-Host '  ==============================================' -ForegroundColor Yellow
Write-Host '   LOS POLLOS HERMANOS - Sistema Web de Ventas' -ForegroundColor Yellow
Write-Host '  ==============================================' -ForegroundColor Yellow
Write-Host "   Sistema disponible en: $Direccion" -ForegroundColor Green
Write-Host "   Datos guardados en:    $CarpetaDatos"
Write-Host '   Para detener el servidor cierre esta ventana o presione Ctrl + C.'
Write-Host ''

try { Start-Process $Direccion } catch {}

try {
    while ($Escucha.IsListening) {
        $Tarea = $Escucha.GetContextAsync()
        while (-not $Tarea.AsyncWaitHandle.WaitOne(300)) { }
        $Contexto = $Tarea.GetAwaiter().GetResult()
        $Peticion = $Contexto.Request
        $Respuesta = $Contexto.Response
        $Ruta = [System.Uri]::UnescapeDataString($Peticion.Url.AbsolutePath)
        try {
            if ($Ruta.StartsWith('/api/')) {
                Atender-Api $Peticion $Respuesta $Ruta
            } else {
                Atender-Archivo $Respuesta $Ruta
            }
            Write-Host ("  {0}  {1,-4} {2}" -f (Get-Date -Format 'HH:mm:ss'), $Peticion.HttpMethod, $Ruta) -ForegroundColor DarkGray
        } catch {
            Write-Host ("  Error al atender {0}: {1}" -f $Ruta, $_.Exception.Message) -ForegroundColor Red
            try { Enviar-Texto $Respuesta 500 'application/json; charset=utf-8' '{"error":"Error interno del servidor"}' } catch {}
        }
    }
} finally {
    $Escucha.Stop()
    $Escucha.Close()
}
