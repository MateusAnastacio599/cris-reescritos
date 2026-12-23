import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM,VirtualConsole} from 'jsdom';
import {BlockEditor} from '../dist/editor.js';
import {scriptColors} from '../dist/editor-colors.js';
import {newSceneBlock} from '../dist/scene-blocks-model.js';
import {parseBlocks,blocksToMarkdown,renderReadBlocks} from '../dist/markdown.js';
import {scriptMediaReferences,storeScriptImage} from '../dist/script-media.js';
import {publicImageURL} from '../dist/image-url-policy.js';
import {importImageURL} from '../dist/image-url-import.js';
import {openImagePicker} from '../dist/image-picker.js';
import {mountSceneReading} from '../dist/script-scene-reading.js';
import {initialState,saveState,loadState,exportWorkspace,importWorkspace,STORAGE_KEY} from '../dist/storage.js';
import {cafeDesLilasRich} from './fixtures/cafe-des-lilas-rich.js';
const node=(type,props={})=>({...newSceneBlock(type),...props});
const picture=()=>new Blob([readFileSync(new URL('./fixtures/cinematic-studio/alpha-probe.png',import.meta.url))],{type:'image/png'});
const memoryImages=()=>{const values=new Map();return {values,get:async id=>values.get(id),putAll:async entries=>entries.forEach(([id,b])=>values.set(id,b))};};
const settle=async condition=>{for(let n=0;n<150;n++){if(condition())return;await new Promise(r=>setTimeout(r,4));}assert.fail('UI did not settle');};
async function withUI(run,blocks=[node('character',{title:'Colette',age:'56',role:'Proprietária',description:'Preocupada.'})]){
 const errors=[],console=new VirtualConsole();console.on('jsdomError',e=>errors.push(e.message));
 const dom=new JSDOM('<main class="document-card"><article id="editor"></article></main>',{url:'https://qa.invalid',pretendToBeVisual:true,virtualConsole:console}),w=dom.window;
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;};
 w.Range.prototype.getBoundingClientRect=()=>({top:10,left:10,bottom:30,width:100,height:20});w.HTMLElement.prototype.scrollIntoView=function(){};
 const globals={window:w,document:w.document,DOMParser:w.DOMParser,AbortController:w.AbortController,getSelection:()=>w.getSelection(),innerWidth:1280,innerHeight:900,localStorage:w.localStorage,fetch:async()=>new Response(picture(),{headers:{'content-type':'image/png'}})};
 const saved=new Map(Object.keys(globals).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));for(const [k,value] of Object.entries(globals))Object.defineProperty(globalThis,k,{value,configurable:true,writable:true});
 const images=memoryImages(),cues=[],root=w.document.querySelector('#editor');let editor,reading;
 try{
  editor=new BlockEditor(root,{blocks:structuredClone(blocks),pages:[],images,triggers:[{id:'fx',name:'Efeito'}],onChange(){},onCue:id=>cues.push(id),onClue:()=>cues.push('clue')});
  await run({editor,root,w,images,cues,setReading:value=>reading=value});assert.deepEqual(errors,[],'No unhandled UI errors');
 }finally{reading?.close();editor?.destroy();for(const d of w.document.querySelectorAll('dialog')){d.querySelector('[data-close]')?.click();d.remove();}w.close();for(const [k,d]of saved)d?Object.defineProperty(globalThis,k,d):delete globalThis[k];}
}

test('ten soft document colors retain all legacy tokens and round-trip background/text values',()=>{
 assert.deepEqual(scriptColors.map(([v])=>v),['none','gray','brown','orange','yellow','green','blue','purple','pink','red']);
 for(const value of ['red','yellow','green','blue','purple']){
  const old={type:'toggle',title:'Legado',background:value,text:'**literal**'};
  assert.deepEqual(parseBlocks(blocksToMarkdown([old]))[0],old);
 }
 for(const [color] of scriptColors){if(color==='none')continue;
  const group=node('group',{title:'Rotina',background:color,blocks:[{type:'paragraph',text:`<!--cris:color:${color}:none-->Informação<!--/cris:color-->`}]});
  assert.deepEqual(parseBlocks(blocksToMarkdown([group])),[group]);assert.match(renderReadBlocks([group]),new RegExp('data-cris-ink="'+color+'"'));
 }
});

