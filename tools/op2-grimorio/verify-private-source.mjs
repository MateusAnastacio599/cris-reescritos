// Optional integration check: reads private data locally; never prints catalogue text.
import assert from "node:assert/strict";
import { loadCatalog, summarize } from "./catalog.mjs";
import { database } from "./test-support.mjs";
const { document: d, sha } = await loadCatalog(process.argv[2]);
const db = await database();
try {
  const before = (await db.query("select * from public.character_sheets")).rows;
  const run = async () =>
    (
      await db.query(
        "select cris_private.import_op2_ritual_catalog($1::jsonb,$2,110) report",
        [JSON.stringify(d), sha],
      )
    ).rows[0].report;
  const first = await run();
  assert.equal(first.inserted, 110);
  const rows = (
    await db.query(
      "select source_record,row_revision,updated_at from cris_private.op2_rituals order by ritual_id",
    )
  ).rows;
  assert.deepEqual(
    rows.map((r) => r.source_record),
    d.rituals.toSorted((a, b) => a.id.localeCompare(b.id)),
  );
  const variants = (
    await db.query(
      "select ritual_id,code,source_record from cris_private.op2_ritual_versions",
    )
  ).rows;
  assert.equal(variants.length, 330);
  for (const v of variants)
    assert.deepEqual(
      v.source_record,
      d.rituals
        .find((r) => r.id === v.ritual_id)
        .versions.find((s) => s.code === v.code),
    );
  assert.equal((await run()).already_imported, true);
  assert.deepEqual(
    (
      await db.query(
        "select source_record,row_revision,updated_at from cris_private.op2_rituals order by ritual_id",
      )
    ).rows,
    rows,
  );
  assert.deepEqual(
    (await db.query("select * from public.character_sheets")).rows,
    before,
  );
  console.log(
    JSON.stringify(
      {
        ...summarize(d),
        source_sha256: sha,
        full_source_roundtrip: true,
        versions_roundtrip: true,
        idempotent: true,
        existing_sheets_unchanged: true,
      },
      null,
      2,
    ),
  );
} finally {
  await db.close();
}
