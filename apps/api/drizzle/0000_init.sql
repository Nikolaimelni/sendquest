CREATE TABLE `packs` (
	`id` text PRIMARY KEY NOT NULL,
	`edit_token_hash` text NOT NULL,
	`from_name` text NOT NULL,
	`to_name` text NOT NULL,
	`brief` text NOT NULL,
	`sequential` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `quests` (
	`id` text PRIMARY KEY NOT NULL,
	`pack_id` text NOT NULL,
	`position` integer NOT NULL,
	`category` text NOT NULL,
	`title` text NOT NULL,
	`note` text NOT NULL,
	`place_name` text NOT NULL,
	`lng` real NOT NULL,
	`lat` real NOT NULL,
	`reward` integer NOT NULL,
	`reward_kind` text NOT NULL,
	`check_in` integer NOT NULL,
	`completed_at` integer,
	FOREIGN KEY (`pack_id`) REFERENCES `packs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `quests_pack_id_idx` ON `quests` (`pack_id`);