import {toggleBackgroundAttribute} from './editor-colors.js';
import {escapeHTML as esc,blocksToMarkdown} from './markdown.js?v=richsceneblocks01';
import {newSceneBlock,pointAvailable} from './scene-blocks-model.js?v=richsceneblocks01';
import {scriptImageHTML} from './scene-blocks-view.js?v=richsceneblocks01';
import {blockPath} from './editor-tree.js?v=richsceneblocks01';
import {storeScriptImage} from './script-media.js?v=richsceneblocks01';

const labels={disclosure:'Recolhível',character:'Personagem',interest:'Ponto de interesse',gallery:'Galeria',image:'Imagem'};
const input=(key,value,label,i)=>`<input type="text" data-scene-field="${key}" data-scene-index="${i}" value="${esc(value??'')}" aria-label="${label}" placeholder="${label}" autocomplete="off">`;
const select=(key,values,value,label,i)=>`<label>${label}<select data-scene-field="${key}" data-scene-index="${i}">${values.map(([v,text])=>`<option value="${v}"${String(v)===String(value)?' selected':''}>${text}</option>`).join('')}</select></label>`;
export function editableSceneBlock(b,i,open){
 const image=['image','character','interest'].includes(b.type);
 const upload=image?`<button type="button" class="scene-upload${b.type==='image'?' scene-upload-wide':''}" data-scene-upload="${i}" aria-label="${b.imageId?'Substituir':'Anexar'} ${b.type==='image'?'imagem':'retrato'}">${b.imageId?scriptImageHTML(b.imageId,b.alt||b.title,esc,b.type!=='image'):'<span>＋</span>'}<small>${b.imageId?'Trocar imagem':b.type==='image'?'Anexar imagem':'Retrato'}</small></button>`:'';
 const removeImage=b.imageId?`<button type="button" data-remove-image="${i}" class="scene-text-action">Remover imagem</button>`:'';
 if(b.type==='image')return `<figure class="scene-edit-image">${upload}<div class="scene-image-fields">${input('caption',b.caption,'Legenda',i)}${input('alt',b.alt,'Descrição da imagem',i)}${removeImage}</div></figure>`;
 const gallery=b.type==='gallery',interest=b.type==='interest';
 const metadata=b.type==='character'?`<div class="scene-person-meta">${input('age',b.age,'Idade (opcional)',i)}${input('role',b.role,'Função (opcional)',i)}</div>`:'';
 const description=['character','interest'].includes(b.type)?input('description',b.description,'Descrição curta (opcional)',i):'';
 const settings=gallery?select('layout',[['grid','Grade'],['list','Lista']],b.layout,'Apresentação',i):
  select('initialOpen',[['false','Começar fechado'],['true','Começar aberto']],b.initialOpen,'Ao apresentar',i);
 const discovery=interest?`<div class="scene-discovery-settings">${select('initialAvailable',[['true','Disponível inicialmente'],['false','Oculto inicialmente']],b.initialAvailable,'Investigação',i)}<button type="button" class="point-discovery" data-point-toggle="${i}">${pointAvailable(b)?'Disponível · ocultar':'Oculto · marcar descoberto'}</button><button type="button" class="scene-text-action" data-point-reset="${i}">Restaurar estado inicial</button></div>`:'';
 return `<section class="scene-edit-container scene-${b.type}" data-rich-container="${i}"${toggleBackgroundAttribute(b.background)}>
   <div class="scene-edit-heading">${upload}<div class="scene-card-copy">${input('title',b.title,labels[b.type],i)}${metadata}${description}</div>${!gallery?`<button type="button" class="scene-expand" data-scene-expand="${i}" aria-expanded="${open}" aria-label="${open?'Recolher':'Expandir'} ${labels[b.type]}">${open?'⌃':'⌄'}</button>`:''}</div>
   <details class="scene-inline-options"><summary>Opções</summary><div>${settings}${removeImage}${discovery}${gallery?`<button type="button" data-gallery-upload="${i}">＋ Adicionar imagens</button>`:''}</div></details>
   <div class="scene-edit-body"${gallery?` data-gallery-layout="${b.layout}"`:''}${!gallery&&!open?' hidden':''}><div data-scene-editor="${i}"${gallery?` data-gallery-layout="${b.layout}"`:''}></div></div>
  </section>`;
}

export class SceneBlockEditors{
 constructor(editor){this.editor=editor;this.children=new Map();}
 destroy(){for(const child of this.children.values())child.destroy();this.children.clear();}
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
  for(const field of parent.el.querySelectorAll('[data-scene-field]'))if(parent.owns(field))field.dataset.blockPath=JSON.stringify([...parent.scopePath,+field.dataset.sceneIndex]);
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
  const editor=this.editor,i=+field.dataset.sceneIndex,b=editor.blocks[i];if(!b||!Object.hasOwn(b,key))return true;
  const value=['initialOpen','initialAvailable'].includes(key)?field.value==='true':field.value;
  if(b[key]===value)return true;
  editor.active=i;editor.activeChild=null;
  editor.treeEdit({kind:'patch',path:[i],changes:{[key]:value}});
  editor.changed(event.type==='input',{path:[...editor.scopePath,i],metaField:key});this.remember(field);
  if(key==='layout')editor.el.querySelector(`[data-scene-editor="${i}"]`).dataset.galleryLayout=value;
  if(key==='initialAvailable')this.updateDiscovery(i);
  return true;
 }
 updateDiscovery(i){const b=this.editor.blocks[i],button=this.editor.ownField(`[data-point-toggle="${i}"]`);if(button)button.textContent=pointAvailable(b)?'Disponível · ocultar':'Oculto · marcar descoberto';}
 click(event){
  const editor=this.editor,button=event.target.closest('button');if(!button)return false;
  if(button.dataset.sceneExpand!==undefined){
   const i=+button.dataset.sceneExpand,b=editor.blocks[i],open=!editor.isBlockOpen(b);
   editor.setBlockOpen(b,open);button.setAttribute('aria-expanded',String(open));button.textContent=open?'⌃':'⌄';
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
  const input=document.createElement('input');input.type='file';input.accept='image/png,image/jpeg,image/webp';input.multiple=gallery;
  input.onchange=()=>void this.upload(i,[...input.files],gallery);input.click();
 }
 async upload(i,files,gallery=false){
  const editor=this.editor,target=editor.blocks[i];if(!files.length)return;
  let status=editor.el.querySelector('[data-script-upload-status]');
  if(!status){status=document.createElement('p');status.dataset.scriptUploadStatus='';status.setAttribute('role','status');editor.el.append(status);}status.textContent='Guardando imagens…';
  try{
   const entries=[];for(const file of files)entries.push({type:'image',imageId:await storeScriptImage(file,editor.scriptImages.images),alt:file.name,caption:''});
   if(!editor.el.isConnected||editor.blocks[i]!==target)return;
   if(gallery)editor.treeEdit({kind:'splice',scope:[i,'blocks'],at:target.blocks.length,insert:entries});
   else editor.treeEdit({kind:'patch',path:[i],changes:{imageId:entries[0].imageId}});
   editor.active=i;editor.activeChild=null;editor.changed();editor.render();
  }catch(error){if(status.isConnected)status.textContent=error.message;}
 }
}
