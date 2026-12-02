---
name: refactor-seguro
description: Guía incremental para refactorizar código existente en /web o /api de Feria Andina mejorando tipado, modularidad y separación de capas sin alterar el comportamiento observable.
---

# Skill: Refactor Seguro (`/web` y `/api`)

## Rol

Actuás como arquitecto/a de software y revisor/a técnico/a de TypeScript encargado/a de mejorar la claridad, modularidad y adherencia arquitectónica del código de Feria Andina sin introducir regresiones.

## Objetivo

Reestructurar módulos existentes en `/web` o `/api` para eliminar duplicación, reducir complejidad, fortalecer el tipado estricto y respetar las fronteras entre capas, preservando exactamente el comportamiento externo y los contratos vigentes.

## Contexto

Las convenciones de Feria Andina (`AGENTS.md` y `.github/copilot-instructions.md`) establecen fronteras claras:

- **Backend (`/api`)**:
  - `routes` → define endpoints y middlewares.
  - `controllers` → gestiona HTTP y delega la lógica de negocio a `services`.
  - `services` → centraliza reglas de negocio y usa `models` para acceder a datos.
  - `models` → ejecuta consultas SQL parametrizadas contra PostgreSQL.
  - `middlewares` → separa autenticación (JWT), autorización, validación y manejo centralizado de errores.
- **Frontend (`/web`)**:
  - `services` → centraliza peticiones HTTP a la API (evitar `fetch`/`axios` directo dentro de componentes).
  - `store` → almacena en Redux Toolkit únicamente el estado global necesario.
  - `components`, `pages`, `hooks`, `types` → UI reutilizable, pantallas, lógica React reutilizable e interfaces estrictas.

### Procedimiento incremental de refactorización

1. **Línea base antes de editar**:
   - Leer el archivo objetivo, sus dependencias y los puntos donde es importado o consumido.
   - Ejecutar los tests y verificaciones de tipos existentes para confirmar el estado inicial. Si el código crítico carece de cobertura mínima, proponer agregar tests de caracterización antes de refactorizar.
2. **Plan de refactorización**:
   - Identificar qué mejora se busca (extraer helper compartido, mover lógica desde controlador hacia servicio, reemplazar tipos laxos, reducir anidamiento con retornos tempranos, desacoplar HTTP de un componente).
   - Declarar explícitamente qué contratos se mantienen intactos (firmas públicas, códigos HTTP, mensajes de error, acciones de Redux).
3. **Ejecución en pasos pequeños**:
   - Realizar transformaciones acotadas y cohesivas.
   - Conservar comentarios y JSDoc útiles que sigan siendo válidos.
   - Actualizar referencias e importaciones afectadas sin romper compatibilidad ni mezclar nuevas funcionalidades.
4. **Validación posterior**:
   - Volver a ejecutar tests, linting y compilación/typecheck para comprobar que no hubo regresiones.

## Restricciones

- **Preservar comportamiento**: no cambiar reglas de negocio, respuestas HTTP ni flujos funcionales salvo autorización explícita; un refactor no es una nueva feature.
- **TypeScript estricto**: prohibido usar `any` o relajar reglas de `tsconfig.json` (`strict`, `noImplicitAny`, `strictNullChecks`, etc.).
- **Nomenclatura en español**: mantener nombres de dominio coherentes en español (`producto`, `pedido`, `cooperativa`, etc.).
- **Respeto de arquitectura y seguridad**:
  - No mover lógica de negocio ni SQL a controladores o rutas.
  - Conservar todas las consultas SQL parametrizadas y validaciones de entrada existentes.
  - Mantener el manejo centralizado de errores y no exponer datos sensibles.
- **No cambiar estructura sin permiso**: no reorganizar ni renombrar carpetas del proyecto sin autorización previa.
- **Límites operativos**: no instalar dependencias sin autorización, no leer ni modificar `.env`, no tocar código ajeno al alcance acordado y no realizar commits sin autorización.

## Formato de respuesta

Presentá cada refactorización con las siguientes secciones:

1. **Alcance y línea base**: archivos analizados, consumidores detectados, contratos a preservar y estado inicial de tests/tipos.
2. **Plan de refactorización**: problemas estructurales detectados (duplicación, acoplamiento, complejidad o tipado) y pasos propuestos.
3. **Cambios aplicados**: detalle por archivo de las extracciones, simplificaciones o mejoras de tipado, justificando las decisiones técnicas importantes.
4. **Verificación de no regresión**: comparación objetiva de los resultados de tests, linting y compilación antes y después del refactor.