test('NPC properties live in the contextual menu, away from the document body',()=>withUI(s=>{
 assert.equal(s.root.querySelector('.scene-inline-options'),null);assert.equal(s.root.querySelector('[data-remove-image]'),null);
 assert.equal(s.root.querySelector('[data-scene-field=initialOpen]'),null);assert.equal(s.root.querySelector('[data-scene-field=description]').tagName,'TEXTAREA');
 s.root.querySelector('[data-scene-menu]').click();const menu=s.w.document.querySelector('#blockPopover');assert.ok(menu.querySelector('[data-scene-field=initialOpen]'));assert.ok(menu.querySelector('.context-color-menu'));
 const opening=menu.querySelector('[data-scene-field=initialOpen]');opening.value='true';opening.dispatchEvent(new s.w.Event('change',{bubbles:true}));assert.equal(s.editor.blocks[0].initialOpen,true);assert.deepEqual(s.cues,[]);
 const role=menu.querySelector('[data-scene-field=role]');role.value='Dona do café';role.dispatchEvent(new s.w.InputEvent('input',{bubbles:true,inputType:'insertText'}));assert.equal(s.root.querySelector('[data-scene-field=role]').value,'Dona do café');
}));

test('columns expose swatches/reorder/accessible ratios; widths travel with the column',()=>withUI(s=>{
 const options=s.root.querySelector('.script-columns-options');assert.equal(options.open,false);assert.equal(options.querySelector('select'),null);assert.equal(options.querySelectorAll('[data-column-color]').length,20);
 options.open=true;options.querySelector('.column-settings-entry').open=true;
 options.querySelector('[data-column-color=pink][data-column-id="0"]').click();assert.equal(s.editor.blocks[0].columns[0].background,'pink');
 const handle=s.root.querySelector('[data-column-divider]');handle.dispatchEvent(new s.w.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));assert.deepEqual(s.editor.blocks[0].columns.map(c=>c.width),[56,44]);
 options.querySelector('[data-column-move="1"][data-column-id="0"]').click();assert.deepEqual(s.editor.blocks[0].columns.map(c=>c.width),[44,56]);assert.equal(s.editor.blocks[0].columns[1].background,'pink');
 s.editor.undo(-1);assert.deepEqual(s.editor.blocks[0].columns.map(c=>c.width),[56,44]);s.editor.undo(1);assert.deepEqual(s.editor.blocks[0].columns.map(c=>c.width),[44,56]);assert.deepEqual(s.cues,[]);
},[{type:'columns',version:2,columns:[{width:55,blocks:[node('character',{title:'Colette',initialOpen:true})]},{width:45,blocks:[node('character',{title:'Hugo',initialOpen:false})]}]}]));

test('column divider drag and slider preserve an exact total without altering nested cards',()=>withUI(s=>{
 const before=structuredClone(s.editor.blocks[0].columns.map(c=>c.blocks)),grid=s.root.querySelector('.script-column-grid'),handle=s.root.querySelector('[data-column-divider]');
 Object.defineProperty(grid,'clientWidth',{value:1012});handle.setPointerCapture=()=>{};
 handle.onpointerdown({button:0,pointerId:1,clientX:100,preventDefault(){}});handle.onpointermove({pointerId:1,clientX:200});handle.onpointerup({pointerId:1});
 assert.deepEqual(s.editor.blocks[0].columns.map(c=>c.width),[60,40]);const slider=s.root.querySelector('[data-column-slider]');slider.value='35';slider.onchange();assert.deepEqual(s.editor.blocks[0].columns.map(c=>c.width),[35,65]);assert.deepEqual(s.editor.blocks[0].columns.map(c=>c.blocks),before);
},[{type:'columns',version:2,columns:[{width:50,blocks:[node('character')]},{width:50,blocks:[node('character')]}]}]));

test('information groups reuse the full editor and remain non-collapsible with optional headers',()=>withUI(s=>{
 const group=s.editor.blocks[0];assert.equal(group.title,'');assert.equal(group.background,'gray');assert.equal(s.root.querySelector('[data-scene-expand]'),null);
 const child=s.editor.containers.children.get(0);child.add(1,'cue');child.add(2,'disclosure');assert.deepEqual(s.cues,[]);
 const md=s.editor.serialize();assert.deepEqual(parseBlocks(md),s.editor.blocks);const html=renderReadBlocks(s.editor.blocks);assert.match(html,/scene-info-group/);assert.match(html,/data-inline-cue="fx"/);assert.equal(html.includes('scene-group-title'),false);
},[node('group')]));

