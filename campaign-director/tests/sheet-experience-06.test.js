import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,tick} from './sheet-test-support.mjs';
import {RULE_REFERENCE} from '../../quadro/sheet-vulcan-catalog.js';
import {RULE_CARDS} from '../../quadro/sheet-guide.js';

test('catalogue search combines category and effect, survives opening the menu, and never writes a sheet',async t=>{
 const u=await setup(t),before=u.row;await u.tab('inventory');await u.click('catalog');
 await u.fill('categoryFilter','Consumíveis');const search=u.root.querySelector('[data-search]');search.value='INCENSO';search.dispatchEvent(new u.dom.window.Event('input'));await tick();
 let visible=[...u.root.querySelectorAll('[data-search-row]')].filter(x=>!x.hidden);assert.equal(visible.length,1);assert.match(visible[0].textContent,/Incenso/);assert.equal(u.root.querySelector('[data-search-count]').textContent,'1 item');
 await u.click('menu');assert.equal(u.root.querySelector('[data-search]').value,'INCENSO');assert.equal(u.root.querySelector('[data-catalog-category]').value,'Consumíveis');
 await u.fill('categoryFilter','Munição');assert.equal([...u.root.querySelectorAll('[data-search-row]')].filter(x=>!x.hidden).length,0);assert.equal(u.root.querySelector('[data-search-empty]').hidden,false);await u.api.flush();assert.deepEqual(u.row,before);
});
test('quick reference covers the existing topics and searches accents without development messages',async t=>{
 assert.deepEqual(RULE_CARDS.map(r=>r.name).sort(),RULE_REFERENCE.map(r=>r.name).sort());const u=await setup(t),before=u.api.payload;await u.open('rules');
 const search=u.root.querySelector('[data-search]');search.value='evolucao';search.dispatchEvent(new u.dom.window.Event('input'));await tick();const visible=[...u.root.querySelectorAll('.su-rule-card')].filter(x=>!x.hidden);assert.equal(visible.length,1);assert.match(visible[0].textContent,/níveis 2, 5 e 8/);assert.match(visible[0].textContent,/Mente \+ \(2 × nível\)/);assert.doesNotMatch(u.root.textContent,/VULCAN|Vulcano|documento|desenvolvimento|em construção/);assert.match(u.root.textContent,/custo e o efeito do ritual/);assert.deepEqual(u.api.payload,before);
});
test('creation consultation has an obvious return to the saved stage without resetting choices',async t=>{
 const u=await setup(t,{payload:null});await u.click('legacy-create');await u.fill('name','Rascunho');await u.click('next');assert.equal(u.root.querySelector('.su-nav'),null);await u.click('play');const before=u.api.payload;assert.ok(u.root.querySelector('.su-draft-resume'));await u.click('continue');assert.equal(u.root.dataset.mode,'create');assert.equal(u.root.querySelector('.vs-step-title').textContent,'Perfil');assert.deepEqual(u.api.payload,before);
});
test('evolution is still a preview until confirmed and cancel preserves wounds and choices',async t=>{
 const u=await setup(t),before=u.api.payload,revision=u.row.revision;await u.open('evolve');await u.fill('attribute','mente');await u.fill('pv','4');await u.fill('skill1','skills.luta');await u.submit('evolve');assert.equal(u.root.dataset.mode,'preview');await u.api.flush();assert.equal(u.row.revision,revision);await u.click('play');assert.deepEqual(u.api.payload,before);
 await u.open('evolve');await u.fill('attribute','mente');await u.fill('pv','4');await u.fill('skill1','skills.luta');await u.submit('evolve');await u.click('apply-preview');await u.api.flush();assert.equal(u.row.payload.level,2);assert.equal(u.row.payload.sheetExperience.progression.at(-1).kind,'level');assert.equal(u.row.payload.resources.pvMax-u.row.payload.resources.pvCurrent,before.resources.pvMax-before.resources.pvCurrent);
});
test('ordinary player menu prioritizes play controls and keeps backups in progressive management',async t=>{
 const u=await setup(t);await u.click('menu');assert.equal(u.root.querySelector('[data-action=about]'),null);assert.ok(u.root.querySelector('.su-menu-extra [data-action=export]'));assert.ok(u.root.querySelector('.su-menu-extra [data-action=import]'));assert.equal(u.root.querySelector('.su-menu-extra').open,false);assert.ok(u.root.querySelector('[data-action=evolve]'));
});
