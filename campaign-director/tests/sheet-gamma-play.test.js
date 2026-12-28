import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from './sheet-test-support.mjs';
import {JSDOM} from 'jsdom';
import {occupations} from '../../quadro/sheet-gamma.js';
import {createGamma,advanceGamma,gammaSkills,canStart} from '../../quadro/sheet-gamma-play.js';
import {newCharacter,startingAbilities,normalize,validate,resources,relationBudget,roll} from '../../quadro/sheet-vulcan.js';
import {mountVulcanSheet} from '../../quadro/sheet-vulcan-ui.js';

const fresh=()=>startingAbilities(newCharacter());
const make=(job='Perito',occupation='Cientista')=>createGamma(fresh(),{
  name:'Teste',profile:'analista',job,occupation,expert:'skills.ocultismo',focus:'Mente',weapons:'Táticas'
});

test('Gamma · the twelve quick builds use their printed skills and stable IDs',()=>{
  for(const o of occupations){
    const s=make('Mentor',o.name);
    validate(normalize(s),{complete:true});
    const rows=gammaSkills(s);
    assert.deepEqual(rows.filter(k=>k.die==='d6').map(k=>k.name).sort(),o.skills.split(', ').sort());
    assert.equal(rows.find(k=>k.id==='percepcao').attribute,'mente');
    assert.equal(rows.find(k=>k.id==='pesquisar').name,'Inspecionar');
    assert.equal(rows.find(k=>k.id==='persuasao').name,'Carisma');
    assert.equal(rows.length,25);
    assert.deepEqual(resources(s),{pvMax:o.pv,pdMax:o.pd});
    assert.equal(relationBudget(s).max,o.emocao/2);
  }
});

test('Gamma · vocation choices, protection against conversion and distinct relations',()=>{
  for(const j of ['Cativante','Curandeiro','Focado','Marcial','Mentor','Observador','Perito','Resoluto','Robusto','Talentoso']){
    const s=make(j);
    assert.equal(canStart(s),false);
    assert.equal(s.resources.pvMax,j==='Robusto'?11:8);
    assert.equal(s.resources.pdMax,j==='Resoluto'?13:10);
    assert.equal(relationBudget(s).max,j==='Cativante'?4:3);
  }
  const old=fresh();
  old.sheetExperience.creation=false;
  assert.throws(()=>createGamma(old,{}));
  assert.equal(old.skills.percepcao.atributo,'emocao');
});

test('Gamma · progress 1–10, capped steps, Perito, preserved current values and paranormal data',()=>{
  let s=make();
  const original=structuredClone(s);
  s.resources.pvCurrent=2;
  for(let n=2;n<=10;n++){
    const v={note:'Marco '+n,specialization:'Mesa'};
    if(n%3===0){
      const rows=gammaSkills(s).filter(k=>k.key!=='skills.ocultismo');
      for(let i=0;i<8;i++)v['pick'+i]=rows[i].key;
      const before=structuredClone(s);
      assert.throws(()=>advanceGamma(s,{...v,pick0:'skills.ocultismo'}));
      assert.throws(()=>advanceGamma(s,Object.fromEntries(Array.from({length:8},(_,i)=>['pick'+i,rows[0].key]))));
      assert.deepEqual(s,before);
    }
    s=normalize(JSON.parse(JSON.stringify(advanceGamma(s,v))));
    validate(s,{complete:true});
    assert.equal(s.resources.pvCurrent,2);
    assert.deepEqual(s.sheetExperience.paranormal,original.sheetExperience.paranormal);
  }
  assert.equal(s.resources.pvMax,26);
  assert.equal(s.resources.pdMax,46);
  assert.equal(s.skills.ocultismo.die,'d12');
  assert.equal(s.sheetExperience.gamma.at10,'Marco 10');
  assert.equal(roll(s,'skills.ocultismo',{random:{getRandomValues:b=>b.fill(0)}}).total,3);
  assert.throws(()=>advanceGamma(s,{}));
});

