// Explicit export only: never mutates media, campaign references or the original Blob.
export const IMAGE_VARIANTS=Object.freeze({screen:{width:1920,quality:.9},light:{width:1280,quality:.8}});
export async function exportImageVariant(image,profile,{decode=globalThis.createImageBitmap,canvas=()=>document.createElement('canvas')}={}){
 const choice=IMAGE_VARIANTS[profile];if(!choice)throw Error('Escolha a qualidade da cópia.');
 const bitmap=await decode(image);
 try{if(!bitmap.width||bitmap.width*bitmap.height>40000000)throw Error('Imagem acima do limite de pixels.');
  const ratio=Math.min(1,choice.width/Math.max(bitmap.width,bitmap.height)),target=canvas();target.width=Math.max(1,Math.round(bitmap.width*ratio));target.height=Math.max(1,Math.round(bitmap.height*ratio));
  target.getContext('2d').drawImage(bitmap,0,0,target.width,target.height);
  const blob=await new Promise((resolve,reject)=>target.toBlob(blob=>blob?.type==='image/webp'?resolve(blob):reject(Error('WebP indisponível neste navegador.')),'image/webp',choice.quality));
  return {blob,width:target.width,height:target.height,quality:choice.quality,originalBytes:image.size,variantBytes:blob.size};
 }finally{bitmap.close();}
}
