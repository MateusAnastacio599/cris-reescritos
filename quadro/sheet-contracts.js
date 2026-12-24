import {catalogState} from './sheet-paranormal-catalog.js?v=515';
import {SPECIALIZED_VOCATIONS,validateAssociation,vocationState} from './sheet-vocations.js?v=512';
// Additive contracts for the existing JSONB sheet. This module grants no powers,
// learns no rituals and executes no specialised vocation mechanics.
import {
  ABILITIES,
  VOCATIONS,
  PROFILE_INFO,
} from "./sheet-vulcan-catalog.js?v=512";
const freeze = (o) => {
  if (o && typeof o === "object") {
    Object.values(o).forEach(freeze);
    Object.freeze(o);
  }
  return o;
};
// Archived interpretation: future versions must add entries, never edit these.
export const MUNDANE_V8 = freeze({
  id: "vulcan-v8",
  version: 8,
  initialAttributes: 1,
  initialAttributeMax: 10,
  attributeMax: 12,
  allowReduction: true,
  initialSkillBonus: 2,
  skillPerLevel: 2,
  attributeLevels: [2, 5, 8],
  trainingLevels: [3, 6, 9],
  tierLevels: [1, 4, 7, 10],
  naturalUpgradeLevels: [4, 7, 10],
  skillCaps: ["d8", "d10", "d12", "d12"],
  flexibleResources: true,
  resourcePoints: 6,
  gains: { forte: [4, 2], equilibrado: [3, 3], resoluto: [2, 4] },
});
export const PARANORMAL_V1 = freeze({
  id: "reescritos-op2-paranormal",
  version: 1,
  status: "homebrew",
  specification: "0.1",
  nexStep: 10,
  nexGain: 2,
  affinityNex: 50,
  opportunities: [
    { nex: 20, cost: 3 },
    { nex: 40, cost: 4 },
    { nex: 60, cost: 5 },
    { nex: 80, cost: 6 },
  ],
});
const ABILITY_V8 = freeze({
  id: "vulcan-abilities",
  version: 8,
  abilities: ABILITIES,
  profiles: PROFILE_INFO,
});
const VOCATION_V8 = freeze({
  id: "vulcan-vocations",
  version: 8,
  vocations: VOCATIONS,
});
const definitions = {
  mundane: [MUNDANE_V8],
  paranormal: [PARANORMAL_V1],
  abilities: [ABILITY_V8],
  vocation: [VOCATION_V8, freeze({id:"reescritos-vocations",version:1,vocations:SPECIALIZED_VOCATIONS})],
};
// JSONB does not preserve object-key order. Arrays remain ordered rule data.
const canonical = (value) =>
  Array.isArray(value)
    ? value.map(canonical)
    : value && typeof value === "object"
      ? Object.fromEntries(
          Object.keys(value)
            .sort()
            .map((key) => [key, canonical(value[key])]),
        )
      : value;
const sameConfig = (a, b) =>
  JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
