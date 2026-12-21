// Admin-only import tooling. No player data, credentials or catalogue text is bundled here.
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { resolve, dirname, sep } from "node:path";
import { fileURLToPath } from "node:url";
const level = { 1: 1, 2: 4, 3: 7, 4: 9 };
const fail = (message) => {
  throw Error(message);
};
export function validateCatalog(d, expected = 110) {
  if (!Number.isSafeInteger(expected) || expected < 1 || expected > 10000)
    fail("Invalid expected count.");
  if (
    !d ||
    Array.isArray(d) ||
    d.campaign !== "Reescritos" ||
    !/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/.test(d.catalog_version || "")
  )
    fail("Invalid catalogue identity/version.");
  if (
    d.import_safety?.default_player_visible !== false ||
    d.import_safety?.default_enabled !== false ||
    d.mechanics?.homebrew_not_official !== true ||
    d.mechanics?.player_visible_by_default !== false
  )
    fail("Catalogue must be private and experimental.");
  if (
    JSON.stringify(d.mechanics.circle_progression_homebrew) !==
    JSON.stringify(level)
  )
    fail("Unexpected circle progression.");
  if (
    !Array.isArray(d.rituals) ||
    d.rituals.length !== expected ||
    d.counts?.total !== expected
  )
    fail(`Expected ${expected} rituals.`);
  const ids = new Set(),
    slugs = new Set();
  for (const r of d.rituals) {
    if (
      !/^OP2-\d{3,}$/.test(r.id || "") ||
      ids.has(r.id) ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(r.slug || "") ||
      slugs.has(r.slug)
    )
      fail("Duplicate or invalid stable id/slug.");
    ids.add(r.id);
    slugs.add(r.slug);
    for (const k of [
      "name",
      "element",
      "origin",
      "source_key",
      "category_primary",
      "use_context",
      "casting_mode",
      "pd_calculation_rule",
      "effect_full",
      "effect_half",
      "effect_half_trigger",
      "half_effect_policy",
      "validation_status",
      "release_status",
      "recommended_access",
      "version",
    ])
      if (typeof r[k] !== "string" || !r[k].trim())
        fail(`Missing ${k} in ${r.id}.`);
    if (r.player_visible !== false || r.learned_by_default !== false)
      fail("Ritual must not be visible or learned by default.");
    if (
      !Array.isArray(r.elements) ||
      !r.elements.length ||
      r.elements.some((x) => typeof x !== "string") ||
      !Array.isArray(r.tags) ||
      r.tags.some((x) => typeof x !== "string")
    )
      fail("Invalid elements/tags.");
    if (
      r.categories_secondary !== undefined &&
      (!Array.isArray(r.categories_secondary) ||
        r.categories_secondary.some((x) => typeof x !== "string"))
    )
      fail("Invalid secondary categories.");
    if (
      !Number.isSafeInteger(r.pa_original_proposed) ||
      r.pa_original_proposed < 1 ||
      !Number.isSafeInteger(r.pd_proposed) ||
      r.pd_proposed < 0 ||
      (r.pd_override != null && r.pd_override !== r.pd_proposed)
    )
      fail("Invalid PA/PD or cost override.");
    const c = r.access_op2?.circle_op2;
    if (!level[c] || r.access_op2.min_level_base !== level[c])
      fail("Invalid base circle/level.");
    if (
      !Array.isArray(r.versions) ||
      r.versions.length !== 3 ||
      new Set(r.versions.map((v) => v.code)).size !== 3
    )
      fail("Each ritual requires three distinct version slots.");
    for (const v of r.versions) {
      const delta = { BASICO: 0, DISCENTE: 1, VERDADEIRO: 2 }[v.code],
        ec = c + delta;
      if (
        delta === undefined ||
        (v.effective_circle ?? null) !== (ec <= 4 ? ec : null) ||
        (v.min_level ?? null) !== (level[ec] ?? null)
      )
        fail("Invalid variant progression.");
      if (typeof v.enabled !== "boolean") fail("Missing source variant flag.");
      if (v.code === "BASICO") {
        if (
          v.requires_learning !== true ||
          v.effect_full !== r.effect_full ||
          v.effect_half !== r.effect_half ||
          v.pa_original !== r.pa_original_proposed ||
          v.pd_initial !== r.pd_proposed
        )
          fail("Base variant differs from source ritual.");
      } else if (
        v.enabled !== false ||
        v.effect_full !== null ||
        v.effect_half !== null ||
        "pa_original" in v ||
        "pd_initial" in v
      )
        fail(
          "Unreviewed variants must remain disabled and without executable effects/costs.",
        );
    }
  }
  return d;
}
const group = (rows, key) =>
  rows.reduce((out, r) => {
    out[r[key]] = (out[r[key]] || 0) + 1;
    return out;
  }, {});
