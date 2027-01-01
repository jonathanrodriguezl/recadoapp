import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "reflexiones"."enum_campaigns_estado" AS ENUM('borrador', 'enviando', 'enviada', 'error');
  CREATE TABLE "reflexiones"."campaigns" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"asunto" varchar NOT NULL,
  	"contenido" varchar NOT NULL,
  	"estado" "reflexiones"."enum_campaigns_estado" DEFAULT 'borrador' NOT NULL,
  	"enviada_at" timestamp(3) with time zone,
  	"total_destinatarios" numeric DEFAULT 0,
  	"total_enviados" numeric DEFAULT 0,
  	"total_fallidos" numeric DEFAULT 0,
  	"error_envio" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "reflexiones"."payload_locked_documents_rels" ADD COLUMN "campaigns_id" integer;
  CREATE INDEX "campaigns_estado_idx" ON "reflexiones"."campaigns" USING btree ("estado");
  CREATE INDEX "campaigns_updated_at_idx" ON "reflexiones"."campaigns" USING btree ("updated_at");
  CREATE INDEX "campaigns_created_at_idx" ON "reflexiones"."campaigns" USING btree ("created_at");
  ALTER TABLE "reflexiones"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_campaigns_fk" FOREIGN KEY ("campaigns_id") REFERENCES "reflexiones"."campaigns"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_campaigns_id_idx" ON "reflexiones"."payload_locked_documents_rels" USING btree ("campaigns_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "reflexiones"."campaigns" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "reflexiones"."campaigns" CASCADE;
  ALTER TABLE "reflexiones"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_campaigns_fk";
  
  DROP INDEX "reflexiones"."payload_locked_documents_rels_campaigns_id_idx";
  ALTER TABLE "reflexiones"."payload_locked_documents_rels" DROP COLUMN "campaigns_id";
  DROP TYPE "reflexiones"."enum_campaigns_estado";`)
}
