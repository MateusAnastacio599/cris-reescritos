import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM,VirtualConsole} from 'jsdom';
import {BlockEditor} from '../dist/editor.js';
import {newSceneBlock,validSceneBlock} from '../dist/scene-blocks-model.js';
import {blocksToMarkdown,parseBlocks,renderReadBlocks} from '../dist/markdown.js';
import {initialState,exportWorkspace,importWorkspace,saveState,loadState} from '../dist/storage.js';
import {sceneIcons,sceneIcon} from '../dist/scene-icons.js';
import {isPublicRuntimeFile} from '../scripts/build-pages-artifact.mjs';

const node=(type,props={})=>({...newSceneBlock(type),...props});
async function domTest(blocks,run){
 const errors=[],console=new VirtualConsole();console.on('jsdomError',e=>errors.push(e.message));
 const dom=new JSDOM('<main class="document-card"><article id="editor"></article></main>',{pretendToBeVisual:true,url:'https://qa.invalid',virtualConsole:console}),w=dom.window;
 const values={window:w,document:w.document,DOMParser:w.DOMParser,AbortController:w.AbortController,getSelection:()=>w.getSelection(),innerWidth:1200,innerHeight:900,localStorage:w.localStorage};
 const saved=new Map(Object.keys(values).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));for(const [k,value]of Object.entries(values))Object.defineProperty(globalThis,k,{value,writable:true,configurable:true});
 w.Range.prototype.getBoundingClientRect=()=>({top:0,bottom:0,left:0,width:0,height:0});w.HTMLElement.prototype.scrollIntoView=function(){};
 const cues=[],changes=[];let editor;
 try{editor=new BlockEditor(w.document.querySelector('#editor'),{blocks:structuredClone(blocks),pages:[],triggers:[],onChange:md=>changes.push(md),onCue:id=>cues.push(id)});await run({editor,w,cues,changes});assert.deepEqual(errors,[]);}finally{editor?.destroy();w.close();for(const [k,d]of saved)d?Object.defineProperty(globalThis,k,d):delete globalThis[k];}
}

test('legacy descriptions remain appearance verbatim; interpretation is optional and italic in reading',()=>{
 const old=node('character',{title:'Colette',description:'Cabelos grisalhos. Maternal e comunicativa.'});assert.deepEqual(parseBlocks(blocksToMarkdown([old])),[old]);assert.equal(Object.hasOwn(old,'portrayal'),false);
 const dom=new JSDOM(renderReadBlocks([old]));assert.equal(dom.window.document.querySelector('.scene-card-description').textContent,old.description);assert.equal(dom.window.document.querySelector('.scene-card-portrayal'),null);
 const b={...old,portrayal:'Fala baixo. Faz uma pausa <script>.'};dom.window.document.body.innerHTML=renderReadBlocks([b]);const hint=dom.window.document.querySelector('em.scene-card-portrayal');assert.equal(hint.textContent,b.portrayal);assert.equal(hint.querySelector('script'),null);assert.equal(validSceneBlock(b),true);dom.window.close();
});

test('appearance and portrayal edit directly inside a nested NPC and undo/redo separately',()=>domTest([node('disclosure',{initialOpen:true,blocks:[node('character',{initialOpen:true,description:'Avental escuro.'})]})],({editor,w,cues})=>{
 const npc=()=>editor.containers.children.get(0).containers.children.get(0);let field=npc().el.closest('[data-rich-container]').querySelector('[data-scene-field=portrayal]');
 assert.ok(field);field.focus();field.value='Prestativa, mas evita falar de Luc.';field.dispatchEvent(new w.InputEvent('input',{bubbles:true,inputType:'insertText'}));
 assert.equal(editor.blocks[0].blocks[0].portrayal,field.value);const saved=editor.serialize();editor.undo(-1);assert.equal(Object.hasOwn(editor.blocks[0].blocks[0],'portrayal'),false);assert.equal(editor.blocks[0].blocks[0].description,'Avental escuro.');editor.undo(1);assert.equal(editor.serialize(),saved);assert.deepEqual(cues,[]);
}));

