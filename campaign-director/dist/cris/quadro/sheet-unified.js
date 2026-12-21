// One active sheet experience. Adoption adds the current catalogue without
// recalculating existing attributes, resources, inventory, levels or skill dice.
import {normalize,newCharacter,RULES,ABILITIES,PROFILE_INFO,VOCATIONS,isVulcan,startingAbilities,data} from './sheet-vulcan.js?v=505';
const key=value=>String(value||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').trim().toLowerCase();
export function unifiedSheet(source){
 if(!source)return newCharacter();
 let s=normalize(source);if(isVulcan(s))return s;
 const original=structuredClone(s),fresh=newCharacter();
 s.profile=Object.keys(PROFILE_INFO).find(p=>key(p)===key(s.profile))||'executor';
 s.sheetExperience.compatibility={version:1,at:new Date().toISOString(),previousRules:original.sheetExperience.rules??null,previousProfile:original.profile,previousVocationId:original.sheetExperience.vocationId??null,previousAbilities:structuredClone(original.abilities)};
 s.sheetExperience.rules=structuredClone(RULES);
 s.sheetExperience.vulcan={...data(fresh),...s.sheetExperience.vulcan,preserveLegacy:true,credits:s.sheetExperience.vulcan?.credits??null};
 const v=VOCATIONS.find(v=>key(v.name)===key(s.occupation));
 s.sheetExperience.vocationId=v?.id||'';
 for(const a of s.abilities){
  const match=ABILITIES.find(c=>c.id===a.catalogId||key(c.name)===key(a.name));
  if(!match)continue;
  // Retain authored descriptions, sources and unknown historical fields.
  a.catalogId??=match.id;a.description??=match.description;a.improvement??=match.improvement;a.sourceRules??={...RULES,page:match.page};a.origin??='VULCAN · p. '+match.page;
  if(match.id===PROFILE_INFO[s.profile].initial)a.vulcanSlot='profile';
  else if(v&&match.id===v.ability.id)a.vulcanSlot='vocation';
 }
 // Opening an archived sheet must not grant missing historical benefits.
 // startingAbilities creates only missing profile/vocation entries. Existing IDs,
 // upgraded state and unrelated custom abilities remain in place.
 for(const k of ['attributes','resources','inventory','skills','aptidoes','level','nex','portrait','occupation'])s[k]=structuredClone(original[k]);
 return normalize(s);
}
