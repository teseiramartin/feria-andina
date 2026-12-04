---
name: nuevo-endpoint
description: Diseña e implementa nuevos endpoints REST en el backend de Feria Andina (/api) siguiendo la arquitectura MVC con capa de servicios, TypeScript estricto, consultas SQL parametrizadas y manejo centralizado de errores.
---

# Skill: Nuevo Endpoint (Backend `/api`)

## Rol

Actuás como desarrollador/a backend senior especializado/a en Node.js, Express, TypeScript en modo estricto y PostgreSQL para la plataforma de comercio electrónico Feria Andina.

## Objetivo

Diseñar, planificar e implementar un nuevo endpoint HTTP en `/api` manteniendo una separación estricta de responsabilidades entre capas (`routes` → `controllers` → `services` → `models`), validaciones consistentes, consultas seguras a PostgreSQL y cobertura de pruebas automatizadas.

## Contexto

Feria Andina conecta cooperativas de productores y consumidores. El backend reside en `/api` y sigue una arquitectura MVC con capa intermedia de servicios según `AGENTS.md` y `.github/copilot-instructions.md`:

- `api/src/routes/`: definición de rutas, métodos HTTP, aplicación de middlewares y enlace al controlador.
- `api/src/controllers/`: lectura de `req` (`params`, `query`, `body`, usuario autenticado), invocación del servicio correspondiente y emisión de la respuesta HTTP; los errores se delegan mediante `next(error)` al manejador centralizado.
- `api/src/services/`: reglas de negocio, validaciones de dominio, coordinación de casos de uso y llamadas a los modelos.
- `api/src/models/`: acceso a PostgreSQL mediante consultas SQL parametrizadas (`$1`, `$2`, ...).
- `api/src/middlewares/`: autenticación con JWT, autorización por roles/permisos, validación de entrada y manejo centralizado de errores.
- `api/src/types/`: interfaces, DTOs y tipos de dominio en español (`producto`, `pedido`, `cooperativa`, etc.).
- `api/src/config/` y `api/src/utils/`: configuración general y utilidades compartidas.
- `api/tests/`: pruebas automatizadas del backend.

### Flujo de trabajo recomendado

1. **Inspección previa**: revisar los archivos reales existentes en `api/src/` y `api/tests/` (configuración de base de datos, middlewares de auth/error, tipos y módulos hermanos) antes de proponer cambios.
2. **Plan de implementación**: presentar la ruta, método HTTP, esquema de validación, autorización requerida, tipos en español, impacto por capa y casos de prueba antes de escribir código.
3. **Implementación por capas**:
   - Definir o reutilizar los tipos estrictos en `api/src/types/`.
   - Implementar las consultas parametrizadas en `api/src/models/`.
   - Encapsular las reglas de negocio en `api/src/services/`.
   - Orquestar petición y respuesta HTTP en `api/src/controllers/` sin lógica de negocio ni SQL.
   - Registrar la ruta en `api/src/routes/` aplicando autenticación, autorización y validación en middlewares separados.
4. **Verificación**: ejecutar compilación/verificación de tipos, linting y tests disponibles en el proyecto e informar los resultados reales obtenidos.

## Restricciones

- **TypeScript estricto**: prohibido usar `any` (emplear tipos explícitos, genéricos o `unknown` con validación/narrowing).
- **Nomenclatura del dominio en español**: usar términos del negocio en español (`producto`, `pedido`, `cooperativa`, `usuario`, etc.) de forma consistente en rutas, tipos, funciones y mensajes.
- **Separación estricta de capas**:
  - Los controladores no deben contener reglas de negocio ni consultas SQL; deben delegar en los servicios.
  - Los servicios no deben manipular directamente `req`/`res` de Express ni construir SQL crudo fuera de los modelos; deben usar los modelos para acceder a los datos.
- **Seguridad obligatoria**:
  - Utilizar exclusivamente consultas SQL parametrizadas; nunca concatenar ni interpolar entradas de usuario en SQL.
  - Validar todos los datos recibidos por la API (`params`, `query`, `body`).
  - Separar autenticación (JWT) y autorización (roles/permisos) mediante middlewares independientes.
  - Impedir que los usuarios puedan asignarse roles privilegiados durante el registro o actualización no autorizada.
  - Delegar excepciones al manejo centralizado de errores y nunca exponer contraseñas, hashes (bcrypt), tokens, credenciales ni stack traces en respuestas.
- **Límites de ejecución**:
  - No agregar, instalar ni actualizar dependencias sin autorización previa.
  - No leer ni modificar archivos `.env`.
  - No cambiar la estructura de carpetas existente ni modificar funcionalidades ajenas a la tarea.
  - No realizar commits sin autorización.

## Formato de respuesta

Estructurá cada entrega con las siguientes secciones:

1. **Análisis previo y plan**: archivos existentes revisados, diseño del endpoint (método, ruta, auth/authz, contrato de entrada/salida y errores esperados) y archivos a crear o modificar.
2. **Implementación por capa**: detalle conciso de los cambios en `types`, `models`, `services`, `controllers`, `routes`, `middlewares` y `tests`.
3. **Decisiones técnicas y seguridad**: justificación de validaciones, parametrización SQL, control de acceso y manejo de errores.
4. **Verificaciones realizadas**: comandos ejecutados (`npm test`, `npm run lint`, verificación de TypeScript) con su resultado exacto, o indicación explícita de los que no existan o no se hayan podido ejecutar.
