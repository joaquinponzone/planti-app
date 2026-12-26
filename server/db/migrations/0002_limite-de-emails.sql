CREATE TABLE `email_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`ip` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `email_requests_ip_idx` ON `email_requests` (`ip`,`created_at`);--> statement-breakpoint
CREATE INDEX `email_requests_created_idx` ON `email_requests` (`created_at`);