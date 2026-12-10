CREATE TABLE `leads` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`phone` text NOT NULL,
	`area` text NOT NULL,
	`room` text NOT NULL,
	`wishes` text NOT NULL,
	`context` text NOT NULL,
	`page` text NOT NULL,
	`created_at` text NOT NULL,
	`consent` integer NOT NULL,
	`status` text DEFAULT 'new' NOT NULL
);
