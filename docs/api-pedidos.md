# Diseño de la API de Pedidos · Feria Andina (MVP)

> **Documento histórico de M2 y M4.** Para integrar la API actual, consultá [OpenAPI](openapi.yaml). Hoy las rutas privadas usan una cookie HttpOnly y la API valida CSRF antes de autenticar las escrituras.

Especificación funcional, contractual y arquitectónica aprobada para el módulo de pedidos del backend (`/api`), alineada con `AGENTS.md` y `.github/copilot-instructions.md`.

## Incremento M4: decisiones aprobadas que precisan M2

La implementación de M4 comprende únicamente **POST /pedidos**. GET y PATCH siguen siendo diseño pendiente, incluida la confirmación transaccional.

- Las rutas de este documento son las de **Express**. Vite elimina `/api`: el navegador llama a `/api/pedidos` y Express recibe `/pedidos`, igual que el catálogo existente.
- Antes de crear se valida disponibilidad: cantidad positiva y menor o igual al stock consultado. Stock insuficiente devuelve **409**. No se reserva ni descuenta inventario: **un pedido pendiente no garantiza disponibilidad ni constituye una reserva**. La confirmación futura deberá revalidar y descontar transaccionalmente.
- El orden específico aprobado para POST es **autenticación (401) → autorización del rol (403) → validación del cuerpo (400/413/415) → existencia (404) → reglas de negocio (409)**. Esta decisión resuelve la discrepancia entre el flujo 3.3 y la precedencia original 4.1; para POST sustituye ese orden original.
- Se conserva el rechazo **400** de productos duplicados, campos adicionales y campos controlados por el servidor. No se fusionan cantidades.
- Límites nuevos de M4: **100 ítems**, **16 KiB** de JSON sin compresión y **999.999.999.999,99** de total. El cuerpo debe ser `application/json`; tamaño excesivo devuelve 413 y formato/codificación no admitidos, 415.
- IDs y cantidades admiten enteros numéricos de 1 a 2.147.483.647. Precios históricos desde PostgreSQL; cálculos mediante centavos `bigint`; persistencia `numeric(12,2)` para precios y `numeric(14,2)` para total. El límite monetario produce 409; la respuesta conserva números JSON.
- JWT mínimo HS256: firma, emisor, audiencia, expiración y sujeto verificados; usuario habilitado y rol obtenidos desde PostgreSQL. No se implementan login, registro, contraseñas ni pertenencia usuario–cooperativa. No se confía en roles recibidos en el cuerpo o en claims del cliente.
- POST conserva el formato de error M2 `{ error: { codigo, mensaje } }`. GET /productos conserva su contrato `{ error: string }` y permanece público, sin filtrar stock cero.
- Bases nuevas independientes `feria_andina_m4` y `feria_andina_m4_test`; M3 no se modifica. Preparación en [postgresql-m4.md](postgresql-m4.md).

El resto del documento conserva el diseño completo de M2. Sus referencias a la creación sin descuento de stock siguen vigentes; donde indiquen validación de inventario únicamente al confirmar, aplica la precisión anterior de M4.

- **Stack previsto**: Node.js, Express, TypeScript en modo estricto (sin `any`) y PostgreSQL.
- **Arquitectura**: MVC con capa intermedia de servicios (`routes` → `middlewares` → `controllers` → `services` → `models`).
- **Alcance del MVP**: creación de pedido, consulta de pedido por ID y cambio de estado de pedido.

---

## 1. Modelo de datos aprobado (Paso 1)

### 1.1 Decisiones del equipo sobre el modelo

1. **Un pedido pertenece a una única cooperativa**: si el carrito incluye productos de distintas cooperativas, se generan pedidos independientes.
2. **Ítems mediante `DetallePedido`**: un pedido contiene uno o varios productos representados en `DetallePedido`.
3. **Precio unitario histórico**: `DetallePedido` conserva `precio_unitario` capturado al momento de crear el pedido.
4. **Descuento de stock al confirmar**: el inventario se valida y descuenta de forma atómica y transaccional recién al confirmar el pedido.
5. **Sin descuentos en el MVP**: los descuentos quedan fuera del alcance inicial.
6. **Consumidor autenticado**: `consumidor_id` se relaciona con el usuario autenticado mediante JWT.

