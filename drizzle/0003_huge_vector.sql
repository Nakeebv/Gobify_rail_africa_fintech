CREATE TYPE "public"."acceptance_method" AS ENUM('registration', 'reacceptance');--> statement-breakpoint
CREATE TYPE "public"."legal_review_status" AS ENUM('pending', 'approved');--> statement-breakpoint
CREATE TYPE "public"."policy_status" AS ENUM('draft', 'published', 'retired');--> statement-breakpoint
CREATE TYPE "public"."policy_type" AS ENUM('aml', 'kyc');--> statement-breakpoint
CREATE TABLE "customer_policy_acceptances" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"customer_id" uuid NOT NULL,
	"policy_document_id" uuid NOT NULL,
	"policy_code" text NOT NULL,
	"policy_version" text NOT NULL,
	"policy_content_hash" text NOT NULL,
	"accepted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"method" "acceptance_method" DEFAULT 'registration' NOT NULL,
	"ip_address" text,
	"user_agent" text
);
--> statement-breakpoint
CREATE TABLE "policy_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"policy_code" text NOT NULL,
	"type" "policy_type" NOT NULL,
	"title" text NOT NULL,
	"version" text NOT NULL,
	"content_path" text NOT NULL,
	"content_hash" text NOT NULL,
	"status" "policy_status" DEFAULT 'draft' NOT NULL,
	"legal_review" "legal_review_status" DEFAULT 'pending' NOT NULL,
	"published_at" timestamp with time zone,
	"effective_at" timestamp with time zone,
	"last_reviewed_at" timestamp with time zone,
	"requires_acceptance" boolean DEFAULT true NOT NULL,
	"is_active" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "customer_policy_acceptances" ADD CONSTRAINT "customer_policy_acceptances_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_policy_acceptances" ADD CONSTRAINT "customer_policy_acceptances_policy_document_id_policy_documents_id_fk" FOREIGN KEY ("policy_document_id") REFERENCES "public"."policy_documents"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "customer_policy_acceptances_uq" ON "customer_policy_acceptances" USING btree ("customer_id","policy_document_id");--> statement-breakpoint
CREATE INDEX "customer_policy_acceptances_customer_idx" ON "customer_policy_acceptances" USING btree ("customer_id");--> statement-breakpoint
CREATE UNIQUE INDEX "policy_documents_code_version_uq" ON "policy_documents" USING btree ("policy_code","version");--> statement-breakpoint
CREATE UNIQUE INDEX "policy_documents_one_active" ON "policy_documents" USING btree ("policy_code") WHERE "policy_documents"."is_active";