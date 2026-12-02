// DEPLOY-HYGIENE-01: verify the staged artifact instead of trusting file names.
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {join,relative,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {isPublicRuntimeFile,pagesRoot,repoRoot,trackedPaths} from './build-pages-artifact.mjs';

function listFiles(folder){
  const result=[];
  function walk(dir){
    for(const entry of readdirSync(dir,{withFileTypes:true})){
      const name=join(dir,entry.name);
      if(entry.isDirectory())walk(name);
      else if(entry.isFile())result.push(relative(folder,name).split(sep).join('/'));
      else throw Error('Unexpected non-file in Pages package: '+name);
    }
  }
  walk(folder);
  return result.sort();
}
const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex');

function localTarget(value,page){
  const url=value.trim();
  if(!url||url.startsWith('#')||/^(?:[a-z][\w+.-]*:|\/\/)/i.test(url))return null;
  const resolved=new URL(url,'https://cris-pages.invalid/'+page);
  if(resolved.origin!=='https://cris-pages.invalid')return null;
  let path=decodeURIComponent(resolved.pathname).replace(/^\/+/, '');
  if(!path||path.endsWith('/'))path+='index.html';
  return path;
}

export function verifyPagesArtifact({root=repoRoot,out=pagesRoot,paths=trackedPaths(root)}={}){
  const expected=paths.filter(isPublicRuntimeFile).sort();
  const actual=listFiles(out);
  if(JSON.stringify(expected)!==JSON.stringify(actual)){
    const found=new Set(actual),wanted=new Set(expected);
    throw Error('Pages file list mismatch: missing '+(expected.filter(x=>!found.has(x)).join(', ')||'none')+
      '; unexpected '+(actual.filter(x=>!wanted.has(x)).join(', ')||'none'));
  }
  let bytes=0;
  for(const file of actual){
    const source=join(root,...file.split('/')),destination=join(out,...file.split('/'));
    bytes+=statSync(destination).size;
    if(hash(source)!==hash(destination))throw Error('Staged file differs from source: '+file);
  }
  for(const page of [
    'index.html','quadro/index.html','lume/index.html',
    'campaign-director/dist/index.html','campaign-director/dist/cris/index.html',
    'campaign-director/dist/cris/quadro/index.html',
  ]){
    if(!actual.includes(page))throw Error('Missing critical entrypoint: '+page);
    const html=readFileSync(join(out,...page.split('/')),'utf8');
    for(const match of html.matchAll(/(?:src|href)\s*=\s*["']([^"']+)["']/gi)){
      const target=localTarget(match[1],page);
      if(target&&!actual.includes(target))throw Error('Broken local asset in '+page+': '+match[1]+' -> '+target);
    }
  }
  for(const file of actual.filter(x=>x.endsWith('.js')||x.endsWith('.mjs'))){
    const code=readFileSync(join(out,...file.split('/')),'utf8');
    for(const match of code.matchAll(/\b(?:from\s*|import\s*)["'](\.[^"']+)["']/g)){
      const target=localTarget(match[1],file);
      if(target&&!actual.includes(target))throw Error('Broken relative JS import in '+file+': '+match[1]);
    }
  }
  const forbidden=actual.filter(p=>/^(?:\.github\/|campaign-director\/(?:docs|tests|integration-main|backend|schema|reference|scripts)\/)|(?:^|\/)(?:README\.md|package-lock\.json|\.gitignore)$/i.test(p));
  if(forbidden.length)throw Error('Development files exposed by Pages: '+forbidden.join(', '));
  return {files:actual.length,bytes};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const result=verifyPagesArtifact();
  console.log('Pages verificado: '+result.files+' arquivos, '+(result.bytes/1048576).toFixed(2)+' MiB, hashes, rotas HTML e imports relativos basicos conferidos.');
}
