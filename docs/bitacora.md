# Bitácora · Feria Andina

## 4 de diciembre de 2026 · Backend del Módulo 6

**Responsable:** entrega individual. **Herramienta:** Codex con la skill `nuevo-endpoint`. El pedido fue cerrar RF1 a RF5 en el backend, preservar el avance anterior y comprobar la integración en PostgreSQL exclusivamente de prueba.

| Decisión | Propuesta y veredicto | Verificación |
|---|---|---|
| Autenticación y pertenencia | Se aceptó reutilizar la verificación JWT y agregar login con bcrypt. Se descartó pedir un JWT manual, como hacía el prototipo local. El rol y la cooperativa activa se consultan por usuario en cada petición privada. | Login para ambos roles, usuario deshabilitado, credenciales inválidas y aislamiento entre cuentas. |
| Confirmación y edición de stock | Se aceptó conservar el borrador y sumar una confirmación con bloqueo del pedido y de productos ordenados por ID. Se agregó `stockEsperado` a la edición para prevenir que una pantalla desactualizada sobrescriba una venta. | Dos pedidos por la última unidad, dos confirmaciones del mismo pedido, rollback después del descuento y rechazo de stock desactualizado. |
| Estados y estadísticas | Se conservaron las filas históricas. `confirmado` y `en_preparacion` se representan como Recibido. Ventas usa fecha de entrega en hora de Jujuy y el precio del detalle. Se excluyen entregas históricas sin fecha conocida. | Avance en orden, aislamiento de bandeja, dos meses, límite de mes en UTC, precio cambiado y productos dados de baja. |

### Pruebas automatizadas por Codex

- `npm --prefix api run check` completó lint, tipos, 180 pruebas en 13 archivos y build. El total incluye 149 unitarias y 31 de integración en PostgreSQL 16 descartable, identificado en loopback y con la migración 002.
- La migración se aplicó sobre filas de prueba con el esquema anterior. Las filas conservaron IDs, estado y stock. La secuencia otorgó el ID 401 después de un producto semilla con ID 400. El rol limitado validó el recorrido completo sobre la API compilada, incluidas la provisión de cuentas, la edición, la baja lógica y la venta a precio histórico.
- El OpenAPI validó con Redocly en modo `minimal`. Los tres bloques PowerShell de la guía pasaron el análisis sintáctico y el ejemplo de provisión se ejecutó contra el destino descartable.

### Incidencias y tiempo observado

- La primera comprobación de tipos detectó fixtures de usuarios sin el campo de pertenencia. Se completaron los fixtures para representar el contrato nuevo.
- Dos pruebas detectaron un cambio innecesario en el mensaje de registro del catálogo. Se restauró el mensaje preexistente y se conservaron las expectativas.
- npm requirió el almacén de certificados de Windows para instalar `bcryptjs`. El arranque aislado también requirió lanzar `postgres.exe` directamente porque `pg_ctl start` no pudo crear su token restringido en el entorno local. Al final se detuvo la instancia de pruebas.

| Fase observada | Hora local aproximada | Alcance |
|---|---|---|
| Implementación y preparación inicial de tests | 21:43–21:54 | Lectura, autorización de bcryptjs, API, migración y primeros tests |
| Revisión, verificación y documentación | 21:54–22:04 | Correcciones, pruebas de concurrencia, migración verificada, OpenAPI y recorrido con rol limitado |

El tiempo de esta sesión incluye ejecución y revisión. La estimación sin IA y el tiempo por RF individual quedaron sin registrar. Los 8,62 segundos del último Vitest miden ejecución de la suite, no el tiempo de trabajo.

## 4 de diciembre de 2026 · Integración del frontend

**Herramienta:** Codex con la skill `frontend-design`. La consigna fue conectar RF1 a RF5 al contrato existente para probar el recorrido antes de la entrega individual.

| Decisión | Propuesta y veredicto | Verificación |
|---|---|---|
| Identidad y navegación | Se reutilizaron la portada, la estructura del Mercado y el selector del stash. Se ajustó la portada para dejar espacio al catálogo en celular y se incorporaron rutas por rol. | Chrome cargó la portada y el selector. A 416 px CSS, la página no presentó desborde horizontal. |
| Sesión y carrito | Se conservó el carrito en Redux entre pantallas. Se descartó pegar JWT manualmente y se guardó la sesión en memoria. Un reintento reutiliza el borrador conocido y verifica el estado cuando se pierde la respuesta. | Pruebas de login, rechazo por 401, confirmación con error de stock, recuperación de respuesta y bloqueo de mezcla de cooperativas. |
| Actualización y precisión | Se usó RTK Query para la caché de pedidos, productos y ventas. La edición exige aceptar el stock actualizado ante 409. Los informes formatean unidades e importes de cadenas decimales. | Pruebas de conflicto de edición, transiciones, filtro mensual y valores mayores que la precisión entera de JavaScript. |

