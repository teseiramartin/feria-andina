-- Ejecutar una sola vez como administrador. Conserva las credenciales y los pedidos.
BEGIN;
DO $$ BEGIN
  IF current_database() NOT IN ('feria_andina_m4', 'feria_andina_m4_test') THEN
    RAISE EXCEPTION 'Destino no autorizado para la migración 003';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.migraciones WHERE version = '002') THEN
    RAISE EXCEPTION 'Falta la migración 002';
  END IF;
  IF EXISTS (SELECT 1 FROM public.migraciones WHERE version = '003') THEN
    RAISE EXCEPTION 'La migración 003 ya fue aplicada';
  END IF;
END $$;

ALTER TABLE public.usuarios ADD COLUMN nombre text;

-- El nombre se almacena por cuenta. El correo completo nunca se usa como nombre.
UPDATE public.usuarios AS u
SET nombre = COALESCE(
  (SELECT NULLIF(btrim(c.nombre), '') FROM public.cooperativas AS c
   WHERE c.id = u.cooperativa_id AND c.nombre ~ '[^[:space:]]'),
  NULLIF(initcap(btrim(regexp_replace(
    split_part(split_part(u.correo, '@', 1), '+', 1), '[^[:alnum:]áéíóúüñ]+', ' ', 'g'
  ))), ''),
  CASE WHEN u.rol = 'cooperativa' THEN 'Cooperativa ' ELSE 'Comprador ' END || u.id
);

ALTER TABLE public.usuarios
  ALTER COLUMN nombre SET NOT NULL,
  ADD CONSTRAINT usuarios_nombre_visible CHECK (nombre ~ '[^[:space:]]');

INSERT INTO public.migraciones (version) VALUES ('003');
COMMIT;
