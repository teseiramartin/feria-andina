# Bitácora Módulo 2 · Cadena incremental de diseño (API de Pedidos)

Registro documentado del proceso de diseño de la API de pedidos de **Feria Andina** mediante una cadena incremental de cuatro prompts, con revisión humana y toma de decisiones del equipo entre cada etapa, previo a escribir código o SQL.

---

## 1. Prompts utilizados, revisiones, correcciones y justificaciones

### Paso 1 · Modelo de datos

- **Prompt utilizado**:
  Se solicitó diseñar el modelo conceptual de datos de las entidades `Cooperativa`, `Producto` y `Pedido` para un MVP en Node.js, Express, TypeScript y PostgreSQL (respetando `AGENTS.md` y `.github/copilot-instructions.md`, sin código ni SQL), definiendo atributos principales, claves primarias y foráneas, relaciones y cardinalidades, representación de los productos dentro de un pedido, vínculo con cooperativas y consumidores y reglas de integridad.
- **Propuesta inicial**:
  Se presentó la tabla de entidades incluyendo `DetallePedido` para resolver la relación N:M entre `Pedido` y `Producto` con `precio_unitario` congelado, y se identificaron las decisiones abiertas para el equipo (una cooperativa por pedido vs multicooperativa, momento de descuento de stock, alcance de descuentos, vínculo con usuario autenticado y catálogo de estados).
- **Revisión del equipo y decisiones adoptadas**:
  1. Cada pedido pertenece a una única cooperativa; si el carrito tiene productos de distintas cooperativas, se generan pedidos independientes.
  2. Un pedido contiene uno o varios productos mediante `DetallePedido`.
  3. Se conserva el precio unitario histórico en `DetallePedido`.
  4. El stock se descuenta al confirmar el pedido.
  5. Los descuentos quedan fuera del MVP.
  6. El consumidor se relaciona con el usuario autenticado.
- **Correcciones y justificación**:
  Se consolidó `cooperativa_id` como clave foránea obligatoria en `Pedido`, se descartaron atributos de descuento en el modelo del MVP y se fijó el descuento de stock exclusivamente en la confirmación. Esto evita sobreingeniería de subpedidos multicooperativa y asegura integridad histórica de precios.

---

### Paso 2 · Contrato HTTP de endpoints

- **Prompt utilizado**:
  Partiendo obligatoriamente del modelo aprobado en el Paso 1, se solicitó definir el contrato HTTP para tres casos de uso (`POST /api/pedidos`, `GET /api/pedidos/:id` y `PATCH /api/pedidos/:id/estado`) especificando método, ruta, autenticación y autorización, parámetros de ruta, body, ejemplos JSON, códigos de error y transiciones pendientes, sin escribir código ni SQL.
- **Propuesta inicial**:
  Se estructuraron las tres rutas con tablas y ejemplos JSON (prohibiendo `consumidor_id` y precios enviados desde el frontend), junto con una matriz tentativa de estados y una lista de definiciones abiertas (actor que confirma, límites de cancelación, manejo de `producto_id` duplicados, tipo de IDs, verificación de pertenencia a cooperativa y elección entre `409` y `422`).
- **Revisión del equipo y decisiones adoptadas**:
  1. La cooperativa es quien confirma los pedidos.
  2. El consumidor solamente puede cancelar pedidos en estado `pendiente`.
  3. En este MVP no se permite cancelar pedidos después de confirmados.
  4. Los productos duplicados en el body se rechazan con `400`.
  5. El stock se valida y descuenta transaccionalmente al confirmar el pedido.
  6. Los IDs serán enteros positivos.
  7. La pertenencia de un usuario a una cooperativa se verifica mediante la relación correspondiente en la base de datos, sin asumir campos JWT no definidos.
  8. Los conflictos de negocio se responden con `409`.
- **Correcciones y justificación**:
  Se actualizó la matriz de estados restringiendo la confirmación a la cooperativa y eliminando la cancelación post-confirmación (lo que además elimina la necesidad de un flujo de reposición de stock en el MVP). Se estandarizó `409 Conflict` para conflictos de negocio, `400 Bad Request` para ítems duplicados e IDs no enteros positivos, y se evitó acoplar el diseño a claims no definidos dentro del JWT.

---

### Paso 3 · Estructura en Express

- **Prompt utilizado**:
  Usando los resultados aprobados de los Pasos 1 y 2, se solicitó diseñar la organización del backend en `api/src/` (`routes`, `controllers`, `services`, `models`, `middlewares`, `config`, `types`, `utils`) y `api/tests/` respetando MVC con capa de servicios, separación de responsabilidades, consultas SQL parametrizadas y transacción al confirmar el pedido, sin código, SQL ni cambios en la estructura existente.
- **Propuesta inicial**:
  Se propuso el árbol de archivos dentro de las carpetas existentes, el detalle de responsabilidades por capa, el flujo petición → PostgreSQL (incluyendo orden determinístico de bloqueo en transacción para evitar interbloqueos al descontar stock) y el mapeo con los endpoints y pruebas recomendadas. Además se señalaron dos puntos a definir: no conocer aún la estructura física usuario–cooperativa en BD y confirmar si la cooperativa podía cancelar pedidos en `pendiente`.
