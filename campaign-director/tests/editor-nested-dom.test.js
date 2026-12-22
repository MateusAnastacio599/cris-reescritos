import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {BlockEditor} from '../dist/editor.js';
import {blocksToMarkdown,parseBlocks} from '../dist/markdown.js';
import {cafeDesLilasCore} from './fixtures/cafe-des-lilas-core.js';

async function withEditor(run){
  const dom=new JSDOM('<main class="document-card"><div id="editor"></div></main>',{pretendToBeVisual:true}),w=dom.window;
  const values={window:w,document:w.document,DOMParser:w.DOMParser,AbortController:w.AbortController,
    getSelection:()=>w.getSelection(),innerHeight:900,innerWidth:1200};
  const saved=new Map(Object.keys(values).map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
  for(const [key,value] of Object.entries(values))Object.defineProperty(globalThis,key,{value,configurable:true,writable:true});
  // jsdom exercises event ownership/selection, not layout or visual fidelity.
  w.Range.prototype.getBoundingClientRect=()=>({top:0,bottom:0,left:0,height:0,width:0});
  w.HTMLElement.prototype.scrollIntoView=function(){throw Error('Unexpected scroll request in visible test content');};
  let editor;const cues=[],changes=[];
  try{
    editor=new BlockEditor(w.document.querySelector('#editor'),{markdown:blocksToMarkdown(cafeDesLilasCore()),pages:[],
      triggers:[{id:'cafe-ambience',name:'Cafeteria'},{id:'cafe-sfx',name:'Efeito'}],onChange:value=>changes.push(value),onCue:id=>cues.push(id)});
    const column=n=>editor.columns.layouts.get(3)[n];
    const open=(host,index)=>host.el.querySelector(`[data-toggle-button="${index}"]`).click();
    const child=(host,n)=>host.el.querySelector(`[data-child="${n}"]`);
    const select=(field,start,end=start)=>{
      const host=field.closest('[contenteditable]');host.focus({preventScroll:true});
      if(!field.firstChild)field.append(w.document.createTextNode(''));
      w.getSelection().setBaseAndExtent(field.firstChild,start,field.firstChild,end);
    };
    const type=(host,field,text,offset)=>{
      select(field,offset);
      field.dispatchEvent(new w.InputEvent('beforeinput',{bubbles:true,cancelable:true,inputType:'insertText',data:text}));
      const node=field.firstChild;node.textContent=node.textContent.slice(0,offset)+text+node.textContent.slice(offset);
      select(field,offset+text.length);
      field.dispatchEvent(new w.InputEvent('input',{bubbles:true,inputType:'insertText',data:text}));
    };
    const paste=(field,text)=>{
      const event=new w.Event('paste',{bubbles:true,cancelable:true});
      Object.defineProperty(event,'clipboardData',{value:{getData:type=>type==='text/plain'?text:''}});
      field.dispatchEvent(event);assert.equal(event.defaultPrevented,true);
    };
    await run({w,editor,column,open,child,select,type,paste,cues,changes});
  }finally{
    editor?.destroy();w.close();
    for(const [key,descriptor] of saved){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}
  }
}

test('actual editor typing inside column/toggle restores the exact child selection through undo/redo',()=>withEditor(s=>{
  const {editor,column,open,child,select,type,w}=s;
  open(column(0),0);const field=child(column(0),1);select(field,8);type(column(0),field,'muito ',8);
  assert.equal(editor.blocks[3].columns[0].blocks[0].blocks[1].text,'Colette muito está preocupada.');
  assert.deepEqual(editor.history.entries.at(-1).path,[3,'columns',0,'blocks',0,'blocks',1]);
  assert.equal(editor.history.entries.length,2); // no duplicate bubbling to root
  column(0).undo(-1);
  assert.equal(editor.blocks[3].columns[0].blocks[0].blocks[1].text,'Colette está preocupada.');
  assert.equal(w.getSelection().anchorNode.parentElement.dataset.child,'1');assert.equal(w.getSelection().anchorOffset,8);
  assert.equal(column(0).el.querySelector('.script-toggle-content').hidden,false);
  column(0).undo(1);
  assert.equal(w.getSelection().anchorOffset,14);assert.equal(w.getSelection().anchorNode.parentElement.dataset.child,'1');
  assert.deepEqual(s.cues,[]);
}));

test('nested Enter, multiline paste, removal and history leave legacy and cue siblings intact',()=>withEditor(s=>{
  const {editor,column,open,child,select,w,paste}=s,original=structuredClone(editor.blocks);
  open(column(0),0);let field=child(column(0),1);select(field,7);
  field.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));
  assert.equal(editor.blocks[3].columns[0].blocks[0].blocks.length,4);
  field=child(column(0),2);select(field,0);paste(field,'## Informação\n\nFala de apoio');
  assert.equal(editor.blocks[3].columns[0].blocks[0].blocks[2].type,'h2');
  const beforeRemove=blocksToMarkdown(editor.blocks);
  column(0).el.querySelector('[data-child-menu="2"]').click();
  w.document.querySelector('[data-remove-child]').click();
  assert.equal(editor.blocks[3].columns[0].blocks[0].blocks[2].type,'paragraph');
  column(0).undo(-1);assert.equal(blocksToMarkdown(editor.blocks),beforeRemove);
  assert.deepEqual(editor.blocks[2],original[2]);assert.deepEqual(editor.blocks[3].columns[1],original[3].columns[1]);
  assert.deepEqual(parseBlocks(editor.serialize()),editor.blocks);assert.deepEqual(s.cues,[]);
}));

