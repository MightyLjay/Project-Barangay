CREATE TABLE "help_request_photos" (
	"help_request_id" uuid PRIMARY KEY NOT NULL,
	"mime" text NOT NULL,
	"bytes" "bytea" NOT NULL,
	"byte_size" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "help_request_photos_size_ck" CHECK ("help_request_photos"."byte_size" > 0)
);
--> statement-breakpoint
ALTER TABLE "help_request_photos" ADD CONSTRAINT "help_request_photos_help_request_id_help_requests_id_fk" FOREIGN KEY ("help_request_id") REFERENCES "public"."help_requests"("id") ON DELETE cascade ON UPDATE no action;