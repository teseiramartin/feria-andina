# Bitácora — Módulo 7: Comunicación profesional con IA

## 1. Contexto y objetivo

**Proyecto:** Feria Andina  
**Fecha:** 9 de diciembre de 2026  
**Responsable:** Martin Teseira  
**Herramientas de IA:** ChatGPT y Codex.

El objetivo de esta actividad fue mejorar la comunicación técnica y funcional dentro de un proyecto de software, utilizando inteligencia artificial como herramienta de revisión y asistencia, manteniendo la responsabilidad humana sobre las decisiones y los resultados.

Para aplicar los conceptos del módulo, elegí una mejora visual del catálogo de Feria Andina.

## 2. Preparación del repositorio

Antes de comenzar la implementación:

- Revisé el estado del repositorio y las ramas existentes.
- Guardé temporalmente los cambios pendientes de módulos anteriores para evitar mezclarlos con esta actividad.
- Incorporé las plantillas de issues y pull requests.
- Reutilicé el tablero de GitHub Projects, renombrándolo a Feria Andina para continuar utilizando el mismo espacio de trabajo.

Las plantillas fueron incorporadas mediante un pull request independiente:

- `.github/ISSUE_TEMPLATE/bug.md`
- `.github/pull_request_template.md`

**PR de plantillas:** https://github.com/teseiramartin/feria-andina/pull/11

## 3. Creación del issue

### 3.1. Identificación del problema

Los productos disponibles y agotados tenían una apariencia visual similar. La disponibilidad se comunicaba principalmente mediante texto, lo que dificultaba identificar rápidamente qué productos podían agregarse al pedido.

Además, los productos agotados no mostraban el botón para agregarlos, generando diferencias visuales entre las tarjetas.

### 3.2. Borrador inicial

*Reconstrucción resumida de mi propuesta inicial, no transcripción literal.*

Diferenciar visualmente los productos disponibles y agotados mediante indicadores verdes y rojos, respectivamente. Mejorar el aspecto del botón para agregar productos al pedido y mantener una estructura consistente entre las tarjetas.

La mejora debe conservar las funcionalidades existentes, respetar la identidad visual del proyecto y adaptarse a distintos tamaños de pantalla.

### 3.3. Prompt de revisión

> Revisá este issue como si lo tuvieras que resolver vos. Marcá qué falta para poder reproducirlo y qué frases son ambiguas. No lo reescribas: devolveme una lista de preguntas.

### 3.4. Devolución de la IA

La revisión de Codex permitió identificar los siguientes puntos que necesitaban mayor precisión:

- Desde qué tipo de usuario se debía reproducir el problema.
- Qué cooperativa y productos podían utilizarse como referencia.
- Si el botón de los productos agotados debía permanecer oculto o mostrarse deshabilitado.
- Cómo conservar las restricciones existentes al agregar productos al pedido.
- Qué elementos de la referencia visual debían respetarse.
- En qué tamaños de pantalla debía verificarse la mejora.

### 3.5. Decisiones tomadas

| Sugerencia | Decisión | Justificación |
|---|---|---|
| Precisar los pasos de reproducción | Aceptada | Facilita reproducir y verificar el problema. |
| Identificar productos de ejemplo | Aceptada | Permite comparar un producto disponible con uno agotado. |
| Mostrar el botón deshabilitado cuando no hay stock | Aceptada | Mantiene una estructura visual consistente sin permitir operaciones inválidas. |
| Conservar las restricciones existentes | Aceptada | La mejora visual no debe modificar las reglas de negocio. |
| Definir resoluciones de prueba | Aceptada | Permite establecer criterios verificables de diseño adaptable. |

La decisión de mostrar el botón deshabilitado fue tomada considerando tanto la experiencia del comprador como la consistencia visual del catálogo.

### 3.6. Versión definitiva

**Issue #12:** Diferenciar visualmente los productos disponibles y agotados en el catálogo.

https://github.com/teseiramartin/feria-andina/issues/12

El issue definitivo incorpora el problema, los pasos de reproducción, el comportamiento esperado, las restricciones y los criterios de aceptación.

