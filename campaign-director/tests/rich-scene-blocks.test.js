import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM,VirtualConsole} from 'jsdom';
import {BlockEditor} from '../dist/editor.js';
import {blocksToMarkdown,parseBlocks,renderReadBlocks,inlineHTML,editableToMarkdown} from '../dist/markdown.js';
import {newSceneBlock,validSceneBlock} from '../dist/scene-blocks-model.js';
import {blockAt,walkBlocks} from '../dist/editor-tree.js';
import {sceneClues} from '../dist/clue-blocks.js';
import {mountSceneReading} from '../dist/script-scene-reading.js';
import {storeScriptImage,scriptMediaReferences,ScriptImages} from '../dist/script-media.js';
import {CloudScriptMedia} from '../dist/cloud-script-media.js';
import {initialState,exportWorkspace,importWorkspace,saveState,loadState,STORAGE_KEY} from '../dist/storage.js';
import {cafeDesLilasRich} from './fixtures/cafe-des-lilas-rich.js';
import {mountCafeDemo} from './fixtures/cafe-des-lilas-rich-demo.js';

const block=(type,props={})=>({...newSceneBlock(type),...props});
const png=()=>new Blob([readFileSync(new URL('./fixtures/cinematic-studio/alpha-probe.png',import.meta.url))],{type:'image/png'});
function memoryImages(){const values=new Map();return {values,get:async id=>values.get(id),putAll:async entries=>entries.forEach(([id,blob])=>values.set(id,blob))};}
function workspace(markdown){const state=initialState();state.campaigns[0].pages[0].scenes[0].markdown=markdown;return state;}
async function domTest(run,blocks=[block('disclosure',{title:'Cena'})]){
 const errors=[],console=new VirtualConsole();console.on('jsdomError',error=>errors.push(error));
 const dom=new JSDOM('<main class="document-card"><article id="root"></article></main>',{url:'https://director-qa.invalid',pretendToBeVisual:true,virtualConsole:console}),w=dom.window;
 const values={window:w,document:w.document,DOMParser:w.DOMParser,AbortController:w.AbortController,getSelection:()=>w.getSelection(),innerWidth:1280,innerHeight:900,localStorage:w.localStorage};
 const saved=new Map(Object.keys(values).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));for(const [k,value] of Object.entries(values))Object.defineProperty(globalThis,k,{value,writable:true,configurable:true});
 w.Range.prototype.getBoundingClientRect=()=>({top:20,bottom:40,left:10,height:20,width:100});w.HTMLElement.prototype.scrollIntoView=function(){};
 const images=memoryImages(),calls=[],changes=[],root=w.document.querySelector('#root');let editor,reading;
 try{
  editor=new BlockEditor(root,{blocks:structuredClone(blocks),pages:[],images,triggers:[{id:'amb',name:'Ambiente'},{id:'fx',name:'Efeito'}],
   onChange:md=>changes.push(md),onCue:id=>calls.push(['cue',id]),onClue:b=>calls.push(['clue',b.itemId]),
   onRequestClue:(i,source)=>calls.push(['pick-clue',i,[...source.scopePath]]),onRequestCinematic:source=>calls.push(['cinematic',[...source.scopePath]]),onRequestLink:()=>{}});
  const select=(field,start=0,end=start)=>{field.closest('[contenteditable]')?.focus({preventScroll:true});if(!field.firstChild)field.append(w.document.createTextNode(''));w.getSelection().setBaseAndExtent(field.firstChild,start,field.firstChild,end);};
  await run({editor,w,root,images,calls,changes,select,setReading:value=>reading=value});
  assert.deepEqual(errors.map(e=>e.message),[],'No uncaught UI event errors');
 }finally{reading?.close();editor?.destroy();w.close();for(const [k,d] of saved)d?Object.defineProperty(globalThis,k,d):delete globalThis[k];}
}

test('Café des Lilas round-trips every new block, nested cues, columns and literal legacy content',()=>{
 const scene=cafeDesLilasRich(),md=blocksToMarkdown(scene.blocks),reopened=parseBlocks(md);
 assert.deepEqual(reopened,scene.blocks);assert.equal(blocksToMarkdown(reopened),md);
 let characters=0,interests=0,notes=0;walkBlocks(reopened,b=>{if(b.type==='character')characters++;if(b.type==='interest')interests++;if(b.type==='note')notes++;});
 assert.equal(characters,2);assert.equal(interests,3);assert.ok(notes>=2);
 const html=renderReadBlocks(reopened);assert.match(html,/Colette Bernard/);assert.match(html,/56 anos · Proprietária/);assert.match(html,/Oculto na investigação/);assert.match(html,/<u>Aguardar/);
 assert.equal((html.match(/data-inline-cue=/g)||[]).length,2);assert.equal(sceneClues({...scene,markdown:md}).length,1);
 assert.match(md,/cris:toggle:v1/);assert.match(html,/\*\*Este texto continua literal/);
});

