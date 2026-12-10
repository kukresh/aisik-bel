CREATE TABLE `telegram_settings` (
	`id` text PRIMARY KEY NOT NULL,
	`encrypted_token` text NOT NULL,
	`bot_username` text NOT NULL,
	`chat_id` text,
	`chat_title` text,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `leads` ADD `telegram_status` text DEFAULT 'not_requested' NOT NULL;--> statement-breakpoint
ALTER TABLE `leads` ADD `telegram_sent_at` text;--> statement-breakpoint
ALTER TABLE `leads` ADD `telegram_error` text;