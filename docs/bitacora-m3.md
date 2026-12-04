# Bitácora M3 · Catálogo de Feria Andina

## Herramienta usada

Codex, con la skill local `nuevo-endpoint` del Módulo 2 para el backend. Incrementos de backend y frontend realizados el 4 de diciembre de 2026 en `feat/modulo-3`. No se hicieron commits, pushes ni merges. La integración real fue comprobada manualmente por el usuario y respaldada con capturas. El usuario confirmó la revisión humana de los cinco fragmentos críticos con apoyo de ChatGPT, aprobados para el alcance actual con las observaciones registradas abajo. No se afirma una revisión manual de todos los archivos.

Las decisiones funcionales y de dependencias indicadas como humanas provienen de autorizaciones explícitas en la conversación. La autorización inicial del alcance se distingue de la revisión posterior de cinco fragmentos; ninguna implica aprobación manual general de todos los archivos generados.

## Decisiones sobre el código de la IA

### 1. Ocultar el precio cuando el producto no tenga stock

- Propuesta: seguir el ejemplo del manual, que oculta el precio con stock cero.
- Decisión: 🟡 ajustar, confirmada por el usuario antes de implementar.
- Por qué: el usuario decidió mostrar siempre nombre y precio, agregando «Sin stock» cuando corresponda.
- Qué cambié: se ajustó la propuesta funcional. El backend entrega el precio también con stock cero y el test HTTP comprueba ese contrato. En el incremento posterior, la tarjeta también conserva ese precio y su test de Testing Library lo comprueba.

### 2. Conservar Vitest 2.1.9 por compatibilidad con la instalación anterior

- Propuesta: fijar en `api/` la misma versión ya instalada en `web/`.
- Decisión: 🟡 ajustar. Tras conocer el resultado de la auditoría, el usuario autorizó explícitamente actualizar Vitest únicamente en `api/` y las dependencias que npm resolviera normalmente.
- Por qué: la primera instalación informó seis paquetes vulnerables (tres moderados, uno alto y dos críticos), todos en herramientas de desarrollo de la cadena de Vitest. Incluían Vitest, tinypool, Vite, vite-node, esbuild y @vitest/mocker.
- Qué cambié: Vitest pasó a 5.1.2. El primer intento falló con `ERESOLVE` por el árbol anterior de Vite 5. Se instaló explícitamente su peer compatible Vite 8.4.1 junto a Vitest 5.1.2, sin `--force`, `--legacy-peer-deps` ni `audit fix`. No se modificó `web/`.
- Evidencia: las versiones fueron verificadas en el registro oficial de npm, sin versiones preliminares ni marcas de deprecación; la instalación con `--engine-strict` fue exitosa. La auditoría final informó cero vulnerabilidades y `npm ls --depth=0` terminó sin conflictos.
- Por qué Vite quedó como dependencia directa de desarrollo: Vitest 5.1.2 declara el peer `vite: ^6.4.0 || ^7.0.0 || ^8.0.0`. El árbol previo tenía Vite 5 y npm rechazó la actualización con `ERESOLVE`. Declarar explícitamente Vite 8.4.1 junto con Vitest permitió resolver y fijar un par compatible sin ignorar peers. Es una herramienta del ejecutor de tests; Express se compila con TypeScript y arranca con Node, sin utilizar Vite en ejecución. No se incorporó el frontend. Esta fue la solución elegida para el conflicto observado, no una afirmación de que todo backend necesite Vite directo.

### 3. Distinguir cooperativa inexistente de catálogo vacío

- Propuesta: comprobar existencia y devolver 404 para una cooperativa inexistente, y 200 con `[]` para una existente sin resultados.
- Decisión: 🟢 aceptar, confirmada por el usuario antes de implementar.
- Por qué: una colección vacía no implica que la cooperativa no exista. El ejercicio de clase confundía ambos casos al responder 404 ante cualquier resultado vacío.
- Qué cambié: el servicio comprueba existencia mediante el modelo de cooperativas y solo entonces consulta productos. Los tests verifican 404, catálogo vacío y página sin resultados por separado.

### 4. Mantener un catálogo público de lectura en M3

- Propuesta: delimitar el incremento sin implementar autenticación, carrito o pedidos.
- Decisión: 🟢 aceptar, confirmada por el usuario antes de implementar.
- Por qué: cumplir el módulo sin ampliar el alcance. El repositorio contempla autenticación en su arquitectura general, pero el usuario dejó expresamente fuera su implementación actual.
- Qué cambié: la ruta no requiere JWT y la documentación declara que cualquier cliente con acceso al servidor puede consultar por cooperativa. El servidor de desarrollo escucha en loopback.

### 5. Preparar una base nueva y aislada para las pruebas reales