test('unknown/malformed future nodes remain recoverable instead of being partially decoded',()=>{
 for(const value of [block('character',{future:'keep'}),block('interest',{discovered:'public'}),block('image',{imageId:'https://private.invalid/a.png'}),block('disclosure',{blocks:[{type:'future',text:'secret'}]})]){
  assert.equal(validSceneBlock(value),false);assert.throws(()=>blocksToMarkdown([value]));
  const marker='<!--cris:block:v1 '+JSON.stringify(value)+'-->';assert.equal(blocksToMarkdown(parseBlocks(marker)),marker);
 }
 assert.equal(blocksToMarkdown(parseBlocks('<!--cris:block:v9 {"private":"keep"}-->')),'<!--cris:block:v9 {"private":"keep"}-->');
});

test('complete container exposes the normal insertion menu for all existing/new compatible blocks',()=>domTest(s=>{
 s.editor.setBlockOpen(s.editor.blocks[0],true);s.editor.render();const child=s.editor.containers.children.get(0);
 child.el.querySelector('.add-block-line').click();const menu=s.w.document.querySelector('#blockPopover');
 for(const type of ['paragraph','h1','h2','h3','list','numbered','todo','divider','table','image','note','clue','cue','disclosure','character','interest','gallery'])assert.ok(menu.querySelector(`[data-type="${type}"]`),type);
 assert.ok(menu.querySelector('[data-column-layout-choice]'));assert.ok(menu.querySelector('[data-cinematic-cue]'));
 menu.querySelector('[data-type="character"]').click();assert.equal(s.editor.blocks[0].blocks[1].type,'character');
 const npc=s.editor.containers.children.get(0).containers.children.get(1);assert.ok(npc.el.querySelector('.add-block-line'));
 assert.deepEqual(s.calls,[]);
}));

test('the writing shortcut creates a full container with the normal nested editor',()=>domTest(s=>{
 const field=s.root.querySelector('[data-run-field]');field.textContent='>';s.select(field,1);
 field.dispatchEvent(new s.w.InputEvent('input',{bubbles:true,inputType:'insertText',data:'>'}));
 const run=field.closest('.editor-text-run');run.dispatchEvent(new s.w.InputEvent('beforeinput',{bubbles:true,cancelable:true,inputType:'insertText',data:' '}));
 assert.equal(s.editor.blocks[0].type,'disclosure');assert.ok(s.editor.containers.children.get(0).el.querySelector('.add-block-line'));
},[{type:'paragraph',text:''}]));

test('deep insertion, input, table, checklist and selection use one root history and persist after reopen',()=>domTest(s=>{
 s.editor.setBlockOpen(s.editor.blocks[0],true);s.editor.render();let child=s.editor.containers.children.get(0);
 child.add(1,'character');let npc=child.containers.children.get(1);npc.add(1,'disclosure');let inner=npc.containers.children.get(1);
 inner.add(1,'todo');inner.add(2,'table');inner.addColumns(3,2);
 const column=inner.columns.layouts.get(3)[0];column.add(1,'disclosure');const last=column.containers.children.get(1);
 const field=last.el.querySelector('[data-run-field]');field.textContent='Um detalhe escondido';s.select(field,5);
 field.dispatchEvent(new s.w.InputEvent('input',{bubbles:true,inputType:'insertText'}));
 const path=[0,'blocks',1,'blocks',1,'blocks',3,'columns',0,'blocks',1,'blocks',0];
 assert.equal(blockAt(s.editor.blocks,path).text,'Um detalhe escondido');assert.deepEqual(s.editor.history.entries.at(-1).path,path);
 s.editor.undo(-1);assert.equal(blockAt(s.editor.blocks,path).text,'');s.editor.undo(1);assert.equal(blockAt(s.editor.blocks,path).text,'Um detalhe escondido');
 assert.equal(s.w.getSelection().anchorOffset,5);assert.deepEqual(parseBlocks(s.editor.serialize()),s.editor.blocks);assert.deepEqual(s.calls,[]);
 const selected=s.w.getSelection().anchorNode.parentElement;
 for(let ancestor=selected;ancestor&&ancestor!==s.root;ancestor=ancestor.parentElement)assert.equal(ancestor.hidden,false,'Every ancestor of the restored caret stays expanded');
}));

