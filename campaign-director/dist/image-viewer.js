import {validateScriptImage} from './script-media.js?v=documentpolish01';
export class ScriptImageViewer{
 constructor(images){this.images=images;this.serial=0;this.unbind=[];}
 bind(root){
  const show=event=>{const target=event.target.closest?.('[data-image-view]');if(!target||!root.contains(target))return;
   if(event.type==='keydown'&&!['Enter',' '].includes(event.key))return;
   event.preventDefault();event.stopPropagation();
   const gallery=target.closest('[data-gallery-view]');
   const candidates=gallery?[...gallery.querySelectorAll('[data-image-view]')].filter(node=>node.closest('[data-gallery-view]')===gallery):[target];
   const entries=candidates.map(node=>({id:node.dataset.imageView,alt:node.querySelector('img')?.alt||node.getAttribute('aria-label')||'Imagem'}));
   void this.open(entries,Math.max(0,candidates.indexOf(target)),target);
  };
  root.addEventListener('click',show,true);root.addEventListener('keydown',show,true);this.unbind.push(()=>{root.removeEventListener('click',show,true);root.removeEventListener('keydown',show,true);});
 }
 async open(entries,index=0,previous=document.activeElement){
  this.close(false);this.entries=entries;this.index=index;this.previous=previous;
  const dialog=document.createElement('dialog');this.dialog=dialog;dialog.className='script-image-viewer';dialog.dataset.single=String(entries.length<2);dialog.setAttribute('aria-label','Visualização ampliada da imagem');
  dialog.innerHTML='<div class="image-view-surface"><header><span data-image-count></span><button type="button" data-image-close aria-label="Fechar imagem ampliada">×</button></header><div class="image-view-content"><button type="button" data-image-prev aria-label="Imagem anterior">‹</button><img alt=""><button type="button" data-image-next aria-label="Próxima imagem">›</button></div><p data-image-status role="status"></p></div>';
  document.body.append(dialog);dialog.querySelector('[data-image-close]').onclick=()=>this.close();dialog.onclick=e=>{if(e.target===dialog)this.close();};
  dialog.addEventListener('cancel',e=>{e.preventDefault();this.close();});
  dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();this.close();}else if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();void this.navigate(e.key==='ArrowLeft'?-1:1);}else if(e.key==='Tab'){const buttons=[...dialog.querySelectorAll('button:not(:disabled)')],at=buttons.indexOf(document.activeElement);if(e.shiftKey&&at<=0||!e.shiftKey&&at===buttons.length-1){e.preventDefault();buttons[e.shiftKey?buttons.length-1:0]?.focus();}}});
  dialog.querySelector('[data-image-prev]').onclick=()=>void this.navigate(-1);dialog.querySelector('[data-image-next]').onclick=()=>void this.navigate(1);
  if(typeof dialog.showModal==='function')dialog.showModal();else dialog.open=true;dialog.querySelector('[data-image-close]').focus();await this.load();
 }
 async navigate(delta){if(this.index+delta<0||this.index+delta>=this.entries.length)return;this.index+=delta;await this.load();}
 async load(){
  const dialog=this.dialog,serial=++this.serial;if(!dialog)return;const item=this.entries[this.index],img=dialog.querySelector('img');img.hidden=true;
  dialog.querySelector('[data-image-count]').textContent=`${this.index+1} / ${this.entries.length}`;
  dialog.querySelector('[data-image-prev]').disabled=this.index===0;dialog.querySelector('[data-image-next]').disabled=this.index===this.entries.length-1;
  dialog.querySelector('[data-image-prev]').hidden=dialog.querySelector('[data-image-next]').hidden=this.entries.length<2;
  const status=dialog.querySelector('[data-image-status]');status.textContent='Carregando imagem…';
  try{const blob=await this.images.get(item.id);await validateScriptImage(blob,item.id);if(this.dialog!==dialog||serial!==this.serial)return;
   if(this.url)URL.revokeObjectURL(this.url);this.url=URL.createObjectURL(blob);img.src=this.url;img.alt=item.alt;img.hidden=false;status.textContent=item.alt;
  }catch{if(this.dialog===dialog&&serial===this.serial)status.textContent='Imagem indisponível neste dispositivo. Anexe o arquivo novamente.';}
 }
 close(restore=true){this.serial++;if(this.url)URL.revokeObjectURL(this.url);this.url=null;const dialog=this.dialog;this.dialog=null;if(dialog){if(dialog.open&&typeof dialog.close==='function')dialog.close();dialog.remove();}if(restore&&this.previous?.isConnected)this.previous.focus({preventScroll:true});}
 destroy(){this.close(false);for(const unbind of this.unbind)unbind();this.unbind=[];}
}
