CREATE TABLE "progress"."players" (
	"player_id" uuid PRIMARY KEY NOT NULL,
	"last_awarded_sequence" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "progress"."run_awards" (
	"run_id" uuid PRIMARY KEY NOT NULL,
	"player_id" uuid NOT NULL,
	"sequence" bigint NOT NULL,
	"day" date NOT NULL,
	"daily_cap_reached" boolean NOT NULL
);
--> statement-breakpoint
CREATE TABLE "progress"."skill_awards" (
	"run_id" uuid NOT NULL,
	"skill" text NOT NULL,
	"points" integer NOT NULL,
	"position" smallint NOT NULL,
	CONSTRAINT "skill_awards_run_id_skill_pk" PRIMARY KEY("run_id","skill")
);
--> statement-breakpoint
ALTER TABLE "progress"."skill_awards" ADD CONSTRAINT "skill_awards_run_id_run_awards_run_id_fk" FOREIGN KEY ("run_id") REFERENCES "progress"."run_awards"("run_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "run_awards_player_sequence" ON "progress"."run_awards" USING btree ("player_id","sequence");