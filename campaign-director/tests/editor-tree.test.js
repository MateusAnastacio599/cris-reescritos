import test from 'node:test';
import assert from 'node:assert/strict';
import {scopeAt,blockAt,walkBlocks,editTree,blockPath,mapSelection,TREE_LIMITS} from '../dist/editor-tree.js';
import {EditorHistory} from '../dist/editor-model.js';
import {blocksToMarkdown,parseBlocks,renderReadBlocks} from '../dist/markdown.js';
import {initialState,exportWorkspace,importWorkspace,saveState,loadState} from '../dist/storage.js';
import {cafeDesLilasCore,unknownMarker} from './fixtures/cafe-des-lilas-core.js';

const scope=[3,'columns',0,'blocks',0,'blocks'];
const validate=blocksToMarkdown;
const edit=(blocks,command)=>editTree(blocks,command,{validate});

test('recursive addressing shares the existing blocks and leaves unknown nodes opaque',()=>{
  const blocks=cafeDesLilasCore(),paths=[];
  walkBlocks(blocks,(_,path)=>paths.push(path));
  assert.equal(scopeAt(blocks,scope),blocks[3].columns[0].blocks[0].blocks);
  assert.equal(blockAt(blocks,[...scope,1]).text,'Colette está preocupada.');
  assert.ok(paths.some(path=>JSON.stringify(path)===JSON.stringify([...scope,2])));
  assert.deepEqual(blockPath(3,null,{layout:3,column:0,block:0,child:1}),[...scope,1]);
  const future=[{type:'future',blocks:[{type:'paragraph',text:'Opaque'}],metadata:{keep:true}}],seen=[];
  walkBlocks(future,node=>seen.push(node));assert.equal(seen.length,1);
  assert.throws(()=>scopeAt(future,[0,'blocks']),TypeError);
  editTree(future,{kind:'splice',scope:[],at:1,insert:[{type:'paragraph',text:'Novo'}]});
  assert.deepEqual(future[0],{type:'future',blocks:[{type:'paragraph',text:'Opaque'}],metadata:{keep:true}});
});

test('the core addresses arbitrary depth without enabling a new persisted format',()=>{
  const blocks=[{type:'toggle',title:'A',blocks:[{type:'toggle',title:'B',blocks:[{type:'paragraph',text:'C'}]}]}];
  const path=[0,'blocks',0,'blocks',0];
  editTree(blocks,{kind:'patch',path,changes:{text:'Editado'}});
  assert.equal(blockAt(blocks,path).text,'Editado');
  const before=structuredClone(blocks);
  assert.throws(()=>edit(blocks,{kind:'patch',path,changes:{text:'Não salvar'}}),TypeError);
  assert.deepEqual(blocks,before); // v2 still rejects nested toggles until Stage 2.
});

test('nested editing, paste, removal and reorder are atomic and preserve sibling/cue identity',()=>{
  const blocks=cafeDesLilasCore(),cue=blocks[1],legacy=blocks[2],sibling=blocks[3].columns[1];
  edit(blocks,{kind:'patch',path:[...scope,1],changes:{text:'**Abalada**, mas prestativa.'}});
  const pasted=[{type:'h3',text:'Luc e Íris'},{type:'paragraph',text:'Aguardar os jogadores.'}];
  edit(blocks,{kind:'splice',scope,at:2,remove:1,insert:pasted});
  pasted[0].text='Mutação externa';
  assert.equal(blockAt(blocks,[...scope,2]).text,'Luc e Íris');
  const moving=blockAt(blocks,[...scope,3]);
  edit(blocks,{kind:'move',from:[...scope,3],scope,at:0});
  assert.equal(blockAt(blocks,[...scope,0]),moving);
  edit(blocks,{kind:'splice',scope,at:2,remove:1});
  assert.equal(blocks[1],cue);assert.equal(blocks[2],legacy);assert.equal(blocks[3].columns[1],sibling);
  assert.equal(cue.triggerId,'cafe-ambience');
  assert.deepEqual(parseBlocks(blocksToMarkdown(blocks)),blocks);
});