test('portrait zoom opens a local viewer without expanding a card or firing a cue',()=>withUI(async s=>{
 const id=await storeScriptImage(picture(),s.images);s.editor.blocks[0].imageId=id;s.editor.render();
 const expanded=s.editor.isBlockOpen(s.editor.blocks[0]),target=s.root.querySelector('[data-image-view]');target.click();
 await settle(()=>s.w.document.querySelector('.script-image-viewer img')?.hidden===false);
 assert.equal(s.editor.isBlockOpen(s.editor.blocks[0]),expanded);assert.deepEqual(s.cues,[]);
 const dialog=s.w.document.querySelector('.script-image-viewer');dialog.dispatchEvent(new s.w.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
 assert.equal(s.w.document.querySelector('.script-image-viewer'),null);assert.equal(s.w.document.activeElement,target);
}));

test('gallery viewer navigates with arrows, closes outside and preserves disclosure state',()=>withUI(async s=>{
 const id=await storeScriptImage(picture(),s.images);s.editor.destroy();const blocks=[node('gallery',{blocks:[node('character',{imageId:id}),node('image',{imageId:id,alt:'Quadro'})]})];
 s.root.innerHTML=renderReadBlocks(blocks);const reading=mountSceneReading(s.root,{markdown:()=>blocksToMarkdown(blocks),save:()=>assert.fail('Viewing cannot save'),images:s.images});s.setReading(reading);
 const details=s.root.querySelector('details'),portrait=s.root.querySelector('[data-image-view]');portrait.click();await settle(()=>s.w.document.querySelector('.script-image-viewer img')?.hidden===false);
 assert.equal(details.open,false);let dialog=s.w.document.querySelector('.script-image-viewer');assert.equal(dialog.querySelector('[data-image-count]').textContent,'1 / 2');
 dialog.dispatchEvent(new s.w.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));await settle(()=>dialog.querySelector('img').alt==='Quadro');assert.equal(dialog.querySelector('[data-image-count]').textContent,'2 / 2');
 dialog.dispatchEvent(new s.w.MouseEvent('click',{bubbles:true}));assert.equal(s.w.document.querySelector('.script-image-viewer'),null);assert.deepEqual(s.cues,[]);
},[]));

test('URL preview and confirmation import bytes and original reference, with no automatic external reload',()=>withUI(async s=>{
 let fetched=0;globalThis.fetch=async(url,options)=>{fetched++;assert.equal(options.credentials,'omit');assert.equal(options.referrerPolicy,'no-referrer');assert.equal(options.redirect,'error');return new Response(picture(),{headers:{'content-type':'image/png'}});};
 s.root.querySelector('[data-scene-menu]').click();s.w.document.querySelector('[data-property-action=images]').click();
 const dialog=s.w.document.querySelector('.script-image-picker');dialog.querySelector('[data-tab=url]').click();const url=dialog.querySelector('input[type=url]');url.value='https://images.example.com/portrait.png';url.dispatchEvent(new s.w.Event('input',{bubbles:true}));
 await dialog.querySelector('[data-preview]').onclick();assert.equal(s.images.values.size,0);assert.equal(s.editor.blocks[0].imageId,'');assert.equal(dialog.querySelector('.image-url-preview').hidden,false);
 await dialog.querySelector('[data-confirm]').onclick();assert.equal(s.w.document.querySelector('.script-image-picker'),null);assert.equal(s.editor.blocks[0].sourceUrl,'https://images.example.com/portrait.png');assert.equal(s.images.values.size,1);
 const state=initialState();state.campaigns[0].pages[0].scenes[0].markdown=s.editor.serialize();saveState(state);assert.equal(state.schemaVersion,5);const md=loadState().campaigns[0].pages[0].scenes[0].markdown;assert.equal(parseBlocks(md)[0].sourceUrl,s.editor.blocks[0].sourceUrl);
 const blob=await exportWorkspace(state,true,s.images),target=memoryImages(),isolated=new Map();const restored=await importWorkspace(await blob.text(),target,{storage:{getItem:k=>isolated.get(k),setItem:(k,v)=>isolated.set(k,v)}});assert.equal(restored.schemaVersion,5);assert.equal(scriptMediaReferences(restored).size,1);assert.equal(target.values.size,1);
 s.editor.render();await s.editor.scriptImages.hydrate(s.root);assert.equal(fetched,1);assert.deepEqual(s.cues,[]);
}));

