# Changelog

Los cambios relevantes de Feria Andina se documentan en este archivo.

El formato sigue [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) y las versiones siguen [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Login con JWT y bcrypt para consumidores y cooperativas, con asociación persistente de cada cuenta operadora.
- Catálogo activo y gestión de productos, stock y bajas lógicas por cooperativa.
- Confirmación de pedidos con descuento atómico, bandeja por usuario, preparación y entrega.
- Ventas por producto y mes de entrega con precio histórico, migración 002 y pruebas de integración del recorrido.
- Mercado con selector de cooperativas, carrito, login y pantallas privadas conectadas a la API.
- Recuperación de la sesión al recargar con `GET /auth/me` y cierre mediante `POST /auth/logout`.
- Nombre visible de la cuenta (migración 003), encabezado fijo con menú móvil y contador del carrito.
- Dashboard de solo lectura para el rol `administrador` con stock y pedidos por cooperativa (migración 004).

### Changed

- El login entrega el JWT en una cookie HttpOnly. Los clientes deben conservar la cookie en lugar de enviar `Authorization: Bearer`. El cuerpo del login contiene `usuario` y `expires_in`.
- El catálogo distingue productos disponibles y agotados. La portada se compacta en móviles y las pantallas comparten un fondo andino sutil.
- Al agregar productos como comprador, el detalle se abre automáticamente solo si cabe junto al catálogo. En móvil se abre desde el carrito.
- **Mis pedidos** y **Pedidos** de la cooperativa muestran tarjetas desplegables y cargan el historial de diez en diez, del pedido más reciente al más antiguo.
- **Ventas** permite elegir el mes de entrega o volver a **Todos los meses**.

### Security

- Las escrituras, incluidos el ingreso y el cierre de sesión, requieren `X-Feria-CSRF: 1`. La API comprueba el origen cuando el navegador lo informa.

## [0.1.0] - 2026-12-04

Primera versión formal del MVP. Consolida lo implementado hasta el módulo 5; el proyecto continúa en desarrollo inicial.

### Added

- Catálogo público por cooperativa mediante GET /productos, con paginación e interfaz que muestra precios, disponibilidad y estados de carga, error y catálogo vacío.
- Creación transaccional de pedidos pendientes mediante POST /pedidos, con validación de cantidades y stock, precios históricos y cálculos monetarios en centavos, sin reservar ni descontar existencias.
- Validación de JWT HS256 y autorización de consumidores habilitados, consultando identidad y rol en PostgreSQL.
- Scripts PostgreSQL para esquema, roles limitados, datos de ejemplo y base de integración independiente con marcador de testing.
- Tests unitarios de backend y frontend, integración real con PostgreSQL y Supertest, y reportes de cobertura del backend.
- Especificación OpenAPI de productos y pedidos, comparada con la implementación y validada formalmente.
- Pipeline de CI para PR hacia main y pushes a main, con Node 22, PostgreSQL 16 descartable y controles de lint, tipos, tests y build.
- Scripts npm check en ambos proyectos y skills de IA reutilizables, incluida describir-pr para generar borradores de PR sujetos a revisión humana.

### Changed

- Separación de la preparación de líneas y la construcción de la respuesta del pedido en funciones privadas, conservando el contrato y los límites transaccionales.

### Fixed

- Corrección del README para reflejar los comandos existentes, la instalación por proyecto y la configuración mediante variables del proceso, con verificación desde un clon limpio.
- Manejo controlado de errores de conexiones inactivas del pool PostgreSQL, con registro sanitizado para evitar cierres inesperados del proceso.
