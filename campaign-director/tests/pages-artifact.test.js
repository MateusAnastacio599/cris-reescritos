import test from 'node:test';
import assert from 'node:assert/strict';
import {isPublicRuntimeFile} from '../scripts/build-pages-artifact.mjs';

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
