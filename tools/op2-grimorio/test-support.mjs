import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
export const migrationPath = new URL(
  "../../supabase/migrations/20261221150441_op2_ritual_catalog.sql",
  import.meta.url,
);
export async function database() {
  const db = new PGlite();
  await db.exec(
    `create role anon; create role authenticated; create role service_role bypassrls; create schema cris_private; grant usage on schema cris_private to authenticated,service_role; create table public.character_sheets (payload jsonb,revision integer); insert into public.character_sheets values ('{"name":"QA","inventory":[{"id":"keep"}]}',7);`,
  );
  await db.exec(await readFile(migrationPath, "utf8"));
  return db;
}
export async function ingest(db, d, expected = 2) {
  return (
    await db.query(
      "select cris_private.import_op2_ritual_catalog($1::jsonb,$2,$3) as report",
      [JSON.stringify(d), "a".repeat(64), expected],
    )
  ).rows[0].report;
}
