CREATE TABLE `ai_usage` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`feature` text NOT NULL,
	`model` text NOT NULL,
	`input_tokens` integer,
	`output_tokens` integer,
	`cost_micros` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `ai_usage_user_idx` ON `ai_usage` (`user_id`,`feature`,`created_at`);--> statement-breakpoint
CREATE TABLE `plant_diagnoses` (
	`id` text PRIMARY KEY NOT NULL,
	`plant_id` text NOT NULL,
	`status` text NOT NULL,
	`light` text,
	`result` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`plant_id`) REFERENCES `plants`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "plant_diagnoses_status_chk" CHECK("plant_diagnoses"."status" in ('healthy', 'attention', 'critical', 'unknown')),
	CONSTRAINT "plant_diagnoses_light_chk" CHECK("plant_diagnoses"."light" in ('low', 'indirect', 'direct'))
);
--> statement-breakpoint
CREATE INDEX `plant_diagnoses_plant_idx` ON `plant_diagnoses` (`plant_id`,`created_at`);