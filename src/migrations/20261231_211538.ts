import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "reflexiones"."enum_reflections_status" AS ENUM('draft', 'published');
  CREATE TYPE "reflexiones"."enum__reflections_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "reflexiones"."users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "reflexiones"."users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "reflexiones"."reflections" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"content" varchar,
  	"social_copies_linkedin" varchar,
  	"social_copies_x_twitter" varchar,
  	"social_copies_instagram_facebook" varchar,
  	"social_copies_threads" varchar,
  	"status" "reflexiones"."enum_reflections_status" DEFAULT 'draft',
  	"published_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "reflexiones"."enum_reflections_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "reflexiones"."_reflections_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_content" varchar,
  	"version_social_copies_linkedin" varchar,
  	"version_social_copies_x_twitter" varchar,
  	"version_social_copies_instagram_facebook" varchar,
  	"version_social_copies_threads" varchar,
  	"version_status" "reflexiones"."enum__reflections_v_version_status" DEFAULT 'draft',
  	"version_published_at" timestamp(3) with time zone,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "reflexiones"."enum__reflections_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "reflexiones"."subscribers" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"email" varchar NOT NULL,
  	"active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "reflexiones"."payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "reflexiones"."payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "reflexiones"."payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer,
  	"reflections_id" integer,
  	"subscribers_id" integer
  );
  
  CREATE TABLE "reflexiones"."payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "reflexiones"."payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "reflexiones"."payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "reflexiones"."users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "reflexiones"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reflexiones"."_reflections_v" ADD CONSTRAINT "_reflections_v_parent_id_reflections_id_fk" FOREIGN KEY ("parent_id") REFERENCES "reflexiones"."reflections"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reflexiones"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "reflexiones"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reflexiones"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "reflexiones"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reflexiones"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_reflections_fk" FOREIGN KEY ("reflections_id") REFERENCES "reflexiones"."reflections"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reflexiones"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_subscribers_fk" FOREIGN KEY ("subscribers_id") REFERENCES "reflexiones"."subscribers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reflexiones"."payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "reflexiones"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reflexiones"."payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "reflexiones"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "users_sessions_order_idx" ON "reflexiones"."users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "reflexiones"."users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_updated_at_idx" ON "reflexiones"."users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "reflexiones"."users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "reflexiones"."users" USING btree ("email");
  CREATE UNIQUE INDEX "reflections_slug_idx" ON "reflexiones"."reflections" USING btree ("slug");
  CREATE INDEX "reflections_status_idx" ON "reflexiones"."reflections" USING btree ("status");
  CREATE INDEX "reflections_updated_at_idx" ON "reflexiones"."reflections" USING btree ("updated_at");
  CREATE INDEX "reflections_created_at_idx" ON "reflexiones"."reflections" USING btree ("created_at");
  CREATE INDEX "reflections__status_idx" ON "reflexiones"."reflections" USING btree ("_status");
  CREATE INDEX "_reflections_v_parent_idx" ON "reflexiones"."_reflections_v" USING btree ("parent_id");
  CREATE INDEX "_reflections_v_version_version_slug_idx" ON "reflexiones"."_reflections_v" USING btree ("version_slug");
  CREATE INDEX "_reflections_v_version_version_status_idx" ON "reflexiones"."_reflections_v" USING btree ("version_status");
  CREATE INDEX "_reflections_v_version_version_updated_at_idx" ON "reflexiones"."_reflections_v" USING btree ("version_updated_at");
  CREATE INDEX "_reflections_v_version_version_created_at_idx" ON "reflexiones"."_reflections_v" USING btree ("version_created_at");
  CREATE INDEX "_reflections_v_version_version__status_idx" ON "reflexiones"."_reflections_v" USING btree ("version__status");
  CREATE INDEX "_reflections_v_created_at_idx" ON "reflexiones"."_reflections_v" USING btree ("created_at");
  CREATE INDEX "_reflections_v_updated_at_idx" ON "reflexiones"."_reflections_v" USING btree ("updated_at");
  CREATE INDEX "_reflections_v_latest_idx" ON "reflexiones"."_reflections_v" USING btree ("latest");
  CREATE INDEX "_reflections_v_autosave_idx" ON "reflexiones"."_reflections_v" USING btree ("autosave");
  CREATE UNIQUE INDEX "subscribers_email_idx" ON "reflexiones"."subscribers" USING btree ("email");
  CREATE INDEX "subscribers_active_idx" ON "reflexiones"."subscribers" USING btree ("active");
  CREATE INDEX "subscribers_updated_at_idx" ON "reflexiones"."subscribers" USING btree ("updated_at");
  CREATE INDEX "subscribers_created_at_idx" ON "reflexiones"."subscribers" USING btree ("created_at");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "reflexiones"."payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "reflexiones"."payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "reflexiones"."payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "reflexiones"."payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "reflexiones"."payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "reflexiones"."payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "reflexiones"."payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "reflexiones"."payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_locked_documents_rels_reflections_id_idx" ON "reflexiones"."payload_locked_documents_rels" USING btree ("reflections_id");
  CREATE INDEX "payload_locked_documents_rels_subscribers_id_idx" ON "reflexiones"."payload_locked_documents_rels" USING btree ("subscribers_id");
  CREATE INDEX "payload_preferences_key_idx" ON "reflexiones"."payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "reflexiones"."payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "reflexiones"."payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "reflexiones"."payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "reflexiones"."payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "reflexiones"."payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "reflexiones"."payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "reflexiones"."payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "reflexiones"."payload_migrations" USING btree ("created_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "reflexiones"."users_sessions" CASCADE;
  DROP TABLE "reflexiones"."users" CASCADE;
  DROP TABLE "reflexiones"."reflections" CASCADE;
  DROP TABLE "reflexiones"."_reflections_v" CASCADE;
  DROP TABLE "reflexiones"."subscribers" CASCADE;
  DROP TABLE "reflexiones"."payload_kv" CASCADE;
  DROP TABLE "reflexiones"."payload_locked_documents" CASCADE;
  DROP TABLE "reflexiones"."payload_locked_documents_rels" CASCADE;
  DROP TABLE "reflexiones"."payload_preferences" CASCADE;
  DROP TABLE "reflexiones"."payload_preferences_rels" CASCADE;
  DROP TABLE "reflexiones"."payload_migrations" CASCADE;
  DROP TYPE "reflexiones"."enum_reflections_status";
  DROP TYPE "reflexiones"."enum__reflections_v_version_status";`)
}