test('Quick creation, relations, Compêndio, evolution and reopen through the sheet UI',async()=>{
  const {window}=new JSDOM('<div id="sheet"></div>',{url:'https://local.test'});
  const root=window.document.querySelector('#sheet');
  const identity={userId:'demo',name:'Teste'},campaignId='demo';
  let record={campaignId,revision:0,payload:null};
  const bridge={identity,campaignId,loadSheetRecord:async()=>record,
    saveSheetRecord:async(payload,revision)=>record={campaignId,revision:revision+1,payload:normalize(JSON.parse(JSON.stringify(payload)))}};
  const mount=()=>mountVulcanSheet(root,{identity,bridge,storage:window.localStorage,autosaveDelay:5});
  const q=s=>root.querySelector(s);
  const click=async selector=>{
    const el=q(selector);
    assert.ok(el,selector);
    el.click();
    await new Promise(r=>setTimeout(r,60));
  };
  await mount();
  assert.match(root.textContent,/1 DE 3/);
  assert.equal(root.querySelectorAll('.gc-profile input[type=radio]').length,3);
  assert.match(root.textContent,/Ímpeto/);
  assert.match(root.textContent,/Prontidão/);
  assert.equal(record.revision,0);
  q('[name=name]').value='Teste';
  await click('[name=profile][value="analista"]');
  await click('[data-confirm]');
  await click('[data-form=gamma-start] button[type=submit]');
  assert.match(root.textContent,/2 DE 3/);
  assert.equal(root.querySelectorAll('.gc-job svg').length,10);
  await click('[name=job][value="Perito"]');
  q('[name=expert]').value='skills.ocultismo';
  q('[name=expert]').dispatchEvent(new window.Event('change',{bubbles:true}));
  await click('[data-confirm]');
  await click('[data-form=gamma-start] button[type=submit]');
  await mount();
  assert.match(root.textContent,/3 DE 3/);
  assert.equal(root.querySelectorAll('.gc-occupation input').length,12);
  await click('[data-action=gamma-back]');
  assert.equal(q('[name=expert]').value,'skills.ocultismo');
  await click('[data-form=gamma-start] button[type=submit]');
  await click('[name=occupation][value="Espiritualista"]');

  assert.match(q('[data-preview]').textContent,/Ocultismo d8/);
  await click('[data-confirm]');
  await click('[data-gear="gamma-soco-ingles"]');
  await click('[data-form=gamma-start] button[type=submit]');
  assert.equal(record.payload.resources.pdMax,14);
  assert.equal(record.payload.inventory[0].catalogId,'gamma-soco-ingles');
  assert.equal(record.payload.sheetExperience.gammaDraft,undefined);
  await click('[data-tab=inventory]');
  await click('[data-action=catalog]');
  assert.equal(q('[data-catalog-category]').value,'gamma-van');
  assert.equal(root.querySelectorAll('[data-item-id]:not([hidden])').length,65);
  await click('[data-tab=abilities]');
  await click('.su-content [data-action=gamma-compendium]');
  assert.match(root.textContent,/Infravermelho/);
  await click('[data-tab=story]');
  await click('[data-action=add-relation]');
  q('[name=name]').value='Amiga';
  q('[name=points]').value='2';
  q('[name=like]').value='Companhia';
  q('[name=dislike]').value='Impulsividade';
  q('[name=spent]').checked=true;
  await click('[data-form=relation] button[type=submit]');
  assert.match(root.textContent,/Impulsividade/);
  await click('[data-tab=abilities]');
  for(let n=2;n<=3;n++){
    await click('.su-content [data-action=evolve]');
    if(n===3)for(let i=0;i<6;i++)q('[name=pick'+i+']').selectedIndex=i+1;
    await click('[data-form=gamma-level] button[type=submit]');
  }
  await mount();
  assert.equal(record.payload.level,3);
  assert.equal(record.payload.skills.ocultismo.die,'d10');
  assert.equal(record.payload.sheetExperience.vulcan.relations[0].spent,true);
  assert.match(root.textContent,/Inspecionar/);
  assert.doesNotMatch(root.textContent,/Persuasão/);
  window.close();
});

