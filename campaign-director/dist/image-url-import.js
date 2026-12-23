import {publicImageURL} from './image-url-policy.js?v=documentpolish01';
import {validateScriptImage} from './script-media.js?v=documentpolish01';
const MAX_BYTES=8*1024*1024;
export async function importImageURL(value,{fetcher=globalThis.fetch,signal}={}){
 const url=publicImageURL(value),controller=new AbortController();
 const abort=()=>controller.abort();if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});
 const timeout=setTimeout(abort,15000);let reader;
 try{
  const response=await fetcher(url.href,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:controller.signal});
  if(response.redirected)throw Error('Use um link direto de imagem, sem redirecionamento.');
  if(!response.ok)throw Error('A imagem não está disponível neste endereço.');
  const type=(response.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
  if(!['image/png','image/jpeg','image/webp'].includes(type))throw Error('O link deve apontar diretamente para uma imagem PNG, JPG ou WebP.');
  if(Number(response.headers.get('content-length'))>MAX_BYTES)throw Error('A imagem excede o limite de 8 MB.');
  let blob;
  if(response.body?.getReader){
   reader=response.body.getReader();const chunks=[];let size=0;
   while(true){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;
    if(size>MAX_BYTES){await reader.cancel();throw Error('A imagem excede o limite de 8 MB.');}chunks.push(part.value);
   }
   blob=new Blob(chunks,{type});
  }else blob=await response.blob();
  if(controller.signal.aborted)throw new DOMException('Cancelado','AbortError');
  if(blob.size>MAX_BYTES)throw Error('A imagem excede o limite de 8 MB.');
  if(blob.type!==type)blob=new Blob([blob],{type});
  await validateScriptImage(blob);return {blob,sourceUrl:url.href};
 }catch(error){
  if(error.name==='AbortError')throw Error(signal?.aborted?'Importação cancelada.':'O endereço demorou a responder. Tente novamente.');
  if(error instanceof TypeError)throw Error('Não foi possível importar. O site pode bloquear acesso externo (CORS) ou redirecionar o link. Use um link direto permitido ou envie o arquivo.');
  throw error;
 }finally{clearTimeout(timeout);signal?.removeEventListener('abort',abort);reader?.releaseLock();}
}
