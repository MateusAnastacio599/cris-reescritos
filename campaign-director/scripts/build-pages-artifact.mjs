// DEPLOY-HYGIENE-01: publish only tracked runtime assets; never alter source files.
import {execFileSync} from 'node:child_process';
import {copyFileSync,existsSync,lstatSync,mkdirSync,rmSync,statSync} from 'node:fs';
import {dirname,extname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export const repoRoot=resolve(fileURLToPath(new URL('../../',import.meta.url)));
export const pagesRoot=join(repoRoot,'build','pages');

const rootFiles=new Set([
  '404.html','CNAME','.nojekyll','robots.txt','sitemap.xml',
  'index.html','cris.css','cris.js','cris-logo.png','cris-logo-large.png',
  'favicon.ico','favicon.png','manifest.webmanifest','sw.js',
  'board-assets.js','board-library.js','case-archive-data.js','case-archive.js',
  'case-boards.js','case-records.js','document-presentation.js',
  'integration-bridge.js','media-output.js','notice-attention.js',
  'notice-contract.js','notice-drafts.js','notifications.css',
  'notifications.js','push-device.js','push-onboarding.js','sheet-model.js',
]);
const runtimePrefixes=['assets/','quadro/','lume/','campaign-director/dist/'];
const runtimeExtensions=new Set([
  '.html','.js','.mjs','.css','.json','.webmanifest',
  '.png','.jpg','.jpeg','.webp','.gif','.svg','.ico',
  '.mp3','.wav','.ogg','.webm','.mp4',
  '.woff','.woff2','.ttf','.otf','.b64',
]);

export function isPublicRuntimeFile(path){
  if(typeof path!=='string'||!path||path.includes('\\')||path.startsWith('/')||path.split('/').some(x=>x==='..'||x===''))return false;
  if(rootFiles.has(path))return true;
  return runtimePrefixes.some(prefix=>path.startsWith(prefix))&&runtimeExtensions.has(extname(path).toLowerCase());
}

export function trackedPaths(root=repoRoot){
  const tracked=execFileSync('git',['ls-files','-z','--cached'],{cwd:root,maxBuffer:16*1024*1024});
  return tracked.toString('utf8').split('\0').filter(Boolean);
}

export function buildPagesArtifact({root=repoRoot,out=pagesRoot,paths=trackedPaths(root)}={}){
  if(resolve(out)!==resolve(root,'build','pages'))throw Error('Pages output must stay under build/pages');
  const deployable=paths.filter(isPublicRuntimeFile).sort();
  const critical=['index.html','quadro/index.html','lume/index.html',
    'campaign-director/dist/index.html','campaign-director/dist/cris/index.html',
    'campaign-director/dist/cris/quadro/index.html',
    'campaign-director/dist/cinematic-campaign-cover.js',
    'campaign-director/dist/assets/campaign-cover/rain.png.b64',
    'campaign-director/dist/assets/campaign-cover/rain.webm.b64',
    'campaign-director/dist/assets/campaign-cover/reflections.png.b64'];
  for(const file of critical)if(!deployable.includes(file))throw Error('Required runtime entry missing: '+file);
  rmSync(out,{recursive:true,force:true});
  mkdirSync(out,{recursive:true});
  let bytes=0;
  for(const file of deployable){
    const source=join(root,...file.split('/'));
    if(!existsSync(source)||!lstatSync(source).isFile())throw Error('Tracked runtime file missing or not regular: '+file);
    const destination=join(out,...file.split('/'));
    mkdirSync(dirname(destination),{recursive:true});
    copyFileSync(source,destination);
    bytes+=statSync(source).size;
  }
  return {files:deployable.length,excluded:paths.length-deployable.length,bytes};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const result=buildPagesArtifact();
  console.log('Pages preparado: '+result.files+' arquivos, '+(result.bytes/1048576).toFixed(2)+' MiB; '+result.excluded+' arquivos de desenvolvimento fora do pacote.');
}