- Propuesta: crear `feria_andina_m3`, las tablas `cooperativas` y `productos` y los datos sintéticos de `docs/postgresql-m3.md`.
- Decisión: 🟢 aceptar, autorizada explícitamente por el usuario después de revisar manualmente `api/package.json` y `docs/postgresql-m3.md`.
- Alcance de la revisión humana: el usuario confirmó la revisión de esos dos archivos y aprobó la creación del esquema aislado. Esto no implica aprobación del resto del código o de resultados aún no obtenidos.
- Condiciones: no modificar, borrar ni reutilizar bases existentes; no exponer credenciales ni modificar `.env`; no instalar ni actualizar dependencias; detener operaciones ante errores.
- Resultado: el primer intento de crear la base falló por autenticación, antes de crearla. Se detuvieron las operaciones; no se ejecutó el esquema ni se inició el backend para las pruebas reales.
- Actualización posterior: el usuario resolvió la conexión y realizó manualmente desde pgAdmin la creación de la base, el esquema, los datos y la consulta de conteos. La evidencia se detalla en «Preparación manual de PostgreSQL completada por el usuario». No se atribuye esa preparación al agente.

## Alcance de la revisión de propuestas de implementación

El usuario confirmó posteriormente estas conclusiones sobre los fragmentos revisados:

- Middleware: validación de enteros positivos, límites numéricos, página predeterminada y respuestas 400 correctos.
- Modelo de productos: consulta parametrizada, filtro por cooperativa, orden y paginación correctos. Conversión `numeric` a `number` aceptable para mostrar precios, a reevaluar antes de futuras operaciones financieras.

La aprobación de esos fragmentos no se extiende automáticamente a otros archivos. Por ejemplo, la decisión de log genérico del middleware de errores —que evita registrar datos de conexión pero brinda poco detalle diagnóstico— no formó parte de los cinco fragmentos de esta revisión humana.

El esquema mínimo y sus datos sintéticos fueron aprobados y posteriormente preparados manualmente por el usuario. El usuario también completó las pruebas HTTP y la integración con el frontend; se registran en la sección de integración real. El esquema no reproduce todavía todo el modelo conceptual del Módulo 2.

## Prueba de los tests

Se introdujo temporalmente un error real en `api/src/types/producto.ts`: `PRODUCTOS_POR_PAGINA` cambió de 20 a 10.

Se ejecutó el test `pagina de a veinte y conserva un orden determinístico por nombre e ID` con:

```text
node node_modules/vitest/vitest.mjs run tests/productos.routes.test.ts -t "pagina de a veinte"
```

Resultado observado: un test falló, 35 quedaron omitidos y Vitest terminó con código 1. La aserción esperaba parámetros `[4, 20, 20]` y recibió `[4, 10, 10]`. Esto demuestra que el test detecta la alteración del límite y desplazamiento enviados a SQL; no demuestra la ejecución de la consulta en PostgreSQL.

Se restauró el archivo original byte por byte mediante `finally`. Después se ejecutó la suite completa: 45 tests aprobados en dos archivos, código 0.

## Resultados reales de verificación

Ejecutados desde `api/`:

| Comprobación | Resultado |
|---|---|
| `npm run typecheck` | Código 0, sin errores. Incluye código y tests. |
| `npm run lint` | Código 0, sin errores ni advertencias. |
| `npm run build` | Código 0; genera `api/dist/`. |
| `npm test` final, después de restaurar la mutación | Código 0: 45 tests aprobados en 2 archivos (36 HTTP y 9 de configuración). |
| `npm audit` después de actualizar con autorización | Código 0: 0 vulnerabilidades. |
| `npm ls --depth=0` | Código 0, sin conflictos de dependencias. |
| Prueba HTTP del código compilado | Servidor temporal en loopback: `cooperativaId=abc` devolvió 400 con `{ error: "cooperativaId inválido" }`; servidor y pool cerrados al terminar. No consultó PostgreSQL. |

La instalación inicial terminó correctamente pero detectó seis vulnerabilidades. La actualización inicial de Vitest falló con `ERESOLVE`; resolver explícitamente el peer Vite permitió instalar sin forzar conflictos. npm también mostró avisos informativos de financiación y de una versión nueva de npm; no se actualizó npm.

Los tests HTTP ejecutan todas las capas de la aplicación con acceso a base simulado. Durante ese incremento el agente no creó bases, tablas ni datos, ni probó consultas reales en PostgreSQL. El intento automatizado posterior y la preparación manual del usuario se documentan por separado a continuación; no convierten estos tests simulados en pruebas de integración real.

## Intento de preparación y prueba real de PostgreSQL

Fecha: 4 de diciembre de 2026. Esta sección registra resultados nuevos, sin sustituir las verificaciones previas con base simulada.

### Comprobaciones previas

- Rama `feat/modulo-3`; los archivos del backend y documentación continúan sin seguimiento, sin commits nuevos.
- Se releyeron las instrucciones, la skill `nuevo-endpoint`, el esquema propuesto y la configuración de conexión del backend.
- `pg_isready` confirmó que `127.0.0.1:5432` acepta conexiones. Esto no verifica autenticación ni existencia del esquema.
- No estaban configuradas las variables de proceso `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`, `PGSERVICE` ni `PGPASSFILE`. Solo se registró su presencia o ausencia, sin mostrar valores.

