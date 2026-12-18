# Cheatsheet · Feria Andina

## Cinco skills usadas en el proyecto

| Skill | Qué pedirle |
|---|---|
| [nuevo-endpoint](../.agents/skills/nuevo-endpoint/SKILL.md) | «Contrastá OpenAPI con el código y planificá ruta, validación, servicios, SQL parametrizado y tests». Se usó en el catálogo M3 y la API M6. |
| [refactor-seguro](../.agents/skills/refactor-seguro/SKILL.md) | «Acotá el cambio y comprobá que el contrato observable se conserva». Se usó para extraer la preparación de líneas y el DTO de pedidos en M4. |
| [debug-error](../.agents/skills/debug-error/SKILL.md) | «Demostrá la causa, corregí en la capa adecuada y mantené el mismo test de regresión antes y después». Se usó en SEC-01 del pool PostgreSQL. |
| [describir-pr](../.agents/skills/describir-pr/SKILL.md) | «Redactá qué cambia, por qué, cómo probarlo y qué riesgos quedan». Se usó para el borrador del PR de M5. |
| [frontend-design](../.agents/skills/frontend-design/SKILL.md) | «Conservá la identidad regional y verificá catálogo, carrito y navegación por rol en móvil». Se usó en el Mercado de M6. |

## Comandos desde la raíz

- **Instalación reproducible:** `npm --prefix api ci` y `npm --prefix web ci`. Usá la versión de Node indicada en el [README](../README.md).
- **Arranque:** `npm --prefix api run build`, luego `npm --prefix api start`. En otra terminal, `npm --prefix web run dev`.
- **Verificación rápida:** `npm --prefix api run test:unit` y `npm --prefix web run check`. En ambos proyectos podés ejecutar `lint`, `typecheck` y `build` por separado.
- **Integración:** `npm --prefix api run test:integration` o `npm --prefix api run check` con la base exclusiva de pruebas, las migraciones `001` a `004` y el marcador de prueba. [Preparación y variables](../README.md#configuración-local-de-integración-del-backend)

## Reglas y errores frecuentes

- Usá TypeScript estricto sin `any`, nombres del dominio en español y la arquitectura existente. La API pasa de rutas a controladores, servicios y modelos. En React, las peticiones van en servicios y Redux guarda el estado compartido. [AGENTS.md](../AGENTS.md)
- Validá entradas, parametrizá SQL y separá autenticación JWT y autorización. El rol y la cooperativa de una operación privada salen de la cuenta autenticada. Usá bcrypt para los hashes de contraseñas y mantené secretos fuera de Git.
- Para probar rutas privadas, conservá la cookie HttpOnly del login. Enviá `X-Feria-CSRF: 1` en las escrituras. Un `403` con `CSRF_INVALIDO` indica un problema de cabecera u origen. [Verificación de sesión](../README.md#verificar-la-sesión-al-recargar)
- Si la IA oculta el precio con stock cero o confunde catálogo vacío con cooperativa inexistente, comprobá el precio visible, `200 []` y `404`. [Catálogo M3](catalogo-m3.md#contrato-http)
- Si la propuesta valida stock solo en el borrador, probá dos confirmaciones por la última unidad y un fallo que revierta el descuento. Los mocks HTTP y la prueba contra PostgreSQL cubren etapas distintas. [Tests M6](../api/tests/mvp.routes.integration.test.ts)
- Si la IA lleva `/api` al servidor Express o usa props incompatibles con MUI 9, contrastá OpenAPI con el proxy y corré `typecheck`. [Contrato](openapi.yaml) · [Registro M6](bitacora.md)

**Cuándo reservarlo a una persona.** Decidir reglas de negocio, usar credenciales reales, autorizar dependencias o migraciones, revisar el PR, aprobar commits y publicar la entrega. Mantené los archivos `.env` fuera de la revisión y la publicación.
