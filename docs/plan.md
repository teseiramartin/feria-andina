# Plan de trabajo · Feria Andina

Entrega individual por excepción del docente. El plan reconstruye el trabajo de integración realizado el 4 de diciembre de 2026 y deja explícitos los pasos de publicación pendientes.

## Equipo y roles

| Persona | Rol(es) | Herramienta de IA principal |
|---|---|---|
| Autor de la entrega (`teseiramartin`) | Tech lead, frontend, backend, QA, DevOps y bitácora. Responsable de decisiones, revisión humana y entrega. | Codex, con las skills del repositorio |

## Backlog priorizado

El orden sigue las dependencias del recorrido, desde el inicio de sesión hasta el informe. Las tallas S/M/L estiman complejidad de forma retrospectiva. El Sprint 1 cubrió la API de cada historia y el Sprint 2, su integración en la web y su validación.

| # | Historia (link al issue) | Estimación | Responsable | Sprint |
|---|---|---|---|---|
| RF1 | Como comprador o persona de una cooperativa, quiero ingresar con mi cuenta para acceder a las acciones de mi rol. Issue pendiente. | M | Autor | 1 y 2 |
| RF2 | Como persona de una cooperativa, quiero publicar, editar y dar de baja mis productos para mantener actualizado el catálogo y el stock. Issue pendiente. | M | Autor | 1 y 2 |
| RF3 | Como comprador, quiero armar y confirmar un pedido de una cooperativa para comprar las unidades disponibles. Issue pendiente. | L | Autor | 1 y 2 |
| RF4 | Como persona de una cooperativa, quiero avanzar el estado de mis pedidos para registrar cuándo quedan preparados y entregados. Issue pendiente. | M | Autor | 1 y 2 |
| RF5 | Como persona de una cooperativa, quiero consultar las ventas por producto y mes para saber qué vendí y por cuánto. Issue pendiente. | M | Autor | 1 y 2 |

### Criterios de aceptación

- **RF1.** Ambos roles ingresan con cuentas habilitadas y ven su navegación correspondiente. Credenciales inválidas o una sesión vencida impiden acceder a las operaciones privadas.
- **RF2.** La cooperativa puede dar de alta, editar y dar de baja un producto propio. Un producto ajeno queda fuera de su gestión y la baja lógica lo oculta del catálogo público. Una edición con stock observado desactualizado devuelve `409`.
- **RF3.** Cada pedido pertenece a una sola cooperativa. Confirmar descuenta stock y cambia el estado a **Recibido** en una transacción. Si dos compradores disputan la última unidad, solo una confirmación prospera.
- **RF4.** La cooperativa dueña puede avanzar **Recibido → Preparado → Entregado**. Saltar o repetir un estado devuelve `409`. Un pedido ajeno devuelve `404` y una entrega registra su fecha.
- **RF5.** El panel agrega por producto y mes solo pedidos entregados de la cooperativa de la sesión. El importe usa cantidad por precio unitario histórico. El filtro mensual y la baja posterior del producto conservan el registro correspondiente de ventas.

## Sprints

- **Sprint 1, 4/12/2026.** Integración de API, migración `002` y OpenAPI. El cierre automatizado de Codex registró **180 tests**, incluidos **31 de integración** en PostgreSQL descartable.
- **Sprint 2, 4/12/2026.** Integración de la web, **27 tests automatizados** y verificación móvil de Codex. El autor probó el recorrido real con tres cuentas, dos cooperativas y el pedido **#1**. El resultado y las capturas quedaron en la [bitácora](bitacora.md#pruebas-manuales-del-mvp).

La consigna fijó la demo de 18 a 20 h y la entrega hasta las 23:59. Los sprints anteriores documentan el cierre local de ese día. La presentación de la demo queda por confirmar.

## Tablero y acuerdos del equipo

- **Tablero previsto.** GitHub Projects vinculado al repo, con vista Board y columnas **Por hacer → En curso → En revisión → Hecho**. Un issue por historia, campo de talla S/M/L, PR enlazado al issue y automatización para moverlo a **Hecho** al cerrar el issue. La consulta del 4/12 mostró cero issues y cero proyectos vinculados. [Issues](https://github.com/teseiramartin/feria-andina/issues?q=is%3Aissue) · [Projects](https://github.com/teseiramartin/feria-andina/projects)
- **Ramas y revisión.** La rama de integración actual es `feat/mvp-completo`. Para historias nuevas, la convención del módulo es `feature/<issue>-<nombre>`. En la modalidad individual el autor realiza y registra la revisión humana. Los commits siguen Conventional Commits según [AGENTS.md](../AGENTS.md).
- **CI y seguimiento.** Conservar los checks obligatorios de Backend y Frontend antes de integrar en `main`. Los puntos de seguimiento registrados fueron el cierre de la API y el recorrido final en Chrome. El cierre de la entrega requiere una corrida verde de M6 en `main` y la validación del README desde un clon limpio. [Workflow](../.github/workflows/ci.yml) · [Protección registrada en M5](bitacora-m5.md#pipeline)

## Riesgos y cómo los manejamos

| Riesgo | Qué hacemos si pasa |
|---|---|
| Pérdida de datos al migrar una base existente | Verificar el destino, hacer backup y aplicar una sola vez la migración incremental pendiente. Para integración, usar una base descartable separada. |
| Stock desactualizado o dos confirmaciones simultáneas | Revalidar y descontar stock en la misma transacción. Probar la última unidad y la confirmación repetida. |
| Datos visibles desde otra cooperativa | Derivar la pertenencia de la sesión y comprobar productos y pedidos desde una segunda cuenta. |
| Contrato distinto entre API y web o CI en rojo | Contrastar rutas con OpenAPI, resolver regresiones con evidencia y revisar los dos checks antes de integrar. |
| Falta de mediciones o evidencia al entregar | Registrar hechos y fuentes en la bitácora, marcar los tiempos faltantes y verificar los enlaces antes de publicar. |

El alcance termina en el catálogo, stock, pedidos y ventas. Pagos en línea, seguimiento de envíos, notificaciones y app nativa quedan fuera del MVP.
