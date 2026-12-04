# Bitácora M4 · Calidad antes del deploy

## Estado del incremento · 4 de diciembre de 2026

**Primer apartado de M4 verificado: 161/161 tests aprobados, incluidos 22 de integración real con PostgreSQL, y cobertura completa generada.** La preparación de las bases y estas ejecuciones fueron realizadas personalmente por el usuario. El agente inspeccionó las cuatro evidencias y los reportes locales; no repitió la integración ni se conectó a PostgreSQL durante esta actualización.

La implementación utilizó [nuevo-endpoint](../.agents/skills/nuevo-endpoint/SKILL.md). El diagnóstico y los dos refactors utilizan [refactor-seguro](../.agents/skills/refactor-seguro/SKILL.md). **R1 revisado manualmente y validado por el usuario, commit `17563db`. R2 aplicado localmente sobre `feat/modulo-4`, desde ese commit; integración posterior y hash del segundo commit pendientes.** El code review de un PR y la corrección de vulnerabilidades de los pasos siguientes siguen pendientes. En la etapa R2 solo se editaron el servicio, esta bitácora y un nuevo archivo de caracterización unitaria; no se instalaron dependencias, modificaron bases, leyeron archivos `.env` ni realizaron commits o pushes por parte del agente.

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

### Resultados comprobados por el usuario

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

### Cobertura completa previa a R1 y lectura de caminos pendientes

Se actualizaron los datos portables desde **`api/coverage/coverage-summary.json`** y las ubicaciones desde **`api/coverage/lcov.info`**, ambos generados por la ejecución del usuario. Las métricas coinciden con la captura:

Este reporte corresponde al código anterior a R1, incluido en el commit inicial `d768c57`. Los porcentajes y números de línea siguientes son históricos: no se regeneró cobertura tras R1 o R2 y no se presentan como resultado posterior a los refactors. El reporte portable se conserva sin cambios en ambas etapas.

| Métrica | Cubierto / total | Porcentaje |
|---|---|---|
| Sentencias | 214 / 222 | **96,39 %** |
| Ramas | 137 / 142 | **96,47 %** |
| Funciones | 47 / 48 | **97,91 %** |
| Líneas | 202 / 207 | **97,58 %** |

El servicio de pedidos ahora tiene sus **24/24 líneas** y **6/6 funciones** ejecutadas; conserva **28/29 sentencias y 11/12 ramas**. Una línea puede ejecutarse sin recorrer ambos resultados de su condición.

Quedan **cinco líneas y cinco ramas** sin cubrir:

| Archivo y ubicación | Camino pendiente | Motivo y alcance |
|---|---|---|
| `api/src/server.ts`, líneas 4–7 | Validación inicial, puerto, `listen` y callback de arranque | Supertest consume `app` y no importa el proceso de arranque de producción. Son cuatro líneas y la única función sin cubrir. No implica que las rutas estén sin probar. |
| `api/src/config/basedatos.ts`, línea 36 | `descartar = true` si también falla el ROLLBACK | El test real provoca un fallo de INSERT, pero el rollback funciona. No se provocó una segunda falla de conexión/driver durante el rollback. Sigue siendo un caso de fallo de infraestructura sin probar. |
| `api/src/config/entorno.ts`, línea 13 | Salida normal de `validarBaseDatos()` con PGDATABASE válido | El unitario cubre la ausencia de configuración; la integración configura la base pero importa `app`, no `server`, por lo que no llama a esa validación de arranque. |
| `api/src/middlewares/error.middleware.ts`, línea 18 | Resultado 415 para codificación o charset rechazados por el parser JSON | Se probaron JSON malformado y exceso de tamaño. El 415 por `text/plain` se genera antes, en `exigirJsonPedido`, y no recorre este camino del manejador. |
| `api/src/models/pedidos.model.ts`, líneas 28 y 40 | INSERT ... RETURNING sin ninguna fila devuelta | Son dos guardas defensivas. Los INSERT exitosos del esquema devuelven una fila; el trigger de prueba lanza una excepción, no un resultado vacío. No se ha generado un resultado vacío del driver. |
| `api/src/services/pedidos.service.ts`, línea 23 | Producto ausente en el Map después del control global de existencia | Bajo el contrato actual (IDs únicos validados y consulta por esos IDs en la misma instantánea), esta inconsistencia no se genera mediante una petición válida. Se conserva la guarda; no se la elimina para mejorar el porcentaje. |

