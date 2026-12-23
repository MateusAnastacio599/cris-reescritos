import {BlockEditor} from '../../dist/editor.js?v=documentpolish01';
import {BLOCK_TYPES} from '../../dist/editor-model.js?v=documentpolish01';
import {blocksToMarkdown,renderReadBlocks,parseBlocks} from '../../dist/markdown.js?v=documentpolish01';
import {storeScriptImage} from '../../dist/script-media.js?v=documentpolish01';
import {mountSceneReading} from '../../dist/script-scene-reading.js?v=documentpolish01';
import {initialState,exportWorkspace,importWorkspace} from '../../dist/storage.js?v=documentpolish01';
import {cafeDesLilasRich,demoCampaignId} from './cafe-des-lilas-rich.js';
import {cinematicImages} from '../../dist/cinematic-media.js';
const browserDownload=(blob,name)=>{const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
export async function mountCafeDemo({images=cinematicImages,fetcher=globalThis.fetch,storage=globalThis.localStorage,download=browserDownload}={}){
const key='cris:qa:cafe-des-lilas-rich:v1',canvas=document.querySelector('#script'),status=document.querySelector('#status');
let editor,reading,scene,markdown='',editing=false;const imageIds={};
const report=text=>status.textContent=text;
const leaf=()=>{let current=editor;while(current?.columnEditor)current=current.columnEditor;return current;};
function save(value){markdown=value;storage.setItem(key,value);report('Cópia de demonstração salva neste navegador.');}
function render(edit){
 editor?.destroy();reading?.close();editor=null;reading=null;editing=edit;
 canvas.classList.toggle('is-editing',edit);document.querySelector('.demo-controls').classList.toggle('demo-reading',!edit);
 if(edit)editor=new BlockEditor(canvas,{markdown,pages:[],images,triggers:scene.triggers,onChange:save,onCue:play,
  onClue:()=>report('Pista de teste consultada. Nenhum comando foi enviado ao quadro.'),
  onRequestClue:(i,current)=>{const b={type:'clue',text:'Pista de demonstração',itemId:'qa-clue',campaignId:'00000000-0000-4000-8000-000000000001',action:'reveal'};current.setClueBlock(i,b);},
  onRequestCinematic:()=>report('Na aplicação, este comando escolhe uma Cinematic salva na cena. Esta fixture não configura ou transmite apresentações.'),
  onRequestLink:()=>report('Links internos podem ser inseridos na aplicação completa.')});
 else{canvas.innerHTML=renderReadBlocks(parseBlocks(markdown));reading=mountSceneReading(canvas,{sceneKey:key,markdown:()=>markdown,save,images});}
}
function play(id){const audio=new Audio(id==='cafe-ambience'?'../../dist/assets/audio/roomtone-demo.wav':'../../dist/assets/audio/bell-demo.wav');audio.volume=.3;void audio.play().then(()=>report('Cue de demonstração executada.')).catch(e=>report('O navegador bloqueou a reprodução: '+e.name));}
canvas.addEventListener('click',event=>{const button=event.target.closest('[data-inline-cue]');if(button)play(button.dataset.inlineCue);if(event.target.closest('[data-inline-clue]'))report('Pista de teste consultada. Sem compartilhamento com jogadores.');});
document.querySelector('#insert').innerHTML=Object.entries(BLOCK_TYPES).filter(([type])=>!['toggle','richToggle'].includes(type)).map(([type,label])=>`<option value="${type}">${label}</option>`).join('');
document.querySelector('#edit').onclick=()=>render(true);document.querySelector('#read').onclick=()=>render(false);
document.querySelector('#add').onclick=()=>{if(!editing)render(true);const current=leaf();current.add(Math.max(0,current.active+1),document.querySelector('#insert').value);};
document.querySelector('#columns').onclick=()=>{if(!editing)render(true);const current=leaf();current.addColumns(current.active+1,2);};
for(const command of ['bold','italic','underline']){const button=document.querySelector('#'+command);button.onpointerdown=e=>{editor?.captureSelection();e.preventDefault();};button.onclick=()=>editor?.format(command);}
document.querySelector('#undo').onclick=()=>editor?.undo(-1);document.querySelector('#redo').onclick=()=>editor?.undo(1);
document.querySelector('#reopen').onclick=()=>{markdown=storage.getItem(key)||markdown;render(editing);report('Cópia reaberta do armazenamento local.');};
function workspace(){const state=initialState();state.campaigns=[{id:demoCampaignId,title:'Demonstração isolada',pages:[{id:'qa-page',title:scene.title,scenes:[{...scene,markdown}]}]}];delete state.campaigns[0].pages[0].scenes[0].blocks;state.audioAssets=[];state.playlists=[];state.ambiences=[];Object.assign(state.ui,{campaignId:demoCampaignId,pageId:'qa-page',sceneId:scene.id});return state;}
document.querySelector('#export').onclick=async()=>{try{const blob=await exportWorkspace(workspace(),true,images);download(blob,'cafe-des-lilas-demonstracao.json');report('Backup completo da cópia preparado.');}catch(e){report(e.message);}};
document.querySelector('#import').onclick=()=>{const input=document.createElement('input');input.type='file';input.accept='.json';input.onchange=async()=>{try{const text=await input.files[0].text(),data=JSON.parse(text);if(data.state?.campaigns?.length!==1||data.state.campaigns[0].id!==demoCampaignId)throw Error('Selecione somente um backup desta demonstração.');
 // Import validates all bytes first. Keep the normal Director storage untouched.
 const demoStorage={getItem:k=>storage.getItem('cris:qa:rich-import:'+k),setItem:(k,v)=>storage.setItem('cris:qa:rich-import:'+k,v)};
 const restored=await importWorkspace(text,images,{storage:demoStorage});
 save(restored.campaigns[0].pages[0].scenes[0].markdown);render(editing);report('Backup da demonstração importado na cópia isolada.');}catch(e){report(e.message);}};input.click();};
document.querySelector('#reset').onclick=()=>{if(confirm('Restaurar somente esta demonstração?')){save(blocksToMarkdown(scene.blocks));render(editing);}};
try{
 for(const [name,path]of [['colette','../../../assets/leia.jpg'],['hugo','../../../assets/samuel.jpg'],['board','../../../lume/assets/pesquisa.jpg'],['cafe','../../../lume/assets/hero-lume.jpg']]){
  const r=await fetcher(new URL(path,import.meta.url));if(!r.ok)throw Error('Asset de demonstração ausente: '+name);imageIds[name]=await storeScriptImage(await r.blob(),images);
 }
 scene=cafeDesLilasRich(imageIds);markdown=storage.getItem(key)||blocksToMarkdown(scene.blocks);save(markdown);render(false);
}catch(e){scene=cafeDesLilasRich(imageIds);markdown=storage.getItem(key)||blocksToMarkdown(scene.blocks);render(false);report('A demonstração abriu; algumas imagens precisam ser anexadas: '+e.message);}
return {get editor(){return editor;},get markdown(){return markdown;},close(){editor?.destroy();reading?.close();}};
}
