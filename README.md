# Feria Andina

Plataforma para cooperativas y consumidores. La API incluye catálogo público, login, gestión de productos propios, pedidos con confirmación de stock y un informe de ventas por producto y mes de entrega.

La web conecta el catálogo, el carrito y los pedidos del comprador con la gestión de productos, pedidos y ventas de cada cooperativa. Seguí [el recorrido desde el navegador](#probar-el-mvp-en-el-navegador) o la [guía de la API](docs/postgresql-m6.md).

## Stack y requisitos

| Área | Tecnologías / requisito |
|---|---|
| Frontend | React 19.3.1, TypeScript 5.9.3, Redux Toolkit 2.16.0, React Redux, MUI 9.6.0, Emotion y Vite 8.4.1 |
| Backend | Node.js, Express 5.3.0, TypeScript estricto, pg 8.23.1, jose 6.2.3 y bcryptjs 3.0.3 |
| Calidad | Vitest 5.1.2, Supertest, Testing Library y ESLint |
| Node | **>=22.22.2 y <23** para ambos proyectos; probado con 22.23.2. El backend admite >=22.13.0, pero el frontend exige el mínimo superior |
| npm | Probado con **10.8.2**; usar los lockfiles mediante `npm ci` |
| PostgreSQL | **16.x**, probado con 16.3; pgAdmin para la preparación manual |
| Herramientas | Git y, para los ejemplos de terminal de este README, **PowerShell 7** |

Las versiones completas están fijadas en los manifiestos y lockfiles de `api` y `web`. Backend: rutas → middlewares → controladores → servicios → modelos → PostgreSQL. En frontend las peticiones están en servicios y Redux gestiona el catálogo.

## Clonación e instalación

Elegir una carpeta nueva. Estos son pasos para ejecutar, no una verificación ya realizada del README:

```powershell
git clone https://github.com/teseiramartin/feria-andina.git feria-andina
Set-Location -LiteralPath 'feria-andina/api'
npm ci
Set-Location -LiteralPath '../web'
npm ci
Set-Location -LiteralPath '..'
```

Detenerse si falla un comando. Ejecutar npm dentro de `api` y `web`, o con `--prefix`. Después de instalar, seguir la preparación de PostgreSQL y el recorrido del MVP de este README.

Si `npm ci` falla con `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, verificar que la CA de la red sea confiable para Windows. En Node >=22.22.2 se puede habilitar su almacén de certificados **solo para esa terminal** y repetir la instalación:

```powershell
$env:NODE_USE_SYSTEM_CA = '1'
```

Esta solución fue comprobada en la verificación M5 y conserva la validación TLS ([documentación de Node](https://nodejs.org/download/release/v22.23.0/docs/api/cli.html#node_use_system_ca1)). No desactivar `strict-ssl` ni la validación de certificados. Si la CA no es confiable, detenerse y consultar al administrador de la red. Comprobar también la salida: en el primer intento npm 10.8.2 informó `Exit handler never called!` y terminó con código 0 sin completar la instalación. Cerrar la terminal elimina la variable temporal.

## Configuración del entorno

**No existen archivos `.env.example` en el repositorio.** El backend lee variables del proceso y Vite/Vitest tienen deshabilitada la carga de `.env`; copiar o crear un `.env` no configura esta aplicación. No guardar credenciales ni tokens en el repositorio.

| Variables del backend | Uso |
|---|---|
| `PGHOST` | Host PostgreSQL; por defecto `127.0.0.1` |
| `PGPORT` | Puerto PostgreSQL válido 1–65535; por defecto 5432 |
| `PGDATABASE` | Obligatoria al arrancar. Usar `feria_andina_m4` para catálogo y pedidos actuales |
| `PGUSER`, `PGPASSWORD` | Credenciales locales del rol `feria_andina_m4_app`, cargadas temporalmente |
| `PORT` | Puerto HTTP; por defecto 3001. Mantener 3001 para el proxy actual de Vite |
| `JWT_CLAVE_BASE64` | Para login y solicitudes autenticadas. Secreto aleatorio de al menos 32 bytes en base64 canónico |
| `JWT_EMISOR`, `JWT_AUDIENCIA` | Valores explícitos que usa la API al emitir y verificar el JWT |

GET /productos y GET /cooperativas son públicos. POST /auth/login emite un JWT de una hora para cuentas provisionadas por un administrador. En cada petición privada, la API verifica el token y consulta habilitación, rol y cooperativa activa en PostgreSQL.

## PostgreSQL: esquema y datos de ejemplo

Usar una instalación local autorizada y verificar la conexión en pgAdmin antes de cada script. Si `feria_andina_m4` ya tiene la migración `001`, hacer un backup y aplicar únicamente `002` si falta. Los pasos de creación y carga de ejemplo son para bases nuevas. Para una verificación en limpio, usar otra instancia PostgreSQL.

Con una cuenta administradora local en pgAdmin:

1. Conectar a `template1` y ejecutar **sentencia por sentencia**, con autocommit, [postgresql-m4-preparacion.sql](docs/postgresql-m4-preparacion.sql). Crea roles sin privilegios administrativos y las bases `feria_andina_m4` y `feria_andina_m4_test`. Si existe un nombre o falla una sentencia, detenerse; no borrar ni reutilizar automáticamente. CREATE DATABASE no admite una transacción global.
2. Establecer contraseñas distintas de `feria_andina_m4_app` y `feria_andina_m4_pruebas` en las propiedades de pgAdmin, fuera del repositorio.
3. Conectar a **cada base nueva** y ejecutar completo [postgresql-m4-001.sql](docs/postgresql-m4-001.sql). Registra migración 001 y no es un reset.
4. Aplicar [postgresql-m6-002.sql](docs/postgresql-m6-002.sql) a cada base autorizada después de 001. En una base ya preparada, aplicar únicamente la migración pendiente. Ver [identificación del destino y permisos](docs/postgresql-m6.md#preparar-postgresql).
5. Solo en **`feria_andina_m4_test`** nueva, ejecutar [postgresql-m4-test.sql](docs/postgresql-m4-test.sql) para instalar el marcador y los permisos de pruebas.
6. Solo en **`feria_andina_m4`** vacía, se puede cargar [postgresql-m4-datos.sql](docs/postgresql-m4-datos.sql). Los tests cargan sus propios datos.

Tablas mínimas: usuarios, cooperativas, productos, pedidos y detalle_pedido. Los scripts verifican destinos y no se ejecutan al iniciar Express. La integración **borra y repone las tablas de negocio de prueba** y crea/elimina un trigger para provocar un fallo real de persistencia. Usar únicamente la instancia y base de prueba previstas. Procedimiento y permisos: [guía PostgreSQL M4](docs/postgresql-m4.md).

## Ejecutar backend y frontend

Desde la raíz, en una **terminal PowerShell nueva** para el backend:

```powershell
npm --prefix api run build
if ($LASTEXITCODE -ne 0) { throw 'Falló la compilación' }
$puertoPostgres = Read-Host 'Puerto de esta instancia PostgreSQL (habitual: 5432)'
$credencialBackend = Get-Credential -UserName 'feria_andina_m4_app' -Message 'PostgreSQL de desarrollo'
if ($null -eq $credencialBackend) { throw 'Ingreso cancelado' }
try {
    $env:PGHOST = '127.0.0.1'
    $env:PGPORT = $puertoPostgres
    $env:PGDATABASE = 'feria_andina_m4'
    $env:PGUSER = $credencialBackend.UserName
    $env:PGPASSWORD = $credencialBackend.GetNetworkCredential().Password
    $env:PORT = '3001'
    npm --prefix api start
}
finally {
    Remove-Item Env:PGHOST, Env:PGPORT, Env:PGDATABASE, Env:PGUSER,
        Env:PGPASSWORD, Env:PORT -ErrorAction SilentlyContinue
    $credencialBackend = $null
}
```

Este bloque permite probar el catálogo sin JWT. Para iniciar sesión y probar rutas privadas, seguí [los pasos del Módulo 6](docs/postgresql-m6.md#arrancar-la-api-y-probar-el-recorrido).

En otra terminal, desde la raíz:

```powershell
npm --prefix web run dev
```

Abrí **http://127.0.0.1:5173**. El proxy elimina `/api` antes de enviar la petición a Express en **http://127.0.0.1:3001**. Si levantás la API en otro puerto, configurá `FERIA_API_URL` en la terminal de Vite antes de arrancarlo.

Prueba pública de lectura con los datos de desarrollo cargados:

```powershell
curl.exe -i 'http://127.0.0.1:3001/productos?cooperativaId=1&pagina=1'
```

Resultado esperado: 200 y un arreglo que incluya los productos 7 y 8; el producto sin stock conserva su precio. Esta respuesta se comprobó en la verificación M5 con un cliente HTTP automatizado, tanto directamente como por el proxy de Vite.

## Probar el MVP en el navegador

Prepará una base PostgreSQL autorizada con la migración 002 y provisioná una cuenta de cada rol siguiendo [la guía de M6](docs/postgresql-m6.md). Esa guía arranca la API en el puerto 3002. Para servir el build en un puerto independiente, ejecutá desde la raíz:

```powershell
npm --prefix web run build
if ($LASTEXITCODE -ne 0) { throw 'Falló el build del frontend' }
$env:FERIA_API_URL = 'http://127.0.0.1:3002'
npm --prefix web run preview -- --port 5174
```

1. Abrí **http://127.0.0.1:5174**. Ingresá como cooperativa y creá un producto en **Mis productos** con al menos dos unidades.
2. Cerrá sesión, seleccioná esa cooperativa en el catálogo y agregá una unidad al pedido. Entrá desde el carrito con la cuenta de comprador y confirmá. Comprobá que figure como **Recibido** en **Mis pedidos** y que haya una unidad menos en el catálogo.
3. Volvé a entrar como cooperativa. En **Pedidos**, abrí el detalle y marcá **Preparado**, luego **Entregado**.
4. Abrí **Ventas** y filtrá por el mes de entrega. Comprobá cantidad e importe. Desde **Mis productos** también podés editar stock o dar de baja el producto.

La sesión vive en memoria en cada pestaña. Si recargás o cerrás una pestaña, volvé a ingresar. Podés usar pestañas distintas para probar los dos roles.

El autor completó el recorrido manual de M6 en desarrollo y verificó el aislamiento con una segunda cooperativa, el descuento de stock y la conservación de la venta después de la baja lógica. La bitácora distingue esa prueba de las suites automatizadas en PostgreSQL descartable. [Resultados y capturas de M6](docs/bitacora.md#pruebas-manuales-del-mvp)

## Tests y cobertura

Desde la raíz, sin necesitar conexión PostgreSQL:

```powershell
npm --prefix api run test:unit
npm --prefix web test
npm --prefix api run typecheck
npm --prefix web run typecheck
npm --prefix api run lint
npm --prefix web run lint
npm --prefix api run build
npm --prefix web run build
```

Comprobar la salida de cada comando y detenerse ante errores. Cobertura **solo unitaria**: `npm --prefix api run test:coverage:unit`, en `api/coverage/unitarios/`. No representa integración real.

Para agrupar lint, typecheck, tests y build: `npm --prefix web run check` y `npm --prefix api run check`. El check del backend incluye **toda la integración real** y requiere la configuración PostgreSQL de prueba indicada a continuación; no crea bases ni aplica migraciones. La integración limpia fixtures y crea/elimina el trigger de prueba, como se explica arriba. Ambos comandos se detienen ante el primer error y presuponen dependencias instaladas.

El [workflow CI](.github/workflows/ci.yml) instala con npm ci y reutiliza check en jobs separados. Corre en PR hacia main y pushes a main; el backend prepara PostgreSQL 16 descartable con los scripts existentes. El ciclo GREEN → RED → GREEN quedó comprobado en el PR #4: la corrida restaurada aprobó 166 tests de backend (22 de integración real) y 21 de frontend. El fallo intencional produjo dos fallos de aserción y bloqueó efectivamente el merge. El ruleset activo `Proteccion de main - CI` exige PR, checks Backend y Frontend y rama actualizada, sin bypass ni force pushes; las aprobaciones externas requeridas son cero por tratarse de una actividad individual. Enlaces, resultados y capturas: [bitácora M5](docs/bitacora-m5.md#pipeline).

Para suite completa, integración y cobertura, abrir otra **terminal nueva** en la raíz, después de preparar la base de prueba:

```powershell
$puertoPruebas = Read-Host 'Puerto de la instancia PostgreSQL exclusiva de esta verificación'
$credencialPruebas = Get-Credential -UserName 'feria_andina_m4_pruebas' -Message 'PostgreSQL exclusivo de tests'
if ($null -eq $credencialPruebas) { throw 'Ingreso cancelado' }
try {
    $env:PRUEBAS_POSTGRES = 'CONFIRMO_BASE_M4_TEST'
    $env:TEST_PGHOST = '127.0.0.1'
    $env:TEST_PGPORT = $puertoPruebas
    $env:TEST_PGDATABASE = 'feria_andina_m4_test'
    $env:TEST_PGUSER = $credencialPruebas.UserName
    $env:TEST_PGPASSWORD = $credencialPruebas.GetNetworkCredential().Password
    npm --prefix api test
    if ($LASTEXITCODE -ne 0) { throw 'Falló la suite completa' }
    npm --prefix api run test:integration
    if ($LASTEXITCODE -ne 0) { throw 'Falló la integración' }
    npm --prefix api run test:coverage
    if ($LASTEXITCODE -ne 0) { throw 'Falló la cobertura completa' }
}
finally {
    Remove-Item Env:PRUEBAS_POSTGRES, Env:TEST_PGHOST, Env:TEST_PGPORT,
        Env:TEST_PGDATABASE, Env:TEST_PGUSER, Env:TEST_PGPASSWORD -ErrorAction SilentlyContinue
    $credencialPruebas = $null
}
```

Vitest usa NODE_ENV=test por defecto. Para integrar se exigen host, rol y base explícitos, identidad verificada en PostgreSQL, marcador y migración 002. `npm --prefix api test` incluye esa suite.

Los reportes completos de cobertura quedan en `api/coverage`. Los tests de rollback producen intencionalmente un error interno. La línea base histórica de M4 fue de 166 tests de backend y 21 de frontend.

## API y estructura

- [OpenAPI 3.1.0: endpoints implementados](docs/openapi.yaml). Archivo estático: Express no sirve Swagger UI ni una ruta /docs.
- [Diseño histórico de pedidos de M2](docs/api-pedidos.md) y [recorrido del backend M6](docs/postgresql-m6.md).
- [Catálogo M3](docs/catalogo-m3.md), [PostgreSQL M4](docs/postgresql-m4.md) y [decisiones/evidencias M4](docs/bitacora-m4.md).

```text
api/
  src/{config,controllers,middlewares,models,routes,services,types,utils}/
  tests/                  # unitarios e integración real
web/
  src/{components,hooks,pages,services,store,types}/
  src/{carrito,theme}/     # carpetas reservadas, solo .gitkeep
  tests/
docs/                     # SQL, OpenAPI, documentación y evidencias
.agents/skills/           # instrucciones reutilizables
.github/copilot-instructions.md
AGENTS.md
```

## Evidencia histórica de copia limpia en M5

Este registro corresponde al código de M5 en el commit indicado al final. Para preparar M6, usá las secciones vigentes de PostgreSQL y del recorrido en el navegador.

### Preparación de la copia

Una clonación incluye los archivos versionados. Para verificar los dos documentos pendientes de commit en `feat/modulo-5`, copiarlos explícitamente después del clon; no requiere realizar un commit ni copiar configuraciones locales. Si los documentos ya están versionados, se omiten las dos instrucciones Copy-Item.

```powershell
$copiaM5 = 'D:\feria-andina-verificacion-m5'
if (Test-Path -LiteralPath $copiaM5) { throw 'El destino ya existe; no eliminarlo ni sobrescribirlo' }
git clone --no-local --branch feat/modulo-5 'D:\curso_alkemy' $copiaM5
if ($LASTEXITCODE -ne 0) { throw 'Falló la clonación' }
Copy-Item -LiteralPath 'D:\curso_alkemy\README.md' -Destination (Join-Path $copiaM5 'README.md')
Copy-Item -LiteralPath 'D:\curso_alkemy\docs\openapi.yaml' -Destination (Join-Path $copiaM5 'docs/openapi.yaml')
Set-Location -LiteralPath $copiaM5
```

Seguir las secciones anteriores desde esta copia: instalar primero en api y después en web. Preparar PostgreSQL únicamente con autorización y en la instancia aislada; se pueden ejecutar entretanto las verificaciones sin base. Una carpeta Git nueva o una conexión nueva de pgAdmin **no** separan las bases.

### PostgreSQL aislado: procedimiento verificado

Procedimiento ejecutado con autorización durante M5: PostgreSQL 16, directorio nuevo `D:\feria-andina-m5-pgdata`, puerto **55432**, escucha solo en loopback y administrador `m5_admin`. **Requiere autorización y un directorio inexistente en cada nueva preparación**: initdb crea bases del sistema y un administrador local nuevo. La instancia de esta verificación ya está creada y detenida; no repetir initdb sobre ella. No usar servicios, directorios ni credenciales de las instancias anteriores. Los binarios 16.3 se encontraron en la ruta siguiente, fuera del PATH; adaptar esa ruta si la instalación está en otro lugar. Para ejecución manual, ingresar una contraseña nueva en el prompt.

```powershell
$binPostgresM5 = 'C:\Program Files\PostgreSQL\16\bin'
$datosPostgresM5 = 'D:\feria-andina-m5-pgdata'
if (Test-Path -LiteralPath $datosPostgresM5) { throw 'El directorio ya existe; detenerse sin modificarlo' }
$escuchasM5 = [System.Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners()
if ($escuchasM5 | Where-Object { $_.Port -eq 55432 }) { throw 'Puerto 55432 ocupado; detenerse' }
& (Join-Path $binPostgresM5 'initdb.exe') -D $datosPostgresM5 -U m5_admin -A scram-sha-256 -W -E UTF8 --locale=C
if ($LASTEXITCODE -ne 0) { throw 'Falló initdb; no continuar' }
& (Join-Path $binPostgresM5 'pg_ctl.exe') -D $datosPostgresM5 -l (Join-Path $datosPostgresM5 'servidor.log') -o '-h 127.0.0.1 -p 55432' -w start
if ($LASTEXITCODE -ne 0) { throw 'Falló el arranque; no continuar' }
& (Join-Path $binPostgresM5 'psql.exe') -X -h 127.0.0.1 -p 55432 -U m5_admin -W -d template1 -v ON_ERROR_STOP=1 -c "SELECT current_database(), current_user, inet_server_port(), current_setting('data_directory');"
if ($LASTEXITCODE -ne 0) { throw 'Falló la comprobación de identidad; no continuar' }
```

Comprobar que el último resultado indica template1, m5_admin, puerto 55432 y el **directorio nuevo exacto**. Luego registrar en pgAdmin una conexión a 127.0.0.1:55432 con ese administrador y seguir los cinco pasos de SQL de este README, usando los archivos del clon. Mantener los nombres `feria_andina_m4`, `feria_andina_m4_test` y sus roles porque los scripts y la suite los exigen; quedan aislados al pertenecer a otra instancia. Antes de cada script verificar base y puerto. No reutilizar las bases M3/M4 actuales. [Documentación oficial de initdb](https://www.postgresql.org/docs/16/app-initdb.html).

En la verificación automatizada se ejecutaron esos mismos archivos mediante `psql -X -v ON_ERROR_STOP=1 -f`, especificando siempre host 127.0.0.1, puerto 55432, usuario m5_admin y base destino. La preparación se ejecutó con autocommit, sin `--single-transaction`; las migraciones, el marcador y los datos conservaron sus transacciones internas. Se verificó identidad y directorio antes de cada archivo. Las claves aleatorias de los roles se establecieron desde un cliente PostgreSQL en memoria, sin valores literales en archivos o argumentos. Para initdb se sustituyó el prompt por `--pwfile` con un archivo temporal protegido por ACL del usuario ejecutor, eliminado inmediatamente después de inicializar. La interfaz de pgAdmin y los prompts manuales no fueron ensayados.

Introducir **55432** en los prompts del backend y de las pruebas. Ejecutar lectura del catálogo, suite completa, integración y cobertura real solo después de esa preparación autorizada. Los puertos HTTP 3001 y 5173 deben estar libres; si los ocupa el entorno actual, usar otra máquina/VM sin detenerlo ni cambiar el proxy. Al terminar la verificación autorizada, detener **solo la instancia nueva**, sin borrar datos:

```powershell
& (Join-Path $binPostgresM5 'pg_ctl.exe') -D $datosPostgresM5 -m fast -w stop
if ($LASTEXITCODE -ne 0) { throw 'No se pudo detener la instancia aislada' }
```

### Resultados comprobados el 4 de diciembre de 2026

Copia local creada mediante git clone desde `feat/modulo-5`, commit `fd9eeee`, incorporando únicamente los dos documentos pendientes. Se comprobó la ausencia inicial de node_modules, .env y los archivos locales excluidos. Entorno: Node 22.23.2, npm 10.8.2 y PowerShell 7.6.9.

| Comprobación en el clon | Resultado real |
|---|---|
| npm ci en api y web | Correctos tras habilitar NODE_USE_SYSTEM_CA; 255 y 284 paquetes instalados. Ambos informaron 0 vulnerabilidades; manifiestos y lockfiles intactos |
| Unitarios backend | 144/144, 10 archivos, 3,09 s |
| Tests frontend | 21/21, 4 archivos, 21,75 s |
| typecheck, lint y build | Correctos en ambos proyectos, código de salida 0 |
| Cobertura unitaria backend | Generada en api/coverage/unitarios; 144 tests, 2,63 s. Sentencias 81,85 %, ramas 92,25 %, funciones 82,35 %, líneas 82,46 %. No incluye integración |
| Arranque sin consultas PostgreSQL | npm start de api y npm run dev de web correctos; HTML del frontend 200; servidores detenidos al finalizar |
| HTTP sin acceso a datos | /productos sin cooperativa: 400; /api/productos por proxy: mismo 400; POST /pedidos sin JWT: 401 |
| OpenAPI | Redocly CLI 1.34.5, reglas minimal: válido, sin errores ni advertencias tras agregar las dos descripciones de etiquetas faltantes |
| PostgreSQL aislado | Directorio y puerto comprobados libres; initdb 16.3 correcto; identidad y escucha exclusivas 127.0.0.1:55432 verificadas; dos roles limitados, dos bases nuevas, migración 001 en ambas, marcador y datos de ejemplo aplicados correctamente |
| Endpoints con datos reales | 15 comprobaciones HTTP correctas: catálogo 200 directo/proxy y página vacía; pedido 201 por proxy; errores 400, 401, 403, 404, 409, 413 y 415. Precios y DTO verificados |
| Persistencia | Un pedido y un detalle guardados; los rechazos conservaron esos conteos, sin registros parciales; stock del producto 7 intacto en 5 |
| Suite backend completa | 166/166, 11 archivos, 4,27 s; incluye 144 unitarios y 22 de integración real |
| Integración por separado | 22/22, 1 archivo, 1,92 s, PostgreSQL real en la instancia nueva |
| Cobertura completa backend | 166/166, 11 archivos, 4,97 s. Sentencias 96,46 %, ramas 96,47 %, funciones 98,03 %, líneas 97,63 %. Archivos reales en api/coverage del clon |
| Cierre | Backend, Vite y PostgreSQL detenidos; puerto 55432 libre, pg_ctl status devuelve 3 (sin servidor), archivos PostgreSQL conservados y archivo temporal de contraseña eliminado |

El primer npm ci falló realmente por la cadena TLS y dejó la instalación incompleta, aunque informó código 0; se conservó esa salida y se repitió correctamente con el almacén confiable de Windows. No se desactivó TLS ni se aplicaron cambios de dependencias. La validación inicial de OpenAPI ya era válida, con dos advertencias de documentación; se corrigieron sin cambiar el contrato. El validador se ejecutó externamente con la versión compatible con Node/npm instalada, sin dependencias nuevas en el proyecto:

```powershell
npm exec --yes --package=@redocly/cli@1.34.5 -- redocly lint --extends minimal docs/openapi.yaml
```

La preparación SQL y los endpoints no presentaron fallos nuevos ni diferencias con OpenAPI. Hubo una espera del capturador de salida automatizado al arrancar PostgreSQL en Windows: el servidor ya estaba listo y pg_ctl había terminado correctamente; se liberaron los canales heredados y se continuó sin repetir la preparación ni cambiar los comandos del README. Esto fue una incidencia de la herramienta de verificación, no un fallo del procedimiento PostgreSQL.

**Verificación técnica desde el clon completada**, con las adaptaciones de automatización indicadas; la interfaz de pgAdmin y los prompts manuales quedan fuera de lo ensayado. No se utilizaron ni modificaron bases existentes. Las credenciales temporales no se conservaron para reutilizar esta instancia; se mantuvieron sus archivos y los reportes, con PostgreSQL detenido. Se conservaron salidas por etapa y un resumen JSON sin secretos fuera del repositorio. Estos resultados preceden a la incorporación de check y CI; el ciclo posterior en GitHub Actions y el bloqueo del merge están documentados en la [bitácora M5](docs/bitacora-m5.md). No hay scripts db:reset ni Docker Compose.