### 1.2 Entidades y atributos principales

| Entidad | Atributo | Tipo conceptual / Restricción | Clave | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| **Cooperativa** | `id` | Entero positivo, obligatorio | **PK** | Identificador único de la cooperativa. |
| | `nombre` | Texto, obligatorio | — | Nombre comercial o institucional. |
| | `descripcion` | Texto, opcional | — | Reseña breve de la cooperativa. |
| | `ubicacion` | Texto, opcional | — | Localidad, provincia o zona de origen. |
| | `activa` | Booleano, obligatorio | — | Habilitación operativa para baja lógica. |
| | `fecha_creacion` | Fecha y hora, obligatorio | — | Fecha de alta de la cooperativa. |
| | `fecha_actualizacion` | Fecha y hora, obligatorio | — | Última actualización del registro. |
| **Producto** | `id` | Entero positivo, obligatorio | **PK** | Identificador único del producto. |
| | `cooperativa_id` | Entero positivo, obligatorio | **FK** → `Cooperativa.id` | Cooperativa productora/oferente. |
| | `nombre` | Texto, obligatorio | — | Nombre del producto. |
| | `descripcion` | Texto, opcional | — | Detalle o presentación del producto. |
| | `precio` | Numérico (≥ 0), obligatorio | — | Precio unitario vigente en catálogo. |
| | `stock` | Entero (≥ 0), obligatorio | — | Cantidad disponible para la venta. |
| | `activo` | Booleano, obligatorio | — | Disponibilidad en catálogo (baja lógica). |
| | `fecha_creacion` | Fecha y hora, obligatorio | — | Fecha de alta del producto. |
| | `fecha_actualizacion` | Fecha y hora, obligatorio | — | Última actualización del producto. |
| **Pedido** | `id` | Entero positivo, obligatorio | **PK** | Identificador único del pedido. |
| | `consumidor_id` | Entero positivo, obligatorio | **FK** → `Usuario.id` | Usuario autenticado que realiza la compra. |
| | `cooperativa_id` | Entero positivo, obligatorio | **FK** → `Cooperativa.id` | Única cooperativa asociada al pedido. |
| | `estado` | Enumeración controlada, obligatorio | — | Estado dentro del ciclo de vida (`pendiente`, `confirmado`, `en_preparacion`, `entregado`, `cancelado`). |
| | `total` | Numérico (≥ 0), obligatorio | — | Suma de `cantidad × precio_unitario` de sus ítems (sin descuentos). |
| | `fecha_creacion` | Fecha y hora, obligatorio | — | Fecha de creación del pedido. |
| | `fecha_actualizacion` | Fecha y hora, obligatorio | — | Última actualización del pedido. |
| **DetallePedido** | `id` | Entero positivo, obligatorio | **PK** | Identificador de la línea del pedido. |
| | `pedido_id` | Entero positivo, obligatorio | **FK** → `Pedido.id` | Pedido al que pertenece la línea. |
| | `producto_id` | Entero positivo, obligatorio | **FK** → `Producto.id` | Producto incluido en la línea. |
| | `cantidad` | Entero (> 0), obligatorio | — | Cantidad solicitada del producto. |
| | `precio_unitario` | Numérico (≥ 0), obligatorio | — | Precio unitario histórico congelado del producto. |

### 1.3 Relaciones, cardinalidades y reglas de integridad