test('incompatible nested paste refuses the whole insertion, and preview fires one cue per click',()=>withEditor(s=>{
  const {editor,column,open,child,select,paste}=s;
  open(column(0),0);const field=child(column(0),1);select(field,2);
  const before=editor.serialize(),entries=editor.history.entries.length;
  paste(field,'Texto permitido\n\n[[cue:unexpected|Não inserir]]');
  assert.equal(editor.serialize(),before);assert.equal(editor.history.entries.length,entries);assert.deepEqual(s.cues,[]);
  column(1).el.querySelector('[data-preview-cue="1"]').click();assert.deepEqual(s.cues,['cafe-sfx']);
  editor.render();assert.deepEqual(s.cues,['cafe-sfx']);
  editor.undo(-1);assert.deepEqual(s.cues,['cafe-sfx']);
}));

test('moving a cue between column scopes preserves trigger ID and selection without triggering playback',()=>withEditor(s=>{
  const {editor,column,select}=s;
  const field=column(1).el.querySelector('[data-block="1"]');select(field,2);column(1).captureSelection(true);
  editor.columns.move(3,1,1,0,1);
  assert.equal(editor.blocks[3].columns[0].blocks[1].triggerId,'cafe-sfx');
  assert.equal(s.w.getSelection().anchorOffset,2);assert.deepEqual(s.cues,[]);
  editor.undo(-1);assert.equal(editor.blocks[3].columns[1].blocks[1].triggerId,'cafe-sfx');
  editor.undo(1);assert.equal(editor.blocks[3].columns[0].blocks[1].triggerId,'cafe-sfx');
  assert.equal(s.w.getSelection().anchorOffset,2);
  assert.deepEqual(s.cues,[]);
}));

