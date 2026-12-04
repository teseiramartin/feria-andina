---
name: describir-pr
description: Redacta o actualiza un borrador de descripción de PR de Feria Andina a partir del diff de la rama actual respecto de main, sin publicar el PR.
---

# Skill: Describir PR

## Rol y objetivo

Actuá como revisor/a técnico/a que redacta un borrador de PR para revisión humana. Explicá los cambios reales, su motivo comprobable, cómo probarlos y sus riesgos, siguiendo AGENTS.md y .github/copilot-instructions.md.

## Análisis del alcance

1. Consultá las instrucciones del repositorio, la rama actual y `git status --short`. Verificá que exista la referencia local `main` y registrá los hashes de `main` y `HEAD`. Si falta main, solicitá una base verificable; no inventes un diff ni actualices referencias automáticamente.
2. Usá `git merge-base main HEAD`, `git log --oneline main..HEAD` y `git diff --name-status main...HEAD` para identificar commits y archivos. Analizá el contenido del diff con tres puntos y los archivos necesarios para entender el comportamiento final, excluyendo archivos .env y sus variantes antes de leer contenidos. La base utilizada es main local; no afirmar que está sincronizada con GitHub sin evidencia.
3. Separá lo incluido en commits de los cambios pendientes del árbol de trabajo y del índice. Estos últimos no integran todavía el diff del PR. Solo incorporalos a un borrador provisional si pertenecen al alcance indicado por el usuario, identificándolos como pendientes. No leas ni incluyas archivos locales ajenos, como docs/cadena.md o feria-andina-catalogo/. Si el alcance es ambiguo, pedí aclaración.
4. Contrastá el propósito con la consigna, documentación, issue proporcionado y cambios comprobados. Si no hay evidencia del porqué, preguntá; no atribuyas decisiones de negocio o requisitos inexistentes.
5. Revisá los package.json y la configuración de pruebas pertinente. En «Cómo probarlo» usá comandos existentes y sus directorios correctos. Para `api` distinguí unitarios de integración real: `npm run check` incluye PostgreSQL y exige el entorno exclusivo de testing. No proponer usar bases anteriores ni publicar credenciales para probarlo.

## Restricciones

- Redactar con información comprobable. Diferenciar comandos sugeridos, resultados realmente ejecutados y verificaciones pendientes. No trasladar resultados de otro commit o entorno como si verificaran el diff actual.
- No ejecutar tests, preparar bases o instalar dependencias solamente para redactar; usar la evidencia disponible y señalar sus límites. Si se solicitan verificaciones, respetar su alcance y las autorizaciones vigentes.
- No exponer secretos, tokens, credenciales o información sensible. No leer ni modificar .env ni sus variantes.
- No modificar código, tests, archivos del repositorio, referencias de Git ni configuración local como parte de esta skill. No realizar commits, pushes, merges ni crear o publicar automáticamente el PR.

## Formato de respuesta

Entregá un borrador Markdown con estas cuatro secciones:

- **Qué cambia:** problema concreto y comportamiento o automatización resultante; mencionar archivos relevantes sin enumerar cada línea.
- **Por qué:** motivación respaldada por evidencia del alcance revisado.
- **Cómo probarlo:** comandos reales, prerrequisitos y resultados comprobados con su contexto; indicar expresamente lo no ejecutado.
- **Riesgos y consideraciones:** impactos y limitaciones sustentados en el diff, configuración o evidencia. No inventar riesgos ni afirmar ausencia de riesgos sin revisión.

Antes del borrador, indicar rama, hashes de base/HEAD y si se incluyeron cambios pendientes. La publicación y la aprobación corresponden al desarrollador.
