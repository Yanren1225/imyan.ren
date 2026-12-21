-- Cloudflare D1 schema for auth.imyan.ren Passkey authentication.
-- Apply locally:  npx wrangler d1 execute auth-passkeys --local --file=./schema.sql
-- Apply remotely: npx wrangler d1 execute auth-passkeys --remote --file=./schema.sql

CREATE TABLE IF NOT EXISTS passkeys (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  user_name TEXT,
  user_picture TEXT,
  label TEXT NOT NULL DEFAULT 'Passkey',
  public_key TEXT NOT NULL,
  counter INTEGER NOT NULL DEFAULT 0,
  device_type TEXT NOT NULL DEFAULT 'multiDevice',
  backed_up INTEGER NOT NULL DEFAULT 0,
  transports TEXT,
  created_at INTEGER NOT NULL,
  last_used_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_passkeys_email ON passkeys(email);

-- Short-lived single-use login tickets bridging WebAuthn verification to Auth.js Credentials.
CREATE TABLE IF NOT EXISTS passkey_login_tickets (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  user_name TEXT,
  user_picture TEXT,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_passkey_login_tickets_exp ON passkey_login_tickets(expires_at);

-- Login history for GitHub, Google, and Passkey sign-ins.
CREATE TABLE IF NOT EXISTS login_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  method TEXT NOT NULL,
  passkey_label TEXT,
  target TEXT,
  ip TEXT,
  country TEXT,
  user_agent TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_login_logs_email_created ON login_logs(email, created_at DESC);
