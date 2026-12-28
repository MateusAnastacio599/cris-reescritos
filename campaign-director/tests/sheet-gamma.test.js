import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {reference, occupations} from '../../quadro/sheet-gamma.js';
import {newCharacter, normalize} from '../../quadro/sheet-vulcan.js';
import {mountVulcanSheet} from '../../quadro/sheet-vulcan-ui.js';

test('Gamma growth starts after level one and follows nature',()=>{
  assert.equal(new Set(occupations.map(o=>o.name)).size,12);
  for(const o of occupations){
    assert.equal(reference(o.name,1).pvAtLevel,o.pv);
    const r=reference(o.name,10);
    assert.equal(r.pvAtLevel+r.pdAtLevel,o.pv+o.pd+54);
  }
  assert.equal(reference('Militar',3).pvAtLevel,20);
  assert.equal(reference('Cientista',6).pdAtLevel,30);
  assert.equal(reference('Cientista',6).training,8);
  assert.deepEqual([2,3,6,9].map(n=>reference('Médico',n).cap),[6,8,10,12]);
  assert.equal(reference('Personalizada',1),null);
});

test('Gamma planning survives reopen without replacing existing stats',async()=>{
  const {window}=new JSDOM('<div id="sheet"></div>',{url:'https://local.test'});
  const root=window.document.querySelector('#sheet');
  const identity={userId:'demo',name:'Teste'}, campaignId='demo';
  let record={campaignId,revision:0,payload:newCharacter()};
  const bridge={identity,campaignId,loadSheetRecord:async()=>record,
    saveSheetRecord:async(payload,revision)=>record={campaignId,revision:revision+1,payload:normalize(JSON.parse(JSON.stringify(payload)))}};
  const mount=()=>mountVulcanSheet(root,{identity,bridge,storage:window.localStorage,autosaveDelay:5});
  const q=s=>root.querySelector(s);
  const click=async s=>{q(s).click();await new Promise(r=>setTimeout(r,50))};
  await mount();
  await click('[data-action=legacy-create]');
  const before=structuredClone(record.payload.attributes);
  await click('[data-action=gamma-open]');
  q('[name=occupation]').value='Médico';
  q('[name=occupation]').dispatchEvent(new window.Event('change'));
  assert.match(q('[data-gamma-preview]').textContent,/Mente d10/);
  q('[name=specialization]').value='Socorrista';
  for(const n of [4,7,10]) q('[name=at'+n+']').value='Marco '+n;
  await click('form[data-form=gamma] button[type=submit]');
  assert.deepEqual(record.payload.attributes,before);
  await mount();
  assert.doesNotMatch(root.textContent,/Marco 4/);
  await click('[data-action=gamma-open]');
  for(const n of [4,7,10]) assert.equal(q('[name=at'+n+']').value,'Marco '+n);
  window.close();
});