### Comandos ejecutados y resultado

```powershell
$binPostgres = 'C:/Program Files/PostgreSQL/16/bin'
& "$binPostgres/pg_isready.exe" --host=127.0.0.1 --port=5432 --timeout=3
& "$binPostgres/createdb.exe" --host=127.0.0.1 --port=5432 --maintenance-db=postgres --no-password feria_andina_m3
```

- `pg_isready`: código 0, `accepting connections`.
- `createdb`: código 1, `fe_sendauth: no password supplied`.
- `--no-password` evita que el cliente quede esperando una contraseña en la ejecución automatizada; no desactiva ni evita la autenticación del servidor.
- No hubo conexión autenticada ni creación de base. No se ejecutaron tablas o inserts, no se reutilizó una base preexistente y no se cambiaron reglas de autenticación. No se leyeron ni modificaron archivos `.env` y no se instalaron dependencias.
- Se detuvieron las operaciones al primer error, según la instrucción del usuario. El backend no fue levantado en esta etapa.

### Casos que quedaron pendientes en el intento automatizado

Estado histórico de ese intento fallido. Las pruebas posteriores fueron realizadas por el usuario y se registran por separado más abajo.

| Caso solicitado | Estado |
|---|---|
| Catálogo de cooperativa existente | No ejecutado en el intento automatizado. |
| Paginación de veinte productos | No ejecutado. |
| Filtrado por cooperativa | No ejecutado. |
| Producto con stock cero y precio conservado | No ejecutado. |
| Cooperativa existente sin productos | No ejecutado. |
| Cooperativa inexistente | No ejecutado. |
| Parámetros inválidos en la etapa contra PostgreSQL real | No ejecutado; la validación HTTP compilada ya fue comprobada en el incremento anterior, sin base. |

En ese momento se detuvieron los intentos para que el usuario resolviera la conexión local. No se realizaron nuevos intentos automatizados. Posteriormente el usuario completó la preparación descrita en la sección siguiente. No se deben publicar contraseñas en la conversación o el repositorio.

## Preparación manual de PostgreSQL completada por el usuario

El usuario informó que resolvió manualmente la conexión a PostgreSQL 16.3 y realizó estas acciones desde pgAdmin:

1. Configuró la conexión de mantenimiento mediante `template1`, porque la base `postgres` no existía en su instalación. Esta información procede del usuario; el agente no consultó el catálogo de bases para verificarla.
2. Creó la base aislada `feria_andina_m3` y ejecutó el esquema y los datos sintéticos previamente aprobados.
3. Ejecutó la consulta con `LEFT JOIN` y `COUNT(p.id)` para verificar los productos por cooperativa.
4. Guardó la evidencia en `docs/evidencias/modulo-3/postgresql-datos.png`.

El agente inspeccionó la captura y comprobó que muestra esta consulta y los resultados siguientes:

```sql
SELECT
  c.id,
  c.nombre,
  COUNT(p.id) AS cantidad_productos
FROM cooperativas c
LEFT JOIN productos p ON p.cooperativa_id = c.id
GROUP BY c.id, c.nombre
ORDER BY c.id;
```

| Cooperativa | Nombre | Productos |
|---|---|---|
| 1 | Cooperativa Andina | 25 |
| 2 | Cooperativa del Valle | 1 |
| 3 | Cooperativa sin productos | 0 |

Evidencia del usuario: [conteos de productos en PostgreSQL](evidencias/modulo-3/postgresql-datos.png). El `LEFT JOIN` permite incluir la cooperativa vacía y `COUNT(p.id)` contabiliza solo productos existentes.

La preparación y verificación SQL fueron realizadas manualmente por el usuario, no por el agente. Esta actualización modificó únicamente la bitácora y `docs/postgresql-m3.md`; no se recrearon bases o tablas, no se modificaron datos, código ni dependencias, y no se ejecutaron consultas o peticiones HTTP.

`template1` se usó para la conexión de mantenimiento de pgAdmin. El backend debe indicar `PGDATABASE=feria_andina_m3`. El documento de PostgreSQL incluye instrucciones de arranque manual con `Get-Credential`, variables de proceso temporales y limpieza posterior, sin escribir contraseñas en el historial ni cargar `.env`. Esos comandos se proporcionaron al usuario; no se registran como ejecutados.

### Estado histórico inmediatamente después de la preparación manual

Estos pendientes corresponden a ese momento; las pruebas posteriores del usuario constan en la sección de integración real.

- Preparación de base y datos: completada manualmente por el usuario.
- Conteos SQL 25/1/0: comprobados por el usuario y visibles en la captura inspeccionada.
- Arranque manual del backend con esa configuración: pendiente de realizar y confirmar.
- Pruebas HTTP de catálogo, paginación, filtro, stock cero, vacíos, 404 y 400 contra la base real: pendientes.
- Integración real del frontend con la API y PostgreSQL: pendiente.

