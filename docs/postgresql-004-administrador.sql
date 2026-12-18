-- Ejecutar como administrador de PostgreSQL, una vez por base. No crea ni promueve cuentas.
BEGIN;
DO $$ BEGIN
  IF current_database() NOT IN ('feria_andina_m4', 'feria_andina_m4_test') THEN
    RAISE EXCEPTION 'Destino no autorizado para la migración 004';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.migraciones WHERE version = '003') THEN
    RAISE EXCEPTION 'Falta la migración 003';
  END IF;
  IF EXISTS (SELECT 1 FROM public.migraciones WHERE version = '004') THEN
    RAISE EXCEPTION 'La migración 004 ya fue aplicada';
  END IF;
END $$;

-- La restricción usuarios_cooperativa_por_rol de 002 mantiene la pertenencia exclusiva de cooperativas.
ALTER TABLE public.usuarios DROP CONSTRAINT usuarios_rol_check;
ALTER TABLE public.usuarios ADD CONSTRAINT usuarios_rol_check
  CHECK (rol IN ('consumidor', 'cooperativa', 'administrador'));

INSERT INTO public.migraciones (version) VALUES ('004');
COMMIT;
