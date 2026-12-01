// Actual board full/ops/transient path, simulated three ordered DataChannels (no image decoder).
import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
const root=process.env.PERF_ROOT?resolve(process.env.PERF_ROOT):resolve(import.meta.dirname,'../..');
const {LiveWire}=await import(pathToFileURL(resolve(root,'integration-main/quadro/board-live.js')));
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const results=[];
for(const window of [1,4]){
 const rows=[];await Promise.all([8,20,40].map(async(oneWay,i)=>{
  let a,b,received,receivedCursor,decode='not measured';const started=performance.now(),limits={scope:'board',session:'s'+i,priority:true,sendWindow:window,fail:e=>{throw e;}};
  a=new LiveWire({...limits,connection:{open:true,send:m=>setTimeout(()=>b.handle(structuredClone(m)),oneWay)},receive:()=>{}});
  b=new LiveWire({...limits,connection:{open:true,send:m=>setTimeout(()=>a.handle(structuredClone(m)),oneWay)},receive:m=>{if(m.t==='full')received=performance.now();if(m.t==='cur'&&!receivedCursor)receivedCursor=performance.now();}});
  const image='data:image/png;base64,'+'A'.repeat(512*1024),full=a.send({t:'full',items:[{id:'pin',imgId:'i'}],imgs:{i:image}});await delay(5);const cursorSent=performance.now();await a.send({t:'cur',from:'p',x:1,y:2});await full;await delay(oneWay*2+10);
  const bytes=a.stats.bytes;await a.send({t:'ops',up:[{id:'pin',x:2}],imgs:{i:image}});rows.push({oneWayMs:oneWay,fullAppliedMs:received-started,cursorWaitMs:receivedCursor-cursorSent,initialApplicationChars:bytes,updateApplicationChars:a.stats.bytes-bytes,assetBytesEstimate:512*1024*3/4,stats:{...a.stats},decode});a.close();b.close();
 }));results.push({sendWindow:window,players:3,results:rows.sort((a,b)=>a.oneWayMs-b.oneWayMs)});
}
console.log(JSON.stringify({method:'SIMULATED ordered links, actual board full/image reuse/cursor/ACK; generated data URL payload, no browser decode',results},null,2));