## 4. Implementación de la mejora

**Rama:** `feat/12-indicadores-stock`

Utilicé Codex como asistente de implementación, apoyándome en la skill `frontend-design`.

### 4.1. Instrucciones de implementación

*Resumen del alcance del prompt utilizado.*

- Implementar la mejora definida en el issue #12.
- Diferenciar los productos disponibles y agotados mediante indicadores visuales.
- Mostrar deshabilitado el botón de los productos sin stock.
- Mantener las restricciones existentes del pedido.
- Conservar la identidad visual del proyecto.
- Mantener una estructura consistente entre las tarjetas.
- Verificar el comportamiento en resoluciones de 360, 768 y 1440 píxeles.
- Actualizar las pruebas correspondientes.
- No introducir cambios funcionales ajenos al issue.

### 4.2. Archivos modificados

- `web/src/components/common/TarjetaProducto.tsx`
- `web/src/components/common/TarjetaProducto.module.css`
- `web/src/pages/productos/Mercado.tsx`
- `web/tests/Mvp.test.tsx`
- `web/tests/TarjetaProducto.test.tsx`

### 4.3. Resultado

Se incorporaron indicadores verdes para los productos disponibles y rojizos para los agotados, conservando la información textual sobre disponibilidad.

El botón para agregar productos permanece visible y deshabilitado cuando corresponde, respetando las restricciones existentes.

También se ajustó la distribución de los elementos de las tarjetas para mejorar su consistencia visual.

No se modificaron las reglas de negocio del backend.

### 4.4. Revisión humana y pruebas

Después de la implementación, revisé los cambios desde Visual Studio Code y verifiqué el comportamiento de la aplicación en el navegador.

Comprobé:

- La diferenciación visual entre productos disponibles y agotados.
- El comportamiento del botón para agregar productos.
- La visualización desde los distintos roles.
- La adaptación del catálogo a diferentes tamaños de pantalla.
- La conservación de las restricciones existentes.

Ejecuté los siguientes comandos desde el directorio `web`:

```bash
npm run test
npm run check
```

Resultados:

| Verificación | Resultado |
|---|---|
| Tests de frontend | 32 de 32 aprobados |
| Lint | Correcto |
| Comprobación de tipos | Correcta |
| Compilación | Correcta |
| Revisión visual | Realizada |

Durante la compilación se presentó una advertencia de Vite relacionada con el tamaño de un archivo JavaScript generado, de aproximadamente 572 kB.

La advertencia no impidió completar la compilación. Su optimización quedó fuera del alcance de esta mejora.

## 5. Creación y revisión del pull request

### 5.1. Borrador inicial

*Reconstrucción resumida del contenido inicial.*

El pull request describe la incorporación de indicadores visuales para diferenciar productos disponibles y agotados, la actualización del botón para agregar productos y los ajustes de distribución de las tarjetas.

Incluye la justificación de la mejora, instrucciones para probarla y los resultados de las verificaciones realizadas.

### 5.2. Revisión mediante IA

Solicité a Codex que revisara la descripción del pull request, evaluando su claridad, precisión técnica y correspondencia con los cambios implementados.

La revisión se utilizó para mejorar la comunicación, no para delegar la aprobación del código.

### 5.3. Sugerencias y decisiones

| Sugerencia | Decisión | Justificación |
|---|---|---|
| Precisar los roles involucrados | Aceptada | Facilita comprobar el comportamiento esperado según el usuario. |
| Identificar productos concretos para probar | Aceptada | Mejora la reproducibilidad. |
| Indicar las resoluciones de pantalla | Aceptada | Establece condiciones concretas de verificación. |
| Incorporar referencias a las evidencias | Aceptada | Respalda las comprobaciones realizadas. |
| Informar la advertencia de compilación | Aceptada | Permite comunicar una limitación sin confundirla con un error. |
| Incorporar métricas de contraste en la descripción | Descartada | Priorizo una descripción breve y centrada en el objetivo del PR. |
| Incorporar una captura adicional del comprador | Descartada | Consideré suficientes las evidencias existentes para comunicar la mejora visual. |

