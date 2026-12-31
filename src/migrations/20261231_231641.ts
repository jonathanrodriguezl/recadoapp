import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "reflexiones"."eventos" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"titulo" varchar NOT NULL,
  	"descripcion" varchar,
  	"fecha" timestamp(3) with time zone NOT NULL,
  	"lugar" varchar,
  	"enlace" varchar,
  	"activo" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "reflexiones"."perfil" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nombre" varchar DEFAULT 'Reflexiones' NOT NULL,
  	"frase" varchar,
  	"bio" varchar,
  	"foto" varchar,
  	"enlace" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "reflexiones"."payload_locked_documents_rels" ADD COLUMN "eventos_id" integer;
  CREATE INDEX "eventos_activo_idx" ON "reflexiones"."eventos" USING btree ("activo");
  CREATE INDEX "eventos_updated_at_idx" ON "reflexiones"."eventos" USING btree ("updated_at");
  CREATE INDEX "eventos_created_at_idx" ON "reflexiones"."eventos" USING btree ("created_at");
  ALTER TABLE "reflexiones"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_eventos_fk" FOREIGN KEY ("eventos_id") REFERENCES "reflexiones"."eventos"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_eventos_id_idx" ON "reflexiones"."payload_locked_documents_rels" USING btree ("eventos_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "reflexiones"."eventos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "reflexiones"."perfil" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "reflexiones"."eventos" CASCADE;
  DROP TABLE "reflexiones"."perfil" CASCADE;
  ALTER TABLE "reflexiones"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_eventos_fk";
  
  DROP INDEX "reflexiones"."payload_locked_documents_rels_eventos_id_idx";
  ALTER TABLE "reflexiones"."payload_locked_documents_rels" DROP COLUMN "eventos_id";`)
}
