import test from 'node:test';
import assert from 'node:assert/strict';
import {checkCinematicVideo} from '../dist/cinematic-video.js';
// Container-only fixtures exercise untrusted metadata, not video decoding.
const concat=(...xs)=>Buffer.concat(xs.map(x=>Buffer.from(x)));
function size(n){for(let length=1;length<=8;length++)if(n<2**(7*length)-1){const out=Buffer.alloc(length);let value=BigInt(n)|(1n<<BigInt(7*length));for(let i=length-1;i>=0;i--){out[i]=Number(value&255n);value>>=8n;}return out;}throw Error('size');}
const tag=(hex,content)=>concat(Buffer.from(hex,'hex'),size(content.length),content);
const uint=n=>{let hex=n.toString(16);if(hex.length%2)hex='0'+hex;return Buffer.from(hex,'hex');};
const u=(hex,n)=>tag(hex,uint(n));
function movie({fps=24,seconds=5,defaultDuration=false,alpha=true,audio=false,times,laced=false,track=1,groups=false,missingClusterTime=false,clusterOffset=0}={}){
 const duration=Buffer.alloc(8);duration.writeDoubleBE(seconds*1000);
 const frames=times??Array.from({length:Math.ceil(seconds*fps)},(_,i)=>Math.round(i*1000/fps));
 const blocks=frames.map(time=>{const header=Buffer.alloc(4);header[0]=0x80|track;header.writeInt16BE(time-clusterOffset,1);header[3]=laced?2:0;const block=tag(groups?'a1':'a3',concat(header,[0]));return groups?tag('a0',block):block;});
 const video=tag('ae',concat(u('d7',1),u('83',1),tag('86',Buffer.from('V_VP9')),tag('e0',concat(u('b0',1280),u('ba',720),...(alpha?[u('53c0',1)]:[]))),...(defaultDuration?[u('23e383',Math.round(1e9/fps))]:[])));
 const info=tag('1549a966',concat(u('2ad7b1',1000000),tag('4489',duration)));
 const tracks=tag('1654ae6b',concat(video,...(audio?[tag('ae',concat(u('d7',2),u('83',2),tag('86',Buffer.from('A_OPUS'))))]:[])));
 const cluster=tag('1f43b675',concat(...(missingClusterTime?[]:[u('e7',clusterOffset)]),...blocks));
 return new Blob([tag('1a45dfa3',tag('4282',Buffer.from('webm'))),tag('18538067',concat(info,tracks,cluster))],{type:'video/webm'});
}
test('optional DefaultDuration: 24 fps alpha WebM is validated from SimpleBlock timestamps',async()=>{const result=await checkCinematicVideo(movie());assert.equal(result.width,1280);assert.equal(result.height,720);assert.equal(result.seconds,5);assert.equal(result.alpha,true);assert.ok(Math.abs(result.fps-24)<.02);});
test('BlockGroup timestamps work and quantized 30 fps remains within the same cap',async()=>{for(const groups of [false,true]){const result=await checkCinematicVideo(movie({fps:30,groups}));assert.ok(result.fps<=30);}});
test('DefaultDuration path stays compatible',async()=>{const result=await checkCinematicVideo(movie({defaultDuration:true}));assert.ok(Math.abs(result.fps-24)<.001);});
test('missing DefaultDuration never bypasses rate, duration, alpha or no-audio limits',async()=>{for(const options of [{fps:60},{seconds:13},{alpha:false},{audio:true}])await assert.rejects(checkCinematicVideo(movie(options)));});
test('duplicate, negative, out-of-duration, unassigned and unmeasurable timestamps fail closed',async()=>{for(const options of [{times:[0,0,42]},{times:[-42,0,42]},{times:[0,42,6000]},{times:[0]},{track:2},{laced:true},{missingClusterTime:true}])await assert.rejects(checkCinematicVideo(movie(options)));});
test('a burst cannot hide behind a low average rate or long declared duration',async()=>{await assert.rejects(checkCinematicVideo(movie({times:[0,1000,1001,3000]})),/timestamps|30 fps/);});
test('truncated block containers are rejected instead of guessing their rate',async()=>{const bytes=new Uint8Array(await movie().arrayBuffer());await assert.rejects(checkCinematicVideo(new Blob([bytes.slice(0,-2)],{type:'video/webm'})),/incompleto/);});

test('signed block timestamps are relative to the cluster rather than absolute negatives',async()=>{const result=await checkCinematicVideo(movie({clusterOffset:1000,groups:true}));assert.ok(Math.abs(result.fps-24)<.02);});