test('New records open Gamma without a write and resume across saved revisions',async t=>{
  const first=await setup(t,{payload:null});
  assert.equal(first.row.revision,0);
  assert.ok(first.root.querySelector('[name=profile]'));
  assert.equal(first.root.querySelector('[name=job]'),null);
  await first.fill('name','Noa');
  await first.fill('profile','vigilante');
  first.root.querySelector('[data-confirm]').click();
  await first.submit('gamma-start');
  await first.api.flush();
  assert.equal(first.row.payload.sheetExperience.gammaDraft.page,2);
  const next=await setup(t,{payload:first.row.payload});
  assert.equal(next.root.querySelector('[name=occupation]'),null);
  await next.fill('job','Robusto');
  next.root.querySelector('[data-confirm]').click();
  await next.submit('gamma-start');
  await next.fill('occupation','Militar');
  next.root.querySelector('[data-confirm]').click();
  await next.submit('gamma-start');
  await next.api.flush();
  assert.equal(next.row.payload.resources.pvMax,15);
  assert.equal(next.row.payload.name,'Noa');
  assert.equal(next.row.payload.sheetExperience.creation,false);
  assert.equal(next.row.payload.profile,'vigilante');
});

test('A saved legacy creation stays on its original step without a new write',async t=>{
  const draft=fresh();
  draft.sheetExperience.step=3;
  draft.attributes.fisico='d8';
  const u=await setup(t,{payload:draft});
  assert.ok(u.root.querySelector('[data-attribute-budget]'));
  assert.equal(u.root.querySelector('[data-form=gamma-start]'),null);
  await u.api.flush();
  assert.deepEqual(u.row.payload,draft);
  assert.equal(u.row.revision,1);
});

test('Gamma cards reveal only the active perk and keep its custom choice when revisiting',async t=>{
  const u=await setup(t,{payload:null});
  const q=selector=>u.root.querySelector(selector);
  await u.fill('name','Teste');
  await u.fill('profile','executor');
  assert.match(q('dialog[open] [data-preview]').textContent,/Ímpeto/);
  u.root.querySelector('[data-confirm]').click();
  await u.submit('gamma-start');
  for(const job of ['Focado','Marcial','Perito','Robusto','Focado']){
    await u.fill('job',job);
    assert.equal(q('dialog[open] h3').textContent,job);
    assert.equal(q('.gc-option [data-preview]'),null);
    const visible=u.root.querySelectorAll('[data-choice]:not([hidden])');
    assert.equal(visible.length,job==='Robusto'?0:1);
    if(visible.length)assert.equal(visible[0].dataset.choice,job);
    if(job==='Focado')await u.fill('focus','Emoção');
  u.root.querySelector('[data-confirm]').click();
  }
  await u.submit('gamma-start');
  await u.click('gamma-back');
  assert.equal(q('.gc-job input:checked').value,'Focado');
  assert.equal(q('[name=focus]').value,'Emoção');
});

test('Dossier previews keep the draft intact until confirmation and restore the profile color',async t=>{
  const u=await setup(t,{payload:null});
  const q=s=>u.root.querySelector(s);
  const open=id=>q('[value="'+id+'"]').click();
  const color=()=>q('form').style.getPropertyValue('--gc-tone');
  open('executor');
  assert.match(q('dialog[open]').textContent,/3 espaços/);
  q('[data-dismiss]').click();
  assert.equal(q('input:checked'),null);
  assert.equal(u.row.revision,0);
  open('vigilante');
  q('[data-confirm]').click();
  const chosen=color();
  open('analista');
  assert.notEqual(color(),chosen);
  q('dialog').dispatchEvent(new u.dom.window.Event('cancel',{cancelable:true}));
  assert.equal(color(),chosen);
  assert.equal(q('input:checked').value,'vigilante');
  await u.fill('name','Lia');
  await u.submit('gamma-start');
  assert.equal(color(),chosen);
  open('Marcial');
  assert.match(q('dialog[open]').textContent,/5 por \+d12/);
  await u.fill('weapons','Táticas');
  q('[data-dismiss]').click();
  assert.equal(q('[name=weapons]').value,'Históricas');
  assert.equal(q('input:checked'),null);
});
