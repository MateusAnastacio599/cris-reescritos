import test from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, stat, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { validateCatalog, importSQL, main } from "./catalog.mjs";
import { fixture } from "./fixture.mjs";
import { database, ingest } from "./test-support.mjs";
const setup = async (t) => {
  const db = await database();
  t.after(() => db.close());
  return db;
};
test("source contract rejects duplicate ids/slugs, visibility, wrong progression and upgraded effects", () => {
  for (const edit of [
    (d) => (d.rituals[1].id = d.rituals[0].id),
    (d) => (d.rituals[1].slug = d.rituals[0].slug),
    (d) => (d.rituals[0].player_visible = true),
    (d) => (d.rituals[0].learned_by_default = true),
    (d) => (d.rituals[0].access_op2.min_level_base = 4),
    (d) => (d.rituals[0].versions[1].enabled = true),
    (d) => (d.rituals[0].versions[2].effect_full = "não aprovado"),
  ]) {
    const d = fixture();
    edit(d);
    assert.throws(() => validateCatalog(d, 2));
  }
  assert.doesNotThrow(() => validateCatalog(fixture(), 2));
});
test("migration creates private catalogue and idempotent import with distinct effect/version data", async (t) => {
  const db = await setup(t),
    d = fixture(),
    first = await ingest(db, d);
  assert.equal(first.inserted, 2);
  assert.equal(first.versions, 6);
  const before = (
    await db.query(
      "select ritual_id,row_revision,created_at,updated_at,source_record from cris_private.op2_rituals order by ritual_id",
    )
  ).rows;
  const again = await ingest(db, d);
  assert.equal(again.already_imported, true);
  assert.equal(again.updated, 0);
  assert.deepEqual(
    (
      await db.query(
        "select ritual_id,row_revision,created_at,updated_at,source_record from cris_private.op2_rituals order by ritual_id",
      )
    ).rows,
    before,
  );
  assert.equal(
    (
      await db.query(
        "select count(*)::int as n from cris_private.op2_catalog_releases",
      )
    ).rows[0].n,
    1,
  );
  assert.deepEqual(
    before.map((r) => r.source_record),
    d.rituals,
  );
});
test("basic source existence grants no execution/visibility and all unreviewed slots remain null/disabled", async (t) => {
  const db = await setup(t);
  await ingest(db, fixture());
  const rows = (
    await db.query(
      "select code,source_enabled,enabled,effect_full,effect_half,pa_original,pd_initial from cris_private.op2_ritual_versions",
    )
  ).rows;
  assert.equal(
    rows.filter((r) => r.code === "BASICO" && r.source_enabled).length,
    2,
  );
  assert.ok(rows.every((r) => !r.enabled));
  assert.ok(
    rows
      .filter((r) => r.code !== "BASICO")
      .every(
        (r) =>
          r.effect_full === null &&
          r.effect_half === null &&
          r.pa_original === null &&
          r.pd_initial === null &&
          !r.source_enabled,
      ),
  );
  assert.equal(
    (
      await db.query(
        "select count(*)::int n from cris_private.op2_rituals where player_visible or enabled or learned_by_default",
      )
    ).rows[0].n,
    0,
  );
});
test("a new release updates only changed records, increments revisions, keeps IDs and immutable source history", async (t) => {
  const db = await setup(t),
    d = fixture();
  await ingest(db, d);
  const next = structuredClone(d);
  next.catalog_version = "0.4.1-preliminar";
  next.rituals[0].pa_original_proposed = 11;
  next.rituals[0].versions[0].pa_original = 11;
  const r = await ingest(db, next);
  assert.equal(r.updated, 1);
  assert.equal(r.unchanged, 1);
  const rows = (
    await db.query(
      "select ritual_id,row_revision,pa_original from cris_private.op2_rituals order by ritual_id",
    )
  ).rows;
  assert.deepEqual(
    rows.map((r) => r.row_revision),
    [2, 1],
  );
  assert.equal(rows[0].pa_original, 11);
  assert.deepEqual(
    (
      await db.query(
        "select source_document from cris_private.op2_catalog_releases where catalog_version=$1",
        [d.catalog_version],
      )
    ).rows[0].source_document,
    d,
  );
  await assert.rejects(
    db.exec(
      "update cris_private.op2_catalog_releases set source_sha256=repeat('b',64)",
    ),
    /immutable/,
  );
  await assert.rejects(
    db.exec("delete from cris_private.op2_catalog_releases"),
    /immutable/,
  );
});
test("same-version changes, silent deletion, id replacement and downgrades fail atomically", async (t) => {
  const db = await setup(t),
    d = fixture();
  await ingest(db, d);
  const edit = structuredClone(d);
  edit.rituals[0].name = "Outro";
  await assert.rejects(ingest(db, edit), /different contents/);
  edit.catalog_version = "0.4.1";
  edit.rituals.splice(1, 1);
  edit.counts.total = 1;
  await assert.rejects(ingest(db, edit, 1), /omits/);
  edit.rituals[0].id = "OP2-999";
  await assert.rejects(ingest(db, edit, 1), /omits/);
  const old = structuredClone(d);
  old.catalog_version = "0.3.9";
  await assert.rejects(ingest(db, old), /increase/);
  assert.equal(
    (await db.query("select count(*)::int n from cris_private.op2_rituals"))
      .rows[0].n,
    2,
  );
});
test("Postgres revalidates malformed source independently of the CLI and rolls back all writes", async (t) => {
  const db = await setup(t);
  for (const edit of [
    (d) => (d.rituals[0].versions[1].enabled = true),
    (d) => (d.rituals[0].player_visible = true),
    (d) => (d.rituals[1].effect_half = ""),
    (d) => (d.rituals[1].versions[0].min_level = 9),
    (d) => (d.rituals[1].pd_override = 9),
  ]) {
    const d = fixture();
    edit(d);
    await assert.rejects(ingest(db, d));
    assert.equal(
      (await db.query("select count(*)::int n from cris_private.op2_rituals"))
        .rows[0].n,
      0,
    );
  }
});
test("anon/authenticated cannot read or import; RLS still hides rows even if SELECT is accidentally granted", async (t) => {
  const db = await setup(t);
  await ingest(db, fixture());
  for (const role of ["anon", "authenticated"]) {
    const acl = (
      await db.query(
        `select has_table_privilege('${role}','cris_private.op2_rituals','select') as can_read,has_function_privilege('${role}','cris_private.import_op2_ritual_catalog(jsonb,text,integer)','execute') as can_import`,
      )
    ).rows[0];
    assert.equal(acl.can_read, false);
    assert.equal(acl.can_import, false);
    await db.exec("set role " + role);
    await assert.rejects(
      db.query("select * from cris_private.op2_rituals"),
      /permission denied/,
    );
    await db.exec("reset role");
  }
  await db.exec(
    "create role rls_probe; grant usage on schema cris_private to rls_probe; grant select on cris_private.op2_rituals to rls_probe; set role rls_probe",
  );
  assert.equal(
    (await db.query("select count(*)::int n from cris_private.op2_rituals"))
      .rows[0].n,
    0,
  );
  await db.exec("reset role");
});
test("service role can run the invoker importer without broadening player permissions", async (t) => {
  const db = await setup(t);
  await db.exec("set role service_role");
  assert.equal((await ingest(db, fixture())).inserted, 2);
  await db.exec("reset role");
  const f = (
    await db.query(
      "select prosecdef,proconfig from pg_proc where proname='import_op2_ritual_catalog'",
    )
  ).rows[0];
  assert.equal(f.prosecdef, false);
  assert.ok(f.proconfig.some((v) => v.startsWith("search_path=")));
});
test("elements, tags, secondary categories, exceptions and narrative exclusivity round-trip exactly", async (t) => {
  const db = await setup(t),
    d = fixture();
  d.rituals[0].elements = ["Sangue", "Conhecimento"];
  d.rituals[0].element = "Sangue/Conhecimento";
  d.rituals[0].categories_secondary = ["PROTECAO"];
  d.rituals[0].pd_override = 2;
  await ingest(db, d);
  const rows = (
    await db.query(
      "select elements,tags,categories_secondary,pd_override,exclusive_character_key,requires_gm from cris_private.op2_rituals order by ritual_id",
    )
  ).rows;
  assert.deepEqual(rows[0].elements, ["Sangue", "Conhecimento"]);
  assert.deepEqual(rows[0].categories_secondary, ["PROTECAO"]);
  assert.equal(rows[0].pd_override, 2);
  assert.equal(rows[1].exclusive_character_key, "QA_EXCLUSIVO");
  assert.equal(rows[1].requires_gm, true);
});
test("existing character sheets and revisions are untouched, including text that looks like SQL", async (t) => {
  const db = await setup(t),
    before = (await db.query("select * from public.character_sheets")).rows,
    d = fixture();
  d.rituals[0].name = "x'); delete from public.character_sheets; --";
  d.rituals[0].custom_future = { retain: ["a", "b"] };
  await db.exec(importSQL(d, "a".repeat(64), 2));
  assert.deepEqual(
    (await db.query("select * from public.character_sheets")).rows,
    before,
  );
  assert.deepEqual(
    (
      await db.query(
        "select source_record from cris_private.op2_rituals order by ritual_id",
      )
    ).rows[0].source_record,
    d.rituals[0],
  );
});
test("public exposure flags are enforced by table constraints, not merely by an import default", async (t) => {
  const db = await setup(t);
  await ingest(db, fixture());
  for (const query of [
    "update cris_private.op2_rituals set player_visible=true",
    "update cris_private.op2_rituals set enabled=true",
    "update cris_private.op2_ritual_versions set enabled=true",
    "update cris_private.op2_ritual_catalogs set enabled=true",
  ])
    await assert.rejects(db.exec(query), /check constraint/);
});
test("SQL generation refuses public seed paths, uses private permissions and never overwrites", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "op2-import-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const input = join(dir, "source.json"),
    output = join(dir, "seed.sql");
  await writeFile(input, JSON.stringify(fixture()));
  await assert.rejects(
    main(["sql", input, new URL("./seed.sql", import.meta.url).pathname, "2"]),
    /outside the public Git/,
  );
  assert.equal(
    (await main(["sql", input, output, "2"])).private_sql_created,
    true,
  );
  assert.equal((await stat(output)).mode & 0o777, 0o600);
  assert.match(await readFile(output, "utf8"), /PRIVATE GENERATED DATA/);
  await assert.rejects(main(["sql", input, output, "2"]), /EEXIST/);
});