- **`Cooperativa` (1) — (N) `Producto`**: una cooperativa ofrece múltiples productos; cada producto pertenece obligatoriamente a una única cooperativa.
- **`Usuario` [consumidor autenticado] (1) — (N) `Pedido`**: un consumidor puede tener múltiples pedidos; cada pedido pertenece a un único usuario autenticado.
- **`Cooperativa` (1) — (N) `Pedido`**: una cooperativa recibe múltiples pedidos; cada pedido pertenece obligatoriamente a una única cooperativa.
- **`Pedido` (1) — (N) `DetallePedido` y `Producto` (1) — (N) `DetallePedido`**: resuelven la relación **N:M** entre `Pedido` y `Producto`.
- **Integridad referencial y baja lógica**: no se eliminan físicamente cooperativas ni productos con historial de pedidos; se desactivan mediante `activa` / `activo`.
- **Coherencia cooperativa–producto**: todos los productos referenciados en `DetallePedido` deben pertenecer exactamente a `Pedido.cooperativa_id`.
- **Unicidad y completitud**: la combinación `(pedido_id, producto_id)` debe ser única en `DetallePedido` y todo pedido debe contener al menos una línea.

---

## 2. Contrato HTTP de endpoints (Paso 2)

### 2.1 Convenciones transversales

