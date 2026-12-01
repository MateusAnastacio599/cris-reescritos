// Real LiveWire/hash/ACK code, simulated network and decoder. Never a physical playback benchmark.
// REFERENCE_IMAGE=/absolute/private/image.webp node .../session-reliability-benchmark.mjs
import {readFileSync} from 'node:fs';
import {harness,asset,pause,until} from './cinematic-prewarm-harness.mjs';
import {sessionTestItem} from '../../dist/cinematic-session-test.js';
import {cinematicDimensions,imageKey} from '../../dist/cinematic-media.js';
const file=process.env.REFERENCE_IMAGE;
const bg=file?{blob:new Blob([readFileSync(file)],{type:file.toLowerCase().endsWith('.webp')?'image/webp':file.toLowerCase().endsWith('.png')?'image/png':'image/jpeg'})}:await asset(2*1024*1024,'bench');
bg.item=await sessionTestItem(bg.blob);const originalHash=await imageKey(bg.blob),dimensions=await cinematicDimensions(bg.blob),results=[];
for(const mode of ['none','partial','complete']){
 const f=await harness({delays:[5,20],lead:1800,decode:25});
 try{
  let prewarmMs=0,prewarmBytes=0;
  if(mode!=='none'){
   const began=Date.now();await f.host.prewarm.set(bg.item,bg.blob,{authorized:true});
   if(mode==='complete')await until(()=>f.host.prewarm.report().status==='ready',20000);
   else{await until(()=>f.host.prewarm.states.get(f.host.peers.get(f.clients[0].a))?.status==='ready',20000);await pause(30);}
   prewarmMs=Date.now()-began;prewarmBytes=[...f.host.prewarm.states.values()].reduce((n,e)=>n+(e.bytes||0),0);
  }
  const click=Date.now(),run=await f.host.present(bg.item,bg.blob);await run.begun;await until(()=>f.clients.every(c=>f.host.peers.get(c.a).status==='apresentando'));
  const peers=f.clients.map(c=>{const p=f.host.peers.get(c.a);return {clickToSimulatedPlayMs:c.calls.starts[0]-click,transferMs:p.metrics.transferMs,receiveMs:p.metrics.receiveMs,prepareMs:p.metrics.prepareMs,reusedBytes:p.metrics.reusedBytes||0,foregroundBytes:p.metrics.bytes||0,cacheBytes:[...c.client.cache.values()].reduce((n,b)=>n+b.size,0),firstFrame:'unmeasured (stub decoder/player)'};});
  const next=await asset(300000,'next'),counts=f.clients.map(c=>c.calls.play),during=Date.now();await f.host.prewarm.set(next.item,next.blob,{authorized:true});await until(()=>f.host.prewarm.report().status==='ready',20000);
  results.push({mode,prewarmMs,prewarmBytes,plannedPrerollMs:1800,participants:peers,spreadOfSimulatedStartCallsMs:Math.max(...f.clients.map(c=>c.calls.starts[0]))-Math.min(...f.clients.map(c=>c.calls.starts[0])),preloadDuringPlaybackMs:Date.now()-during,activeStartCallsUnaffected:f.clients.every((c,i)=>c.calls.play===counts[i]),fps:'not measured',cacheBudgetBytes:24*1024*1024});
 }finally{f.close();}
}
if(await imageKey(bg.blob)!==originalHash)throw Error('Reference changed');
console.log(JSON.stringify({method:'single Node process; independent logical peers/caches; actual LiveWire fragmentation/SHA/ACK; simulated 5/20ms one-way network and 25ms decoder; no browser, physical display or Supabase',source:{userProvided:!!file,type:bg.blob.type,bytes:bg.blob.size,width:dimensions.width,height:dimensions.height,originalUnchanged:true},results},null,2));