const ref = (r) => ({ id: r.id, version: r.version });
export class SheetIncompatibility extends Error {
  constructor(domain) {
    super(
      "Esta ficha usa uma versão futura ou incompatível de " +
        ({
          mundane: "progressão mundana",
          paranormal: "progressão paranormal",
          abilities: "habilidades",
          vocation: "vocação",
        }[domain] || domain) +
        ". Os dados foram preservados. Baixe uma cópia e atualize o CRIS antes de editar.",
    );
    this.name = "SheetIncompatibility";
    this.domain = domain;
  }
}
export function resolveDomain(sheet, domain) {
  const meta = sheet?.sheetExperience,
    contracts = meta?.contracts;
  if (
    contracts != null &&
    (typeof contracts !== "object" ||
      Array.isArray(contracts) ||
      contracts.schema !== 1)
  )
    throw new SheetIncompatibility("contratos");
  const explicit = contracts?.domains?.[domain];
  let binding = explicit;
  if (!binding) {
    if (domain === "mundane") binding = meta?.rules || ref(MUNDANE_V8);
    else if (domain === "paranormal")
      binding = meta?.paranormal?.rules || ref(PARANORMAL_V1);
    else
      binding = ref(
        { abilities: ABILITY_V8, vocation: VOCATION_V8 }[domain] || {},
      );
  }
  const found = definitions[domain]?.find(
    (r) => r.id === binding?.id && r.version === binding?.version,
  );
  if (!found) throw new SheetIncompatibility(domain);
  if (domain === "mundane" && meta?.rules) {
    if (meta.rules.id !== found.id || meta.rules.version !== found.version)
      throw new SheetIncompatibility(domain);
    for (const key of [
      "attributeLevels",
      "trainingLevels",
      "tierLevels",
      "skillCaps",
      "skillPerLevel",
      "initialAttributes",
      "initialAttributeMax",
      "attributeMax",
      "allowReduction",
      "initialSkillBonus",
      "flexibleResources",
      "gains",
      "resourcePoints",
      "naturalUpgradeLevels",
    ])
      if (
        meta.rules[key] !== undefined &&
        !sameConfig(meta.rules[key], found[key])
      )
        throw new SheetIncompatibility(domain);
  }
  if (
    domain === "paranormal" &&
    meta?.paranormal &&
    (meta.paranormal.schema !== 1 ||
      meta.paranormal.rules?.id !== found.id ||
      meta.paranormal.rules?.version !== found.version)
  )
    throw new SheetIncompatibility(domain);
  if (domain === "paranormal" && meta?.paranormal?.rules)
    for (const key of ["nexStep", "nexGain", "affinityNex", "opportunities"])
      if (
        meta.paranormal.rules[key] !== undefined &&
        !sameConfig(meta.paranormal.rules[key], found[key])
      )
        throw new SheetIncompatibility(domain);
  return found;
}
export function compatibility(sheet) {
  try {
    catalogState(sheet || {});
    const meta = sheet?.sheetExperience;
    if (meta != null && (typeof meta !== "object" || Array.isArray(meta)))
      throw new SheetIncompatibility("ficha");
    // Acquisition versions also matter in pre-experience/partially exported files.
    for (const a of [
      ...(sheet?.abilities || []),
      ...(sheet?.abilities || []).flatMap((a) => a.upgrades || []),
    ])
      if (a.acquisition) validateAcquisition(a.acquisition, sheet);
    if (meta == null) return { compatible: true };
    if (meta.version !== undefined && meta.version !== 1 && !(meta.version===2&&vocationState(sheet)))
      throw new SheetIncompatibility("ficha");
    if (meta.vulcan?.schema !== undefined && meta.vulcan.schema !== 1)
      throw new SheetIncompatibility("ficha");
    if (
      meta.rules &&
      meta.rules.id !== "vulcan-v8" &&
      (!["le-aprimorado-v1", "teorias-adaptado-v1", "manual-v1"].includes(
        meta.rules.id,
      ) ||
        (meta.rules.version !== undefined && meta.rules.version !== 1))
    )
      throw new SheetIncompatibility("mundane");
    if (meta.contracts != null) {
      if (
        meta.contracts.schema !== 1 ||
        !meta.contracts.domains ||
        typeof meta.contracts.domains !== "object" ||
        Array.isArray(meta.contracts.domains) ||
        ["mundane", "abilities", "vocation"].some(
          (k) => !meta.contracts.domains[k],
        )
      )
        throw new SheetIncompatibility("contratos");
      for (const domain of Object.keys(meta.contracts.domains))
        resolveDomain(sheet, domain);
    }
    if (meta.rules?.id === "vulcan-v8") resolveDomain(sheet, "mundane");
    if (meta.paranormal) resolveDomain(sheet, "paranormal");
    for (const a of [
      ...(sheet.abilities || []),
      ...(sheet.abilities || []).flatMap((a) => a.upgrades || []),
      ...(meta.paranormal?.powers || []),
    ])
      if (a.acquisition) validateAcquisition(a.acquisition, sheet);
    if (meta.contracts?.vocation)
      validateVocationContract(meta.contracts.vocation);
    return { compatible: true };
  } catch (error) {
    return { compatible: false, error };
  }
}
export function assertCompatible(sheet) {
  const result = compatibility(sheet);
  if (!result.compatible) throw result.error;
}
export const mundaneRules = (s) => resolveDomain(s, "mundane");
export const paranormalRules = (s) => resolveDomain(s, "paranormal");
export function pinContracts(sheet) {
  assertCompatible(sheet);
  const m = sheet.sheetExperience;
  if (!m || m.rules?.id !== "vulcan-v8") return sheet;
  m.contracts ??= {
    schema: 1,
    domains: {
      mundane: ref(resolveDomain(sheet, "mundane")),
      abilities: ref(ABILITY_V8),
      vocation: ref(VOCATION_V8),
    },
  };
  if (m.paranormal && !m.contracts.domains.paranormal)
    m.contracts.domains.paranormal = ref(paranormalRules(sheet));
  return sheet;
}
const natures = [
  "profile",
  "vocation",
  "general",
  "paranormal-power",
  "exclusive",
  "unknown",
];
const origins = [
  "creation",
  "training",
  "automatic-milestone",
  "transcend",
  "reward",
  "legacy",
];
export function validateAcquisition(a, sheet) {
  if (
    a.schema !== 1 ||
    !natures.includes(a.nature) ||
    !origins.includes(a.origin) ||
    typeof a.key !== "string" ||
    !a.key ||
    !a.source ||
    typeof a.source.reference !== "string" ||
    !a.source.reference ||
    (a.level !== null &&
      (!Number.isInteger(a.level) || a.level < 1 || a.level > 10)) ||
    !a.choices ||
    typeof a.choices !== "object" ||
    Array.isArray(a.choices)
  )
    throw new SheetIncompatibility("aquisição");
  if (a.origin !== "legacy" && (!a.rules || a.level === null))
    throw new SheetIncompatibility("aquisição");
  if (a.rules) {
    const r = definitions[a.rules.domain]?.find(
      (r) => r.id === a.rules.id && r.version === a.rules.version,
    );
    if (!r) throw new SheetIncompatibility("aquisição");
  }
  return a;
}
export function natureOf(a) {
  const entry = ABILITY_V8.abilities.find((c) => c.id === a.catalogId);
  return (
    a.acquisition?.nature ||
    (entry?.category === "vocation"
      ? "vocation"
      : ABILITY_V8.profiles[entry?.category]
        ? "profile"
        : entry
          ? "general"
          : "unknown")
  );
}
export function acquisition(
  sheet,
  a,
  {
    origin = "legacy",
    level = null,
    reference = a.id || a.catalogId,
    key,
    choices = {},
    parent = null,
    nature = natureOf(a),
  } = {},
) {
  const rule =
    origin === "legacy"
      ? null
      : ref(
          resolveDomain(
            sheet,
            nature === "paranormal-power" ? "paranormal" : "abilities",
          ),
        );
  return {
    schema: 1,
    key: key || `${origin}:${reference}`,
    nature,
    origin,
    level,
    source: { reference, ...(parent ? { parent } : {}) },
    rules: rule
      ? {
          domain: nature === "paranormal-power" ? "paranormal" : "abilities",
          ...rule,
        }
      : null,
    choices: structuredClone(choices),
  };
}
export function preserveAcquisitions(sheet) {
  pinContracts(sheet);
  if (sheet.sheetExperience?.rules?.id !== "vulcan-v8") return sheet;
  const keys = new Set();
  for (const [i, a] of sheet.abilities.entries()) {
    a.acquisition ??= acquisition(sheet, a, {
      reference: a.id || `legacy-index:${i}`,
      level: Number.isInteger(a.atLevel) ? a.atLevel : null,
    });
    validateAcquisition(a.acquisition, sheet);
    if (keys.has(a.acquisition.key))
      throw Error("Concessão de habilidade duplicada. Revise a origem.");
    keys.add(a.acquisition.key);
  }
  for (const [i, p] of (
    sheet.sheetExperience.paranormal?.powers || []
  ).entries()) {
    p.acquisition ??= acquisition(sheet, p, {
      nature: "paranormal-power",
      reference: p.id || `legacy-power:${i}`,
      level: Number.isInteger(p.acquiredAtLevel) ? p.acquiredAtLevel : null,
    });
    validateAcquisition(p.acquisition, sheet);
    if (keys.has(p.acquisition.key))
      throw Error("Concessão de poder duplicada.");
    keys.add(p.acquisition.key);
  }
  for (const a of sheet.abilities)
    for (const [i, u] of (a.upgrades || []).entries()) {
      u.acquisition ??= acquisition(sheet, a, {
        reference: `${a.id || a.catalogId}:upgrade:${i}`,
        level: Number.isInteger(u.atLevel) ? u.atLevel : null,
      });
      validateAcquisition(u.acquisition, sheet);
      if (keys.has(u.acquisition.key)) throw Error("Aprimoramento duplicado.");
      keys.add(u.acquisition.key);
    }
  return sheet;
}
export function prepareProgressionWrite(source) {
  const sheet = structuredClone(source);
  assertCompatible(sheet);
  return preserveAcquisitions(sheet);
}
// Structural contract only: no association, unlocking or replacement is executed.
export function validateVocationContract(v) {
  if(v?.schema===2)return validateAssociation(v);
  if (
    v.schema !== 1 ||
    typeof v.id !== "string" ||
    !v.id ||
    typeof v.version !== "string" ||
    !v.version ||
    !Array.isArray(v.milestones) ||
    !v.choices ||
    typeof v.choices !== "object" ||
    Array.isArray(v.choices) ||
    !v.state ||
    typeof v.state !== "object" ||
    Array.isArray(v.state)
  )
    throw new SheetIncompatibility("vocação");
  const ids = new Set();
  for (const m of v.milestones) {
    if (
      typeof m.id !== "string" ||
      !m.id ||
      ids.has(m.id) ||
      !Number.isInteger(m.characterLevel) ||
      m.characterLevel < 1 ||
      m.characterLevel > 10 ||
      !Array.isArray(m.abilityRefs) ||
      m.abilityRefs.some((r) => typeof r !== "string" || !r) ||
      m.consumesTraining !== false
    )
      throw new SheetIncompatibility("marco de vocação");
    ids.add(m.id);
  }
  return v;
}