- **Revisión del equipo y decisiones adoptadas**:
  1. No asumir todavía la estructura física de la relación entre usuarios y cooperativas; se deberá verificar el esquema real de base de datos antes de implementarla.
  2. En el MVP, únicamente el consumidor propietario puede cancelar un pedido `pendiente`; la cooperativa no tendrá esa posibilidad.
- **Correcciones y justificación**:
  Se mantuvo la verificación de pertenencia encapsulada en `cooperativas.model.ts` y `pedidos.service.ts` condicionada a inspeccionar el esquema real de BD antes de codificar, y se cerró la matriz de transiciones dejando la cancelación únicamente en manos del consumidor propietario en estado `pendiente`.

---

### Paso 4 · Validaciones y manejo de errores

- **Prompt utilizado**:
  Integrando el modelo, el contrato HTTP y la estructura Express aprobados, se solicitó detallar validaciones (entrada, autenticación/autorización, reglas de negocio), códigos HTTP (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), ejemplos JSON de errores, relación middlewares–servicios, casos de prueba recomendados y observaciones sobre posibles inconsistencias.
- **Propuesta inicial**:
  Se entregaron las tablas de validaciones y códigos HTTP cubriendo todos los escenarios indicados, ejemplos JSON uniformes para `error.middleware.ts`, la matriz de pruebas y observaciones sobre casos límite de precedencia (`403` vs `409` al intentar cancelar tras confirmar, y `"pendiente"` como estado destino en `PATCH`: `400` vs `409`).
- **Revisión del equipo y decisiones adoptadas**:
  1. El orden oficial de validación es: **autenticación → entrada → existencia → pertenencia → transición → permisos correspondientes**.
  2. El estado destino `"pendiente"` en `PATCH` responde **`409 Conflict`** porque no es una transición permitida.
- **Correcciones y justificación**:
  Se fijó una precedencia inequívoca entre capas para evitar respuestas ambiguas cuando concurren errores de rol y de estado, y se estableció que `"pendiente"` pasa la validación sintáctica del catálogo (`400`) pero es rechazado como transición inválida (`409`).

---

## 2. Decisiones tomadas por el equipo (y no por la IA)

Durante toda la cadena, la IA estructuró alternativas, detectó casos borde y documentó los artefactos, mientras que **todas las decisiones de producto, alcance, seguridad y precedencia fueron definidas por el equipo humano**:

- **Alcance del MVP**: una única cooperativa por pedido, exclusión de descuentos y prohibición de cancelar pedidos después de confirmados.
- **Reglas de negocio e inventario**: conservación de `precio_unitario` histórico en `DetallePedido`, y validación + descuento transaccional de stock al confirmar el pedido.
- **Autorización y roles**: confirmación exclusiva de la cooperativa; cancelación exclusiva del consumidor propietario en estado `pendiente`; prohibición de enviar `consumidor_id` o precios desde el frontend; verificación de pertenencia usuario–cooperativa en base de datos sin asumir campos en el JWT.
- **Convenciones de contrato y errores**: IDs enteros positivos, rechazo de productos duplicados con `400`, respuestas de conflicto de negocio con `409`, destino `"pendiente"` en `PATCH` con `409`, y orden exacto de validación (`autenticación` → `entrada` → `existencia` → `pertenencia` → `transición` → `permisos correspondientes`).
- **Criterio de implementación**: no asumir el esquema físico usuario–cooperativa hasta verificar la base de datos real.

---

## 3. Skill recomendada para alguien que comienza

Para alguien que comienza a trabajar en la implementación del backend de Feria Andina, se recomienda utilizar en primer lugar la skill **`nuevo-endpoint`** (`.agents/skills/nuevo-endpoint/SKILL.md`), por las siguientes razones:

1. **Guía el flujo completo MVC con capa de servicios**: exige inspeccionar los archivos reales existentes (`api/src/` y `api/tests/`), proponer un plan antes de codificar y mantener separados `routes`, `middlewares`, `controllers`, `services`, `models` y `types`.
2. **Refuerza las reglas críticas del proyecto desde el inicio**: impone TypeScript estricto sin `any`, nombres de dominio en español, consultas SQL parametrizadas, separación entre autenticación JWT y autorización, manejo centralizado de errores y verificación de compilación/linting/tests.
3. **Se complementa naturalmente con las otras skills de la biblioteca**:
   - **`debug-error`** (`.agents/skills/debug-error/SKILL.md`): cuando surjan fallos de validación, cálculos o integración, para diagnosticar con evidencia y cubrir con tests de regresión.
   - **`refactor-seguro`** (`.agents/skills/refactor-seguro/SKILL.md`): una vez implementados y probados los endpoints, para mejorar tipado, eliminar duplicación y depurar límites entre capas sin alterar el comportamiento aprobado.
