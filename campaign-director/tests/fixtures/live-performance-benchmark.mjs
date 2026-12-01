// Same runner against either Git tree. Real SHA/ACK/queues, simulated links and decoders.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=process.env.PERF_ROOT?resolve(process.env.PERF_ROOT):resolve(import.meta.dirname,'../..');
const mod=path=>import(pathToFileURL(resolve(root,path)));
const {RemoteCinematics}=await mod('dist/cinematic-remote.js'),{LiveWire}=await mod('integration-main/quadro/board-live.js'),{imageKey}=await mod('dist/cinematic-media.js');
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),until=async fn=>{const end=Date.now()+60000;while(!fn()){if(Date.now()>end)throw Error('benchmark timeout');await sleep(2);}};
const png=readFileSync(resolve(root,'tests/fixtures/cinematic-theater/palco.png'));
const bg=new Blob([png,new Uint8Array(512*1024-png.length)],{type:'image/png'}),extra=new Blob([png,new Uint8Array(256*1024-png.length)],{type:'image/png'});
const bgId=await imageKey(bg),extraId=await imageKey(extra),item={id:'perf',name:'Synthetic technical fixture',imageId:bgId,motion:'living',seconds:12,intensity:10,ending:'loop',hold:0,fadeIn:0,fadeOut:0,layers:[{id:'layer',name:'Technical',imageId:extraId,x:.5,y:.5,scale:1,parallax:0,visible:true}]},media={[bgId]:bg,[extraId]:extra};
const rows=[];
for(const cache of ['cold','partial','complete','mixed']){
 let pub;const bridge={registerLiveHost:async(r,k)=>pub=k,liveHostKey:async()=>pub},host=new RemoteCinematics({Wire:LiveWire,frame:{},bridge}),clients=[],packets=[];await host.prepareHost('PERF');
 for(const [i,delay]of [8,20,40].entries()){
  let prepared=0,plays=0;const calls={};const frame={canPrewarm:()=>true,prepare:async(a,it)=>{prepared++;await sleep(40);frame.item=it;frame.metrics={imageMs:25,videoMs:0,videoFallbacks:0};return true;},clear:async()=>{frame.item=null;},startPrepared:async()=>{plays++;calls.start=Date.now();return true;},seek(){}};
  const client=new RemoteCinematics({Wire:LiveWire,frame,bridge});let a,b;
  a={open:true,_identity:'p'+i,_session:'s'+i,_syncReady:true,_cinematicVersion:4,_cinematicPrewarm:true,_cinematicPerformance:1,send:m=>{packets.push(m);setTimeout(()=>client.packet(structuredClone(m),b),delay);}};
  b={open:true,_session:'s'+i,_syncReady:true,_cinematicVersion:4,_cinematicPrewarm:true,_cinematicPerformance:1,send:m=>setTimeout(()=>host.packet(structuredClone(m),a),delay)};
  host.bind(a,{role:'host',campaign:'c',code:'PERF'});client.bind(b,{role:'client',campaign:'c',code:'PERF'});clients.push({client,a,b,frame,calls,get prepared(){return prepared;},get plays(){return plays;}});
 }
 try{
  await until(()=>[...host.peers.values()].every(p=>p.verified&&p.rtt>0));let warmMs=0;
  if(cache==='partial')for(const c of clients)c.client.cache.set(bgId,bg);
  if(cache==='mixed'){clients[0].client.cache=new Map(Object.entries(media));clients[1].client.cache.set(bgId,bg);}
  if(cache==='complete'){
   const start=Date.now();await host.prewarm.set(item,media,{authorized:true});await until(()=>host.prewarm.report().status==='ready');await until(()=>clients.every(c=>!c.client.prewarm.client?.decodeJob||c.client.prewarm.client?.playerPrepared));if(host.prewarm.diagnostics)await until(()=>host.prewarm.report().participants.every(p=>['decoded','fallback'].includes(p.preparation)));warmMs=Date.now()-start;
  }
  const warmStats=[...host.prewarm.states.values()].map(e=>({bytes:e.bytes,wire:e.wire?.stats,metrics:e.metrics}));
  const preparedBefore=clients.map(c=>c.prepared),click=Date.now();let localStart;const run=await host.present(item,media,{startLocal:async()=>{localStart=Date.now();return true;}});await run.begun;await until(()=>clients.every(c=>c.plays===1));await sleep(90);
  const starts=[localStart,...clients.map(c=>c.calls.start)];rows.push({cache,players:3,assetBytes:bg.size+extra.size,prewarmMs:warmMs,clickToLastSimulatedStartMs:Math.max(...starts)-click,simulatedStartSpreadMs:Math.max(...starts)-Math.min(...starts),prerollMs:run.metrics.plannedPrerollMs??1800,foregroundBytes:host.diagnostics().peers.reduce((n,p)=>n+p.metrics.bytes,0),reusedBytes:host.diagnostics().peers.reduce((n,p)=>n+(p.metrics.reusedBytes||0),0),decoderCallsAfterCue:clients.map((c,i)=>c.prepared-preparedBefore[i]),warm:structuredClone(warmStats),participants:host.diagnostics().peers.map(p=>({metrics:p.metrics,wire:host.peers.get(clients.find(c=>c.a._identity===p.id)?.a)?.wire?.stats})),firstFrame:'unmeasured: simulated decoder/player'});
 }finally{host.close();for(const c of clients){c.client.close();c.a.open=c.b.open=false;}}
}
// Transport alternatives: codec overhead only, not evidence of binary WebRTC compatibility.
const encodeStart=performance.now(),buffer=new Uint8Array(await bg.arrayBuffer()),parts=[];for(let i=0;i<buffer.length;i+=24576)parts.push(btoa(String.fromCharCode(...buffer.subarray(i,i+24576))));const base64=parts.join(''),encodedMs=performance.now()-encodeStart,t=performance.now();JSON.stringify({base64});const jsonMs=performance.now()-t;
console.log(JSON.stringify({method:'SIMULATED: one Node process; actual LiveWire, signatures, SHA, ACK, ordered queues; 8/20/40ms one-way and 40ms decoder; three logical clients, NOT Android/PWA or physical first-frame',rows,encodingAlternative:{rawBytes:bg.size,base64Chars:base64.length,encodeMs:encodedMs,jsonMs,binaryAdopted:false,reason:'No negotiated binary protocol or cross-client evidence; retained existing transport.'}},null,2));
