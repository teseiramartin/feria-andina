-- PREPARACION MANUAL. NO ejecutar con --single-transaction ni sobre feria_andina_m3.
-- Conectar a template1 con una cuenta administradora local.
-- Ejecutar cada sentencia por separado en pgAdmin; detenerse ante cualquier error.
-- Si un nombre ya existe: NO borrar ni reutilizar automaticamente; revisar su origen.
-- Las claves de los roles se establecen en pgAdmin, nunca en este archivo.
CREATE ROLE feria_andina_m4_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
CREATE ROLE feria_andina_m4_pruebas LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;

CREATE DATABASE feria_andina_m4 TEMPLATE template0;
CREATE DATABASE feria_andina_m4_test TEMPLATE template0;

-- Restringe exclusivamente las DOS BASES NUEVAS. No cambia permisos de bases existentes.
REVOKE ALL ON DATABASE feria_andina_m4 FROM PUBLIC;
REVOKE ALL ON DATABASE feria_andina_m4_test FROM PUBLIC;
GRANT CONNECT ON DATABASE feria_andina_m4 TO feria_andina_m4_app;
GRANT CONNECT ON DATABASE feria_andina_m4_test TO feria_andina_m4_pruebas;
