CREATE TABLE IF NOT EXISTS auth_yandex_identities (
  subject text PRIMARY KEY,
  user_id uuid NOT NULL UNIQUE REFERENCES auth_users(id) ON DELETE CASCADE
);

GRANT SELECT, INSERT ON auth_yandex_identities TO buildly_app;
