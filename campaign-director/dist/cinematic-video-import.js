import {checkCinematicVideo,supportsTransparentVideo} from './cinematic-video.js?v=directorcinematic02-webm01';
// Import-time extraction only. The shared renderer and persisted schema stay intact.
const aborted=()=>new DOMException('Preparação cancelada.','AbortError');
function stage(signal,timeout,setup){
 return new Promise((resolve,reject)=>{
  let dispose=()=>{},done=false;
  const finish=(error,value)=>{if(done)return;done=true;clearTimeout(timer);signal?.removeEventListener('abort',cancel);dispose();error?reject(error):resolve(value);};
  const cancel=()=>finish(aborted()),timer=setTimeout(()=>finish(Error('O vídeo demorou para preparar a imagem alternativa.')),timeout);
  signal?.addEventListener('abort',cancel,{once:true});
  if(signal?.aborted){cancel();return;}
  try{dispose=setup(value=>finish(null,value),error=>finish(error))??dispose;if(done)dispose();}catch(error){finish(error);}
 });
}
function mediaEvent(video,event,action,signal,timeout){return stage(signal,timeout,(ok,bad)=>{
 const failed=()=>bad(Error('Não foi possível decodificar o WebM para gerar o PNG.'));
 video.addEventListener(event,ok,{once:true});video.addEventListener('error',failed,{once:true});
 try{action();}catch(error){video.removeEventListener(event,ok);video.removeEventListener('error',failed);throw error;}
 return ()=>{video.removeEventListener(event,ok);video.removeEventListener('error',failed);};
});}
export async function generateVideoFallback(file,{document=globalThis.document,seconds,signal,timeout=7000,probe=supportsTransparentVideo}={}){
 const metadata=await checkCinematicVideo(file,{extension:true});
 if(signal?.aborted)throw aborted();
 if(!await probe(document))throw Error('Este navegador não permite extrair o PNG com transparência. Use um navegador compatível ou anexe o WebM mantendo um PNG manual.');
 if(signal?.aborted)throw aborted();
 const time=seconds??Math.min(.5,metadata.seconds/2);
 if(!Number.isFinite(time)||time<0||time>=metadata.seconds)throw Error('Escolha um instante dentro da duração do vídeo.');
 const video=document.createElement('video'),canvas=document.createElement('canvas'),url=URL.createObjectURL(file);
 video.muted=true;video.playsInline=true;video.preload='auto';
 try{
  await mediaEvent(video,'loadeddata',()=>{video.src=url;video.load();},signal,timeout);
  if(video.videoWidth!==metadata.width||video.videoHeight!==metadata.height||!Number.isFinite(video.duration)||Math.abs(video.duration-metadata.seconds)>.15)throw Error('As dimensões ou a duração decodificadas não correspondem ao WebM.');
  if(Math.abs(video.currentTime-time)>.001)await mediaEvent(video,'seeked',()=>{video.currentTime=time;},signal,timeout);
  if(signal?.aborted)throw aborted();
  canvas.width=metadata.width;canvas.height=metadata.height;
  const context=canvas.getContext('2d',{alpha:true});if(!context)throw Error('Não foi possível preparar a imagem alternativa.');
  context.drawImage(video,0,0,canvas.width,canvas.height);
  const png=await stage(signal,timeout,(ok,bad)=>{canvas.toBlob(blob=>blob?.type==='image/png'&&blob.size?ok(blob):bad(Error('Não foi possível gerar o PNG do vídeo.')),'image/png');});
  const name=(typeof file.name==='string'?file.name.split(/[\\/]/).at(-1).replace(/\.webm$/i,''):'Vídeo').replace(/[\x00-\x1f]/g,'').slice(0,120);
  return {blob:new File([png],name+' · fallback.png',{type:'image/png'}),metadata,seconds:time};
 }finally{video.pause();video.removeAttribute('src');video.load();URL.revokeObjectURL(url);canvas.width=0;canvas.height=0;}
}
