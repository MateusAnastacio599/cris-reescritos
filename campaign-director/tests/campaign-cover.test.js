import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareCampaignCover} from '../dist/cinematic-campaign-cover.js';
import {validateCompositionMedia,exportCinematicImages,readCinematicBackup} from '../dist/cinematic-media.js';
import {withCinematic,duplicateCinematic,isCinematicPayload} from '../dist/cinematic-model.js';
import {checkCinematicVideo} from '../dist/cinematic-video.js';
const fetchAsset=async url=>({ok:true,arrayBuffer:async()=>readFileSync(url)});
const prepare=()=>prepareCampaignCover({fetchAsset,validate:(item,media)=>validateCompositionMedia(item,media)});
test('cover has independent editable media, bounded payload and a silent alpha rain loop',async()=>{
 const {item,media}=await prepare();assert.ok(isCinematicPayload(media,item));
 assert.ok(Object.values(media).reduce((sum,b)=>sum+b.size,0)<1024*1024);
 assert.equal(item.ending,'loop');assert.equal(item.layers.length,3);
 assert.equal(item.camera.shake,0);assert.ok(item.camera.to.zoom<=1.015);
 const original=Buffer.from(readFileSync(new URL('../dist/assets/campaign-cover/reescritos.webp.b64',import.meta.url),'utf8').trim(),'base64');
 assert.deepEqual(Buffer.from(await media[item.imageId].arrayBuffer()),original);
 const rain=item.layers.find(l=>l.video),metadata=await checkCinematicVideo(media[rain.video.mediaId]);
 assert.equal(metadata.seconds,4);assert.equal(metadata.width,960);assert.equal(metadata.height,540);
 assert.equal(media[rain.imageId].type,'image/png');assert.equal(rain.video.transparent,true);
});
test('save, duplicate, edit and full backup retain media and isolate future versions',async()=>{
 const {item,media}=await prepare(),scene={title:'Pré-sessão',markdown:'Roteiro preservado',cues:[]};
 scene.cinematic=withCinematic(scene,item);const copy=duplicateCinematic(scene,item.id);
 copy.layers[0].visible=false;copy.layers[1].opacity=.05;copy.lighting.spots[0].enabled=false;
 scene.cinematic=withCinematic(scene,copy);assert.equal(item.layers[0].visible,true);assert.equal(item.lighting.spots[0].enabled,true);
 assert.equal(copy.imageId,item.imageId);assert.equal(scene.cues.length,0);assert.equal(scene.markdown,'Roteiro preservado');
 const state={campaigns:[{pages:[{scenes:[scene]}]}]},repo={get:async id=>media[id]};
 const backup=await exportCinematicImages(state,repo);const restored=await readCinematicBackup(state,backup,{get:async()=>null});
 assert.equal(restored.length,Object.keys(media).length);assert.equal(scene.cinematic.items.length,2);
});
test('asset failure and corrupt media reject before applying a draft',async()=>{
 await assert.rejects(prepareCampaignCover({fetchAsset:async()=>({ok:false})}),/carregar/);
 await assert.rejects(prepareCampaignCover({fetchAsset:async()=>({ok:true,arrayBuffer:async()=>new Uint8Array([0])})}),/formato|WebM/);
});
