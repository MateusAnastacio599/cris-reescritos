import {ScriptImageViewer} from './image-viewer.js?v=documentpolish01';
import {parseBlocks,blocksToMarkdown} from './markdown.js?v=documentpolish01';
import {blockAt} from './editor-tree.js?v=documentpolish01';
import {pointAvailable} from './scene-blocks-model.js?v=documentpolish01';
import {ScriptImages} from './script-media.js?v=documentpolish01';
const expanded=new Map();

// Master-only reading controls. No LIVE transport, cue execution or public projection.
export function mountSceneReading(root,{markdown,save,sceneKey='',images}={}){
 const media=new ScriptImages(images),viewer=new ScriptImageViewer(media.images);viewer.bind(root);void media.hydrate(root);
 for(const details of root.querySelectorAll('[data-scene-open-path]')){
  const key=sceneKey+':'+details.dataset.sceneOpenPath,initial=details.open,previous=expanded.get(key);
  if(previous&&previous.initial===initial)details.open=previous.open;
  details.ontoggle=()=>{expanded.set(key,{initial,open:details.open});if(expanded.size>5000)expanded.delete(expanded.keys().next().value);};
 }
 const click=event=>{
  const button=event.target.closest('[data-interest-path]');if(!button||!root.contains(button))return;
  event.preventDefault();event.stopPropagation();
  const blocks=parseBlocks(markdown()),b=blockAt(blocks,JSON.parse(button.dataset.interestPath));if(b.type!=='interest')return;
  b.discovered=!pointAvailable(b);save(blocksToMarkdown(blocks));
  button.dataset.available=String(!pointAvailable(b));button.textContent=pointAvailable(b)?'Ocultar ponto':'Marcar descoberto';
  button.closest('.scene-interest').querySelector('[data-point-status]').textContent=pointAvailable(b)?'Disponível':'Oculto na investigação';
 };
 const change=event=>{
  const checkbox=event.target.closest('[data-todo-path]');if(!checkbox||!root.contains(checkbox))return;
  const blocks=parseBlocks(markdown()),b=blockAt(blocks,JSON.parse(checkbox.dataset.todoPath));if(b.type!=='todo')return;
  b.checked=checkbox.checked;save(blocksToMarkdown(blocks));
 };
 root.addEventListener('click',click,true);root.addEventListener('change',change);
 return {close(){viewer.destroy();media.close();root.removeEventListener('click',click,true);root.removeEventListener('change',change);for(const details of root.querySelectorAll('[data-scene-open-path]'))details.ontoggle=null;}};
}
