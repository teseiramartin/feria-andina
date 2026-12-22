# Feria Andina

**Una tienda online para comprar productos regionales directamente a las cooperativas.**

¿Todavía quedan dos frascos de miel después de la feria del sábado? Para responder, una cooperativa que recibe pedidos por WhatsApp y anota las ventas en un cuaderno tiene que cruzar mensajes y apuntes.

Con Feria Andina, el comprador puede consultar el stock desde el celular, hacer el pedido y seguirlo hasta la entrega. La cooperativa recibe el pedido, marca cuándo está preparado y consulta las ventas del mes.

![Catálogo de Feria Andina con datos de ejemplo. En escritorio se ve el pedido junto a los productos y en móvil el carrito indica dos unidades.](docs/evidencias/catalogo-escritorio-movil.png)

[Ver el pitch del proyecto (1:05)](https://youtu.be/M59TrCly1Ck) · [Seguir un pedido en capturas](docs/bitacora.md#pruebas-manuales-del-mvp)

## Mi rol

Desarrollé el proyecto de forma individual, desde el diseño de la base de datos y la API hasta la interfaz y las pruebas. También implementé un panel de solo lectura para que el administrador consulte el stock y los pedidos de todas las cooperativas.

### Decisiones técnicas

- **Stock al confirmar.** La API verifica y descuenta las existencias en una misma transacción. Así, si dos personas intentan comprar el último frasco, solo una puede confirmar el pedido.
- **Carrito en móvil.** En pantallas amplias, el comprador ve el pedido junto al catálogo. En el celular, el contador se actualiza sin tapar los productos y el comprador decide cuándo abrir el carrito.

### Cómo usé la IA

Usé Codex para explorar soluciones y generar pruebas. Cuando propuso ocultar el precio de los productos agotados, decidí mantenerlo visible junto a **Sin stock**. [Documenté la decisión y las pruebas que la verifican](docs/bitacora-m3.md#decisiones-sobre-el-código-de-la-ia).

### Impacto comprobado

En una prueba manual, confirmé un pedido de dos unidades de miel a $5.500 cada una. [El stock bajó de 8 a 6](docs/evidencias/modulo-6/m6-descuento-stock.png). Al marcar el pedido como entregado, el informe mensual registró **$11.000** y [conservó la venta al dar de baja el producto](docs/evidencias/modulo-6/m6-ventas-despues-baja.png).

## Guía técnica

La interfaz en [`web/`](web/) usa React, TypeScript, Redux Toolkit y MUI. La API en [`api/`](api/) usa Node.js, Express y PostgreSQL.

[Instalación](#clonación-e-instalación) · [PostgreSQL](#postgresql-esquema-y-datos-de-ejemplo) · [Arranque](#ejecutar-backend-y-frontend) · [Probar el MVP](#probar-el-mvp-en-el-navegador) · [Tests](#tests-y-cobertura)

## Clonación e instalación

Necesitás Git, PowerShell 7, Node.js **22.22.2 o posterior de la rama 22**, npm (versión probada 10.8.2), PostgreSQL **16.x** y pgAdmin.

Cloná el repositorio en una carpeta nueva. Desde aquí, ejecutá todos los comandos en la raíz de `feria-andina`, salvo que se indique otra ubicación.

```powershell
git clone https://github.com/teseiramartin/feria-andina.git feria-andina
Set-Location -LiteralPath feria-andina
npm --prefix api ci
npm --prefix web ci
```

Comprobá que cada instalación termine sin errores. Si en Windows aparece `UNABLE_TO_VERIFY_LEAF_SIGNATURE` y la autoridad certificadora de tu red es de confianza para Windows, ejecutá `$env:NODE_USE_SYSTEM_CA = '1'` en esa terminal y repetí la instalación afectada. Mantené activa la validación TLS.

## PostgreSQL: esquema y datos de ejemplo

Iniciá el servicio local de PostgreSQL 16. En pgAdmin, conectate con una cuenta administradora a `127.0.0.1` y anotá el puerto (habitualmente `5432`). Abrí **Query Tool** en la base indicada en cada paso. Para comprobar la conexión antes de ejecutar un archivo, usá esta consulta.

```sql
SELECT current_database(), current_user, inet_server_addr(), inet_server_port();
```

Estos pasos preparan una **instancia con nombres de bases y roles disponibles**. Si ya existen, detenete antes de crear objetos. Para actualizar una base existente, hacé una copia de seguridad y aplicá solo las [migraciones pendientes](docs/postgresql-m6.md#preparar-postgresql). Express no aplica migraciones al arrancar.

| Orden | Base de destino | Acción en pgAdmin |
|---|---|---|
| 1 | `template1` | Ejecutá [preparación](docs/postgresql-m4-preparacion.sql) **sentencia por sentencia**, con autocommit. Crea dos roles y dos bases. Detenete ante cualquier error. |
| 2 | Servidor | En las propiedades de los roles de inicio de sesión, asigná contraseñas distintas a `feria_andina_m4_app` y `feria_andina_m4_pruebas`. |
| 3 | `feria_andina_m4` y `feria_andina_m4_test` | Abrí una conexión a cada base. En cada una ejecutá primero [001](docs/postgresql-m4-001.sql) y después [002](docs/postgresql-m6-002.sql), cada archivo completo y una sola vez. |
| 4 | Solo `feria_andina_m4` vacía | Ejecutá [datos de ejemplo](docs/postgresql-m4-datos.sql) antes de la migración 003 para cargar la cooperativa, los dos usuarios y los productos del recorrido. |
| 5 | `feria_andina_m4` y `feria_andina_m4_test` | Ejecutá [003](docs/postgresql-003-nombre.sql) en ambas bases para asignar un nombre visible a cada cuenta. |
| 6 | `feria_andina_m4` y `feria_andina_m4_test` | Ejecutá [004](docs/postgresql-004-administrador.sql) para habilitar el rol de administración. |
| 7 | Solo `feria_andina_m4_test` | Ejecutá [marcador y permisos de pruebas](docs/postgresql-m4-test.sql). |

### Habilitar las cuentas del MVP

Los usuarios de ejemplo todavía no tienen correo ni contraseña. Desde la raíz y con las dependencias instaladas, ejecutá **dos veces** el bloque de [Provisionar una cuenta](docs/postgresql-m6.md#provisionar-una-cuenta). Usá el puerto de desarrollo y las credenciales del administrador de PostgreSQL.

| Cuenta | Rol solicitado | ID del usuario | ID de cooperativa |
|---|---|---|---|
| Comprador | `consumidor` | `1` | El bloque no lo pide |
| Cooperativa | `cooperativa` | `2` | `1` |

Elegí un nombre visible, un correo distinto para cada cuenta y contraseñas de 12 a 72 bytes. Guardá esos datos para ingresar en la web. Cuando veas **Cuenta provisionada** para ambos roles, continuá aquí.

### Dashboard de administración

Una persona autorizada puede [provisionar una cuenta administradora](docs/postgresql-m6.md#provisionar-una-cuenta) nueva con credenciales propias. La migración 004 conserva las cuentas existentes y no otorga privilegios por sí sola. Al ingresar con esa cuenta se abre el **Dashboard**. Cambiá el filtro de cooperativa para consultar el resumen y ambos listados.

El panel es de solo lectura. Incluye cooperativas activas e inactivas, productos sin baja lógica y todos los pedidos, incluidos pendientes y cancelados. Cuenta productos distintos según tengan stock positivo o cero. El stock se ordena de menor a mayor y los pedidos del más reciente al más antiguo.

## Configuración del entorno

Generá una clave JWT aleatoria de 32 bytes una sola vez para tu entorno local.

```powershell
node -p "require('node:crypto').randomBytes(32).toString('base64')"
```

Creá `api/.env` con el siguiente contenido. Reemplazá los dos valores entre `< >`, incluidos los delimitadores, y ajustá `PGPORT` si corresponde. Usá la contraseña del **rol de aplicación** que configuraste en pgAdmin.

```dotenv
PGHOST=127.0.0.1
PGPORT=5432
PGDATABASE=feria_andina_m4
PGUSER=feria_andina_m4_app
PGPASSWORD="<contraseña del rol de aplicación>"
PORT=3001
JWT_CLAVE_BASE64=<clave generada por Node>
JWT_EMISOR=feria-andina-demo
JWT_AUDIENCIA=feria-andina-api
```

El comando de arranque de la API carga `api/.env`. Las variables ya definidas en la terminal tienen prioridad. Conservá la misma clave entre reinicios para que sigan siendo válidas las sesiones vigentes. Los archivos locales `api/.env` y `api/.env.test` están ignorados por Git. Mantené las credenciales fuera del repositorio.

## Ejecutar backend y frontend

Abrí dos terminales en la raíz y dejá ambos procesos en ejecución.

**Terminal 1 · API** en `http://127.0.0.1:3001`. Volvé a compilar cuando cambie el código del backend.

```powershell
npm --prefix api run build
if ($LASTEXITCODE -ne 0) { throw 'Falló la compilación de la API' }
npm --prefix api start
```

**Terminal 2 · Web** en [http://127.0.0.1:5173](http://127.0.0.1:5173).

```powershell
npm --prefix web run dev
```

Vite reenvía `/api` a Express y quita ese prefijo. Si cambiás `PORT`, definí el destino en la terminal de la web antes de iniciar Vite, por ejemplo `$env:FERIA_API_URL = 'http://127.0.0.1:3002'` para el puerto 3002.

Abrí [el catálogo por el proxy](http://127.0.0.1:5173/api/productos?cooperativaId=1&pagina=1). Con la carga inicial deberías recibir un arreglo JSON con los productos 7 y 8. Esta consulta pública comprueba la conexión entre Vite, la API y PostgreSQL. Volvé a la [web](http://127.0.0.1:5173) para probar las cuentas.

## Probar el MVP en el navegador

1. **Cooperativa.** Ingresá y creá un producto en **Mis productos** con precio y dos unidades de stock. Cerrá sesión.
2. **Comprador.** Elegí la cooperativa de ejemplo y agregá una unidad del producto nuevo. Abrí el carrito del encabezado, elegí **Ingresar para confirmar** e iniciá sesión como comprador. Confirmá el pedido. En **Mis pedidos**, comprobá que figure como **Recibido** y abrí **Ver detalle**. Verificá que quede una unidad en el catálogo. Cerrá sesión.
3. **Cooperativa.** Volvé a ingresar. En **Pedidos**, desplegá el mismo pedido con **Ver detalle**. Comprobá las cantidades y los precios unitarios. Elegí **Marcar preparado** y luego **Marcar entregado**. En **Ventas**, elegí el **Mes de entrega**, comprobá la cantidad y el importe del producto y volvé a **Todos los meses**.

En **Mis pedidos** y **Pedidos**, las tarjetas se ordenan de la más reciente a la más antigua. Si hay más de diez pedidos, **Ver más pedidos** carga hasta diez más sin cerrar los detalles abiertos.

Si ya ingresaste como comprador, al agregar un producto en una pantalla amplia se abre **Tu pedido** al lado del catálogo. En móvil se actualiza el contador y podés seguir agregando productos hasta que toques el carrito. Al quitar el último producto en el catálogo, el detalle se cierra.

### Verificar la sesión al recargar

El login guarda el JWT durante una hora en la cookie HttpOnly `feria_sesion` con `SameSite=Strict`. Redux conserva el usuario y el vencimiento. Las pestañas de un mismo perfil comparten la cookie. Para usar ambos roles a la vez, abrí una ventana privada o un segundo perfil.

1. Con la sesión activa, recargá el catálogo y una ruta privada. Deberías conservar el menú de tu rol y la página actual. En **Network**, cada recarga debería mostrar una sola consulta a `GET /api/auth/me` con estado `200`, `usuario` y `expires_in` en segundos. La consulta no renueva el JWT.
2. Cerrá sesión. `POST /api/auth/logout` devuelve `204` y elimina la cookie. Al recargar, `/api/auth/me` devuelve `401`, el catálogo muestra **Ingresar** y las rutas privadas solicitan acceso. Si falla la conexión o la verificación supera los 10 segundos, usá **Reintentar**.

La web envía `X-Feria-CSRF: 1` en todas las escrituras, incluidos login y logout. Si recibís `403 CSRF_INVALIDO`, revisá la cabecera y el origen. La API verifica `Origin` y `Sec-Fetch-Site` cuando están presentes. En producción, usá HTTPS, `NODE_ENV=production` y un proxy del mismo origen que conserve el `Host` público. La cookie se llama `__Host-feria_sesion` y lleva `Secure`. El cierre elimina la cookie sin revocar copias del JWT antes del vencimiento.

## Tests y cobertura

### Sin PostgreSQL

| Verificación | API | Web |
|---|---|---|
| Tests | `npm --prefix api run test:unit` | `npm --prefix web test` |
| Lint | `npm --prefix api run lint` | `npm --prefix web run lint` |
| TypeScript | `npm --prefix api run typecheck` | `npm --prefix web run typecheck` |
| Build | `npm --prefix api run build` | `npm --prefix web run build` |

Usá `npm --prefix web run check` para ejecutar las cuatro verificaciones de la web. Para cobertura unitaria de la API, ejecutá `npm --prefix api run test:coverage:unit` y abrí `api/coverage/unitarios/`. Para previsualizar la web compilada con la API activa, ejecutá `npm --prefix web run preview -- --port 5174` y abrí [http://127.0.0.1:5174](http://127.0.0.1:5174).

### Configuración local de integración del backend

**La integración borra y repone los datos de prueba y crea y elimina un trigger.** Usá exclusivamente `feria_andina_m4_test` con las migraciones 001 a 004 y el marcador del [paso de PostgreSQL](#postgresql-esquema-y-datos-de-ejemplo).

Copiá la [plantilla de pruebas](api/.env.test.example) sin sobrescribir tu configuración.

```powershell
if (!(Test-Path -LiteralPath api/.env.test)) {
    Copy-Item -LiteralPath api/.env.test.example -Destination api/.env.test
}
```

En `api/.env.test`, verificá los seis valores. Las variables de la terminal tienen prioridad, incluso si están vacías.

| Variable | Valor |
|---|---|
| `TEST_PGHOST` | `127.0.0.1` |
| `TEST_PGPORT` | Puerto real de PostgreSQL, normalmente `5432` |
| `TEST_PGDATABASE` | `feria_andina_m4_test` |
| `TEST_PGUSER` | `feria_andina_m4_pruebas` |
| `TEST_PGPASSWORD` | Contraseña de ese rol, entre comillas si incluye espacios o `#` |
| `PRUEBAS_POSTGRES` | `CONFIRMO_BASE_M4_TEST` solo después de verificar el destino |

Elegí el comando según lo que quieras verificar. Todos requieren la base de pruebas preparada.

| Alcance | Comando |
|---|---|
| Solo integración | `npm --prefix api run test:integration` |
| Unitarias e integración | `npm --prefix api test` |
| Lint, TypeScript, todas las pruebas y build | `npm --prefix api run check` |
| Cobertura completa en `api/coverage/` | `npm --prefix api run test:coverage` |

## Documentación de referencia

- [Contrato OpenAPI](docs/openapi.yaml) y [ejemplos de la API en PowerShell](docs/postgresql-m6.md#arrancar-la-api-y-probar-el-recorrido).
- [Preparación inicial de PostgreSQL](docs/postgresql-m4.md) y [migración de cuentas y pedidos](docs/postgresql-m6.md#preparar-postgresql).
- [Catálogo de M3](docs/catalogo-m3.md), [diseño histórico de pedidos](docs/api-pedidos.md) y [pruebas manuales del MVP](docs/bitacora.md#pruebas-manuales-del-mvp).
- [Integración continua](.github/workflows/ci.yml), [bitácora de CI](docs/bitacora-m5.md#pipeline) y [evidencias de pruebas](docs/bitacora-m4.md).
