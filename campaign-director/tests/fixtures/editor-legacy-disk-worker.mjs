// Test-only process. Node Web Storage persists to a caller-provided temporary file.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {BlockEditor} from '../../dist/editor.js';
import {initialState,makeScene,saveState,loadState,exportWorkspace,importWorkspace,STORAGE_KEY} from '../../dist/storage.js';
import {blocksToMarkdown,parseBlocks} from '../../dist/markdown.js';
import {cafeDesLilasCore,unknownMarker} from './cafe-des-lilas-core.js';

const [phase,backupFile]=process.argv.slice(2);
globalThis.fetch=()=>{throw Error('Network disabled in isolated persistence QA');};
const original=cafeDesLilasCore(),expected=structuredClone(original);
expected[2].text+='\nCópia editada em isolamento.';
expected[3].columns[0].blocks[0].blocks[1].text='Colette: cópia isolada revisada.';
const expectedMarkdown=blocksToMarkdown(expected);
const sceneOf=state=>state.campaigns[0].pages[0].scenes[0];

function mount(markdown,onChange){
  const dom=new JSDOM('<main class="document-card"><div id="editor"></div></main>',{url:'https://director-qa.invalid/',pretendToBeVisual:true});
  const w=dom.window;
  Object.assign(globalThis,{window:w,document:w.document,DOMParser:w.DOMParser,AbortController:w.AbortController,
    getSelection:()=>w.getSelection(),innerHeight:900,innerWidth:1200});
  w.Range.prototype.getBoundingClientRect=()=>({top:0,bottom:0,left:0,width:0,height:0});
  const cues=[];
  const editor=new BlockEditor(w.document.querySelector('#editor'),{markdown,pages:[],triggers:[],onChange,onCue:id=>cues.push(id)});
  return {editor,w,cues,close(){editor.destroy();w.close();}};
}

if(phase==='write'){
  assert.equal(localStorage.getItem(STORAGE_KEY),null);
  const state=initialState(),scene=makeScene('Café des Lilas — cópia descartável');
  scene.id='qa-scene';scene.markdown=blocksToMarkdown(original);
  state.campaigns=[{id:'qa-campaign',title:'Homologação isolada',pages:[{id:'qa-page',title:'Cópia de roteiro legado',scenes:[scene]}]}];
  state.audioAssets=[];state.playlists=[];state.ambiences=[];
  Object.assign(state.ui,{campaignId:'qa-campaign',pageId:'qa-page',sceneId:'qa-scene'});
  saveState(state);
  const runtime=mount(scene.markdown,value=>{scene.markdown=value;saveState(state);});
  try{
    const {editor,w}=runtime;
    editor.el.querySelector('[data-toggle-button="2"]').click();
    const legacy=editor.el.querySelector('[data-toggle-field="text"][data-block="2"]');
    assert.equal(legacy.getAttribute('contenteditable'),'plaintext-only');
    legacy.textContent=expected[2].text;
    // jsdom has no layout-dependent innerText implementation. This is DOM QA,
    // explicitly not native-browser typing or a visual/scroll test.
    Object.defineProperty(legacy,'innerText',{value:legacy.textContent});
    legacy.dispatchEvent(new w.InputEvent('input',{bubbles:true,inputType:'insertText'}));
    const nested=editor.columns.layouts.get(3)[0];
    nested.el.querySelector('[data-toggle-button="0"]').click();
    const field=nested.el.querySelector('[data-child="1"]');
    field.textContent=expected[3].columns[0].blocks[0].blocks[1].text;
    w.getSelection().setBaseAndExtent(field.firstChild,5,field.firstChild,5);
    field.dispatchEvent(new w.InputEvent('input',{bubbles:true,inputType:'insertText'}));
    assert.equal(scene.markdown,expectedMarkdown);
    editor.undo(-1);assert.notEqual(scene.markdown,expectedMarkdown);
    editor.undo(1);assert.equal(scene.markdown,expectedMarkdown);
    assert.equal(loadState().campaigns[0].pages[0].scenes[0].markdown,expectedMarkdown);
    assert.deepEqual(runtime.cues,[]);
  }finally{runtime.close();}
  writeFileSync(backupFile,await (await exportWorkspace(state,false)).text(),{mode:0o600});
}else if(phase==='reload'||phase==='import'){
  let state;
  if(phase==='import'){
    assert.equal(localStorage.getItem(STORAGE_KEY),null);
    state=await importWorkspace(readFileSync(backupFile,'utf8'));
    const prior=localStorage.getItem(STORAGE_KEY);
    await assert.rejects(importWorkspace('{"state":{"schemaVersion":999}}'));
    assert.equal(localStorage.getItem(STORAGE_KEY),prior);
  }else state=loadState();
  assert.equal(state.campaigns.length,1);assert.equal(state.campaigns[0].id,'qa-campaign');
  assert.equal(sceneOf(state).markdown,expectedMarkdown);
  assert.deepEqual(parseBlocks(sceneOf(state).markdown),expected);
  assert.equal(parseBlocks(sceneOf(state).markdown)[4].text,unknownMarker);
  const runtime=mount(sceneOf(state).markdown,()=>assert.fail('Opening a copy must not autosave'));
  try{
    assert.equal(runtime.editor.serialize(),expectedMarkdown);
    assert.equal(runtime.editor.blocks[2].type,'toggle');
    assert.equal('blocks' in runtime.editor.blocks[2],false);
    assert.deepEqual(runtime.cues,[]);
  }finally{runtime.close();}
}else throw Error('Unknown isolated QA phase');

assert.deepEqual(cafeDesLilasCore(),original);
console.log(JSON.stringify({phase,status:'PASS',storage:'Node Web Storage on temporary disk file',realBrowser:false,
  legacyV1:true,nestedExistingFormat:true,unknownMarkerPreserved:true,cuesExecuted:0,productionTouched:false}));
