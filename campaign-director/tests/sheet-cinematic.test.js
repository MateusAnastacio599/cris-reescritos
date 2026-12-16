import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {themeValues,accentInk,accentTitle,resourceTrack,safeImage,PALETTE,dieIcon} from '../../quadro/sheet-cinematic.js';
import {mountVulcanSheet} from '../../quadro/sheet-vulcan-ui.js';
import {newCharacter,startingAbilities,applyInitialResources} from '../../quadro/sheet-vulcan.js';
const tick=()=>new Promise(r=>setTimeout(r,0));
function character(){let s=newCharacter();s.name='Elias';s.attributes.fisico='d8';s.sheetExperience.vocationId='cientista';s.occupation='Cientista';s=applyInitialResources(startingAbilities(s));s.sheetExperience.creation=false;s.sheetExperience.status='complete';return s;}
async function setup(t,payload=character()){
 const dom=new JSDOM('<main></main>',{url:'https://qa.test'}),root=dom.window.document.querySelector('main');let row={payload,revision:1,userId:'qa',campaignId:'test'};
 const bridge={identity:{userId:'qa'},campaignId:'test',async loadSheetRecord(){return structuredClone(row);},async saveSheetRecord(p,r){if(r.revision!==row.revision)throw Error('Conflito de revisão');row={...row,payload:structuredClone(p),revision:row.revision+1};return structuredClone(row);}};
 const api=await mountVulcanSheet(root,{bridge,identity:bridge.identity,storage:dom.window.localStorage,confirm:()=>true});t.after(()=>{api.close();dom.window.close();});
 const click=async action=>{const el=root.querySelector('[data-action="'+action+'"]');assert.ok(el,action);el.click();await tick();};
 const fill=(key,value)=>{const el=root.querySelector('[name="'+key+'"]');assert.ok(el,key);el.value=value;el.dispatchEvent(new dom.window.Event('input',{bubbles:true}));};
 const apply=async()=>{root.querySelector('[data-form=appearance]').dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));await tick();};
 return{root,dom,api,bridge,click,fill,apply,get row(){return row;},compete(){row.revision++;}};
}
test('presentation bounds imported values, discards unsafe media and preserves unrelated theme metadata',()=>{
 const t=themeValues({accent:'red;background:url(x)',artScale:900,artX:-3,artY:'bad',backgroundDim:200,background:'javascript:alert(1)',custom:'keep'});
 assert.equal(t.accent,'#c62c35');assert.equal(t.artScale,150);assert.equal(t.artX,0);assert.equal(t.artY,100);assert.equal(t.backgroundDim,90);assert.equal(t.background,'');assert.equal(t.custom,'keep');
 assert.equal(safeImage('data:image/svg+xml,<svg onload=alert(1)>'),'');assert.equal(safeImage('https://u:p@example.test/secret'),'');assert.equal(safeImage('data:image/webp;base64,YQ=='),'data:image/webp;base64,YQ==');
});
function luminance(hex){const c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return c[0]*.2126+c[1]*.7152+c[2]*.0722;}
test('palette and extreme custom colors keep readable ribbon ink and stage titles',()=>{
 for(const c of [...PALETTE.map(([c])=>c),'#000000','#ffffff','#ffff00','#0000ff']){
  const ink=accentInk(c),ratio=(Math.max(luminance(c),luminance(ink))+.05)/(Math.min(luminance(c),luminance(ink))+.05);assert.ok(ratio>=4.5,c);
  assert.ok((luminance(accentTitle(c))+.05)/(.00335+.05)>=4.5,c);
 }
});
test('resource pips expose exact values and stay bounded for old large maxima and over-max current',()=>{
 const dom=new JSDOM(resourceTrack(8888,9999,'Vida'));const p=dom.window.document.querySelector('[role=progressbar]');assert.equal(p.children.length,32);assert.equal(p.getAttribute('aria-valuenow'),'8888');assert.equal(p.getAttribute('aria-valuemax'),'9999');
 const excess=new JSDOM(resourceTrack(15,10,'Vida')).window.document.querySelector('[role=progressbar]');assert.equal(excess.getAttribute('aria-valuetext'),'15 de 10');assert.equal(excess.getAttribute('aria-valuenow'),'10');assert.match(resourceTrack(0,0,'PD'),/--fill:0%/);
});
test('dice are bounded numeric inline drawings, never interpolation of imported markup',()=>{assert.match(dieIcon('d8'),/>8<\/text>/);assert.doesNotMatch(dieIcon('<img src=x onerror=bad>'),/img|onerror/);});
test('the cinematic view has one skill list and preserves rules, IDs and resources while switching sections',async t=>{
 const u=await setup(t);const before=u.api.payload;assert.ok(u.root.classList.contains('is-cinematic'));assert.equal(u.root.querySelectorAll('.vs-skill-table').length,1);assert.equal(u.root.querySelectorAll('.vc-art').length,1);
 for(const tab of ['abilities','inventory','relations','story','rules','skills']){u.root.querySelector('[data-tab="'+tab+'"]').click();await tick();assert.equal(u.root.querySelectorAll('.vs-skill-table').length,1);}
 assert.deepEqual(u.api.payload,before);assert.equal(u.api.dirty,false);assert.match(u.root.querySelector('[data-roll="skills.luta"]').getAttribute('aria-label'),/d4 mais d8/);
});
test('palette and sliders preview locally; cancel leaves both the character and saved revision unchanged',async t=>{
 const u=await setup(t),before=u.api.payload;await u.click('appearance');u.root.querySelector('[data-color="#d5ac57"]').click();u.fill('artScale','135');u.fill('artX','72');assert.equal(u.root.style.getPropertyValue('--vs-accent'),'#d5ac57');assert.equal(u.root.style.getPropertyValue('--vc-art-scale'),'1.35');
 assert.deepEqual(u.api.payload,before);assert.equal(u.api.dirty,false);await u.click('cancel-appearance');assert.deepEqual(u.api.payload,before);assert.equal(u.row.revision,1);assert.equal(u.root.style.getPropertyValue('--vs-accent'),'#c62c35');
});
test('applying and saving appearance changes only presentation fields and survives reopening',async t=>{
 const u=await setup(t),before=u.api.payload;await u.click('appearance');u.fill('accent','#53a6be');u.fill('artScale','125');u.fill('artX','67');await u.apply();assert.equal(u.api.dirty,true);assert.equal(u.row.revision,1);await u.click('save');assert.equal(u.row.revision,2);
 for(const field of ['attributes','resources','abilities','inventory','level','skills'])assert.deepEqual(u.row.payload[field],before[field]);
 assert.deepEqual(u.row.payload.sheetExperience.rules,before.sheetExperience.rules);assert.equal(u.row.payload.sheetExperience.theme.accent,'#53a6be');assert.equal(u.row.payload.sheetExperience.theme.artScale,125);
 await u.click('reload');assert.equal(u.root.style.getPropertyValue('--vs-accent'),'#53a6be');
});
test('compact remains selectable and legacy characters keep their original values and rules',async t=>{
 const old=character();delete old.sheetExperience;old.level=5;old.resources.pvMax=81;const u=await setup(t,old);await u.click('appearance');u.fill('layout','compact');await u.apply();assert.equal(u.root.classList.contains('is-cinematic'),false);assert.ok(u.root.querySelector('.vs-play-grid'));assert.equal(u.api.payload.resources.pvMax,81);assert.equal(u.api.payload.sheetExperience.rules,undefined);await u.click('appearance');u.fill('layout','cinematic');await u.apply();assert.ok(u.root.querySelector('.vc-stage'));
});
test('a conflicted appearance save retains the local theme without overwriting another revision',async t=>{
 const u=await setup(t);await u.click('appearance');u.fill('accent','#9a86d2');await u.apply();u.compete();await u.click('save');assert.match(u.root.querySelector('[data-status]').textContent,/Conflito/);assert.equal(u.row.payload.sheetExperience.theme.accent,undefined);assert.equal(u.api.payload.sheetExperience.theme.accent,'#9a86d2');assert.equal(u.api.dirty,true);
});
test('restoring appearance is preview-only and retaining a portrait never embeds a default source image',async t=>{
 const s=character();s.portrait='https://example.test/my-token.webp';s.sheetExperience.theme={accent:'#9a86d2',background:'https://example.test/bg.webp',artScale:140,custom:'keep'};const u=await setup(t,s);
 await u.click('appearance');await u.click('reset-appearance');assert.equal(u.root.style.getPropertyValue('--vs-accent'),'#c62c35');assert.equal(u.api.payload.sheetExperience.theme.accent,'#9a86d2');await u.apply();assert.equal(u.api.payload.portrait,s.portrait);assert.equal(u.api.payload.sheetExperience.theme.background,'');assert.equal(u.api.payload.sheetExperience.theme.custom,'keep');
});
