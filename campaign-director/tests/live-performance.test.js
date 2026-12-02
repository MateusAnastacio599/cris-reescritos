import test from 'node:test';
import assert from 'node:assert/strict';
import {asset,harness,until,pause} from './fixtures/cinematic-prewarm-harness.mjs';
import {RemoteCinematics} from '../dist/cinematic-remote.js';
import {canPrewarmFrame} from '../dist/cinematic-prewarm.js';
import {exportImageVariant} from '../dist/cinematic-image-variant.js';
const media=await asset(180000,'perf');
function idle(c,{fallback=0,hidden=false}={}){
 const prepare=c.frame.prepare,clear=c.frame.clear;
 c.frame.canPrewarm=()=>!hidden&&!c.frame.item;
 c.frame.prepare=async(a,item,...args)=>{const value=await prepare(a,item,...args);c.frame.item=item;c.frame.metrics={videoFallbacks:fallback};return value;};
 c.frame.clear=async(...args)=>{c.frame.item=null;return clear(...args);};
}
test('idle decode completes before cue, bytes and prepared player are reused, no speculative play',async()=>{
 const f=await harness({decode:25});try{const c=f.clients[0];idle(c);await f.host.prewarm.set(media.item,media.blob,{authorized:true});await until(()=>f.host.prewarm.report().participants[0]?.preparation==='decoded');assert.equal(c.calls.prepare,1);assert.equal(c.calls.play,0);
 await f.host.present(media.item,media.blob);await until(()=>c.calls.play===1);assert.equal(c.calls.prepare,1);const p=f.host.peers.get(c.a);assert.equal(p.metrics.bytes,0);assert.equal(p.metrics.preparedReuse,1);assert.equal(c.client.pending.prepared,true);
 }finally{f.close();}
});
test('warm cache is reported independently from decoder; hidden Android/PWA policy defers player until cue',async()=>{
 const f=await harness();try{const c=f.clients[0];idle(c,{hidden:true});await f.host.prewarm.set(media.item,media.blob,{authorized:true});await until(()=>f.host.prewarm.report().status==='ready');assert.equal(f.host.prewarm.report().participants[0].preparation,'cached');assert.equal(c.calls.prepare,0);await f.host.present(media.item,media.blob);await until(()=>c.calls.play===1);assert.equal(c.calls.prepare,1);assert.equal(f.host.peers.get(c.a).metrics.bytes,0);
 assert.equal(canPrewarmFrame({element:{ownerDocument:{visibilityState:'hidden'}}}),false);
 }finally{f.close();}
});
test('cancel discards an idle decoded player; changing metadata never promotes stale preparation',async()=>{
 const f=await harness();try{const c=f.clients[0];idle(c);await f.host.prewarm.set(media.item,media.blob,{authorized:true});await until(()=>c.client.prewarm.client?.playerPrepared);f.host.prewarm.cancel();await until(()=>!c.frame.item);assert.equal(c.calls.play,0);
 await f.host.prewarm.set(media.item,media.blob,{authorized:true});await until(()=>c.client.prewarm.client?.playerPrepared);await f.host.present({...media.item,intensity:11},media.blob);await until(()=>c.calls.play===1);assert.equal(c.calls.prepare,3);assert.equal(f.host.peers.get(c.a).metrics.preparedReuse,undefined);
 }finally{f.close();}
});
test('fallback readiness stays explicit and autoplay recovery uses the existing presentation gate',async()=>{
 const f=await harness();try{const c=f.clients[0];idle(c,{fallback:1});await f.host.prewarm.set(media.item,media.blob,{authorized:true});await until(()=>f.host.prewarm.report().participants[0]?.preparation==='fallback');assert.equal(c.calls.play,0);let recover;const start=c.frame.startPrepared;let attempts=0;c.frame.startPrepared=async()=>{if(!attempts++)throw new DOMException('Android autoplay','NotAllowedError');return start();};c.client.presentation={close:async()=>{},end:async()=>{},begin:async()=>{},ready(){},countdown(){},start:async fn=>{try{return await fn();}catch(e){assert.equal(e.name,'NotAllowedError');return new Promise(resolve=>recover=()=>fn().then(resolve));}}};
 await f.host.present(media.item,media.blob);await until(()=>!!recover);assert.equal(c.calls.play,0);await recover();await until(()=>c.calls.play===1);assert.equal(c.calls.prepare,1);assert.equal(c.client.pending.metrics.videoFallbacks,1);
 }finally{f.close();}
});
test('slow multi-player preload has two bounded workers; full frames never start without cue',async()=>{
 const f=await harness({delays:[4,12,20]});try{await f.host.prewarm.set(media.item,media.blob,{authorized:true});await until(()=>f.host.prewarm.report().status==='ready');const offers=f.packets.filter(p=>p.m.kind==='warm-offer'),ready=f.packets.filter(p=>p.m.kind==='warm-state'&&p.m.status==='ready');assert.ok(offers[1].at<ready[0].at);assert.ok(offers[2].at>=ready[0].at);assert.ok(f.clients.every(c=>!c.calls.play));for(const e of f.host.prewarm.states.values())assert.ok(e.wire.stats.maxInFlight<=4);
 }finally{f.close();}
});
test('reconnect reuses valid received hashes but cannot replay a speculative prepared player',async()=>{
 const f=await harness();try{const c=f.clients[0];idle(c);await f.host.prewarm.set(media.item,media.blob,{authorized:true});await until(()=>c.client.prewarm.client?.playerPrepared);const cached=new Map(c.client.cache);f.host.disconnect(c.a);c.client.close();const reopened=await f.add(1,c.a._identity);reopened.client.cache=cached;idle(reopened);f.host.prewarm.kick();await until(()=>f.host.prewarm.report().participants.find(p=>p.id===c.a._identity)?.preparation==='decoded');assert.equal(reopened.calls.play,0);await f.host.present(media.item,media.blob);await until(()=>reopened.calls.play===1);assert.equal(f.host.peers.get(reopened.a).metrics.bytes,0);
 }finally{f.close();}
});
test('a suspended decoder is not promoted after a PWA background transition',async()=>{
 const f=await harness();try{const c=f.clients[0];idle(c);await f.host.prewarm.set(media.item,media.blob,{authorized:true});await until(()=>c.client.prewarm.client?.playerPrepared);c.frame.element={ownerDocument:{visibilityState:'hidden'}};await f.host.present(media.item,media.blob);await until(()=>c.calls.play===1);assert.equal(c.calls.prepare,2);assert.equal(f.host.peers.get(c.a).metrics.preparedReuse,undefined);assert.equal(f.host.peers.get(c.a).metrics.bytes,0);
 }finally{f.close();}
});
test('adaptive deadline needs negotiated capability, fresh clocks and every participant ready',()=>{
 let now=1000;const r=new RemoteCinematics({Wire:null,frame:{},bridge:{},notice:0,now:()=>now});try{
 const peer={live:{role:'host'},connection:{open:false,_cinematicPerformance:1},expected:'s',ready:true,rtt:50,rttJitter:5,clockSampleAt:now};r.peers.set(peer.connection,peer);
 const run=()=>r.active={sid:'s',localReady:true,metrics:{},countdownLocal(){},startLocal:async()=>true,resolve(){}};
 let a=run();r.maybeStart();assert.equal(a.startAt-now,250);r.stop(true);
 peer.expected='s';peer.clockSampleAt=-60000;a=run();r.maybeStart();assert.equal(a.startAt-now,1800);r.stop(true);
 peer.expected='s';peer.clockSampleAt=now;peer.connection._cinematicPerformance=undefined;a=run();r.maybeStart();assert.equal(a.startAt-now,1800);r.stop(true);
 peer.expected='s';peer.ready=false;a=run();r.maybeStart();assert.equal(a.startAt,undefined);
 }finally{r.close();}
});
test('opt-in visualization export preserves source and uses explicit quality/dimensions',async()=>{
 const original=media.blob,bytes=await original.arrayBuffer();let closed=false,args;
 const result=await exportImageVariant(original,'light',{decode:async()=>({width:2560,height:1440,close(){closed=true;}}),canvas:()=>({getContext:()=>({drawImage(){}}),toBlob(cb,...a){args=a;cb(new Blob(['variant'],{type:'image/webp'}));}})});
 assert.equal(result.width,1280);assert.equal(result.height,720);assert.deepEqual(args,['image/webp',.8]);assert.ok(closed);assert.deepEqual(await original.arrayBuffer(),bytes);await assert.rejects(exportImageVariant(original,'automatic'),/qualidade/);
});

