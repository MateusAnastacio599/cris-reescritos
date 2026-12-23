import {importImageURL} from './image-url-import.js?v=documentpolish01';
let activePicker;
export function openImagePicker({multiple=false,initialUrl='',onFiles,onURL,fetcher}={}){
 activePicker?.close();const previous=document.activeElement,dialog=document.createElement('dialog');dialog.className='script-image-picker';dialog.setAttribute('aria-label','Adicionar ou substituir imagem');
 dialog.innerHTML=`<header><strong>Imagem</strong><button type="button" data-close aria-label="Fechar seleção de imagem">×</button></header><div class="image-source-tabs" role="tablist" aria-label="Origem da imagem"><button type="button" role="tab" aria-selected="true" data-tab="file">Enviar arquivo</button><button type="button" role="tab" aria-selected="false" data-tab="url">Inserir por URL</button></div><section data-panel="file" role="tabpanel"><label class="image-file-label">Escolher ${multiple?'imagens':'imagem'}<input type="file" accept="image/png,image/jpeg,image/webp"${multiple?' multiple':''}></label><p>PNG, JPG ou WebP · até 8 MB por imagem.</p></section><section data-panel="url" role="tabpanel" hidden><label>URL da imagem<input type="url" placeholder="https://…" autocomplete="off" aria-label="URL da imagem"></label><button type="button" data-preview>Ver prévia</button><div class="image-url-preview" hidden><img alt="Prévia da imagem selecionada"><button type="button" data-confirm>Usar esta imagem</button></div><p>Será importada uma cópia para o armazenamento do CRIS.</p></section><p role="status" data-status></p><footer><button type="button" data-cancel>Cancelar</button></footer>`;
 dialog.querySelector('input[type=url]').value=initialUrl;
 let closed=false,pending=null,preview=null,previewURL=null,generation=0,busy=false;
 const revoke=()=>{if(previewURL)URL.revokeObjectURL(previewURL);previewURL=null;preview=null;dialog.querySelector('.image-url-preview').hidden=true;};
 const close=()=>{if(closed)return;closed=true;generation++;pending?.abort();revoke();if(dialog.open&&typeof dialog.close==='function')dialog.close();dialog.remove();if(activePicker?.dialog===dialog)activePicker=null;if(previous?.isConnected)previous.focus({preventScroll:true});};
 const status=text=>dialog.querySelector('[data-status]').textContent=text;
 const controller={dialog,close};activePicker=controller;document.body.append(dialog);
 dialog.querySelector('[data-close]').onclick=dialog.querySelector('[data-cancel]').onclick=close;
 dialog.addEventListener('cancel',e=>{e.preventDefault();close();});dialog.onclick=e=>{if(e.target===dialog)close();};
 dialog.querySelectorAll('[data-tab]').forEach(tab=>tab.onclick=()=>{for(const item of dialog.querySelectorAll('[data-tab]'))item.setAttribute('aria-selected',String(item===tab));for(const panel of dialog.querySelectorAll('[data-panel]'))panel.hidden=panel.dataset.panel!==tab.dataset.tab;dialog.querySelector(tab.dataset.tab==='url'?'input[type=url]':'input[type=file]').focus();});
 dialog.querySelector('.image-source-tabs').onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const tabs=[...dialog.querySelectorAll('[data-tab]')],at=tabs.indexOf(document.activeElement),next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(at+(e.key==='ArrowLeft'?-1:1)+tabs.length)%tabs.length;tabs[next].click();tabs[next].focus();};
 dialog.querySelector('input[type=url]').oninput=()=>{generation++;pending?.abort();revoke();status('');};
 dialog.querySelector('input[type=file]').onchange=async e=>{if(busy)return;busy=true;status('Guardando imagem…');try{if(await onFiles([...e.target.files],{isCurrent:()=>!closed}))close();else status('Não foi possível guardar. Confira o arquivo e tente novamente.');}catch(error){status(error.message);}finally{busy=false;}};
 dialog.querySelector('[data-preview]').onclick=async()=>{
  if(busy)return;pending?.abort();pending=new AbortController();const serial=++generation;revoke();status('Carregando prévia…');
  try{const result=await importImageURL(dialog.querySelector('input[type=url]').value,{fetcher,signal:pending.signal});if(closed||serial!==generation)return;preview=result;previewURL=URL.createObjectURL(result.blob);dialog.querySelector('.image-url-preview img').src=previewURL;dialog.querySelector('.image-url-preview').hidden=false;status('Confira a imagem antes de confirmar.');}
  catch(error){if(!closed&&serial===generation)status(error.message);}
 };
 dialog.querySelector('[data-confirm]').onclick=async()=>{if(!preview||busy)return;busy=true;status('Guardando imagem…');try{await onURL({...preview,isCurrent:()=>!closed});close();}catch(error){status(error.message);}finally{busy=false;}};
 if(typeof dialog.showModal==='function')dialog.showModal();else dialog.open=true;
 dialog.querySelector('[data-tab=file]').focus();return controller;
}
