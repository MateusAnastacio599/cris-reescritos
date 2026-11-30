// Disposable, unauthenticated preview of the real loader source; no campaign data or network APIs.
// node campaign-director/tests/fixtures/hub-loading-preview.mjs /tmp/cris-hub-preview
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'../../..'),out=resolve(process.argv[2]||'/tmp/cris-hub-preview');
mkdirSync(out,{recursive:true});
const previous=file=>execFileSync('git',['show','6ff2294:'+file],{cwd:root,encoding:'utf8'});
for(const label of ['before','after']){
 const read=file=>label==='before'?previous(file):readFileSync(resolve(root,file),'utf8');
 const html=read('quadro/index.html'),start=html.lastIndexOf('<',html.indexOf('id="crisLoading"')),end=html.indexOf('<div id="view">',start);
 const css=label==='after'?read('quadro/board-startup.css'):'';
 const baseline='body{margin:0}body.cris-loading>#crisLoading{position:fixed;inset:0;display:grid;place-items:center;background:#1c1612;color:#e6d5b1;font:16px system-ui}body:not(.cris-loading)>#crisLoading{display:none}';
 writeFileSync(resolve(out,label+'.html'),'<!doctype html><html lang="pt-BR"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CRIS · '+label+' · prévia isolada</title><style>'+baseline+css+'</style><body class="cris-loading">'+html.slice(start,end)+'<script>'+read('quadro/board-startup.js')+'</script></body></html>');
}
console.log('Prévias descartáveis em '+out+'. Sirva a pasta por HTTP; nenhum login é necessário.');