El aviso de Express de que está escuchando no prueba por sí mismo la conexión a PostgreSQL: el pool conecta al ejecutar una consulta. No se atribuyen respuestas HTTP o resultados de integración que todavía no ocurrieron.

## Archivos creados en este incremento

- Configuración: `api/package.json`, `api/package-lock.json`, `api/tsconfig.json`, `api/tsconfig.build.json`, `api/eslint.config.mjs`, `api/vitest.config.ts`.
- Arranque: `api/src/app.ts`, `api/src/server.ts`.
- Configuración del proceso y base: `api/src/config/entorno.ts`, `api/src/config/basedatos.ts`.
- Contrato y errores: `api/src/types/producto.ts`, `api/src/utils/errores.ts`.
- Modelos: `api/src/models/cooperativas.model.ts`, `api/src/models/productos.model.ts`.
- Servicio y controlador: `api/src/services/productos.service.ts`, `api/src/controllers/productos.controller.ts`.
- HTTP: `api/src/routes/productos.routes.ts`, `api/src/middlewares/validacionCatalogo.middleware.ts`, `api/src/middlewares/error.middleware.ts`.
- Tests: `api/tests/productos.routes.test.ts`, `api/tests/entorno.test.ts`.
- Documentación: `docs/catalogo-m3.md`, `docs/postgresql-m3.md`, esta bitácora.

En el incremento de backend no se modificaron archivos versionados preexistentes. `node_modules/` y `dist/` son artefactos locales ignorados. Se conservaron `docs/cadena.md`, el ejercicio local y los entregables anteriores.

## Incremento de frontend · Decisiones y resultados reales

El usuario aprobó el plan y las versiones propuestas del frontend, autorizó su instalación e implementación, aceptó expresamente no reutilizar `calcularTotal` y pidió comprobar paginación, stock cero, fallo intencional y verificaciones. No autorizó intervenir en PostgreSQL en esta etapa. No se realizaron operaciones sobre PostgreSQL ni se inició la API real.

### 6. React 19 frente a React 18 del ejercicio

- Propuesta: React y React DOM 19.3.1, con sus tipos compatibles.
- Decisión: 🟢 aceptar en el plan de dependencias aprobado por el usuario. La revisión final del código sigue pendiente.
- Por qué: el React 18 indicado en `feria-andina-catalogo/AGENTS.md` pertenece al ejercicio de clase, que solo se usa como referencia. Las instrucciones generales del repositorio no fijan una versión de React y `web/` no tenía React instalado ni código React que migrar. React 19 estable satisface los peers declarados por MUI 9.6.0, React Redux 9.3.1 y Testing Library 16.3.3. La documentación de MUI exige una resolución adicional de `react-is` cuando se usa React 18; elegir React 19 evita ese ajuste de compatibilidad.
- Qué cambié: se incorporaron React 19.3.1, React DOM 19.3.1, tipos de React 19 y montaje con `createRoot`. No se modificó el ejercicio ni se afirma que React 18 fuera inválido o que el módulo exija React 19.
- Evidencia: versiones estables y peers verificados en npm; instalación limpia con `--engine-strict`, sin forzar conflictos; typecheck, lint, tests y build aprobados.

### 7. No reutilizar calcularTotal ni implementar carrito

- Decisión: 🟢 aceptar, confirmada expresamente por el usuario.
- Por qué: M3 requiere mostrar precios, no calcular compras ni descuentos. Reutilizar esa función introduciría responsabilidades ajenas al catálogo.
- Qué cambié: la tarjeta utiliza `Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' })`. No se copió código de las ramas comparativas ni se implementó carrito o total.

### 8. Paginación sin agregar un endpoint de conteo

- Propuesta del plan aprobado: navegación anterior/siguiente, con página local y veinte productos por petición. El usuario pidió verificar vacíos y última página.
- Implementación revisada: menos de veinte productos deshabilita «Siguiente». Una página vacía inicial informa que no hay productos; una vacía posterior indica que no hay más y permite volver. Al pasar a una cooperativa distinta de la guardada en el estado local se muestra página 1, pero volver a la cooperativa guardada puede recuperar su página anterior; observación detallada en la revisión humana final. Durante la carga no se puede cambiar de página.
- Justificación: la API devuelve un arreglo sin total ni `hayMas`. Si la última página tiene exactamente veinte productos, no se puede conocer el final sin consultar la siguiente. Se hace visible ese vacío y se permite retroceder, sin ampliar el contrato HTTP.
- Evidencia: tests de última página parcial, página completa seguida de vacío, regreso, cooperativa vacía, cambio de cooperativa y recuperación al volver desde una página con error. Revisión visual adicional con 25 productos simulados: segunda página de cinco, «Siguiente» deshabilitado.
- Estado humano: el usuario aprobó posteriormente el fragmento del catálogo para el alcance actual con la observación A → B → A, sin autorizar cambios de código para corregirla.

