import {imageKey} from './cinematic-media.js?v=directorcinematic02-webm01';
// Original File/Blob only: no recompression, persistent import, campaign mutation or bundled asset.
export async function sessionTestItem(blob){
 if(!(blob instanceof Blob)||!['image/png','image/jpeg','image/webp'].includes(blob.type))throw Error('Escolha PNG, JPG ou WebP para o teste.');
 const imageId=await imageKey(blob);
 return {id:'session-device-test',imageId,name:'Teste de aparelhos',motion:'living',intensity:0,seconds:12,ending:'loop',hold:0,fadeIn:0,fadeOut:0};
}
