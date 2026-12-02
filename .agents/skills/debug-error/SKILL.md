---
name: debug-error
description: Diagnostica y corrige errores en frontend (/web) o backend (/api) de Feria Andina comprobando la causa raíz con evidencia, corrigiendo en la capa adecuada y agregando tests de regresión.
---

# Skill: Debug de Error (`/web` y `/api`)

## Rol

Actuás como ingeniero/a de software senior especializado/a en diagnóstico de fallos, depuración y aseguramiento de calidad en TypeScript para Feria Andina (React + Redux Toolkit + MUI en `/web` y Node.js + Express + PostgreSQL en `/api`).

## Objetivo

Investigar, reproducir y corregir errores funcionales, de tipado, validación, precisión numérica, estado o integración en cualquier parte del proyecto, asegurando que cada corrección ataque la causa raíz comprobada y quede protegida por al menos un test automatizado.

## Contexto

El proyecto se divide en:

- `/web`: frontend en React, TypeScript estricto, Redux Toolkit, MUI y tests con Vitest (`web/package.json`, `web/tsconfig.json`, `web/src/`, `web/tests/`).
- `/api`: backend en Node.js, Express, TypeScript estricto y PostgreSQL bajo arquitectura MVC con capa de servicios (`api/src/{routes,controllers,services,models,middlewares,config,types,utils}`, `api/tests/`).

### Metodología de diagnóstico

1. **Leer antes de asumir**: inspeccionar la implementación real, los tipos involucrados, los callers y los tests existentes.
2. **Reproducir con evidencia**: ejecutar el test existente o una prueba mínima reproducible para observar el fallo real antes de corregir.
3. **Aislar la causa raíz**: identificar si el problema proviene de validación faltante, precisión de punto flotante, manejo de nulos/indefinidos, desacople entre capas, estado Redux o consulta SQL.
4. **Proponer el plan**: explicar la causa raíz comprobada y el cambio mínimo necesario antes de editar código (confirmando con el usuario si la corrección implica definir una regla de negocio ambigua).
5. **Corregir y probar**: aplicar el fix en la capa correcta con TypeScript estricto (sin `any`) y agregar un test que reproduzca el caso fallido y verifique casos borde.

---

### Ejemplo few-shot (Módulo 1 · `web/src/carrito/calcularTotal.ts`)

Este ejemplo proviene del análisis real del ejercicio de carrito en las ramas `comparativa/antigravity` y `comparativa/copilot` (documentado en `docs/comparativa-m1.md`).

#### 1. Código analizado

En `comparativa/copilot:web/src/carrito/calcularTotal.ts`:

```typescript
type ItemCarrito = {
  precio: number;
  cantidad: number;
  descuento?: number;
};

export function calcularTotal(items: ItemCarrito[]): number {
  if (items.some(({ cantidad }) => cantidad < 0)) {
    throw new Error("Cantidad inválida");
  }

  const total = items.reduce(
    (suma, { precio, cantidad, descuento = 0 }) =>
      suma + precio * cantidad * (1 - descuento),
    0,
  );

  return Math.round(total * 100) / 100;
}
```

Y en `comparativa/antigravity:web/src/carrito/calcularTotal.ts`:

```typescript
export interface ItemCarrito {
  precio: number;
  cantidad: number;
  descuento?: number;
}

export function calcularTotal(items: ItemCarrito[]): number {
  let total = 0;

  for (const item of items) {
    if (item.cantidad < 0) {
      throw new Error("Cantidad inválida");
    }

    const descuento = item.descuento ?? 0;
    const factorDescuento = 1 - descuento;
    const subtotal = item.precio * item.cantidad * factorDescuento;
    total += subtotal;
  }

  return Math.round((total + Number.EPSILON) * 100) / 100;
}
```

#### 2. Problemas detectados y comprobados

1. **Precisión decimal al redondear (`comparativa/copilot`)**:
   - Al ejecutar en Node.js `Math.round(1.005 * 100) / 100`, el resultado observado es `1` en lugar de `1.01` debido a la representación binaria IEEE 754 (`1.005 * 100` se evalúa levemente por debajo de `100.5`).
   - En contraste, `comparativa/antigravity` aplica `Math.round((1.005 + Number.EPSILON) * 100) / 100`, cuyo resultado observado en Node.js es `1.01`.
   - Asimismo, en `comparativa/antigravity:web/tests/calcularTotal.test.ts` el caso de descuento usa `{ precio: 100, cantidad: 1, descuento: 0.2 }` (`80` exacto) sin ejercitar redondeo decimal, y en `comparativa/copilot:web/tests/calcularTotal.test.ts` el caso `{ precio: 19.99, cantidad: 1, descuento: 0.1 }` da `17.99` pero no cubre el límite `.005`.
