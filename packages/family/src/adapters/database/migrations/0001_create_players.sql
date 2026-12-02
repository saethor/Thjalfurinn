CREATE TABLE "family"."players" (
	"id" uuid PRIMARY KEY NOT NULL,
	"parent_id" text NOT NULL,
	"name" text NOT NULL,
	"number" smallint NOT NULL,
	"pin_hash" text NOT NULL,
	"consented_at" timestamp with time zone NOT NULL,
	"wrong_pins" integer NOT NULL,
	"locked_until" timestamp with time zone
);
--> statement-breakpoint
CREATE UNIQUE INDEX "players_parent_name_unique" ON "family"."players" USING btree ("parent_id",lower("name"));