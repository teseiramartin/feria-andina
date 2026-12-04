# Bitácora M4 · Calidad antes del deploy

## Estado del incremento · 4 de diciembre de 2026

**Verificación final ejecutada personalmente por el usuario: 166/166 tests aprobados, 144 unitarios y 22 de integración real con PostgreSQL, 11 archivos y 7,65 segundos con cobertura.** Sentencias **96,46 %**, ramas **96,47 %**, funciones **98,03 %**, líneas **97,63 %**. Evidencia: [09-cobertura-final.png](evidencias/modulo-4/09-cobertura-final.png). El agente contrastó la captura y los archivos reales de `api/coverage`; no repitió la suite ni se conectó a PostgreSQL en este cierre. Los resultados iniciales y de cada refactor se conservan como antecedentes.

La implementación utilizó [nuevo-endpoint](../.agents/skills/nuevo-endpoint/SKILL.md); el diagnóstico y los dos refactors, [refactor-seguro](../.agents/skills/refactor-seguro/SKILL.md). **R1 validado, commit `17563db`; R2 validado, commit `02d0c2c`.** El usuario evaluó los cuatro comentarios del Code Review y aportó una observación adicional mediante revisión humana asistida. SEC-01 se corrigió con [debug-error](../.agents/skills/debug-error/SKILL.md), conservando el mismo test entre RED y GREEN; la suite final real ya fue aprobada por el usuario. Quedan pendientes el commit/publicación del cierre y la entrega en la plataforma. En este cierre solo se modifican esta bitácora y el reporte portable: no se cambia código, tests, dependencias, bases o archivos `.env`, ni se realizan commits, pushes o merges.

### Preparación de PostgreSQL realizada por el usuario

- Creación manual desde pgAdmin de `feria_andina_m4` y `feria_andina_m4_test`, conservando la base M3.
- Roles independientes, permisos limitados y contraseñas fuera del repositorio.
- Migración `001` aplicada correctamente en ambas bases.
- Marcador exclusivo de testing instalado en la base de prueba.
- Revisión humana asistida de `pedidos.service.ts`, `basedatos.ts`, `pedidos.routes.ts`, `autenticacion.middleware.ts` y los scripts SQL: se decidió **conservar las implementaciones revisadas**.

Estos puntos fueron confirmados por el usuario. La captura de pgAdmin muestra la conexión a la base de test, sus siete tablas y el COMMIT exitoso del script del marcador/permisos; no demuestra por sí sola todos los pasos de creación o configuración de ambas bases. La guía [postgresql-m4.md](postgresql-m4.md) conserva el procedimiento original de preparación y sus advertencias de no repetirlo; el estado actual completado se registra aquí.

## Tests

- Regla elegida y validada por el usuario: **stock y cantidades**.
- ✅ Stock cero: cantidad positiva rechazada con 409.
- ✅ Cantidad mínima 1 con stock 1: aceptada.
- ✅ Cantidad exactamente igual al stock: aceptada.
- ✅ Una unidad por encima del stock: rechazada con 409.
- ✅ Cantidades cero, negativas y fraccionarias: rechazadas con 400.
- ❌ Descuentos: descartados por el usuario porque están fuera del MVP.
- Productos duplicados: revisado el contrato M2; el usuario aprobó conservar su rechazo con 400, sin agrupar ni sumar cantidades.
- Casos agregados por el usuario: pedido sin productos, producto de otra cooperativa, ausencia de escrituras parciales al rechazar y stock intacto después de crear. El pedido vacío está cubierto en unitarios e integración; los efectos persistidos y la pertenencia se verificaron en la integración real ejecutada por el usuario.
- Bordes adicionales implementados: máximos de entero PostgreSQL, 100/101 ítems, 16 KiB exactos y un byte por encima, campos privilegiados/desconocidos, formato de cuerpo, importe máximo y un centavo por encima, precio 0.10 + 0.20, JWT vencido/firmado con otra clave/emisor/audiencia/algoritmo y configuración inválida.

### Resultados iniciales comprobados por el usuario

| Ejecución | Tests | Archivos | Duración |
|---|---|---|---|
| `npm run test:unit` | **139/139 aprobados** | 8 | **2,25 s** |
| `npm test`, suite completa | **161/161 aprobados**, incluidos **22 de integración real** | 9 | **4,65 s** |

La ejecución completa muestra `Error interno al crear el pedido` en stderr durante el caso de rollback. **Es intencional**: un trigger de prueba hace fallar la inserción del segundo detalle; el test exige respuesta 500 genérica y comprueba que no persistan la cabecera ni el primer detalle. No es un test fallido ni un error de preparación de PostgreSQL.

Evidencias guardadas por el usuario e inspeccionadas por el agente:

| Evidencia | Qué muestra |
|---|---|
| [01-tests-unitarios.png](evidencias/modulo-4/01-tests-unitarios.png) | 139 tests, 8 archivos, 2,25 s |
| [02-postgresql-prueba.png](evidencias/modulo-4/02-postgresql-prueba.png) | Base `feria_andina_m4_test`, tablas y COMMIT del script exclusivo de test |
| [03-tests-integracion.png](evidencias/modulo-4/03-tests-integracion.png) | 161 tests, 22 de integración, 9 archivos, 4,65 s; stderr intencional del rollback |
| [04-cobertura.png](evidencias/modulo-4/04-cobertura.png) | Métricas completas y ubicaciones sin cubrir |

### Verificación final comprobada personalmente por el usuario

Después de R1, R2 y SEC-01, el usuario ejecutó la suite completa con cobertura: **166/166 tests**, **144 unitarios + 22 de integración real**, **11 archivos**, **7,65 s**. [09-cobertura-final.png](evidencias/modulo-4/09-cobertura-final.png) muestra la aprobación y el reporte. El mensaje `Error interno al crear el pedido` corresponde al test intencional de rollback, no a una falla de la suite.

El agente inspeccionó `api/coverage/coverage-summary.json` y `api/coverage/lcov.info`, los contrastó con la captura y actualizó el reporte portable. La ejecución y los tiempos se atribuyen al usuario, no a una nueva corrida del agente. Las aprobaciones de tipos, lint y build permanecen registradas en cada etapa.

### Verificaciones del agente y antecedentes de implementación

Entorno: Node 22.23.2, npm 10.8.2, TypeScript 5.9.3 y Vitest 5.1.2.

| Verificación | Resultado |
|---|---|
| Backend `npm run test:coverage:unit` | **139 tests, 8 archivos, aprobados**; incluye los 45 tests anteriores sin cambiar sus expectativas |
| Backend `npm run typecheck` | Aprobado; también comprueba el tipado de los tests de integración |
| Backend `npm run lint` | Aprobado |
| Backend `npm run build` | Aprobado |
| Frontend `npm test` | **21 tests, 4 archivos, aprobados** |
| Frontend `npm run typecheck` | Aprobado |
| Frontend `npm run lint` | Aprobado |
| Frontend `npm run build` | Aprobado |
| Backend `npm audit --json` tras instalar | **0 vulnerabilidades reportadas** |
| Integración y cobertura completa | El agente no las ejecutó; resultados posteriores del usuario registrados arriba y abajo |

Las aprobaciones de lint/build/frontend/audit de esta tabla corresponden a la implementación anterior, no se repitieron para esta edición documental. Como línea base del diagnóstico, el agente sí volvió a ejecutar **`npm run test:unit`: 139/139, 8 archivos, 2,16 s**, y **`npm run typecheck`: aprobado**, sin PostgreSQL. Este nuevo tiempo de 2,16 s no reemplaza el de 2,25 s de la evidencia del usuario.

El primer chequeo encontró dos errores de tipado en tests nuevos (tipo de configuración de entorno y argumento de Supertest); se corrigieron y las verificaciones posteriores pasaron. No son fallos de negocio observados contra PostgreSQL.

Los unitarios de autenticación simulan la búsqueda del usuario. Los tests previos del catálogo simulan el acceso a PostgreSQL. Estos resultados **no se presentan como integración real**. La suite de integración no contiene mocks: ejecuta JWT, middlewares, controlador, servicio, modelos y PostgreSQL.

### Cobertura final y lectura de caminos pendientes

El reporte portable se actualizó desde los archivos reales **`api/coverage/coverage-summary.json`** y **`api/coverage/lcov.info`**, generados por el usuario tras ambos refactors y SEC-01. Las métricas coinciden con [09-cobertura-final.png](evidencias/modulo-4/09-cobertura-final.png):

| Métrica | Cubierto / total | Porcentaje |
|---|---|---|
| Sentencias | 218 / 226 | **96,46 %** |
| Ramas | 137 / 142 | **96,47 %** |
| Funciones | 50 / 51 | **98,03 %** |
| Líneas | 206 / 211 | **97,63 %** |