test('moving blocks between full scopes uses the shared tree and refuses cycles without loss',()=>domTest(s=>{
 const source=s.editor.containers.children.get(0),target=s.editor.containers.children.get(1);
 const values=new Map(),dataTransfer={setData:(key,value)=>values.set(key,value),getData:key=>values.get(key)||'',get types(){return [...values.keys()];}};
 s.editor.startScopedDrag({dataTransfer},source,0);
 assert.equal(s.editor.dropScopedDrag({dataTransfer,target:target.el,preventDefault(){},clientY:0},target),true);
 assert.equal(s.editor.blocks[0].blocks.length,0);assert.equal(s.editor.blocks[1].blocks.at(-1).type,'image');
 s.editor.undo(-1);assert.equal(s.editor.blocks[0].blocks.length,1);s.editor.undo(1);assert.equal(s.editor.blocks[0].blocks.length,0);
 const before=s.editor.serialize(),destination=s.editor.containers.children.get(1);
 s.editor.startScopedDrag({dataTransfer},s.editor,1);s.editor.dropScopedDrag({dataTransfer,target:destination.el,preventDefault(){},clientY:0},destination);
 assert.equal(s.editor.serialize(),before);assert.match(s.root.querySelector('[data-script-upload-status]').textContent,/recusado/);
},[block('gallery',{blocks:[block('image')]}),block('disclosure')]));

test('legacy columns upgrade explicitly and full column controls remain scoped under nesting',()=>domTest(s=>{
 const original=s.editor.serialize();assert.match(original,/cris:columns:v1/);
 s.root.querySelector('[data-upgrade-columns]').click();assert.equal(s.editor.blocks[0].version,2);
 const left=s.editor.columns.layouts.get(0)[0];assert.equal(left.canUseType('image'),true);left.addColumns(1,2);
 const nested=left.columns.layouts.get(1)[0];nested.add(1,'character');
 assert.equal(s.editor.blocks[0].columns[0].blocks[1].columns.length,2);
 assert.deepEqual(parseBlocks(s.editor.serialize()),s.editor.blocks);
},[{type:'columns',columns:[{width:50,blocks:[{type:'paragraph',text:'Antes'}]},{width:50,blocks:[]}]}]));

test('NPC metadata is edited inline, optional, undoable and its selection returns to the right input',()=>domTest(s=>{
 const title=s.root.querySelector('[data-scene-field="title"]');title.focus();title.setSelectionRange(0,0);
 title.dispatchEvent(new s.w.InputEvent('beforeinput',{bubbles:true,inputType:'insertText'}));title.value='Colette Bernard';title.setSelectionRange(7,7);
 title.dispatchEvent(new s.w.InputEvent('input',{bubbles:true,inputType:'insertText'}));
 assert.equal(s.editor.blocks[0].title,'Colette Bernard');s.editor.undo(-1);assert.equal(s.editor.blocks[0].title,'Novo personagem');s.editor.undo(1);
 assert.equal(s.w.document.activeElement.dataset.sceneField,'title');assert.equal(s.w.document.activeElement.selectionStart,7);
 for(const field of ['age','role','description'])assert.ok(s.root.querySelector(`[data-scene-field="${field}"]`));
},[block('character')]));

test('cue, clue and Cinematic picker stay in the nested editor, with no automatic triggering',()=>domTest(s=>{
 s.editor.setBlockOpen(s.editor.blocks[0],true);s.editor.render();const child=s.editor.containers.children.get(0);
 child.add(1,'cue');child.el.querySelector('[data-preview-cue="1"]').click();assert.deepEqual(s.calls,[['cue','amb']]);
 child.add(2,'clue');assert.deepEqual(s.calls.at(-1),['pick-clue',2,[0,'blocks']]);
 child.el.querySelector('.add-block-line').click();s.w.document.querySelector('[data-cinematic-cue]').click();assert.deepEqual(s.calls.at(-1),['cinematic',[0,'blocks']]);
 s.editor.undo(-1);s.editor.undo(1);assert.equal(s.calls.filter(c=>c[0]==='cue').length,1);
}));

