-- DATOS SINTETICOS MANUALES SOLO PARA DESARROLLO M4. Nunca sobre M3 o la base de pruebas.
BEGIN;
DO $$ BEGIN
  IF current_database() <> 'feria_andina_m4' THEN
    RAISE EXCEPTION 'Datos de desarrollo exclusivos de feria_andina_m4';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.migraciones WHERE version = '001') THEN
    RAISE EXCEPTION 'Falta migracion 001';
  END IF;
  IF EXISTS (SELECT 1 FROM public.usuarios) OR EXISTS (SELECT 1 FROM public.cooperativas)
    OR EXISTS (SELECT 1 FROM public.productos) OR EXISTS (SELECT 1 FROM public.pedidos) THEN
    RAISE EXCEPTION 'La base contiene datos: no repetir esta carga';
  END IF;
END $$;
INSERT INTO public.usuarios (id, rol) VALUES (1, 'consumidor'), (2, 'cooperativa');
INSERT INTO public.cooperativas (id, nombre) VALUES (1, 'Cooperativa M4 de ejemplo');
INSERT INTO public.productos (id, cooperativa_id, nombre, precio, stock) VALUES
  (7, 1, 'Producto M4 de ejemplo', 1500.50, 5),
  (8, 1, 'Producto M4 sin stock', 2500.00, 0);
SELECT setval('public.usuarios_id_seq', 2);
SELECT setval('public.cooperativas_id_seq', 1);
SELECT setval('public.productos_id_seq', 8);
COMMIT;
