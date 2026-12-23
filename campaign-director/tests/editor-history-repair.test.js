import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {BlockEditor} from '../dist/editor.js';
import {blocksToMarkdown,parseBlocks} from '../dist/markdown.js';
import {newSceneBlock} from '../dist/scene-blocks-model.js';

const scene=()=>[
 {type:'h2',text:'Investigação'},
 {type:'paragraph',text:'**Como funciona?** Uma cena com *possibilidades*.'},
 {type:'list',text:'**Investigar:** escolha um ponto.'},
 {type:'list',text:'*Examinar:* procure uma pista.'},
 {type:'numbered',number:3,text:'<!--cris:u-->Interagir<!--/cris:u-->'},
 {type:'paragraph',text:'Nem tudo precisa de um teste.'},
 {type:'cue',text:'Ambiente',triggerId:'ambiente'},
];
async function withEditor(run,blocks=scene()){
 const dom=new JSDOM('<main class="document-card"><div class="editor-toolbar"><button id="bold">B</button><button id="undo">↶</button></div><div id="editor"></div></main><input id="unrelated">',{pretendToBeVisual:true}),w=dom.window;
 const globals={window:w,document:w.document,DOMParser:w.DOMParser,AbortController:w.AbortController,getSelection:()=>w.getSelection(),innerHeight:900,innerWidth:1200};
 const previous=new Map(Object.keys(globals).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 for(const [k,value]of Object.entries(globals))Object.defineProperty(globalThis,k,{configurable:true,writable:true,value});
 w.Range.prototype.getBoundingClientRect=()=>({top:0,bottom:0,left:0,width:0,height:0});
 const saves=[],cues=[];let editor;
 try{
  editor=new BlockEditor(w.document.querySelector('#editor'),{blocks:structuredClone(blocks),pages:[],triggers:[],onChange:md=>saves.push(md),onCue:id=>cues.push(id)});
  const select=(field,start=0,end=start)=>{const host=field.closest('[contenteditable]');host.focus();const range=w.document.createRange();range.selectNodeContents(field);const nodes=[];const walker=w.document.createTreeWalker(field,4);let n;while(n=walker.nextNode())nodes.push(n);const point=offset=>{for(const node of nodes){if(offset<=node.length)return [node,offset];offset-=node.length;}return [field,field.childNodes.length];};w.getSelection().setBaseAndExtent(...point(start),...point(end));};
  const field=(i,host=editor)=>host.ownField(`[data-block="${i}"]:not([data-child])`);
  const key=(target,key='z',extra={})=>{const e=new w.KeyboardEvent('keydown',{key,ctrlKey:true,bubbles:true,cancelable:true,...extra});target.dispatchEvent(e);return e;};
  await run({editor,w,saves,cues,select,field,key});
 }finally{editor?.destroy();w.close();for(const [k,d]of previous)if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}
}

test('Ctrl+Z from toolbar owns history and redo restores exact headings, lists and emphasis',()=>withEditor(({editor,w,select,field,key,saves,cues})=>{
 const original=editor.serialize();select(field(1),0,14);editor.captureSelection(true);editor.format('underline');const formatted=editor.serialize();assert.notEqual(formatted,original);
 const button=w.document.querySelector('#bold');button.focus();assert.equal(key(button).defaultPrevented,true);assert.equal(editor.serialize(),original);
 assert.equal(key(button,'z',{shiftKey:true}).defaultPrevented,true);assert.equal(editor.serialize(),formatted);
 assert.deepEqual(parseBlocks(formatted),editor.blocks);assert.deepEqual(cues,[]);assert.equal(saves.length,3);
}));

test('native menu beforeinput is cancelled for every editing host and moves custom history once',()=>withEditor(({editor,w,field,select,saves})=>{
 const original=editor.serialize();editor.add(2,'divider');const after=editor.serialize();select(field(0));
 const event=new w.InputEvent('beforeinput',{inputType:'historyUndo',bubbles:true,cancelable:true});field(0).closest('.editor-text-run').dispatchEvent(event);
 assert.equal(event.defaultPrevented,true);assert.equal(editor.serialize(),original);assert.equal(saves.length,2);
 const redo=new w.InputEvent('beforeinput',{inputType:'historyRedo',bubbles:true,cancelable:true});field(0).closest('.editor-text-run').dispatchEvent(redo);assert.equal(editor.serialize(),after);assert.equal(saves.length,3);
}));

test('uncancellable browser undo cannot save flattened text or poison redo',()=>withEditor(({editor,w,field,select,saves})=>{
 const original=editor.serialize();editor.add(6,'divider');const added=editor.serialize();select(field(1));const host=field(1).closest('.editor-text-run');
 host.dispatchEvent(new w.InputEvent('beforeinput',{inputType:'historyUndo',bubbles:true,cancelable:false}));
 // Browser replays a stale DOM snapshot: all formatted content becomes plain.
 field(1).textContent='Como funciona? Uma cena com possibilidades.Investigar: escolha um ponto.Examinar: procure uma pista.';
 host.dispatchEvent(new w.InputEvent('input',{inputType:'historyUndo',bubbles:true}));
 assert.equal(editor.serialize(),original);assert.equal(saves.length,2);assert.equal(saves.some(md=>md.includes('possibilidades.Investigar')),false);
 editor.undo(1);assert.equal(editor.serialize(),added);assert.ok(editor.el.querySelector('.block-list strong'));assert.ok(editor.el.querySelector('.block-h2'));
}));

test('history input without beforeinput repairs DOM at the undo/redo boundaries without saving',()=>withEditor(({editor,w,field,select,saves})=>{
 const original=editor.serialize();select(field(1));const host=field(1).closest('.editor-text-run');field(1).textContent='flattened';host.dispatchEvent(new w.InputEvent('input',{inputType:'historyUndo',bubbles:true}));
 assert.equal(editor.serialize(),original);assert.equal(field(1).querySelector('strong').textContent,'Como funciona?');assert.equal(saves.length,0);
 editor.add(2,'divider');const added=editor.serialize();select(field(1));const run=field(1).closest('.editor-text-run');field(1).textContent='flattened again';run.dispatchEvent(new w.InputEvent('input',{inputType:'historyRedo',bubbles:true}));assert.equal(editor.serialize(),added);assert.equal(saves.length,1);
}));

test('unannounced DOM row corruption is discarded even without a noncancelable beforeinput',()=>withEditor(({editor,w,field,select,saves})=>{
 const original=editor.serialize();select(field(1));const host=field(1).closest('.editor-text-run');const first=host.children[0];host.append(first);field(1).textContent='invalid flattened row';
 host.dispatchEvent(new w.InputEvent('input',{inputType:'insertText',data:'x',bubbles:true}));
 assert.equal(editor.serialize(),original);assert.equal(saves.length,0);assert.ok(editor.el.querySelector('.block-list strong'));
}));

test('nested history is handled once; unrelated text inputs retain their native undo',()=>{
 const card=newSceneBlock('character');card.initialOpen=true;card.blocks=scene();return withEditor(({editor,w,field,select,key,saves,cues})=>{
  const nested=editor.containers.children.get(0),original=editor.serialize();nested.add(2,'divider');select(field(1,nested));assert.equal(key(field(1,nested).closest('.editor-text-run')).defaultPrevented,true);assert.equal(editor.serialize(),original);assert.equal(saves.length,2);
  const input=w.document.querySelector('#unrelated');input.focus();assert.equal(key(input).defaultPrevented,false);assert.equal(saves.length,2);assert.deepEqual(cues,[]);
 },[card]);
});

test('separator conversion preserves existing content and inserts no phantom paragraphs',()=>withEditor(({editor,field,select})=>{
 const original=structuredClone(editor.blocks),before=editor.serialize();select(field(1));editor.active=1;editor.setType('divider');
 assert.deepEqual(editor.blocks,[...original.slice(0,2),{type:'divider',text:''},...original.slice(2)]);const added=editor.serialize();assert.deepEqual(parseBlocks(added),editor.blocks);
 editor.undo(-1);assert.equal(editor.serialize(),before);editor.undo(1);assert.equal(editor.serialize(),added);
}));

test('Enter and Shift+Enter make only the requested break and preserve neighbouring formatting through undo',()=>withEditor(({editor,w,field,select})=>{
 const original=editor.serialize();select(field(5),3);let host=field(5).closest('.editor-text-run');
 host.dispatchEvent(new w.InputEvent('beforeinput',{inputType:'insertParagraph',bubbles:true,cancelable:true}));assert.equal(editor.blocks.length,scene().length+1);assert.equal(editor.blocks[5].text,'Nem');assert.equal(editor.blocks[6].text,' tudo precisa de um teste.');const split=editor.serialize();editor.undo(-1);assert.equal(editor.serialize(),original);editor.undo(1);assert.equal(editor.serialize(),split);
 editor.undo(-1);select(field(5),3);host=field(5).closest('.editor-text-run');host.dispatchEvent(new w.InputEvent('beforeinput',{inputType:'insertLineBreak',bubbles:true,cancelable:true}));assert.equal(editor.blocks.length,scene().length);assert.equal(editor.blocks[5].text,'Nem\n tudo precisa de um teste.');editor.undo(-1);assert.equal(editor.serialize(),original);
}));
