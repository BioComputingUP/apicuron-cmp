CREATE TABLE `clauses` (
	`identifier` text PRIMARY KEY,
	`name` text NOT NULL,
	`description` text NOT NULL,
	`is_deleted` integer DEFAULT false NOT NULL,
	`version` blob NOT NULL,
	`updatedOn` integer
);
--> statement-breakpoint
CREATE TABLE `userConsentDecisions` (
	`status` integer NOT NULL,
	`revision` blob NOT NULL,
	`timestamp` integer NOT NULL,
	`clause_id` text NOT NULL,
	`user_orcidId` text NOT NULL,
	CONSTRAINT `userConsentDecisions_pk` PRIMARY KEY(`clause_id`, `user_orcidId`),
	CONSTRAINT `fk_userConsentDecisions_clause_id_clauses_identifier_fk` FOREIGN KEY (`clause_id`) REFERENCES `clauses`(`identifier`),
	CONSTRAINT `fk_userConsentDecisions_user_orcidId_users_orcid_id_fk` FOREIGN KEY (`user_orcidId`) REFERENCES `users`(`orcid_id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`orcid_id` text PRIMARY KEY
);
--> statement-breakpoint
DROP TABLE `PERMISSIONS`;--> statement-breakpoint
DROP TABLE `USER_CONSENTS`;