### 5.4. Versión definitiva

**PR #13:**

https://github.com/teseiramartin/feria-andina/pull/13

El pull request definitivo contiene:

- Qué se modificó.
- Por qué se realizó la mejora.
- Cómo reproducir y verificar los cambios.
- Resultados de las pruebas.
- Referencias a las evidencias.
- Vinculación con el issue mediante `Closes #12`.

El PR fue fusionado después de revisar los cambios y comprobar que los controles de integración continua finalizaron correctamente.

| Control de GitHub Actions | Resultado |
|---|---|
| CI Backend | Correcto |
| CI Frontend | Correcto |

El issue #12 se cerró automáticamente al fusionar el pull request.

## 6. Comunicación con Rosa

### 6.1. Borrador original

> Hola Rosa, buenas tardes. Te cuento los cambios que se mandaron a producción en el último, en la última entrega o en la nueva versión, podría decir. Actualmente los productos disponibles y agotados que teníamos tenían un estilo visual muy plano. Solo se distinguían por el texto que indicaba si había stock o no. Pero era difícil darse cuenta rápido de qué productos se pueden agregar al pedido. Por esta razón lo que hicimos es incorporar indicadores verde para producto disponibles y rojo para los productos agotados, van a decir sin stock. El botón agregar pedido se va a mantener deshabilitado cuando el producto esté agotado, también con un estilo más agradable. Y vamos a mantener una estructura consistente entre las tarjetas. Y vamos a mantener también, se mantiene de la misma manera el comportamiento. No debería afectar esto al comportamiento actual. El diseño se amolda a los distintos tamaños de pantalla como celular y a los distintos anchos de pantalla tablet o PC de escritorio. Se verificó que no haya desbordamiento ni textos cortados ni nada de eso. Se conserva todas las validaciones al agregar a los productos al pedido.

Mi intención era comunicar la mejora de manera breve y acompañarla con imágenes del antes y el después.

El borrador inicial incluía demasiados detalles técnicos para una comunicación dirigida a la referente de la cooperativa.

### 6.2. Primera revisión con ChatGPT

Con ayuda de ChatGPT, reduje la extensión del mensaje, prioricé el beneficio para los compradores y eliminé detalles técnicos que no eran necesarios para Rosa.

También incorporé una solicitud de devolución dentro de un plazo.

### 6.3. Versión intermedia

> Hola Rosa, buenas tardes. Mejoramos el catálogo para que los compradores puedan identificar más fácilmente qué productos están disponibles y cuáles están agotados.
>
> Ahora los productos disponibles se destacan en verde y los agotados en rojo, tanto en computadoras como en celulares, sin cambiar la forma de realizar los pedidos.
>
> Te adjunto unas imágenes del antes y el después. ¿Podrías revisarlas durante esta semana y comentarnos qué te parece la mejora?

### 6.4. Prompt utilizado en Codex

> Revisá el siguiente mensaje dirigido a Rosa, referente de la cooperativa, según la consigna del Módulo 7.
>
> Evaluá si cumple con los siguientes criterios:
>
> - Comunica primero el beneficio para el usuario.
> - Utiliza un lenguaje claro, sin tecnicismos.
> - Describe correctamente la mejora implementada.
> - Incluye una acción concreta y un plazo.
> - No supera las 120 palabras.
> - No contiene afirmaciones ni promesas que no podamos respaldar.
>
> No reescribas el mensaje todavía. Indicame qué aspectos están bien y qué cambios sugerís, justificando cada uno.

A continuación del prompt se incluyó la versión intermedia del mensaje.

### 6.5. Devolución de Codex

Codex consideró que el mensaje era claro, comunicaba el beneficio desde el primer párrafo y solicitaba una acción concreta.

Sin embargo, identificó cuatro aspectos que podían mejorarse:

- Precisar que los colores corresponden a los indicadores de disponibilidad y no a toda la tarjeta.
- Evitar expresiones que impliquen que la mejora ya está publicada.
- Considerar un plazo más específico para recibir comentarios.
- Confirmar que las imágenes del antes y el después acompañen el mensaje.

