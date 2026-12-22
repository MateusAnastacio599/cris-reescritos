import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {readFileSync} from 'node:fs';
import {setup,sample,tick} from './sheet-test-support.mjs';
import {transientMenu} from '../../quadro/menu-controller.js';
const stage=async(u,n)=>{u.root.querySelector(`[data-step="${n}"]`).click();await tick();};
const settled=()=>new Promise(r=>setTimeout(r,30));

test('Refinement03: completed sheet navigation, exit and unchanged confirmation never write or journal',async t=>{
 const u=await setup(t),before=u.api.payload;
 await u.open('guided-edit');assert.equal(u.root.querySelector('[data-sync-state]').dataset.state,'saved');
 for(const n of [1,2,3,4,5,6,7,8,0,8])await stage(u,n);
 assert.equal(u.api.dirty,false);assert.equal(u.dom.window.localStorage.length,0);
 await u.click('complete');await u.api.flush();assert.deepEqual(u.api.payload,before);assert.equal(u.row.revision,1);
 await settled();await u.open('guided-edit');await u.click('play');await u.api.flush();assert.equal(u.row.revision,1);assert.equal(u.api.dirty,false);
});
test('Refinement03: editing then reverting restores clean status without losing unknown extension data',async t=>{
 const s=sample();s.extension={unknown:{choice:['a','b']}};const u=await setup(t,{payload:s}),before=u.api.payload;
 await u.open('guided-edit');await u.fill('name','Mudança');assert.equal(u.api.dirty,true);assert.ok(u.dom.window.localStorage.length);
 await u.fill('name','Noa');assert.equal(u.api.dirty,false);assert.equal(u.dom.window.localStorage.length,0);await stage(u,8);await u.click('complete');assert.deepEqual(u.api.payload,before);assert.equal(u.row.revision,1);
});
test('Refinement03: creation keeps genuine drafts and actual guided edits produce just one revision',async t=>{
 const fresh=await setup(t,{payload:null});await fresh.fill('name','Rascunho real');await fresh.api.flush();assert.equal(fresh.row.payload.sheetExperience.creation,true);assert.equal(fresh.row.payload.sheetExperience.status,'draft');
 const u=await setup(t),before=u.api.payload.resources;await u.open('guided-edit');await u.fill('concept','Mudança real');await stage(u,8);await u.click('complete');await u.api.flush();assert.equal(u.row.revision,2);assert.equal(u.row.payload.sheetExperience.progression.filter(x=>x.kind==='edit').length,1);assert.deepEqual(u.row.payload.resources,before);
});
test('Refinement03: contextual conditions query without writes, stack updates and legacy records round trip',async t=>{
 const s=sample();s.sheetExperience.vulcan.conditions=[{id:'legacy-special',name:'Da mesa',stacks:2,description:'Texto anterior',extension:{keep:true}}];s.sheetExperience.vulcan.injuries=[{id:'old',name:'Ombro',description:'Original',custom:{foo:1},source:'Mesa anterior'}];const u=await setup(t,{payload:s}),legacy=u.api.payload.sheetExperience.vulcan.conditions[0];
 u.root.querySelector('[data-action=status-panel][data-group=conditions]').click();await tick();assert.equal(u.root.querySelector('[data-form=condition]'),null);
 const search=u.root.querySelector('[data-condition-search]');search.value='FASCINADO';search.dispatchEvent(new u.dom.window.Event('input'));assert.equal([...u.root.querySelectorAll('[data-condition-card]')].filter(c=>!c.hidden).length,1);await u.api.flush();assert.equal(u.row.revision,1);
 u.root.querySelector('[data-action=pick-condition][data-id=fraco]').click();await tick();const form=u.root.querySelector('[data-form=condition] input[value=fraco]').closest('form');form.querySelector('[name=stacks]').value='2';form.querySelector('[name=context]').value='Veneno da cena';form.dispatchEvent(new u.dom.window.Event('submit',{bubbles:true,cancelable:true}));await tick();await u.api.flush();
 assert.deepEqual(u.row.payload.sheetExperience.vulcan.conditions[0],legacy);assert.equal(u.row.payload.sheetExperience.vulcan.conditions[1].stacks,2);assert.equal(u.row.payload.sheetExperience.vulcan.conditions[1].source.definitionId,'fraco');
 u.root.querySelector('[data-action=stack-adjust][data-delta="1"]').click();await tick();await u.api.flush();assert.equal(u.row.payload.sheetExperience.vulcan.conditions[1].stacks,3);
 await u.click('edit-record');await u.fill('description','Acompanhado');await u.submit('injury');await u.api.flush();const record=u.row.payload.sheetExperience.vulcan.injuries[0];assert.equal(record.description,'Acompanhado');assert.deepEqual(record.custom,{foo:1});assert.equal(record.source,'Mesa anterior');assert.deepEqual(u.row.payload.resources,s.resources);
});
test('Refinement03: sheet menu closes by selection, outside, Escape and browser Back with focus restored',async t=>{
 const u=await setup(t);await u.click('menu');assert.ok(u.root.querySelector('.su-menu'));assert.equal(u.root.querySelector('.su-menu [data-action=vocations]'),null);
 u.dom.window.document.dispatchEvent(new u.dom.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await settled();assert.equal(u.root.querySelector('.su-menu'),null);assert.equal(u.dom.window.document.activeElement.dataset.action,'menu');
 await u.click('menu');u.dom.window.document.body.click();await settled();assert.equal(u.root.querySelector('.su-menu'),null);
 await u.click('menu');u.dom.window.history.back();await settled();assert.equal(u.root.querySelector('.su-menu'),null);assert.equal(u.dom.window.document.activeElement.dataset.action,'menu');
 await u.click('menu');await u.click('rules');await settled();assert.equal(u.root.dataset.mode,'rules');assert.equal(u.root.querySelector('.su-menu'),null);assert.equal(u.row.revision,1);
});
test('Refinement03: menu coordination transfers one history entry and notification opening closes it',async()=>{
 const dom=new JSDOM('<button id=a></button><aside id=p><a href=#x>Destino</a></aside><button id=b></button><aside id=q><button>Ficha</button></aside>',{url:'https://qa.test'}),doc=dom.window.document;
 const first=transientMenu({document:doc,trigger:doc.querySelector('#a'),panel:doc.querySelector('#p')}),second=transientMenu({document:doc,trigger:doc.querySelector('#b'),panel:doc.querySelector('#q')});
 first.toggle();const length=dom.window.history.length;second.toggle();assert.equal(first.opened,false);assert.equal(second.opened,true);assert.equal(dom.window.history.length,length);
 doc.dispatchEvent(new dom.window.CustomEvent('cris:menu-open'));await settled();assert.equal(second.opened,false);assert.equal(dom.window.history.state?.crisMenu,undefined);first.dispose();second.dispose();dom.window.close();
});
test('Refinement03: mobile header reserves menu beside notices and notifications keep their existing dialog',()=>{
 const css=readFileSync(new URL('../../cris.css',import.meta.url),'utf8'),notice=readFileSync(new URL('../../notifications.js',import.meta.url),'utf8');assert.match(css,/grid-template-areas:"brand notices menu" "agent agent agent"/);assert.match(css,/\.topbar \.menu-toggle\{position:static;inset:auto/);assert.match(notice,/cris:menu-open/);assert.match(notice,/dialog.showModal\(\)/);
});
test('Refinement03: closing a transient menu keeps the previous real navigation entry',async()=>{
 const dom=new JSDOM('<button></button><aside><a href=#x>Destino</a></aside>',{url:'https://qa.test/start'}),win=dom.window,doc=win.document;
 win.history.pushState({page:'sheet'},'', '/sheet');const controller=transientMenu({document:doc,trigger:doc.querySelector('button'),panel:doc.querySelector('aside')});controller.toggle();win.history.back();await settled();assert.equal(controller.opened,false);assert.equal(win.location.pathname,'/sheet');win.history.back();await settled();assert.equal(win.location.pathname,'/start');controller.dispose();win.close();
});
test('Refinement03: continuous damage types keep separate stacks and preserve untyped legacy entries',async t=>{
 const s=sample();s.sheetExperience.vulcan.conditions=[{id:'dano-continuo',stacks:4,note:'Tipo antigo não informado'}];const u=await setup(t,{payload:s});u.root.querySelector('[data-action=status-panel][data-group=conditions]').click();await tick();
 const apply=async type=>{u.root.querySelector('[data-action=pick-condition][data-id=dano-continuo]').click();await tick();const f=u.root.querySelector('[data-form=condition] input[value=dano-continuo]').closest('form');f.querySelector('[name=damageType]').value=type;f.dispatchEvent(new u.dom.window.Event('submit',{bubbles:true,cancelable:true}));await tick();};
 await apply('Fogo');await apply('Químico');await apply('fogo');await u.api.flush();const list=u.row.payload.sheetExperience.vulcan.conditions;assert.equal(list.length,3);assert.equal(list[0].stacks,4);assert.equal(list[0].note,'Tipo antigo não informado');assert.equal(list[1].stacks,2);assert.equal(list[2].stacks,1);assert.deepEqual(u.row.payload.resources,s.resources);
});