### Instalación, errores encontrados y correcciones

- Se verificaron en el registro oficial de npm las 21 versiones directas del manifiesto: existentes, sin prerelease ni marca de deprecación. Node 22.23.2 cumple los motores declarados, incluido jsdom 31.0.1 (Node >=22.22.2 en la rama 22).
- El primer `npm install` falló con `ERESOLVE`: el árbol antiguo de `web/node_modules` contenía Vitest 2 y Vite 5. Un intento con `--package-lock-only` también reutilizó ese árbol y falló.
- Se verificó que la ruta absoluta `D:\curso_alkemy\web\node_modules` estaba dentro del proyecto, no era un enlace y no contenía archivos versionados; se recreó únicamente ese directorio de dependencias generadas. No se borraron código, entregables ni archivos del ejercicio. La instalación limpia con las versiones aprobadas terminó correctamente: 284 paquetes agregados y cero vulnerabilidades.
- Se utilizaron certificados del sistema y el proxy del entorno para consultar npm, sin desactivar TLS. Comando de instalación: `node --use-system-ca --use-env-proxy "C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js" install --engine-strict --registry=https://registry.npmjs.org --cache=node_modules/.cache/npm`, desde `web/`.
- No se usaron `--force`, `--legacy-peer-deps` ni `audit fix`. No se actualizó npm. TypeScript se conserva en 5.9.3; Vite/Vitest se actualizaron en `web/` con la aprobación específica de este incremento.
- El servicio comprueba el JSON en tiempo de ejecución; una respuesta no JSON del proxy produce «No se pudo cargar el catálogo». Se agregó un test específico, sin debilitar aserciones existentes.
- Se ajustó la especificidad del selector CSS del precio para que sus estilos propios se apliquen junto a MUI.
- No hubo fallos de typecheck, lint, tests ordinarios ni build. La primera suite tuvo veinte tests; al cubrir la respuesta no JSON quedó en veintiuno.
- Git informó que LF se convertirá a CRLF al volver a escribir `web/package.json` y `web/tsconfig.json`, según su configuración local. No hubo errores de espacios en `git diff --check`; no se cambió la configuración de Git.

### Prueba de fallo intencional del frontend

Se cambió temporalmente el contenido del precio en `web/src/components/common/TarjetaProducto.tsx`, de `{pesos.format(producto.precio)}` a `{producto.stock > 0 && pesos.format(producto.precio)}`. Esto introdujo deliberadamente el comportamiento contrario al aprobado.

Comando desde `web/`:

```text
node node_modules/vitest/vitest.mjs run tests/TarjetaProducto.test.tsx -t "conserva el precio visible"
```

Resultado observado: un test falló y dos quedaron omitidos, código 1. Testing Library no encontró el texto que coincidiera con `/\$\s*1\.500,50/`, aunque el nombre y «Sin stock» estaban presentes.

El componente original se restauró byte por byte mediante `finally`. Después se ejecutaron nuevamente typecheck, lint, suite completa y build. Los veintiún tests pasaron, sin modificar sus aserciones para conseguirlo.

### Verificaciones del frontend

| Comprobación desde `web/` | Resultado real |
|---|---|
| `npm run typecheck` | Código 0. |
| `npm run lint` | Código 0, sin errores ni advertencias. |
| `npm test` después de restaurar el error intencional | Código 0: 21 tests aprobados en 4 archivos. |
| `npm run build` | Código 0: HTML, CSS y JavaScript generados en `web/dist/`; 924 módulos transformados, sin advertencias de build. |
| `npm audit` | Código 0: cero vulnerabilidades. |
| `npm ls --depth=0` | Código 0, sin conflictos de dependencias. |
| Navegador con API simulada | Primera página de veinte tarjetas; precio y «Sin stock» visibles; segunda página de cinco tarjetas con «Siguiente» deshabilitado. Sin errores ni advertencias de consola. |

La prueba visual levantó temporalmente Vite en `127.0.0.1:5174`, con el proxy apuntando a un servidor HTTP sintético en otro puerto de loopback. No se conectó a `3001` ni a PostgreSQL. Se cerraron la pestaña, Vite y el servidor simulado al terminar. Esta comprobación no reemplaza la integración con la API y PostgreSQL reales.

### Archivos del incremento de frontend

- Modificados: `web/package.json`, `web/tsconfig.json`, `docs/catalogo-m3.md` y esta bitácora.
- Nuevos de configuración: `web/package-lock.json`, `web/index.html`, `web/vite.config.ts`, `web/vitest.config.ts`, `web/eslint.config.mjs`.
- Nuevos de arranque: `web/src/main.tsx`, `web/src/App.tsx`.
- Nuevos de tipos y HTTP: `web/src/types/producto.ts`, `web/src/services/productos.service.ts`.
- Nuevos de Redux: `web/src/store/index.ts`, `web/src/store/slices/catalogoSlice.ts`, `web/src/hooks/useAppDispatch.ts`, `web/src/hooks/useAppSelector.ts`.
- Nuevos de UI: `web/src/pages/productos/Catalogo.tsx`, `web/src/pages/productos/Catalogo.module.css`, `web/src/components/common/TarjetaProducto.tsx`, `web/src/components/common/TarjetaProducto.module.css`.
- Nuevos de tests: `web/tests/setup.ts`, `web/tests/TarjetaProducto.test.tsx`, `web/tests/Catalogo.test.tsx`, `web/tests/catalogoSlice.test.ts`, `web/tests/productos.service.test.ts`.