Las primeras dos filas explican las cinco líneas. Las cuatro restantes explican las cinco ramas (dos en el modelo). No se ocultaron archivos ni se consideró que una rama defensiva estuviera probada por tener su línea ejecutada.

- Reporte portable **completo**, con datos por archivo, caminos pendientes y procedencia: [reporte-cobertura-m4.json](reporte-cobertura-m4.json).
- HTML completo generado por el usuario: `api/coverage/index.html`; LCOV: `api/coverage/lcov.info`.
- Antecedente conservado: la cobertura unitaria inicial fue 71,49 % de líneas, 70,27 % de sentencias, 87,32 % de ramas y 66,66 % de funciones. Era parcial y no es el resultado actual combinado.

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

Posteriormente el usuario confirmó también la **revisión manual y validación correcta de R1**, registrada junto con el commit `17563db` y la evidencia `05-refactor-1.png` en la sección del primer refactor. R2 aún no cuenta con esa validación posterior.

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
| R2 | Extraer construcción del DTO de cabecera, bloque original 39–43 | `api/src/services/pedidos.service.ts` | **Aplicado localmente; integración posterior y hash del commit pendientes** |

Los bloques son distintos y ninguno necesita al helper del otro. Cada cambio es revisable y reversible por separado; se conserva el archivo, las capas y la firma pública. No se propone cambiar el coordinador transaccional ni paralelizar los INSERT con Promise.all.

El diagnóstico propuso completar caracterizaciones y luego aplicar R1 y R2 por separado. En la etapa R1 el usuario autorizó solo esa extracción, conservando los tests existentes y reservándose la ejecución de integración. Tras revisarla, ejecutar la integración y realizar el commit `17563db`, autorizó R2 con la caracterización necesaria antes de extraer el DTO. El agente no realizó commits ni pushes; el hash de R2 queda pendiente para conservar un commit separado por refactor según la rúbrica.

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

**Revisión del diff.** Se comparó con `17563db`: el objeto extraído es idéntico salvo sangría; el resto de `crearPedido` solo sustituye ese objeto por la llamada al helper. El cuerpo de R1 se comparó y sigue intacto. `git diff --check` no encontró errores de whitespace. La nueva caracterización protege campos, tipos de importes, fechas, orden y propagación de errores dentro del callback; sigue sin sustituir la integración real que ejecutará el usuario.

**Archivos de R2:** modificado `api/src/services/pedidos.service.ts`, creado `api/tests/pedidos.service.test.ts` y actualizada esta bitácora. Sin cambios en tests existentes, dependencias, configuración, scripts SQL, bases o archivos `.env`. El reporte portable y la cobertura anterior permanecen históricos, sin regenerar.

**Pendientes.** Resultado de integración posterior a R2: **pendiente de ejecución personal del usuario**. Con cuatro unitarios nuevos, la suite completa debería contener **165 tests en 10 archivos** (143 unitarios + los 22 de integración existentes); es un conteo esperado, **no un resultado comprobado**. No se ejecutaron `npm test`, `test:integration` ni cobertura completa. Hash del segundo commit: **pendiente**; el agente no realizó commits ni pushes.

## Code review

Pendiente del paso correspondiente. No se revisó formalmente un PR para M4 ni se atribuyó al usuario ninguna observación propia.

## Seguridad

La auditoría de dependencias indicada arriba pertenece a la verificación de las dos instalaciones autorizadas. La búsqueda de secretos en repo/historial, el análisis OWASP y la corrección de una vulnerabilidad con test antes/después siguen pendientes del paso de seguridad. No se declara completada esa parte de la rúbrica ni listo el despliegue.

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