Todas las líneas y funciones del servicio de pedidos se ejecutaron, pero permanece una guarda defensiva sin recorrer. El listener de SEC-01 también fue ejecutado por su test. Una línea ejecutada no demuestra que se hayan recorrido ambos resultados de su condición.

Quedan **cinco líneas y cinco ramas** sin cubrir, según LCOV:

| Archivo y ubicación actual | Camino pendiente | Motivo y alcance |
|---|---|---|
| `api/src/server.ts`, líneas 4–7 | Validación inicial, puerto, listen y callback de arranque | Supertest importa app, sin ejecutar el proceso de arranque de producción. Son cuatro líneas y la única función sin cubrir; las rutas sí se prueban. |
| `api/src/config/basedatos.ts`, línea 41 | `descartar = true` cuando también falla ROLLBACK | El test real hace fallar un INSERT, pero su rollback funciona. El test de SEC-01 cubre el evento del pool, no una segunda falla del driver durante ROLLBACK. |
| `api/src/config/entorno.ts`, línea 13 | Salida normal de validarBaseDatos con PGDATABASE válido | Se prueba ausencia de configuración. La integración configura la base pero importa app, no server, y no invoca esa validación de arranque. |
| `api/src/middlewares/error.middleware.ts`, línea 18 | Resultado 415 por codificación/charset rechazados por el parser | JSON malformado y tamaño excesivo están probados. El 415 por text/plain se genera antes, en exigirJsonPedido; no recorre esta rama. |
| `api/src/models/pedidos.model.ts`, líneas 28 y 40 | INSERT ... RETURNING sin filas | Dos guardas defensivas: el esquema devuelve fila cuando el INSERT tiene éxito. El trigger de prueba lanza una excepción, no devuelve un resultado vacío. |
| `api/src/services/pedidos.service.ts`, línea 18 | Producto ausente del Map en prepararLineasPedido tras validar existencia | Con IDs únicos validados y consulta por esos IDs en la misma instantánea, una petición válida no genera esa inconsistencia. R1 cambió la ubicación de la guarda, no su semántica. |

Las primeras dos filas explican las cinco líneas; las cuatro restantes, las cinco ramas (dos en el modelo). No se eliminaron guardas ni se ocultaron archivos para elevar porcentajes.

- Reporte portable **final completo**, por archivo, caminos pendientes y hashes de los archivos de origen: [reporte-cobertura-m4.json](reporte-cobertura-m4.json).
- HTML completo local: `api/coverage/index.html`; LCOV: `api/coverage/lcov.info`. Son artefactos ignorados; se conserva el resumen portable y la captura para la entrega.
- Antecedentes: cobertura unitaria inicial de 71,49 % de líneas, 70,27 % de sentencias, 87,32 % de ramas y 66,66 % de funciones; primera cobertura completa anterior a R1 de 97,58 % de líneas, 96,39 % de sentencias, 96,47 % de ramas y 97,91 % de funciones. No son la medición final actual.

### Integración real ejecutada por el usuario

Los 22 casos aprobados cubren 201, 400, 409, 401, 403 y 404; persistencia de precios históricos; total exacto; límite monetario; catálogo público; stock intacto; dos pedidos pendientes sobre las mismas unidades sin reserva; entidades inactivas; y rollback de cabecera y primer detalle tras un fallo real al insertar el segundo detalle.

El fallo de persistencia usa un trigger temporal exclusivamente en la base de test verificada, que se elimina en `finally`. Los huecos de secuencias de IDs después de un rollback no representan registros parciales y no se exige que los IDs sean consecutivos.

La suite completa falla si no se configura la base de prueba: no se sustituye PostgreSQL por mocks ni se omiten silenciosamente los casos. Ejecución manual segura en [postgresql-m4.md](postgresql-m4.md).

## Decisiones aprobadas e implementadas

1. Express recibe **POST /pedidos**; Vite transforma **/api/pedidos** igual que `/api/productos`.
2. Disponibilidad inicial validada contra una instantánea de PostgreSQL, sin bloqueos de inventario ni UPDATE de stock. **Un pedido pendiente no garantiza disponibilidad ni constituye una reserva.** Confirmación, revalidación y descuento transaccional siguen pendientes según M2.
3. Orden aprobado por el usuario: **autenticación → autorización del rol → validación del cuerpo → existencia → reglas de negocio**. Para este POST sustituye la precedencia original M2 que situaba la entrada antes de los permisos y la existencia antes del rol. Se documentó en [api-pedidos.md](api-pedidos.md).
4. Límites nuevos del incremento M4: 100 ítems, 16 KiB de JSON y total máximo 999.999.999.999,99. IDs/cantidades dentro de integer positivo PostgreSQL; JSON malformado 400, tamaño excedido 413, formato o codificación no admitidos 415.
5. Duplicados y campos adicionales/privilegiados: 400. Un producto de otra cooperativa: 409 según el contrato M2.
6. JWT HS256 verificado, con emisor, audiencia, `sub`, `iat` y `exp`; usuario habilitado y rol desde la base. Ningún rol se confía al cuerpo o al token. La clave debe ser base64 canónico de al menos 32 bytes y se configura solo en el entorno temporal. Sin login, registro ni contraseñas; no se agregó bcrypt porque este incremento no las procesa.
7. Precios históricos exclusivamente desde PostgreSQL. Cálculo en centavos con `bigint`; almacenamiento `numeric(12,2)`/`numeric(14,2)`. Serialización numérica al final, dentro del rango aprobado; no se usa el número JSON para calcular el total.
8. Un cliente PostgreSQL por transacción `REPEATABLE READ`, `COMMIT` al completar todas las escrituras, `ROLLBACK` ante fallo y liberación del cliente; se descarta si falla el rollback. SQL de dominio únicamente en modelos y siempre parametrizado.
9. Contrato estructurado de errores de pedidos; el catálogo conserva `{ error: string }`, sus consultas, precio numérico y productos con stock cero. Configuración JWT diferida para no exigirla al catálogo.
10. Dos bases nuevas con roles separados y migración explícita. No se altera `feria_andina_m3`. Protección de test por opt-in, variables exclusivas, base/host/rol exactos, identidad PostgreSQL efectiva, marcador y migración; limpieza sin CASCADE y ejecución en serie.

## Dependencias e incidencias de instalación

Se verificaron metadatos del registro y se resolvió un lockfile candidato en una carpeta temporal **antes de instalar**. La auditoría del candidato reportó cero vulnerabilidades. La comparación no encontró ninguna dependencia existente con versión cambiada ni eliminada. Se instalaron:

- `jose` **6.2.3** en producción; ESM y tipos incluidos. Se comprobaron firma y verificación reales bajo Node 22 mediante los unitarios.
- `@vitest/coverage-v8` **5.1.2** en desarrollo; peer Vitest exactamente 5.1.2. El peer de navegador es opcional y no se necesita para Node.
- Once paquetes transitivos adicionales requeridos por el proveedor; trece paquetes agregados en total. No se actualizaron las dependencias anteriores. Los scripts de instalación se deshabilitaron con `--ignore-scripts`.

Hubo un error TLS `UNABLE_TO_VERIFY_LEAF_SIGNATURE`. Se resolvió utilizando `NODE_OPTIONS=--use-system-ca` en los procesos npm autorizados, sin desactivar la validación TLS ni cambiar la configuración persistente. Un intento desde la raíz falló porque no hay package.json raíz; se completó la instalación desde `api`. La auditoría posterior de la resolución instalada volvió a reportar cero vulnerabilidades.

## Revisión humana asistida realizada

El usuario confirmó la revisión asistida de [pedidos.service.ts](../api/src/services/pedidos.service.ts), [basedatos.ts](../api/src/config/basedatos.ts), [pedidos.routes.ts](../api/src/routes/pedidos.routes.ts), [autenticacion.middleware.ts](../api/src/middlewares/autenticacion.middleware.ts) y los scripts SQL. Se decidió conservar las implementaciones. La preparación de PostgreSQL y la suite real se completaron después de esa revisión.

La confirmación se atribuye al usuario; no implica una revisión humana exhaustiva de todos los archivos ni reemplaza el code review del PR requerido en el tercer paso de M4. Identificar oportunidades de refactor no invalida la decisión de conservar el comportamiento revisado.

Posteriormente el usuario confirmó también la **revisión manual y validación correcta de R1**, commit `17563db`, evidencia `05-refactor-1.png`, y la **revisión humana de R2 y conservación del comportamiento**, commit `02d0c2c`, evidencia `06-refactor-2.png`. Sus resultados se registran en las secciones de cada refactor.

## Refactors

### Alcance y línea base del diagnóstico previo

Se analizó [pedidos.service.ts](../api/src/services/pedidos.service.ts), líneas 10–45, junto con sus modelos de cooperativas/productos/pedidos, el coordinador transaccional, las utilidades monetarias, la regla de stock, los tipos y los tests. Su consumidor directo es `registrarPedido` en `api/src/controllers/pedidos.controller.ts`, líneas 4–6; se expone a través de POST /pedidos. No se encontró otro consumidor de `crearPedido` en `api/src` o `api/tests`.

