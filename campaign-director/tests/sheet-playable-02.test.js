import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,sample,tick} from './sheet-test-support.mjs';
import {advanceNex,learnRitual,transcend,chooseAffinity} from '../../quadro/sheet-paranormal.js';
import {paranormalJourney} from '../../quadro/sheet-paranormal-ui.js';
import {grimoireFailure,grimoirePage} from '../../quadro/sheet-grimoire.js';
const step=async(u,n)=>{const el=u.root.querySelector(`[data-action=paranormal-step][data-index="${n}"]`);assert.ok(el);el.click();await tick();};
const result={protocol:1,gm:false,catalogVersion:'0.4.0-preliminar',total:0,items:[],readers:[],learningEnabled:false};

test('Playable02: five app destinations keep Paranormal distinct and never write a sheet by navigation',async t=>{
 const u=await setup(t),before=u.api.payload,revision=u.row.revision;
 assert.deepEqual([...u.root.querySelectorAll('.su-nav [data-tab]')].map(n=>n.textContent),['Ficha','Habilidades','Equipamento','Paranormal','História']);
 await u.tab('paranormal');assert.equal(u.root.dataset.mode,'paranormal');assert.equal(u.root.querySelector('.su-nav [aria-current=page]').dataset.tab,'paranormal');
 assert.equal(u.root.querySelectorAll('.sp-area-nav').length,1);assert.equal(u.root.querySelector('.su-workspace'),null);
 await step(u,1);await step(u,2);await u.click('grimoire');assert.equal(u.root.querySelector('.su-nav [aria-current=page]').dataset.tab,'paranormal');
 await u.tab('abilities');assert.equal(u.root.dataset.mode,'play');assert.equal(u.root.querySelector('.su-nav [aria-current=page]').dataset.tab,'abilities');
 await u.api.flush();assert.deepEqual(u.api.payload,before);assert.equal(u.row.revision,revision);
});
test('Playable02: abilities are not a paranormal or vocation hub',async t=>{
 const u=await setup(t);await u.tab('abilities');const section=u.root.querySelector('.su-content');
 assert.equal(section.querySelectorAll('[data-ability]').length,u.api.payload.abilities.length);
 for(const a of ['vocations','paranormal','grimoire'])assert.equal(section.querySelector(`[data-action=${a}]`),null);
 assert.equal(section.querySelector('.sp-summary'),null);
});
test('Playable02: journey shows current values, future milestones, saved sacrifices and pending powers without granting',async t=>{
 let s=sample();s.skills.ocultismo.die='d10';s=advanceNex(s,20);s=learnRitual(s,'descarnar');s=transcend(s,{opportunityNex:20,powerId:'ritual-favorito',ritualId:'descarnar'});s=advanceNex(s,50);s=chooseAffinity(s,'Sangue');s.resources.pdCurrent=0;
 const u=await setup(t,{payload:s}),before=u.api.payload;await u.tab('paranormal');
 assert.match(u.root.querySelector('.sp-metrics').textContent,/50%/);assert.match(u.root.querySelector('.sp-metrics').textContent,/Sangue/);assert.match(u.root.querySelector('.sp-next-milestone').textContent,/60%/);
 await step(u,1);assert.equal(u.root.querySelector('[data-milestone="power-20"]').dataset.state,'chosen');assert.equal(u.root.querySelector('[data-milestone="power-40"]').dataset.state,'available');assert.equal(u.root.querySelector('[data-milestone="power-60"]').dataset.state,'locked');assert.equal(u.root.querySelector('[data-milestone="affinity-50"]').dataset.state,'chosen');
 assert.equal(u.dom.window.document.activeElement.dataset.paranormalStep,'1');
 await step(u,2);assert.match(u.root.querySelector('.sp-owned-list').textContent,/Ritual Favorito/);assert.match(u.root.querySelector('.sp-owned-list').textContent,/−3 PD máximos/);assert.match(u.root.querySelector('.sp-legacy-ritual').textContent,/PA 16/);
 assert.ok(u.root.querySelector('[data-power=ritual-favorito] button').disabled);assert.equal(u.root.querySelector('[data-form=paranormal-transcend]'),null);assert.deepEqual(u.api.payload,before);
});
test('Playable02: journey restores its destination and step on reopening; back to sheet is predictable',async t=>{
 const u=await setup(t,{initialUI:{tab:'paranormal',paranormalStep:2}});assert.equal(u.root.dataset.mode,'paranormal');assert.equal(u.root.querySelector('[data-paranormal-step]').dataset.paranormalStep,'2');
 assert.deepEqual(u.api.viewState,{tab:'paranormal',scroll:{},paranormalStep:2});await u.open('appearance');await u.submit('appearance');assert.equal(u.root.dataset.mode,'paranormal');assert.equal(u.root.querySelector('[data-paranormal-step]').dataset.paranormalStep,'2');await u.click('play');assert.equal(u.root.dataset.mode,'play');assert.equal(u.api.viewState.tab,'skills');assert.ok(u.root.querySelector('.vs-skill-table'));
});
test('Playable02: legacy resource reconciliation still previews without modifying spent resources',async t=>{
 const s=sample();delete s.sheetExperience.paranormal;s.nex=30;s.resources.pvCurrent=1;s.resources.pdCurrent=0;
 const u=await setup(t,{payload:s});await u.tab('paranormal');assert.ok(u.root.querySelector('[data-form=paranormal-adopt] select option[value=included]'));
 await u.fill('included','included');await u.submit('paranormal-adopt');assert.equal(u.root.dataset.mode,'paranormal-preview');assert.equal(u.row.revision,1);await u.click('cancel-paranormal');assert.deepEqual(u.api.payload,s);
});
test('Playable02: unavailable grimoire hides dead filters and infrastructure from players but permits retry',async t=>{
 const u=await setup(t);await u.tab('paranormal');await u.click('grimoire');assert.match(u.root.querySelector('.sg-unavailable').textContent,/ainda não foi habilitado/);
 assert.equal(u.root.querySelector('[data-form=grimoire-search]'),null);assert.equal(u.root.querySelector('.sg-diagnostic'),null);assert.doesNotMatch(u.root.textContent,/migration|trigger|RLS|RPC|op2_grimoire_authorized_read/);
 u.bridge.grimoireRead=async()=>result;await u.click('grimoire-retry');assert.equal(u.root.querySelector('.sg-unavailable'),null);assert.ok(u.root.querySelector('[data-form=grimoire-search]'));assert.match(u.root.textContent,/Nenhum ritual liberado/);
});
test('Playable02: master-only diagnostics are collapsed and do not replace the friendly empty state',async t=>{
 const u=await setup(t);u.bridge.vocationRoleHint=async()=>true;await u.tab('paranormal');await u.click('grimoire');const d=u.root.querySelector('.sg-diagnostic');assert.ok(d);assert.equal(d.open,false);assert.match(d.textContent,/op2_grimoire_authorized_read/);assert.doesNotMatch(u.root.querySelector('.sg-unavailable h3').textContent,/migration|op2_/);
});
test('Playable02: filter disclosure preserves real RPC arguments and empty results differ from missing backend',async t=>{
 const u=await setup(t),calls=[];u.bridge.grimoireRead=async args=>{calls.push(args);return result;};await u.tab('paranormal');await u.click('grimoire');assert.equal(u.root.querySelector('.sg-filter-options').open,false);
 await u.fill('search','cicatrização');await u.fill('element','Sangue');await u.fill('maxLevel','4');await u.submit('grimoire-search');
 assert.equal(calls.at(-1).p_search,'cicatrização');assert.equal(calls.at(-1).p_element,'Sangue');assert.equal(calls.at(-1).p_max_level,4);assert.equal(u.root.querySelector('.sg-filter-options').open,true);assert.match(u.root.querySelector('.sp-empty').textContent,/Nenhum ritual encontrado/);assert.equal(u.root.querySelector('.sg-unavailable'),null);
});
test('Playable02: permission, connection and catalogue-version failures have actionable product messages',()=>{
 const denied=grimoireFailure({code:'42501'}),offline=grimoireFailure({message:'Failed to fetch'}),version=grimoireFailure({message:'UNSUPPORTED_GRIMOIRE_VERSION'});
 assert.equal(denied.kind,'permission');assert.equal(offline.kind,'connection');assert.equal(version.kind,'version');
 for(const error of [denied,offline,version]){const html=grimoirePage({error});assert.doesNotMatch(html,/sg-diagnostic|<form|migration|op2_grimoire/);assert.match(html,/grimoire-retry/);}
});
test('Playable02: vocation cards share a single searchable list with current choice and friendly disabled state',async t=>{
 const u=await setup(t);await u.open('guided-edit');u.root.querySelector('[data-step="2"]').click();await tick();assert.match(u.root.querySelector('.sv-current').textContent,/Cientista/);
 const grid=u.root.querySelector('.sv-options');assert.equal(grid.querySelectorAll('[data-vocation-kind=traditional]').length,33);assert.equal(grid.querySelectorAll('[data-vocation-kind=specialized]').length,1);assert.equal(u.root.querySelectorAll('.sv-options').length,1);
 assert.equal(u.root.querySelector('[data-action=request-vocation]').disabled,true);assert.doesNotMatch(u.root.querySelector('.sv-page').textContent,/trigger|RPC|RLS|migration|op2_vocation/);
 const q=u.root.querySelector('[data-vocation-search]');q.value='Acrobata';q.dispatchEvent(new u.dom.window.Event('input'));assert.equal([...grid.querySelectorAll('[data-vocation-row]')].filter(n=>!n.hidden).length,1);
 q.value='nãoexiste';q.dispatchEvent(new u.dom.window.Event('input'));assert.equal(u.root.querySelector('[data-vocation-empty]').hidden,false);
});
test('Playable02: the versioned engine remains the sole source of paranormal milestone thresholds',()=>{
 const s=sample(),before=structuredClone(s),html=paranormalJourney(s,{step:1});for(const nex of [20,40,60,80])assert.match(html,new RegExp(`power-${nex}`));assert.match(html,/affinity-50/);assert.deepEqual(s,before);
});
test('Playable02: delayed grimoire response never moves a reader back after navigating to another app area',async t=>{
 const u=await setup(t);let release;u.bridge.grimoireRead=()=>new Promise(r=>release=r);await u.tab('paranormal');await u.click('grimoire');assert.ok(u.root.querySelector('.sg-loading'));await u.tab('abilities');release(result);await tick();assert.equal(u.root.dataset.mode,'play');assert.equal(u.root.querySelector('.su-nav [aria-current=page]').dataset.tab,'abilities');assert.equal(u.root.querySelector('.sg-page'),null);
});
