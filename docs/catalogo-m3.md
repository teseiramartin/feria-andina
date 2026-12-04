# Catálogo M3 · API y frontend

## Alcance y limitaciones

Catálogo público de lectura, sin autenticación ni autorización en este módulo por decisión explícita del usuario. No restringe la consulta a la cooperativa de quien realiza la petición. Incluye API y pantalla de catálogo; no incluye carrito, pedidos ni edición de productos. Los servidores de desarrollo escuchan únicamente en `127.0.0.1`.

La API y la tarjeta conservan el precio de los productos con stock cero y muestran «Sin stock», según lo aprobado por el usuario, aunque el ejemplo del manual oculte el precio.

## Contrato HTTP

`GET /productos?cooperativaId=1&pagina=1`

| Parámetro | Regla |
|---|---|
| `cooperativaId` | Obligatorio; cadena de dígitos que represente un entero entre 1 y 2147483647 (columna PostgreSQL `integer`). |
| `pagina` | Opcional; predeterminado 1 solamente cuando está ausente. Entero positivo hasta 450359962737049, para mantener seguro el cálculo del desplazamiento en JavaScript. |

Se rechazan cadenas vacías, signos, decimales, exponentes, espacios, arreglos, objetos y parámetros repetidos. Se admiten ceros iniciales. Los parámetros desconocidos no se utilizan. No se convierte una página inválida en página 1.

Respuesta `200`: arreglo de cero a veinte productos, ordenado por `nombre ASC, id ASC`, según la colación de PostgreSQL. El ID desempata nombres iguales.

```json
[
  { "id": 7, "nombre": "Poncho de llama", "precio": 45000.5, "stock": 0 }
]
```

`precio` es un número en pesos argentinos. PostgreSQL `numeric` se convierte explícitamente en el modelo; no se realizan cálculos monetarios de compras. El identificador es necesario para las keys estables del frontend. No se seleccionan descripción, imágenes ni otros campos que la tarjeta no requiere. No hay filtrado por stock ni política de bajas lógicas en este incremento.

| Estado | Respuesta |
|---|---|
| `200` | Productos, o `[]` si la cooperativa existe pero no hay resultados en esa página. |
| `400` | `{ "error": "cooperativaId inválido" }` o `{ "error": "pagina inválida" }`. |
| `404` | `{ "error": "Cooperativa no encontrada" }`. |
| `500` | `{ "error": "Error interno del servidor" }`. |

Los errores inesperados generan un mensaje genérico en consola, sin volcar el error del driver, SQL ni datos de conexión. Esta protección limita el detalle diagnóstico disponible en M3.

## Flujo y responsabilidades

1. `routes/productos.routes.ts` registra el endpoint.
2. `middlewares/validacionCatalogo.middleware.ts` valida y entrega parámetros numéricos en `res.locals.consulta`; una petición inválida no consulta PostgreSQL.
3. `controllers/productos.controller.ts` delega al servicio y serializa el resultado.
4. `services/productos.service.ts` distingue cooperativa inexistente de catálogo vacío.
5. `models/cooperativas.model.ts` comprueba existencia; `models/productos.model.ts` selecciona el DTO con `$1`, `$2`, `$3` y valores separados.
6. Express 5 propaga las excepciones síncronas y rechazos de los handlers al middleware central de errores.

Se realizan como máximo dos consultas por petición válida. La comprobación de existencia y el listado no constituyen una transacción: no se implementan operaciones de escritura concurrente en M3.

## Instalación y ejecución

Desde PowerShell:

```powershell
Set-Location -LiteralPath 'D:\curso_alkemy\api'
npm ci
npm run typecheck
npm run lint
npm test
npm run build
```

Usar Node 22.13 o superior dentro de la rama 22; el entorno comprobado tiene Node 22.23.2. Las versiones directas están fijadas en `package.json` y las transitivas en `package-lock.json`.

Antes de arrancar, configurar en el proceso `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER` y, si el servidor lo requiere, `PGPASSWORD`. No se cargan archivos `.env`. No poner contraseñas en el repositorio ni en los ejemplos de documentación.

El usuario creó y verificó manualmente `feria_andina_m3` desde pgAdmin y completó las pruebas HTTP e integración real con el frontend. No recrear la base ni repetir el esquema o la carga. El historial, evidencia y arranque con credenciales temporales están en `docs/postgresql-m3.md` y la bitácora. Con la conexión configurada, el arranque es:

