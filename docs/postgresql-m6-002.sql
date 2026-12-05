-- Aplicar como administrador sobre la base elegida, después de la migración 001.
BEGIN;
DO $$ BEGIN
  IF current_database() NOT IN ('feria_andina_m4', 'feria_andina_m4_test') THEN
    RAISE EXCEPTION 'Destino no autorizado para la migración M6';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.migraciones WHERE version = '001') THEN
    RAISE EXCEPTION 'Falta la migración 001';
  END IF;
END $$;

ALTER TABLE public.usuarios
  ADD COLUMN correo text UNIQUE,
  ADD COLUMN contrasena_hash text,
  ADD COLUMN cooperativa_id integer REFERENCES public.cooperativas(id),
  ADD CONSTRAINT usuarios_credenciales_completas CHECK (
    (correo IS NULL AND contrasena_hash IS NULL)
    OR (correo IS NOT NULL AND correo = lower(btrim(correo)) AND correo <> ''
        AND contrasena_hash IS NOT NULL AND (rol <> 'cooperativa' OR cooperativa_id IS NOT NULL))
  ),
  ADD CONSTRAINT usuarios_cooperativa_por_rol CHECK (cooperativa_id IS NULL OR rol = 'cooperativa');

ALTER TABLE public.pedidos
  DROP CONSTRAINT pedidos_estado_check,
  ADD COLUMN fecha_entrega timestamptz,
  ADD CONSTRAINT pedidos_estado_check
    CHECK (estado IN ('pendiente', 'confirmado', 'en_preparacion', 'recibido', 'preparado', 'entregado', 'cancelado')),
  ADD CONSTRAINT pedidos_fecha_entrega_check CHECK (fecha_entrega IS NULL OR estado = 'entregado');

CREATE INDEX pedidos_consumidor_fecha_idx ON public.pedidos (consumidor_id, fecha_creacion DESC, id DESC);
CREATE INDEX pedidos_cooperativa_fecha_idx ON public.pedidos (cooperativa_id, fecha_creacion DESC, id DESC);
CREATE INDEX pedidos_ventas_idx ON public.pedidos (cooperativa_id, fecha_entrega)
  WHERE estado = 'entregado' AND fecha_entrega IS NOT NULL;
CREATE INDEX productos_cooperativa_idx ON public.productos (cooperativa_id, nombre, id);

-- M4 admitía cargas con IDs explícitos. Evita que un alta nueva reutilice un ID anterior.
SELECT setval('public.productos_id_seq', maximo.id, true)
FROM (SELECT max(id) AS id FROM public.productos) maximo
WHERE maximo.id >= (SELECT last_value FROM public.productos_id_seq);

GRANT INSERT (cooperativa_id, nombre, precio, stock), UPDATE (nombre, precio, stock, activo)
  ON public.productos TO feria_andina_m4_app;
GRANT USAGE ON SEQUENCE public.productos_id_seq TO feria_andina_m4_app;
GRANT UPDATE (estado, fecha_actualizacion, fecha_entrega) ON public.pedidos TO feria_andina_m4_app;

INSERT INTO public.migraciones (version) VALUES ('002');
COMMIT;
