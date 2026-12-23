import {isSceneBlock} from './scene-blocks-model.js?v=carddetails01';
import {parseBlocks} from './markdown.js?v=carddetails01';
import {walkBlocks} from './editor-tree.js?v=documentpolish01';
import {cinematicImages,imageKey,cinematicDimensions} from './cinematic-media.js?v=directorcinematic02-webm01';

export function requiredWorkspaceVersion(state){
 let version=Math.max(3,Number(state.schemaVersion)||3);
 const modern=new Set(['gray','brown','orange','pink']);
 for(const c of state.campaigns??[])for(const p of c.pages??[])for(const scene of p.scenes??[]){
  if(scene.markdown?.includes('<!--cris:u-->'))version=Math.max(version,4);
  walkBlocks(parseBlocks(scene.markdown),b=>{
   if(isSceneBlock(b))version=Math.max(version,4);
   if(b.type==='character'&&Object.hasOwn(b,'portrayal')||b.type==='interest'&&Object.hasOwn(b,'icon'))version=Math.max(version,6);
   if(b.type==='group'||Object.hasOwn(b,'sourceUrl')||modern.has(b.background)||b.columns?.some(col=>modern.has(col.background))||typeof b.text==='string'&&/<!--cris:color:(?:gray|brown|orange|pink):|<!--cris:color:[a-z]+:(?:gray|brown|orange|pink)-->/g.test(b.text))version=Math.max(version,5);
  });
 }
 return version;
}
export function requiresRichWorkspace(state){return requiredWorkspaceVersion(state)>3;}
export function scriptMediaReferences(state){
 const refs=new Map();
 for(const c of state.campaigns??[])for(const p of c.pages??[])for(const scene of p.scenes??[]){
  walkBlocks(parseBlocks(scene.markdown),(b)=>{if(['image','character','interest'].includes(b.type)&&b.imageId)refs.set(b.imageId,b.title||b.alt||b.caption||scene.title);});
 }
 return refs;
}
export async function validateScriptImage(blob,id){
 if(!blob||!['image/png','image/jpeg','image/webp'].includes(blob.type))throw Error('Use uma imagem PNG, JPG ou WebP.');
 const key=await imageKey(blob);if(id&&key!==id)throw Error('A imagem do roteiro não corresponde ao arquivo salvo.');
 await cinematicDimensions(blob);return key;
}
export async function storeScriptImage(blob,images=cinematicImages){
 const id=await validateScriptImage(blob);await images.putAll([[id,blob]]);return id;
}
export async function exportScriptImages(state,images=cinematicImages){
 const media={};let total=0;
 for(const [id,name] of scriptMediaReferences(state)){
  const blob=await images.get(id);if(!blob)throw Error('Imagem do roteiro ausente: '+name);
  await validateScriptImage(blob,id);total+=blob.size;if(total>64*1024*1024)throw Error('As imagens do roteiro excedem 64 MB. Reduza os arquivos antes do backup.');
  const bytes=new Uint8Array(await blob.arrayBuffer()),parts=[];
  for(let i=0;i<bytes.length;i+=24576)parts.push(btoa(String.fromCharCode(...bytes.subarray(i,i+24576))));
  media[id]={type:blob.type,base64:parts.join('')};
 }
 return media;
}
export async function readScriptBackup(state,media,images=cinematicImages){
 const entries=[];let total=0;
 for(const [id,name] of scriptMediaReferences(state)){
  const data=media&&Object.hasOwn(media,id)?media[id]:null;let blob;
  if(data){
   if(!['image/png','image/jpeg','image/webp'].includes(data.type)||typeof data.base64!=='string'||data.base64.length>12*1024*1024)throw Error('Imagem inválida no backup: '+name);
   blob=new Blob([Uint8Array.from(atob(data.base64),c=>c.charCodeAt(0))],{type:data.type});
  }else blob=await images.get(id);
  if(!blob)throw Error('O backup não contém a imagem de '+name+'. Exporte com as mídias.');
  await validateScriptImage(blob,id);total+=blob.size;if(total>64*1024*1024)throw Error('Imagens do roteiro acima de 64 MB no backup.');
  entries.push([id,blob]);
 }
 return entries;
}

export class ScriptImages{
 constructor(images=cinematicImages){this.images=images;this.urls=new Map();this.closed=false;}
 async hydrate(root){
  for(const img of root.querySelectorAll('[data-script-image]')){
   const id=img.dataset.scriptImage,status=img.parentElement.querySelector('[data-script-image-status]');
   try{
    let url=this.urls.get(id);
    if(!url){const blob=await this.images.get(id);if(!blob)throw Error('Imagem ausente');await validateScriptImage(blob,id);
     if(this.closed||!root.contains(img))continue;
     url=this.urls.get(id);if(!url){url=URL.createObjectURL(blob);this.urls.set(id,url);}
    }
    if(this.closed||!root.contains(img))continue;
    img.src=url;img.hidden=false;if(status)status.hidden=true;
   }catch{if(root.contains(img)&&status){status.textContent='Imagem indisponível · anexe o arquivo novamente';img.hidden=true;}}
  }
 }
 close(){this.closed=true;for(const url of this.urls.values())URL.revokeObjectURL(url);this.urls.clear();}
}