```powershell
$env:PGHOST = '127.0.0.1'
$env:PGPORT = '5432'
$env:PGDATABASE = 'feria_andina_m3'
# PGUSER y, cuando corresponda, PGPASSWORD se configuran localmente.
$env:PORT = '3001'
npm start
```

En otra terminal:

```powershell
curl.exe -i 'http://127.0.0.1:3001/productos?cooperativaId=1'
curl.exe -i 'http://127.0.0.1:3001/productos?cooperativaId=1&pagina=2'
curl.exe -i 'http://127.0.0.1:3001/productos?cooperativaId=3'
curl.exe -i 'http://127.0.0.1:3001/productos?cooperativaId=999'
curl.exe -i 'http://127.0.0.1:3001/productos?cooperativaId=abc'
```

Con los datos propuestos: página 1 tiene veinte productos; página 2 cinco; cooperativa 3 devuelve `[]`; ID 999 responde 404; `abc` responde 400.

## Tests y límites de la evidencia

`api/tests/productos.routes.test.ts` ejecuta peticiones Supertest sobre Express y recorre validación, controlador, servicio y modelos. Solo se simula `consultar`, la frontera PostgreSQL. Comprueba respuestas JSON, parámetros SQL, orden y proyección, página predeterminada/segunda página, stock cero, validaciones sin acceso a la base, 404 y errores 500 sin detalles internos.

`api/tests/entorno.test.ts` comprueba puertos y la exigencia de indicar explícitamente una base al arrancar.

Estos tests no demuestran por sí solos la ejecución real del SQL, la colación ni las restricciones de una base física. La preparación y las pruebas posteriores sobre PostgreSQL real fueron realizadas manualmente por el usuario; se documentan con su alcance y capturas en la bitácora.

La bitácora registra por separado resultados ejecutados, decisiones humanas explícitas y propuestas todavía pendientes de revisión.

## Frontend: arquitectura y componentes

- `web/src/types/producto.ts`: contrato `{ id, nombre, precio, stock }` y parámetros de consulta.
- `web/src/services/productos.service.ts`: HTTP con `fetch`, señal de cancelación y comprobación del JSON en tiempo de ejecución. Propaga errores `{ error: string }` y usa un mensaje comprensible ante respuestas sin JSON.
- `web/src/store/slices/catalogoSlice.ts`: `createAsyncThunk` y estados `inicial`, `cargando`, `listo`, `error`. La consulta activa y su identificador impiden reemplazar productos con respuestas anteriores.
- `web/src/store/index.ts`: store y tipos inferidos; los hooks tipados viven en `web/src/hooks/`.
- `web/src/pages/productos/Catalogo.tsx`: consume Redux, despacha la carga y cancela la solicitud al cambiar la consulta o desmontarse. La página elegida es estado local de pantalla. La revisión humana detectó una observación menor al regresar a una cooperativa sin navegar en la intermedia, detallada abajo.
- `web/src/components/common/TarjetaProducto.tsx`: componente de presentación con props `Producto`, encabezado, precio ARS y stock. No consume Redux porque no lo necesita. Ejemplo: `<TarjetaProducto producto={{ id: 1, nombre: 'Poncho', precio: 1500.5, stock: 0 }} />`.

Se utilizan MUI y CSS Modules, listas con key `producto.id` y TypeScript estricto. El precio se formatea con `Intl.NumberFormat('es-AR')`, no con `calcularTotal`. No hay peticiones HTTP directas desde componentes.

`App.tsx` monta por ahora `<Catalogo cooperativaId={1} />`. No existe selector ni endpoint de cooperativas en este módulo. El componente acepta otra cooperativa por prop y un test comprueba A/2 → B/1. No comprueba el regreso a A sin navegar en B.

### Paginación y resultados vacíos

- Al cargar se deshabilita la navegación y se anuncia «Cargando productos…».
- Una página con menos de veinte productos deshabilita «Siguiente».
- Una cooperativa sin productos muestra su mensaje vacío y ambos botones deshabilitados en página 1.
- Si la última página tiene exactamente veinte elementos, la API no entrega total ni indicador de continuación: solo puede saberse que terminó consultando la siguiente. Esa página vacía anuncia «No hay más productos», deshabilita «Siguiente» y permite «Anterior».
- Si falla una página posterior, se muestra el error y se puede volver a la anterior.
- Observación aceptada para el alcance actual: en una misma instancia montada, A/2 → B/1 → A/2 es posible si no se navega en B. La página 1 de B se calcula sin resetear el estado que conserva A/2. El usuario aprobó el fragmento con esa observación y no autorizó corregir código; el comentario de que el cambio «siempre» inicia en página 1 no describe este caso de regreso. No hay selector de cooperativas en la pantalla inicial de M3.
- No se agrega una consulta de conteo, caché de páginas ni otro endpoint.

