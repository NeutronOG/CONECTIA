-- Registro con activación: quien crea su cuenta no entra hasta que un administrador
-- (o Lizzie) la activa desde Panel admin → Cuentas. Las cuentas existentes quedan activas.
-- Correr DESPUÉS de 20261105b_blindaje_rls.sql: esta versión de proteger_rol_usuario también protege `activo`.
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS activo BOOLEAN NOT NULL DEFAULT false;
UPDATE usuarios SET activo = true WHERE created_at < NOW();

-- Repetido de 20261105b para que esta migración funcione aunque aquella no se haya corrido:
-- la política "Admins pueden ver todos los usuarios" consultaba la misma tabla (error 42P17).
DO $$
DECLARE p record;
BEGIN
  FOR p IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'usuarios' LOOP
    EXECUTE format('DROP POLICY %I ON public.usuarios', p.policyname);
  END LOOP;
END $$;

ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
CREATE POLICY usuarios_ver_propio ON usuarios FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY usuarios_crear_propio ON usuarios FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY usuarios_editar_propio ON usuarios FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Desde el navegador nadie puede darse un rol ni activarse. El editor SQL y la API (service role) sí.
CREATE OR REPLACE FUNCTION proteger_rol_usuario() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER AS $$
BEGIN
  IF auth.role() IN ('anon', 'authenticated') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.role := 'cliente';
      NEW.activo := false;
    ELSE
      NEW.role := OLD.role;
      NEW.activo := OLD.activo;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_proteger_rol_usuario ON usuarios;
CREATE TRIGGER trg_proteger_rol_usuario
  BEFORE INSERT OR UPDATE ON usuarios
  FOR EACH ROW EXECUTE FUNCTION proteger_rol_usuario();

NOTIFY pgrst, 'reload schema';
