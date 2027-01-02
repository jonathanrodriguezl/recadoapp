import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "reflexiones"."reflections" ADD COLUMN "kit" jsonb;
  ALTER TABLE "reflexiones"."_reflections_v" ADD COLUMN "version_kit" jsonb;
  ALTER TABLE "reflexiones"."perfil" ADD COLUMN "texto_enlace" varchar DEFAULT 'Conocer más';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "reflexiones"."reflections" DROP COLUMN "kit";
  ALTER TABLE "reflexiones"."_reflections_v" DROP COLUMN "version_kit";
  ALTER TABLE "reflexiones"."perfil" DROP COLUMN "texto_enlace";`)
}