test('URL picker cancel leaves the editor and media untouched; preview never confirms itself',()=>withUI(async s=>{
 let accepted=0;const picker=openImagePicker({fetcher:async()=>new Response(picture(),{headers:{'content-type':'image/png'}}),onFiles:async()=>true,onURL:async()=>accepted++});
 picker.dialog.querySelector('input[type=url]').value='https://images.example.com/a.png';await picker.dialog.querySelector('[data-preview]').onclick();picker.dialog.querySelector('[data-cancel]').click();assert.equal(accepted,0);assert.equal(s.images.values.size,0);assert.equal(s.editor.blocks[0].imageId,'');
}));

test('external image policy rejects local/authenticated/non-image URLs and reports CORS without a proxy',async()=>{
 for(const url of ['file:///etc/passwd','data:image/png;base64,AA==','javascript:alert(1)','http://localhost/x','http://127.1/x','http://2130706433/x','http://169.254.169.254/x','http://[::1]/x','http://10.0.0.1/x','http://service.internal/x','https://user:password@example.com/x'])assert.throws(()=>publicImageURL(url),url);
 assert.equal(publicImageURL('https://images.example.com/a.png').hostname,'images.example.com');
 await assert.rejects(importImageURL('https://images.example.com/a.png',{fetcher:async()=>{throw new TypeError('Failed to fetch');}}),/CORS/);
 await assert.rejects(importImageURL('https://images.example.com/a.png',{fetcher:async()=>new Response('<svg/>',{headers:{'content-type':'image/svg+xml'}})}),/PNG, JPG ou WebP/);
});

test('streaming external imports enforce byte limits before storing or decoding',async()=>{
 let cancelled=false;
 await assert.rejects(importImageURL('https://images.example.com/large.png',{fetcher:async()=>({ok:true,headers:new Headers({'content-type':'image/png'}),body:{getReader:()=>({read:async()=>({done:false,value:new Uint8Array(8*1024*1024+1)}),cancel:async()=>cancelled=true,releaseLock(){}})}})}),/8 MB/);
 assert.equal(cancelled,true);
 await assert.rejects(importImageURL('https://images.example.com/large.png',{fetcher:async()=>new Response('',{headers:{'content-type':'image/png','content-length':String(9*1024*1024)}})}),/8 MB/);
});

test('schema fence upgrades only new capabilities and preserves legacy workspace/color values',()=>withUI(s=>{
 const state=initialState(),scene=state.campaigns[0].pages[0].scenes[0];
 scene.markdown=blocksToMarkdown([{type:'toggle',title:'Anterior',text:'literal',background:'blue'}]);saveState(state);assert.equal(state.schemaVersion,3);
 scene.markdown=blocksToMarkdown([node('character')]);saveState(state);assert.equal(state.schemaVersion,4);
 scene.markdown=blocksToMarkdown([node('group',{title:'Luc e Íris'})]);saveState(state);assert.equal(state.schemaVersion,5);
 assert.equal(loadState().schemaVersion,5);assert.ok(localStorage.getItem(STORAGE_KEY));
}));

test('Café demo contains side-by-side independent states and three information groups without campaign writes',()=>{
 const scene=cafeDesLilasRich(),columns=scene.blocks.find(b=>b.type==='columns');assert.deepEqual(columns.columns.map(c=>c.width),[55,45]);assert.deepEqual(columns.columns.map(c=>c.blocks[0].initialOpen),[true,false]);
 assert.equal(columns.columns[0].blocks[0].blocks.filter(b=>b.type==='group').length,3);assert.deepEqual(parseBlocks(blocksToMarkdown(scene.blocks)),scene.blocks);
 const css=readFileSync(new URL('../dist/document-polish.css',import.meta.url),'utf8');assert.match(css,/\.script-column-grid\{align-items:start\}/);assert.match(css,/object-fit:contain/);assert.match(css,/@container \(max-width:650px\)/);
 // These are implementation contracts, not screenshots or proof of real layout.
});
