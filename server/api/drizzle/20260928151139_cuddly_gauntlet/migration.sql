PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_userConsentDecisions` (
	`status` integer NOT NULL,
	`revision` blob NOT NULL,
	`timestamp` integer NOT NULL,
	`clause_id` text NOT NULL,
	`user_orcidId` text NOT NULL,
	CONSTRAINT `userConsentDecisions_pk` PRIMARY KEY(`clause_id`, `user_orcidId`, `timestamp`, `revision`),
	CONSTRAINT `fk_userConsentDecisions_clause_id_clauses_identifier_fk` FOREIGN KEY (`clause_id`) REFERENCES `clauses`(`identifier`),
	CONSTRAINT `fk_userConsentDecisions_user_orcidId_users_orcid_id_fk` FOREIGN KEY (`user_orcidId`) REFERENCES `users`(`orcid_id`)
);
--> statement-breakpoint
INSERT INTO `__new_userConsentDecisions`(`status`, `revision`, `timestamp`, `clause_id`, `user_orcidId`) SELECT `status`, `revision`, `timestamp`, `clause_id`, `user_orcidId` FROM `userConsentDecisions`;--> statement-breakpoint
DROP TABLE `userConsentDecisions`;--> statement-breakpoint
ALTER TABLE `__new_userConsentDecisions` RENAME TO `userConsentDecisions`;--> statement-breakpoint
PRAGMA foreign_keys=ON;