CREATE TABLE "progress"."opened_up_to_changes" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "progress"."opened_up_to_changes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"player_id" uuid NOT NULL,
	"opened_up_to" text NOT NULL,
	"changed_at" timestamp with time zone NOT NULL,
	CONSTRAINT "opened_up_to_changes_opened_up_to" CHECK ("progress"."opened_up_to_changes"."opened_up_to" in ('none', 'intermediate', 'advanced'))
);
--> statement-breakpoint
CREATE INDEX "opened_up_to_changes_player" ON "progress"."opened_up_to_changes" USING btree ("player_id","id");