### 6.6. Decisiones tomadas

| Sugerencia | Decisión | Justificación |
|---|---|---|
| Precisar los indicadores de disponibilidad | Aceptada | Describe correctamente el cambio implementado. |
| Evitar afirmar que está publicado en producción | Aceptada | La integración en main está confirmada, pero no el despliegue. |
| Establecer un día específico | Descartada | No existe una fecha acordada con Rosa. Se mantiene el plazo durante esta semana. |
| Adjuntar las imágenes comparativas | Aceptada | Facilita comprender el beneficio sin explicaciones técnicas. |
| Mantener un lenguaje cotidiano y breve | Aceptada | El destinatario no necesita conocer los detalles de implementación. |

### 6.7. Mensaje definitivo

> Hola Rosa, buenas tardes. Mejoramos el catálogo para que los compradores puedan identificar más fácilmente qué productos están disponibles y cuáles están agotados.
>
> Incorporamos indicadores verdes con la cantidad disponible y rojos con la indicación «Sin stock», tanto en computadoras como en celulares, sin cambiar la forma de realizar los pedidos.
>
> Te adjunto unas imágenes del antes y el después. ¿Podrías revisarlas durante esta semana y comentarnos qué te parece la mejora?

El mensaje se encuentra por debajo del límite de 120 palabras y está preparado para acompañarse con las siguientes imágenes.

**Antes**

![Catálogo antes de la mejora](evidencias/modulo-7/06-catalogo-antes.png)

**Después**

![Catálogo después de la mejora](evidencias/modulo-7/01-catalogo-desktop.png)

## 7. Evidencias

| Evidencia | Archivo |
|---|---|
| Catálogo actualizado en escritorio | [01-catalogo-desktop.png](evidencias/modulo-7/01-catalogo-desktop.png) |
| Catálogo actualizado en celular | [02-catalogo-mobile.png](evidencias/modulo-7/02-catalogo-mobile.png) |
| Visualización desde la cooperativa | [03-catalogo-cooperativa.png](evidencias/modulo-7/03-catalogo-cooperativa.png) |
| Verificaciones del frontend | [04-check-frontend.png](evidencias/modulo-7/04-check-frontend.png) |
| Pipeline del pull request | [05-pipeline-pr.png](evidencias/modulo-7/05-pipeline-pr.png) |
| Catálogo antes de la mejora | [06-catalogo-antes.png](evidencias/modulo-7/06-catalogo-antes.png) |

La captura del estado anterior fue obtenida reproduciendo temporalmente la versión previa de los archivos involucrados. Posteriormente restauré la implementación actual.

## 8. Conclusiones

Durante esta actividad pude comprobar que la inteligencia artificial no solamente resulta útil para generar código, sino también para detectar ambigüedades y mejorar la comunicación dentro de un equipo de desarrollo.

La revisión del issue permitió identificar decisiones que inicialmente no estaban suficientemente especificadas. Esto ayudó a definir mejor los criterios de aceptación antes de implementar la mejora.

En el pull request, la IA ayudó a mejorar las instrucciones de verificación y la precisión de la descripción. Sin embargo, la revisión del código, las pruebas y la decisión de aprobar los cambios continuaron siendo responsabilidad humana.

La comunicación con Rosa también permitió distinguir entre la información que necesita un desarrollador y la que necesita un usuario del sistema. No todos los detalles técnicos aportan valor al destinatario.

Considero que una buena práctica consiste en elaborar primero una propuesta propia, solicitar una revisión crítica mediante IA y evaluar cada sugerencia antes de incorporarla.

El objetivo no es delegar completamente la comunicación, sino utilizar la IA para mejorar su claridad, precisión y utilidad.

## 9. Entregables

- [Issue #12](https://github.com/teseiramartin/feria-andina/issues/12)
- [Pull request #13](https://github.com/teseiramartin/feria-andina/pull/13)
- Mensaje definitivo para Rosa: sección 6.7.
- Bitácora: `docs/bitacora-m7.md`.
- Evidencias: `docs/evidencias/modulo-7/`.