### Fragmentos y limitaciones señalados al completar la implementación

Lista histórica previa a la revisión. El usuario confirmó después únicamente los cinco fragmentos identificados en «Revisión humana confirmada»; no se marca toda esta lista como revisada.

- `Catalogo.tsx`: cálculo de página al cambiar cooperativa, limpieza del efecto, vacíos y botones de navegación.
- `catalogoSlice.ts`: estados y guardia por `requestId` para descartar respuestas anteriores.
- `productos.service.ts`: validación del JSON, propagación del mensaje de la API y respuesta no JSON.
- `TarjetaProducto.tsx`: nombre, precio ARS siempre visible y stock; los datos llegan por props, sin hooks de Redux innecesarios en una tarjeta de presentación.
- `vite.config.ts`: proxy de desarrollo explícito y lectura de `.env` deshabilitada.
- `App.tsx`: la pantalla inicial utiliza la cooperativa 1. No se agregó selector ni endpoint de cooperativas, fuera del alcance acordado.
- Durante ese incremento se probó una API simulada; la integración real posterior fue realizada por el usuario y se registra a continuación. No se realizó despliegue de producción, que no es requisito de M3.

## Integración real completada manualmente por el usuario

El usuario confirmó haber levantado backend y frontend y ejecutado las pruebas contra PostgreSQL 16.3 con la base `feria_andina_m3` previamente preparada por él. Las acciones manuales y sus resultados se atribuyen al usuario. El agente inspeccionó las cinco capturas existentes y contrastó lo visible con su informe, sin volver a ejecutar peticiones HTTP ni modificar bases o datos.

### Resultados y capturas

| Comprobación manual del usuario | Resultado comprobado | Evidencia inspeccionada |
|---|---|---|
| Conteos por cooperativa en PostgreSQL | IDs 1, 2 y 3: 25, 1 y 0 productos | [postgresql-datos.png](evidencias/modulo-3/postgresql-datos.png) |
| Catálogo de cooperativa 1, página 1 | JSON con id, nombre, precio y stock; incluye producto con stock cero | [backend-productos.png](evidencias/modulo-3/backend-productos.png), captura del inicio de la respuesta; no muestra por sí sola todo el arreglo |
| Frontend, página 1 | Veinte tarjetas; «Anterior» deshabilitado y «Siguiente» habilitado | [frontend-pagina-1.png](evidencias/modulo-3/frontend-pagina-1.png) |
| Producto sin stock | «Poncho de llama», precio $ 1.501,50 visible y «Sin stock» | [frontend-pagina-1.png](evidencias/modulo-3/frontend-pagina-1.png) y respuesta JSON anterior |
| Frontend, página 2 | Cinco tarjetas, productos 21 a 25; «Siguiente» deshabilitado y «Anterior» habilitado | [frontend-pagina-2.png](evidencias/modulo-3/frontend-pagina-2.png) |
| `GET /productos?cooperativaId=2` | HTTP 200; Queso de cabra, precio 1800 y stock 4 | [backend-pruebas-http.png](evidencias/modulo-3/backend-pruebas-http.png) |
| `GET /productos?cooperativaId=3` | HTTP 200 con `[]` | Misma captura de pruebas HTTP |
| `GET /productos?cooperativaId=999` | HTTP 404, `{ "error": "Cooperativa no encontrada" }` | Misma captura de pruebas HTTP |
| `GET /productos?cooperativaId=abc` | HTTP 400, `{ "error": "cooperativaId inválido" }` | Misma captura de pruebas HTTP |
| `GET /productos?cooperativaId=1&pagina=-1` | HTTP 400, `{ "error": "pagina inválida" }` | Misma captura de pruebas HTTP |

Las capturas y el informe del usuario respaldan la integración real entre pantalla, API y base, y el filtro entre cooperativas. No se registran como acciones ejecutadas por el agente. La verificación de última página completa seguida de vacío, estados de carga/error y errores 500 sigue respaldada por los tests automatizados anteriores; no se inventaron pruebas manuales de esos casos.

### Reejecución automatizada para el cierre documental

Sin modificar código ni datos, el agente ejecutó desde la raíz:

| Comando | Resultado actual |
|---|---|
| `npm --prefix api test` | Código 0: 45 tests aprobados, 2 archivos. |
| `npm --prefix web test` | Código 0: 21 tests aprobados, 4 archivos. |

