# PostgreSQL M4 · Preparación y ejecución pendientes

Los scripts están preparados, **no ejecutados**. El agente no creó bases, roles ni tablas, no se conectó a PostgreSQL y no leyó archivos `.env`. La integración no está aprobada hasta ejecutarse contra la base real independiente.

## 1. Preparación manual en pgAdmin

Usar el servidor **local** de PostgreSQL 16 y una cuenta administradora ingresada exclusivamente en pgAdmin. No publicar credenciales en el chat ni incorporarlas a SQL, terminales con valores literales o archivos del repositorio.

1. Conectar Query Tool a `template1` (base de mantenimiento usada previamente). Comprobar con `SELECT current_database(), current_user, inet_server_addr(), inet_server_port();` que es la conexión local prevista.
2. Abrir [postgresql-m4-preparacion.sql](postgresql-m4-preparacion.sql). Ejecutar sus sentencias **una por una**, con autocommit, deteniéndose ante el primer error. `CREATE DATABASE` no admite una transacción global. Si ya existe un nombre, no eliminarlo ni reutilizarlo: revisar antes. El script crea únicamente roles y bases nuevos y restringe CONNECT de esas bases nuevas; no altera M3.
3. En las propiedades de los roles `feria_andina_m4_app` y `feria_andina_m4_pruebas`, establecer contraseñas locales distintas usando la interfaz de pgAdmin. Son roles sin privilegios administrativos. No guardar las contraseñas en este repositorio.
4. Abrir **una conexión nueva a `feria_andina_m4`**, como administrador, verificar `current_database()` y ejecutar completo [postgresql-m4-001.sql](postgresql-m4-001.sql).
5. Abrir **otra conexión a `feria_andina_m4_test`**, verificar su nombre y ejecutar la misma migración `001`. Después ejecutar completo [postgresql-m4-test.sql](postgresql-m4-test.sql), que instala el marcador y permisos exclusivos de prueba.
6. Opcional para desarrollo manual: sobre **`feria_andina_m4` únicamente**, ejecutar [postgresql-m4-datos.sql](postgresql-m4-datos.sql). Crea datos sintéticos: consumidor 1, cooperativa 1, productos 7 (stock 5) y 8 (stock 0). Falla si ya hay datos. No usarlo en la base de test: la suite prepara sus propios fixtures.

La migración inicial registra versión `001` y falla si ya está aplicada; no es un reset ni usa `DROP TABLE`. Las futuras migraciones deberán tener otra versión. Una ejecución fallida dentro de `BEGIN` debe cerrarse con `ROLLBACK` antes de volver a intentar; no continuar una sesión que quedó abortada. No hay migración automática al iniciar Express ni pruebas.

Las tablas mínimas son `usuarios`, `cooperativas`, `productos`, `pedidos`, `detalle_pedido` y `migraciones`. El marcador `entorno_prueba` existe únicamente en test. Usuarios no tiene contraseñas: este incremento solo consume identidades preexistentes y JWT. No se implementa aún la relación usuario–cooperativa necesaria para confirmar.

El rol de aplicación puede leer usuarios/catálogo e insertar pedidos/detalles, sin actualizar inventario ni administrar el esquema. El rol de pruebas es dueño únicamente de las cinco tablas de negocio de la base de test para limpiar fixtures y crear/eliminar el trigger que demuestra rollback; no es superusuario ni dueño de otras bases. `migraciones` y `entorno_prueba` quedan bajo la cuenta administradora y son de solo lectura para ese rol. No se otorgan permisos sobre M3.

## 2. Ejecutar integración y cobertura completa

Abrir una **terminal PowerShell nueva** en la carpeta del backend. El script carga credenciales temporalmente, comprueba cada salida y limpia su entorno al finalizar. Ingresar la contraseña del rol PostgreSQL `feria_andina_m4_pruebas`; no la de Windows.

