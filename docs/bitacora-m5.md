# Bitácora M5 · Feria Andina se verifica sola

## README

- Verifiqué el clon limpio `D:\feria-andina-verificacion-m5`, incorporando solo los dos documentos pendientes. Instalé con npm ci en api y web y preparé PostgreSQL 16 independiente en localhost:55432. Conservé las bases anteriores; la instancia temporal quedó detenida.
- Qué falló: `UNABLE_TO_VERIFY_LEAF_SIGNATURE` y `Exit handler never called!`, incluso con código 0 e instalación incompleta. Repetí npm ci con `NODE_USE_SYSTEM_CA=1`: funcionó usando la confianza de Windows, sin desactivar TLS.
- Qué corregí: comandos por proyecto, variables del proceso ante la ausencia de .env.example y de carga automática de .env, alcance implementado e incorporación de documentos sin commit. No copié dependencias ni credenciales. El capturador de salida de PostgreSQL necesitó un ajuste, sin cambiar SQL.
- Resultado: 166 tests backend (22 de integración real), 21 frontend, 15 comprobaciones HTTP; lint, typecheck y build aprobados. Cobertura: 96,46 % sentencias, 96,47 % ramas, 98,03 % funciones y 97,63 % líneas. Usé psql automatizado; no ensayé la interfaz de pgAdmin ni los prompts manuales.

## OpenAPI

- Comparé rutas, controladores, middlewares, servicios y tipos. Precisiones: `/api` pertenece al proxy; Express expone GET /productos y POST /pedidos. Documenté parámetros camelCase frente a cuerpo snake_case, arreglo frente a DTO, formatos de error distintos, autenticación y restricciones reales. Corregí la documentación, conservando la implementación.
- Redocly CLI 1.34.5 detectó dos descripciones de etiquetas faltantes. Las agregué: validación final sin errores ni advertencias, sin dependencias nuevas en el proyecto.

## PR y versión

- PR: [#4 · feat/modulo-5 hacia main](https://github.com/teseiramartin/feria-andina/pull/4). El borrador generado con describir-pr incluye qué cambia, por qué, cómo probarlo y riesgos; lo revisé y ajusté manualmente.
- Conventional Commits: `90230ac` (docs), `8b0fb10` (ci), `2dfbcc6` (chore) y los commits test indicados abajo.
- **0.1.0** es el primer corte formal del MVP acumulado, aún en desarrollo inicial; coincide con ambos package.json y OpenAPI. El [CHANGELOG](../CHANGELOG.md) usa Keep a Changelog, Unreleased y fecha 2026-12-04. El manejo del pool figura en Fixed por estabilidad; el fallo deliberado de CI no es un error del producto.

## Pipeline

CI usa Node 22.23.2, PostgreSQL 16 descartable y `contents: read`. Verifiqué [checkout v7.0.1](https://github.com/actions/checkout/releases/tag/v7.0.1) y [setup-node v7.2.0](https://github.com/actions/setup-node/releases/tag/v7.2.0) en sus repositorios oficiales y los fijé por SHA. Actionlint y la sintaxis Bash pasaron localmente. Las claves se generan en CI.

| Corrida | Duración | Backend | Frontend |
|---|---|---|---|
| [GREEN inicial · CI #1](https://github.com/teseiramartin/feria-andina/actions/runs/47413579390) | 50 s | 166/166 | 21/21 |
| [RED intencional · CI #2](https://github.com/teseiramartin/feria-andina/actions/runs/47416647823) | 55 s | 164 aprobados, 2 fallidos | 21/21 |
| [GREEN restaurado · CI #3](https://github.com/teseiramartin/feria-andina/actions/runs/47417798815) | 52 s | 166/166, incluidos 22 de integración real | 21/21 |

- RED: `021919f`, api/tests/stock.service.test.ts:11, expectativa 409 → 400. Fallaron stock 0/cantidad 1 y stock 5/cantidad 6, con código 1 y negocio intacto. Restauré 409 en `506e6a5`: 19/19 locales y archivo idéntico a main. GREEN final: **187 tests aprobados**.
- Ruleset activo **Proteccion de main - CI**: PR, checks Backend/Frontend y rama actualizada obligatorios; sin bypass, force pushes bloqueados y cero aprobaciones externas por actividad individual. GitHub bloqueó efectivamente el merge durante RED.
- Capturas revisadas, junto con los resultados comprobados por el desarrollador: [01-ci-green-inicial.png](evidencias/modulo-5/01-ci-green-inicial.png), [02-proteccion-main.png](evidencias/modulo-5/02-proteccion-main.png), [03-merge-bloqueado.png](evidencias/modulo-5/03-merge-bloqueado.png), [04-ci-red.png](evidencias/modulo-5/04-ci-red.png), [05-detalle-tests-fallidos.png](evidencias/modulo-5/05-detalle-tests-fallidos.png) y [06-ciclo-ci.png](evidencias/modulo-5/06-ciclo-ci.png).

## Automatizaciones

| Tarea | Script o IA | Por qué |
|---|---|---|
| Lint, tipos, tests y build | npm run check en api y web | Comandos fijos encadenados con &&; paran ante errores. Backend incluye integración real. |
| Controles por PR y push a main | GitHub Actions | npm ci y check automáticos; el ruleset exige resultados correctos. |
| Descripción del PR #4 | Skill describir-pr | La IA interpreta el diff y redacta; revisé y ajusté el borrador. |

- Lo que decidí no delegar ni automatizar: decisiones de negocio, revisión de código, autorización de comandos, commits, pushes, merge y entrega en Moodle. Requieren criterio y aprobación humana; la IA asistió con borradores y tareas acotadas bajo autorización.
