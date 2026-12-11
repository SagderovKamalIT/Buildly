CREATE TABLE IF NOT EXISTS lesson_completions (
  user_id uuid NOT NULL,
  lesson_id text NOT NULL,
  completed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, lesson_id)
);

GRANT USAGE ON SCHEMA public TO buildly_progress_app;
GRANT SELECT, INSERT ON lesson_completions TO buildly_progress_app;