test('interest icon picker searches by Portuguese name, selects, resets and preserves discovery/history',()=>domTest([node('interest',{initialAvailable:false,discovered:false})],({editor,w,cues,changes})=>{
 const initial=editor.serialize();editor.el.querySelector('[data-scene-icon-menu]').click();let menu=w.document.querySelector('#blockPopover');assert.equal(menu.querySelector('.scene-icon-picker').open,true);
 const search=menu.querySelector('[data-icon-search]');search.value='Televisão';search.dispatchEvent(new w.Event('input',{bubbles:true}));const buttons=[...menu.querySelectorAll('.scene-icon-options button')];assert.equal(buttons.filter(b=>!b.hidden).length,1);assert.equal(buttons.find(b=>!b.hidden).dataset.pointIcon,'tv');
 const nativeUndo=new w.KeyboardEvent('keydown',{key:'z',ctrlKey:true,bubbles:true,cancelable:true});search.dispatchEvent(nativeUndo);assert.equal(nativeUndo.defaultPrevented,false);assert.equal(changes.length,0);
 const down=new w.KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true,cancelable:true});search.dispatchEvent(down);assert.equal(down.defaultPrevented,true);assert.equal(w.document.activeElement.dataset.pointIcon,'tv');
 menu.querySelector('[data-point-icon=tv]').click();assert.equal(editor.blocks[0].icon,'tv');assert.equal(editor.blocks[0].discovered,false);assert.equal(editor.blocks[0].initialAvailable,false);assert.ok(editor.el.querySelector('[data-scene-icon-menu] svg'));const selected=editor.serialize();editor.undo(-1);assert.equal(editor.serialize(),initial);editor.undo(1);assert.equal(editor.serialize(),selected);
 editor.el.querySelector('[data-scene-icon-menu]').click();menu=w.document.querySelector('#blockPopover');menu.querySelector('[data-point-icon=""]').click();assert.equal(editor.blocks[0].icon,'');assert.deepEqual(cues,[]);
}));

test('point icons are compact without images, escaped IDs never become arbitrary SVG, and chevrons use paths',()=>{
 const b=node('interest',{title:'Mesa de Íris',icon:'armchair'}),dom=new JSDOM(renderReadBlocks([b]));const doc=dom.window.document;
 assert.ok(doc.querySelector('.scene-interest-symbol svg'));assert.equal(doc.querySelector('.script-portrait'),null);assert.ok(doc.querySelector('.scene-card-chevron svg path'));assert.equal(doc.querySelector('.scene-card-chevron').textContent.trim(),'');
 const unknown={...b,icon:'future-icon'};assert.deepEqual(parseBlocks(blocksToMarkdown([unknown])),[unknown]);assert.ok(sceneIcon(unknown.icon).includes('<svg'));assert.equal(sceneIcon('<script>alert(1)</script>').includes('<script>'),false);assert.equal(new Set(sceneIcons.map(x=>x.id)).size,22);dom.window.close();
});

test('reading spacing overrides the column zero-margin rule without adding gallery margins',()=>{
 const blocks=[{type:'columns',version:2,columns:[{width:50,blocks:[node('character'),node('character')]},{width:50,blocks:[node('interest'),node('interest')]}]},node('gallery',{blocks:[node('interest'),node('interest')]})];
 const css=readFileSync(new URL('../dist/document-polish.css',import.meta.url),'utf8');const dom=new JSDOM('<style>'+css+'</style><article class="document-body">'+renderReadBlocks(blocks)+'</article>');const doc=dom.window.document;
 for(const column of doc.querySelectorAll('.script-column')){const cards=column.querySelectorAll(':scope>.scene-card');assert.equal(dom.window.getComputedStyle(cards[1]).getPropertyValue('margin-block-start'),'12px');}
 const gallery=doc.querySelector('.script-gallery-items>.scene-card');assert.notEqual(dom.window.getComputedStyle(gallery).getPropertyValue('margin-block-start'),'12px');dom.window.close();
});

test('schema 6 fences new metadata and preserves legacy formats and nested backup/import',()=>domTest([],async()=>{
 const state=initialState(),scene=state.campaigns[0].pages[0].scenes[0];scene.markdown=blocksToMarkdown([node('character',{description:'Antiga descrição'})]);saveState(state);assert.equal(state.schemaVersion,4);
 const blocks=[node('group',{blocks:[node('character',{description:'Aparência',portrayal:'Interpretar com calma.'}),node('interest',{icon:'coffee'})]}),{type:'toggle',title:'Legado',text:'**literal**'}];scene.markdown=blocksToMarkdown(blocks);saveState(state);assert.equal(state.schemaVersion,6);assert.equal(loadState().schemaVersion,6);
 const backup=await exportWorkspace(state),isolated=new Map();const restored=await importWorkspace(await backup.text(),undefined,{storage:{getItem:k=>isolated.get(k),setItem:(k,v)=>isolated.set(k,v)}});assert.equal(restored.schemaVersion,6);assert.deepEqual(parseBlocks(restored.campaigns[0].pages[0].scenes[0].markdown),blocks);
 scene.markdown=blocksToMarkdown([node('group')]);saveState(state);assert.equal(state.schemaVersion,6,'never downgrade an already upgraded workspace');
}));

test('the pinned icon subset ships its license in the runtime package without CDN or arbitrary SVG',()=>{
 const notice=JSON.parse(readFileSync(new URL('../dist/licenses/lucide.json',import.meta.url),'utf8'));assert.match(notice.source,/lucide-icons\/lucide\/tree\/[a-f0-9]{40}$/);assert.match(notice.license,/ISC License/);assert.match(notice.license,/MIT License/);assert.equal(isPublicRuntimeFile('campaign-director/dist/licenses/lucide.json'),true);
 const source=readFileSync(new URL('../dist/scene-icons.js',import.meta.url),'utf8');assert.doesNotMatch(source,/fetch\(|https:\/\/.*cdn|<script|foreignObject|onload=/);assert.equal(notice.icons.length,sceneIcons.length+1);
});
