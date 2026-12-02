// Independent release audit: references in the exact Pages artifact, no network or writes.
import {readFileSync,readdirSync} from 'node:fs';
import {join,relative,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const output=resolve(process.argv[2]||fileURLToPath(new URL('../../build/pages/',import.meta.url)));
function list(dir){
 const files=[];
 function walk(folder){for(const item of readdirSync(folder,{withFileTypes:true})){
  const path=join(folder,item.name);
  if(item.isDirectory())walk(path);
  else if(item.isFile())files.push(relative(dir,path).split(sep).join('/'));
  else throw Error('Unexpected entry: '+path);
 }}
 walk(dir);return files.sort();
}
const paths=list(output),available=new Set(paths),missing=[],counts={html:0,css:0,manifest:0,jsImports:0,jsNewURL:0};
function resolveTarget(raw,source){
 if(typeof raw!=='string')return null;
 const v=raw.trim().replace(/&amp;/gi,'&');
 if(!v||v.startsWith('#')||/^(?:[a-z][\w+.-]*:|\/\/)/i.test(v)||v.includes('\\'))return null;
 const url=new URL(v,'https://cris-preview.invalid/'+source);
 if(url.origin!=='https://cris-preview.invalid')return null;
 let path=decodeURIComponent(url.pathname).replace(/^\/+/, '');
 if(!path||path.endsWith('/'))path+='index.html';
 return path;
}
function check(source,kind,ref){
 const target=resolveTarget(ref,source);
 if(target){counts[kind]++;if(!available.has(target))missing.push({source,kind,ref,target});}
}
for(const path of paths){
 if(path.endsWith('.html')){
  const html=readFileSync(join(output,path),'utf8');
  for(const match of html.matchAll(/(?:src|href|poster)\s*=\s*["']([^"']+)["']/gi))check(path,'html',match[1]);
  for(const match of html.matchAll(/srcset\s*=\s*["']([^"']+)["']/gi))
   for(const entry of match[1].split(','))check(path,'html',entry.trim().split(/\s+/)[0]);
 }
 if(path.endsWith('.css')){
  const css=readFileSync(join(output,path),'utf8');
  for(const match of css.matchAll(/url\(\s*(["']?)(.*?)\1\s*\)/gis))check(path,'css',match[2]);
 }
 if(path.endsWith('.webmanifest')){
  const manifest=JSON.parse(readFileSync(join(output,path),'utf8'));
  for(const v of [manifest.start_url,...((manifest.icons||[]).map(i=>i.src)),...((manifest.screenshots||[]).map(i=>i.src))])
   if(v)check(path,'manifest',v);
 }
 if(path.endsWith('.js')||path.endsWith('.mjs')){
  const js=readFileSync(join(output,path),'utf8');
  for(const match of js.matchAll(/\b(?:from\s*|import\s*\(?\s*)["'](\.[^"']+)["']/g))check(path,'jsImports',match[1]);
  for(const match of js.matchAll(/new\s+URL\(\s*["'](\.[^"']+)["']\s*,\s*import\.meta\.url\s*\)/g))check(path,'jsNewURL',match[1]);
 }
}
const total=Object.values(counts).reduce((a,b)=>a+b,0);
console.log(JSON.stringify({files:paths.length,references:total,byType:counts,missing:missing.slice(0,30)},null,2));
if(missing.length)throw Error('Broken local resources in Pages artifact: '+missing.length+'. First: '+JSON.stringify(missing[0]));