test('moves rebase both endpoints, including when removal shifts the destination ancestor',()=>{
  const blocks=cafeDesLilasCore(),original=structuredClone(blocks);
  const selection={anchor:{path:[1],offset:1},focus:{path:[1],offset:5},backward:true};
  const result=edit(blocks,{kind:'move',from:[1],scope:[3,'columns',1,'blocks'],at:1});
  assert.deepEqual(result.path,[2,'columns',1,'blocks',1]);
  const moved=mapSelection(selection,result);
  assert.deepEqual(moved.anchor.path,result.path);assert.equal(moved.focus.offset,5);assert.equal(moved.backward,true);
  assert.equal(blockAt(blocks,result.path).triggerId,'cafe-ambience');
  assert.deepEqual(result.mapPath([3,'columns',0,'blocks',0]),[2,'columns',0,'blocks',0]);
  assert.deepEqual(result.mapPath([3,'columns',1,'blocks',1]),[2,'columns',1,'blocks',2]);
  assert.equal(original[1].triggerId,blockAt(blocks,result.path).triggerId);
});

test('removed selections fall back locally, empty scopes do not produce invalid carets',()=>{
  const blocks=cafeDesLilasCore(),selection={anchor:{path:[...scope,1],offset:99},focus:{path:[...scope,2],offset:0}};
  const result=edit(blocks,{kind:'splice',scope,at:1,remove:2});
  assert.deepEqual(mapSelection(selection,result),{anchor:{path:[...scope,0],offset:0},focus:{path:[...scope,0],offset:0}});
  const empty=edit(blocks,{kind:'splice',scope,at:0,remove:1});
  assert.equal(mapSelection({anchor:{path:[...scope,0]},focus:{path:[...scope,0]}},empty),null);
});

test('invalid paths, cycles, oversized trees and incompatible paste cannot partially alter content',()=>{
  for(const command of [
    {kind:'move',from:[3],scope,at:0},
    {kind:'move',from:[1],scope,at:0}, // cue is not legal in a v2 toggle
    {kind:'splice',scope,at:1,remove:1,insert:[{type:'cue',triggerId:'bad',text:'Não inserir'}]},
    {kind:'splice',scope,at:90,remove:0,insert:[]},
    {kind:'patch',path:[3,'columns',0,'blocks',99],changes:{text:'X'}},
    {kind:'patch',path:[0],changes:JSON.parse('{"__proto__":{"polluted":true}}')},
  ]){
    const blocks=cafeDesLilasCore(),before=structuredClone(blocks),cue=blocks[1];
    assert.throws(()=>edit(blocks,command));assert.deepEqual(blocks,before);assert.equal(blocks[1],cue);
  }
  assert.throws(()=>scopeAt(cafeDesLilasCore(),[3,'__proto__']),TypeError);
  const cyclic={type:'toggle',title:'Cycle',blocks:[]};cyclic.blocks.push(cyclic);
  assert.throws(()=>walkBlocks([cyclic],()=>{}),TypeError);
  assert.throws(()=>walkBlocks(Array.from({length:TREE_LIMITS.blocks+1},()=>({type:'paragraph',text:''})),()=>{}),TypeError);
  let deep={type:'paragraph',text:''};for(let i=0;i<TREE_LIMITS.depth+1;i++)deep={type:'toggle',title:'',blocks:[deep]};
  assert.throws(()=>walkBlocks([deep],()=>{}),TypeError);
});

