import {imageKey,validateCompositionMedia} from './cinematic-media.js?v=directorcinematic02-webm01';
import {isCinematic,checkCinematicImage} from './cinematic-model.js?v=directorcinematic02';

// An ordinary Studio draft: all media becomes hashed local content on Save.
// No campaign/scene IDs, cloud writes, cues or session side effects.
const assets={
 rain:['./assets/campaign-cover/rain.png.b64','image/png'],
 rainVideo:['./assets/campaign-cover/rain.webm.b64','video/webm'],
 fog:['./assets/cinematic/fog.png','image/png'],
 reflections:['./assets/campaign-cover/reflections.png.b64','image/png'],
};
export async function prepareAtmosphericComposition(image,{fetchAsset=url=>fetch(url),key=imageKey,validate=validateCompositionMedia}={}){
 // Resolve a user-selected background before loading any generic effects. Never fetch artwork.
 await checkCinematicImage(image);
 const background={name:'background',blob:image,id:await key(image)};
 const entries=await Promise.all(Object.entries(assets).map(async([name,[path,type]])=>{
  const response=await fetchAsset(new URL(path,import.meta.url));
  if(!response.ok)throw Error('Não foi possível carregar os efeitos. Tente novamente.');
  let bytes=await response.arrayBuffer();
  // Text-packaged assets retain exact source bytes and work with text-only repository transports.
  if(path.endsWith('.b64'))try{bytes=Uint8Array.from(atob(new TextDecoder().decode(bytes).trim()),c=>c.charCodeAt(0));}catch{throw Error('Overlay em formato inválido.');}
  const filename=path.split('/').at(-1).replace(/\.b64$/,'');
  const blob=globalThis.File?new File([bytes],filename,{type}):new Blob([bytes],{type});
  return {name,blob,id:await key(blob)};
 }));
 entries.unshift(background);
 const ids=Object.fromEntries(entries.map(e=>[e.name,e.id]));
 const effect=(type,options)=>({id:crypto.randomUUID(),type,enabled:true,start:0,duration:12,repeat:true,easing:'ease-in-out',...options});
 const layer=(name,imageId,options={})=>({id:crypto.randomUUID(),name,imageId,x:.5,y:.5,scale:1,parallax:0,visible:true,opacity:1,...options});
 const item={id:crypto.randomUUID(),name:'Composição atmosférica',imageId:ids.background,
  motion:'custom',seconds:24,sceneDuration:24,intensity:0,ending:'loop',hold:0,fadeIn:.8,fadeOut:.8,
  camera:{from:{x:.5,y:.5,zoom:1},to:{x:.5,y:.5,zoom:1.012},easing:'ease-in-out',shake:0},
  layers:[
   layer('Névoa · leve',ids.fog,{y:.65,scale:1.25,opacity:.09,effects:[effect('sway',{x:.012,y:.003,duration:24})]}),
   layer('Reflexos · dourado discreto',ids.reflections,{opacity:.18,effects:[effect('pulse',{amount:0,frequency:.1,opacity:.75})]}),
   layer('Chuva · fina',ids.rain,{opacity:.22,video:{mediaId:ids.rainVideo,enabled:true,loop:true,rate:1,delay:0,end:'fallback',transparent:true}}),
  ],
  lighting:{enabled:true,color:'#ebc679',intensity:.008,darkness:0,vignette:.035,spots:[
   {id:crypto.randomUUID(),enabled:true,x:.13,y:.2,color:'#ffce78',intensity:.035,radius:.09,softness:1,pulse:.008,seconds:12},
  ]},
 };
 if(!isCinematic(item))throw Error('Configuração atmosférica inválida.');
 const media=Object.fromEntries(entries.map(e=>[e.id,e.blob]));
 await validate(item,media,{decode:true});
 return {item,media};
}
