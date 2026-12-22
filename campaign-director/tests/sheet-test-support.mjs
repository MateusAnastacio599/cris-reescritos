import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {mountVulcanSheet} from '../../quadro/sheet-vulcan-ui.js';
import {newCharacter,applyInitialResources,startingAbilities} from '../../quadro/sheet-vulcan.js';
export const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
export function sample(){let s=newCharacter();s.name='Noa';s.attributes.fisico='d8';s.sheetExperience.vocationId='cientista';s.occupation='Cientista';s=applyInitialResources(startingAbilities(s));s.sheetExperience.creation=false;s.sheetExperience.status='complete';s.sheetExperience.vulcan.credits=5;return s;}
export async function setup(t,{payload=sample(),autosaveDelay=5,initialUI={}}={}){
 const dom=new JSDOM('<main></main>',{url:'https://qa.test'}),root=dom.window.document.querySelector('main');let row={userId:'qa',campaignId:'test',payload:structuredClone(payload),revision:payload?1:0},fail=false;
 const bridge={identity:{userId:'qa',name:'Jogador'},campaignId:'test',async loadSheetRecord(){return structuredClone(row);},async saveSheetRecord(payload,record){if(fail)throw Error('Sem conexão');if(record.revision!==row.revision){const e=Error('A ficha mudou em outra aba.');e.name='SheetConflict';throw e;}row={...row,payload:structuredClone(payload),revision:row.revision+1};return structuredClone(row);}};
 const api=await mountVulcanSheet(root,{bridge,identity:bridge.identity,storage:dom.window.localStorage,confirm:()=>true,autosaveDelay,initialUI});
 t.after(async()=>{await api.flush();api.close();dom.window.close();});
 const click=async action=>{const el=root.querySelector('[data-action="'+action+'"]');assert.ok(el,action);el.click();await tick();};
 const open=async action=>{if(action==='paranormal'){if(!root.querySelector('[data-tab=paranormal]'))await click('play');root.querySelector('[data-tab=paranormal]').click();await tick();return;}if(action==='vocations'){if(!api.payload.sheetExperience.creation&&!root.querySelector('[data-action=cancel-guided]'))await open('guided-edit');root.querySelector('[data-step="2"]').click();await tick();return;}if(action==='grimoire'&&!root.querySelector('[data-action=grimoire]')){root.querySelector('[data-tab=paranormal]')?.click();await tick();}if(!root.querySelector('[data-action="'+action+'"]'))await click('menu');await click(action);};
 const fill=async(name,value)=>{const matches=[...root.querySelectorAll('[name="'+name+'"]')];const el=matches.find(n=>n.type==='radio'&&n.value===String(value))||matches[0];assert.ok(el,name);if(el.type==='radio')el.checked=true;else el.value=value;el.dispatchEvent(new dom.window.Event('input',{bubbles:true}));el.dispatchEvent(new dom.window.Event('change',{bubbles:true}));await tick();};
 const submit=async kind=>{const form=root.querySelector('[data-form="'+kind+'"]');assert.ok(form,kind);form.dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));await tick();};
 const tab=async id=>{const el=root.querySelector('[data-tab="'+id+'"]');assert.ok(el,id);el.click();await tick();};
 return{dom,root,bridge,api,click,open,fill,submit,tab,get row(){return row;},setOffline(value){fail=value;},compete(){row.revision++;if(row.payload)row.payload.name='Outro editor';}};
}
