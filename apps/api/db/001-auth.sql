CREATE TABLE IF NOT EXISTS auth_users (
  id uuid PRIMARY KEY,
  email text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS auth_email_codes (
  id uuid PRIMARY KEY,
  email text NOT NULL,
  code_hash bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  failed_attempts integer NOT NULL DEFAULT 0 CHECK (failed_attempts BETWEEN 0 AND 5)
);

CREATE INDEX IF NOT EXISTS auth_email_codes_created ON auth_email_codes (created_at);
CREATE INDEX IF NOT EXISTS auth_email_codes_email_created ON auth_email_codes (email, created_at);

CREATE TABLE IF NOT EXISTS auth_sessions (
  token_hash bytea PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);

CREATE INDEX IF NOT EXISTS auth_sessions_expiry ON auth_sessions (expires_at);

GRANT USAGE ON SCHEMA public TO buildly_app;
GRANT SELECT, INSERT, UPDATE ON auth_users TO buildly_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON auth_email_codes TO buildly_app;
GRANT SELECT, INSERT, DELETE ON auth_sessions TO buildly_app;
