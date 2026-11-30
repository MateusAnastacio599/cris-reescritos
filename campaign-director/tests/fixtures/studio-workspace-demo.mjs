// Production UI, disposable data. Never deploy the generated directory.
import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,copyFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
const dest=resolve(process.argv[2]||'');if(!process.argv[2])throw Error('Informe um diretório novo.');
const run=spawnSync(process.execPath,[new URL('./director-ux03-demo.mjs',import.meta.url).pathname,dest],{encoding:'utf8'});if(run.status)throw Error(run.stderr);
const web=join(dest,'public'),app=join(web,'campaign-director/dist/app.js');
writeFileSync(app,readFileSync(app,'utf8')+'\nwindow.STUDIO_QA={scene:()=>structuredClone(scene()),open:openSceneCinematic,state:()=>structuredClone(state)};\n');
copyFileSync(new URL('./studio-workspace-qa.js',import.meta.url),join(web,'studio-workspace-qa.js'));
let html=readFileSync(join(web,'index.html'),'utf8');html=html.replace('<nav>','<nav><button id="workspaceQA">Testar workspace</button><button id="workspaceOpen">Abrir cena de captura</button><select id="workspaceSize" aria-label="Viewport QA"><option>1280x950</option><option>1920x1080</option><option>1440x900</option><option>1366x768</option><option>768x1024</option><option>390x844</option></select>');html+='<pre id="workspaceResults" style="max-height:350px;overflow:auto"></pre><script type="module" src="studio-workspace-qa.js"></script>';writeFileSync(join(web,'index.html'),html);
mkdirSync(join(dest,'.openai'),{recursive:true});writeFileSync(join(dest,'.openai/hosting.json'),JSON.stringify({static:{directory:'public'}}));console.log(dest);
