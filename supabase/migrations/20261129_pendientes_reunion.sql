-- Pendientes de la reunión del 25/11/26. Se puede correr antes o después de desplegar:
-- la app descarta estas columnas mientras no existan.

-- Propiedades: estado, ubicación en mapa e Infonavit
ALTER TABLE propiedades
  ADD COLUMN IF NOT EXISTS estado TEXT,
  ADD COLUMN IF NOT EXISTS latitud DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS longitud DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS acepta_infonavit BOOLEAN NOT NULL DEFAULT false;

-- Las propiedades que ya indicaban un crédito compatible quedan marcadas
UPDATE propiedades SET acepta_infonavit = true
WHERE tipo_credito IN ('Infonavit', 'Cofinavit', 'Cualquier Crédito') AND acepta_infonavit = false;

-- Registro de propietarios (antes solo se guardaba en el navegador de quien lo llenaba)
CREATE TABLE IF NOT EXISTS solicitudes_propietario (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  email TEXT NOT NULL,
  telefono TEXT NOT NULL,
  ciudad TEXT NOT NULL DEFAULT '',
  estado TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'contacted', 'approved', 'rejected')),
  fotos TEXT[] NOT NULL DEFAULT '{}',
  datos JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_solicitudes_propietario_fecha ON solicitudes_propietario (created_at DESC);

-- Avisos por Telegram: chat de cada usuario y códigos temporales para vincularlo
CREATE TABLE IF NOT EXISTS telegram_avisos (
  email TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  vinculado_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS telegram_vinculos (
  token TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  expira_at TIMESTAMP WITH TIME ZONE NOT NULL
);

-- Calendario: evita mandar dos veces el mismo recordatorio
ALTER TABLE calendario
  ADD COLUMN IF NOT EXISTS aviso_recordatorio_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS aviso_dia_at TIMESTAMP WITH TIME ZONE;

-- Sin políticas: solo la API (service role) lee y escribe
ALTER TABLE solicitudes_propietario ENABLE ROW LEVEL SECURITY;
ALTER TABLE telegram_avisos ENABLE ROW LEVEL SECURITY;
ALTER TABLE telegram_vinculos ENABLE ROW LEVEL SECURITY;

NOTIFY pgrst, 'reload schema';
