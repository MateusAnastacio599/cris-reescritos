import {cinematicReadiness,updateCinematicIndicator} from './cinematic-readiness.js?v=liveperformance02';
import {cinematicItems,cinematicPrimary,remotePrewarmAllowed} from './cinematic-model.js?v=directorcinematic02';
const expandedScenes=new WeakMap();
// Preparation uses the existing sequence; the existing inline cue owns presentation.
export function mountSceneCinematic(root,{scene,save,sequence,stop=()=>{},presentation=()=>({}),indicator=null,openStudio=()=>{}}){
 const items=cinematicItems(scene),dedicated=!!indicator;
 const row=document.createElement(dedicated?'section':'details');row.className='director-section scene-cinematic';row.setAttribute('aria-label','Cinematic da cena');
 const heading=document.createElement(dedicated?'h3':'summary');heading.textContent='Cinematic';row.open=dedicated||expandedScenes.get(scene)||false;row.addEventListener('toggle',()=>expandedScenes.set(scene,row.open));const content=document.createElement('div');content.className='scene-cinematic-content';
 const name=document.createElement(items.length>1?'select':'span');name.className='scene-cinematic-choice';
 if(items.length>1){name.setAttribute('aria-label','Cinematic principal da cena');const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Escolha a principal';name.append(placeholder);for(const item of items){const option=document.createElement('option');option.value=item.id;option.textContent=item.name;name.append(option);}name.value=cinematicPrimary(scene)?.id||'';name.onchange=()=>{const prior=scene.cinematic.primaryId;if(name.value)scene.cinematic.primaryId=name.value;else delete scene.cinematic.primaryId;if(save()===false){if(prior===undefined)delete scene.cinematic.primaryId;else scene.cinematic.primaryId=prior;}refresh();};}
 else name.textContent=items[0]?.name||'Nenhuma apresentação nesta cena';
 const status=document.createElement('small');status.id='sceneCinematicReadiness';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const hint=document.createElement('p');hint.className='scene-cinematic-hint';hint.textContent='Dispare pela cue no roteiro. Crie ou edite em Ferramentas → Cinemática.';
 const end=document.createElement('button');end.id='stopCinematic';end.type='button';end.className='btn outline';end.textContent='Encerrar apresentação';end.onclick=stop;
 const permission=document.createElement('details');permission.className='scene-cinematic-permission';const summary=document.createElement('summary');summary.textContent='Opções de preparação';permission.append(summary);
 const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.setAttribute('aria-label','Autorizar preload remoto desta Cinematic');label.append(check,document.createTextNode(' Antecipar arquivos aos jogadores'));const help=document.createElement('small');help.textContent='A preparação local é automática. O envio antecipado revela os arquivos aos jogadores: autorize somente conteúdo liberado. Editar a composição revoga a autorização.';permission.append(label,help);
 const participants=document.createElement('ul');participants.className='scene-cinematic-participants';
 check.onchange=()=>{const item=cinematicPrimary(scene);if(!item)return;const prior=scene.cinematic.remotePrewarmIds;scene.cinematic.remotePrewarmIds=(scene.cinematic.remotePrewarmIds||[]).filter(id=>id!==item.id);if(check.checked)scene.cinematic.remotePrewarmIds.push(item.id);if(save()===false)scene.cinematic.remotePrewarmIds=prior;refresh();};
 const summaryReady=document.createElement('strong');summaryReady.className='cinematic-ready-count';summaryReady.setAttribute('aria-live','polite');
 const studio=document.createElement('button');studio.type='button';studio.className='btn outline';studio.textContent=items.length?'Editar no Studio':'Criar no Studio';studio.onclick=openStudio;
 const prepare=document.createElement('button');prepare.type='button';prepare.className='btn outline';prepare.textContent='Preparar novamente';prepare.onclick=()=>void sequence.refresh?.({retry:true});
 const nodes=new Map();
 function refresh(){
  const item=cinematicPrimary(scene),view=sequence.view(),live=presentation(),active=items.find(i=>JSON.stringify(i)===live.itemKey),source=live.running&&active?live.remote||[]:view.remote||[];
  prepare.disabled=!item;check.disabled=!item;check.checked=remotePrewarmAllowed(scene,item);if(items.length>1)name.value=item?.id||'';
  const text=active&&live.running?'Em apresentação: '+active.name:item?view.status+(view.next?' · Próxima: '+view.next+' · '+view.nextStatus:''):'Selecione ou crie uma apresentação.';if(status.textContent!==text)status.textContent=text;status.title=view.error||live.message||'';end.hidden=!live.running;
  const model=cinematicReadiness({available:!!(item||active),participants:source,since:view.startedAt||0});updateCinematicIndicator(indicator,model);const count=model.total?`${model.ready}/${model.total} jogadores prontos`:'Nenhum jogador com preparação informada';if(summaryReady.textContent!==count)summaryReady.textContent=count;
  const keep=new Set();for(const peer of model.rows){keep.add(peer.id);let node=nodes.get(peer.id);if(!node){const li=document.createElement('li'),title=document.createElement('strong'),label=document.createElement('span'),bar=document.createElement('progress');li.append(title,label,bar);node={li,title,label,bar};nodes.set(peer.id,node);participants.append(li);}
   node.li.dataset.state=peer.state;node.title.textContent=peer.name;const label=peer.label+(peer.code?' · '+peer.code:'');if(node.label.textContent!==label)node.label.textContent=label;node.bar.setAttribute('aria-label','Arquivos de '+peer.name);node.bar.hidden=peer.ready||peer.state==='fallback';if(peer.progress){node.bar.max=peer.progress.total;node.bar.value=peer.progress.loaded;node.bar.title=peer.progress.loaded.toLocaleString('pt-BR')+' / '+peer.progress.total.toLocaleString('pt-BR')+' bytes confirmados';}else node.bar.removeAttribute('value');
  }for(const [id,node]of nodes)if(!keep.has(id)){node.li.remove();nodes.delete(id);}
 }
 content.append(name,status,summaryReady,participants,hint,prepare,studio,end,permission);row.append(heading,content);root.append(row);refresh();const timer=dedicated?setInterval(()=>{if(root.isConnected)refresh();},1000):null;return {update:refresh,close:()=>clearInterval(timer)};
}