### Levantar y verificar el frontend

Node comprobado: 22.23.2. El frontend requiere Node >=22.22.2 dentro de la rama 22 por jsdom 31.0.1. React, React DOM, MUI, Redux, Vite, Vitest y sus tipos están fijados en el manifiesto y lockfile.

```powershell
Set-Location -LiteralPath 'D:\curso_alkemy\web'
npm ci
npm run dev
```

Abrir `http://127.0.0.1:5173`. El proxy de desarrollo reenvía `/api/productos` a `http://127.0.0.1:3001/productos`. Para ver datos reales será necesario que el backend y su base estén disponibles. El frontend no incorpora datos sintéticos en su código ni se conecta directamente a PostgreSQL. No se cargan archivos `.env` (`envDir: false` en Vite y Vitest).

```powershell
npm run typecheck
npm run lint
npm test
npm run build
npm audit
npm run preview
```

`preview` permite revisar el build local. Para desplegar los archivos de `dist/` se necesitará que el alojamiento resuelva `/api` hacia el backend; este módulo no incluye despliegue.

### Pruebas del frontend y límites

Veintiún tests en cuatro archivos: tarjeta (3), catálogo con store real y HTTP simulado (8), slice/thunk (4) y servicio (6). Incluyen última página parcial, página vacía tras una página completa, vuelta atrás, cambio de cooperativa, error HTTP/red y StrictMode. Consultan por rol o texto; no requieren Jest, Axios ni PostgreSQL.

Se comprobó en navegador una API simulada temporal de 25 productos aislada del backend: primera página con veinte, precio con stock cero y segunda página con cinco y «Siguiente» deshabilitado. No se observaron errores o advertencias de consola. El entorno temporal se cerró; no forma parte del código entregable.

Se ocultó intencionalmente el precio sin stock y el test correspondiente falló. Tras restaurar el componente, la suite completa volvió a verde. Evidencia exacta y decisiones en `docs/bitacora-m3.md`. Posteriormente el usuario completó la integración de navegador con la API y PostgreSQL reales.

## Integración real realizada manualmente por el usuario

El usuario confirmó el arranque de backend y frontend con PostgreSQL 16.3 y la base aislada preparada por él. El agente inspeccionó las capturas y actualizó la documentación, sin repetir consultas o modificar datos.

| Caso manual | Resultado | Evidencia |
|---|---|---|
| Conteos SQL por cooperativa | 25, 1 y 0 productos | [PostgreSQL](evidencias/modulo-3/postgresql-datos.png) |
| API, cooperativa 1 | Respuesta con nombre, precio y stock, incluido stock cero | [JSON del catálogo](evidencias/modulo-3/backend-productos.png) |
| Pantalla, página 1 | Veinte tarjetas y precio visible con «Sin stock» | [Página 1](evidencias/modulo-3/frontend-pagina-1.png) |
| Pantalla, página 2 | Cinco tarjetas y «Siguiente» deshabilitado | [Página 2](evidencias/modulo-3/frontend-pagina-2.png) |
| `cooperativaId=2` | 200, Queso de cabra | [Pruebas HTTP](evidencias/modulo-3/backend-pruebas-http.png) |
| `cooperativaId=3` | 200, `[]` | Misma captura HTTP |
| `cooperativaId=999` | 404, error de cooperativa inexistente | Misma captura HTTP |
| `cooperativaId=abc` | 400, error de identificador inválido | Misma captura HTTP |
| `cooperativaId=1&pagina=-1` | 400, error de página inválida | Misma captura HTTP |

El cierre automatizado volvió a ejecutar `npm --prefix api test` (45 aprobados) y `npm --prefix web test` (21 aprobados). Esos tests usan mocks y no se confunden con las pruebas reales del usuario.

El usuario confirmó la revisión humana de cinco fragmentos críticos con apoyo de ChatGPT y los aprobó para el alcance actual con observaciones: conversión de precios a `number` solo para presentación y posible recuperación de página al regresar a una cooperativa. No se afirma revisión manual de todos los archivos. El detalle, contraste con la rúbrica y controles de archivos versionables están en `docs/bitacora-m3.md`. No se realizaron staging, commits, publicación ni entrega en la plataforma.
