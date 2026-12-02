CREATE TABLE "training"."session_runs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"sequence" bigint GENERATED ALWAYS AS IDENTITY (sequence name "training"."session_runs_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"parent_id" text NOT NULL,
	"player_id" uuid NOT NULL,
	"session_id" text NOT NULL,
	"intensity" text NOT NULL,
	"exercises" jsonb NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone NOT NULL,
	"time_zone" text NOT NULL,
	CONSTRAINT "session_runs_sequence_unique" UNIQUE("sequence")
);
--> statement-breakpoint
CREATE INDEX "session_runs_player_sequence" ON "training"."session_runs" USING btree ("player_id","sequence");--> statement-breakpoint
CREATE INDEX "session_runs_player_started_at" ON "training"."session_runs" USING btree ("player_id","started_at");