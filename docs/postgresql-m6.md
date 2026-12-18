# Backend de Feria Andina · Módulo 6

## Preparar PostgreSQL

1. Identificá la instancia y la base con `SELECT current_database(), current_user, inet_server_port(), current_setting('data_directory');`.
2. Para una instalación nueva, seguí la [preparación del README](../README.md#postgresql-esquema-y-datos-de-ejemplo). En bases ya creadas, hacé una copia de seguridad y consultá `SELECT version FROM public.migraciones ORDER BY version;` en cada una antes de aplicar cambios.
3. En las bases de desarrollo y de pruebas aplicá como administrador solo las migraciones pendientes en orden. Después de 001 siguen [002](postgresql-m6-002.sql), [003](postgresql-003-nombre.sql) y [004](postgresql-004-administrador.sql). Desde la raíz podés usar `psql -X -h 127.0.0.1 -p <puerto> -U <administrador> -d <base> -W -v ON_ERROR_STOP=1 -f docs/postgresql-004-administrador.sql` para esta última.
4. Verificá que figuren `001`, `002`, `003` y `004` en `public.migraciones`. La API usa el rol `feria_andina_m4_app`.

La migración 002 agrega credenciales, pertenencia y fecha de entrega, preserva los registros existentes y ajusta la secuencia de productos si había IDs cargados a mano. Las cuentas anteriores pueden seguir sin credenciales hasta su provisión. Los pedidos históricos `confirmado` y `en_preparacion` se muestran como `recibido` y pueden avanzar a `preparado`. Los entregados sin fecha comprobable quedan fuera de ventas.

La 003 agrega `usuarios.nombre` para el encabezado. Para cuentas existentes toma el nombre de la cooperativa asociada o el alias del correo sin dominio ni sufijo de dirección. Si ambos faltan, usa el rol y el ID. Revisá los nombres con `SELECT id, nombre FROM public.usuarios ORDER BY id;`. Podés corregirlos como administrador sin cambiar credenciales. La sesión recupera el nombre vigente al recargar la página.

El rol de aplicación recibe permiso para insertar productos y usar su secuencia, actualizar nombre, precio, stock y actividad, y actualizar estado y fechas de pedidos. Las bajas de producto son lógicas. La gestión de cuentas y de su pertenencia queda en manos del administrador.

## Provisionar una cuenta

Usá una base de demo autorizada que tenga al menos una cooperativa activa para el rol operador. Ejecutá el bloque una vez por cada rol desde PowerShell 7, con las dependencias de API ya instaladas. El ID debe estar libre o corresponder a una cuenta previa del mismo rol aún sin correo. El script preserva las credenciales de cuentas ya provisionadas.

Para el panel, solo el responsable autorizado de la base puede crear una cuenta nueva con rol `administrador`. Usá un ID libre, correo propio y una contraseña exclusiva. La cuenta queda sin cooperativa. El bloque rechaza reutilizar un ID existente para este rol. La aplicación consulta el rol vigente en cada petición y no permite asignarlo por HTTP. Para retirar el acceso, deshabilitá la cuenta como administrador de la base.

```powershell
Push-Location api
try {
    $env:PGHOST = '127.0.0.1'
    $env:PGPORT = Read-Host 'Puerto de la instancia de demo'
    $env:PGDATABASE = 'feria_andina_m4'
    $adminM6 = Get-Credential -Message 'Administrador de la base de demo autorizada'
    if ($null -eq $adminM6) { throw 'Provisión cancelada' }
    $env:PGUSER = $adminM6.UserName
    $env:PGPASSWORD = $adminM6.GetNetworkCredential().Password
    $rolM6 = Read-Host 'Rol (consumidor, cooperativa o administrador)'
    $cuentaM6 = @{
        rol = $rolM6
        id = [int](Read-Host 'ID del usuario')
        nombre = Read-Host 'Nombre visible de la cuenta'
        correo = Read-Host 'Correo'
        contrasena = Read-Host 'Contraseña de la cuenta de demo' -MaskInput
        cooperativaId = if ($rolM6 -ceq 'cooperativa') { [int](Read-Host 'ID de la cooperativa activa') } else { $null }
    }
    $scriptM6 = @'
import { readFileSync } from "node:fs";
import { hash } from "bcryptjs";
import pg from "pg";
const datos = JSON.parse(readFileSync(0, "utf8"));
const nombre = datos.nombre.trim();
const correo = datos.correo.trim().toLowerCase();
const bytes = Buffer.byteLength(datos.contrasena, "utf8");
if (!["consumidor", "cooperativa", "administrador"].includes(datos.rol) || !Number.isInteger(datos.id) || datos.id < 1 ||
    !nombre || correo.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) || bytes < 12 || bytes > 72) {
  throw new Error("Cuenta inválida. Revisá el nombre, el correo y la contraseña de 12 a 72 bytes.");
}
const cliente = new pg.Client();
try {
  await cliente.connect();
  const { rowCount } = await cliente.query(
    `INSERT INTO public.usuarios AS u (id, rol, correo, contrasena_hash, cooperativa_id, nombre)
     SELECT $1, $2, $3, $4, $5::integer, $6
     WHERE $5::integer IS NULL
        OR EXISTS (SELECT 1 FROM public.cooperativas WHERE id = $5 AND activa)
     ON CONFLICT (id) DO UPDATE
       SET correo = EXCLUDED.correo, contrasena_hash = EXCLUDED.contrasena_hash,
           cooperativa_id = EXCLUDED.cooperativa_id, nombre = EXCLUDED.nombre
     WHERE u.rol = EXCLUDED.rol AND EXCLUDED.rol <> 'administrador' AND u.correo IS NULL AND u.habilitado`,
    [datos.id, datos.rol, correo, await hash(datos.contrasena, 12), datos.cooperativaId, nombre],
  );
  if (rowCount !== 1) throw new Error("No se pudo provisionar la cuenta elegida");
  console.log("Cuenta provisionada");
} catch {
  console.error("La provisión falló. Revisá la conexión, el correo, el ID y la cooperativa.");
  process.exitCode = 1;
} finally {
  await cliente.end();
}
'@
    $cuentaM6 | ConvertTo-Json -Compress | node --input-type=module -e $scriptM6
    if ($LASTEXITCODE -ne 0) { throw 'Falló la provisión' }
} finally {
    $cuentaM6 = $null
    $adminM6 = $null
    Remove-Item Env:PGHOST,Env:PGPORT,Env:PGDATABASE,Env:PGUSER,Env:PGPASSWORD -ErrorAction SilentlyContinue
    Pop-Location
}
```

## Arrancar la API y probar el recorrido

Desde la raíz, en una terminal nueva. El ejemplo usa 3002 para poder probar la API en paralelo con el proxy de Vite que apunta a 3001.

```powershell
npm --prefix api run build
if ($LASTEXITCODE -ne 0) { throw 'Falló el build' }
$env:PORT = '3002'
$env:PGHOST = '127.0.0.1'
$env:PGPORT = Read-Host 'Puerto de la instancia de demo'
$env:PGDATABASE = 'feria_andina_m4'
$appM6 = Get-Credential -UserName 'feria_andina_m4_app' -Message 'Rol PostgreSQL de aplicación'
if ($null -eq $appM6) { throw 'Arranque cancelado' }
$env:PGUSER = $appM6.UserName
$env:PGPASSWORD = $appM6.GetNetworkCredential().Password
$env:JWT_CLAVE_BASE64 = node -p "require('node:crypto').randomBytes(32).toString('base64')"
$env:JWT_EMISOR = 'feria-andina-demo'
$env:JWT_AUDIENCIA = 'feria-andina-api'
npm --prefix api start
```

Para usar esta misma API desde el navegador, configurá `$env:FERIA_API_URL = 'http://127.0.0.1:3002'` en la terminal de Vite antes de iniciar la web. El ejemplo genera una clave JWT nueva en cada arranque, por lo que tendrás que volver a ingresar si reiniciás esta API.

Abrí otra terminal para probar. Las contraseñas se ingresan enmascaradas y cada cuenta usa su propio contenedor de cookies. Cerrá ambas terminales al finalizar para liberar los datos de sesión.

```powershell
$apiM6 = 'http://127.0.0.1:3002'
$csrfM6 = @{ 'X-Feria-CSRF' = '1' }
function Iniciar-SesionM6($cuentaSolicitada) {
    $correoM6 = Read-Host "Correo $cuentaSolicitada"
    $claveM6 = Read-Host "Contraseña $cuentaSolicitada" -MaskInput
    $cuerpoM6 = @{ correo = $correoM6; contrasena = $claveM6 } | ConvertTo-Json -Compress
    Invoke-RestMethod "$apiM6/auth/login" -Method Post -Headers $csrfM6 -SessionVariable sesionM6 -ContentType 'application/json' -Body $cuerpoM6 | Out-Null
    return $sesionM6
}
$consumidorM6 = Iniciar-SesionM6 'consumidor'
$cooperativaM6 = Iniciar-SesionM6 'cooperativa'
$cooperativaIdM6 = (Invoke-RestMethod "$apiM6/auth/me" -WebSession $cooperativaM6).usuario.cooperativa_id
Invoke-RestMethod "$apiM6/cooperativas"
$productoM6 = Invoke-RestMethod "$apiM6/cooperativa/productos" -Method Post -Headers $csrfM6 -WebSession $cooperativaM6 -ContentType 'application/json' -Body '{"nombre":"Producto demo","precio":25.50,"stock":2}'
Invoke-RestMethod "$apiM6/productos?cooperativaId=$cooperativaIdM6"
$borradorM6 = @{ cooperativa_id = $cooperativaIdM6; items = @(@{ producto_id = $productoM6.id; cantidad = 1 }) } | ConvertTo-Json -Depth 3 -Compress
$pedidoM6 = Invoke-RestMethod "$apiM6/pedidos" -Method Post -Headers $csrfM6 -WebSession $consumidorM6 -ContentType 'application/json' -Body $borradorM6
Invoke-RestMethod "$apiM6/pedidos/$($pedidoM6.id)/confirmacion" -Method Post -Headers $csrfM6 -WebSession $consumidorM6
Invoke-RestMethod "$apiM6/cooperativa/productos" -WebSession $cooperativaM6
Invoke-RestMethod "$apiM6/pedidos/$($pedidoM6.id)/estado" -Method Patch -Headers $csrfM6 -WebSession $cooperativaM6 -ContentType 'application/json' -Body '{"estado":"preparado"}'
Invoke-RestMethod "$apiM6/pedidos/$($pedidoM6.id)/estado" -Method Patch -Headers $csrfM6 -WebSession $cooperativaM6 -ContentType 'application/json' -Body '{"estado":"entregado"}'
Invoke-RestMethod "$apiM6/cooperativa/ventas" -WebSession $cooperativaM6
```

El pedido pasa de `pendiente` a `recibido`, `preparado` y `entregado`. Tras confirmar, el producto queda con stock 1. La venta del producto nuevo muestra `unidades: "1"` e `importe: "25.50"`. El panel acepta `?mes=AAAA-MM`; las fechas se agrupan en hora de Jujuy. Los importes y las unidades agregadas se publican como cadenas para mantener precisión.

Para editar el producto, enviá `PUT /cooperativa/productos/{id}` con `nombre`, `precio`, `stock` y el último stock leído como `stockEsperado`. Para la baja, usá `DELETE /cooperativa/productos/{id}`. Una confirmación repetida devuelve 409 y un pedido ajeno devuelve 404. Consultá los cuerpos y códigos completos en [OpenAPI](openapi.yaml).

Al terminar, cerrá ambas sesiones en la misma terminal. Cada llamada devuelve `204` y elimina la cookie de su contenedor. Si volvés a consultar `GET /auth/me` con ese contenedor, la respuesta esperada es `401`.

```powershell
Invoke-RestMethod "$apiM6/auth/logout" -Method Post -Headers $csrfM6 -WebSession $consumidorM6
Invoke-RestMethod "$apiM6/auth/logout" -Method Post -Headers $csrfM6 -WebSession $cooperativaM6
```

## Repetir las verificaciones automatizadas

Ejecutá `npm --prefix api run lint`, `npm --prefix api run typecheck`, `npm --prefix api run build` y `npm --prefix api run test:unit`. Para integrar, prepará una instancia PostgreSQL exclusivamente de pruebas con las migraciones 001, 002 y 003 y [el marcador y los permisos del rol de prueba](postgresql-m4-test.sql). Configurá `NODE_ENV=test`, `PRUEBAS_POSTGRES=CONFIRMO_BASE_M4_TEST`, `TEST_PGHOST=127.0.0.1`, `TEST_PGPORT`, `TEST_PGDATABASE=feria_andina_m4_test`, `TEST_PGUSER=feria_andina_m4_pruebas` y `TEST_PGPASSWORD` en esa terminal. Desde la raíz, ejecutá `npm --prefix api run test:integration` o `npm --prefix api run check` para la verificación completa. La suite repone datos y modifica triggers en la base de prueba.
