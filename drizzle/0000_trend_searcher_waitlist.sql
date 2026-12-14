CREATE TABLE `waitlist_signup` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`name` text,
	`interests` text DEFAULT '[]' NOT NULL,
	`source` text,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `waitlist_signup_email_unique` ON `waitlist_signup` (`email`);