Los tests de la API simulan el acceso a PostgreSQL; los del frontend simulan HTTP. Sus 66 resultados se mantienen separados de las pruebas manuales reales del usuario. Los resultados de typecheck, lint, build y auditoría registrados arriba corresponden a sus ejecuciones previas; no se afirma haberlos repetido en este cierre sin cambios de aplicación.

## Contraste de cierre con consigna y rúbrica

| Apartado oficial | Evidencia disponible | Estado |
|---|---|---|
| Paso 1 y rúbrica 1: GET, cooperativa obligatoria, paginación de veinte, 400 `{ error }`, SQL parametrizado y columnas necesarias, sin errores internos | Ruta, validación, modelos, middleware de errores, Supertest y pruebas manuales | Implementado y verificado; middleware de validación y modelo de productos revisados por el usuario dentro de los cinco fragmentos. |
| Paso 2 y rúbrica 2: React/TypeScript, slice `catalogo`, `createAsyncThunk`, carga/éxito/error, hooks tipados, componentes, CSS Modules, keys estables, sin `any` | Componentes, slice, hooks, servicio y tests; capturas de la pantalla real | Cumple el detalle funcional de la consigna; salvedad de redacción de hooks indicada abajo. |
| Paso 2 y rúbrica 3: nombre, precio ARS, stock, «Sin stock» y tests Testing Library por rol/texto | Tarjeta, tres tests de tarjeta y captura de página 1 | Cumplido. El precio se conserva sin stock por decisión humana explícita. |
| Paso 1 y rúbrica 3: Supertest, al menos un válido y dos 400 | Suite HTTP con 36 casos y suite de configuración con 9 | Cumplido; reejecución actual aprobada. |
| Rúbrica 3: documentación del componente y endpoint | JSDoc y `docs/catalogo-m3.md` | Cumplido. |
| Paso 3 y rúbrica 4: al menos tres propuestas con decisión, motivo y cambios; tests que detecten errores intencionales | Decisiones registradas y mutaciones temporales de paginación/precio, restauradas, con fallos observados | Evidencia registrada y cinco fragmentos aprobados por el usuario para el alcance actual, con observaciones. No implica revisión manual de todos los archivos. |
| Paso 3: herramienta, prueba de tests y reflexión sobre AGENTS | Secciones de esta bitácora | Cumplido. No se modificó AGENTS ni se inventó una aprobación humana. |
| Antes de enviar: correr tests y evitar credenciales/archivos `.env` en el repo | 66 tests aprobados y revisión del conjunto candidato de archivos | Comprobado para el conjunto revisado; falta seleccionar el staging autorizado. |
| Requisitos de entrega: repositorio accesible, enlace al repo, PR o commits y enlace directo a la bitácora | Repositorio público confirmado por API pública de GitHub (`private: false`, `visibility: public`) | Acceso público confirmado; código M3 y bitácora todavía locales, falta publicación autorizada y enlaces finales. |
| Requisitos de entrega: «Agregar entrega», «Texto en línea», guardar y enviar hasta «Enviado para calificar» | No se realizaron acciones en la plataforma | Pendiente. |

No se identificó una funcionalidad obligatoria faltante. Hay una ambigüedad literal: la rúbrica dice que `Catalogo` y `TarjetaProducto` usan hooks tipados, mientras el Paso 2 pide expresamente esos hooks en `Catalogo`. La implementación sigue ese Paso 2: la tarjeta recibe props y no consume Redux. Se deja señalado para explicación al docente; no se agregaron hooks artificiales ni se garantiza una puntuación de la rúbrica.

## Revisión humana confirmada de cinco fragmentos

El usuario confirmó que completó la revisión de estos cinco fragmentos con apoyo de ChatGPT y los aprobó para el alcance actual de M3, dejando constancia de las observaciones. No se afirma que haya revisado manualmente todos los archivos del módulo. La aprobación de revisión no autoriza por sí misma staging, commits, pushes o merges.

| Archivo y líneas revisadas | Conclusión comunicada por el usuario |
|---|---|
| `api/src/middlewares/validacionCatalogo.middleware.ts`, 13-30 | Enteros positivos, límites numéricos, página por defecto y errores 400 correctos. |
| `api/src/models/productos.model.ts`, 9-26 | SQL parametrizado, filtro, orden determinista y paginación correctos. `numeric` a `number` aceptable para presentación de precios; reevaluar en operaciones financieras futuras. |
| `web/src/store/slices/catalogoSlice.ts`, 17-55 | Tipado correcto, carga/éxito/error, cancelación y protección con `requestId` contra respuestas fuera de orden. |
| `web/src/pages/productos/Catalogo.tsx`, 11-55 | Hooks tipados, dependencias del efecto, cancelación, keys estables, CSS Modules y estados visuales correctos; aprobación con la observación A → B → A documentada abajo. |
| `web/src/components/common/TarjetaProducto.tsx`, 5-20 | Props tipadas, separación de responsabilidades, HTML semántico y precio visible con stock cero. |

### Observación verificada: página anterior al regresar a una cooperativa

