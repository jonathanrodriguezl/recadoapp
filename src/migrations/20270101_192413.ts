import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "reflexiones"."reflections" ADD COLUMN "resumen" varchar;
  ALTER TABLE "reflexiones"."_reflections_v" ADD COLUMN "version_resumen" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "reflexiones"."reflections" DROP COLUMN "resumen";
  ALTER TABLE "reflexiones"."_reflections_v" DROP COLUMN "version_resumen";`)
}