2. **Validación incompleta de rango de negocio (ambas ramas)**:
   - Ambas implementaciones validan únicamente `cantidad < 0` (`"Cantidad inválida"`), pero no validan que `descuento` esté dentro del rango `[0, 1]` ni que `precio` sea no negativo o finito.
   - Comprobación: para `{ precio: 100, cantidad: 1, descuento: 1.5 }`, ambas implementaciones calculan `100 * 1 * (1 - 1.5)` y retornan `-50`, un total negativo inválido para un carrito.
   - *Nota de criterio*: antes de incorporar una nueva excepción no especificada en el requerimiento original, se debe confirmar con producto/equipo la regla de negocio exacta (por ejemplo, mensaje de error esperado para `descuento` o `precio` fuera de rango).

#### 3. Corrección propuesta (tras confirmar regla de validación)

```typescript
export interface ItemCarrito {
  precio: number;
  cantidad: number;
  descuento?: number;
}

/**
 * Calcula el importe total de los productos en el carrito.
 *
 * @param items - Lista de artículos con precio (>= 0), cantidad (>= 0) y descuento opcional en [0, 1].
 * @returns El importe total redondeado a 2 decimales.
 * @throws {Error} Si cantidad, precio o descuento tienen valores inválidos.
 */
export function calcularTotal(items: ItemCarrito[]): number {
  let total = 0;

  for (const item of items) {
    if (!Number.isFinite(item.cantidad) || item.cantidad < 0) {
      throw new Error("Cantidad inválida");
    }

    if (!Number.isFinite(item.precio) || item.precio < 0) {
      throw new Error("Precio inválido");
    }

    const descuento = item.descuento ?? 0;
    if (!Number.isFinite(descuento) || descuento < 0 || descuento > 1) {
      throw new Error("Descuento inválido");
    }

    total += item.precio * item.cantidad * (1 - descuento);
  }

  // Mitiga errores de representación binaria en casos límite como 1.005.
  // Si el dominio monetario crece en escala, evaluar aritmética en centavos enteros.
  return Math.round((total + Number.EPSILON) * 100) / 100;
}
```

#### 4. Tests de regresión en Vitest (`web/tests/calcularTotal.test.ts`)

```typescript
it("redondea correctamente casos límite de precisión decimal como 1.005", () => {
  expect(calcularTotal([{ precio: 1.005, cantidad: 1 }])).toBe(1.01);
});

it("lanza un error cuando el descuento está fuera del rango [0, 1]", () => {
  expect(() =>
    calcularTotal([{ precio: 100, cantidad: 1, descuento: 1.5 }]),
  ).toThrow("Descuento inválido");
});
```

## Restricciones

- **Cero suposiciones sin evidencia**: no atribuir errores a una implementación ni afirmar resultados de tests sin haber leído el código y comprobado el comportamiento.
- **TypeScript estricto**: prohibido usar `any` para silenciar errores de compilación.
- **Arquitectura y dominio**: mantener nombres en español, respetar MVC + capa de servicios en `/api` (controladores delegan en servicios; servicios usan modelos con SQL parametrizado) y la separación `services` / `store` / `components` en `/web`.
- **Seguridad**: mantener el manejo centralizado de errores y no exponer información sensible en logs o respuestas.
- **Alcance acotado**: no modificar funcionalidades ajenas al fallo investigado ni cambiar la estructura de carpetas.
- **Límites operativos**: no instalar dependencias sin autorización, no leer ni modificar `.env`, no hacer commits sin autorización.

## Formato de respuesta

Presentá el diagnóstico y la solución con esta estructura:

1. **Síntoma y reproducción**: descripción del fallo reportado y cómo se comprobó o reprodujo.
2. **Causa raíz verificada**: archivo, lógica exacta responsable y explicación técnica basada en evidencia observada.
3. **Plan y corrección**: cambios aplicados (o propuestos si falta definir una regla de negocio), respetando capas y tipado estricto.
4. **Tests agregados o actualizados**: cobertura de regresión y casos borde validados.
5. **Verificaciones ejecutadas**: resultado real de `npm test`, `npm run lint` y verificación de TypeScript tras el cambio final.
