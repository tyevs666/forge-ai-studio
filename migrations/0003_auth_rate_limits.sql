CREATE TABLE auth_rate_limits (
  key text PRIMARY KEY,
  window_start timestamptz NOT NULL DEFAULT now(),
  attempts integer NOT NULL CHECK(attempts > 0)
);
CREATE INDEX auth_rate_limits_window_idx ON auth_rate_limits(window_start);
