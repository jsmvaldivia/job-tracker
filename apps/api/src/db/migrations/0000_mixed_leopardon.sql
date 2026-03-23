CREATE TABLE `activity_events` (
	`id` text PRIMARY KEY NOT NULL,
	`application_id` text NOT NULL,
	`event` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`application_id`) REFERENCES `applications`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `applications` (
	`id` text PRIMARY KEY NOT NULL,
	`company` text NOT NULL,
	`role` text NOT NULL,
	`location` text,
	`url` text,
	`salary_min` integer,
	`salary_max` integer,
	`status` text DEFAULT 'applied' NOT NULL,
	`applied_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`notes` text,
	`cv_version` text,
	`cover_letter_url` text,
	`job_description_url` text,
	`next_action` text,
	`next_action_date` text
);
--> statement-breakpoint
CREATE TABLE `contacts` (
	`id` text PRIMARY KEY NOT NULL,
	`application_id` text NOT NULL,
	`name` text NOT NULL,
	`role` text,
	`email` text,
	`linkedin_url` text,
	`notes` text,
	FOREIGN KEY (`application_id`) REFERENCES `applications`(`id`) ON UPDATE no action ON DELETE cascade
);