```powershell
Set-Location -LiteralPath 'D:\curso_alkemy\api'
$credencialM4 = Get-Credential -UserName 'feria_andina_m4_pruebas' -Message 'PostgreSQL M4: rol exclusivo de prueba'
if ($null -eq $credencialM4) { throw 'Ingreso cancelado' }
try {
    $env:PRUEBAS_POSTGRES = 'CONFIRMO_BASE_M4_TEST'
    $env:TEST_PGHOST = '127.0.0.1'
    $env:TEST_PGPORT = '5432'
    $env:TEST_PGDATABASE = 'feria_andina_m4_test'
    $env:TEST_PGUSER = $credencialM4.UserName
    $env:TEST_PGPASSWORD = $credencialM4.GetNetworkCredential().Password

    npm test
    if ($LASTEXITCODE -ne 0) { throw 'Falló la suite completa; no declarar integración aprobada' }
    npm run test:coverage
    if ($LASTEXITCODE -ne 0) { throw 'Falló la cobertura completa' }
}
finally {
    Remove-Item Env:PRUEBAS_POSTGRES, Env:TEST_PGHOST, Env:TEST_PGPORT,
        Env:TEST_PGDATABASE, Env:TEST_PGUSER, Env:TEST_PGPASSWORD -ErrorAction SilentlyContinue
    $credencialM4 = $null
}
```

Vitest fija `NODE_ENV=test`. La configuración exige opt-in, nombre exacto de base, host local, rol exacto y puerto válido sin fallback a `PGDATABASE`. Antes de importar la aplicación comprueba `current_database()`, `current_user`, marcador y migración. La limpieza repite la comprobación en la conexión usada, enumera tablas, usa DELETE transaccional y no usa CASCADE ni borra bases. Los fixtures son descartables y la suite corre en serie.

El test de rollback crea un trigger `fallo_detalle_m4_prueba` que falla al insertar el producto 8 después del primer detalle, y lo elimina en `finally`. No es un mock: provoca un error real en PostgreSQL. Si se interrumpe el proceso abruptamente y queda ese trigger, detenerse y revisar; un administrador puede eliminar **solo en la base de test verificada** ese trigger y su función `fallar_detalle_m4_prueba`, nunca tablas ni datos de M3.

Los casos incluyen 201, 400, 409, 401, 403, 404, precio histórico, catálogo público, stock intacto, dos pendientes sin reserva, límite monetario y rollback. Deben registrarse sus resultados reales. Si no hay configuración, `npm test`, `test:integration` y `test:coverage` fallan: no omiten silenciosamente la integración.

El reporte completo quedará en `api/coverage/index.html`, `coverage-summary.json` y `lcov.info`. Actualizar el reporte documental con el alcance completo solo después de una salida exitosa y anotar fecha, comando y lectura de ramas sin cubrir en la bitácora. El reporte unitario está separado en `api/coverage/unitarios` y no demuestra acceso real a datos.

## 3. Verificaciones sin PostgreSQL

Desde `D:\curso_alkemy\api`:

```powershell
npm run test:unit
npm run test:coverage:unit
npm run typecheck
npm run lint
npm run build
```

Los tests de autenticación de ese proyecto simulan únicamente la búsqueda de usuario: prueban JWT/HTTP/precedencia sin conectarse a PostgreSQL. Los tests anteriores del catálogo mantienen su simulación de acceso a base. Ninguno de ellos se presenta como integración real.

## 4. Configuración para usar el endpoint manualmente

La aplicación conserva `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD` y `PORT`. Para probar pedidos usar la nueva base `feria_andina_m4` y el rol `feria_andina_m4_app`, cargando credenciales con `Get-Credential` como en M3. La base M3 conserva el catálogo; no contiene las tablas del incremento.

Agregar en el entorno temporal `JWT_CLAVE_BASE64` (al menos 32 bytes aleatorios, base64 canónico), `JWT_EMISOR` y `JWT_AUDIENCIA`. No hay valores secretos por defecto, login ni endpoint emisor. Un emisor local controlado debe firmar un JWT HS256 con el mismo secreto/emisor/audiencia, `sub` igual al ID del consumidor habilitado, `iat` y `exp`. Los tests generan su propia clave efímera y sus propios tokens, sin necesitar un emisor externo. No guardar ni compartir tokens en capturas o bitácoras.

Express: `POST http://127.0.0.1:3001/pedidos`, cabeceras `Authorization: Bearer <token local>` y `Content-Type: application/json`. A través del proxy Vite: `/api/pedidos`. Body de ejemplo: `{"cooperativa_id":1,"items":[{"producto_id":7,"cantidad":2}]}`.

La configuración JWT se consulta al usar el POST: no se exige para el catálogo previo. Un JWT válido requiere además consultar `usuarios`; usar el POST contra M3 no es una configuración válida de este incremento y no se ha probado. GET /productos mantiene su comportamiento previo, también con stock cero.