test('interest discovery, default opening and checklists are independent from expansion and cues',()=>domTest(s=>{
 s.editor.destroy();let md=blocksToMarkdown([block('interest',{title:'Mesa de Íris',initialAvailable:false,initialOpen:true,blocks:[{type:'todo',text:'Examinar',checked:false},{type:'cue',text:'Som',triggerId:'fx'}]})]);
 s.root.innerHTML=renderReadBlocks(parseBlocks(md));const reading=mountSceneReading(s.root,{sceneKey:'test-'+crypto.randomUUID(),markdown:()=>md,save:value=>md=value,images:s.images});s.setReading(reading);
 const details=s.root.querySelector('details');assert.equal(details.open,true);
 details.open=false;assert.equal(parseBlocks(md)[0].discovered,null);
 s.root.querySelector('[data-interest-path]').click();assert.equal(parseBlocks(md)[0].discovered,true);assert.equal(details.open,false);
 const check=s.root.querySelector('[data-todo-path]');check.checked=true;check.dispatchEvent(new s.w.Event('change',{bubbles:true}));
 assert.equal(parseBlocks(md)[0].blocks[0].checked,true);assert.equal(parseBlocks(md)[0].blocks[1].triggerId,'fx');assert.deepEqual(s.calls,[]);
},[]));

test('legacy conversion is explicit; opening old content does not change its marker or literal body',()=>domTest(s=>{
 const original=s.editor.serialize();s.root.querySelector('[data-toggle-button]').click();assert.equal(s.editor.serialize(),original);
 s.root.querySelector('[data-upgrade-toggle]').click();assert.equal(s.editor.blocks[0].type,'disclosure');assert.equal(s.editor.blocks[0].blocks[0].text,'**literal**');
 s.editor.undo(-1);assert.equal(s.editor.serialize(),original);
},[{type:'toggle',title:'Legado',text:'**literal**'}]));

test('gallery upload, reorder, replace/remove and backup retain media bytes and protect normal storage',()=>domTest(async s=>{
 const controller=s.editor.containers;
 const file=new File([await png().arrayBuffer()],'retrato.png',{type:'image/png'});
 await controller.upload(0,[file,file],true);assert.equal(s.editor.blocks[0].blocks.length,2);
 const child=s.editor.containers.children.get(0);child.blocks[1].caption='Segundo';child.changed();
 child.el.querySelector('[data-block-menu="1"]').click();s.w.document.querySelector('[data-move="-1"]').click();assert.equal(s.editor.blocks[0].blocks[0].caption,'Segundo');
 const originalId=s.editor.blocks[0].blocks[0].imageId;
 const replacement=new File([readFileSync(new URL('./fixtures/cinematic-studio/iris.png',import.meta.url))],'outro-retrato.png',{type:'image/png'});
 await s.editor.containers.children.get(0).containers.upload(0,[replacement]);
 const id=s.editor.blocks[0].blocks[0].imageId;assert.notEqual(id,originalId);assert.ok(s.images.values.has(id));
 s.editor.undo(-1);assert.equal(s.editor.blocks[0].blocks[0].imageId,originalId);s.editor.undo(1);assert.equal(s.editor.blocks[0].blocks[0].imageId,id);
 const state=workspace(s.editor.serialize()),backup=await exportWorkspace(state,true,s.images),data=JSON.parse(await backup.text());assert.equal(data.state.schemaVersion,4);assert.ok(data.scriptMedia[id]);
 localStorage.setItem(STORAGE_KEY,'normal workspace sentinel');const target=memoryImages(),isolated=new Map();
 const restored=await importWorkspace(JSON.stringify(data),target,{storage:{getItem:k=>isolated.get(k)??null,setItem:(k,v)=>isolated.set(k,v)}});
 assert.equal(localStorage.getItem(STORAGE_KEY),'normal workspace sentinel');assert.ok(target.values.has(id));assert.equal(restored.schemaVersion,4);
 data.scriptMedia[id].base64='AAAA';const prior=isolated.get(STORAGE_KEY);await assert.rejects(importWorkspace(JSON.stringify(data),target,{storage:{getItem:k=>isolated.get(k),setItem:(k,v)=>isolated.set(k,v)}}));assert.equal(isolated.get(STORAGE_KEY),prior);
 const current=s.editor.containers.children.get(0);current.el.querySelector('[data-scene-menu="0"]').click();s.w.document.querySelector('[data-remove-image="0"]').click();assert.equal(s.editor.blocks[0].blocks[0].imageId,'');s.editor.undo(-1);assert.equal(s.editor.blocks[0].blocks[0].imageId,id);
},[block('gallery')]));

