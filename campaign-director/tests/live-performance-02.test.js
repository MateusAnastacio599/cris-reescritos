import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {readFileSync} from 'node:fs';
import {cinematicReadiness,participantReadiness} from '../dist/cinematic-readiness.js';
import {mountSceneCinematic} from '../dist/cinematic-scene-ui.js';
import {cinematicReferenceAudit,planCinematicDeletion,commitCinematicDeletion} from '../dist/cinematic-crud.js';
import {boardLoadingNotice,validLoadingNotice,LiveWire} from '../../quadro/board-live.js';
import {BoardLoadingFeedback} from '../../quadro/board-loading-feedback.js';
import {asset,harness,until} from './fixtures/cinematic-prewarm-harness.mjs';
import {CINEMATIC_NOTICE_MS} from '../dist/cinematic-remote.js';
const media=await asset(16000,'ux02');
const peer=(id,preparation='decoded')=>({id,name:id,status:'ready',preparation});
test('indicator never turns green for zero players, cache, fallback, missing or disconnected participants',()=>{
 const color=participants=>cinematicReadiness({available:true,participants}).color;
 assert.equal(color([]),'gray');assert.equal(color([peer('a','cached')]),'yellow');assert.equal(color([peer('a','decoding')]),'yellow');assert.equal(color([peer('a','fallback')]),'yellow');assert.equal(color([peer('a'),{id:'b',status:'waiting'}]),'yellow');assert.equal(color([peer('a'),{id:'b',status:'failed',code:'receiver-disconnected'}]),'red');assert.equal(color([peer('a'),peer('b'),peer('c')]),'green');assert.equal(color([{id:'b',status:'pronto',metrics:{videoFallbacks:1}}]),'yellow');assert.equal(color([{id:'b',status:'apresentando',metrics:{videoFallbacks:1}}]),'yellow');
 assert.equal(cinematicReadiness({available:false,participants:[peer('a')]}).color,'gray');
});
test('real bytes only and timeout/intervention remain legible',()=>{
 assert.equal(participantReadiness({id:'a',status:'preparing'}).progress,null);
 assert.deepEqual(participantReadiness({id:'a',status:'recebendo',metrics:{bytes:40,reusedBytes:10,totalBytes:100}}).progress,{loaded:50,total:100});
 assert.equal(participantReadiness({id:'a',status:'ready',preparation:'cached',startedAt:100},{now:20200}).red,true);
 assert.equal(participantReadiness({id:'a',status:'bloqueado'}).red,true);
});
test('same sidebar component updates hidden-tab indicator, preserves participant nodes and owns no second playback button',t=>{
 const dom=new JSDOM('<aside id="slot"></aside><button id="tab"><i data-cinematic-dot></i></button>'),prior=globalThis.document;t.after(()=>globalThis.document=prior);globalThis.document=dom.window.document;
 const root=document.querySelector('#slot'),indicator=document.querySelector('#tab'),rows=[peer('a','cached'),peer('b')],scene={cinematic:{version:1,items:[media.item]}};
 const ui=mountSceneCinematic(root,{scene,indicator,save:()=>true,sequence:{view:()=>({status:'Pronta localmente',remote:rows})}});t.after(()=>ui.close());
 assert.equal(indicator.dataset.readiness,'yellow');assert.match(root.textContent,/1\/2 jogadores/);const first=root.querySelector('li');rows[0].preparation='decoded';ui.update();assert.equal(indicator.dataset.readiness,'green');assert.equal(root.querySelector('li'),first);assert.equal(root.querySelectorAll('#stopCinematic').length,1);assert.equal([...root.querySelectorAll('button')].some(b=>/Apresentar|Disparar/.test(b.textContent)),false);assert.ok(!root.querySelector('.scene-cinematic-permission ul'));
 rows[1].preparation='fallback';ui.update();assert.equal(indicator.dataset.readiness,'yellow');assert.match(root.textContent,/WebM indisponível/);
});
test('visual hints disclose only visible geometry, optional bounded preview, never private title or source media',()=>{
 const hidden={id:'secret',type:'img',hid:true,title:'SECRET',imgId:'original'},image={id:'image',type:'img',x:1,y:2,w:260,title:'Private name',imgId:'original',previewId:'preview'};
 const n=boardLoadingNotice({t:'full',s:JSON.stringify({items:[hidden,image],pins:[],strings:[]}),imgs:{original:'data:image/png;base64,AAAA',preview:'data:image/png;base64,AQ=='}});
 assert.equal(validLoadingNotice(n),true);assert.equal(n.items.length,1);assert.equal(n.items[0].preview,'data:image/png;base64,AQ==');assert.doesNotMatch(JSON.stringify(n),/SECRET|Private name|original|secret/);
 assert.equal(validLoadingNotice({...n,items:[{...n.items[0],w:Infinity}]}),false);assert.equal(validLoadingNotice({...n,items:[null]}),false);assert.equal(validLoadingNotice({...n,items:Array(81).fill(n.items[0])}),false);assert.equal(validLoadingNotice({...n,items:[{...n.items[0],preview:'data:image/svg+xml;base64,AQ=='}]}),false);
});
test('negotiated visual hints never apply/persist state and are rejected across session or on old clients',async()=>{
 const sent=[],events=[],applied=[],connection={open:true,send:m=>sent.push(m)},wire=new LiveWire({connection,scope:'room',session:'session',acceptNotices:true,receive:m=>applied.push(m),progress:e=>events.push(e)});
 const notice=boardLoadingNotice({t:'ops',up:[{id:'image',type:'img'}]}),packet={kind:'notice',live:2,scope:'room',session:'session',id:1,notice};
 await wire.handle({...packet,session:'old'});assert.equal(events.length,0);await wire.handle({...packet,id:2});assert.equal(events.length,0);await wire.handle(packet);assert.equal(events.length,1);assert.equal(applied.length,0);assert.equal(wire.received,0);assert.equal(sent.length,0);wire.acceptNotices=false;await wire.handle(packet);assert.equal(events.length,1);wire.close();
});
test('placeholder appears before validated state and stays until actual image decode; progress uses actual totals',async()=>{
 const dom=new JSDOM('<div id="world"></div>'),d=dom.window.document,stages=[],boot={stage:s=>stages.push(s),ready:()=>stages.push('ready')};let clock=0,resolveDecode;
 const f=new BoardLoadingFeedback({document:d,boot,now:()=>clock,raf:fn=>fn()});f.connect();const n=boardLoadingNotice({t:'ops',up:[{id:'image',type:'img'}]});clock=20;f.transport({phase:'notice',id:1,notice:n});assert.ok(d.querySelector('[data-loading-item]'));assert.equal(d.querySelectorAll('.it').length,0);assert.equal(f.pending(),true);assert.equal(f.bar.hasAttribute('value'),false);
 f.transport({phase:'receiving',id:1,loaded:20,total:100});assert.equal(f.bar.value,20);assert.equal(f.bar.max,100);f.transport({phase:'validating',id:1});assert.match(d.querySelector('[data-loading-item]').textContent,/Validando/);clock=40;f.transport({phase:'applying',id:1});f.layout([{id:'image'}]);const ticket=f.itemStart({id:'image'}),node=d.createElement('div');node.id='it-image';const img=d.createElement('img');img.className='main';img.src='data:image/png;base64,AQ==';Object.defineProperty(img,'naturalWidth',{value:1});img.decode=()=>new Promise(r=>resolveDecode=r);node.append(img);d.querySelector('#world').append(node);f.itemMounted({id:'image'},ticket);const finish=f.itemDone({id:'image'},ticket);f.transport({phase:'ready',id:1});assert.equal(f.pending(),true);assert.ok(d.querySelector('[data-loading-item]'));clock=90;resolveDecode();await finish;assert.equal(f.pending(),false);assert.equal(d.querySelector('[data-loading-item]'),null);assert.equal(stages.at(-1),'ready');assert.equal(f.diagnostics().firstItemDOMMs,40);assert.equal(f.diagnostics().firstImageReadyMs,90);assert.equal(f.diagnostics().snapshotValidatedMs,40);f.close();
});
test('failed reception or image decode never reports a completed board; stale render cannot erase a newer placeholder',async()=>{
 const dom=new JSDOM('<div id="world"></div>'),f=new BoardLoadingFeedback({document:dom.window.document,raf:fn=>fn()});f.connect();f.transport({phase:'notice',id:1,notice:boardLoadingNotice({t:'ops',up:[{id:'image',type:'img'}]})});f.layout([{id:'image'}]);const old=f.itemStart({id:'image'});f.connect();f.transport({phase:'notice',id:2,notice:boardLoadingNotice({t:'ops',up:[{id:'image',type:'img'}]})});await f.itemDone({id:'image'},old);assert.ok(f.document.querySelector('[data-loading-item]'));f.transport({phase:'failed',id:2});assert.equal(f.pending(),true);assert.equal(f.retry.hidden,false);assert.match(f.text.textContent,/Falha/);f.close();
});
test('reference audit distinguishes real saved cue actions from historical metadata and safely normalizes orphan indices',()=>{
 const scene={cinematic:{version:1,items:[media.item],primaryId:'ghost',remotePrewarmIds:['ghost',media.item.id]},onStart:[{type:'cinematic-start',cinematicId:media.item.id}],cues:[],triggers:[]};
 const a=cinematicReferenceAudit(scene,media.item.id);assert.equal(a.actions.length,0);assert.ok(a.metadata.some(r=>r.kind==='legacy'));const next=planCinematicDeletion(scene,media.item.id,{cleanOrphans:true});assert.equal(next.onStart[0].cinematicId,undefined);assert.deepEqual(next.cinematic.remotePrewarmIds,[]);assert.equal(next.cinematic.primaryId,undefined);assert.equal(scene.onStart[0].cinematicId,media.item.id);
});
test('invisible saved cue is still a real link; explicit unlink keeps audio, trigger, cue ID and prose; save failure rolls back',async()=>{
 const scene={cinematic:{version:1,items:[media.item]},cues:[{id:'cue',name:'Cue salva',actions:[{type:'audio',trackId:'music'},{type:'cinematic-start',cinematicId:media.item.id}]}],markdown:'Texto preservado',triggers:[]};
 const audit=cinematicReferenceAudit(scene,media.item.id);assert.equal(audit.actions[0].cueId,'cue');assert.match(audit.actions[0].locations[0],/sem gatilho/);assert.throws(()=>planCinematicDeletion(scene,media.item.id),/Há cues vinculadas/);const next=planCinematicDeletion(scene,media.item.id,{removeLinked:true});assert.equal(next.cues[0].id,'cue');assert.equal(next.cues[0].actions[0].trackId,'music');assert.equal(next.markdown,scene.markdown);
 const before=structuredClone(scene);let backed=false;await assert.rejects(commitCinematicDeletion(scene,media.item.id,{removeLinked:true,backup:async()=>{backed=true;},save:async()=>false}),/salvar/);assert.equal(backed,true);assert.deepEqual(scene,before);
});
test('expected participants survive disconnect during prewarm',async()=>{
 const f=await harness({delays:[1,2,3]});try{await f.host.prewarm.set(media.item,media.blob,{authorized:true});await until(()=>f.host.prewarm.report().participants.length===3);const id=f.host.prewarm.report().participants[2].id,p=[...f.host.peers.values()][2];f.host.peers.delete(p.connection);const rows=f.host.prewarm.report().participants;assert.equal(rows.length,3);assert.equal(rows.find(r=>r.id===id).code,'receiver-disconnected');assert.equal(cinematicReadiness({available:true,participants:rows}).color,'red');let current=[];f.host.changed=value=>current=value;await f.host.present(media.item,media.blob);assert.equal(f.host.active.expected.has(id),true);assert.equal(current.find(r=>r.id===id)?.code,'receiver-disconnected');}finally{f.close();}
});
test('announcement shares the coordinated deadline, lasts 1.5s minimum and does not schedule speculative playback',()=>{
 assert.equal(CINEMATIC_NOTICE_MS,1500);const source=readFileSync(new URL('../dist/cinematic-remote.js',import.meta.url),'utf8');assert.match(source,/Math\.max\(this.notice,adaptive/);assert.match(source,/run.startAt=this.now\(\)\+delay/);
});

test('heartbeat does not restart loading or overwrite initial sync metrics',()=>{
 const dom=new JSDOM('<div id="world"></div>'),f=new BoardLoadingFeedback({document:dom.window.document,now:()=>100,raf:fn=>fn()});f.connect();f.transport({phase:'notice',id:1,notice:{full:true,count:0,items:[]}});f.layout([]);f.transport({phase:'applying',id:1,messageType:'full'});f.transport({phase:'ready',id:1,messageType:'full'});const before=f.diagnostics();for(const phase of ['receiving','validating','applying','ready'])f.transport({phase,id:2,messageType:'ping',loaded:10,total:10});assert.equal(f.pending(),false);assert.equal(f.badge.hidden,true);assert.equal(f.diagnostics().synchronizedMs,before.synchronizedMs);f.close();
});

test('missing image source cannot turn an applied snapshot into a ready board',async()=>{
 const dom=new JSDOM('<div id="world"><div id="it-image"><img class="main"></div></div>'),f=new BoardLoadingFeedback({document:dom.window.document,raf:fn=>fn()});f.connect();f.layout([{id:'image',type:'img'}]);const item={id:'image',type:'img'};await assert.rejects(f.itemDone(item,f.itemStart(item)),/indisponível/);assert.equal(f.pending(),true);assert.equal(f.done.size,0);f.close();
});
