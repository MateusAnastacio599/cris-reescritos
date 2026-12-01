import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {prepareAtmosphericComposition} from '../dist/cinematic-campaign-cover.js';
import {imageKey,validateCompositionMedia,exportCinematicImages,readCinematicBackup} from '../dist/cinematic-media.js';
import {withCinematic,duplicateCinematic,isCinematicPayload} from '../dist/cinematic-model.js';
import {checkCinematicVideo} from '../dist/cinematic-video.js';
const fixture=name=>new Blob([readFileSync(new URL('./fixtures/'+name,import.meta.url))],{type:'image/png'});
const fetchAsset=async url=>({ok:true,arrayBuffer:async()=>readFileSync(url)});
const options={fetchAsset,validate:(item,media)=>validateCompositionMedia(item,media)};
const prepare=()=>prepareAtmosphericComposition(fixture('cinematic-theater/palco.png'),options);
test('user image bytes remain unchanged and only generic overlays are fetched',async()=>{
 for(const file of ['cinematic-theater/palco.png','cinematic-studio/iris.png']){
  const image=fixture(file),requests=[];
  const {item,media}=await prepareAtmosphericComposition(image,{...options,fetchAsset:async url=>{requests.push(url.pathname);return fetchAsset(url);}});
  assert.equal(item.imageId,await imageKey(image));assert.equal(media[item.imageId],image);
  assert.equal(requests.length,4);assert.ok(requests.every(p=>/\/(rain\.(png|webm)\.b64|fog\.png|reflections\.png\.b64)$/.test(p)));
  assert.equal(item.name,'Composição atmosférica');assert.equal(item.layers.length,3);
 }
});
test('preset has bounded editable effects, no camera shake and silent alpha rain with PNG fallback',async()=>{
 const {item,media}=await prepare();assert.ok(isCinematicPayload(media,item));
 assert.ok(Object.entries(media).filter(([id])=>id!==item.imageId).reduce((sum,[,b])=>sum+b.size,0)<350*1024);
 assert.equal(item.ending,'loop');assert.equal(item.camera.shake,0);assert.ok(item.camera.to.zoom<=1.015);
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
test('missing or invalid user image rejects before loading overlays',async()=>{
 let requests=0;const opts={...options,fetchAsset:async()=>{requests++;throw Error('must not fetch');}};
 for(const image of [undefined,new Blob(['private'],{type:'image/png'}),new Blob(['text'],{type:'text/plain'})])await assert.rejects(prepareAtmosphericComposition(image,opts),/imagem|formato/i);
 assert.equal(requests,0);
});
test('failed or corrupt overlays and rejected composition never modify the chosen image',async()=>{
 const image=fixture('cinematic-studio/iris.png'),before=await imageKey(image);
 await assert.rejects(prepareAtmosphericComposition(image,{...options,fetchAsset:async()=>({ok:false})}),/carregar/);
 await assert.rejects(prepareAtmosphericComposition(image,{...options,fetchAsset:async()=>({ok:true,arrayBuffer:async()=>new Uint8Array([0])})}),/formato|WebM/);
 await assert.rejects(prepareAtmosphericComposition(image,{...options,validate:async()=>{throw Error('composition-budget');}}),/composition-budget/);
 assert.equal(await imageKey(image),before);
});
test('bundled preset has only generic technical media and no embedded campaign artwork',()=>{
 assert.deepEqual(readdirSync(new URL('../dist/assets/campaign-cover/',import.meta.url)).sort(),['rain.png.b64','rain.webm.b64','reflections.png.b64']);
 const source=readFileSync(new URL('../dist/cinematic-campaign-cover.js',import.meta.url),'utf8');
 assert.doesNotMatch(source,/reescritos|data:image|library-read|upload\//i);
});