test('underline shares the inline serializer and workspace capability fence protects old clients',()=>domTest(s=>{
 const field=s.w.document.createElement('div');field.innerHTML='<u>Texto <strong>importante</strong></u>';
 const md=editableToMarkdown(field);assert.match(inlineHTML(md),/<u>Texto <strong>importante<\/strong><\/u>/);
 assert.equal(inlineHTML('`<!--cris:u-->literal<!--/cris:u-->`'),'<code>&lt;!--cris:u--&gt;literal&lt;!--/cris:u--&gt;</code>');
 assert.match(inlineHTML('<!--cris:u-->**Texto** <!--cris:color:purple:none-->roxo<!--/cris:color--> `código`<!--/cris:u-->'),/^<u><strong>Texto<\/strong> <span[^>]*>roxo<\/span> <code>código<\/code><\/u>$/);
 const state=workspace(blocksToMarkdown([block('character')]));saveState(state);assert.equal(state.schemaVersion,4);assert.equal(loadState().schemaVersion,4);
 const legacy=workspace('Texto antigo');saveState(legacy);assert.equal(legacy.schemaVersion,3);
}));

test('private script cloud adapter verifies paths/hashes and stages media before the workspace is committed',async()=>{
 const images=memoryImages(),id=await storeScriptImage(png(),images),state=workspace(blocksToMarkdown([block('character',{imageId:id})]));
 const remote=new Map(),adapter=new CloudScriptMedia(images),binding={campaignId:'campaign',ownerId:'master'};let uploads=0;
 const client={storage:{from:bucket=>{assert.equal(bucket,'cris-images');return {download:async path=>remote.has(path)?{data:remote.get(path)}:{error:{status:404}},upload:async(path,blob)=>{uploads++;remote.set(path,blob);return {};}};}}};
 const manifest=await adapter.save(client,state,binding);assert.equal(uploads,1);assert.equal(scriptMediaReferences(state).size,1);assert.match(manifest[id].path,/campaign\/director-private\/master\/image-/);
 const receiver=new CloudScriptMedia(memoryImages()),row={campaign_id:'campaign',owner_id:'master',media:{scripts:manifest}};
 const staged=await receiver.load(client,state,row);assert.equal(staged.length,1);assert.equal(receiver.images.values.size,0);
 const bad=structuredClone(row);bad.media.scripts[id].path='other-campaign/public/image';await assert.rejects(receiver.load(client,state,bad),/privada/);
 remote.set(manifest[id].path,new Blob(['wrong'],{type:'image/png'}));await assert.rejects(receiver.load(client,state,row));
});

test('the actual Café des Lilas demo controls create, present, save, reopen and export an isolated scene',()=>domTest(async s=>{
 s.editor.destroy();
 const html=readFileSync(new URL('./fixtures/cafe-des-lilas-rich.html',import.meta.url),'utf8');
 s.root.innerHTML=html.slice(html.indexOf('<main>'),html.indexOf('<script type="module">'));
 localStorage.setItem(STORAGE_KEY,'existing workspace must stay unchanged');let downloaded;
 const demo=await mountCafeDemo({images:s.images,storage:localStorage,
  fetcher:async url=>({ok:true,blob:async()=>new Blob([readFileSync(url)],{type:String(url).endsWith('.png')?'image/png':'image/jpeg'})}),
  download:(blob,name)=>downloaded={blob,name}});
 try{
  assert.match(demo.markdown,/Colette Bernard/);assert.equal(s.images.values.size,4);
  assert.ok(s.w.document.querySelector('#script .scene-character'));assert.ok(s.w.document.querySelector('#script [data-script-image]'));
  s.w.document.querySelector('#edit').click();s.w.document.querySelector('#insert').value='character';s.w.document.querySelector('#add').click();
  assert.ok(demo.editor);let characters=0;walkBlocks(demo.editor.blocks,b=>{if(b.type==='character')characters++;});assert.equal(characters,3);
  const saved=demo.markdown;s.w.document.querySelector('#read').click();assert.equal(s.w.document.querySelectorAll('#script .scene-character').length,3);
  s.w.document.querySelector('#reopen').click();assert.equal(demo.markdown,saved);
  await s.w.document.querySelector('#export').onclick();assert.equal(downloaded.name,'cafe-des-lilas-demonstracao.json');
  const backup=JSON.parse(await downloaded.blob.text());assert.equal(backup.state.schemaVersion,6);assert.equal(Object.keys(backup.scriptMedia).length,4);
  assert.equal(localStorage.getItem(STORAGE_KEY),'existing workspace must stay unchanged');
 }finally{demo.close();}
},[]));