- **Autenticación del diseño original** mediante Bearer. El [recorrido actual](postgresql-m6.md#arrancar-la-api-y-probar-el-recorrido) utiliza la cookie del login.
- **Identificadores**: todos los IDs en rutas, cuerpos y respuestas son enteros positivos (`> 0`).
- **Origen confiable de datos**: `consumidor_id` se extrae exclusivamente del JWT; los precios se obtienen desde PostgreSQL (nunca del frontend).
- **Pertenencia usuario–cooperativa**: se verifica consultando la relación correspondiente en la base de datos, sin asumir campos en el JWT que no estén definidos.
- **Conflictos de negocio**: todas las violaciones a reglas de negocio o estado responden **`409 Conflict`**.

### 2.2 `POST /pedidos` — Crear un pedido

| Aspecto | Especificación |
| :--- | :--- |
| **Método HTTP** | `POST` |
| **Ruta** | `/pedidos` |
| **Autenticación y autorización** | JWT obligatorio · Rol autorizado: `consumidor`. El `consumidor_id` se obtiene del JWT. |
| **Parámetros de ruta** | Ninguno. |
| **Body de solicitud** | `cooperativa_id` (entero positivo obligatorio) e `items` (arreglo obligatorio con al menos 1 objeto `{ producto_id, cantidad }`, ambos enteros `> 0`, sin `producto_id` duplicados). Prohibido enviar `consumidor_id`, `precio`, `precio_unitario`, `descuento`, `total` o `estado`. |
| **Comportamiento** | Verifica cooperativa y productos existentes y activos, valida pertenencia única a `cooperativa_id`, toma `Producto.precio` de BD para congelar `DetallePedido.precio_unitario`, calcula `Pedido.total` y crea el pedido en estado `pendiente` sin descontar stock. |
| **Respuesta exitosa** | `201 Created` con el `Pedido` creado y su lista de `items` (`DetallePedido`). |
| **Códigos HTTP de error** | `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`, `500 Internal Server Error`. |

**Ejemplo JSON — Solicitud (`POST /pedidos`):**

```json
{
  "cooperativa_id": 3,
  "items": [
    {
      "producto_id": 12,
      "cantidad": 2
    },
    {
      "producto_id": 18,
      "cantidad": 1
    }
  ]
}
```

**Ejemplo JSON — Respuesta exitosa (`201 Created`):**

```json
{
  "id": 105,
  "consumidor_id": 42,
  "cooperativa_id": 3,
  "estado": "pendiente",
  "total": 4850.00,
  "fecha_creacion": "2026-12-02T17:35:00Z",
  "fecha_actualizacion": "2026-12-02T17:35:00Z",
  "items": [
    {
      "id": 301,
      "pedido_id": 105,
      "producto_id": 12,
      "cantidad": 2,
      "precio_unitario": 1500.00
    },
    {
      "id": 302,
      "pedido_id": 105,
      "producto_id": 18,
      "cantidad": 1,
      "precio_unitario": 1850.00
    }
  ]
}
```

### 2.3 `GET /pedidos/:id` — Consultar un pedido por ID

| Aspecto | Especificación |
| :--- | :--- |
| **Método HTTP** | `GET` |
| **Ruta** | `/pedidos/:id` |
| **Autenticación y autorización** | JWT obligatorio · Consumidor dueño (`pedido.consumidor_id === usuario.id`) o usuario perteneciente a `pedido.cooperativa_id` verificado en BD. |
| **Parámetros de ruta** | `id` (obligatorio): entero positivo identificador del pedido. |
| **Body de solicitud** | Ninguno. |
| **Respuesta exitosa** | `200 OK` con el `Pedido` y su detalle `items` (`DetallePedido`). |
| **Códigos HTTP de error** | `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `500 Internal Server Error`. |

**Ejemplo JSON — Respuesta exitosa (`200 OK`):**

```json
{
  "id": 105,
  "consumidor_id": 42,
  "cooperativa_id": 3,
  "estado": "confirmado",
  "total": 4850.00,
  "fecha_creacion": "2026-12-02T17:35:00Z",
  "fecha_actualizacion": "2026-12-02T17:40:12Z",
  "items": [
    {
      "id": 301,
      "pedido_id": 105,
      "producto_id": 12,
      "cantidad": 2,
      "precio_unitario": 1500.00
    },
    {
      "id": 302,
      "pedido_id": 105,
      "producto_id": 18,
      "cantidad": 1,
      "precio_unitario": 1850.00
    }
  ]
}
```

### 2.4 `PATCH /pedidos/:id/estado` — Cambiar el estado de un pedido

| Aspecto | Especificación |
| :--- | :--- |
| **Método HTTP** | `PATCH` |
| **Ruta** | `/pedidos/:id/estado` |
| **Autenticación y autorización** | JWT obligatorio · Verificación de pertenencia en BD y de rol habilitado para la transición solicitada. |
| **Parámetros de ruta** | `id` (obligatorio): entero positivo identificador del pedido. |
| **Body de solicitud** | `{ "estado": "<estado_destino>" }` únicamente (valor perteneciente al catálogo del MVP, sin campos adicionales). |
| **Comportamiento transaccional** | Al pasar de `pendiente` a `confirmado`, ejecuta una transacción atómica en PostgreSQL que valida entidades activas y stock suficiente para cada ítem, descuenta el `stock` y actualiza el estado del pedido. Ante stock insuficiente, revierte la transacción y responde `409 Conflict`. |
| **Respuesta exitosa** | `200 OK` con el `Pedido` actualizado. |
| **Códigos HTTP de error** | `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`, `500 Internal Server Error`. |

**Ejemplo JSON — Solicitud (`PATCH /pedidos/105/estado`):**

```json
{
  "estado": "confirmado"
}
```

**Ejemplo JSON — Respuesta exitosa (`200 OK`):**

```json
{
  "id": 105,
  "consumidor_id": 42,
  "cooperativa_id": 3,
  "estado": "confirmado",
  "total": 4850.00,
  "fecha_creacion": "2026-12-02T17:35:00Z",
  "fecha_actualizacion": "2026-12-02T17:40:12Z"
}
```

### 2.5 Matriz definitiva de transiciones de estado

| Estado actual | Estado destino | Actor autorizado | Regla operativa e inventario |
| :--- | :--- | :--- | :--- |
| *(Creación)* | `pendiente` | Consumidor autenticado (JWT) | Precios desde BD; sin descuentos; sin descontar stock. |
| `pendiente` | `cancelado` | **Solo consumidor propietario** | La cooperativa no puede cancelar en este MVP. Sin impacto en stock. |
| `pendiente` | `confirmado` | **Solo usuario de la cooperativa** (verificado en BD) | Transacción atómica: verifica entidades activas y descuenta `stock` (`409` y rollback si es insuficiente). |
| `confirmado` | `en_preparacion` | **Solo usuario de la cooperativa** (verificado en BD) | Avance operativo normal. |
| `en_preparacion` | `entregado` | **Solo usuario de la cooperativa** (verificado en BD) | Estado terminal de entrega. |
| Cualquier estado | `pendiente` | *(No permitido)* | Responde **`409 Conflict`** por transición inválida. |
| `confirmado` / `en_preparacion` / `entregado` / `cancelado` | `cancelado` | *(No permitido en el MVP)* | Responde **`409 Conflict`** (no hay cancelación post-confirmación ni reposición de stock). |

---

## 3. Estructura en Express (Paso 3)

### 3.1 Organización propuesta en `/api`

Se conserva intacta la estructura de carpetas existente:

```text
api/
├── src/
│   ├── config/
│   │   ├── entorno.ts
│   │   └── basedatos.ts
│   ├── controllers/
│   │   └── pedidos.controller.ts
│   ├── middlewares/
│   │   ├── autenticacion.middleware.ts
│   │   ├── autorizacion.middleware.ts
│   │   ├── validacionPedido.middleware.ts
│   │   └── error.middleware.ts
│   ├── models/
│   │   ├── cooperativas.model.ts
│   │   ├── productos.model.ts
│   │   └── pedidos.model.ts
│   ├── routes/
│   │   ├── index.ts
│   │   └── pedidos.routes.ts
│   ├── services/
│   │   └── pedidos.service.ts
│   ├── types/
│   │   ├── autenticacion.ts
│   │   ├── cooperativa.ts
│   │   ├── producto.ts
│   │   └── pedido.ts
│   ├── utils/
│   │   └── errores.ts
│   ├── app.ts
│   └── server.ts
└── tests/
    ├── pedidos.service.test.ts
    └── pedidos.routes.test.ts
```

### 3.2 Responsabilidades por capa

- **`config/`**: `entorno.ts` centraliza variables de configuración sin leer `.env` desde otras capas; `basedatos.ts` gestiona el pool de PostgreSQL y la obtención de clientes dedicados para transacciones.
- **`types/` y `utils/`**: definen interfaces y DTOs en español en TypeScript estricto sin `any` (`autenticacion.ts`, `cooperativa.ts`, `producto.ts`, `pedido.ts`) y clases/fábricas de errores de dominio tipados (`errores.ts`).
- **`middlewares/`**:
  - `autenticacion.middleware.ts`: valida el JWT (`401`).
  - `autorizacion.middleware.ts`: separa la verificación de rol (`403`) de la autenticación.
  - `validacionPedido.middleware.ts`: valida parámetros, enteros positivos, no duplicidad de ítems, estados del catálogo y rechazo de campos prohibidos (`400`).
  - `error.middleware.ts`: manejo centralizado de errores HTTP y protección frente a fugas de información en `500`.
- **`routes/`**: `index.ts` y `pedidos.routes.ts` declaran los endpoints y encadenan middlewares antes del controlador.
- **`controllers/`**: `pedidos.controller.ts` extrae el usuario autenticado (JWT) y los datos validados, delega en el servicio y emite `201`/`200` o propaga errores mediante `next(error)` sin lógica de negocio ni SQL.
- **`services/`**: `pedidos.service.ts` concentra todas las reglas de negocio, verificación de pertenencia, máquina de estados y coordinación transaccional (incluyendo orden determinístico de bloqueo/actualización de productos para evitar *deadlocks* al confirmar), sin acceder a `req`/`res`.
- **`models/`**: `cooperativas.model.ts`, `productos.model.ts` y `pedidos.model.ts` ejecutan exclusivamente consultas SQL parametrizadas. La consulta de pertenencia usuario–cooperativa en `cooperativas.model.ts` **deberá verificarse contra el esquema físico real de la base de datos antes de implementarla**, sin asumirlo previamente.
- **`tests/`**: `pedidos.service.test.ts` (pruebas unitarias de negocio, transiciones y transacciones) y `pedidos.routes.test.ts` (pruebas de integración HTTP por endpoint y código de estado).

### 3.3 Flujo de una petición hasta la base de datos

1. `app.ts` → `routes/index.ts` → `pedidos.routes.ts` enrutan la petición.
2. `autenticacion.middleware.ts` verifica el JWT (`401` si falla).
3. `validacionPedido.middleware.ts` valida formato, IDs enteros positivos, duplicados y campos prohibidos (`400` si falla).
4. `autorizacion.middleware.ts` verifica habilitación general de rol (`403` si falla).
5. `pedidos.controller.ts` invoca a `pedidos.service.ts`.
6. `pedidos.service.ts` consulta existencia (`404`), pertenencia en BD (`403`), validez de transición (`409`), permisos de acción (`403`) y reglas de negocio/inventario (`409`), apoyándose en `models/*.model.ts` con consultas parametrizadas (y transacción atómica al crear o confirmar).
7. Si todo tiene éxito, el controlador responde `201` o `200`; ante cualquier fallo, `next(error)` delega en `error.middleware.ts`.

---

## 4. Validaciones y manejo de errores (Paso 4)

### 4.1 Orden oficial de validación aprobado

Toda petición sigue esta precedencia determinística:

1. **Autenticación** (`401 Unauthorized`)
2. **Entrada** (`400 Bad Request`)
3. **Existencia** (`404 Not Found`)
4. **Pertenencia** (`403 Forbidden`)
5. **Transición** (`409 Conflict`)
6. **Permisos correspondientes y reglas de negocio/inventario** (`403 Forbidden` / `409 Conflict`)

### 4.2 Tabla consolidada de validaciones por endpoint

| Endpoint | Validaciones de entrada (`400`) | Autenticación y autorización (`401` / `403`) | Existencia (`404`) y reglas de negocio (`409`) | Éxito |
| :--- | :--- | :--- | :--- | :--- |
| **`POST /pedidos`** | • Body no vacío con `cooperativa_id` e `items`.<br>• `cooperativa_id`, `producto_id` y `cantidad` enteros `> 0`.<br>• `items` no vacío y sin `producto_id` duplicados.<br>• Rechazo de `consumidor_id`, `precio`, `precio_unitario`, `descuento`, `total` y `estado`. | • `401`: sin JWT o JWT inválido/expirado.<br>• `403`: usuario autenticado sin rol `consumidor`. | • `404`: cooperativa o algún producto inexistente.<br>• `409`: cooperativa inactiva, algún producto inactivo o productos de distintas cooperativas. | `201 Created` |
| **`GET /pedidos/:id`** | • Parámetro `:id` entero positivo (`> 0`). | • `401`: sin JWT o JWT inválido/expirado.<br>• `403`: consumidor intentando ver pedido ajeno, o usuario de cooperativa sin pertenencia verificada en BD. | • `404`: pedido inexistente. | `200 OK` |
| **`PATCH /pedidos/:id/estado`** | • Parámetro `:id` entero positivo (`> 0`).<br>• Body con único campo `estado` perteneciente al catálogo (`pendiente`, `confirmado`, `en_preparacion`, `entregado`, `cancelado`), sin campos extra. | • `401`: sin JWT o JWT inválido/expirado.<br>• `403`: usuario sin relación con el pedido; consumidor intentando confirmar/avanzar; cooperativa intentando cancelar un pedido `pendiente`. | • `404`: pedido inexistente.<br>• `409`: estado destino `"pendiente"`; cancelar tras `confirmado`; transición no permitida; cooperativa/producto inactivo o stock insuficiente al confirmar (con rollback). | `200 OK` |

### 4.3 Tabla de códigos HTTP

| Código | Uso en la API de Pedidos |
| :--- | :--- |
| **`200 OK`** | Consulta exitosa (`GET /pedidos/:id`) y cambio de estado exitoso (`PATCH /pedidos/:id/estado`). |
| **`201 Created`** | Creación exitosa de pedido en estado `pendiente` (`POST /pedidos`). |
| **`400 Bad Request`** | Error sintáctico o de contrato de entrada (IDs inválidos, cantidades inválidas, duplicados, campos prohibidos o desconocidos). |
| **`401 Unauthorized`** | Token JWT ausente, malformado, inválido o expirado. |
| **`403 Forbidden`** | Rol no permitido, falta de pertenencia al pedido/cooperativa en BD, consumidor intentando confirmar o cooperativa intentando cancelar. |
| **`404 Not Found`** | Cooperativa, producto o pedido inexistente. |
| **`409 Conflict`** | Conflicto de negocio o máquina de estados (entidad inactiva, mezcla de cooperativas, destino `"pendiente"` en `PATCH`, cancelación post-confirmación, transición inválida o stock insuficiente al confirmar). |
| **`500 Internal Server Error`** | Fallo inesperado del servidor o base de datos, con mensaje genérico y sin exponer trazas, SQL, credenciales ni variables de entorno. |

### 4.4 Ejemplos JSON de error

**`400 Bad Request`**
```json
{
  "error": {
    "codigo": "VALIDACION_ENTRADA",
    "mensaje": "No se permiten productos duplicados en el pedido"
  }
}
```

**`401 Unauthorized`**
```json
{
  "error": {
    "codigo": "NO_AUTENTICADO",
    "mensaje": "Token de autenticación ausente o inválido"
  }
}
```

**`403 Forbidden`**
```json
{
  "error": {
    "codigo": "NO_AUTORIZADO",
    "mensaje": "Su rol no está autorizado para realizar esta transición de estado"
  }
}
```

**`404 Not Found`**
```json
{
  "error": {
    "codigo": "RECURSO_NO_ENCONTRADO",
    "mensaje": "Pedido no encontrado"
  }
}
```

**`409 Conflict`**
```json
{
  "error": {
    "codigo": "CONFLICTO_NEGOCIO",
    "mensaje": "Stock insuficiente para confirmar el pedido"
  }
}
```

**`500 Internal Server Error`**
```json
{
  "error": {
    "codigo": "ERROR_INTERNO",
    "mensaje": "Error interno del servidor"
  }
}
```

### 4.5 Matriz de pruebas recomendada (`api/tests/`)

- **`POST /pedidos`**: body vacío/incompleto (`400`), IDs inválidos (`400`), cantidades inválidas (`400`), productos duplicados (`400`), envío de precio o `consumidor_id` desde frontend (`400`), sin token (`401`), rol no consumidor (`403`), cooperativa/producto inexistente (`404`), cooperativa/producto inactivo (`409`), mezcla de cooperativas (`409`), creación exitosa con precio de BD y `consumidor_id` del JWT (`201`).
- **`GET /pedidos/:id`**: ID inválido (`400`), no autenticado (`401`), pedido inexistente (`404`), consumidor consultando pedido ajeno (`403`), usuario de cooperativa sin pertenencia en BD (`403`), consulta exitosa por consumidor dueño o miembro verificado de cooperativa (`200`).
- **`PATCH /pedidos/:id/estado`**: ID o estado inválido (`400`), no autenticado (`401`), pedido inexistente (`404`), usuario ajeno (`403`), destino `"pendiente"` (`409`), cancelación tras confirmación (`409`), transiciones no permitidas (`409`), consumidor intentando confirmar (`403`), cooperativa intentando cancelar en `pendiente` (`403`), stock insuficiente con reversión transaccional (`409`), confirmación exitosa con descuento atómico (`200`), cancelación por consumidor en `pendiente` (`200`).
- **Centralización de errores**: excepción simulada en BD responde `500` sin filtrar información sensible.