El usuario señaló que cambiar A → B → A sin navegar en B puede recuperar la página anterior de A. La observación se confirma si se conserva la misma instancia montada de `Catalogo`:

1. Tras navegar en A hasta página 2, `paginacion` guarda `{ cooperativaId: A, pagina: 2 }`.
2. Al recibir B por prop, la expresión de las líneas 14-16 muestra página 1 porque los identificadores difieren, pero no modifica ese estado local.
3. Si se recibe A nuevamente sin pulsar navegación en B, los identificadores vuelven a coincidir y se muestra página 2.

La página mostrada sigue la secuencia A/2 → B/1 → A/2. Si se navega en B se actualiza el estado a B; si el componente se desmonta y vuelve a montarse también se reinicia su estado. Por eso la observación tiene esas condiciones concretas.

Verificación del agente: lectura del código actual y simulación en memoria de la expresión de página con IDs 1 → 2 → 1, sin editar archivos de aplicación o tests. El resultado observado fue 2 → 1 → 2, manteniéndose el estado `{ cooperativaId: 1, pagina: 2 }`. No se atribuye esta simulación a un test de React ni a una nueva prueba manual de navegador. El test existente cubre A/2 → B/1, pero no el regreso a A sin navegar en B.

Se registra como observación menor conservada en la aprobación del alcance actual. La pantalla inicial de M3 monta la cooperativa 1 y no tiene selector de cooperativas. No se corrige código, no se agrega un test nuevo y no se amplía el alcance sin autorización. La frase del comentario de código «siempre empieza en página 1» es más amplia que el comportamiento verificado; no se modificó ese comentario por la restricción de no cambiar código.

## Archivos versionables y exclusiones antes de entregar

Comprobaciones de lectura realizadas por el agente, sin ejecutar `git add`, commits, pushes ni merges:

- Se identificaron 53 archivos candidatos dentro de `api/`, `web/`, los tres documentos M3 y las cinco capturas. Ninguno está ignorado ni pertenece a `node_modules`, `dist`, `build`, `coverage` o archivos `.env`.
- `api/package-lock.json` y `web/package-lock.json` existen, son JSON válido con `lockfileVersion: 3` y coinciden con los manifiestos y las versiones directas bloqueadas. Ambos pueden versionarse, al igual que configuraciones de TypeScript, Vite, Vitest y ESLint, HTML y CSS Modules.
- La revisión de texto de esos candidatos no detectó patrones de claves privadas, tokens GitHub/AWS, URLs con contraseña ni contraseñas literales. No se imprimieron valores sensibles y no se leyeron `.env`. Las cinco capturas fueron inspeccionadas: no se observaron credenciales. Es una revisión acotada al contenido candidato y las imágenes, no una garantía universal sobre archivos externos al conjunto.
- `.gitignore` excluye dependencias y compilados de ambos proyectos y sus `.env`. No se detectaron esos artefactos dentro del conjunto candidato ni se añadieron al staging.
- `docs/cadena.md` y `feria-andina-catalogo/` siguen sin seguimiento y **no están ignorados**. Deben quedar fuera mediante selección explícita de los archivos M3; no utilizar `git add .`, `git add -A` ni agregar todo `docs/` indiscriminadamente. No se cambió `.gitignore` ni se eliminaron esos archivos.
- El staging está vacío. Los archivos nuevos siguen locales hasta una autorización posterior de versionado/publicación. La revisión de acceso público usó solamente metadatos públicos de GitHub; no modificó el repositorio remoto.
- Git conserva su aviso de conversión LF/CRLF para los dos archivos modificados de `web/`; no se cambió su configuración.

## Lo que sumaría al AGENTS.md

Propuestas de la IA para revisión humana; no se modificó `AGENTS.md`:

- Registrar explícitamente que el catálogo de M3 es público y distinguir esa limitación de los futuros endpoints autenticados.
- Exigir que los parámetros repetidos o estructurados se validen antes de convertirlos a números.
- Revisar la auditoría de dependencias junto a compatibilidad y estabilidad: conservar versiones compatibles no garantiza ausencia de vulnerabilidades.

## Pendientes de entrega

Revisión humana de los cinco fragmentos confirmada y aprobada para el alcance actual con observaciones. Se preparó una propuesta de staging selectivo de los 53 archivos M3, mensaje Conventional Commit y descripción de PR; no se ejecutaron. Faltan autorización de staging/commits/publicación y entrega en la plataforma. La integración real fue completada manualmente por el usuario. No se debe recrear el esquema ni repetir los inserts. Antes de cada commit autorizado se actualizará esta bitácora con lo efectivamente revisado.

La entrega final requiere enlace al repositorio, al PR o commits del catálogo y enlace directo a esta bitácora una vez publicada. El repositorio se comprobó público en esta revisión. Falta publicar el incremento con autorización, preparar los enlaces finales y enviar en la plataforma hasta obtener «Enviado para calificar». No se registran esas acciones como realizadas.
