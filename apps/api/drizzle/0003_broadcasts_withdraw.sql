ALTER TABLE "broadcasts" ADD COLUMN "withdrawn_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "sms_messages_broadcast_idx" ON "sms_messages" USING btree ("broadcast_id","status");