Las ubicaciones y propuestas de este diagnóstico corresponden a la versión inicial `d768c57`, antes de la extracción. El resultado aplicado se registra en la sección R1 más abajo.

Línea base: 161/161 tests y cobertura completa aportados por el usuario; el agente repitió únicamente los 139 unitarios y el typecheck, aprobados. No se repitió ni se simuló la integración en esta actualización.

Contratos a preservar: firma pública `crearPedido(entrada, consumidorId): Promise<Pedido>`, DTO completo, códigos y mensajes de error, orden de validaciones y del primer error por ítem, orden de los detalles, precios históricos y precisión monetaria. También deben mantenerse el mismo cliente y la misma transacción, todas las validaciones antes de insertar la cabecera y el stock sin modificaciones.

### Evaluación crítica: concentración de responsabilidades en crearPedido

La observación es **parcialmente correcta**. Es un servicio de caso de uso de unas 35 líneas de cuerpo: coordinar lecturas, reglas y escrituras dentro de una transacción es su responsabilidad legítima. No mezcla HTTP ni SQL, no rompe por sí mismo MVC y no justifica una reescritura ni repartir cada paso en un archivo nuevo.

Sí alterna entre coordinación de persistencia y detalles de validación por ítem, cálculo monetario y construcción de la respuesta. Esas tres zonas concretas permiten evaluar extracciones pequeñas. Son oportunidades de mantenibilidad, no tres bugs ni evidencia de que el código aprobado sea inseguro.

### Smell 1 · Validación por ítem embebida en la coordinación transaccional

- **Fragmento y ubicación:** líneas **20–30**: construcción de `porId`, `entrada.items.map`, búsqueda del producto, comprobaciones de cooperativa/actividad/stock y devolución de `{ item, precio }`.
- **Problema:** para seguir la secuencia general de creación hay que leer las reglas de cada línea dentro del callback. Un cambio futuro de una regla obliga a intervenir en el mismo bloque que coordina el caso de uso.
- **Refactor propuesto (R1):** extraer exactamente ese bloque a un helper privado y puro `prepararLineasPedido`, dentro del mismo archivo. Recibirá los ítems, los productos ya leídos y la cooperativa; devolverá las mismas líneas tipadas en el mismo orden. Las lecturas y las comprobaciones globales de existencia/actividad de cooperativa de las líneas 12–19 permanecerán donde están. Sin nuevas consultas, exportaciones públicas ni carpetas.
- **Riesgo: bajo a medio:** cambiar el orden del recorrido o de las guardas puede alterar el primer error observado. Deben conservarse también la guarda defensiva de producto ausente y su mensaje; no se eliminará por no estar cubierta. El helper no insertará registros ni manipulará stock.
- **Tests que protegen:** integración «404: recurso inexistente», «409: producto … cantidad … sin escrituras», «409: entidad inactiva», «201: cantidad exactamente igual al stock; dos pendientes no lo reservan» y el caso 201 de precios históricos. Los 19 unitarios de stock protegen la regla reutilizada, aunque no verifican directamente un helper que todavía no existe.
- **Límite actual de las aserciones:** la integración comprueba principalmente estados y ausencia de escrituras para los rechazos; no todos los mensajes ni el orden con varios ítems inválidos. Antes de extraer conviene agregar caracterización de códigos/mensajes de error, una petición con ítems 8→7 que preserve ese orden, y conflictos múltiples para fijar el primer error actual. Se propone para la aprobación de código; no se agregó ahora.

### Smell 2 · Construcción del DTO de cabecera mezclada con el cierre del caso de uso

- **Fragmento y ubicación:** líneas **39–43**: `return { ...pedido, total: aNumero(pedido.total), items, fecha_creacion: …toISOString(), fecha_actualizacion: …toISOString() }`.
- **Problema:** las decisiones de representación de números y fechas quedan incrustadas en la coordinación transaccional. Cambiar la representación de la respuesta obliga a leer ese flujo, aunque no cambie la persistencia.
- **Refactor propuesto (R2):** extraer solo este objeto de retorno a un helper privado y puro `construirRespuestaPedido`, dentro del mismo archivo, con argumentos estrictamente tipados a partir del resultado del modelo y del tipo de detalle existente. La inserción secuencial y la conversión de cada detalle de las líneas 34–38 permanecen intactas.
- **Riesgo: bajo:** perder un campo del spread, cambiar el formato UTC, el orden de `items` o la conversión monetaria. La llamada al helper debe quedar **dentro del callback de la transacción**, donde hoy se construye el objeto: moverla después del COMMIT cambiaría el comportamiento si una conversión falla.
- **Tests que protegen:** integración «201: persiste precios históricos, total exacto y mantiene stock», los casos de límite monetario y los 13 unitarios de importes. El caso de rollback protege la ausencia de escrituras parciales y debe seguir aprobando.
- **Límite actual de las aserciones:** el 201 no compara el DTO completo ni las fechas. Antes del refactor conviene caracterizar IDs, enlaces pedido–detalle, fechas ISO frente a los datos persistidos y campos completos de todos los detalles. Tener esas líneas cubiertas no significa que todos sus valores estén afirmados por un test.

### Smell 3 · Mezcla de niveles de abstracción en la expresión monetaria

- **Fragmento y ubicación:** líneas **31–32**: `lineas.reduce((suma, linea) => suma + aCentavos(linea.precio) * BigInt(linea.item.cantidad), 0n)` y `validarTotal(total)`.
- **Problema:** dentro de la coordinación del caso de uso aparecen juntos recorrido, conversión de precio, conversión de cantidad, multiplicación y acumulación. La unidad de `total` (centavos bigint) no está expresada en su nombre. Es un smell menor de legibilidad; no hay duplicación demostrada ni error de precisión.
- **Refactor propuesto:** extraer un helper puro privado `calcularTotalEnCentavos` para el reduce y usar un nombre que explicite la unidad. Mantener `validarTotal` inmediatamente después, sin sumar con number ni cambiar el momento de rechazo. No tocar las utilidades monetarias ni los modelos.
- **Riesgo: bajo:** introducir redondeo, alterar la conversión o dejar de multiplicar por cantidad. Una mera renombrada sería todavía menor, pero aportaría poco como refactor de la rúbrica.
- **Tests que protegen:** integración del total 0,30 con dos productos, total exactamente en el máximo y rechazo por encima; unitarios de importes sobre 0.10 + 0.20 y máximo + un centavo. El caso de máximo con cantidad 100 también protege la multiplicación.
- **Prioridad:** menor. La expresión es corta y ya delega conversión/validación en utilidades con nombres claros; extraerla ahora añade una función por solo dos líneas de coordinación. No la recomiendo entre los dos primeros cambios.

### Dos refactors recomendados, pequeños e independientes

| Orden | Cambio propuesto | Archivo previsto | Estado / commit |
|---|---|---|---|
| R1 | Extraer preparación y validación de líneas, bloque original 20–30 | `api/src/services/pedidos.service.ts` | **Validado por el usuario; commit `17563db`** |
| R2 | Extraer construcción del DTO de cabecera, bloque original 39–43 | `api/src/services/pedidos.service.ts` | **Revisado y validado por el usuario; commit `02d0c2c`** |

Los bloques son distintos y ninguno necesita al helper del otro. Cada cambio es revisable y reversible por separado; se conserva el archivo, las capas y la firma pública. No se propone cambiar el coordinador transaccional ni paralelizar los INSERT con Promise.all.

El diagnóstico propuso completar caracterizaciones y luego aplicar R1 y R2 por separado. En la etapa R1 el usuario autorizó solo esa extracción, conservando los tests existentes y reservándose la integración. Tras revisar R1, ejecutar la suite y realizar el commit `17563db`, autorizó R2 con la caracterización necesaria. Posteriormente confirmó la revisión, la integración y el commit `02d0c2c` de R2. Queda registrado un commit separado por refactor; el agente no realizó commits ni pushes.

### Cambios del diagnóstico previo

La etapa de diagnóstico modificó **solo documentación y reporte**: esta bitácora registró resultados, atribución, evidencia, lectura de cobertura y diagnóstico; `docs/reporte-cobertura-m4.json` se actualizó desde el reporte completo del usuario con los caminos sin cubrir. En esa etapa no se modificó código.

La base de integración real de ese diagnóstico fue la ejecución confirmada del usuario. La comparación antes/después de R1 y sus limitaciones se registran a continuación.

### R1 aplicado · Extraer prepararLineasPedido

**Alcance y línea base.** Rama verificada: `feat/modulo-4`. Commit inicial: **`d768c57`** (`d768c578ed754a5f09249b5350f29ed8753e8e15`, `feat: implementar pedidos y tests de integracion del modulo 4`). Antes de editar no había cambios en archivos versionados; los elementos locales `docs/cadena.md` y `feria-andina-catalogo/` se conservaron. Los 161 tests, incluidos 22 reales de PostgreSQL, son la línea base ejecutada anteriormente por el usuario, no una ejecución del agente sobre R1.