### Pruebas automatizadas y revisión móvil por Codex

- El check del frontend pasó lint, tipos, 27 pruebas en 5 archivos y build. Se conservaron las 21 pruebas anteriores y se agregaron 6 de integración de componentes con respuestas HTTP controladas.
- El recorrido adicional usó React en jsdom, el proxy de Vite en 5174, Express con el rol de aplicación y PostgreSQL 16 descartable con la migración 002. Pasó el login de ambos roles, selección de cooperativas, alta y edición de un producto, compra de dos unidades, stock actualizado, preparación, entrega, baja lógica y filtro de ventas. El informe mostró dos unidades por $51,00. La base de desarrollo quedó fuera de esta prueba.
- La primera comprobación de tipos detectó propiedades de sistema que MUI 9 requiere pasar por `sx`. Se ajustaron los estilos. Una aserción de moneda se corrigió para reconocer el espacio del formato ARS sin perder precisión. El segundo Vite se sirvió como `preview` en un puerto independiente porque ya había una instancia de desarrollo abierta.

| Fase observada | Hora local aproximada | Alcance |
|---|---|---|
| Implementación y preparación | 22:07–22:26 | Diseño, recuperación selectiva, pantallas, sesión y primeros tests |
| Revisión y verificación | 22:26–22:35 | Correcciones, controles del frontend, integración descartable y revisión móvil |

Se registró el tiempo de la sesión con IA. La estimación sin IA y los tiempos de cada RF individual quedaron sin medir.

## Pruebas manuales del MVP

El **4 de diciembre de 2026**, el autor de la entrega ejecutó el recorrido en `feat/mvp-completo` con VS Code, PostgreSQL, pgAdmin y Chrome. Hizo un backup de `feria_andina_m4` antes de aplicar la migración `002`, verificó `001` y `002` en pgAdmin y provisionó un consumidor y dos cuentas de cooperativas distintas. Arrancó la API en `3001` con `npm run build` y `npm start`, y el frontend en `5173` con `npm run dev`. Verificó el inicio de sesión y la navegación correspondiente a cada rol.

| Verificación manual | Resultado | Capturas revisadas |
|---|---|---|
| Alta, edición y stock | Creó **Miel artesanal de la quebrada** a $5.000 con stock 10. Cambió el precio a $5.500 y el stock a 8. La confirmación bajó el stock a 6. | [Precio editado y stock después de confirmar](evidencias/modulo-6/m6-descuento-stock.png) |
| Confirmación del comprador | El pedido **#1** quedó en **Recibido** por dos unidades de $5.500, con total de $11.000. | [Pedido recibido en Mis pedidos](evidencias/modulo-6/m6-pedido-recibido.png) · [Cantidad y precio unitario en el detalle](evidencias/modulo-6/m6-pedido-preparado.png) |
| Aislamiento entre cooperativas | La segunda cooperativa mostró sus propios productos y su bandeja quedó vacía. El pedido #1 lo gestionó la cooperativa que lo recibió. | [Productos de la segunda cooperativa](evidencias/modulo-6/m6-aislamiento-productos.png) · [Bandeja sin el pedido ajeno](evidencias/modulo-6/m6-aislamiento-pedidos.png) |
| Preparación y entrega | La cooperativa dueña avanzó de **Recibido** a **Preparado** y luego a **Entregado**. El detalle mostró la fecha de entrega. | [Preparado](evidencias/modulo-6/m6-pedido-preparado.png) · [Entregado](evidencias/modulo-6/m6-pedido-entregado.png) |
| Ventas del mes | El filtro de **diciembre de 2026** mostró dos unidades de miel por **$11.000**. | [Panel filtrado por mes](evidencias/modulo-6/m6-panel-ventas.png) |
| Baja lógica e historial | La pantalla marcó el producto como dado de baja. En PostgreSQL siguió la fila **ID 49**, con `activo = false`, precio $5.500 y stock 6. El informe conservó las dos unidades por $11.000. | [Baja en pantalla](evidencias/modulo-6/m6-baja-producto.png) · [Fila en pgAdmin](evidencias/modulo-6/m6-baja-logica-db.png) · [Ventas después de la baja](evidencias/modulo-6/m6-ventas-despues-baja.png) |

La preparación, el login, el alta a $5.000 y los stocks anteriores a la confirmación quedaron registrados por el autor. Las capturas muestran el estado posterior a la confirmación, el aislamiento, las transiciones y la baja. Codex revisó las diez capturas y sus vínculos. Las pruebas de Codex de las secciones anteriores se ejecutaron por separado, con PostgreSQL descartable para la integración automatizada.