test('board negotiates four ACK slots only for updated clients, preserving legacy behavior',async()=>{
 const {LivePeerSession}=await import('../integration-main/quadro/board-live.js');const session={campaign:'c',code:'r',known:new Map(),links:new Set(),onData:async()=>{},log(){},drop(){}};
 for(const [capability,expected] of [[undefined,1],[1,4],['1',1]]){const connection={open:true,_session:'s',_wireVersion:3,_cinematicPerformance:capability,send(){}};LivePeerSession.prototype.wire.call(session,connection);assert.equal(connection._wire.sendWindow,expected);connection._wire.close();}
});

test('the next authorized player is decoded only after the current player ends',async()=>{
 const f=await harness();try{const c=f.clients[0];idle(c);await f.host.present(media.item,media.blob);await until(()=>f.host.peers.get(c.a).status==='apresentando');const next=await asset(19000,'next');await f.host.prewarm.set(next.item,next.blob,{authorized:true});await until(()=>f.host.prewarm.report().status==='ready');assert.equal(c.calls.prepare,1);assert.equal(c.calls.play,1);f.host.stop(true);await until(()=>c.client.prewarm.client?.playerPrepared);assert.equal(c.calls.prepare,2);assert.equal(c.calls.play,1);await f.host.present(next.item,next.blob);await until(()=>c.calls.play===2);assert.equal(c.calls.prepare,2);assert.equal(f.host.peers.get(c.a).metrics.bytes,0);
 }finally{f.close();}
});

test('cancellation during a slow persistent-cache lookup never resurrects or fails an ended player',async()=>{
 const f=await harness();let release;try{const c=f.clients[0];c.client.mediaCache={load:()=>new Promise(resolve=>release=()=>resolve(new Map())),save:async()=>{}};await f.host.present(media.item,media.blob);await until(()=>!!release);f.host.stop(true);await until(()=>!c.client.pending);release();await pause(40);assert.equal(c.calls.play,0);assert.notEqual(c.client.peers.get(c.b).status,'falhou');
 }finally{release?.();f.close();}
});
