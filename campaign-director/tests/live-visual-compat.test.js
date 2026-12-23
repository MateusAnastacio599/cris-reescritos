import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {CINEMATIC_BUILD,cinematicEnvironment,safeEnvironment,safeBuild} from '../dist/cinematic-compat.js';
import {CINEMATIC_FRAME_BUILD} from '../dist/cinematic-frame.js';
import {CINEMATIC_REMOTE_BUILD} from '../dist/cinematic-remote.js';
import {CINEMATIC_PRESENTATION_BUILD} from '../dist/cinematic-presentation.js';
import {CINEMATIC_PROTOCOL_BUILD} from '../dist/cinematic-protocol.js';
import {LIVE_BUILD} from '../../quadro/board-live.js';
const cardsModules=new Set(JSON.parse(readFileSync(new URL('./fixtures/card-details-release.json',import.meta.url),'utf8')).modules);
const polishModules=new Set(JSON.parse(readFileSync(new URL('./fixtures/document-polish-release.json',import.meta.url),'utf8')).modules);
const richModules=new Set(JSON.parse(readFileSync(new URL('./fixtures/rich-scene-release.json',import.meta.url),'utf8')).modules);
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
test('published graph refreshes Director UX modules and retains the compatible v4 renderer copies',()=>{
 for(const build of [CINEMATIC_PROTOCOL_BUILD,CINEMATIC_FRAME_BUILD,CINEMATIC_REMOTE_BUILD,CINEMATIC_PRESENTATION_BUILD,LIVE_BUILD])assert.equal(build,CINEMATIC_BUILD);
 const sessionModules=new Set(['cinematic-compat','cinematic-presentation','cinematic-remote','cinematic-playback-probe','cinematic-session-test']);
 const updatedModules=new Set(["cinematic-background-editor", "cinematic-camera-editor", "cinematic-direction-editor", "cinematic-editor", "cinematic-layers-editor", "cinematic-studio-geometry", "cinematic-studio-gestures", "cinematic-studio-preview", "cinematic-studio-properties", "cinematic-studio-timeline", "cinematic-studio-ui", "cinematic-studio-units"]);
 const workspaceModules=new Set(["cinematic-studio-presets","cinematic-file-card","cinematic-scene-ui","cinematic-background-editor", "cinematic-camera-editor", "cinematic-direction-editor", "cinematic-editor", "cinematic-layers-editor", "cinematic-studio-properties", "cinematic-studio-ui", "cinematic-studio-units", "cinematic-workspace"]);
 const studioModules=new Set(['cinematic-editor','cinematic-layers-editor','cinematic-studio-ui','cinematic-background-editor','cinematic-import','cinematic-studio-properties','cinematic-crud','cinematic-file-card']);
 const webmModules=new Set(['cinematic-video','cinematic-media','cinematic-composition','cinematic-frame','cinematic-editor','cinematic-layers-editor','cinematic-background-editor','cinematic-crud','cinematic-cues','cinematic-file-card','cinematic-import','cinematic-media-cache','cinematic-prewarm','cinematic-remote','cinematic-sequence','cinematic-studio-properties']);
 const directorModules=new Set(['cinematic-scene-ui','cinematic-sequence','cinematic-link','cinematic-editor','cinematic-layers-editor','cinematic-import']);
 for(const file of readdirSync(new URL('../dist/',import.meta.url)).filter(x=>x.endsWith('.js'))){const source=read('../dist/'+file);for(const match of source.matchAll(/from\s*['"]\.\/(cinematic-[\w-]+)\.js([^'"]*)/g)){const expected=['cinematic-studio-geometry','cinematic-studio-gestures'].includes(match[1])?'studioux02':match[1]==='cinematic-video-import'?'autofallback01':workspaceModules.has(match[1])?'studioux01c':['cinematic-frame','cinematic-composition','cinematic-editor','cinematic-layers-editor'].includes(match[1])?'mobilefit01':studioModules.has(match[1])?'studioux01a':directorModules.has(match[1])?'directorux03':match[1]==='cinematic-media'&&['cloud-cinematic-media.js','cinematic-import.js'].includes(file)?'cloudreliability01':CINEMATIC_BUILD;assert.equal(match[2],cardsModules.has(match[1]+'.js')?'?v=carddetails01':polishModules.has(match[1]+'.js')?'?v=documentpolish01':richModules.has(match[1]+'.js')?'?v=richsceneblocks01':['cinematic-crud','cinematic-readiness','cinematic-prewarm','cinematic-remote','cinematic-scene-ui','cinematic-sequence','cinematic-editor'].includes(match[1])?'?v=liveperformance02':['cinematic-playback-probe', 'cinematic-editor', 'cinematic-image-variant', 'cinematic-prewarm', 'cinematic-remote', 'cinematic-scene-ui', 'cinematic-sequence'].includes(match[1])?'?v=liveperformance01':['cinematic-campaign-cover'].includes(match[1])?'?v=atmospheric01':sessionModules.has(match[1])?'?v=sessionreliability01':updatedModules.has(match[1])?'?v=studioux02':'?v='+expected+(webmModules.has(match[1])?'-webm01':'')+(['cinematic-editor','cinematic-layers-editor'].includes(match[1])?'-autofallback01':''),file+' -> '+match[1]);}}
 for(const dir of ['../../quadro/','../integration-main/quadro/','../dist/cris/quadro/']){
  for(const name of ['Halloween2026-1.css','board-room-ui.js','board-room.css','board-live.js'])assert.equal(read(dir+name),read('../../quadro/'+name));
  const html=read(dir+'index.html');assert.ok(html.includes('board-room.css?v=sessionreliability01'));assert.ok(html.includes('Halloween2026-1.css?v='+CINEMATIC_BUILD));assert.ok(html.includes('cinematic.css?v=liveperformance02'));assert.ok(!html.includes('live01b3'));assert.ok(html.includes('board-cinematic.js?v=liveperformance02'));assert.match(read(dir+'board-cinematic.js'),/cinematic-frame.js\?v=mobilefit01/);
 }
 assert.ok(read('../dist/cris/quadro/index.html').includes('../../cinematic.css?v=liveperformance02'));
 assert.match(read('../../quadro/board-live.js'),/cinematic:4,cinematicBuild:LIVE_BUILD/);
 assert.match(read('../dist/index.html'),/app.js\?v=carddetails01/);
 assert.match(read('../dist/cinematic.css'),/cinematic-studio.css\?v=studioux02/);
 // No new service worker asset cache or data purge is needed to update modules.
 assert.doesNotMatch(read('../../sw.js'),/caches\.|addEventListener\(['"]fetch/);
});
test('environment diagnostics distinguish standalone and browser without exposing the user agent',()=>{
 const env={navigator:{userAgent:'Mozilla secret Chrome/100.2 Device=private'},matchMedia:()=>({matches:false}),isSecureContext:true,crypto:{subtle:{}},AbortController(){},AbortSignal:{prototype:{}}};
 const browser=cinematicEnvironment(env);assert.equal(browser.mode,'browser');assert.equal(browser.browser,'Chrome/100');assert.equal(browser.abortCheck,false);env.matchMedia=()=>({matches:true});const pwa=cinematicEnvironment(env);assert.equal(pwa.mode,'standalone');assert.equal(safeEnvironment({...pwa,token:'secret'}).token,undefined);assert.equal(safeEnvironment({mode:'invalid'}),null);assert.equal(safeBuild('token=secret'),'unknown');assert.equal(JSON.stringify(browser).includes('private'),false);
});
test('lighting clips camera overscan to its composition and legacy action CSS excludes the modern palette',()=>{
 const css=read('../dist/cinematic.css');assert.match(css,/\.cinematic-frame \.cinematic-world\{overflow:hidden\}/);assert.match(css,/cinematic-light-darkness/);assert.match(css,/cinematic-light-vignette/);
 assert.match(read('../../quadro/Halloween2026-1.css'),/#vwJoin:not\(\.cris-room-entry\) \.card > button:not\(\[data-c\]\)/);
 assert.match(read('../../quadro/board-room-ui.js'),/b.dataset.c=color/);
});

test('eight cursor choices retain their individual values, selection and persisted callback on reopening',async t=>{
 const previous={document:globalThis.document,window:globalThis.window};t.after(()=>{for(const [k,v] of Object.entries(previous))if(v===undefined)delete globalThis[k];else globalThis[k]=v;});
 class Node{constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.dataset={};this.props={};const set=new Set();this.classList={add:(...xs)=>xs.forEach(x=>set.add(x)),toggle:(x,on)=>on?set.add(x):set.delete(x),contains:x=>set.has(x)};this.style={setProperty:(k,v)=>this.props[k]=v};}append(...nodes){this.children.push(...nodes);}setAttribute(k,v){this.attrs[k]=v;}}
 const body=new Node('body');globalThis.document={body,querySelector:()=>null,createElement:tag=>new Node(tag)};globalThis.window={};
 const {mountRoomUI}=await import('../../quadro/board-room-ui.js');let saved='#e8b04a',calls=0;const entry={binding:{read:()=>null}},callbacks={color:()=>saved,setColor:c=>{saved=c;calls++;}};
 const find=(node,id)=>node.id===id?node:node.children.map(n=>find(n,id)).find(Boolean);
 const first=mountRoomUI({role:'client',entry,callbacks}).showEntry(),colors=find(first,'vwCores');assert.equal(colors.children.length,8);assert.equal(new Set(colors.children.map(b=>b.props['--c'])).size,8);
 colors.children[6].onclick();assert.equal(calls,1);assert.equal(saved,'#3fd6b0');assert.equal(colors.children.filter(b=>b.attrs['aria-pressed']==='true').length,1);assert.equal(colors.children[6].classList.contains('on'),true);
 const second=mountRoomUI({role:'client',entry,callbacks}).showEntry();assert.equal(find(second,'vwCores').children[6].attrs['aria-pressed'],'true');
});

// Updating a leaf URL alone leaves cached parents pointing at the old validator.
test('every affected module parent refreshes its dependency URL through both entry pages',()=>{
 const dist=fileURLToPath(new URL('../dist/',import.meta.url)),board=fileURLToPath(new URL('../../quadro/',import.meta.url));
 const paths=[...readdirSync(dist).filter(n=>n.endsWith('.js')||n==='index.html').map(n=>resolve(dist,n)),...['board-cinematic.js','index.html'].map(n=>resolve(board,n))],edges=new Map();
 for(const path of paths){const refs=[];for(const match of readFileSync(path,'utf8').matchAll(/(?:from\s*|import\s*\(\s*|(?:src|href)=)["']([^"']+\.js(?:\?[^"']*)?)["']/g)){const value=match[1];if(value.includes('://')||value.startsWith('/'))continue;const target=resolve(dirname(path),value.split('?')[0]);if(existsSync(target))refs.push({target,value});}edges.set(path,refs);}
 const changed=new Set([resolve(dist,'cinematic-video.js')]);let prior;
 do{prior=changed.size;for(const [path,refs]of edges)if(refs.some(r=>changed.has(r.target)))changed.add(path);}while(prior!==changed.size);
 assert.ok(changed.has(resolve(dist,'index.html')));assert.ok(changed.has(resolve(board,'index.html')));
 for(const [path,refs]of edges)for(const ref of refs)if(changed.has(ref.target))assert.ok(ref.value.endsWith('?v=carddetails01')||ref.value.endsWith('?v=historyrepair01')||ref.value.endsWith('?v=documentpolish01')||ref.value.endsWith('?v=richsceneblocks01')||ref.value.endsWith('?v=liveperformance02')||ref.value.endsWith('?v=liveperformance01')||(['app.js','cinematic-editor.js','cinematic-campaign-cover.js'].includes(ref.target.split('/').at(-1))&&ref.value.endsWith('?v=atmospheric01'))||ref.value.endsWith('-webm01')||ref.value.endsWith('?v=webm01')||ref.value.endsWith('-autofallback01')||ref.value.endsWith('?v=autofallback01')||ref.value.endsWith('?v=studioux02')||ref.value.endsWith('?v=sessionreliability01'),path+' -> '+ref.value);
});
