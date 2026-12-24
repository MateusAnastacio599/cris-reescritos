import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import {
  MUNDANE_V8,
  PARANORMAL_V1,
  compatibility,
  resolveDomain,
  prepareProgressionWrite,
  validateVocationContract,
} from "../../quadro/sheet-contracts.js";
import {
  newCharacter,
  normalize,
  startingAbilities,
  advance,
  training,
  resources,
  data,
  resourceOrigins,
} from "../../quadro/sheet-vulcan.js";
import { advanceNex } from "../../quadro/sheet-paranormal.js";
import { unifiedSheet } from "../../quadro/sheet-unified.js";
import { mountVulcanSheet } from "../../quadro/sheet-vulcan-ui.js";
import {
  SheetRepository,
  SheetDraftJournal,
} from "../../quadro/sheet-store.js";
import { setup, sample, tick } from "./sheet-test-support.mjs";
const legacy = () => {
  const s = sample();
  delete s.sheetExperience.contracts;
  delete s.sheetExperience.paranormal;
  for (const a of s.abilities) {
    delete a.acquisition;
    delete a.atLevel;
  }
  s.custom = { nested: { keep: true } };
  return s;
};

test("new sheets bind four independent domain versions without adding another progression history", () => {
  const s = newCharacter(),
    d = s.sheetExperience.contracts.domains;
  assert.deepEqual(d.mundane, { id: "vulcan-v8", version: 8 });
  assert.equal(d.abilities.id, "vulcan-abilities");
  assert.equal(d.vocation.id, "vulcan-vocations");
  assert.equal(d.paranormal.version, 1);
  assert.deepEqual(s.sheetExperience.progression, []);
  assert.ok(Object.isFrozen(MUNDANE_V8.attributeLevels));
  assert.ok(Object.isFrozen(PARANORMAL_V1.opportunities[0]));
  assert.throws(() => MUNDANE_V8.attributeLevels.push(3), TypeError);
});
test("legacy reads change no fields, resources or provenance; write adoption is additive and idempotent", () => {
  const s = legacy();
  s.level = 4;
  s.resources = { pvMax: 70, pvCurrent: 3, pdMax: 55, pdCurrent: 0 };
  s.abilities.push({
    id: "personal",
    name: "Pessoal",
    description: "Texto próprio",
    future: { keep: true },
  });
  const before = structuredClone(s);
  assert.deepEqual(normalize(s), s);
  assert.deepEqual(unifiedSheet(s), s);
  const saved = prepareProgressionWrite(s);
  assert.deepEqual(s, before);
  assert.deepEqual(saved.resources, before.resources);
  assert.deepEqual(saved.custom, s.custom);
  assert.deepEqual(
    saved.sheetExperience.progression,
    s.sheetExperience.progression,
  );
  assert.equal(saved.sheetExperience.paranormal, undefined);
  assert.ok(
    saved.abilities.every(
      (a) => a.acquisition.origin === "legacy" && a.acquisition.level === null,
    ),
  );
  assert.equal(saved.abilities.at(-1).acquisition.nature, "unknown");
  assert.deepEqual(prepareProgressionWrite(saved), saved);
});
test("adopting pre-OP2 data never replaces authored ability text or grants a missing historical benefit", () => {
  const s = legacy();
  delete s.sheetExperience;
  s.abilities = [
    { id: "mine", name: "Minha técnica", description: "Original", unknown: 12 },
  ];
  const n = unifiedSheet(s);
  assert.equal(n.abilities.length, 1);
  assert.deepEqual(n.abilities[0], s.abilities[0]);
  assert.deepEqual(n.resources, s.resources);
  assert.deepEqual(n.custom, s.custom);
});
test("unknown domain/schema/snapshot versions are preserved, reported and never silently defaulted", () => {
  for (const edit of [
    (s) => (s.sheetExperience.contracts.schema = 9),
    (s) => (s.sheetExperience.contracts.domains.mundane.version = 9),
    (s) => (s.sheetExperience.contracts.domains.abilities.version = 9),
    (s) => (s.sheetExperience.contracts.domains.vocation.version = 9),
    (s) => (s.sheetExperience.contracts.domains.paranormal.version = 9),
    (s) => (s.sheetExperience.rules.version = 9),
    (s) => (s.sheetExperience.paranormal.schema = 9),
    (s) => (s.sheetExperience.rules.trainingLevels = [2]),
  ]) {
    const s = sample();
    edit(s);
    const copy = structuredClone(s);
    assert.equal(compatibility(s).compatible, false);
    assert.throws(() => prepareProgressionWrite(s), /incompatível/);
    assert.throws(() => advance(s, { from: 1, attribute: "mente", pv: 3 }));
    assert.deepEqual(s, copy);
  }
});
test("missing old snapshot parameters resolve to archived v8; explicit conflicting schedules do not", () => {
  const s = legacy();
  s.sheetExperience.rules = { id: "vulcan-v8", version: 8 };
  assert.deepEqual(resolveDomain(s, "mundane").attributeLevels, [2, 5, 8]);
  assert.equal(advance(s, { from: 1, attribute: "mente", pv: 3 }).level, 2);
  s.sheetExperience.rules.trainingLevels = [2, 6, 9];
  assert.equal(compatibility(s).compatible, false);
});
test("new creation grants have independent nature/acquisition axes and stable identities after repeated re-edit", () => {
  let s = sample();
  const original = s.abilities.map((a) => ({
    id: a.id,
    acquisition: a.acquisition,
  }));
  for (let i = 0; i < 4; i++) s = startingAbilities(normalize(s));
  assert.deepEqual(
    s.abilities.map((a) => ({ id: a.id, acquisition: a.acquisition })),
    original,
  );
  assert.equal(
    s.abilities.find((a) => a.vulcanSlot === "profile").acquisition.nature,
    "profile",
  );
  assert.equal(
    s.abilities.find((a) => a.vulcanSlot === "vocation").acquisition.nature,
    "vocation",
  );
  assert.ok(
    s.abilities.every(
      (a) => a.acquisition.origin === "creation" && a.acquisition.level === 1,
    ),
  );
});
test("training a vocation ability is classified as vocation/training and upgrades retain original acquisition", () => {
  let s = sample();
  s.level = 3;
  s = training(s, 3, {
    abilityId: "vocation-militar",
    military: "fogo",
    buildChoices: { military: "fogo" },
  });
  const a = s.abilities.find((a) => a.catalogId === "vocation-militar");
  assert.equal(a.acquisition.nature, "vocation");
  assert.equal(a.acquisition.origin, "training");
  assert.equal(a.acquisition.level, 3);
  assert.deepEqual(a.acquisition.choices, { military: "fogo" });
  const before = structuredClone(s);
  assert.throws(
    () => training(s, 3, { abilityId: "estoico" }),
    /já registrado/,
  );
  assert.deepEqual(s, before);
  s.level = 6;
  s = training(s, 6, { upgradeId: a.id });
  const improved = s.abilities.find((x) => x.id === a.id);
  assert.deepEqual(improved.acquisition, a.acquisition);
  assert.equal(improved.upgrades.at(-1).acquisition.origin, "training");
  assert.equal(improved.upgrades.at(-1).acquisition.level, 6);
});
test("optional natural upgrades have milestone provenance and never grant a specialised vocation", () => {
  let s = sample();
  s.level = 4;
  data(s).options.naturalUpgrades = true;
  const a = s.abilities.find((a) => a.vulcanSlot === "profile");
  s = training(s, 4, { upgradeId: a.id });
  assert.equal(
    s.abilities.find((x) => x.id === a.id).upgrades.at(-1).acquisition.origin,
    "automatic-milestone",
  );
  assert.equal(s.sheetExperience.contracts.vocation, undefined);
});
test("two identical previews and sequential evolution through 10 preserve spent resources and exact schedules", () => {
  let s = sample();
  s.resources = { ...resources(s), pvCurrent: 2, pdCurrent: 0 };
  s.sheetExperience.creation = false;
  const skills = structuredClone(s.skills);
  const count = s.abilities.length;
  const c = { from: 1, attribute: "mente", pv: 4 };
  const a = advance(s, c),
    b = advance(s, c);
  assert.deepEqual(a.resources, b.resources);
  assert.deepEqual(a.abilities, b.abilities);
  assert.deepEqual(s.skills, skills);
  let attrs = 0;
  const trainingIds = ["estoico", "incansavel", "persistente"];
  for (let level = 2; level <= 10; level++) {
    const before = structuredClone(s),
      choice = { from: s.level, pv: level % 7 };
    if ([2, 5, 8].includes(level)) {
      choice.attribute = s.attributes.fisico === "d12" ? "emocao" : "fisico";
      attrs++;
    }
    if ([3, 6, 9].includes(level)) choice.abilityId = trainingIds.shift();
    // Use valid general abilities selected dynamically below when a proposed ID is absent.
    if (choice.abilityId) {
      const catalog = resolveDomain(s, "abilities").abilities;
      choice.abilityId = catalog.find(
        (a) =>
          a.category === "general" &&
          !s.abilities.some((x) => x.catalogId === a.id) &&
          a.id !== "quebrar-limites" &&
          a.id !== "criativo",
      ).id;
    }
    s = advance(s, choice);
    assert.equal(s.level, level);
    assert.equal(s.nex, before.nex);
    assert.equal(
      s.resources.pvMax - s.resources.pvCurrent,
      before.resources.pvMax - before.resources.pvCurrent,
    );
    assert.equal(
      s.resources.pdMax - s.resources.pdCurrent,
      before.resources.pdMax - before.resources.pdCurrent,
    );
    assert.deepEqual(
      s.sheetExperience.progression.at(-1).domainRules,
      s.sheetExperience.contracts.domains,
    );
  }
  assert.equal(attrs, 3);
  assert.equal(s.abilities.length, count + 3);
  assert.equal(data(s).training.length, 3);
  assert.throws(() => advance(s, { from: 10, pv: 3 }), /nível 10/);
});
test("NEX stays independent and unrecorded past gains remain unknown after contracts are adopted", () => {
  let s = legacy();
  s.level = 3;
  s.resources = { pvMax: 50, pvCurrent: 1, pdMax: 40, pdCurrent: 0 };
  const out = prepareProgressionWrite(s);
  assert.deepEqual(out.resources, s.resources);
  assert.equal(
    resourceOrigins(out).find((r) => r.label === "Nível 2").pv,
    null,
  );
  s = sample();
  s = advanceNex(s, 30);
  const before = structuredClone(s);
  s = advance(s, { from: 1, attribute: "mente", pv: 2 });
  assert.equal(s.nex, 30);
  assert.deepEqual(
    s.sheetExperience.paranormal,
    before.sheetExperience.paranormal,
  );
  assert.equal(s.resources.pdMax, before.resources.pdMax + 4);
});
test("vocation structure accepts 1/5 milestones, arbitrary choices/state, and no training cost without executing them", () => {
  const v = {
    schema: 1,
    id: "espadachim",
    version: "1.1",
    milestones: [
      {
        id: "danca",
        characterLevel: 1,
        abilityRefs: ["danca"],
        consumesTraining: false,
      },
      {
        id: "tecnica",
        characterLevel: 5,
        abilityRefs: ["tecnica"],
        consumesTraining: false,
      },
    ],
    choices: {},
    state: { future: true },
    extension: { keep: 1 },
  };
  assert.equal(validateVocationContract(v), v);
  const s = sample();
  s.sheetExperience.contracts.vocation = v;
  const before = s.abilities.length;
  const n = prepareProgressionWrite(s);
  assert.deepEqual(n.sheetExperience.contracts.vocation, v);
  assert.equal(n.abilities.length, before);
  assert.equal(data(n).training.length, 0);
  const different = {
    ...v,
    id: "outra",
    state: { charge: 2 },
    choices: { element: "Morte" },
  };
  assert.equal(validateVocationContract(different), different);
  assert.throws(
    () =>
      validateVocationContract({
        ...v,
        milestones: [{ ...v.milestones[0], consumesTraining: true }],
      }),
    /incompatível/,
  );
});
test("unknown nested fields and acquisition extensions survive JSON round trips and evolution", () => {
  let s = sample();
  s.sheetExperience.contracts.extension = { keep: [1] };
  s.sheetExperience.contracts.domains.mundane.extension = { keep: 2 };
  s.abilities[0].acquisition.extra = { keep: true };
  s.custom = { deep: { untouched: 1 } };
  s = advance(s, { from: 1, attribute: "mente", pv: 4 });
  const n = prepareProgressionWrite(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(n.custom, s.custom);
  assert.deepEqual(n.sheetExperience.contracts, s.sheetExperience.contracts);
  assert.deepEqual(n.abilities, s.abilities);
});
test("duplicate grant metadata is rejected without deleting either entry", () => {
  const s = sample();
  s.abilities.push({ ...structuredClone(s.abilities[0]), id: "duplicate" });
  const before = structuredClone(s);
  assert.throws(() => prepareProgressionWrite(s), /duplicada/);
  assert.deepEqual(s, before);
});
test("unknown ability/upgraded acquisition schemas cannot be overwritten by old clients", () => {
  for (const upgraded of [false, true]) {
    const s = sample();
    if (upgraded)
      s.abilities[0].upgrades = [
        { acquisition: { ...s.abilities[0].acquisition, schema: 9 } },
      ];
    else s.abilities[0].acquisition.schema = 9;
    assert.equal(compatibility(s).compatible, false);
  }
});
test("UI exposes a preserved incompatible payload and export without creating a writer or modifying cloud/draft", async (t) => {
  const dom = new JSDOM("<main></main>", { url: "https://qa.test" });
  t.after(() => dom.window.close());
  const s = sample();
  s.sheetExperience.contracts.domains.abilities.version = 99;
  let writes = 0;
  const bridge = {
    identity: { userId: "qa" },
    campaignId: "c",
    loadSheetRecord: async () => ({
      userId: "qa",
      campaignId: "c",
      revision: 3,
      payload: s,
    }),
    saveSheetRecord: async () => {
      writes++;
    },
  };
  const api = await mountVulcanSheet(
    dom.window.document.querySelector("main"),
    { bridge, identity: bridge.identity, storage: dom.window.localStorage },
  );
  t.after(() => api.close());
  assert.deepEqual(api.payload, s);
  assert.match(dom.window.document.body.textContent, /Ficha preservada/);
  assert.ok(dom.window.document.querySelector("[data-preserved-export]"));
  assert.equal(dom.window.document.querySelector("form"), null);
  await api.flush();
  assert.equal(writes, 0);
  assert.equal(dom.window.localStorage.length, 0);
});
test("repository rejects unsupported versions before calling the client and retains its input", async () => {
  const s = sample();
  s.sheetExperience.contracts.schema = 9;
  let calls = 0;
  const repo = new SheetRepository({
    context: () => ({ userId: "qa", campaignId: "c" }),
    client: async () => {
      calls++;
      throw Error("unexpected");
    },
  });
  const before = structuredClone(s);
  await assert.rejects(
    repo.save(s, { userId: "qa", campaignId: "c", revision: 1 }),
    /incompatível/,
  );
  assert.equal(calls, 0);
  assert.deepEqual(s, before);
});
test("reopening and autosaving a guided edit retain grant IDs, versions, wounds and unknown data", async (t) => {
  const s = sample();
  s.resources.pvCurrent = 2;
  s.custom = { keep: 1 };
  const u = await setup(t, { payload: s });
  await u.open("guided-edit");
  await u.fill("name", "Revisado");
  u.root.querySelector('[data-step="8"]').click();
  await tick();
  await u.click("complete");
  await u.api.flush();
  const row = structuredClone(u.row.payload);
  assert.deepEqual(
    row.abilities.map((a) => [a.id, a.acquisition]),
    s.abilities.map((a) => [a.id, a.acquisition]),
  );
  assert.deepEqual(row.resources, s.resources);
  assert.deepEqual(row.custom, s.custom);
  assert.deepEqual(row.sheetExperience.contracts, s.sheetExperience.contracts);
  assert.deepEqual(unifiedSheet(row), row);
});
test("concurrent evolution leaves a recoverable local draft and never overwrites the winning device", async (t) => {
  const u = await setup(t);
  await u.open("evolve");
  await u.fill("attribute", "mente");
  await u.submit("evolve");
  u.compete();
  await u.click("apply-preview");
  await u.api.flush();
  assert.equal(u.row.payload.level, 1);
  assert.equal(u.api.payload.level, 2);
  const journal = new SheetDraftJournal(u.dom.window.localStorage, {
    userId: "qa",
    campaignId: "test",
  });
  const draft = journal.read();
  assert.equal(draft.payload.level, 2);
  assert.deepEqual(
    draft.payload.sheetExperience.contracts,
    u.api.payload.sheetExperience.contracts,
  );
  assert.match(
    u.root.querySelector("[data-error-text]").textContent,
    /outra aba/,
  );
});
test("an incompatible remote reload never advances the local revision or authorizes overwriting it", async (t) => {
  const u = await setup(t),
    load = u.bridge.loadSheetRecord;
  const before = structuredClone(u.api.payload);
  const future = structuredClone(before);
  future.sheetExperience.contracts.schema = 99;
  u.bridge.loadSheetRecord = async () => ({
    ...(await load()),
    revision: 99,
    payload: future,
  });
  await u.click("reload");
  assert.deepEqual(u.api.payload, before);
  assert.match(
    u.root.querySelector("[data-error-text]").textContent,
    /incompatível/,
  );
  // The original repository revision is retained; a later normal edit remains a
  // normal CAS operation, never an adoption of the unsupported row at revision 99.
  await u.api.flush();
  assert.notEqual(u.row.revision, 99);
});
test("unrecognised older rule IDs and future legacy schemas do not become a new default ruleset", () => {
  for (const rules of [
    { id: "future-system", version: 1 },
    { id: "le-aprimorado-v1", version: 99 },
  ]) {
    const s = legacy();
    s.sheetExperience.rules = rules;
    const before = structuredClone(s);
    assert.equal(compatibility(s).compatible, false);
    assert.throws(() => unifiedSheet(s), /incompatível/);
    assert.deepEqual(s, before);
  }
  const s = sample();
  s.sheetExperience.vulcan.schema = 99;
  assert.equal(compatibility(s).compatible, false);
});

test("the three existing sheet distribution surfaces contain identical contracts and integrations", () => {
  for (const file of [
    "sheet-contracts.js",
    "sheet-vocations.js",
    "sheet-vocation-ui.js",
    "sheet-grimoire.js",
    "sheet-grimoire.css",
    "sheet-paranormal-ui.js",
    "sheet-playable-02.css",
    "sheet-autosave.js",
    "sheet-build.js",
    "sheet-vulcan.js",
    "sheet-paranormal.js",
    "sheet-paranormal-catalog.js",
    "sheet-paranormal-catalog-ui.js",
    "sheet-store.js",
    "sheet-unified.js",
    "sheet-vulcan-ui.js",
  ]) {
    const original = readFileSync(
      new URL("../../quadro/" + file, import.meta.url),
      "utf8",
    );
    for (const root of ["../integration-main/quadro/", "../dist/cris/quadro/"])
      assert.equal(
        readFileSync(new URL(root + file, import.meta.url), "utf8"),
        original,
        file,
      );
  }
});

test("JSONB object-key reordering never turns a persisted supported rules snapshot into an incompatibility", () => {
  const reorder = (v) =>
    Array.isArray(v)
      ? v.map(reorder)
      : v && typeof v === "object"
        ? Object.fromEntries(
            Object.keys(v)
              .sort()
              .reverse()
              .map((k) => [k, reorder(v[k])]),
          )
        : v;
  const s = reorder(JSON.parse(JSON.stringify(sample())));
  assert.equal(compatibility(s).compatible, true);
  assert.equal(advance(s, { from: 1, attribute: "mente", pv: 3 }).level, 2);
  assert.deepEqual(
    prepareProgressionWrite(s).sheetExperience.rules,
    s.sheetExperience.rules,
  );
});

test("an explicitly conflicting paranormal snapshot is preserved and cannot change resource calculations silently", () => {
  const s = sample();
  s.sheetExperience.paranormal.rules.nexGain = 3;
  const before = structuredClone(s);
  assert.equal(compatibility(s).compatible, false);
  assert.throws(() => advanceNex(s, 20), /incompatível/);
  assert.deepEqual(s, before);
});

test("review: recollecting initial slots preserves historical free-text choices and acquisition snapshots", () => {
  const s = sample();
  s.abilities[0].choice = "Escolha histórica do perfil";
  s.abilities[1].choice = "Nota antiga da vocação";
  const before = structuredClone(s);
  const n = startingAbilities(s);
  assert.deepEqual(n.abilities, before.abilities);
  assert.deepEqual(s, before);
});
test("review: guided editing unrelated identity never erases legacy choices or changes spent resources", async (t) => {
  const s = sample();
  s.abilities[0].choice = "Escolha histórica do perfil";
  s.abilities[1].choice = "Nota antiga da vocação";
  delete s.abilities[1].acquisition;
  s.resources.pvCurrent = 1;
  s.resources.pdCurrent = 0;
  const before = structuredClone(s);
  const u = await setup(t, { payload: s });
  await u.open("guided-edit");
  await u.fill("name", "Nome revisado");
  u.root.querySelector('[data-step="8"]').click();
  await tick();
  await u.click("complete");
  await u.api.flush();
  assert.deepEqual(
    u.row.payload.abilities.map((a) => a.choice),
    before.abilities.map((a) => a.choice),
  );
  assert.deepEqual(u.row.payload.resources, before.resources);
  assert.deepEqual(u.row.payload.skills, before.skills);
  assert.deepEqual(u.row.payload.attributes, before.attributes);
  assert.equal(u.row.payload.abilities[1].acquisition.origin, "legacy");
});
test("review: future acquisition without sheetExperience is recognised before adoption and remains exportable", async (t) => {
  const s = {
    name: "Arquivo futuro",
    abilities: [{ id: "future", acquisition: { schema: 99 } }],
  };
  assert.equal(compatibility(s).compatible, false);
  const u = await setup(t, { payload: s });
  assert.deepEqual(u.api.payload, s);
  assert.ok(u.root.querySelector("[data-preserved-export]"));
  await u.api.flush();
  assert.equal(u.row.revision, 1);
  assert.equal(u.dom.window.localStorage.length, 0);
});
test("review: malformed contract containers and envelope versions fail closed rather than being normalised away", () => {
  for (const value of [false, 0, "", [], { schema: 1, domains: false }]) {
    const s = sample();
    s.sheetExperience.contracts = value;
    const before = structuredClone(s);
    assert.equal(compatibility(s).compatible, false);
    assert.throws(() => prepareProgressionWrite(s));
    assert.deepEqual(s, before);
  }
  for (const value of [
    false,
    0,
    "",
    [],
    { version: "future" },
    { version: 0 },
  ]) {
    const s = sample();
    s.sheetExperience = value;
    const before = structuredClone(s);
    assert.equal(compatibility(s).compatible, false);
    assert.throws(() => prepareProgressionWrite(s));
    assert.deepEqual(s, before);
  }
});
test("review: additive write touches only contract/acquisition metadata, never existing payload fields or past history", () => {
  const s = sample();
  delete s.sheetExperience.contracts;
  for (const a of s.abilities) delete a.acquisition;
  delete s.sheetExperience.paranormal;
  s.custom = { keep: ["a", { deep: 1 }] };
  s.abilities[0].upgrades = [
    { atLevel: 1, description: "Anterior", unknown: { keep: 1 } },
  ];
  s.sheetExperience.progression = [{ kind: "old", unknown: { keep: true } }];
  const n = prepareProgressionWrite(s),
    clean = structuredClone(n);
  delete clean.sheetExperience.contracts;
  for (const a of clean.abilities) {
    delete a.acquisition;
    for (const u of a.upgrades || []) delete u.acquisition;
  }
  assert.deepEqual(clean, s);
  assert.deepEqual(prepareProgressionWrite(n), n);
});
test("review: size limit is checked again after additive metadata, before any database request", async () => {
  const s = sample();
  delete s.sheetExperience.contracts;
  for (const a of s.abilities) delete a.acquisition;
  const limit = 3 * 1024 * 1024;
  s.notes = "x".repeat(limit - JSON.stringify(s).length - 20);
  assert.ok(JSON.stringify(s).length < limit);
  assert.ok(JSON.stringify(prepareProgressionWrite(s)).length > limit);
  let calls = 0;
  const repo = new SheetRepository({
    context: () => ({ userId: "qa", campaignId: "c" }),
    client: async () => {
      calls++;
      throw Error("unexpected database request");
    },
  });
  await assert.rejects(
    repo.save(s, { userId: "qa", campaignId: "c", revision: 1 }),
    /grande/,
  );
  assert.equal(calls, 0);
});

// Same authenticated revision-CAS protocol as the pre-contract client. This is
// a transport simulation, not a second production persistence implementation.
function rollingClientFixture(payload) {
  let row = {
    user_id: "qa",
    campaign_id: "rolling",
    revision: 1,
    payload: structuredClone(payload),
  };
  const client = {
    from(table) {
      assert.equal(table, "character_sheets");
      let value,
        filters = [];
      const q = {
        select() {
          return q;
        },
        eq(k, v) {
          filters.push([k, v]);
          return q;
        },
        update(v) {
          value = v;
          return q;
        },
        async maybeSingle() {
          if (!filters.every(([k, v]) => row[k] === v)) return { data: null };
          if (value) {
            row = { ...row, ...structuredClone(value) };
            return { data: { revision: row.revision } };
          }
          return { data: structuredClone(row) };
        },
      };
      return q;
    },
  };
  const repo = new SheetRepository({
    client: async () => client,
    context: () => ({ userId: "qa", campaignId: "rolling" }),
  });
  const oldSave = async (payload, record) => {
    const result = await client
      .from("character_sheets")
      .update({
        payload: structuredClone(payload),
        revision: record.revision + 1,
      })
      .eq("user_id", record.userId)
      .eq("campaign_id", record.campaignId)
      .eq("revision", record.revision)
      .select("revision")
      .maybeSingle();
    if (!result.data)
      throw Object.assign(Error("A ficha mudou em outra aba."), {
        name: "SheetConflict",
      });
    return {
      ...record,
      payload: structuredClone(payload),
      revision: result.data.revision,
    };
  };
  return {
    repo,
    oldSave,
    get row() {
      return structuredClone(row);
    },
  };
}
test("review: pre-contract client already open cannot overwrite a newer evolution and retains its local draft", async (t) => {
  const { SheetAutosave } = await import("../../quadro/sheet-autosave.js");
  const s = sample();
  delete s.sheetExperience.contracts;
  for (const a of s.abilities) delete a.acquisition;
  const f = rollingClientFixture(s),
    oldRecord = await f.repo.load(),
    oldDraft = advance(oldRecord.payload, {
      from: 1,
      attribute: "mente",
      pv: 4,
    });
  const next = advance(oldRecord.payload, {
    from: 1,
    attribute: "mente",
    pv: 3,
  });
  await f.repo.save(next, oldRecord);
  const winner = f.row;
  const dom = new JSDOM("", { url: "https://qa.test" });
  t.after(() => dom.window.close());
  const journal = new SheetDraftJournal(dom.window.localStorage, {
    userId: "qa",
    campaignId: "rolling",
  });
  journal.save(oldDraft, oldRecord.revision, 0);
  const writer = new SheetAutosave({
    record: oldRecord,
    save: f.oldSave,
    delay: 9999,
  });
  t.after(() => writer.dispose());
  writer.schedule(oldDraft);
  assert.equal(await writer.flush(), false);
  assert.equal(writer.conflict, true);
  assert.deepEqual(f.row, winner);
  assert.deepEqual(writer.pending, oldDraft);
  assert.deepEqual(
    journal.read().payload,
    JSON.parse(JSON.stringify(oldDraft)),
  );
  assert.equal(winner.payload.level, 2);
});
test("review: old compatible client may write first after deployment; new client adopts metadata without retroactive gains", async () => {
  const s = sample();
  delete s.sheetExperience.contracts;
  for (const a of s.abilities) delete a.acquisition;
  const f = rollingClientFixture(s),
    record = await f.repo.load();
  const oldSaved = await f.oldSave(
    { ...record.payload, notes: "Nota do cliente anterior" },
    record,
  );
  assert.equal(oldSaved.payload.sheetExperience.contracts, undefined);
  const current = await f.repo.load(),
    saved = await f.repo.save(current.payload, current),
    clean = structuredClone(saved.payload);
  delete clean.sheetExperience.contracts;
  for (const a of clean.abilities) delete a.acquisition;
  assert.deepEqual(clean, oldSaved.payload);
  assert.equal(saved.revision, 3);
});
test("review: CAS alone is not a server-side client-version gate; future rules require an explicit rollout policy", async () => {
  const s = sample();
  s.sheetExperience.contracts.domains.vocation.version = 99;
  const f = rollingClientFixture(s),
    record = await f.repo.load();
  await assert.rejects(f.repo.save(record.payload, record), /incompatível/);
  const old = await f.oldSave(
    {
      ...record.payload,
      notes: "Simulação de cliente sem triagem de contratos",
    },
    record,
  );
  assert.equal(old.revision, 2);
  assert.equal(
    old.payload.sheetExperience.contracts.domains.vocation.version,
    99,
  );
});
test("review: Espadachim effects fit one opaque vocation contract with 1/5 milestones and no executable grants", () => {
  const s = sample(),
    before = structuredClone(s);
  s.sheetExperience.contracts.vocation = {
    schema: 1,
    id: "espadachim",
    version: "1.1",
    milestones: [
      {
        id: "danca",
        characterLevel: 1,
        abilityRefs: ["danca", "vorazes", "guarda"],
        consumesTraining: false,
      },
      {
        id: "controle",
        characterLevel: 5,
        abilityRefs: ["tecnica"],
        consumesTraining: false,
      },
    ],
    choices: {},
    state: { posture: "defensive" },
    requirements: { proficiencies: ["katana"] },
    effects: {
      offensive: {
        attacks: 2,
        damageDie: "RB",
        fightStepDelta: -1,
        incomingDirectAttackDamage: 2,
      },
      defensive: { guardUsesPerRound: 1 },
      technical: { pd: 2, usesPerRound: 1, requiresSuccessfulManeuver: true },
    },
    replacement: { status: "pending-b3" },
  };
  const n = prepareProgressionWrite(s);
  assert.deepEqual(
    n.sheetExperience.contracts.vocation,
    s.sheetExperience.contracts.vocation,
  );
  assert.deepEqual(n.abilities, before.abilities);
  assert.deepEqual(data(n).training, data(before).training);
  assert.deepEqual(n.resources, before.resources);
  assert.deepEqual(
    n.sheetExperience.progression,
    before.sheetExperience.progression,
  );
  assert.throws(
    () => validateVocationContract([s.sheetExperience.contracts.vocation]),
    /incompatível/,
  );
});
test("review: an unassigned legacy initial ability cannot silently be granted a second time during re-edit", () => {
  const s = sample();
  delete s.abilities[0].vulcanSlot;
  delete s.abilities[0].acquisition;
  const before = structuredClone(s);
  assert.throws(() => startingAbilities(s), /sem vínculo inicial comprovado/);
  assert.deepEqual(s, before);
  assert.equal(s.abilities.filter((a) => a.catalogId === "impeto").length, 1);
});
test("review: a missing slot marker with an existing initial-grant key is restored without another acquisition", () => {
  const s = sample(),
    before = structuredClone(s.abilities[0]);
  delete s.abilities[0].vulcanSlot;
  const n = startingAbilities(s);
  assert.deepEqual(n.abilities[0], before);
  assert.equal(n.abilities.filter((a) => a.catalogId === "impeto").length, 1);
  assert.equal(n.abilities.length, s.abilities.length);
});
