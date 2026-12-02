CREATE TABLE "library"."built_in_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"name" jsonb NOT NULL,
	"exercise_ids" text[] NOT NULL,
	"position" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "library"."exercises" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"difficulty" text NOT NULL,
	"skills" text[] NOT NULL,
	"text" jsonb NOT NULL,
	"animation_key" text,
	"animation_state_machine" text,
	"retired" boolean NOT NULL
);
