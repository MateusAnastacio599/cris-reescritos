import test from 'node:test';import assert from 'node:assert/strict';
import {harness,asset,until} from './fixtures/cinematic-prewarm-harness.mjs';
import {CinematicPlaybackProbe,participantDetails} from '../dist/cinematic-playback-probe.js';
import {JSDOM} from 'jsdom';
test('manual recovery retries only a failed participant, reuses verified cache and rejects old-attempt states',async()=>{
 const f=await harness({delays:[1,2]}),bg=await asset(20000,'session-test');
 try{
  const [a,b]=f.clients;a.frame.prepare=async()=>{throw Error('decoder not ready');};await f.host.present(bg.item,bg.blob);await until(()=>f.host.peers.get(a.a).status==='falhou'&&b.calls.play===1);
  const run=f.host.active,startAt=run.startAt,oldSid=f.host.peers.get(a.a).attemptSid,peer=f.host.peers.get(a.a);a.frame.prepare=async()=>true;
  const chunks=f.packets.filter(p=>p.to==='player-0'&&p.m.lane==='cinematic'&&p.m.kind==='chunk').length;
  assert.equal(f.host.retryParticipant('player-0'),true);assert.equal(f.host.retryParticipant('player-0'),false);await until(()=>peer.status==='apresentando');
  assert.notEqual(peer.attemptSid,oldSid);assert.equal(peer.retries,1);assert.equal(f.host.active,run);assert.equal(run.startAt,startAt);assert.equal(b.calls.play,1);assert.equal(peer.metrics.reusedBytes,bg.blob.size);
  assert.equal(f.packets.filter(p=>p.to==='player-0'&&p.m.lane==='cinematic'&&p.m.kind==='chunk').length,chunks);
  await f.host.handle(peer,{kind:'failure',sid:oldSid,code:'media-transfer-failed'});assert.equal(peer.status,'apresentando');
  assert.equal(f.host.retryParticipant('player-1'),false);
  // Local teardown precedes delivery of the terminal state to the host. Hold
  // those acknowledgements to exercise that gap without relying on timer order.
  const confirmations=[];
  for(const client of f.clients){const send=client.b.send;client.b.send=m=>{
   if(m.cinematic===1&&m.kind==='state'&&m.status==='encerrado')confirmations.push(()=>send(m));else send(m);
  };}
  f.host.stop(true);
  await until(()=>confirmations.length===f.clients.length&&!a.client.pending&&!b.client.pending);
  assert.ok(f.clients.every(c=>f.host.peers.get(c.a).status==='encerrando'));
  for(const confirm of confirmations)confirm();
  await until(()=>f.clients.every(c=>f.host.peers.get(c.a).status==='encerrado'));
  assert.equal(peer.status,'encerrado');assert.equal(f.host.retryParticipant('player-0'),false);
 }finally{f.close();}
});
test('decoding ready and transport ACK never fabricate a first frame, including legacy metrics',async()=>{
 const f=await harness(),bg=await asset(20000,'no-false-frame');try{
  await f.host.present(bg.item,bg.blob);await until(()=>f.clients[0].calls.play===1);const p=f.host.peers.get(f.clients[0].a);await until(()=>p.status==='apresentando');
  assert.equal(p.metrics.firstFrameMs,undefined);assert.equal(p.metrics.observedVideoFrameMs,undefined);assert.match(participantDetails(p).frameEvidence,/não medido/);
  assert.equal(f.host.safeMetrics({firstFrameMs:5,observedVideoFrameMs:Infinity,prepareMs:4}).firstFrameMs,undefined);
 }finally{f.close();}
});
test('passive video compositor evidence and real waiting events are bounded and cleaned up',()=>{
 const dom=new JSDOM('<video></video>',{pretendToBeVisual:true}),video=dom.window.document.querySelector('video');let time=100,callback,cancelled=0,events=0;
 Object.defineProperty(video,'paused',{value:false});video.requestVideoFrameCallback=fn=>{callback=fn;return 1;};video.cancelVideoFrameCallback=()=>cancelled++;
 const p=new CinematicPlaybackProbe({element:dom.window.document.body},{now:()=>time,changed:()=>events++}).start();
 assert.equal(p.snapshot().evidence,'unmeasured');time=120;callback();assert.equal(p.snapshot().evidence,'video-compositor');assert.equal(p.metrics.observedVideoFrameMs,20);
 video.dispatchEvent(new dom.window.Event('waiting'));video.dispatchEvent(new dom.window.Event('stalled'));assert.equal(p.metrics.bufferingEvents,1);time=170;video.dispatchEvent(new dom.window.Event('playing'));assert.equal(p.metrics.bufferingMs,50);
 p.close();assert.equal(cancelled,1);const old=events;video.dispatchEvent(new dom.window.Event('waiting'));assert.equal(events,old);dom.window.close();
});
test('image-only player has no compositor evidence and probe does not drive the player',()=>{
 const dom=new JSDOM('<img>');const p=new CinematicPlaybackProbe({element:dom.window.document.body,play(){throw Error('must not drive');}}).start();assert.equal(p.snapshot().evidence,'unmeasured');assert.equal(p.metrics.observedVideoFrameMs,undefined);p.close();dom.window.close();
});
test('temporary session test preloads and repeats one device using existing transport/player without modifying media',async()=>{
 const f=await harness({delays:[1,2]}),bg=await asset(20000,'cover'),original=await bg.blob.arrayBuffer();let localStarts=0,localPrepares=0;
 f.host.frame={prepare:async(blob,item)=>{assert.equal(blob,bg.blob);assert.equal(item.intensity,0);localPrepares++;return true;},startPrepared:async()=>{localStarts++;return true;},clear:async()=>true,seek:()=>{}};
 try{
  await f.host.prewarmSessionTest(bg.blob);await until(()=>f.host.prewarm.report().status==='ready');assert.equal(f.clients[0].calls.play,0);assert.equal(f.clients[0].calls.prepare,0);
  await f.host.startSessionTest(bg.blob);await until(()=>f.clients.every(c=>f.host.peers.get(c.a).status==='apresentando'));assert.equal(localStarts,1);assert.equal(localPrepares,1);
  const run=f.host.active;assert.equal(run.test,true);const peer=f.host.peers.get(f.clients[0].a);assert.equal(peer.visualConfirmed,false);await f.host.handle(peer,{kind:'state',sid:peer.attemptSid,status:'apresentando',visualConfirmed:true});assert.equal(peer.visualConfirmed,true);await assert.rejects(f.host.startSessionTest(bg.blob),/Encerre/);assert.equal(f.host.active,run);
  assert.equal(f.host.retryParticipant('player-0'),true);assert.equal(peer.visualConfirmed,false);await until(()=>f.clients[0].calls.play===2);assert.equal(f.clients[1].calls.play,1);assert.equal(localStarts,1);
  assert.deepEqual(await bg.blob.arrayBuffer(),original);assert.equal(f.host.stopSessionTest(),true);await until(()=>f.clients.every(c=>!c.client.pending));assert.equal(f.host.active,null);
 }finally{f.close();}
});
