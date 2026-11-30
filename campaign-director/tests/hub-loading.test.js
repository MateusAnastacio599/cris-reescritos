import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {JSDOM} from 'jsdom';
const html=readFileSync(new URL('../integration-main/quadro/index.html',import.meta.url),'utf8');
const source=readFileSync(new URL('../integration-main/quadro/board-startup.js',import.meta.url),'utf8');
function fixture(){
 const dom=new JSDOM(html,{runScripts:'outside-only',url:'https://example.test/quadro/'}),{window:w}=dom;
 const timers=new Map();let next=0,clock=0;
 w.setTimeout=fn=>{timers.set(++next,fn);return next;};w.clearTimeout=id=>timers.delete(id);Object.defineProperty(w.performance,'now',{value:()=>clock});
 w.eval(source);return {dom,w,doc:w.document,timers,tick:()=>clock+=150,boot:w.CRIS_BOARD_BOOT};
}
test('real board HTML waits for explicit ready, has indeterminate progress and scoped thematic form',()=>{
 const f=fixture();try{
  assert.equal(f.doc.querySelector('progress').hasAttribute('value'),false);assert.equal(f.doc.querySelectorAll('[data-boot-phase]').length,5);
  f.boot.stage('Recebendo imagens…','files');assert.ok(f.doc.body.classList.contains('cris-loading'));assert.equal(f.doc.querySelector('[data-boot-phase=files]').dataset.state,'active');
  f.boot.fail('Snapshot incompleto');assert.equal(f.doc.querySelector('.cris-loading-actions').hidden,false);assert.ok(f.doc.body.classList.contains('cris-loading'));
  f.doc.querySelector('[data-wait]').click();assert.equal(f.doc.querySelector('.cris-loading-actions').hidden,true);assert.equal(f.timers.size,1);
  f.boot.ready();assert.equal(f.doc.body.classList.contains('cris-loading'),false);assert.equal(f.timers.size,0);
 }finally{f.boot.dispose();f.dom.window.close();}
});
test('mouse/touch stamps are decorative, throttled, bounded and reset on ready/reconnect/dispose',()=>{
 const f=fixture();try{
  const paper=f.doc.querySelector('.cris-loading-paper');paper.getBoundingClientRect=()=>({left:0,top:0,width:500,height:300});
  const touch=()=>paper.dispatchEvent(new f.w.MouseEvent('pointerdown',{bubbles:true,button:0,clientX:70,clientY:80}));
  touch();touch();assert.equal(f.doc.querySelectorAll('.cris-loading-stamp').length,1);
  for(let i=0;i<30;i++){f.tick();touch();}assert.equal(f.doc.querySelectorAll('.cris-loading-stamp').length,16);
  f.boot.ready();f.tick();touch();assert.equal(f.doc.querySelectorAll('.cris-loading-stamp').length,0);
  f.boot.sync('Reconectando');f.tick();touch();assert.equal(f.doc.querySelectorAll('.cris-loading-stamp').length,1);assert.equal(f.timers.size,1);
  f.boot.dispose();assert.equal(f.timers.size,0);f.tick();touch();f.boot.sync();assert.equal(f.doc.querySelectorAll('.cris-loading-stamp').length,0);
  const css=readFileSync(new URL('../integration-main/quadro/board-startup.css',import.meta.url),'utf8');assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
 }finally{f.dom.window.close();}
});
test('keyboard stamping and slow-network recovery do not prematurely release the board',()=>{
 const f=fixture();try{
  const paper=f.doc.querySelector('.cris-loading-paper');paper.dispatchEvent(new f.w.KeyboardEvent('keydown',{key:' ',bubbles:true,cancelable:true}));assert.equal(f.doc.querySelectorAll('.cris-loading-stamp').length,1);
  [...f.timers.values()][0]();assert.equal(f.doc.querySelector('.cris-loading-actions').hidden,false);assert.match(f.doc.querySelector('[role=status]').textContent,/demorando/);assert.ok(f.doc.body.classList.contains('cris-loading'));
  f.w.dispatchEvent(new f.w.Event('pagehide'));assert.equal(f.timers.size,0);
 }finally{f.dom.window.close();}
});
test('back-forward cache restores pending startup without retaining timers or duplicating stamp listeners',()=>{
 const f=fixture();try{
  const hide=new f.w.Event('pagehide');Object.defineProperty(hide,'persisted',{value:true});f.w.dispatchEvent(hide);assert.equal(f.timers.size,0);
  const show=new f.w.Event('pageshow');Object.defineProperty(show,'persisted',{value:true});f.w.dispatchEvent(show);assert.equal(f.timers.size,1);assert.ok(f.doc.body.classList.contains('cris-loading'));
  const paper=f.doc.querySelector('.cris-loading-paper');paper.dispatchEvent(new f.w.KeyboardEvent('keydown',{key:' ',bubbles:true,cancelable:true}));assert.equal(f.doc.querySelectorAll('.cris-loading-stamp').length,1);
 }finally{f.boot.dispose();f.dom.window.close();}
});
