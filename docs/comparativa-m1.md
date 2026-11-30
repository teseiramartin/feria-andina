
# Comparativa M1 · calcularTotal

## Herramientas usadas

- Herramienta A: Google Antigravity.
- Herramienta B: GitHub Copilot (Copilot Fusion).

Utilicé el mismo prompt en ambas herramientas, partiendo
del mismo commit base y trabajando en ramas independientes:

- `comparativa/antigravity`
- `comparativa/copilot`

Ambas herramientas tuvieron acceso a las instrucciones
del proyecto definidas en AGENTS.md.

## Prompt utilizado

> Creá la función calcularTotal(items) en
> web/src/carrito/calcularTotal.ts.
> Cada item tiene { precio: number; cantidad: number;
> descuento?: number }, donde descuento va de 0 a 1.
> Devolvé el total redondeado a 2 decimales.
> Si alguna cantidad es negativa, lanzá un Error con
> el mensaje "Cantidad inválida".
> Agregá tests con Vitest para: carrito vacío,
> un producto con descuento y cantidad negativa.

## Comparación

| Criterio | Antigravity | GitHub Copilot |
|---|---|---|
| Tiempo hasta una versión aceptable | 40 segundos aproximadamente | 46 segundos |
| Correcciones necesarias | Ninguna para los casos solicitados | Ninguna para los casos solicitados, aunque detecté un problema de redondeo |
| Tests | 3 de 3 aprobados | 3 de 3 aprobados |
| Cobertura de casos borde | Carrito vacío y cantidad negativa | Carrito vacío, cantidad negativa y redondeo |
| Fidelidad a AGENTS.md | Respetó el tipado, los nombres en español y la estructura del proyecto | Respetó el tipado, los nombres en español y la estructura del proyecto |
| Implementación | Utilizó for...of | Utilizó some() y reduce() |
| Documentación | Incluyó JSDoc | No agregó documentación adicional |
| Redondeo | Utilizó Number.EPSILON | Utilizó Math.round directamente |

El tiempo de Antigravity fue estimado de memoria, mientras que el de GitHub Copilot fue de 46 segundos, según el registro de ejecución de la herramienta y la medición con cronómetro.

Debido a que los tiempos no fueron registrados bajo las mismas condiciones, no considero que la diferencia sea suficiente para determinar cuál herramienta es más rápida.
Ejecuté manualmente los tests de ambas implementaciones
para verificar los resultados.

## Qué acepté, qué corregí y por qué

Acepté ambas implementaciones iniciales porque cumplen
con los tres casos de prueba solicitados y respetan
las convenciones principales del proyecto.

Antigravity realiza la validación y el cálculo en un
solo recorrido mediante for...of. También documenta
la función y exporta la interfaz ItemCarrito.

Copilot utiliza some() para validar las cantidades
y reduce() para calcular el total. Su implementación
es más compacta y separa la validación del cálculo.

Una diferencia que considero importante es que Copilot
incluyó un test que verifica tanto el descuento como
el redondeo, mientras que el test de Antigravity
utiliza valores que no requieren redondeo.

### Revisión del redondeo

Al revisar el código generado, encontré una diferencia
en la forma de redondear los resultados.

Copilot:

```typescript
Math.round(total * 100) / 100;
```

Antigravity:

```typescript
Math.round((total + Number.EPSILON) * 100) / 100;
```

Para comprobar esta diferencia, ejecuté manualmente
las siguientes expresiones con Node.js:

```javascript
console.log(Math.round(1.005 * 100) / 100);
// Resultado: 1

console.log(Math.round((1.005 + Number.EPSILON) * 100) / 100);
// Resultado: 1.01
```

El resultado matemático esperado es 1.01.

Esto demuestra que aprobar todos los tests solicitados
no garantiza que la implementación sea correcta
en todos los escenarios.

Number.EPSILON ayuda a mitigar determinados problemas
de precisión decimal, aunque no es una solución
universal para cálculos monetarios.

Como mejora, agregaría un test específico para este
caso y revisaría la estrategia de redondeo de Copilot.

Decidí conservar el código original de ambas herramientas
en sus respectivas ramas para mantener una comparación
transparente y reproducible.

[Evidencia de la prueba de redondeo](evidencias/copilot/redondeo.png)

## Un caso borde que el prompt no contemplaba

El prompt indica que el descuento debe estar entre
0 y 1, pero no especifica qué hacer cuando se recibe
un descuento fuera de ese rango.

Por ejemplo:

```typescript
calcularTotal([
  { precio: 100, cantidad: 1, descuento: 1.5 }
]);
```

Ambas implementaciones devolverían un total negativo,
lo cual no sería válido para un carrito de compras.

Como mejora, agregaría una validación del rango
del descuento y sus correspondientes tests.

Antes de implementar esa validación, definiría
el comportamiento esperado como regla de negocio.

## Para qué tarea usaría cada herramienta

### Antigravity

Lo utilizaría para tareas que requieren generar
funcionalidades nuevas, analizar la estructura de
un proyecto y producir implementaciones documentadas.

En este ejercicio valoré la claridad del código,
la documentación y el tratamiento del redondeo.

### GitHub Copilot

Lo utilizaría para tareas cotidianas de desarrollo,
refactorización, generación de tests y modificaciones
puntuales dentro del editor.

En este ejercicio valoré su integración con VS Code,
la revisión previa del proyecto y la verificación
adicional de TypeScript.

## Evidencias

### Antigravity

- [Resultado de los tests](evidencias/antigravity/tests.png)

### GitHub Copilot

- [Prompt, implementación y respuesta final](evidencias/copilot/respuestas.png)
- [Proceso de implementación](evidencias/copilot/proceso.png)
- [Resultado de los tests y verificación de TypeScript](evidencias/copilot/tests.png)
- [Prueba manual de redondeo](evidencias/copilot/redondeo.png)

## Conclusión

Ambas herramientas fueron capaces de resolver
la tarea y generar los tests solicitados.

Sin embargo, la revisión manual permitió detectar
diferencias en la implementación, la cobertura
de los tests y el tratamiento de la precisión decimal.

Considero que las herramientas de IA ayudan a reducir
el tiempo de desarrollo, pero sigue siendo necesario
revisar el código, validar los resultados y aplicar
criterio técnico antes de aceptar una solución.
