CREATE TABLE form_challenges (token_hash text PRIMARY KEY NOT NULL, session_hash text NOT NULL, created_at integer NOT NULL, expires_at integer NOT NULL);
--> statement-breakpoint
CREATE INDEX form_challenges_expires ON form_challenges (expires_at);
--> statement-breakpoint
CREATE TABLE abuse_windows (key text PRIMARY KEY NOT NULL, hits integer NOT NULL, expires_at integer NOT NULL);
--> statement-breakpoint
CREATE INDEX abuse_windows_expires ON abuse_windows (expires_at);
