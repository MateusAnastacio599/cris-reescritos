import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
import {isPublicRuntimeFile,buildPagesArtifact} from '../scripts/build-pages-artifact.mjs';
import {verifyPagesArtifact} from '../scripts/verify-pages-artifact.mjs';

const allowed=[
  'index.html','sw.js','manifest.webmanifest','cris.js','board-assets.js',
  'assets/audio/samuel-briefing.mp3','assets/notification-icon-192.png',
  'lume/index.html','lume/assets/hero-lume.jpg',
  'quadro/index.html','quadro/quadro-cris-v7.js',
  'campaign-director/dist/index.html','campaign-director/dist/cris/quadro/index.html',
  'campaign-director/dist/cris/assets/audio/samuel-briefing.mp3',
  'campaign-director/dist/assets/cinematic/theater-corrected.png',
  'campaign-director/dist/assets/campaign-cover/rain.webm.b64',
  'campaign-director/dist/cinematic-campaign-cover.js',
  '404.html','CNAME','.nojekyll',
];
const denied=[
  '.github/workflows/pages.yml','.gitignore','README.md','VALIDACAO-V7.json',
  'publicar.bat','configurar-git.bat','assets/audio/README.txt',
  'lume/README.md','quadro/audios/README.txt',
  'campaign-director/README.md','campaign-director/package-lock.json',
  'campaign-director/.openai/hosting.json',
  'campaign-director/docs/evidence/test.png',
  'campaign-director/docs/validation/data.json',
  'campaign-director/tests/fixtures/test.html',
  'campaign-director/integration-main/quadro/quadro.js',
  'campaign-director/scripts/sync-live-board.mjs',
  'campaign-director/backend/index.js',
  'campaign-director/schema/private.sql',
  'campaign-director/dist/cris/.gitignore',
  'campaign-director/dist/cris/quadro/audios/README.txt',
  '/absolute/file.js','assets/../secret.js','assets\\hidden.js',
];

test('Pages allowlist includes CRIS, Quadro, LUME, Director and atmospheric overlays',()=>{
  for(const file of allowed)assert.equal(isPublicRuntimeFile(file),true,file);
});
test('Pages allowlist excludes docs, fixtures, backend, scripts and unsafe paths',()=>{
  for(const file of denied)assert.equal(isPublicRuntimeFile(file),false,file);
});

function fixture(){
  const root=mkdtempSync(join(tmpdir(),'cris-pages-'));
  function write(path,content){
    const full=join(root,...path.split('/'));
    mkdirSync(dirname(full),{recursive:true});
    writeFileSync(full,content);
  }
  write('index.html','<a href="quadro/">Quadro</a><a href="lume/">LUME</a><a href="campaign-director/dist/">Director</a>');
  write('quadro/index.html','<a href="../index.html">CRIS</a>');
  write('lume/index.html','<a href="../index.html">CRIS</a>');
  write('campaign-director/dist/index.html','<a href="cris/">CRIS</a>');
  write('campaign-director/dist/cris/index.html','<a href="quadro/">Quadro</a>');
  write('campaign-director/dist/cris/quadro/index.html','<a href="../">CRIS</a>');
  write('campaign-director/dist/cinematic-campaign-cover.js','export const preset = true;');
  for(const name of ['rain.png.b64','rain.webm.b64','reflections.png.b64'])
    write('campaign-director/dist/assets/campaign-cover/'+name,'dGVzdA==');
  write('campaign-director/docs/secret.json','{"notPublic":true}');
  write('campaign-director/tests/fixtures/not-public.png','not a public asset');
  execFileSync('git',['init','-q'],{cwd:root});
  execFileSync('git',['add','.'],{cwd:root});
  return {root,out:join(root,'build','pages')};
}

test('staged package preserves runtime routes and omits development fixtures',()=>{
  const options=fixture();
  try{
    const built=buildPagesArtifact(options);
    assert.equal(built.files,10);
    assert.equal(built.excluded,2);
    assert.equal(verifyPagesArtifact(options).files,10);
    assert.equal(readFileSync(join(options.out,'campaign-director/dist/cinematic-campaign-cover.js'),'utf8'),'export const preset = true;');
  }finally{rmSync(options.root,{recursive:true,force:true});}
});

test('verification refuses a staged asset whose bytes changed',()=>{
  const options=fixture();
  try{
    buildPagesArtifact(options);
    writeFileSync(join(options.out,'quadro/index.html'),'corrupted');
    assert.throws(()=>verifyPagesArtifact(options),/Staged file differs/);
  }finally{rmSync(options.root,{recursive:true,force:true});}
});
