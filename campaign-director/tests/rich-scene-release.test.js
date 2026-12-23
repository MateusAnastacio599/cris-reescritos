import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const dist=fileURLToPath(new URL('../dist/',import.meta.url));
const cards=JSON.parse(readFileSync(new URL('./fixtures/card-details-release.json',import.meta.url),'utf8'));
const repair=JSON.parse(readFileSync(new URL('./fixtures/history-repair-release.json',import.meta.url),'utf8'));
const polish=JSON.parse(readFileSync(new URL('./fixtures/document-polish-release.json',import.meta.url),'utf8'));
const release=JSON.parse(readFileSync(new URL('./fixtures/rich-scene-release.json',import.meta.url),'utf8'));

test('the complete editor release refreshes every affected dependency and its app entry',()=>{
 const affected=new Set([...release.modules,...polish.modules,...repair.modules,...cards.modules].map(name=>resolve(dist,name)));
 for(const name of readdirSync(dist).filter(name=>name.endsWith('.js'))){
  const path=resolve(dist,name),source=readFileSync(path,'utf8');
  for(const m of source.matchAll(/(?:from\s*|import\s*\(\s*)['"]([^'"]+\.js(?:\?[^'"]*)?)['"]/g)){
   const ref=m[1];if(!ref.startsWith('.'))continue;
   const target=resolve(dirname(path),ref.split('?')[0]);
   if(affected.has(target)){assert.equal(ref.split('?')[1],'v='+(cards.modules.includes(target.split('/').at(-1))?cards.version:repair.modules.includes(target.split('/').at(-1))?repair.version:polish.modules.includes(target.split('/').at(-1))?polish.version:release.version),name+' → '+ref);assert.ok(affected.has(path),'Versioned parent: '+name);}
  }
 }
 const index=readFileSync(resolve(dist,'index.html'),'utf8');assert.ok(index.includes('app.js?v='+cards.version));assert.ok(index.includes('scene-blocks.css?v='+release.version));assert.ok(index.includes('document-polish.css?v='+cards.version));
 for(const name of ['editor.js','storage.js','markdown.js','scene-blocks-editor.js','script-media.js'])assert.ok(affected.has(resolve(dist,name)),name);
});
