# Feria Andina · Instrucciones para agentes de IA

## Stack
- Frontend: React + TypeScript + Redux Toolkit + MUI (carpeta /web).
- Backend: Node.js + Express + PostgreSQL (carpeta /api).
- Arquitectura MVC con una capa de servicios en el backend.

## Comandos
- Instalar dependencias: npm install
- Correr tests: npm test
- Revisar estilo: npm run lint

## Convenciones
- TypeScript estricto: no usar `any`.
- Nombres del dominio en español: producto, pedido, cooperativa.
- Commits con Conventional Commits (feat:, fix:, docs:, test:, refactor:).
- Organizar el código fuente dentro de las carpetas src de ambos proyectos.
- Verificar la compatibilidad de versiones de las tecnologías y dependencias.
- Evitar duplicación de código y mantener una separación clara de responsabilidades.

## Arquitectura del backend
- Routes: definir los endpoints de la API.
- Controllers: gestionar las peticiones y respuestas HTTP.
- Services: centralizar la lógica de negocio y sus reglas.
- Models: gestionar el acceso a la base de datos.
- Middlewares: gestionar autenticación, autorización, validaciones y errores.
- Config: centralizar las configuraciones del proyecto.

Los controladores deben delegar la lógica de negocio a los servicios, y los servicios deben utilizar los modelos para acceder a la base de datos.

## Arquitectura del frontend
- Components: componentes reutilizables.
- Pages: pantallas de la aplicación.
- Services: centralizar las peticiones HTTP a la API.
- Store: gestionar el estado global mediante Redux Toolkit.
- Hooks: lógica reutilizable de React.
- Types: interfaces y tipos de TypeScript.

Evitar realizar peticiones HTTP directamente desde los componentes y almacenar en Redux únicamente el estado que lo requiera.

## Seguridad
- Utilizar JWT para la autenticación.
- Utilizar bcrypt para generar y verificar hashes de contraseñas.
- Separar autenticación y autorización mediante middlewares.
- Validar los datos recibidos por la API.
- Utilizar consultas SQL parametrizadas.
- Centralizar el manejo de errores.
- No exponer credenciales, contraseñas ni información sensible.
- Evitar que los usuarios puedan asignarse roles privilegiados durante el registro.

## No hacer
- No agregar, instalar ni actualizar dependencias sin autorización previa.
- No leer ni modificar archivos .env.
- No cambiar la estructura de carpetas existente sin autorización.
- No modificar funcionalidades ajenas a la tarea solicitada.
- No realizar commits sin autorización.

## Forma de trabajo
- Analizar el proyecto antes de realizar cambios.
- Proponer un plan de implementación antes de generar código.
- Justificar las decisiones técnicas importantes.
- Verificar que los cambios no afecten funcionalidades existentes.
- Ejecutar las verificaciones disponibles de compilación, linting y tests.
- Informar qué archivos fueron modificados y qué verificaciones se realizaron.