export function summarize(d) {
  return {
    catalog_version: d.catalog_version,
    rituals: d.rituals.length,
    version_slots: d.rituals.length * 3,
    unreviewed_disabled: d.rituals
      .flatMap((r) => r.versions)
      .filter((v) => v.code !== "BASICO" && !v.enabled).length,
    source_basic_exists: d.rituals.filter((r) =>
      r.versions.some((v) => v.code === "BASICO" && v.enabled),
    ).length,
    player_visible: d.rituals.filter((r) => r.player_visible).length,
    circles: group(
      d.rituals.map((r) => r.access_op2),
      "circle_op2",
    ),
    elements: group(d.rituals, "element"),
    categories: group(d.rituals, "category_primary"),
    contexts: group(d.rituals, "use_context"),
    release_status: group(d.rituals, "release_status"),
    cost_overrides: d.rituals.filter((r) => r.pd_override != null).length,
  };
}
export function importSQL(d, sha, expected = 110) {
  validateCatalog(d, expected);
  if (!/^[a-f0-9]{64}$/.test(sha)) fail("Invalid source SHA-256.");
  const json = JSON.stringify(d),
    tag = `$op2_${sha.slice(0, 24)}$`;
  if (json.includes(tag)) fail("Unsafe SQL delimiter.");
  return `-- PRIVATE GENERATED DATA: do not commit or serve this file.\nselect cris_private.import_op2_ritual_catalog(${tag}${json}${tag}::jsonb, '${sha}', ${expected});\n`;
}
export async function loadCatalog(path, expected = 110) {
  const raw = await readFile(path);
  const d = validateCatalog(JSON.parse(raw.toString("utf8")), expected);
  return { document: d, sha: createHash("sha256").update(raw).digest("hex") };
}
export async function main(args) {
  const [command, input, output, count] = args,
    expected = count === undefined ? 110 : Number(count);
  if (!["validate", "sql"].includes(command) || !input)
    fail(
      "Usage: node catalog.mjs validate INPUT.json | sql INPUT.json PRIVATE_OUTPUT.sql [expected_count]",
    );
  const { document: d, sha } = await loadCatalog(input, expected);
  if (command === "sql") {
    if (!output) fail("Provide a private output path.");
    const root = resolve(dirname(fileURLToPath(import.meta.url)), "../.."),
      out = resolve(output);
    if (out === root || out.startsWith(root + sep))
      fail("Seed output must stay outside the public Git repository.");
    await writeFile(out, importSQL(d, sha, expected), {
      encoding: "utf8",
      mode: 0o600,
      flag: "wx",
    });
  }
  return {
    ...summarize(d),
    source_sha256: sha,
    ...(command === "sql" ? { private_sql_created: true } : {}),
  };
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  main(process.argv.slice(2))
    .then((r) => console.log(JSON.stringify(r, null, 2)))
    .catch((e) => {
      console.error(e.message);
      process.exitCode = 1;
    });
