// Keep the deployed hub and the integration fixture on the same source/version.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'../..');
for(const file of ['index.html','cris.js','notifications.js','push-device.js','push-onboarding.js']){
 const source=readFileSync(resolve(root,file),'utf8');
 for(const target of ['campaign-director/integration-main/','campaign-director/dist/cris/']){
  const content=target.endsWith('dist/cris/')&&file==='index.html'?source.replace('href="campaign-director/dist/"','href="../"'):source;
  writeFileSync(resolve(root,target,file),content);
 }
}
console.log('Hub CRIS sincronizado: fonte → integração e distribuição.');
