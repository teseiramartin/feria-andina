-- SOLO sobre feria_andina_m4_test, como administrador, DESPUES de la migracion 001.
-- Instala marcador y permisos exclusivos de pruebas; no agrega datos de catalogo.
BEGIN;
DO $$ BEGIN
  IF current_database() <> 'feria_andina_m4_test' THEN
    RAISE EXCEPTION 'Este script es exclusivo de feria_andina_m4_test';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.migraciones WHERE version = '001') THEN
    RAISE EXCEPTION 'Falta migracion 001';
  END IF;
END $$;

CREATE TABLE public.entorno_prueba (
  id integer PRIMARY KEY CHECK (id = 1),
  marcador text NOT NULL CHECK (marcador = 'feria_andina_m4_test_exclusiva')
);
INSERT INTO public.entorno_prueba VALUES (1, 'feria_andina_m4_test_exclusiva');
GRANT USAGE, CREATE ON SCHEMA public TO feria_andina_m4_pruebas;
GRANT SELECT ON public.entorno_prueba, public.migraciones TO feria_andina_m4_pruebas;

-- El rol de pruebas puede preparar/limpiar fixtures y crear/eliminar el trigger de fallo.
-- Es propietario SOLO de estas cinco tablas dentro de la base desechable de pruebas.
ALTER TABLE public.usuarios OWNER TO feria_andina_m4_pruebas;
ALTER TABLE public.cooperativas OWNER TO feria_andina_m4_pruebas;
ALTER TABLE public.productos OWNER TO feria_andina_m4_pruebas;
ALTER TABLE public.pedidos OWNER TO feria_andina_m4_pruebas;
ALTER TABLE public.detalle_pedido OWNER TO feria_andina_m4_pruebas;
COMMIT;
