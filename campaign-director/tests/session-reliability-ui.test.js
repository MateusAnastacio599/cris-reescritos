import test from 'node:test';import assert from 'node:assert/strict';import {JSDOM} from 'jsdom';
import {mountRoomUI} from '../../quadro/board-room-ui.js';
import {participantDetails} from '../dist/cinematic-playback-probe.js';
test('existing room panel keeps diagnostics collapsed, preserves disclosure and transmits temporary media only after explicit action',async()=>{
 const dom=new JSDOM('<button class="cris-menu-toggle"></button><div id="crisBoardMenu"></div>'),old={window:globalThis.window,document:globalThis.document};Object.assign(globalThis,{window:dom.window,document:dom.window.document});
 try{
  const calls=[];window.CRIS_REMOTE_CINEMATICS={prewarmSessionTest:async blob=>calls.push(['warm',blob]),startSessionTest:async blob=>calls.push(['start',blob]),retryParticipant:id=>{calls.push(['retry',id]);return true;},stopSessionTest:()=>true};
  const ui=mountRoomUI({role:'host',entry:{},callbacks:{participants:()=>[{id:'p',name:'<b>fictício</b>',online:true}]}});
  const details=participantDetails({phase:'receiver-ready',metrics:{prepareMs:13,reusedBytes:1024},retries:1});
  ui.remote([{id:'p',status:'pronto',label:'Decodificação pronta · aguardando início',details,canRetry:true}]);
  const d=document.querySelector('[data-cinematic-details]');assert.equal(d.open,false);assert.equal(document.querySelector('.cris-room-person b'),null);assert.match(d.textContent,/Frame visual não medido/);
  d.open=true;ui.remote([{id:'p',status:'falhou',label:'Falhou',details,canRetry:true}]);assert.equal(document.querySelector('[data-cinematic-details]').open,true);
  const file=document.querySelector('.cris-session-test input'),blob=new Blob(['fixture'],{type:'image/webp'});blob.name='Teste fictício.webp';Object.defineProperty(file,'files',{value:[blob]});file.dispatchEvent(new window.Event('change'));assert.equal(calls.length,0);assert.match(document.querySelector('.cris-session-test').textContent,/sem envio automático/);
  [...document.querySelectorAll('.cris-session-test button')].find(b=>b.textContent==='Pré-carregar teste').click();await Promise.resolve();assert.deepEqual(calls[0],['warm',blob]);
  [...document.querySelectorAll('.cris-room-person button')].find(b=>b.textContent==='Tentar só neste jogador').click();assert.deepEqual(calls[1],['retry','p']);
 }finally{dom.window.close();for(const [k,v]of Object.entries(old)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}
});
test('human confirmation is explicit, once per test presentation, and removed when returning to board',async()=>{
 const {CinematicPresentation}=await import('../dist/cinematic-presentation.js');const dom=new JSDOM('<body></body>'),frame={mount:dom.window.document.body,fit:'cover',motion:{reduced:false}},presentation=new CinematicPresentation({document:dom.window.document,viewport:()=>({width:1280,height:720,coarse:false})});let confirmed=0;
 try{
  await presentation.begin({frame});assert.equal(dom.window.document.querySelector('.cinematic-test-confirm'),null);
  await presentation.start(async()=>true);presentation.confirmTest(()=>confirmed++);const button=dom.window.document.querySelector('.cinematic-test-confirm');assert.ok(button);assert.equal(confirmed,0);button.click();button.click();assert.equal(confirmed,1);await presentation.end();assert.equal(dom.window.document.querySelector('.cinematic-test-confirm'),null);assert.equal(frame.mount,dom.window.document.body);
 }finally{await presentation.close();dom.window.close();}
});
