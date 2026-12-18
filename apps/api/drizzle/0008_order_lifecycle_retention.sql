ALTER TABLE "order_manual_evidence" DROP CONSTRAINT "order_manual_evidence_order_id_orders_id_fk";
--> statement-breakpoint
ALTER TABLE "order_status_events" DROP CONSTRAINT "order_status_events_order_id_orders_id_fk";
--> statement-breakpoint
ALTER TABLE "order_terms_acknowledgments" DROP CONSTRAINT "order_terms_acknowledgments_order_id_orders_id_fk";
--> statement-breakpoint
ALTER TABLE "order_manual_evidence" ADD CONSTRAINT "order_manual_evidence_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_status_events" ADD CONSTRAINT "order_status_events_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_terms_acknowledgments" ADD CONSTRAINT "order_terms_acknowledgments_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE restrict ON UPDATE no action;