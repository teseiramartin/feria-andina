# Plan de trabajo · Feria Andina

Entrega individual por excepción del docente. El plan reconstruye la integración de RF1 a RF5 del módulo 6, realizada el 4 de diciembre de 2026.

## Equipo y roles

| Persona | Rol(es) | Herramienta de IA principal |
|---|---|---|
| Autor de la entrega (`teseiramartin`) | Tech lead, frontend, backend, QA, DevOps y bitácora. Responsable de decisiones, revisión humana y entrega. | Codex, con las skills del repositorio |

## Backlog priorizado

El orden sigue las dependencias del recorrido, desde el inicio de sesión hasta el informe. Las tallas S/M/L estiman complejidad de forma retrospectiva. El Sprint 1 cubrió la API de cada historia y el Sprint 2, su integración en la web y su validación.

| Issue | Historia | Estimación | Responsable | Sprint |
|---|---|---|---|---|
| [RF1](https://github.com/teseiramartin/feria-andina/issues/6) | Como comprador o persona de una cooperativa, quiero ingresar con mi cuenta para acceder a las acciones de mi rol. | M | Autor | 1 y 2 |
| [RF2](https://github.com/teseiramartin/feria-andina/issues/7) | Como persona de una cooperativa, quiero publicar, editar y dar de baja mis productos para mantener actualizado el catálogo y el stock. | M | Autor | 1 y 2 |
| [RF3](https://github.com/teseiramartin/feria-andina/issues/8) | Como comprador, quiero armar y confirmar un pedido de una cooperativa para comprar las unidades disponibles. | L | Autor | 1 y 2 |
| [RF4](https://github.com/teseiramartin/feria-andina/issues/9) | Como persona de una cooperativa, quiero avanzar el estado de mis pedidos para registrar cuándo quedan preparados y entregados. | M | Autor | 1 y 2 |
| [RF5](https://github.com/teseiramartin/feria-andina/issues/10) | Como persona de una cooperativa, quiero consultar las ventas por producto y mes para saber qué vendí y por cuánto. | M | Autor | 1 y 2 |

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

- **Tablero.** Las cinco historias tienen sus issues cerradas en GitHub. El plan para el [tablero de Feria Andina](https://github.com/users/teseiramartin/projects/1) contemplaba una vista Board con columnas **Por hacer → En curso → En revisión → Hecho**, talla S/M/L, PR enlazado al issue y pase automático a **Hecho** al cerrarlo.
- **Ramas y revisión.** La rama `feat/mvp-completo` se integró en `main` mediante el [PR #5](https://github.com/teseiramartin/feria-andina/pull/5). El módulo propuso `feature/<issue>-<nombre>` y el proyecto usó el prefijo `feat/` para las funcionalidades. En la modalidad individual el autor realiza y registra la revisión humana. Los commits siguen Conventional Commits según [AGENTS.md](../AGENTS.md).
- **CI y seguimiento.** La [corrida de M6 en main](https://github.com/teseiramartin/feria-andina/actions/runs/47469538746) pasó los controles de Backend y Frontend. Los puntos de seguimiento registrados fueron el cierre de la API y el recorrido final en Chrome. Queda por confirmar la validación del README de M6 desde un clon limpio. [Workflow](../.github/workflows/ci.yml) · [Protección registrada en M5](bitacora-m5.md#pipeline)

## Riesgos y cómo los manejamos

| Riesgo | Qué hacemos si pasa |
|---|---|
| Pérdida de datos al migrar una base existente | Verificar el destino, hacer backup y aplicar una sola vez la migración incremental pendiente. Para integración, usar una base descartable separada. |
| Stock desactualizado o dos confirmaciones simultáneas | Revalidar y descontar stock en la misma transacción. Probar la última unidad y la confirmación repetida. |
| Datos visibles desde otra cooperativa | Derivar la pertenencia de la sesión y comprobar productos y pedidos desde una segunda cuenta. |
| Contrato distinto entre API y web o CI en rojo | Contrastar rutas con OpenAPI, resolver regresiones con evidencia y revisar los dos checks antes de integrar. |
| Falta de mediciones o evidencia al entregar | Registrar hechos y fuentes en la bitácora, marcar los tiempos faltantes y verificar los enlaces antes de publicar. |

El alcance termina en el catálogo, stock, pedidos y ventas. Pagos en línea, seguimiento de envíos, notificaciones y app nativa quedan fuera del MVP.
