import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "reflexiones"."enum_subscribers_source" AS ENUM('linkedin', 'x', 'instagram', 'facebook', 'threads', 'directo', 'referido', 'otro');
  CREATE TYPE "reflexiones"."enum_visits_tipo" AS ENUM('pagina', 'clic');
  CREATE TYPE "reflexiones"."enum_visits_red" AS ENUM('linkedin', 'x', 'instagram', 'facebook', 'threads', 'directo', 'referido', 'otro');
  CREATE TABLE "reflexiones"."visits" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"tipo" "reflexiones"."enum_visits_tipo" DEFAULT 'pagina' NOT NULL,
  	"red" "reflexiones"."enum_visits_red" DEFAULT 'directo' NOT NULL,
  	"slug" varchar NOT NULL,
  	"referrer" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "reflexiones"."subscribers" ADD COLUMN "source" "reflexiones"."enum_subscribers_source" DEFAULT 'directo';
  ALTER TABLE "reflexiones"."subscribers" ADD COLUMN "source_slug" varchar;
  ALTER TABLE "reflexiones"."payload_locked_documents_rels" ADD COLUMN "visits_id" integer;
  CREATE INDEX "visits_tipo_idx" ON "reflexiones"."visits" USING btree ("tipo");
  CREATE INDEX "visits_red_idx" ON "reflexiones"."visits" USING btree ("red");
  CREATE INDEX "visits_slug_idx" ON "reflexiones"."visits" USING btree ("slug");
  CREATE INDEX "visits_updated_at_idx" ON "reflexiones"."visits" USING btree ("updated_at");
  CREATE INDEX "visits_created_at_idx" ON "reflexiones"."visits" USING btree ("created_at");
  ALTER TABLE "reflexiones"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_visits_fk" FOREIGN KEY ("visits_id") REFERENCES "reflexiones"."visits"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "subscribers_source_idx" ON "reflexiones"."subscribers" USING btree ("source");
  CREATE INDEX "payload_locked_documents_rels_visits_id_idx" ON "reflexiones"."payload_locked_documents_rels" USING btree ("visits_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "reflexiones"."visits" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "reflexiones"."visits" CASCADE;
  ALTER TABLE "reflexiones"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_visits_fk";
  
  DROP INDEX "reflexiones"."subscribers_source_idx";
  DROP INDEX "reflexiones"."payload_locked_documents_rels_visits_id_idx";
  ALTER TABLE "reflexiones"."subscribers" DROP COLUMN "source";
  ALTER TABLE "reflexiones"."subscribers" DROP COLUMN "source_slug";
  ALTER TABLE "reflexiones"."payload_locked_documents_rels" DROP COLUMN "visits_id";
  DROP TYPE "reflexiones"."enum_subscribers_source";
  DROP TYPE "reflexiones"."enum_visits_tipo";
  DROP TYPE "reflexiones"."enum_visits_red";`)
}
