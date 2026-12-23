import {sceneIcons,sceneIcon,sceneChevron} from './scene-icons.js?v=carddetails01';
import {openImagePicker} from './image-picker.js?v=carddetails01';
import {toggleBackgroundAttribute} from './editor-colors.js?v=documentpolish01';
import {escapeHTML as esc,blocksToMarkdown} from './markdown.js?v=carddetails01';
import {newSceneBlock,pointAvailable} from './scene-blocks-model.js?v=carddetails01';
import {scriptImageHTML} from './scene-blocks-view.js?v=carddetails01';
import {blockPath} from './editor-tree.js?v=documentpolish01';
import {storeScriptImage} from './script-media.js?v=carddetails01';

const labels={disclosure:'Recolhível',character:'Personagem',interest:'Ponto de interesse',gallery:'Galeria',image:'Imagem',group:'Grupo de informações'};
const input=(key,value,label,i)=>`<input type="text" data-scene-field="${key}" data-scene-index="${i}" value="${esc(value??'')}" aria-label="${label}" placeholder="${label}" autocomplete="off">`;
const select=(key,values,value,label,i)=>`<label>${label}<select data-scene-field="${key}" data-scene-index="${i}">${values.map(([v,text])=>`<option value="${v}"${String(v)===String(value)?' selected':''}>${text}</option>`).join('')}</select></label>`;
const textarea=(key,value,label,i)=>`<textarea rows="1" data-scene-field="${key}" data-scene-index="${i}" aria-label="${label}" placeholder="${label}">${esc(value??'')}</textarea>`;
const menuButton=i=>`<button type="button" class="scene-context-trigger" data-scene-menu="${i}" aria-label="Propriedades do bloco" title="Propriedades">⋯</button>`;
export function editableSceneBlock(b,i,open){
 const image=['image','character','interest'].includes(b.type),gallery=b.type==='gallery',group=b.type==='group';
 const preview=b.type==='interest'&&!b.imageId?`<button type="button" class="scene-interest-symbol scene-icon-trigger" data-scene-icon-menu="${i}" aria-label="Escolher ícone do ponto de interesse">${sceneIcon(b.icon)}</button>`:image?(b.imageId?`<span class="scene-portrait-preview${b.type==='image'?' scene-image-preview':''}">${scriptImageHTML(b.imageId,b.alt||b.title,esc,b.type!=='image')}</span>`:`<button type="button" class="scene-image-placeholder${b.type==='image'?' scene-placeholder-wide':''}" data-scene-upload="${i}" aria-label="Anexar ${b.type==='image'?'imagem':'retrato'}">${b.type==='image'?'＋ Imagem':'＋'}</button>`):'';
 if(b.type==='image')return `<figure class="scene-edit-image"><div class="scene-image-heading">${menuButton(i)}</div>${preview}${textarea('caption',b.caption,'Legenda (opcional)',i)}</figure>`;
 const metadata=b.type==='character'?`<div class="scene-person-meta" data-has-age="${!!b.age}" data-has-role="${!!b.role}" data-numeric-age="${/^\d+$/.test(b.age)}">${input('age',b.age,'Idade',i)}<span class="scene-age-unit">anos</span><span class="scene-meta-dot">·</span>${input('role',b.role,'Função',i)}</div>`:'';
 const description=['character','interest'].includes(b.type)?textarea('description',b.description,b.type==='character'?'Aparência (opcional)':'Descrição curta (opcional)',i)+(b.type==='character'?textarea('portrayal',b.portrayal,'Como interpretar (opcional)',i):''):'';
 return `<section class="scene-edit-container scene-${b.type}" data-rich-container="${i}" data-has-heading="${!!(b.title||b.icon)}"${gallery?' data-gallery-view':''}${toggleBackgroundAttribute(b.background)}>
   <div class="scene-edit-heading">${preview}<div class="scene-card-copy">${group&&b.icon?`<span class="scene-group-icon">${esc(b.icon)}</span>`:''}${input('title',b.title,group?'Título do grupo (opcional)':labels[b.type],i)}${metadata}${description}</div><div class="scene-heading-actions">${menuButton(i)}${!gallery&&!group?`<button type="button" class="scene-expand" data-scene-expand="${i}" aria-expanded="${open}" aria-label="${open?'Recolher':'Expandir'} ${labels[b.type]}">${sceneChevron()}</button>`:''}</div></div>
   <div class="scene-edit-body"${!gallery&&!group&&!open?' hidden':''}><div data-scene-editor="${i}"${gallery?` data-gallery-layout="${b.layout}"`:''}></div></div>
  </section>`;
}

