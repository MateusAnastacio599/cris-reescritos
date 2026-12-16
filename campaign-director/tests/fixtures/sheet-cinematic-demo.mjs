// QA ONLY. Builds the existing isolated fixture, then optionally seeds a fictitious
// valid character through the real SheetRepository/CAS adapter. No production auth.
import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
if(!process.argv[2])throw Error('Informe um novo diretório de QA.');
const dest=resolve(process.argv[2]);
const run=spawnSync(process.execPath,[new URL('./sheet-experience-demo.mjs',import.meta.url).pathname,dest],{encoding:'utf8'});
if(run.status)throw Error(run.stderr);
const file=join(dest,'public/sheet-mobile.html');
let html=readFileSync(file,'utf8');
html=html.replace('const ui=await mountSheetExperience',`const caseName=new URLSearchParams(location.search).get('case')||'';
if(caseName.startsWith('cinema')){
 const record=await bridge.loadSheetRecord();
 if(!record.payload){
  const {newCharacter,startingAbilities,applyInitialResources,data}=await import('./quadro/sheet-vulcan.js');
  let character=newCharacter();character.name='Elias';character.concept='Um pesquisador em busca de respostas.';
  character.profile='executor';character.sheetExperience.vocationId='cientista';character.occupation='Cientista';character.attributes.fisico='d8';
  character.skills.luta.die='d8';character.skills.vigor.die='d6';character=applyInitialResources(startingAbilities(character));
  character.resources.pvCurrent=8;character.sheetExperience.creation=false;character.sheetExperience.status='complete';data(character).credits=5;
  await bridge.saveSheetRecord(character,record);
 }
}
const ui=await mountSheetExperience`);
writeFileSync(file,html);console.log(dest);
// A stale return-to-board entry from another QA run must not hijack this route.
// Clear only that navigation key in the generated local fixture, never production.
const hub=join(dest,'public/hub/index.html');
writeFileSync(hub,readFileSync(hub,'utf8').replace('</head>','<script>localStorage.removeItem("cris_quadro_retorno")</script></head>'));