test('nested reorder uses the existing block menu and undo restores the selected child',()=>withEditor(s=>{
  const {editor,column,open,child,select,w}=s;
  open(column(0),0);select(child(column(0),2),3,8);column(0).captureSelection(true);
  const before=editor.serialize();
  column(0).el.querySelector('[data-child-menu="2"]').click();
  w.document.querySelector('[data-move-child="-1"]').click();
  assert.equal(editor.blocks[3].columns[0].blocks[0].blocks[1].text,'Luc pagou um café para Íris.');
  editor.undo(-1);assert.equal(editor.serialize(),before);
  assert.equal(w.getSelection().anchorNode.parentElement.dataset.child,'2');
  assert.equal(w.getSelection().anchorOffset,3);assert.equal(w.getSelection().focusOffset,8);
  editor.undo(1);assert.equal(editor.blocks[3].columns[0].blocks[0].blocks[1].text,'Luc pagou um café para Íris.');
  assert.equal(w.getSelection().anchorNode.parentElement.dataset.child,'1');assert.equal(w.getSelection().focusOffset,8);
  assert.deepEqual(s.cues,[]);
}));

test('a selection crossing container boundaries cannot cut or replace private/special siblings',()=>withEditor(s=>{
  const {editor,column,open,child,w}=s;
  open(column(0),0);const first=child(column(0),1),last=column(1).el.querySelector('[data-block="1"]');
  w.getSelection().setBaseAndExtent(first.firstChild,1,last.firstChild,3);
  const before=editor.serialize(),event=new w.Event('cut',{bubbles:true,cancelable:true});
  Object.defineProperty(event,'clipboardData',{value:{setData(){throw Error('Unsafe cut');}}});
  first.dispatchEvent(event);assert.equal(event.defaultPrevented,true);assert.equal(editor.serialize(),before);assert.deepEqual(s.cues,[]);
}));

test('rapid edits in different root table cells keep separate undo addresses and caret positions',()=>withEditor(s=>{
  const {editor,type,w}=s;
  editor.add(editor.blocks.length,'table');const index=editor.blocks.length-1;
  const cell=col=>editor.el.querySelector(`[data-block="${index}"][data-cell-row="0"][data-cell-col="${col}"]`);
  const entries=editor.history.entries.length;
  type(editor,cell(0),'A',0);type(editor,cell(1),'B',0);
  assert.equal(editor.history.entries.length,entries+2);
  editor.undo(-1);assert.equal(editor.blocks[index].headers[1],'DT');
  assert.equal((w.getSelection().anchorNode.nodeType===1?w.getSelection().anchorNode:w.getSelection().anchorNode.parentElement).closest('[data-cell-col]').dataset.cellCol,'1');assert.equal(w.getSelection().anchorOffset,0);
  editor.undo(1);assert.equal(editor.blocks[index].headers[1],'BDT');
  assert.equal((w.getSelection().anchorNode.nodeType===1?w.getSelection().anchorNode:w.getSelection().anchorNode.parentElement).closest('[data-cell-col]').dataset.cellCol,'1');assert.equal(w.getSelection().anchorOffset,1);
}));

test('legacy recolhíveis remain literal, editable and versioned; presentation does not create edits',()=>withEditor(s=>{
  const {editor,column,open,w}=s,initial=editor.serialize(),pane=w.document.querySelector('.document-card');pane.scrollTop=120;
  open(editor,2);open(column(0),0);
  assert.equal(editor.serialize(),initial);assert.equal(s.changes.length,0);assert.equal(pane.scrollTop,120);
  assert.equal(editor.el.querySelector('[data-toggle-field="text"][data-block="2"]').getAttribute('contenteditable'),'plaintext-only');
  const field=column(1).el.querySelector('[data-toggle-field="text"][data-block="0"]');open(column(1),0);
  field.textContent='**Continua literal**';Object.defineProperty(field,'innerText',{value:field.textContent,configurable:true});
  field.dispatchEvent(new w.InputEvent('input',{bubbles:true,inputType:'insertText'}));
  assert.equal(editor.blocks[3].columns[1].blocks[0].text,'**Continua literal**');
  assert.match(editor.serialize(),/cris:toggle:v1/);assert.match(editor.serialize(),/cris:columns:v1/);
  assert.deepEqual(editor.blocks[2],cafeDesLilasCore()[2]);assert.deepEqual(s.cues,[]);
}));