export class SceneBlockEditors{
 constructor(editor){this.editor=editor;this.children=new Map();}
 destroy(){this.picker?.close();for(const child of this.children.values())child.destroy();this.children.clear();}
 attach(Editor){
  const parent=this.editor;
  for(const surface of parent.el.querySelectorAll('[data-scene-editor]')){
   if(!parent.owns(surface))continue;
   const i=+surface.dataset.sceneEditor,b=parent.blocks[i];
   const activate=child=>{parent.active=i;parent.activeChild=null;parent.columnEditor=child;parent.options.columnContext?.activate(parent);};
   const child=new Editor(surface,{...parent.options,blocks:b.blocks,scopePath:[...parent.scopePath,i,'blocks'],
    columnContext:{activate,allowColumns:true,canUseType:()=>true,
     changed:(child,typing,scope)=>{activate(child);parent.changed(typing,scope??{path:[...child.scopePath,...blockPath(child.active,child.activeChild)],cell:child.activeCell,toggleField:child.activeToggleField});},
     remember:bookmark=>parent.rememberBookmark(bookmark),undo:direction=>parent.undo(direction),presentation:()=>parent.rememberPresentation(),
     validate:blocks=>{const candidate=structuredClone(parent.blocks);candidate[i].blocks=blocks;(parent.options.columnContext?.validate??blocksToMarkdown)(candidate);},
     destinations:()=>[],dragStart:(e,index)=>parent.rootEditor.startScopedDrag(e,child,index),dragOver:e=>parent.rootEditor.overScopedDrag(e,child),drop:e=>parent.rootEditor.dropScopedDrag(e,child),
    }});
   this.children.set(i,child);
  }
  for(const field of parent.el.querySelectorAll('[data-scene-field]'))if(parent.owns(field)){field.dataset.blockPath=JSON.stringify([...parent.scopePath,+field.dataset.sceneIndex]);this.autosize(field);}
 }
 autosize(field){
  if(field.tagName==='TEXTAREA'){field.style.height='auto';if(field.scrollHeight)field.style.height=field.scrollHeight+'px';}
  if(field.dataset.sceneField==='age')field.style.width=Math.max(2,(field.value||'').length+1)+'ch';
 }
 properties(menu,i){
  const editor=this.editor,b=editor.blocks[i],properties=document.createElement('div');properties.className='scene-properties';
  let html='';
  if(['disclosure','character','interest'].includes(b.type))html+=select('initialOpen',[['false','Começar fechado'],['true','Começar aberto']],b.initialOpen,'Ao apresentar',i);
  if(b.type==='gallery')html+=select('layout',[['grid','Grade'],['list','Lista']],b.layout,'Apresentação',i)+`<button type="button" data-property-action="images">Adicionar imagens…</button>`;
  if(b.type==='character')html+=`<details class="scene-property-fields"><summary>Dados do personagem</summary><label>Idade${input('age',b.age,'Idade',i)}</label><label>Função${input('role',b.role,'Função',i)}</label><label>Aparência${textarea('description',b.description,'Aparência (opcional)',i)}</label><label>Como interpretar${textarea('portrayal',b.portrayal,'Como interpretar (opcional)',i)}</label></details>`;
  if(b.type==='interest')html+=select('initialAvailable',[['true','Disponível inicialmente'],['false','Oculto inicialmente']],b.initialAvailable,'Investigação',i)+`<button type="button" data-property-action="discovery">${pointAvailable(b)?'Ocultar ponto':'Marcar descoberto'}</button><button type="button" data-property-action="reset">Restaurar estado inicial</button>`;
  if(b.type==='interest')html+=`<details class="scene-icon-picker"><summary>Ícone do ponto de interesse</summary><input type="search" data-icon-search placeholder="Buscar ícone…" aria-label="Buscar ícone"><div class="scene-icon-options" role="group" aria-label="Ícones Lucide">${sceneIcons.map(({id,label})=>`<button type="button" data-point-icon="${id}" title="${label}" aria-label="${label}" aria-pressed="${b.icon===id}">${sceneIcon(id)}</button>`).join('')}</div><p data-icon-empty hidden>Nenhum ícone encontrado.</p><button type="button" data-point-icon="" aria-pressed="${!b.icon}">Padrão</button></details>`;
  if(b.type==='group')html+=`<label>Título (opcional)${input('title',b.title,'Título do grupo (opcional)',i)}</label><label>Ícone (opcional)${input('icon',b.icon,'Ícone (opcional)',i)}</label>`;
  if(['image','character','interest'].includes(b.type)){
   html+=`<button type="button" data-property-action="images">${b.imageId?'Trocar imagem…':'Adicionar imagem…'}</button>`;
   if(b.imageId)html+=`<button type="button" data-remove-image="${i}" data-property-action="remove-image">Remover imagem</button>`;
   if(b.type==='image')html+=`<details class="scene-property-fields"><summary>Descrição da imagem</summary>${input('alt',b.alt,'Descrição da imagem',i)}</details>`;
  }
  properties.innerHTML=html;menu.prepend(properties);
  properties.onbeforeinput=e=>this.beforeInput(e);
  properties.oninput=properties.onchange=e=>{if(e.target.matches('[data-icon-search]')){const needle=e.target.value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase();let visible=0;properties.querySelectorAll('[data-point-icon]:not([data-point-icon=""])').forEach(button=>{button.hidden=!((button.title+' '+button.dataset.pointIcon).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase().includes(needle));if(!button.hidden)visible++;});properties.querySelector('[data-icon-empty]').hidden=visible>0;return;}if(editor.blocks[i]!==b){menu.remove();return;}this.input(e);};
  properties.onkeydown=e=>{
   const picker=e.target.closest('.scene-icon-picker'),searching=e.target.matches('input[type=search]');
   if(picker&&['ArrowDown','ArrowUp','Home','End',...(!searching?['ArrowLeft','ArrowRight']:[])].includes(e.key)){
    e.preventDefault();e.stopPropagation();const choices=[...picker.querySelectorAll('[data-point-icon]')].filter(button=>!button.hidden),at=choices.indexOf(e.target);
    const step=e.key==='ArrowUp'?-5:e.key==='ArrowDown'?5:e.key==='ArrowLeft'?-1:1;
    const next=e.key==='Home'?0:e.key==='End'?choices.length-1:at<0?(e.key==='ArrowUp'?choices.length-1:0):Math.max(0,Math.min(choices.length-1,at+step));choices[next]?.focus();return;
   }
   if(searching)return;if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){e.preventDefault();e.stopPropagation();menu.remove();editor.undo(e.key.toLowerCase()==='y'||e.shiftKey?1:-1);}};
  properties.onclick=e=>{
   const choice=e.target.closest('[data-point-icon]');if(choice){e.preventDefault();e.stopPropagation();if(editor.blocks[i]!==b){menu.remove();return;}editor.treeEdit({kind:'patch',path:[i],changes:{icon:choice.dataset.pointIcon}});editor.active=i;editor.changed();menu.remove();editor.render();editor.ownField(`[data-scene-icon-menu="${i}"]`)?.focus({preventScroll:true});return;}
   const button=e.target.closest('[data-property-action]');if(!button)return;e.preventDefault();e.stopPropagation();
   const action=button.dataset.propertyAction;menu.remove();
   if(action==='images')this.chooseImages(i,b.type==='gallery');
   else if(action==='remove-image'){editor.treeEdit({kind:'patch',path:[i],changes:{imageId:'',...(Object.hasOwn(b,'sourceUrl')?{sourceUrl:''}:{})}});editor.active=i;editor.changed();editor.render();}
   else{editor.treeEdit({kind:'patch',path:[i],changes:{discovered:action==='reset'?null:!pointAvailable(b)}});editor.active=i;editor.changed();}
  };
 }
 beforeInput(event){
  const input=event.target;if(!input.dataset.sceneField)return false;
  if(event.inputType?.startsWith('history')){event.preventDefault();this.editor.undo(event.inputType==='historyUndo'?-1:1);return true;}
  if(!event.inputType?.startsWith('history'))this.remember(input);return true;
 }
 remember(input){
  this.editor.rememberBookmark({path:[...this.editor.scopePath,+input.dataset.sceneIndex],metaField:input.dataset.sceneField,
   selectionStart:input.selectionStart,selectionEnd:input.selectionEnd});
 }
 input(event){
  const field=event.target,key=field.dataset.sceneField;if(!key)return false;
  const editor=this.editor,i=+field.dataset.sceneIndex,b=editor.blocks[i];if(!b||!Object.hasOwn(b,key)&&key!=='icon'&&!(key==='portrayal'&&b.type==='character'))return true;
  const value=['initialOpen','initialAvailable'].includes(key)?field.value==='true':field.value;
  if(b[key]===value)return true;
  editor.active=i;editor.activeChild=null;
  editor.treeEdit({kind:'patch',path:[i],changes:{[key]:value}});
  editor.changed(event.type==='input',{path:[...editor.scopePath,i],metaField:key});this.remember(field);
  for(const other of editor.el.querySelectorAll(`[data-scene-field="${key}"][data-scene-index="${i}"]`))if(editor.owns(other)){if(other!==field)other.value=value;this.autosize(other);}
  const meta=editor.ownField(`[data-rich-container="${i}"] .scene-person-meta`);if(meta){meta.dataset.hasAge=String(!!b.age);meta.dataset.hasRole=String(!!b.role);meta.dataset.numericAge=String(/^\d+$/.test(b.age));}
  if(b.type==='group'){const container=editor.ownField(`[data-rich-container="${i}"]`);if(container)container.dataset.hasHeading=String(!!(b.title||b.icon));}
  if(key==='icon'&&b.type==='group'){
    const header=editor.ownField(`[data-rich-container="${i}"] .scene-card-copy`);if(header){let icon=header.querySelector('.scene-group-icon');if(!icon){icon=document.createElement('span');icon.className='scene-group-icon';header.prepend(icon);}icon.textContent=value;icon.hidden=!value;}
  }
  if(key==='title'||key==='alt'){const img=editor.ownField(`[data-block-row="${i}"] [data-script-image]`);if(img)img.alt=b.alt||b.title||'';}
  this.autosize(field);
  if(key==='layout')editor.el.querySelector(`[data-scene-editor="${i}"]`).dataset.galleryLayout=value;
  if(key==='initialAvailable')this.updateDiscovery(i);
  return true;
 }
 updateDiscovery(i){const b=this.editor.blocks[i],button=this.editor.ownField(`[data-point-toggle="${i}"]`);if(button)button.textContent=pointAvailable(b)?'Disponível · ocultar':'Oculto · marcar descoberto';}
 click(event){
  const editor=this.editor,button=event.target.closest('button');if(!button)return false;
  if(button.dataset.sceneIconMenu!==undefined){editor.active=+button.dataset.sceneIconMenu;editor.activeChild=null;editor.menu(button,'edit');const picker=document.querySelector('#blockPopover .scene-icon-picker');if(picker){picker.open=true;picker.querySelector('input').focus();}return true;}
  if(button.dataset.sceneExpand!==undefined){
   const i=+button.dataset.sceneExpand,b=editor.blocks[i],open=!editor.isBlockOpen(b);
   editor.setBlockOpen(b,open);button.setAttribute('aria-expanded',String(open));button.innerHTML=sceneChevron();
   button.setAttribute('aria-label',(open?'Recolher ':'Expandir ')+labels[b.type]);button.closest('[data-rich-container]').querySelector('.scene-edit-body').hidden=!open;editor.rememberPresentation();return true;
  }
  if(button.dataset.pointToggle!==undefined||button.dataset.pointReset!==undefined){
   const i=+(button.dataset.pointToggle??button.dataset.pointReset),b=editor.blocks[i];
   editor.active=i;editor.activeChild=null;editor.treeEdit({kind:'patch',path:[i],changes:{discovered:button.dataset.pointReset!==undefined?null:!pointAvailable(b)}});editor.changed();this.updateDiscovery(i);return true;
  }
  if(button.dataset.removeImage!==undefined){const i=+button.dataset.removeImage;editor.treeEdit({kind:'patch',path:[i],changes:{imageId:''}});editor.active=i;editor.changed();editor.render();return true;}
  if(button.dataset.sceneUpload!==undefined||button.dataset.galleryUpload!==undefined){
   this.chooseImages(+(button.dataset.sceneUpload??button.dataset.galleryUpload),button.dataset.galleryUpload!==undefined);return true;
  }
  if(button.dataset.upgradeToggle!==undefined){
   const i=+button.dataset.upgradeToggle,old=editor.blocks[i],block=newSceneBlock('disclosure');block.title=old.title;if(old.background)block.background=old.background;
   block.blocks=old.blocks?structuredClone(old.blocks):[{type:'paragraph',text:old.text}];
   editor.treeEdit({kind:'splice',scope:[],at:i,remove:1,insert:[block]});editor.setBlockOpen(editor.blocks[i],true);editor.active=i;editor.activeChild=null;editor.changed();editor.render();return true;
  }
  return false;
 }
 chooseImages(i,gallery){
  const editor=this.editor,target=editor.blocks[i];
  this.picker=openImagePicker({multiple:gallery,initialUrl:target.sourceUrl||'',
   onFiles:(files,context)=>this.upload(i,files,gallery,context),
   onURL:async({blob,sourceUrl,isCurrent})=>{
    const id=await storeScriptImage(blob,editor.scriptImages.images);
    if(!isCurrent()||!editor.el.isConnected||editor.blocks[i]!==target)return;
    if(gallery)editor.treeEdit({kind:'splice',scope:[i,'blocks'],at:target.blocks.length,insert:[{type:'image',imageId:id,sourceUrl,alt:'',caption:''}]});
    else editor.treeEdit({kind:'patch',path:[i],changes:{imageId:id,sourceUrl}});
    editor.active=i;editor.activeChild=null;editor.changed();editor.render();
   }});
 }
 async upload(i,files,gallery=false,{isCurrent=()=>true}={}){
  const editor=this.editor,target=editor.blocks[i];if(!files.length)return;
  let status=editor.el.querySelector('[data-script-upload-status]');
  if(!status){status=document.createElement('p');status.dataset.scriptUploadStatus='';status.setAttribute('role','status');editor.el.append(status);}status.textContent='Guardando imagens…';
  try{
   const entries=[];for(const file of files)entries.push({type:'image',imageId:await storeScriptImage(file,editor.scriptImages.images),alt:file.name,caption:''});
   if(!isCurrent()||!editor.el.isConnected||editor.blocks[i]!==target)return false;
   if(gallery)editor.treeEdit({kind:'splice',scope:[i,'blocks'],at:target.blocks.length,insert:entries});
   else editor.treeEdit({kind:'patch',path:[i],changes:{imageId:entries[0].imageId,...(Object.hasOwn(target,'sourceUrl')?{sourceUrl:''}:{})}});
   editor.active=i;editor.activeChild=null;editor.changed();editor.render();return true;
  }catch(error){if(status.isConnected)status.textContent=error.message;return false;}
 }
}
