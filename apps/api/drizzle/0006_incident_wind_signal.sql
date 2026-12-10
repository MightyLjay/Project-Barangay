ALTER TABLE "incidents" ADD COLUMN "wind_signal" integer;--> statement-breakpoint
ALTER TABLE "incidents" ADD CONSTRAINT "incidents_wind_signal_ck" CHECK ("incidents"."wind_signal" between 1 and 5);