**Smell seleccionado y justificación.** El bloque de validación/preparación por ítem estaba embebido en la coordinación de la transacción. Extraerlo permite leer `crearPedido` como secuencia de lecturas, comprobaciones globales, preparación de líneas, total y persistencia, sin cambiar reglas ni repartir el servicio entre archivos.

**Cambios realizados.** En `api/src/services/pedidos.service.ts` se agregó la función privada, síncrona y pura `prepararLineasPedido`, sin exportarla. Recibe `ItemNuevoPedido[]`, `ProductoPedido[]` y el ID de la cooperativa; devuelve `{ item: ItemNuevoPedido; precio: string }[]`. Se reutilizaron tipos existentes mediante imports de tipo. La función conserva el Map y el recorrido original de ítems. El bloque anterior se sustituyó por una llamada, después de las comprobaciones de existencia y actividad de la cooperativa y **dentro del mismo callback transaccional**.

Se preservaron, en este orden, la guarda de producto ausente con su mensaje original, la pertenencia a la cooperativa, la actividad del producto y `validarDisponibilidad`. Se conserva el orden de entrada, las referencias a los ítems y el precio leído de la misma instantánea. No se agregan lecturas ni escrituras y no se modifica inventario. El cálculo monetario, los INSERT secuenciales, el DTO de salida y los límites de la transacción permanecen iguales. No se aplicó R2.

**Verificaciones reales del agente.** Se ejecutaron los siguientes comandos dentro de `api`, antes y después de la extracción:

| Verificación | Antes de R1 | Después de R1 |
|---|---|---|
| `npm run test:unit` | **139/139**, 8 archivos, **3,73 s** | **139/139**, 8 archivos, **2,27 s** |
| `npm run typecheck` | Aprobado | Aprobado |
| `npm run lint` | Aprobado | Aprobado |
| `npm run build` | No repetido en esta línea base; aprobación previa registrada | Aprobado |
| Tests existentes | Sin cambios previos | `git diff --exit-code -- api/tests`: sin cambios |
| Whitespace del diff | Sin cambios versionados previos | `git diff --check`: aprobado |

La variación de duración de los tests no se interpreta como una mejora de rendimiento: se trata de dos ejecuciones distintas de la suite.

**Revisión del diff.** La comparación con `d768c57` confirmó que el cuerpo extraído es idéntico al original salvo la sustitución de referencias por parámetros, la sangría y el retorno directo del map. También se comparó el resto de `crearPedido`: la única sustitución fue el bloque por la llamada al helper. Los cambios de imports son únicamente de tipos. No se encontraron cambios en condiciones, orden, códigos HTTP, mensajes ni operaciones transaccionales. Esta comprobación estática y los unitarios no sustituyen la integración real posterior.

**Validación posterior de R1 realizada por el usuario.** El primer refactor fue revisado manualmente y validado correctamente. Resultado: **161/161 tests aprobados**, incluidos **22 de integración real con PostgreSQL**, **9 archivos**, **3,89 s**. Evidencia: [05-refactor-1.png](evidencias/modulo-4/05-refactor-1.png), guardada por el usuario e inspeccionada por el agente. El stderr del caso de rollback sigue siendo intencional. La integración no fue repetida por el agente.

**Commit de R1:** `17563db` (`17563db9a76cd0aeaeecbdd6ab5c972507832f50`, `refactor: extraer preparacion de lineas del pedido`), verificado al iniciar R2. Los pendientes de commit e integración de R1 quedan resueltos por las acciones y la confirmación del usuario; el agente no hizo commits ni pushes. No se informó ni regeneró cobertura posterior a R1.

Archivos modificados por R1: `api/src/services/pedidos.service.ts` y `docs/bitacora-m4.md`. Sin cambios en tests, configuración, dependencias, scripts SQL o archivos `.env`.

### R2 aplicado · Extraer construirRespuestaPedido

**Alcance y línea base.** Rama verificada: `feat/modulo-4`, HEAD `17563db`, sin cambios versionados previos. El consumidor público sigue siendo `registrarPedido`; la firma de `crearPedido` y sus tipos de entrada/salida no cambian. Se analizaron el servicio, los tipos, los modelos, las utilidades monetarias, el coordinador de la transacción y las aserciones de los tests existentes. La base de integración corresponde a la ejecución de R1 realizada por el usuario (161/161, 22 reales); no es un resultado posterior a R2.

**Smell y justificación.** La construcción del DTO de cabecera y las conversiones de total y fechas estaban embebidas al final de la coordinación transaccional. Una función privada y pura deja explícita esa etapa sin cambiar las decisiones de formato, las reglas de negocio ni el momento de ejecución.

**Caracterización agregada antes de modificar el servicio.** El caso 201 de integración existente afirmaba consumidor, cooperativa, estado, total y parte de los detalles, pero no comparaba el DTO completo ni ambas fechas. Se agregó `api/tests/pedidos.service.test.ts` con **cuatro casos unitarios**, sin alterar las expectativas ni el contenido de tests anteriores:

- Igualdad estricta de la respuesta completa: IDs de cabecera/detalles, consumidor, cooperativa, estado, cantidades, total y precios unitarios numéricos, todas las claves y orden de detalles con una entrada 18→12 frente a productos leídos en orden 12→18.
- Ambas fechas convertidas a ISO UTC, conservando milisegundos y valores distintos; una fecha de entrada usa un offset -03:00 para fijar la normalización.
- Total y precios unitarios cero conservados como números.
- Dos casos parametrizados (uno por cada fecha inválida) comprueban que el error de formateo se propague **antes de salir del callback transaccional**.

El primer punto y las fechas se comprueban en un mismo caso; junto con cero y los dos casos parametrizados suman cuatro. El test simula modelos y la ejecución del callback, con un cliente tipado nunca conectado; no ejecuta SQL ni prueba COMMIT/ROLLBACK reales. Tampoco simula `crearPedido` ni la función que se extrae. Así se puede ejecutar la caracterización sobre la implementación original de `17563db` antes de R2, sin tocar bases. El estado de Git confirmó que el servicio seguía intacto al aprobar esa caracterización.

**Cambios realizados.** Se agregó dentro de `api/src/services/pedidos.service.ts` la función privada síncrona `construirRespuestaPedido`. Recibe la cabecera tipada con `Awaited<ReturnType<typeof insertarPedido>>` y los detalles con `DetallePedido[]`, y devuelve `Pedido`. Se reutilizan tipos existentes, sin exportar el tipo privado del modelo ni agregar tipos laxos. El cuerpo del helper conserva literalmente el objeto anterior: spread de `pedido`, conversión `aNumero(pedido.total)`, mismos `items` y `toISOString()` para cada fecha.

El retorno original se sustituyó por `construirRespuestaPedido(pedido, items)` **dentro del callback de `enTransaccion`, después de insertar todos los detalles y antes de que el coordinador pueda ejecutar COMMIT**. La conversión monetaria de cada detalle permanece en el bucle anterior. `prepararLineasPedido` de R1, consultas, INSERT, validaciones, errores y cálculos no se modificaron. No se hicieron otros refactors.

**Verificaciones reales del agente.**

| Etapa | Unitarios | Typecheck | Lint | Build |
|---|---|---|---|---|
| HEAD `17563db`, antes de agregar caracterización | **139/139**, 8 archivos, **2,01 s** | Aprobado | No repetido en esa etapa | No repetido en esa etapa |
| Caracterización agregada, servicio todavía sin modificar | **143/143**, 9 archivos, **3,32 s** | Aprobado | Aprobado | No ejecutado en esa etapa |
| R2 aplicado, mismos tests y expectativas | **143/143**, 9 archivos, **2,71 s** | Aprobado | Aprobado | Aprobado |

Los tiempos son resultados de ejecuciones distintas y no se interpretan como mejora de rendimiento. Los cuatro casos nuevos pasaron antes y después del refactor. Los 139 tests anteriores se conservaron sin cambios.

**Revisión del diff.** Se comparó con `17563db`: el objeto extraído es idéntico salvo sangría; el resto de `crearPedido` solo sustituye ese objeto por la llamada al helper. El cuerpo de R1 se comparó y sigue intacto. `git diff --check` no encontró errores de whitespace. La caracterización protege campos, tipos de importes, fechas, orden y propagación de errores dentro del callback; la integración real posterior fue ejecutada por el usuario, como se registra a continuación.

**Archivos de R2:** modificado `api/src/services/pedidos.service.ts`, creado `api/tests/pedidos.service.test.ts` y actualizada esta bitácora. Sin cambios en tests existentes, dependencias, configuración, scripts SQL, bases o archivos `.env`. El reporte portable y la cobertura anterior permanecen históricos, sin regenerar.

