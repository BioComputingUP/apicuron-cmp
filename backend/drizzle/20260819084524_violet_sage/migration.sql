CREATE TABLE `admin_accounts` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`username` text NOT NULL UNIQUE,
	`password` text NOT NULL,
	`created_at` integer NOT NULL
);
