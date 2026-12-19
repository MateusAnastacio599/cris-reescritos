// Disposable QA fixtures only. Uses the existing sheet, bridge, repository and CAS.
import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
if(!process.argv[2])throw Error('Informe um diretório de QA novo.');
const dest=resolve(process.argv[2]);
const run=spawnSync(process.execPath,[new URL('./sheet-experience-demo.mjs',import.meta.url).pathname,dest],{encoding:'utf8'});
if(run.status)throw Error(run.stderr);
const file=join(dest,'public/sheet-mobile.html');
let html=readFileSync(file,'utf8');
html=html.replace('const ui=await mountSheetExperience',`const record=await bridge.loadSheetRecord();
if(!record.payload){
 const {newCharacter,startingAbilities}=await import('./quadro/sheet-vulcan.js');
 let character=newCharacter();character.name='Liam · ensaio';character.profile='vigilante';character.level=2;character.nex=30;character.sheetExperience.vocationId='ocultista';character.occupation='Ocultista';character.attributes.fisico='d8';character.attributes.mente='d8';character.skills.ocultismo.die='d10';
 character.sheetExperience.vulcan.choices.detail='Sangue';character=startingAbilities(character);delete character.sheetExperience.paranormal;character.sheetExperience.vulcan.preserveLegacy=true;
 character.resources={pvMax:20,pvCurrent:12,pdMax:25,pdCurrent:10};character.sheetExperience.creation=false;character.sheetExperience.status='complete';
 await bridge.saveSheetRecord(character,record);
}
const ui=await mountSheetExperience`);
writeFileSync(file,html);console.log(dest);
