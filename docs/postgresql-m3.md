# PostgreSQL para M3 · Preparación manual completada

## Estado

El usuario creó manualmente desde pgAdmin la base aislada `feria_andina_m3` en PostgreSQL 16.3 y ejecutó el esquema y los datos sintéticos previamente aprobados. También verificó manualmente los conteos con `LEFT JOIN` y `COUNT(p.id)`.

El usuario informó que la base de mantenimiento `postgres` no existía y que configuró pgAdmin para conectarse mediante `template1`. Esta configuración corresponde al mantenimiento: el backend debe conectarse directamente a `feria_andina_m3`, no a `template1`.

El intento automatizado anterior de `createdb` había terminado con código 1 por `fe_sendauth: no password supplied`. Se conserva ese antecedente en la bitácora. La preparación posterior fue realizada por el usuario, no por el agente. No recrear la base ni repetir el esquema o los inserts.

## Esquema aprobado y preparado por el usuario

La base aislada tiene las tablas `cooperativas` y `productos`, con su relación por `cooperativa_id`, precio `numeric(12,2)` no negativo y stock entero no negativo. Es un subconjunto del modelo conceptual M2, sin pedidos, usuarios ni autenticación. La política de bajas lógicas queda fuera de este incremento.

Los datos sintéticos aprobados incluyen 25 productos de la cooperativa 1, un producto de la cooperativa 2 y una cooperativa 3 sin productos. El esquema y la carga no deben volver a ejecutarse sobre esta base.

## Verificación manual y evidencia

Consulta visible en la evidencia, ejecutada por el usuario:

```sql
SELECT
  c.id,
  c.nombre,
  COUNT(p.id) AS cantidad_productos
FROM cooperativas c
LEFT JOIN productos p ON p.cooperativa_id = c.id
GROUP BY c.id, c.nombre
ORDER BY c.id;
```

| Cooperativa | Nombre | Productos comprobados |
|---|---|---|
| 1 | Cooperativa Andina | 25 |
| 2 | Cooperativa del Valle | 1 |
| 3 | Cooperativa sin productos | 0 |

Evidencia guardada por el usuario e inspeccionada por el agente: [conteos de PostgreSQL](evidencias/modulo-3/postgresql-datos.png). El `LEFT JOIN` conserva la cooperativa sin productos; `COUNT(p.id)` devuelve cero para ella, en lugar de contar la fila del lado izquierdo como ocurriría con `COUNT(*)`.

La captura confirma los conteos de esa consulta. No constituye una prueba HTTP del endpoint ni de integración con el frontend. El agente no ejecutó consultas SQL ni se conectó a PostgreSQL durante esta actualización documental.

Posteriormente el usuario completó las pruebas HTTP y la integración real con la pantalla. Las capturas de esas pruebas, distintas de la consulta SQL, se vinculan al final y en la bitácora.

## Arranque manual del backend desde PowerShell en VS Code

Instrucciones reproducibles de arranque manual. El usuario confirmó que levantó el backend y el frontend; el agente no ejecutó este bloque ni presupone qué mecanismo exacto de credenciales utilizó el usuario. Usar una terminal nueva de PowerShell. No es necesario crear bases, ejecutar SQL ni instalar dependencias.

```powershell
Set-Location -LiteralPath 'D:\curso_alkemy\api'

npm run build
if ($LASTEXITCODE -ne 0) { throw 'Falló la compilación; no iniciar el backend' }

$credencialCatalogo = Get-Credential -Message 'Usuario y contraseña de PostgreSQL para feria_andina_m3'
if ($null -eq $credencialCatalogo) { throw 'Ingreso de credenciales cancelado' }

try {
    $env:PGHOST = '127.0.0.1'
    $env:PGPORT = '5432'
    $env:PGDATABASE = 'feria_andina_m3'
    $env:PGUSER = $credencialCatalogo.UserName
    $env:PGPASSWORD = $credencialCatalogo.GetNetworkCredential().Password
    $env:PORT = '3001'

    npm start
}
finally {
    Remove-Item Env:PGPASSWORD, Env:PGUSER, Env:PGDATABASE, Env:PGHOST, Env:PGPORT, Env:PORT -ErrorAction SilentlyContinue
    $credencialCatalogo = $null
}
```

Ingresar en el diálogo el usuario PostgreSQL utilizado en pgAdmin y su contraseña; no las credenciales de Windows. La contraseña no queda escrita en el comando ni en el historial. `pg` necesita recibirla como texto en la variable del proceso, heredada por npm y Node; no se guarda en archivos `.env` ni en variables permanentes del sistema. El bloque `finally` limpia las variables al salir del comando, también al detener el servidor con Ctrl+C. Cerrar la terminal elimina su entorno de proceso.

El mensaje esperado del programa es `Backend del catálogo en http://127.0.0.1:3001`. Solo confirma que Express está escuchando: el pool abre la conexión a PostgreSQL cuando llega una consulta. No registrar ese mensaje como prueba de acceso a los datos.

## Pruebas HTTP e integración real completadas por el usuario

El usuario realizó manualmente las pruebas con backend y frontend levantados y PostgreSQL real. El agente revisó las capturas sin repetir las operaciones:

- [Respuesta del catálogo de cooperativa 1](evidencias/modulo-3/backend-productos.png): DTO con precio y stock, incluido stock cero.
- [Pruebas HTTP](evidencias/modulo-3/backend-pruebas-http.png): cooperativa 2 devuelve 200 y Queso de cabra; cooperativa 3 devuelve 200 con `[]`; cooperativa 999 devuelve 404; identificador `abc` y página `-1` devuelven 400.
- [Pantalla, página 1](evidencias/modulo-3/frontend-pagina-1.png): veinte productos y precio conservado con «Sin stock».
- [Pantalla, página 2](evidencias/modulo-3/frontend-pagina-2.png): cinco productos y «Siguiente» deshabilitado.

Estos resultados se atribuyen al usuario y se mantienen separados de los tests con mocks del agente. Posteriormente el usuario confirmó la revisión humana de cinco fragmentos críticos con apoyo de ChatGPT y los aprobó para el alcance actual con observaciones. Esa aprobación procede de su confirmación explícita, no del solo funcionamiento de la integración, y no implica revisión manual de todos los archivos. El detalle está en la bitácora.