test('full-path history separates layouts, nested children and cells and owns its bookmarks',()=>{
  const blocks=cafeDesLilasCore(),history=new EditorHistory(blocks);
  const other=structuredClone(blocks[3]);blocks.push(other);
  history.record(blocks,3,false,1);
  for(const [at,path,text] of [[100,[...scope,1],'A'],[200,[...scope,2],'B'],[300,[5,'columns',0,'blocks',0,'blocks',1],'C']]){
    edit(blocks,{kind:'patch',path,changes:{text}});
    history.record(blocks,path[0],true,at,null,{path});
  }
  assert.equal(history.entries.length,5);
  assert.equal(blockAt(history.move(-1).blocks,[5,'columns',0,'blocks',0,'blocks',1]).text,'Colette está preocupada.');
  assert.deepEqual(history.move(1).path,[5,'columns',0,'blocks',0,'blocks',1]);
  const bookmark={path:[...scope,1],startOffset:2,cell:{row:0,col:1}};
  history.remember(bookmark);bookmark.path[0]=999;bookmark.cell.col=999;
  assert.equal(history.entries.at(-1).bookmark.path[0],3);assert.equal(history.entries.at(-1).bookmark.cell.col,1);
  const scoped=cafeDesLilasCore(),h=new EditorHistory(scoped);
  for(const [layout,time] of [[3,100],[0,200]]){
    scoped[0].text=String(time);h.record(scoped,0,true,time,null,{layout,column:0,block:0});
  }
  assert.equal(h.entries.length,3); // previous history key omitted layout
});

test('undo and redo round-trip nested structural operations without changing legacy markers or cue IDs',()=>{
  let blocks=cafeDesLilasCore();const initial=structuredClone(blocks),history=new EditorHistory(blocks),versions=[blocksToMarkdown(blocks)];
  for(const command of [
    {kind:'patch',path:[...scope,1],changes:{text:'Abalada'}},
    {kind:'splice',scope,at:1,insert:[{type:'paragraph',text:'Aguardar'}]},
    {kind:'move',from:[...scope,3],scope,at:0},
    {kind:'splice',scope,at:2,remove:1},
  ]){const result=edit(blocks,command);history.record(blocks,3,false,1,null,{path:result.path});versions.push(blocksToMarkdown(blocks));}
  for(let i=versions.length-2;i>=0;i--){blocks=history.move(-1).blocks;assert.equal(blocksToMarkdown(blocks),versions[i]);}
  assert.deepEqual(blocks,initial);
  for(let i=1;i<versions.length;i++){blocks=history.move(1).blocks;assert.equal(blocksToMarkdown(blocks),versions[i]);}
  assert.equal(blocks[2].text,initial[2].text);assert.equal(blocks[1].triggerId,'cafe-ambience');
});

test('unknown markers survive local persistence and workspace backup without conversion',async()=>{
  const blocks=cafeDesLilasCore(),futureV1='<!--cris:toggle:v1 {"title":"Legado","text":"Texto","future":{"keep":true}}-->';
  const futureColumns='<!--cris:columns:v2 {"columns":[],"future":true}-->';
  for(const marker of [unknownMarker,futureV1,futureColumns])assert.equal(blocksToMarkdown(parseBlocks(marker)),marker);
  blocks.push(...parseBlocks(futureV1),...parseBlocks(futureColumns));
  const values=new Map(),previous=globalThis.localStorage;
  globalThis.localStorage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
  try{
    const workspace=initialState(),scene=workspace.campaigns[0].pages[0].scenes[0];scene.markdown=blocksToMarkdown(blocks);
    saveState(workspace);assert.equal(loadState().campaigns[0].pages[0].scenes[0].markdown,scene.markdown);
    const restored=await importWorkspace(await (await exportWorkspace(workspace)).text());
    assert.deepEqual(parseBlocks(restored.campaigns[0].pages[0].scenes[0].markdown),blocks);
    assert.equal((renderReadBlocks(blocks).match(/data-inline-cue=/g)??[]).length,2);
    assert.throws(()=>blocksToMarkdown([{type:'future',text:'Do not discard',payload:{keep:true}}]),TypeError);
    assert.throws(()=>blocksToMarkdown([{type:'paragraph',text:'Do not discard',payload:{keep:true}}]),TypeError);
  }finally{if(previous===undefined)delete globalThis.localStorage;else globalThis.localStorage=previous;}
});
