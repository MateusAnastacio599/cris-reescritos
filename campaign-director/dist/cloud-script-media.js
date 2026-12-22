import {cinematicImages} from './cinematic-media.js?v=directorcinematic02-webm01';
import {scriptMediaReferences,validateScriptImage} from './script-media.js?v=richsceneblocks01';
import {uploadCloudMedia} from './cloud-media-upload.js';

// Uses the existing private Director namespace and immutable content-addressed blobs.
export class CloudScriptMedia{
 constructor(images=cinematicImages){this.images=images;}
 descriptor(id,blob,binding){return {bucket:'cris-images',path:`${binding.campaignId}/director-private/${binding.ownerId}/${id}`,sha256:id.slice(6),bytes:blob.size,type:blob.type};}
 async save(client,state,binding,progress=()=>{}){
  const manifest={};
  for(const [id,name] of scriptMediaReferences(state)){
   const blob=await this.images.get(id);if(!blob)throw Error('Imagem do roteiro ausente: '+name);
   await validateScriptImage(blob,id);const file=this.descriptor(id,blob,binding),bucket=client.storage.from(file.bucket);
   progress('Conferindo imagem do roteiro · '+name);let r=await bucket.download(file.path);
   if(r.error){const code=Number(r.error.statusCode||r.error.status);if(code!==404&&!(code===400&&/not.found|not_found|missing/i.test(r.error.message||'')))throw r.error;
    await uploadCloudMedia(client,file,blob,progress);r=await bucket.download(file.path);
   }
   if(r.error)throw r.error;await validateScriptImage(r.data,id);
   if(r.data.size!==blob.size||r.data.type!==blob.type)throw Error('A imagem salva na nuvem diverge do arquivo local.');
   manifest[id]=file;
  }
  return manifest;
 }
 async load(client,state,row,progress=()=>{}){
  const staged=[];
  for(const [id,name] of scriptMediaReferences(state)){
   const file=row.media?.scripts?.[id],expected=`${row.campaign_id}/director-private/${row.owner_id}/${id}`;
   if(!file||file.bucket!=='cris-images'||file.path!==expected||file.sha256!==id.slice(6))throw Error('Referência privada de imagem do roteiro inválida: '+name);
   const cached=await this.images.get(id);if(cached){await validateScriptImage(cached,id);if(cached.size!==file.bytes||cached.type!==file.type)throw Error('Imagem local divergente: '+name);continue;}
   progress('Baixando imagem do roteiro · '+name);const r=await client.storage.from(file.bucket).download(file.path);if(r.error)throw r.error;
   if(r.data.size!==file.bytes||r.data.type!==file.type)throw Error('Imagem incompleta na nuvem: '+name);
   await validateScriptImage(r.data,id);staged.push([id,r.data]);
  }
  return staged;
 }
}