**Validación posterior de R2 realizada por el usuario.** Revisión humana del código y conservación del comportamiento confirmadas. Resultado comprobado: **165/165 tests aprobados**, **143 unitarios y 22 de integración real con PostgreSQL**, **10 archivos**, duración **4 segundos**. Evidencia: [06-refactor-2.png](evidencias/modulo-4/06-refactor-2.png), guardada por el usuario e inspeccionada por el agente. El error interno del caso de rollback sigue siendo intencional. Estos valores sustituyen el conteo esperado de la etapa anterior.

**Commit de R2:** `02d0c2c` (`02d0c2c40a172792546f17d7267c3f34ec7273c2`, `refactor: extraer construccion de respuesta del pedido`), verificado en HEAD al iniciar la auditoría. La integración y el segundo commit quedan registrados como completados por el usuario; no se repitió la integración ni se realizaron commits por parte del agente. La cobertura histórica anterior no se presenta como una medición nueva de R2.

## Code review

### Alcance y reconstrucción del PR original

PR revisado: [#2 · módulo 3](https://github.com/teseiramartin/feria-andina/pull/2). Actividad individual: revisión de una implementación propia de un módulo anterior. **Veredictos humanos y observación adicional del desarrollador mediante revisión humana asistida registrados abajo.** No se publicaron comentarios en GitHub.

La herramienta web no pudo acceder al PR. Se reconstruyó su diff mediante el historial local, sin checkout, fetch ni cambios de rama:

- Base: `7889c4e0f048d5a6380a3de37883a69fe05bdfbc` (merge de M2).
- Cabeza: `bcfabc2cbdcf8d3dc40898d635fb5490d0e04810` (catálogo M3).
- Merge: `0676319d96a3d4bcbc8829f108ca468296c61b12`, cuyos padres son esa base y esa cabeza.
- `git merge-base 7889c4e bcfabc2` devolvió la base; el rango contiene un commit de implementación.
- Se revisó el conjunto de cambios `git diff 7889c4e...bcfabc2` y los archivos originales con `git show bcfabc2:ruta`. Los módulos fuente/tests del catálogo fueron incorporados en ese diff; no se atribuyeron a M3 JWT, pedidos o refactors de M4.
- `git diff --quiet bcfabc2 0676319` devolvió 0: el árbol del merge coincide con la cabeza revisada. El diff original comprende 53 archivos, incluidos lockfiles, documentación y evidencias.

Se consultaron `AGENTS.md` y `.github/copilot-instructions.md`. La arquitectura del diff respeta rutas → validación → controlador → servicio → modelos; en React las peticiones están en servicios y el estado compartido en Redux. La consulta SQL está parametrizada y ordena por nombre e ID; conserva precio con stock cero. La cancelación y el requestId protegen frente a respuestas anteriores. Los tests cubren entradas inválidas, respuestas vacías, 404/500, navegación y errores. No se encontró una inyección SQL o acceso indebido por el hecho de que el catálogo sea público: es el contrato aprobado.

### CR-01 · Error de conexión inactiva sin manejador en el pool

- **Ubicación original:** `api/src/config/basedatos.ts`, líneas **5–9**, [fuente en la cabeza del PR](https://github.com/teseiramartin/feria-andina/blob/bcfabc2cbdcf8d3dc40898d635fb5490d0e04810/api/src/config/basedatos.ts#L5-L9).
- **Fragmento:** `const pool = new Pool({ … connectionTimeoutMillis: 3000 });`, sin listener `pool.on('error', …)` en el archivo.
- **Problema:** los errores de clientes inactivos se emiten fuera de una petición. El middleware HTTP no los captura; un evento error sin listener puede terminar el proceso.
- **Severidad:** **media / P2, defecto real de disponibilidad**, recomendable corregir antes de desplegar. Requiere una conexión inactiva y un fallo de red/backend; no se demostró un ataque HTTP autónomo.
- **Justificación/evidencia:** ausencia en el diff original y en HEAD `02d0c2c` antes del fix, documentación oficial de pg y comprobación aislada detallada en SEC-01. El test M3 de error en query simula una Promise rechazada y no cubre este canal de error. La corrección actual y su regresión RED/GREEN se registran en Seguridad; no cambian retrospectivamente el diff original revisado.
- **Mejora propuesta:** listener del pool con registro genérico sanitizado y test del evento, sin globalizar un uncaughtException handler. Es la misma corrección pequeña propuesta en Seguridad, no dos vulnerabilidades diferentes.

### CR-02 · Regreso A→B→A restaura una página anterior de A

- **Ubicación original:** `web/src/pages/productos/Catalogo.tsx`, líneas **14–16**; falta el regreso a A en `web/tests/Catalogo.test.tsx`, líneas **108–121**. [Fuente original](https://github.com/teseiramartin/feria-andina/blob/bcfabc2cbdcf8d3dc40898d635fb5490d0e04810/web/src/pages/productos/Catalogo.tsx#L14-L16).
- **Fragmento:** `paginacion.cooperativaId === cooperativaId ? paginacion.pagina : 1`.
- **Problema:** visitar A en página 2, cambiar a B sin paginar y volver a A conserva el estado local `{ cooperativaId: A, pagina: 2 }`, por lo que vuelve a página 2. Contradice el comentario «siempre empieza en página 1» si se entiende que cada cambio reinicia la página.
- **Severidad:** **media / P2, error funcional condicionado a reutilizar la misma instancia con otra cooperativa**. Es una limitación ya conocida y aceptada en M3, no un descubrimiento nuevo ni un bloqueo del flujo actual que monta solo cooperativa 1.
- **Justificación/evidencia:** evaluación de la expresión original con ese estado y props A/B/A produjo páginas **[2, 1, 2]**. Es una simulación del estado derivado, no una nueva prueba de UI. El test existente comprueba A→B, pero no B→A.
- **Mejora propuesta:** cuando se incorpore selección de cooperativa, asegurar el reinicio de estado (por ejemplo, una instancia del catálogo identificada por cooperativa desde el padre) y agregar el caso A→B→A. Si se desea recordar páginas, documentar esa regla y corregir el comentario en vez de cambiarla silenciosamente.

### CR-03 · La suite HTTP no verifica realmente la ejecución del SQL

- **Ubicación original:** `api/tests/productos.routes.test.ts`, línea **5** y **35–48**. [Fuente original](https://github.com/teseiramartin/feria-andina/blob/bcfabc2cbdcf8d3dc40898d635fb5490d0e04810/api/tests/productos.routes.test.ts#L35-L48).
- **Fragmentos:** `vi.mock('../src/config/basedatos.js', …)` y aserciones como `expect(sql).toMatch(/ORDER BY nombre ASC, id ASC/)`.
- **Problema de suficiencia:** verifica el flujo HTTP y la forma de la consulta, pero la base simulada devuelve las filas preparadas; no ejecuta LIMIT/OFFSET ni comprueba orden real, tipos SQL o restricciones. Las regex también acoplan parte del test a la escritura concreta del SQL.
- **Severidad:** **baja / P3, mejora opcional de automatización**, no prueba de que el catálogo sea incorrecto. M3 sí cuenta con evidencias de integración manual ejecutada por el usuario; no se omiten ni se confunden con CI.
- **Justificación:** una expresión SQL aceptada por el matcher puede tener problemas de ejecución y una reescritura equivalente puede fallar por forma. El límite de esta suite está declarado por su propio mock.
- **Mejora propuesta:** conservar sus pruebas rápidas y complementar con PostgreSQL independiente, 21/25 productos, nombres repetidos para desempate por ID y páginas vacías. La integración de M4 agrega una comprobación real básica de catálogo, pero no sustituye todos esos escenarios de paginación.

### CR-04 · OFFSET profundo: costo que debe medirse al crecer el catálogo

- **Ubicación original:** `api/src/models/productos.model.ts`, líneas **11–16**, y `api/src/middlewares/validacionCatalogo.middleware.ts`, línea **28**. [Consulta original](https://github.com/teseiramartin/feria-andina/blob/bcfabc2cbdcf8d3dc40898d635fb5490d0e04810/api/src/models/productos.model.ts#L11-L16).
- **Fragmentos:** `LIMIT $2 OFFSET $3` y `(pagina - 1) * PRODUCTOS_POR_PAGINA`; la validación limita la aritmética segura, no la profundidad operativa.
- **Problema potencial:** el servidor debe calcular también las filas que omite. Un catálogo grande y páginas profundas pueden consumir trabajo aunque el resultado tenga como máximo veinte filas.
- **Severidad:** **baja / P3, sugerencia de rendimiento condicionada al volumen**. No se midió lentitud, no se afirmó que falte un índice en la base manual ni se demostró un ataque de agotamiento con los datos actuales de M3.
- **Justificación:** comportamiento documentado de [LIMIT/OFFSET en PostgreSQL 16](https://www.postgresql.org/docs/16/queries-limit.html). El orden determinista actual es correcto.
- **Mejora propuesta:** medir con EXPLAIN en un entorno autorizado y datos representativos; verificar un índice por cooperativa/nombre/ID. Si la profundidad lo requiere, evaluar cursor o un límite operativo acordado. No modificar ahora contrato, esquema ni paginación por esta hipótesis.

### Veredictos humanos registrados

| Comentario de la IA | Veredicto del usuario (🟢/🟡/🔴) | Motivo del usuario |
|---|---|---|
| CR-01 · Error del pool sin manejar | 🟢 Verde · aceptado | Riesgo real de caída del proceso ante errores no manejados del pool. |
| CR-02 · A→B→A y página anterior | 🟡 Amarillo · parcialmente aceptado | Depende del comportamiento funcional esperado al cambiar de cooperativa. |
| CR-03 · SQL simulado en tests HTTP | 🟢 Verde · aceptado | Los mocks no verifican el comportamiento real de las consultas SQL. |
| CR-04 · Costo de OFFSET profundo | 🟡 Amarillo · riesgo potencial válido | No existe evidencia de un problema de rendimiento actual. |

- **Observación adicional del desarrollador, identificada mediante revisión humana asistida y aceptada:** en el archivo original `web/src/components/common/TarjetaProducto.tsx`, **línea 20**, la condición `producto.stock === 0` no contempla valores negativos. Ante una inconsistencia de datos, podría mostrar «Stock disponible: -5». Se propone `producto.stock <= 0` como mejora defensiva de presentación.
- **Clasificación:** severidad baja, mejora opcional de robustez. No es un bug comprobado del flujo normal ni sustituye las validaciones del backend y la base de datos. No figuraba en el diagnóstico original de Codex; el desarrollador la revisó y aceptó en la revisión humana asistida. **No se implementó**, por instrucción expresa.
- Ubicación verificada en la cabeza original `bcfabc2`: [TarjetaProducto.tsx, línea 20](https://github.com/teseiramartin/feria-andina/blob/bcfabc2cbdcf8d3dc40898d635fb5490d0e04810/web/src/components/common/TarjetaProducto.tsx#L20).
- Los veredictos y motivos anteriores fueron proporcionados por el usuario. Se autorizó corregir únicamente SEC-01, asociado a CR-01. CR-02, CR-03 y CR-04 no se modificaron en esta etapa.

## Seguridad

### Alcance, dependencias y secretos

Estado de la **auditoría previa al fix**: `feat/modulo-4`, HEAD **`02d0c2c40a172792546f17d7267c3f34ec7273c2`**, 4 de diciembre de 2026. Esa etapa fue un diagnóstico estático y comprobaciones aisladas sin modificar código/tests ni conectarse a PostgreSQL. Se consultaron las instrucciones y la [lista oficial OWASP Top 10:2025](https://top10.owasp.org/2025/). No se infiere que todas las categorías tengan necesariamente un fallo en este proyecto. Sus resultados de npm audit, búsqueda de secretos y análisis OWASP se conservan a continuación; no se repitieron ni se atribuyen a una ejecución nueva durante RED/GREEN.

Se ejecutó **`npm audit --json`** en `api` y `web`, sin fix ni instalaciones, con los certificados del sistema (`NODE_OPTIONS=--use-system-ca`) y validación TLS activa:

| Proyecto | Resultado de la auditoría previa | Dependencias informadas por npm | Salida |
|---|---|---|---|
| api | **0 vulnerabilidades reportadas** | 281 | Código 0 |
| web | **0 vulnerabilidades reportadas** | 310 | Código 0 |

Son resultados de la auditoría anterior al fix, distintos de los registros históricos de instalación. Se registran de nuevo por pedido del usuario, sin volver a ejecutar npm audit ni cambiar dependencias. Cero avisos de npm no descarta fallos de aplicación como SEC-01.

**Búsqueda de secretos:** revisión local de los **125 archivos versionados** y **15 commits alcanzables desde todas las referencias locales**, incluyendo metadatos/mensajes. Se examinaron **125 blobs históricos únicos: 109 de texto y 16 imágenes PNG**; el árbol actual contiene también 109 archivos de texto y 16 PNG. Se usaron patrones para claves privadas, tokens de proveedores, JWT literales, URLs con usuario/contraseña y asignaciones literales de claves/contraseñas. Las salidas solo contienen ruta, línea, categoría y clasificación, nunca valores.

- **No se detectaron secretos reales por esos patrones.** La búsqueda ampliada identificó un único dato sintético de test en `api/tests/basePrueba.test.ts:7`, tanto en el árbol actual como en el historial; no es una credencial operativa. Su valor no se transcribe.
- **No hay rutas `.env` ni `.env.*` versionadas en el árbol o historial alcanzable revisado.** Se comprobaron nombres sin abrir archivos `.env`; no se leyeron archivos locales excluidos ni se imprimieron variables del proceso.
- Se inspeccionaron visualmente las capturas versionadas (las de M4 también fueron revisadas en sus etapas correspondientes). No se identificaron contraseñas o tokens legibles; los campos de contraseña visibles están enmascarados. Los avisos npm de capturas antiguas de M1 no son resultados de la auditoría actual.
- Límites: búsqueda por patrones y revisión visual, sin scanner instalado, OCR exhaustivo, análisis de esteganografía o garantía sobre secretos con formatos desconocidos. No comprende objetos Git inalcanzables, reflogs, estados remotos no disponibles localmente ni servicios externos. No se afirma que un escaneo pueda demostrar ausencia absoluta de secretos.
- Se preservaron los elementos locales ajenos `docs/cadena.md` y `feria-andina-catalogo/`; no formaron parte del escaneo de archivos versionados ni se editaron.

### Endpoints y evaluación OWASP de la auditoría previa al fix

Solo están implementados **GET /productos** y **POST /pedidos** en Express; `/api` es el prefijo del proxy. GET/PATCH de pedidos siguen siendo diseño, por lo que no se les atribuye un control de acceso que aún no existe.

| OWASP 2025 | Evidencia revisada y diagnóstico |
|---|---|
| **A01 · Broken Access Control** | Catálogo público por decisión aprobada, no un bypass. POST exige JWT y rol consumidor antes del cuerpo (`pedidos.routes.ts:8–11`); la identidad deriva del sub verificado y el usuario habilitado/rol se consultan en BD (`autenticacion.middleware.ts:18–29`, `usuarios.model.ts:4–8`, `autorizacion.middleware.ts:4–8`). El cuerpo no puede asignar consumidor, rol o estado. La cooperativa del producto se verifica (`pedidos.service.ts:19–23`). No se comprobó escalamiento ni acceso a pedidos ajenos en las rutas existentes. La relación usuario–cooperativa para confirmar sigue fuera del incremento, sin endpoint que la use. |
| **A02 · Security Misconfiguration** | Express desactiva x-powered-by; bind local en `server.ts:6`; parser JSON solo en POST, 16 KiB, sin compresión, sin CORS permisivo agregado. Los errores no entregan SQL/trazas. No se inspeccionó un despliegue público, reverse proxy o configuración TLS de producción; no se los declara seguros ni vulnerables por su ausencia en este ejercicio local. |
| **A03 · Software Supply Chain Failures** | Ambos npm audit actuales reportan 0; versiones y lockfiles fijados. No se aplicó audit fix ni se cambiaron paquetes. El resultado no equivale a ausencia de vulnerabilidades desconocidas. |
| **A04 · Cryptographic Failures** | JWT HS256 con clave externa base64 de al menos 32 bytes; no hay secreto por defecto (`config/autenticacion.ts:1–14`). No existen login ni contraseñas almacenadas: la falta de bcrypt en este incremento no demuestra un fallo de hashing. La calidad/rotación de las claves operativas no se verificó accediendo a sus valores. |
| **A05 · Injection** | IDs/cantidades validados, campos adicionales rechazados y consultas con parámetros: `WHERE id = $1`, `ANY($1::integer[])`, INSERT con placeholders. No se detectó concatenación de entrada en SQL de dominio. React presenta texto, sin dangerouslySetInnerHTML en las pantallas revisadas. |
| **A06 · Insecure Design** | Stock sin reserva y revalidación futura al confirmar son decisiones aprobadas, no una venta duplicada demostrada. Límite de 100 ítems y máximo monetario están implementados. Cuotas, rate limiting y tiempos máximos de query son endurecimiento a evaluar si se expone públicamente; no se realizó carga ni se declara probado un ataque de agotamiento. |
| **A07 · Authentication Failures** | Firma y algoritmo permitidos, emisor, audiencia y claims sub/exp/iat; usuario existente y habilitado. Hay tests de token inválido, vencido, otra firma/algoritmo/emisor/audiencia, rol y precedencia. No se encontró bypass en la lectura del código; no se probaron credenciales reales ni un emisor externo. |
| **A08 · Software or Data Integrity Failures** | Precios desde BD, cálculos bigint y persistencia histórica; el cliente no fija total o precio. Campos del modelo/DTO están enumerados y caracterizados. No se revisaron mecanismos de despliegue/actualización externos al repositorio para afirmar más. |
| **A09 · Security Logging and Alerting Failures** | Logs genéricos evitan exponer datos del driver. No hay trazabilidad/alertas de rechazos de autenticación o abuso en el incremento; mejora de observabilidad a evaluar, no una intrusión demostrada. La corrección propuesta para SEC-01 también debe registrar sin volcar error, cliente o configuración. |
| **A10 · Mishandling of Exceptional Conditions** | La auditoría comprobó transacciones con un cliente, rollback y release (`basedatos.ts:24–40` antes del fix) y la prueba real de rollback aportada por el usuario. Detectó SEC-01: los errores de cliente inactivo quedaban sin listener. El listener ahora agregado y su test RED/GREEN se documentan abajo, sin cambiar la semántica transaccional. |

### SEC-01 · Excepción de un cliente PostgreSQL inactivo puede terminar el proceso

- **Estado:** corrección mínima aplicada y regresión RED/GREEN comprobada con el mismo test. El usuario completó integración real y cobertura final: **166/166 aprobados**, evidencia `09-cobertura-final.png`. El commit/publicación del fix y el cierre siguen pendientes; no hubo commit ni push del agente.
- **Categoría propuesta:** **A10:2025 · Mishandling of Exceptional Conditions**, asociada a **CWE-248 (Uncaught Exception)**. [Fuente OWASP oficial](https://top10.owasp.org/2025/A10_2025-Mishandling_of_Exceptional_Conditions/).
- **Archivo/líneas:** defecto original en `api/src/config/basedatos.ts:5–9`, sin listener de `error`. La corrección agrega el listener en las líneas 12–14, inmediatamente después de crear el pool. CR-01 describe el mismo defecto en la versión original M3.
- **Condiciones:** al menos una conexión ya abierta y devuelta al pool permanece inactiva; el backend PostgreSQL cae, termina esa sesión o se interrumpe la red, y pg emite el evento. `connectionTimeoutMillis` regula adquirir/conectar, no captura este evento de fondo.
- **Impacto y prioridad:** **media / P2, disponibilidad**. Antes del fix, al no haber listener ni manejador global en el arranque, el evento podía convertirse en una excepción no capturada que terminara Node y dejara indisponibles catálogo y pedidos. No se demostró que un cliente HTTP sin privilegios pudiera provocar por sí solo el fallo de red/backend; no se afirma compromiso de datos ni bypass de autorización.
- **Causa:** Express y el catch de `enTransaccion` reciben errores de operaciones en curso, no el evento posterior de un cliente inactivo. La [documentación oficial del Pool de pg](https://node-postgres.com/apis/pool#error) especifica ese evento y advierte del error no capturado si no se registra un listener.
- **Evidencia de diagnóstico previa al fix:** se cargó el texto de `basedatos.ts` y `entorno.ts` de la versión auditada `02d0c2c` con TypeScript/VM en un proceso aislado de Node, capturando la instancia de una subclase del **Pool real instalado de pg**. No se invocaron connect/query ni se escribió un archivo. Resultado sanitizado: **`listeners_error = 0`, `evento_error_lanza_sin_handler = true`, `conexiones_abiertas = 0`** al emitir el evento documentado con un error sintético. El try externo de la comprobación capturó la excepción para no terminar ese proceso de diagnóstico. No es una medición del código ya corregido.
- **Límite de la reproducción:** demuestra el canal de excepción sin manejar en la configuración real, apoyado por el comportamiento documentado del driver. No se reinició PostgreSQL, cortó una red ni provocó la caída de un servidor real. Se inyectó un evento de fallo de infraestructura para observar una debilidad existente; no se agregó una falla artificial al código del producto.

**Corrección aplicada:** inmediatamente después de crear el pool se agregó `pool.on('error', () => { console.error('Error interno en una conexión inactiva de PostgreSQL'); });`, con un comentario sobre el origen del evento fuera de las peticiones HTTP. Son cinco líneas añadidas contando comentario y separación. El callback no utiliza ni imprime argumentos del evento, stack, cliente, opciones o credenciales. No se agregó un handler global de uncaughtException, no se reintentan transacciones y no cambian contratos HTTP. pg ya retira el cliente fallido: no se lo libera nuevamente en el listener.

**Test de regresión implementado antes del fix:** [api/tests/basedatos.test.ts](../api/tests/basedatos.test.ts). Captura mediante una subclase la instancia del **Pool real de pg** que crea el módulo de configuración; no reemplaza su EventEmitter, no llama a connect/query y comprueba `totalCount === 0` antes y después. Emite el evento con un Error de detalle únicamente sintético, exige que no lance y compara todas las llamadas a console.error con un único argumento: el mensaje constante. De esta forma también falla si se agrega el Error, un cliente u otros detalles al log. Al terminar cierra el pool vacío.

**Secuencia real RED → fix → GREEN:**

1. Se creó el test con el código productivo aún intacto, comprobado con `git diff --exit-code -- api/src/config/basedatos.ts`.
2. **RED:** `npm run test:unit -- tests/basedatos.test.ts --reporter=verbose` terminó con **código 1**, **1 test fallido / 1 archivo**, duración **668 ms**. Falló en `expect(() => pool.emit('error', errorSintetico)).not.toThrow()` porque se propagó la excepción del evento, no por compilación, conexión o dependencias. Mensaje real de la aserción: `expected [Function] to not throw an error but … was thrown`.
3. Se añadió únicamente el listener al código productivo.
4. **GREEN:** el mismo comando y el mismo archivo de test terminaron con **código 0**, **1 test aprobado / 1 archivo**, duración **1,32 s**. Se verificaron la captura del evento, ausencia de propagación y log constante sin argumentos adicionales.

Salidas reales completas, capturadas durante cada ejecución sin sustituirlas por un resumen:

- [07-sec-01-red.txt](evidencias/modulo-4/07-sec-01-red.txt): comando, hash, stdout/stderr y salida 1.
- [08-sec-01-green.txt](evidencias/modulo-4/08-sec-01-green.txt): mismo comando, hash, stdout/stderr y salida 0.

SHA-256 del test, idéntico en RED, GREEN y la comprobación posterior: **`AFEAFF5C039D7EF4A0212ABB1795D4625C10B48B6341538ACE02D079601F97B0`**. No se cambiaron expectativas ni el archivo entre ambas ejecuciones. Las salidas solo incluyen el detalle sintético de la prueba, no valores sensibles reales.

No se identificaron otras vulnerabilidades de aplicación comprobadas en el alcance de la auditoría. Las medidas de endurecimiento y escenarios no medidos permanecen separados del hallazgo. SEC-01 ya cuenta con corrección y test que falló antes y pasó después; eso no demuestra un ataque HTTP remoto ni una prueba real de caída/reconexión del backend. No se reinició ni modificó PostgreSQL para estas verificaciones.

### Verificaciones posteriores a SEC-01

Resultados reales del agente, después de GREEN:

| Verificación | api | web |
|---|---|---|
| Tests sin PostgreSQL | `npm run test:unit`: **144/144**, **10 archivos**, **4,62 s** | `npm test`: **21/21**, **4 archivos**, **24,85 s** |
| `npm run typecheck` | Aprobado | Aprobado |
| `npm run lint` | Aprobado | Aprobado |
| `npm run build` | Aprobado | Aprobado |

El nuevo test agrega un caso a los 143 unitarios existentes; no se cambiaron sus expectativas ni ningún test de integración. El código productivo solo agrega el listener; no se modifican consultar, cerrarBaseDatos ni enTransaccion. La comprobación del diff no encontró cambios funcionales fuera del manejo de este evento y `git diff --check` pasó.

La integración real y cobertura finales **no fueron ejecutadas por el agente**: las completó personalmente el usuario, con **166/166 tests en 11 archivos**, **144 unitarios + 22 de integración real**, **7,65 s**, según [09-cobertura-final.png](evidencias/modulo-4/09-cobertura-final.png). El conteo que era una proyección al aplicar SEC-01 quedó confirmado. Este cierre actualiza el reporte portable desde esos archivos reales, sin inventar una nueva medición.

### Alcance de la corrección y próximos pasos humanos

Archivos de la corrección ya aplicada: `api/src/config/basedatos.ts`, nuevo `api/tests/basedatos.test.ts`, esta bitácora y las evidencias RED/GREEN. Los veredictos y la observación adicional humana asistida quedaron registrados; la integración real y cobertura final fueron completadas por el usuario. En el cierre actual solo se actualizan esta bitácora y `docs/reporte-cobertura-m4.json`; la captura final fue aportada por el usuario. No se modificaron código, tests, dependencias, bases o archivos `.env`; no se realizaron commits, pushes o merges ni se enviaron comentarios al PR. Se preservaron `docs/cadena.md` y `feria-andina-catalogo/`.

## Cierre documental y revisión de la rúbrica

La evidencia final fue aportada y ejecutada por el usuario. El agente contrastó la captura, JSON y LCOV; en este cierre no ejecutó tests, npm audit, instalaciones o consultas PostgreSQL. Se verificaron la existencia de las nueve evidencias M4 referenciadas, los enlaces locales de la bitácora y la correspondencia de los hashes del mismo test en RED/GREEN.

**Control de los archivos pendientes de publicar:** los siete archivos recomendados se revisaron por separado: seis textos mediante patrones de claves/tokens, JWT, URLs con credenciales y asignaciones sensibles, y la captura final mediante inspección visual. **No se detectaron credenciales reales ni candidatos sensibles**. Los mensajes del test y sus salidas son sintéticos; no se imprimieron valores sensibles. No hay archivos `.env` entre los candidatos y no se leyeron archivos `.env` locales. Esta comprobación complementa la revisión histórica anterior y conserva sus límites: no demuestra ausencia absoluta de secretos en formatos desconocidos.

| Apartado de la rúbrica | Evidencia disponible | Evaluación de cierre |
|---|---|---|
| Tests y casos borde | Regla stock/cantidades, al menos cuatro bordes validados incluidos límites, descuentos descartados; integración real POST 201/400/409; 166 tests finales y lectura de cobertura | Requisitos técnicos/documentales presentes. |
| Refactor y Clean Code | Tres smells diagnosticados; R1 y R2 acotados, revisión humana y tests en verde; commits separados `17563db` y `02d0c2c` | Requisitos técnicos/documentales presentes. |
| Code Review | Diff original del PR #2 reconstruido y verificado, cuatro observaciones con veredictos y motivos; observación adicional del desarrollador mediante revisión humana asistida, ausente del diagnóstico original de Codex | Requisitos documentales presentes; la mejora opcional adicional no se implementa. |
| Seguridad | npm audit de api/web con 0 avisos, revisión de secretos e historial y control de acceso/OWASP; SEC-01 A10:2025 corregido, test idéntico RED/GREEN, suite final real aprobada | Requisitos técnicos/documentales presentes; falta publicar el fix y su evidencia. |

Esta comprobación no asigna una nota ni reemplaza la evaluación docente. Las cinco líneas y cinco ramas sin cubrir están explicadas; no constituyen por sí solas un incumplimiento ni una vulnerabilidad nueva comprobada.

### Archivos exactos recomendados para el último commit

Sin ejecutar git add, commit o push, se recomienda incorporar exclusivamente:

1. `api/src/config/basedatos.ts` — fix SEC-01 ya aplicado.
2. `api/tests/basedatos.test.ts` — regresión sin modificar expectativas entre RED/GREEN.
3. `docs/bitacora-m4.md` — cierre, veredictos, observación adicional, rúbrica y resultados.
4. `docs/reporte-cobertura-m4.json` — reporte portable final derivado de los archivos reales.
5. `docs/evidencias/modulo-4/07-sec-01-red.txt` — salida RED real.
6. `docs/evidencias/modulo-4/08-sec-01-green.txt` — salida GREEN real.
7. `docs/evidencias/modulo-4/09-cobertura-final.png` — evidencia final aportada por el usuario.

**Excluir y preservar:** `docs/cadena.md` y `feria-andina-catalogo/`. No incorporar `api/coverage`, builds, node_modules, credenciales o archivos `.env`. No hay cambios de dependencias a incluir.

### Pendientes de publicación y entrega

- Realizar personalmente el último commit con los siete archivos indicados y publicarlo mediante el flujo elegido. No se atribuye un hash al commit que todavía no existe.
- Verificar que el docente pueda acceder al repositorio y al estado publicado del cierre. No se comprobó la configuración de acceso remoto en este cierre.
- Entregar los tres enlaces requeridos: [repositorio](https://github.com/teseiramartin/feria-andina), [PR revisado #2](https://github.com/teseiramartin/feria-andina/pull/2) y la bitácora publicada. Si se entrega la rama M4, el enlace será [bitacora-m4.md en feat/modulo-4](https://github.com/teseiramartin/feria-andina/blob/feat/modulo-4/docs/bitacora-m4.md), una vez publicado el último commit.
- Completar la entrega en la plataforma y comprobar su estado. El agente no publicó ni envió la entrega y no declara que esté «Enviado para calificar».

No queda pendiente implementar `stock <= 0`: es una mejora opcional expresamente excluida de este cierre. La confirmación de pedidos y demás funcionalidades futuras de M2 siguen fuera del alcance de M4.

## Archivos del incremento

Inventario de archivos creados/modificados por esta implementación, sin consultar Git. Los reportes HTML/LCOV y compilaciones son artefactos generados en directorios ya ignorados. No se tocaron `docs/cadena.md` ni `feria-andina-catalogo`.

| Estado | Archivo |
|---|---|
| Creado | [api/src/types/autenticacion.ts](../api/src/types/autenticacion.ts) |
| Creado | [api/src/types/pedido.ts](../api/src/types/pedido.ts) |
| Creado | [api/src/config/autenticacion.ts](../api/src/config/autenticacion.ts) |
| Creado | [api/src/models/usuarios.model.ts](../api/src/models/usuarios.model.ts) |
| Creado | [api/src/models/pedidos.model.ts](../api/src/models/pedidos.model.ts) |
| Creado | [api/src/services/pedidos.service.ts](../api/src/services/pedidos.service.ts) |
| Creado | [api/src/services/stock.service.ts](../api/src/services/stock.service.ts) |
| Creado | [api/src/utils/importes.ts](../api/src/utils/importes.ts) |
| Creado | [api/src/middlewares/autenticacion.middleware.ts](../api/src/middlewares/autenticacion.middleware.ts) |
| Creado | [api/src/middlewares/autorizacion.middleware.ts](../api/src/middlewares/autorizacion.middleware.ts) |
| Creado | [api/src/middlewares/validacionPedido.middleware.ts](../api/src/middlewares/validacionPedido.middleware.ts) |
| Creado | [api/src/controllers/pedidos.controller.ts](../api/src/controllers/pedidos.controller.ts) |
| Creado | [api/src/routes/pedidos.routes.ts](../api/src/routes/pedidos.routes.ts) |
| Creado | [api/tests/stock.service.test.ts](../api/tests/stock.service.test.ts) |
| Creado | [api/tests/importes.test.ts](../api/tests/importes.test.ts) |
| Creado | [api/tests/validacionPedido.test.ts](../api/tests/validacionPedido.test.ts) |
| Creado | [api/tests/autenticacion.test.ts](../api/tests/autenticacion.test.ts) |
| Creado | [api/tests/configuracionJwt.test.ts](../api/tests/configuracionJwt.test.ts) |
| Creado | [api/tests/basePrueba.ts](../api/tests/basePrueba.ts) |
| Creado | [api/tests/basePrueba.test.ts](../api/tests/basePrueba.test.ts) |
| Creado | [api/tests/pedidos.routes.integration.test.ts](../api/tests/pedidos.routes.integration.test.ts) |
| Creado | [docs/postgresql-m4-preparacion.sql](../docs/postgresql-m4-preparacion.sql) |
| Creado | [docs/postgresql-m4-001.sql](../docs/postgresql-m4-001.sql) |
| Creado | [docs/postgresql-m4-test.sql](../docs/postgresql-m4-test.sql) |
| Creado | [docs/postgresql-m4-datos.sql](../docs/postgresql-m4-datos.sql) |
| Creado | [docs/postgresql-m4.md](../docs/postgresql-m4.md) |
| Creado | [docs/bitacora-m4.md](../docs/bitacora-m4.md) |
| Creado | [docs/reporte-cobertura-m4.json](../docs/reporte-cobertura-m4.json) |
| Modificado | [api/src/config/basedatos.ts](../api/src/config/basedatos.ts) |
| Modificado | [api/src/models/cooperativas.model.ts](../api/src/models/cooperativas.model.ts) |
| Modificado | [api/src/models/productos.model.ts](../api/src/models/productos.model.ts) |
| Modificado | [api/src/app.ts](../api/src/app.ts) |
| Modificado | [api/src/utils/errores.ts](../api/src/utils/errores.ts) |
| Modificado | [api/src/middlewares/error.middleware.ts](../api/src/middlewares/error.middleware.ts) |
| Modificado | [api/package.json](../api/package.json) |
| Modificado | [api/package-lock.json](../api/package-lock.json) |
| Modificado | [api/vitest.config.ts](../api/vitest.config.ts) |
| Modificado | [api/eslint.config.mjs](../api/eslint.config.mjs) |
| Modificado | [docs/api-pedidos.md](../docs/api-pedidos.md) |

Total: **28 archivos nuevos y 11 modificados**. No se modificaron archivos del frontend ni tests anteriores.
