import {mountSceneReading} from './script-scene-reading.js?v=documentpolish01';
import {walkBlocks} from './editor-tree.js?v=documentpolish01';
let scriptReading=null,directorWritingTools=false;
const activeScriptEditor=source=>{let current=source?.insertCueBlock?source:editor;while(current?.columnEditor?.el.isConnected)current=current.columnEditor;return current;};
import {createStudioRecovery,readStudioRecovery,listStudioRecoveries} from './cinematic-crud.js?v=documentpolish01';
import {CinematicSequence} from './cinematic-sequence.js?v=liveperformance02';
import {mountSceneCinematic} from './cinematic-scene-ui.js?v=liveperformance02';
import {CinematicCues,sceneCinematicCue} from './cinematic-cues.js?v=directorcinematic02-webm01';
import {cinematicImages} from './cinematic-media.js?v=directorcinematic02-webm01';
import {openCinematic} from './cinematic-editor.js?v=documentpolish01';
import {CinematicLink} from './cinematic-link.js?v=directorux03';
import {mountScriptDisplay,scriptDisplayHTML} from './script-display.js';
import {mountSceneSections,setupSessionTools,updateSceneSections} from './session-view.js';
import {crisHome} from './hub-links.js';
import {DirectorPlaylist} from './director-playlist.js?v=documentpolish01';
import {sceneClueBlocks,sceneClues,standaloneClueAction} from './clue-blocks.js?v=documentpolish01';
import {BoardLink} from './board-link.js';
import {openBoardClues} from './board-link-ui.js?v=documentpolish01';
import {safeSpotifyImage} from './spotify-ui.js?v=documentpolish01';
import {parseSpotify} from './spotify-auth.js';
import {setupYouTubeWindow} from './youtube-window.js';
import {loadState,saveState,initialState,makePage,makeScene,uid,clone,exportWorkspace,importWorkspace,STORAGE_KEY} from './storage.js?v=documentpolish01';
import {AudioEngine,formatTime} from './audio-engine.js?v=documentpolish01';
import {parseBlocks,renderReadBlocks,blocksToMarkdown} from './markdown.js?v=documentpolish01';
import {BlockEditor} from './editor.js?v=documentpolish01';
import {LibraryUI} from './library-ui.js?v=documentpolish01';
import {AmbienceUI} from './ambience-ui.js?v=documentpolish01';
import {musicSummary,openSceneMusic} from './music-ui.js?v=documentpolish01';
import {openSceneConfig} from './scene-config.js?v=documentpolish01';
import {CloudUI} from './cloud-ui.js?v=documentpolish01';
import {icon} from './icons.js';
import {$,$$,esc,openForm,confirmAction,field,option,toast,downloadBlob,configureAudioPickers} from './ui.js?v=documentpolish01';

let state,recoveryError;
try{state=loadState();}catch(error){recoveryError=error;state=initialState();}
configureAudioPickers(()=>state);
let editing=false,editor=null,saveTimer,saveFlashTimer,cloudUI,seekDragging=false;
const collapsed=new Set(),collapsedClueScenes=new Set();
const engine=new AudioEngine(()=>state);
const cinematic=new CinematicLink();
const cinematicScope=()=>({
  userId:cloudUI?.account.profile?.is_operator?cloudUI.account.user?.id:null,
  boardCampaignId:cloudUI?.sync.workspace.binding?.campaignId,
});
let cinematicLocation,sequence,sceneCinematicUI;
const cinematicCues=new CinematicCues({engine,link:cinematic,getScope:cinematicScope,
  getLocation:()=>state.ui.view==='document'?locationForScene():null,getState:()=>state,images:cinematicImages,mediaFor:item=>sequence.mediaFor(item),onError:message=>toast(message,true)});
const reconcileCinematic=()=>{
  const location=state.ui.view==='document'?locationForScene():null;
  const key=JSON.stringify([cinematicScope(),location]);
  if(cinematicLocation!==key){cinematicCues.invalidate();cinematicLocation=key;}
  cinematic.reconcile(cinematicScope(),location);void sequence?.refresh();
};
const openSceneCinematic=()=>{
  const target=scene(),location=locationForScene();
  openCinematic({scene:target,openReference:ref=>requestAnimationFrame(()=>{openSceneConfig(configContext,'triggers');requestAnimationFrame(()=>document.querySelector('[data-edit-cue="'+CSS.escape(ref.cueId)+'"]')?.click());}),cloud:()=>({owner:cloudUI?.account.user?.id,binding:cloudUI?.sync.workspace.binding,status:cloudUI?.sync.status}),backup:()=>createStudioRecovery(state,cloudUI?.account.user?.id),recoveryList:()=>listStudioRecoveries(cloudUI?.account.user?.id),recoverBackup:async backupId=>downloadBlob(await readStudioRecovery(cloudUI?.account.user?.id,{backupId}),'CRIS-antes-da-exclusao.json'),onDeleted:()=>cinematicCues.invalidate(),onClose:()=>{if(scene()===target&&state.ui.view==='document')renderDirector();},save:()=>scene()===target&&persist(),
    present:(item,image)=>{cinematicCues.command++;return cinematic.present(cinematicScope(),location,item,image);},
    stop:()=>{cinematicCues.command++;cinematic.stop();},subscribe:listener=>cinematic.subscribe(listener),
  });
};
cinematic.subscribe(({active,message})=>{
  const stop=$('#stopCinematic');
  if(stop)stop.hidden=!active;
  sceneCinematicUI?.update();
  const status=$('#cinematicSceneStatus');
  if(status)status.textContent=message;
});
sequence=new CinematicSequence({getState:()=>state,getLocation:()=>state.ui.view==='document'?locationForScene():null,getScope:cinematicScope,link:cinematic,images:cinematicImages,changed:()=>sceneCinematicUI?.update()});
window.CRIS_DIRECTOR_CINEMATIC_DIAGNOSTICS=()=>({...cinematic.diagnostics(),localCacheBytes:sequence.cacheBytes(),localSlots:sequence.slots.size});
window.addEventListener('pagehide',()=>{sequence.close();cinematic.close();});
window.addEventListener('focus',async()=>{if(sequence.failure||cinematic.prewarmState?.status==='failed'||await cinematic.prewarmReceiverChanged())void sequence.refresh({retry:true});});
const boardLink=new BoardLink({campaign:()=>cloudUI?.sync.workspace.binding?.campaignId});
const configContext={board:boardLink,state:()=>state,scene:()=>scene(),engine,location:locationForScene,commit:()=>commit(true)};
const library=new LibraryUI({state:()=>state,engine,commit:()=>commit(true),save:()=>autosave()});
const directorPlaylist=new DirectorPlaylist({state:()=>state,engine,scene:()=>scene(),openSpotify:asset=>library.spotify.openPlaylist(asset)});
const ambienceUI=new AmbienceUI({state:()=>state,engine,commit:()=>commit(true),save:()=>autosave()});

function campaign(){return state.campaigns.find(c=>c.id===state.ui.campaignId)||state.campaigns[0];}
function page(){return campaign().pages.find(p=>p.id===state.ui.pageId)||campaign().pages[0];}
function scene(){return page().scenes.find(s=>s.id===state.ui.sceneId)||page().scenes[0];}
function locationForScene(){return {key:`${campaign().id}/${page().id}/${scene().id}`,campaignId:campaign().id,pageId:page().id,sceneId:scene().id,pageTitle:page().title,campaignTitle:campaign().title};}
function normalizeSelection(){const c=campaign(),p=page(),s=scene();state.ui.campaignId=c.id;state.ui.pageId=p.id;state.ui.sceneId=s.id;}
function persist() {
  if(recoveryError){$('#saveStatus').className='save-status failed';$('#saveStatus span').textContent='Dados preservados · recuperação pendente';return false;}
  clearTimeout(saveTimer);
  try{saveState(state);const label=$('#saveStatus');label.className='save-status';$('span',label).textContent='Salvo neste computador';cloudUI?.sync.changed();cloudUI?.renderStatus();void sequence?.refresh();return true;}
  catch(error){$('#saveStatus').className='save-status failed';$('#saveStatus span').textContent='Falha ao salvar · faça um backup';toast('Não foi possível salvar. Exporte um backup antes de fechar esta página.',true);return false;}
}
function autosave(){
  $('#saveStatus').className='save-status saving';$('#saveStatus span').textContent='Salvando alterações…';clearTimeout(saveTimer);saveTimer=setTimeout(persist,350);
}
function commit(render=false){normalizeSelection();persist();if(render)renderApp();}
function navigate({campaignId,pageId,sceneId,view='document'}={}){
  persist();if(campaignId)state.ui.campaignId=campaignId;if(pageId)state.ui.pageId=pageId;if(sceneId)state.ui.sceneId=sceneId;
  state.ui.view=view;normalizeSelection();editing=false;editor=null;document.body.classList.remove('sidebar-open');commit(true);window.scrollTo({top:0,behavior:'instant'});
}
function updateSessionMode(){
  const session=!!state.ui.sessionMode;
  document.body.classList.toggle('session-mode',session);
  const button=$('#sessionMode');
  button.setAttribute('aria-pressed',String(session));
  button.innerHTML=icon('eye')+`<span>${session?'Sair da sessão':'Modo sessão'}</span>`;
  updateSceneSections($('#directorPanel'),{session,sceneId:scene().id});
}
function renderApp(){
  notesLayoutObserver?.disconnect();
  editor?.destroy();editor=null;
  normalizeSelection();
  reconcileCinematic();
  updateSessionMode();
  $('#campaignSwitch').innerHTML=state.campaigns.map(c=>option(c.id,c.title,c.id===campaign().id)).join('');
  renderTree();renderQuickPages();$('#openLibrary').classList.toggle('active',state.ui.view==='library');$('#openAmbiences').classList.toggle('active',state.ui.view==='ambiences');
  $('#breadcrumbs').innerHTML=icon(state.ui.view==='library'?'headphones':state.ui.view==='ambiences'?'rain':'book')+`<span>${esc(campaign().title)}</span><b>/</b><span>${esc(state.ui.view==='library'?'Biblioteca de áudio':state.ui.view==='ambiences'?'Ambientes':page().title)}</span>`;
  if(state.ui.view==='library'){editor=null;library.render($('#workspace'));}
  else if(state.ui.view==='ambiences'){editor=null;ambienceUI.render($('#workspace'));}
  else renderDocument();
  updateAudioUI();
}
function pageGroups(){
  const groups=new Map();
  for(const p of campaign().pages){
    const folder=p.folder||'Páginas';
    if(!groups.has(folder))groups.set(folder,[]);
    groups.get(folder).push(p);
  }
  return groups;
}
function renderQuickPages(){
  const pages=[...pageGroups().values()].flat(),current=page(),index=pages.indexOf(current);
  $('#quickPages').hidden=state.ui.view!=='document'||pages.length<2;
  const position=$('#quickPagePosition');
  position.textContent=(index+1)+' / '+pages.length;
  position.title=current.title;
  position.setAttribute('aria-label',current.title+', página '+(index+1)+' de '+pages.length);
  for(const [id,target,label] of [['previousPage',pages[index-1],'Página anterior'],['nextPage',pages[index+1],'Próxima página']]){
    const button=$('#'+id);
    button.disabled=!target;
    button.title=target?label+': '+target.title:label;
    button.setAttribute('aria-label',button.title);
    button.onclick=target?()=>navigate({pageId:target.id,sceneId:target.scenes[0].id}):null;
  }
}
function renderTree(){
  const tree=$('#pageTree'),sidebar=$('#sidebar'),scrollTop=sidebar.scrollTop;
  const groups=pageGroups();
  tree.innerHTML=[...groups].map(([folder,pages],index)=>{
    const expanded=!collapsed.has(folder),id=`page-folder-${index}`;
    const items=expanded?pages.map(p=>{
      const active=p.id===page().id&&state.ui.view==='document';
      return `<button class="page-item ${active?'active':''}" data-page="${esc(p.id)}"${active?' aria-current="page"':''}>${icon(p.icon||'file')}<span class="page-item-label"><span>${esc(p.title)}</span>${active?`<small title="${esc(scene().title)}">${esc(scene().title)}</small>`:''}</span>${active?'<i></i>':''}</button>`;
    }).join(''):'';
    return `<div class="tree-folder"><button class="folder-toggle ${expanded?'':'collapsed'}" data-folder="${esc(folder)}" aria-expanded="${expanded}" aria-controls="${id}">${icon('down')}<span>${esc(folder)}</span><small>${pages.length}</small></button><div id="${id}" ${expanded?'':'hidden'}>${items}</div></div>`;
  }).join('');
  sidebar.scrollTop=scrollTop;
  const folders=$$('[data-folder]',tree);
  folders.forEach((button,index)=>button.onclick=()=>{
    const folder=button.dataset.folder;
    if(collapsed.has(folder))collapsed.delete(folder);else collapsed.add(folder);
    renderTree();
    $$('[data-folder]',tree)[index].focus({preventScroll:true});
  });
  $$('[data-page]').forEach(b=>b.onclick=()=>navigate({pageId:b.dataset.page,sceneId:campaign().pages.find(p=>p.id===b.dataset.page).scenes[0].id}));
}
let preferNotesColumns=false,notesLayoutObserver;
function setupNotesLayout(){
  const layout=$('#scriptReadingLayout'),button=$('#toggleNotesLayout');
  if(!layout||!button)return;

  const card=layout.closest('.document-card'),notes=$('#scriptNotesColumn'),list=$('#scriptNotesList');
  const entries=$$('#documentBody > .master-note').map((note,index)=>{
    const number=index+1,marker=document.createElement('button');
    marker.type='button';
    marker.className='script-note-marker';
    marker.textContent='Nota '+number;
    marker.setAttribute('aria-controls','script-note-'+number);
    note.id='script-note-'+number;
    note.tabIndex=-1;
    const label=$('.note-label',note);
    const originalLabel=label.textContent;
    marker.onclick=()=>note.focus();
    return {note,marker,label,originalLabel,number};
  });
  const update=()=>{
    const fits=card.clientWidth>=680;
    const columns=fits&&preferNotesColumns;
    button.hidden=!fits;
    button.setAttribute('aria-pressed',String(columns));
    if(layout.classList.contains('script-reading-columns')===columns)return;
    preserveReadingPosition(()=>{
      layout.classList.toggle('script-reading-columns',columns);
      notes.hidden=!columns;
      for(const {note,marker,label,originalLabel,number} of entries){
        if(columns){
          note.replaceWith(marker);
          label.textContent='NOTA DO MESTRE '+number;
          list.append(note);
        }else{
          marker.replaceWith(note);
          label.textContent=originalLabel;
        }
      }
    });
  };
  button.onclick=()=>{preferNotesColumns=!preferNotesColumns;update();};
  notesLayoutObserver=new ResizeObserver(update);
  notesLayoutObserver.observe(card);
  update();
}
function renderDocument(){
  scriptReading?.close();scriptReading=null;
  notesLayoutObserver?.disconnect();
  editor?.destroy();editor=null;
  const p=page(),s=scene(),index=p.scenes.indexOf(s),words=s.markdown.replace(/\[\[.*?\]\]/g,'').split(/\s+/).filter(Boolean).length;
  const blocks=editing?null:sceneClueBlocks(s);
  const hasNotes=blocks?.some(block=>block.type==='note');
  const backlinks=campaign().pages.filter(other=>other!==p&&other.scenes.some(x=>x.markdown.includes(`[[page:${p.id}`)||x.markdown.toLocaleLowerCase().includes(`[[${p.title.toLocaleLowerCase()}]]`)));
  $('#workspace').innerHTML=`<section class="page-header"><div class="page-eyebrow"><span class="folder-label">${icon('folder')}${esc(p.folder||'Páginas')}</span><span class="page-kind">${icon('shield')} SÓ PARA O MESTRE</span></div><div class="page-title-row"><div><h1>${esc(p.title)}</h1><div class="page-tags">${(p.tags||[]).map((tag,i)=>`<span class="${i===0?'accent':''}">${esc(tag)}</span>`).join('')}<span class="scene-count">${p.scenes.length} cena${p.scenes.length>1?'s':''}</span></div></div><div class="page-actions ${editing?'editing-actions':''}"><a class="btn outline session-board-link" href="${new URL('quadro/',crisHome()).href}" target="crisBoard" rel="noopener">${icon('eye')}<span>Quadro ↗</span></a><details class="script-tools"><summary class="btn outline">Ferramentas</summary><div class="script-tools-list"><button class="btn outline" id="openSceneCinematic">Cinemática</button><button class="btn outline" id="openBoardClues">${icon('eye')}<span>Pistas do quadro</span></button><button class="btn outline" id="pageOptions">${icon('more')}<span>Opções da página e cena</span></button><button class="btn outline" id="markdownSource">${icon('code')}<span>Editar Markdown</span></button></div></details>${editing&&!state.ui.sessionMode?`<button type="button" class="btn outline" id="toggleDirectorWritingTools" aria-controls="directorPanel" aria-expanded="${directorWritingTools}">Direção</button>`:''}<span id="cinematicSceneStatus" class="cinematic-sr-status" role="status">${esc(cinematic.message)}</span><button class="btn ${editing?'outline':'primary'}" id="toggleEdit">${icon(editing?'check':'edit')}<span>${editing?'Concluir edição':'Editar página'}</span></button></div></div></section><div class="scene-navigation"><div class="scene-tabs" role="tablist" aria-label="Cenas">${p.scenes.map((x,i)=>`<button role="tab" aria-selected="${x.id===s.id}" class="scene-tab ${x.id===s.id?'active':''}" data-scene="${esc(x.id)}"><small>${String(i+1).padStart(2,'0')}</small>${esc(x.title)}${x.id===s.id?'<i></i>':''}</button>`).join('')}<button class="new-scene" id="newScene" aria-label="Adicionar cena" title="Adicionar cena">${icon('plus')}</button></div><div class="scene-position">CENA <b>${String(index+1).padStart(2,'0')}</b><span>/ ${String(p.scenes.length).padStart(2,'0')}</span></div></div><div class="mobile-panel-switch" role="group" aria-label="Painel da cena"><button type="button" class="active" data-mobile-pane="document">${icon('file')} Roteiro</button><button type="button" data-mobile-pane="director">${icon('sliders')} Direção da cena</button></div><div class="stage-layout${editing&&!state.ui.sessionMode&&!directorWritingTools?' director-tools-collapsed':''}"><section class="document-card" tabindex="0" aria-label="Roteiro da cena"><div class="document-top"><div class="doc-mode">${icon(editing?'edit':'file')}<span>${editing?'EDITOR VISUAL':'ROTEIRO DO MESTRE'}</span></div><div class="document-meta"><span>${Math.max(1,Math.ceil(words/200))} min de leitura</span>${hasNotes?'<button type="button" id="toggleNotesLayout" class="notes-layout-toggle" aria-pressed="false" aria-controls="scriptReadingLayout" hidden>Roteiro + Notas</button>':''}${scriptDisplayHTML}</div></div>${editing?`<div class="editor-toolbar"><select id="blockType" aria-label="Tipo do bloco">${[['paragraph','Texto'],['h1','Título 1'],['h2','Título 2'],['h3','Título 3'],['quote','Citação'],['note','OFF CAM'],['toggle','Recolhível legado'],['disclosure','Recolhível completo'],['character','Personagem'],['interest','Ponto de interesse'],['gallery','Galeria'],['image','Imagem'],['group','Grupo de informações'],['list','Lista'],['numbered','Numerada'],['todo','Tarefa'],['table','Tabela'],['cue','Cue'],['clue','Pista do quadro'],['divider','Divisória']].map(([v,l])=>option(v,l)).join('')}</select><span></span><button type="button" id="formatBold" title="Negrito" aria-label="Negrito"><b>B</b></button><button type="button" id="formatItalic" title="Itálico" aria-label="Itálico"><em>I</em></button><button type="button" id="formatUnderline" title="Sublinhado" aria-label="Sublinhado"><u>U</u></button><button type="button" id="insertPageLink" title="Link para página" aria-label="Inserir link interno">${icon('link')}</button><button type="button" id="editorUndo" title="Desfazer (Ctrl+Z)" aria-label="Desfazer">↶</button><button type="button" id="editorRedo" title="Refazer (Ctrl+Shift+Z)" aria-label="Refazer">↷</button><div class="editor-autosave">${icon('check')} Salvamento automático</div></div>`:''}${editing?'<article class="document-body is-editing" id="documentBody"></article>':`<div id="scriptReadingLayout"><article class="document-body" id="documentBody">${renderReadBlocks(blocks,campaign().pages)}</article>${hasNotes?'<aside id="scriptNotesColumn" class="script-notes-column" aria-labelledby="scriptNotesHeading" hidden><h2 id="scriptNotesHeading">Notas do mestre</h2><div id="scriptNotesList"></div></aside>':''}</div>`}<div class="document-end"><span>FIM DA CENA</span><i></i>${index<p.scenes.length-1?`<button class="next-scene-link" id="nextSceneLink">${esc(p.scenes[index+1].title)} ${icon('arrow')}</button>`:`<span class="end-label">${icon('check')} Roteiro da página concluído</span>`}</div>${backlinks.length?`<div class="backlinks"><span class="section-eyebrow">${icon('link')} MENCIONADO EM</span>${backlinks.map(x=>`<button data-page-link="${esc(x.id)}">${icon('file')}${esc(x.title)}</button>`).join('')}</div>`:''}</section><aside class="director-panel" id="directorPanel" tabindex="0" aria-label="Direção da cena"></aside><div class="director-resize-handle" id="directorResizeHandle" role="separator" tabindex="0" aria-orientation="vertical" aria-label="Largura do painel de direção" aria-controls="directorPanel"></div></div>`;
  mountScriptDisplay($('.document-card'),state.ui,(preferences,render)=>{
    preserveReadingPosition(render);
    Object.assign(state.ui,preferences);
    persist();
  });

  setupDirectorResize();
  $$('[data-scene]').forEach(b=>b.onclick=()=>navigate({sceneId:b.dataset.scene}));
  $('#openBoardClues').onpointerdown=()=>editor?.captureSelection();$('#newScene').onclick=()=>createScene();$('#toggleEdit').onclick=()=>{editing=!editing;persist();renderDocument();updateAudioUI();};
  const tools=$('.script-tools');
  tools.onkeydown=e=>{if(e.key==='Escape'&&tools.open){e.stopPropagation();tools.open=false;tools.querySelector('summary').focus();}};
  for(const [id,action] of [['openSceneCinematic',openSceneCinematic],['openBoardClues',()=>pickBoardClue()],['pageOptions',pageOptions],['markdownSource',openMarkdown]]){
    $('#'+id).onclick=()=>{tools.open=false;tools.querySelector('summary').focus({preventScroll:true});action();};
  }
 $('#nextSceneLink')?.addEventListener('click',()=>navigate({sceneId:p.scenes[index+1].id}));
  $$('[data-mobile-pane]').forEach(button=>button.onclick=()=>{const director=button.dataset.mobilePane==='director';$('.stage-layout').classList.toggle('mobile-director-view',director);$$('[data-mobile-pane]').forEach(b=>{b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button));});});
  $('#toggleDirectorWritingTools')?.addEventListener('click',()=>{directorWritingTools=!directorWritingTools;preserveReadingPosition(()=>{$('.stage-layout').classList.toggle('director-tools-collapsed',!directorWritingTools);$('#toggleDirectorWritingTools').setAttribute('aria-expanded',String(directorWritingTools));});});
  renderDirector();
  if(editing){
    editor=new BlockEditor($('#documentBody'),{markdown:blocksToMarkdown(sceneClueBlocks(s)),pages:campaign().pages,triggers:s.triggers.filter(t=>!standaloneClueAction(s,t)),onRequestClue:(index,source)=>pickBoardClue(index,source),onRequestCinematic:source=>insertCinematicCue(source),onClue:revealBoardClue,onChange:md=>{const previousClues=JSON.stringify(sceneClues(s));s.markdown=md;autosave();if(previousClues!==JSON.stringify(sceneClues(s)))renderDirector();},onCue:fireTrigger,onRequestLink:source=>insertPageLink(source),onActive:(type,canTransform)=>{const control=$('#blockType');control.value=type;control.disabled=!canTransform;}});
    $('#blockType').onchange=e=>editor.setType(e.target.value);$('#editorUndo').onclick=()=>editor.undo(-1);$('#editorRedo').onclick=()=>editor.undo(1);
    for(const [id,command] of [['formatBold','bold'],['formatItalic','italic'],['formatUnderline','underline']]){const b=$('#'+id);b.onpointerdown=e=>{editor.captureSelection();e.preventDefault();};b.onclick=()=>editor.format(command);}
    $('#insertPageLink').onpointerdown=()=>editor.captureSelection();$('#insertPageLink').onclick=insertPageLink;
  }else editor=null;
  if(!editing){
    $('#scriptReadingLayout').onclick=documentClick;
    setupNotesLayout();
    scriptReading=mountSceneReading($('#documentBody'),{sceneKey:JSON.stringify(locationForScene()),markdown:()=>s.markdown,save:md=>{s.markdown=md;autosave();}});
  }
  $$('.backlinks [data-page-link]').forEach(b=>b.onclick=()=>navigate({pageId:b.dataset.pageLink}));

}
function insertCinematicCue(source){
 const root=editor,current=activeScriptEditor(source),target=scene(),location=JSON.stringify(locationForScene()),items=target.cinematic?.items||[];if(!current)return;
 if(!items.length){toast('Salve uma Cinematic nesta cena em Ferramentas → Cinemática.',true);return;}
 current.captureSelection();
 openForm({title:'Inserir cue Cinematic',body:'<label class="field"><span>Cinematic salva nesta cena</span><select name="cinematicId">'+items.map(item=>option(item.id,item.name,item.id===target.cinematic.primaryId)).join('')+'</select></label><p class="form-hint">Insere um botão Disparar neste ponto do roteiro. Reutiliza a mídia preparada e o início coordenado; não apresenta agora. A preparação local é automática. As opções de envio antecipado aos jogadores ficam no painel de direção.</p>',onSubmit:form=>{
  if(editor!==root||!current.el.isConnected||JSON.stringify(locationForScene())!==location)throw Error('A cena mudou. Abra novamente a inserção da cue.');
  const item=items.find(i=>i.id===form.get('cinematicId'));const block=sceneCinematicCue(target,item);current.options.triggers=target.triggers.filter(t=>!standaloneClueAction(target,t));current.insertCueBlock(block);persist();renderDirector();
 }});
}
function documentClick(e){
  const clue=e.target.closest('[data-inline-clue]');if(clue){revealBoardClue({itemId:clue.dataset.inlineClue,campaignId:clue.dataset.boardCampaign,action:clue.dataset.boardAction});return;}
  const cue=e.target.closest('[data-inline-cue]');if(cue){fireTrigger(cue.dataset.inlineCue);return;}
  const link=e.target.closest('[data-page-link]');if(link){if(link.dataset.pageLink)navigate({pageId:link.dataset.pageLink});else createPage(link.dataset.linkTitle);}
}
function renderDirector(){
  sceneCinematicUI?.close?.();
  const s=scene(),inlineCues=new Set();walkBlocks(parseBlocks(s.markdown),b=>{if(b.type==='cue')inlineCues.add(b.triggerId);});
  const visibleTriggers=s.triggers.filter(t=>!standaloneClueAction(s,t)&&!(inlineCues.has(t.id)&&t.cue&&s.cues?.find(c=>c.id===t.cueId)?.actions.every(a=>a.type==='cinematic-start'||a.type==='cinematic-stop')));
  $('#directorPanel').innerHTML=`<div class="director-heading"><div class="director-tabs" role="tablist" aria-label="Painel da cena"><button type="button" role="tab" id="directorSceneTab" data-director-tab="scene" aria-controls="directorScenePane">Direção</button><button type="button" role="tab" id="directorTrackTab" data-director-tab="tracks" aria-controls="directorTrackPane">Trilha</button><button type="button" role="tab" id="directorCinematicTab" data-director-tab="cinematic" aria-controls="directorCinematicPane">Cinematic <i data-cinematic-dot data-state="gray" aria-hidden="true"></i></button></div><button type="button" class="icon-btn director-extras-toggle" id="directorExtras" aria-label="Ferramentas de direção" title="Ferramentas de direção" aria-expanded="false" aria-controls="directorScenePane">${icon('more')}</button><button class="icon-btn" id="configureScene" title="Configurar direção sonora" aria-label="Configurar direção sonora">${icon('sliders')}</button></div><div id="directorScenePane" role="tabpanel" aria-labelledby="directorSceneTab"><div class="scene-control-card"><div class="scene-control-info"><span id="selectedSceneState">PRONTA PARA COMEÇAR</span><strong id="sceneTimer">00:00</strong></div><button class="scene-launch" id="startScene">${icon('play')}<span>Iniciar cena</span><kbd>ESPAÇO</kbd></button><div class="crossfade-control">${icon('sliders')}<label for="crossfadeInput">Crossfade</label><select id="crossfadeInput" aria-label="Duração do crossfade">${[0,.5,1,1.8,3,5,8].map(n=>option(n,n+'s',n===state.settings.crossfade)).join('')}</select></div></div><section class="scene-music-summary"><div>${icon('music')}<span><small>MÚSICA AO INICIAR</small><strong>${esc(musicSummary(s,state))}</strong></span><button class="icon-btn" id="sceneMusicSettings" aria-label="Configurar música e fades da cena" title="Música e fades da cena">${icon('sliders')}</button></div>${s.ambienceId&&s.ambienceId!=='stop'?`<small>Ambiente: ${esc(state.ambiences.find(a=>a.id===s.ambienceId)?.name||'Indisponível')}</small>`:''}</section><section class="director-section" data-scene-section="layers" data-count="${s.layers.length}"><div class="director-section-head"><h3>${icon('sliders')} Mixer de camadas <span>${s.layers.length}</span></h3><button class="icon-btn" data-config="layers" title="Editar camadas" aria-label="Editar camadas">${icon('plus')}</button></div><div class="layer-list">${s.layers.map(l=>`<div class="layer-row"><div class="layer-name"><span class="layer-icon">${icon(l.group==='music'?'music':'rain')}</span><div><strong>${esc(l.name)}</strong><small>LOOP · ${esc(({ambience:'AMBIÊNCIA',music:'MÚSICA',sfx:'EFEITO'})[l.group]||'AMBIÊNCIA')}</small></div><span class="layer-value" data-layer-value="${esc(l.id)}">${Math.round(l.volume*100)}%</span></div><input data-layer-volume="${esc(l.id)}" aria-label="Volume ${esc(l.name)}" type="range" min="0" max="100" value="${Math.round(l.volume*100)}"></div>`).join('')||'<button class="empty-layer" data-config="layers">+ Adicionar uma ambiência</button>'}</div></section><section class="director-section" data-scene-section="triggers" data-count="${visibleTriggers.length}"><div class="director-section-head"><h3>${icon('bolt')} Efeitos e cues</h3><button class="icon-btn" data-config="triggers" title="Editar gatilhos e cues" aria-label="Editar gatilhos e cues">${icon('plus')}</button></div><div class="trigger-grid">${visibleTriggers.map(t=>`<button title="${esc(t.name)}${t.key?' · Tecla '+esc(t.key):''}" class="trigger-button ${t.cue?'composed':''}" data-trigger="${esc(t.id)}"><span class="trigger-icon">${icon(t.cue?'bolt':/sino/i.test(t.name)?'bell':/trov/i.test(t.name)?'cloud':'volume')}</span>${t.key?`<kbd>${esc(t.key)}</kbd>`:''}<strong>${esc(t.name)}</strong><small>${t.cue?'CUE COMPOSTA':'EFEITO SONORO'}</small></button>`).join('')||'<button class="empty-layer" data-config="triggers">+ Adicionar um gatilho</button>'}</div></section><section class="director-section board-clue-section" data-scene-section="clues" data-count="${sceneClues(s).length}"><div class="director-section-head"><h3><button type="button" class="scene-clues-toggle" id="toggleSceneClues" aria-expanded="${!collapsedClueScenes.has(s.id)}" aria-controls="sceneClueList">${icon('eye')} Pistas da cena <span>${sceneClues(s).length}</span>${icon('down')}</button></h3><button type="button" class="icon-btn" id="addSceneClue" aria-label="Inserir pista no roteiro">${icon('plus')}</button></div><div class="scene-clue-list" id="sceneClueList" ${collapsedClueScenes.has(s.id)?'hidden':''}>${sceneClues(s).map((b,i)=>`<button type="button" class="scene-clue-button" data-scene-clue="${i}" title="${b.action==='hide'?'Ocultar':'Revelar'} no quadro" aria-label="${b.action==='hide'?'Ocultar':'Revelar'}: ${esc(b.text||'Pista')}">${icon('eye')}<span>${esc(b.text||'Pista')}<small>${b.action==='hide'?'OCULTAR NO QUADRO':'REVELAR NO QUADRO'}</small></span></button>`).join('')||'<span class="empty-small">Use + ou / no texto e escolha Pista do quadro.</span>'}</div></section><section class="director-section" data-scene-section="timeline" data-count="${s.timeline.length}"><div class="director-section-head"><h3>${icon('clock')} Timeline</h3><button class="icon-btn" data-config="timeline" title="Editar timeline" aria-label="Editar timeline">${icon('plus')}</button></div><div id="timelineRows">${s.timeline.map((t,i)=>`<div class="timeline-row" data-timeline="${i}"><span class="timeline-dot"></span><time>${formatTime(t.at)}</time><div><strong>${esc(t.label)}</strong><small>${esc(({oneshot:'Efeito automático',fade:'Transição de volume',cue:'Cue automática'})[t.action]||t.action)}</small></div><span class="timeline-check">${icon('check')}</span></div>`).join('')||'<span class="empty-small">Sem eventos automáticos nesta cena.</span>'}</div><div class="timeline-next" id="timelineNext">Os eventos começam com a cena.</div></section><button class="silence-button" id="silenceButton">${icon('stop')}<span>Silêncio total</span><kbd>S</kbd></button><p class="director-footnote">${icon('info')} Navegue à vontade. O áudio continua.</p></div><section id="directorTrackPane" role="tabpanel" aria-labelledby="directorTrackTab" hidden></section><section id="directorCinematicPane" role="tabpanel" aria-labelledby="directorCinematicTab" hidden><div id="sceneCinematicSlot"></div></section>`;
  sceneCinematicUI=mountSceneCinematic($('#sceneCinematicSlot'),{scene:s,save:()=>persist(),sequence,indicator:$('#directorCinematicTab'),openStudio:openSceneCinematic,stop:()=>{cinematicCues.command++;cinematic.stop();},presentation:()=>({running:cinematic.running,message:cinematic.message,remote:cinematic.active?.remote||[],itemKey:cinematic.active?.itemKey})});
  mountSceneSections($('#directorPanel'),{session:!!state.ui.sessionMode,sceneId:s.id});
  directorPlaylist.mount($('#directorPanel'));
  $('#directorExtras').onclick=e=>{
    const open=$('#directorPanel').classList.toggle('show-director-extras');
    e.currentTarget.setAttribute('aria-expanded',String(open));
  };
  $('#toggleSceneClues').onclick=()=>{const hide=!collapsedClueScenes.has(s.id);hide?collapsedClueScenes.add(s.id):collapsedClueScenes.delete(s.id);$('#sceneClueList').hidden=hide;$('#toggleSceneClues').setAttribute('aria-expanded',String(!hide));};
  $('#addSceneClue').onclick=()=>pickBoardClue();$$('[data-scene-clue]').forEach(b=>b.onclick=()=>revealBoardClue(sceneClues(scene())[+b.dataset.sceneClue]));
  $('#startScene').onclick=playSelected;$('#sceneMusicSettings').onclick=()=>openSceneMusic(configContext);$('#configureScene').onclick=()=>openSceneConfig(configContext);
  $$('[data-config]').forEach(b=>b.onclick=()=>openSceneConfig(configContext,b.dataset.config));
  $$('[data-trigger]').forEach(b=>b.onclick=()=>fireTrigger(b.dataset.trigger));$('#silenceButton').onclick=()=>{engine.stopSoft();toast('Encerrando todo o áudio suavemente.');};
  $('#crossfadeInput').onchange=e=>{state.settings.crossfade=Number(e.target.value);autosave();};
  $$('[data-layer-volume]').forEach(input=>input.oninput=()=>{const l=s.layers.find(l=>l.id===input.dataset.layerVolume);l.volume=Number(input.value)/100;$(`[data-layer-value="${CSS.escape(l.id)}"]`).textContent=input.value+'%';if(engine.active?.key===locationForScene().key)engine.setLayerVolume(l.id,l.volume);autosave();});
}
function pickBoardClue(index=null,source=null){
 if(!editor){editing=true;persist();renderDocument();toast('Clique no ponto do texto e use + ou / → Pista do quadro. Você também pode usar Pistas do quadro com o cursor posicionado.');return;}
 const root=editor,current=activeScriptEditor(source);current.captureSelection();
 openBoardClues(configContext,boardLink,{onInsert:block=>{if(editor!==root||!current.el.isConnected)return;index===null?current.insertClueBlock(block):current.setClueBlock(index,block);renderDirector();}});
}
async function revealBoardClue(block){try{await boardLink.send(block.itemId,block.action||'reveal',block.campaignId);toast('Comando enviado ao quadro do mestre.');}catch(error){toast('A pista não foi enviada: '+error.message,true);}}
async function playSelected(){try{await engine.startScene(scene(),locationForScene());}catch(error){toast(error.message,true);}}
async function fireTrigger(id){try{await engine.fireTrigger(scene().triggers.find(t=>t.id===id),scene());}catch(error){toast(error.message,true);}}
function playing(){return engine.spotify.playing||engine.running||engine.ytPlaying||engine.ambiences.isPlaying||engine.music&&!engine.music.audio.paused||[...engine.tracks.values()].some(t=>!t.audio.paused&&!t.disposed)||[...engine.effects].some(t=>!t.audio.paused&&!t.disposed);}
function updateAudioUI(){
  const active=!!playing(),location=locationForScene(),selectedActive=engine.active?.key===location.key;
  $('#dockPlay').innerHTML=icon(active?'pause':'play');$('#dockPlay').setAttribute('aria-label',active?'Pausar áudio':'Reproduzir áudio');
  const spotifyTrack=engine.musicAsset?.provider==='spotify'?(engine.spotify.track||{}):null,spotifyCover=safeSpotifyImage(spotifyTrack?.album?.images?.[0]?.url||engine.musicAsset?.cover);
  $('#dockArtwork').classList.toggle('spotify-cover',!!spotifyTrack);
  $('#dockArtwork').innerHTML=spotifyTrack&&spotifyCover?`<a class="spotify-track-link" href="${esc(parseSpotify(engine.musicAsset.spotifyUri).url)}" target="_blank" rel="noopener" aria-label="Abrir faixa no Spotify"><img src="${esc(spotifyCover)}" alt="Capa do álbum"></a>`:active?'<div class="equalizer" aria-hidden="true"><i></i><i></i><i></i><i></i></div>':icon('headphones');$('#dockArtwork').classList.toggle('playing',active);
  const context=$('#dockContext'),title=$('#dockTitle'),subtitle=$('#dockSubtitle');
  context.hidden=!!spotifyTrack;
  context.textContent=spotifyTrack?'':engine.musicAsset?'TOCANDO NA SUA MESA':engine.active?'CENA ATIVA · '+engine.active.campaignTitle.toLocaleUpperCase():'A MESA ESTÁ PRONTA';
  title.textContent=spotifyTrack?.name||(engine.musicAsset?.provider==='youtube'?engine.currentYouTubeTitle:null)||engine.musicAsset?.name||engine.active?.scene.title||engine.ambiences.active?.name||'Dê vida à sua próxima cena';
  subtitle.textContent=spotifyTrack?((spotifyTrack.artists||[]).map(a=>a.name).join(', ')||engine.musicAsset.artists||'Spotify'):engine.active?.pageTitle||engine.musicAsset&&'Biblioteca de áudio'||'Áudio permanece ativo durante a navegação';
  title.title=spotifyTrack?title.textContent:'';
  subtitle.title=spotifyTrack?subtitle.textContent:'';
  const repeatMode=engine.spotify.repeatMode,repeatLabel={off:'Repetição desativada',context:'Repetir playlist',track:'Repetir esta música'}[repeatMode]||'Repetição desativada';$('#spotifyRepeat').innerHTML=icon('repeat')+(repeatMode==='track'?'<span aria-hidden="true">1</span>':'');$('#spotifyRepeat').dataset.mode=repeatMode;$('#spotifyRepeat').title=repeatLabel+' · clique para alternar';$('#spotifyRepeat').setAttribute('aria-label',repeatLabel+' · clique para alternar');$('#spotifyRepeat').setAttribute('aria-pressed',String(repeatMode!=='off'));
  $('#spotifyPlaylistView').hidden=!(engine.musicAsset?.provider==='spotify'&&engine.musicAsset.spotifyUri.startsWith('spotify:playlist:'));$('#spotifyProgress').hidden=!spotifyTrack;$('#spotifyVolumeControl').hidden=!spotifyTrack;$('#spotifyVolume').value=Math.round((state.settings.spotifyVolume??1)*100);$('#spotifyVolumeValue').textContent=$('#spotifyVolume').value+'%';$('#audioDock').classList.toggle('has-spotify',!!spotifyTrack);document.body.classList.toggle('spotify-dock-active',!!spotifyTrack);
  $('#masterVolume').value=state.settings.master*100;$('#audioReady').innerHTML=`<i class="${active?'playing':''}"></i> ${active?'Áudio em execução':engine.paused?'Áudio pausado':'Motor de áudio pronto'}`;
  $('#dockPrevious').disabled=engine.musicAsset?.provider!=='spotify'&&!engine.playlist&&!engine.musicAsset?.playlistId;$('#dockNext').disabled=$('#dockPrevious').disabled;
  if($('#startScene')){$('#startScene').innerHTML=icon(selectedActive&&engine.running?'pause':'play')+`<span>${selectedActive&&engine.running?'Pausar cena':selectedActive&&engine.paused?'Continuar cena':engine.running?'Transicionar para cena':'Iniciar cena'}</span><kbd>ESPAÇO</kbd>`;$('#startScene').classList.toggle('running',selectedActive&&engine.running);$('#selectedSceneState').textContent=selectedActive?(engine.running?'CENA EM EXECUÇÃO':engine.paused?'CENA PAUSADA':'PRONTA PARA COMEÇAR'):engine.running?'OUTRA CENA ESTÁ TOCANDO':'PRONTA PARA COMEÇAR';}
  if(selectedActive)for(const [id,track] of engine.tracks){const input=$(`[data-layer-volume="${CSS.escape(id)}"]`);if(input){input.value=Math.round(track.volume*100);$(`[data-layer-value="${CSS.escape(id)}"]`).textContent=Math.round(track.volume*100)+'%';}}
  ambienceUI.update();
  updateTick();
  if($('#mixerLiveRows'))renderMixerRows();
}
function updateTick(){
  const time=engine.currentTime();$('#dockTime').textContent=formatTime(engine.musicAsset?.provider==='spotify'?engine.spotify.position()/1000:time);
  const duration=engine.spotify.track?.duration_ms||engine.spotify.state?.duration||0,position=engine.spotify.position();
  if(!seekDragging){$('#spotifySeek').max=Math.max(1,duration/1000);$('#spotifySeek').value=position/1000;$('#spotifyElapsed').textContent=formatTime(position/1000);}$('#spotifyDuration').textContent=formatTime(duration/1000);$('#spotifySeek').disabled=!duration;
  if(!$('#sceneTimer'))return;const same=engine.active?.key===locationForScene().key;
  $('#sceneTimer').textContent=formatTime(same?time:0);
  $$('[data-timeline]').forEach(row=>row.classList.toggle('done',same&&engine.fired.has(Number(row.dataset.timeline))));
  const next=engine.active?.scene.timeline.find((t,i)=>!engine.fired.has(i)&&t.at>time);
  $('#timelineNext').textContent=same&&engine.running?(next?`Próximo evento em ${Math.ceil(next.at-time)}s`:'Todos os eventos foram executados.'):same&&engine.paused?'Timeline pausada.':'Os eventos começam com a cena.';
}
function openMixer(){
  openForm({title:'Mixer persistente',body:'<p class="dialog-description">Controle o áudio de toda a mesa. Estes canais continuam ativos ao trocar de página ou campanha.</p><div class="global-mixer">'+[['master','volume','Geral'],['music','music','Música / Spotify'],['ambience','rain','Ambiências'],['sfx','bolt','Efeitos sonoros']].map(([key,glyph,label])=>`<label class="global-mix-row"><span>${icon(glyph)}${label}</span><output data-mix-value="${key}">${Math.round(state.settings[key]*100)}%</output><input type="range" data-mix="${key}" min="0" max="100" aria-label="${label}" value="${Math.round(state.settings[key]*100)}"></label>`).join('')+'</div><div class="section-heading"><h3>Reproduzindo agora</h3><span class="persistent-tag">PERSISTENTE</span></div><div id="mixerLiveRows"></div><button type="button" id="mixerSilence" class="btn danger full">'+icon('stop')+' Silêncio total</button>',onReady:root=>{
    $$('[data-mix]',root).forEach(input=>input.oninput=()=>{engine.setMix(input.dataset.mix,Number(input.value)/100);$(`[data-mix-value="${input.dataset.mix}"]`,root).textContent=input.value+'%';autosave();});
    $('#mixerSilence',root).onclick=()=>engine.stopSoft();renderMixerRows();
  }});
}
function renderCurrentMusicMix(root){
  let panel=$('#currentMusicMix',root.parentElement);
  if(!engine.musicAsset){panel?.remove();return;}
  if(!panel){panel=document.createElement('section');panel.id='currentMusicMix';panel.className='current-music-mix';panel.innerHTML=`<span class="section-eyebrow">FAIXA ATUAL</span><strong id="currentMusicName"></strong><label class="global-mix-row"><span>Volume da faixa</span><output id="currentMusicValue"></output><input type="range" id="currentMusicVolume" min="0" max="100" aria-label="Volume da faixa atual"></label><label class="check-field" id="currentMusicLoopField"><input type="checkbox" id="currentMusicLoop"><span>Repetir esta música</span></label><p class="form-hint">O volume final também depende dos canais Música e Geral acima. Estes ajustes valem para a reprodução atual.</p>`;root.before(panel);$('#currentMusicVolume',panel).oninput=e=>{const value=Number(e.target.value);$('#currentMusicValue',panel).textContent=value+'%';engine.fadeMusicTo(value/100,.08);};$('#currentMusicLoop',panel).onchange=e=>engine.setMusicLoop(e.target.checked);}
  $('#currentMusicName',panel).textContent=(engine.musicAsset.provider==='youtube'&&engine.currentYouTubeTitle)||engine.musicAsset.name;
  const level=Math.round(engine.musicTargetLevel*100),input=$('#currentMusicVolume',panel);if(document.activeElement!==input)input.value=level;$('#currentMusicValue',panel).textContent=level+'%';
  $('#currentMusicLoopField',panel).hidden=!!engine.playlist||!!engine.musicAsset.playlistId;$('#currentMusicLoop',panel).checked=engine.musicFadeOptions?.loop!==false;
}
function renderMixerRows(){const root=$('#mixerLiveRows');if(!root)return;renderCurrentMusicMix(root);root.innerHTML=[...engine.tracks.entries(),...[...engine.ambiences.tracks].map(([id,t])=>['amb:'+id,t])].map(([id,t])=>`<div class="live-mix-row"><span class="status-dot"></span><strong>${esc(t.name)}</strong><small>${Math.round(t.volume*100)}%</small><button type="button" class="icon-btn" data-stop-track="${esc(id)}" aria-label="Parar camada">${icon('stop')}</button></div>`).join('')+(engine.ambiences.jobs.size?`<div class="live-mix-row">${icon('bolt')}<strong>${esc(engine.ambiences.active?.name||'Ambiente')}</strong><small>${engine.ambiences.jobs.size} ocasionais</small></div>`:'')+(engine.musicAsset?`<div class="live-mix-row">${icon('music')}<strong>${esc(engine.musicAsset.name)}</strong><small>Música</small></div>`:'')||'<p class="empty-small">Inicie uma cena ou reproduza um item da biblioteca.</p>';$$('[data-stop-track]',root).forEach(b=>b.onclick=()=>{const id=b.dataset.stopTrack;const map=id.startsWith('amb:')?engine.ambiences.tracks:engine.tracks;const key=id.startsWith('amb:')?id.slice(4):id;if(id.startsWith('amb:'))engine.ambiences.toggleLayer(key,false).catch(e=>toast(e.message,true));else{engine.dispose(map.get(key));map.delete(key);engine.emit();}});}
function insertPageLink(source){if(!editor)return;const current=activeScriptEditor(source),root=editor;current.captureSelection();openForm({title:'Link para uma página',body:'<p class="dialog-description">Crie uma conexão no seu roteiro. Na leitura, o link abre a página sem interromper o áudio.</p><label class="field"><span>Página de destino</span><select name="pageId">'+campaign().pages.map(p=>option(p.id,p.title)).join('')+'</select></label>',submit:'Inserir link',onSubmit:form=>{const target=campaign().pages.find(p=>p.id===form.get('pageId'));return ()=>{if(editor===root&&current.el.isConnected)current.insertLink(target);};}});}
function openMarkdown(){const s=scene();openForm({title:'Editar Markdown',wide:true,body:'<p class="dialog-description">Os modos visual e Markdown editam o mesmo roteiro. Links: [[Nome da página]]. Cues: [[cue:id|Nome do botão]].</p><label class="field"><span>Conteúdo da cena</span><textarea name="markdown" class="source-editor" spellcheck="false">'+esc(s.markdown)+'</textarea></label>',onSubmit:form=>{s.markdown=String(form.get('markdown'));commit(true);}});}
function createPage(prefill=''){
  openForm({title:'Nova página',body:field('Título','title',prefill,'required maxlength="120" placeholder="Um lugar, personagem, sessão…"')+field('Pasta','folder',page()?.folder||'Sessão 01','required maxlength="80" list="folderOptions"')+`<datalist id="folderOptions">${[...new Set(campaign().pages.map(p=>p.folder).concat(['Personagens','Investigação','Locais','Banco do mestre']))].filter(Boolean).map(f=>option(f,f)).join('')}</datalist>`,submit:'Criar página',onSubmit:form=>{const title=String(form.get('title')).trim();if(!title)throw new Error('Dê um título à página.');const p=makePage(title,String(form.get('folder')).trim()||'Páginas');campaign().pages.push(p);collapsed.delete(p.folder);return ()=>navigate({pageId:p.id,sceneId:p.scenes[0].id});}});
}
function createScene(){openForm({title:'Nova cena',body:field('Nome da cena','title','','required maxlength="120" placeholder="Ex.: A porta no fim do corredor"'),submit:'Criar cena',onSubmit:form=>{const title=String(form.get('title')).trim();if(!title)throw new Error('Dê um nome à cena.');const s=makeScene(title);page().scenes.push(s);return ()=>{navigate({sceneId:s.id});editing=true;renderDocument();updateAudioUI();};}});}
function editPage(){const p=page();openForm({title:'Configurar página',body:field('Título','title',p.title,'required maxlength="120"')+field('Pasta','folder',p.folder||'Páginas','required maxlength="80"')+field('Tags (separadas por vírgula)','tags',(p.tags||[]).join(', '),'maxlength="250"')+'<label class="field"><span>Ícone</span><select name="icon">'+[['file','Página'],['book','Livro'],['folder','Pasta'],['eye','Investigação'],['shield','Personagem'],['music','Música'],['bell','Evento']].map(([v,l])=>option(v,l,v===(p.icon||'file'))).join('')+'</select></label>',onSubmit:form=>{const title=String(form.get('title')).trim();if(!title)throw new Error('Informe o título.');p.title=title;p.folder=String(form.get('folder')).trim()||'Páginas';p.tags=String(form.get('tags')).split(',').map(x=>x.trim()).filter(Boolean);p.icon=form.get('icon');commit(true);}});}
function pageOptions(){
  const p=page(),s=scene();openForm({title:'Página e cena',body:`<div class="option-list"><button type="button" id="editPageMeta">${icon('edit')} Configurar página <small>${esc(p.title)}</small></button><button type="button" id="renameScene">${icon('file')} Renomear cena <small>${esc(s.title)}</small></button>${s.textHistory?.length?`<button type="button" id="sceneTextHistory">${icon('file')} Versões anteriores do roteiro <small>${s.textHistory.length} versões</small></button>`:''}<button type="button" id="duplicateScene">${icon('copy')} Duplicar cena e direção sonora</button><button type="button" id="deleteScene" class="danger-text">${icon('trash')} Excluir cena atual</button><button type="button" id="deletePage" class="danger-text">${icon('trash')} Excluir página e cenas</button></div>`,onReady:root=>{
    $('#editPageMeta',root).onclick=editPage;$('#sceneTextHistory',root)?.addEventListener('click',()=>openSceneHistory(s));
    $('#renameScene',root).onclick=()=>openForm({title:'Renomear cena',body:field('Nome','title',s.title,'required maxlength="120"'),onSubmit:form=>{const title=String(form.get('title')).trim();if(!title)throw new Error('Informe um nome.');s.title=title;delete s.label;commit(true);}});
    $('#duplicateScene',root).onclick=()=>{const duplicate=clone(s);duplicate.id=uid('scene');duplicate.title+=' (cópia)';delete duplicate.label;if(duplicate.cinematic)delete duplicate.cinematic.remotePrewarmIds;p.scenes.splice(p.scenes.indexOf(s)+1,0,duplicate);$('#appDialog').close();navigate({sceneId:duplicate.id});};
    $('#deleteScene',root).onclick=()=>{if(p.scenes.length===1){toast('A página precisa de uma cena. Crie outra antes de excluir esta.',true);return;}confirmAction('Excluir cena?',`O roteiro e a direção de “${s.title}” serão excluídos.`,()=>{if(engine.active?.key===locationForScene().key)engine.stop();p.scenes=p.scenes.filter(x=>x!==s);return ()=>navigate({sceneId:p.scenes[0].id});});};
    $('#deletePage',root).onclick=()=>{if(campaign().pages.length===1){toast('A campanha precisa de uma página. Crie outra antes de excluir esta.',true);return;}confirmAction('Excluir página?',`“${p.title}” e suas ${p.scenes.length} cenas serão excluídas. Exporte um backup se quiser guardar uma cópia.`,()=>{if(engine.active?.pageId===p.id)engine.stop();campaign().pages=campaign().pages.filter(x=>x!==p);return ()=>navigate({pageId:campaign().pages[0].id,sceneId:campaign().pages[0].scenes[0].id});});};
  }});
}
function openSceneHistory(target){
  const history=target.textHistory||[];
  openForm({
    title:`Versões do roteiro · ${target.title}`,
    body:'<p class="dialog-description">As versões guardam o texto. A direção sonora e sua biblioteca continuam independentes.</p><div class="option-list">'+history.map((version,i)=>`<button type="button" data-text-version="${i}">${icon('file')} ${esc(version.title||'Versão anterior')}<small>${esc(new Date(version.at).toLocaleString('pt-BR'))}</small></button>`).join('')+'</div>',
    onReady:root=>{
      $$('[data-text-version]',root).forEach(button=>{
        button.onclick=()=>{
          const version=history[Number(button.dataset.textVersion)];
          openForm({title:version.title||'Versão anterior',wide:true,body:'<article class="document-body history-preview">'+renderReadBlocks(parseBlocks(version.markdown),campaign().pages)+'</article>',submit:'Restaurar este texto',onSubmit:()=>{
            target.textHistory.push({title:'Antes de restaurar uma versão',at:new Date().toISOString(),markdown:target.markdown});
            target.markdown=version.markdown;editing=false;commit(true);toast('Texto restaurado. A configuração de áudio foi mantida.');
          }});
        };
      });
    }
  });
}

function manageCampaigns(){
  openForm({title:'Suas campanhas',body:`<p class="dialog-description">Cada campanha tem suas páginas e cenas. A biblioteca de áudio é compartilhada pelo seu espaço.</p><div class="campaign-list">${state.campaigns.map(c=>`<div class="config-row"><span class="campaign-avatar">${esc(c.title[0].toUpperCase())}</span><div><strong>${esc(c.title)}</strong><small>${c.pages.length} páginas · ${c.pages.reduce((n,p)=>n+p.scenes.length,0)} cenas</small></div><button class="icon-btn" type="button" data-rename-campaign="${esc(c.id)}" aria-label="Editar campanha">${icon('edit')}</button><button class="icon-btn" type="button" data-delete-campaign="${esc(c.id)}" aria-label="Excluir campanha">${icon('trash')}</button></div>`).join('')}</div><button type="button" class="btn outline full" id="createCampaign">${icon('plus')} Nova campanha</button>`,onReady:root=>{
    $('#createCampaign',root).onclick=()=>campaignForm();$$('[data-rename-campaign]',root).forEach(b=>b.onclick=()=>campaignForm(state.campaigns.find(c=>c.id===b.dataset.renameCampaign)));
    $$('[data-delete-campaign]',root).forEach(b=>b.onclick=()=>{const c=state.campaigns.find(c=>c.id===b.dataset.deleteCampaign);if(state.campaigns.length===1){toast('Crie outra campanha antes de excluir a última.',true);return;}confirmAction('Excluir campanha?',`“${c.title}” e todas as páginas e cenas serão excluídas deste navegador.`,()=>{if(engine.active?.campaignId===c.id)engine.stop();state.campaigns=state.campaigns.filter(x=>x!==c);return ()=>navigate({campaignId:state.campaigns[0].id,pageId:state.campaigns[0].pages[0].id,sceneId:state.campaigns[0].pages[0].scenes[0].id});});});
  }});
}
function campaignForm(c=null){openForm({title:c?'Editar campanha':'Nova campanha',body:field('Nome da campanha','title',c?.title||'','required maxlength="120"')+field('Descrição (opcional)','description',c?.description||'','maxlength="240"'),submit:c?'Salvar':'Criar campanha',onSubmit:form=>{const title=String(form.get('title')).trim();if(!title)throw new Error('Informe um nome.');if(c){c.title=title;c.description=String(form.get('description')).trim();commit(true);}else{const p=makePage('Visão geral','Campanha');const value={id:uid('campaign'),title,description:String(form.get('description')).trim(),pages:[p]};state.campaigns.push(value);return ()=>navigate({campaignId:value.id,pageId:p.id,sceneId:p.scenes[0].id});}}});}
function openSearch(){
  openForm({title:'Encontrar na campanha',body:'<label class="search-field large">'+icon('search')+'<input id="globalSearch" type="search" placeholder="Página, cena ou trecho do roteiro…" autocomplete="off" aria-label="Buscar páginas e cenas"></label><div id="searchResults" class="search-results"></div>',onReady:root=>{
    const search=()=>{const term=$('#globalSearch',root).value.toLocaleLowerCase().trim();const results=campaign().pages.flatMap(p=>p.scenes.map(s=>({p,s}))).filter(({p,s})=>!term||`${p.title} ${s.title} ${s.markdown}`.toLocaleLowerCase().includes(term)).slice(0,30);$('#searchResults',root).innerHTML=results.map(({p,s})=>`<button type="button" data-search-page="${esc(p.id)}" data-search-scene="${esc(s.id)}">${icon('file')}<span><strong>${esc(s.title)}</strong><small>${esc(p.title)} / ${esc(p.folder||'Páginas')}</small></span>${icon('arrow')}</button>`).join('')||'<p class="empty-small">Nenhum resultado encontrado nesta campanha.</p>';$$('[data-search-page]',root).forEach(b=>b.onclick=()=>{$('#appDialog').close();navigate({pageId:b.dataset.searchPage,sceneId:b.dataset.searchScene});});};$('#globalSearch',root).oninput=search;search();$('#globalSearch',root).focus();
  }});
}
function openBackups(){
  openForm({title:'Backup da sua mesa',body:`<div class="backup-notice">${icon('shield')}<div><strong>Cópia de recuperação</strong><p>Sua sessão é salva automaticamente na conta do mestre. O backup é uma cópia extra para recuperação ou uso sem conexão.</p></div></div><div class="backup-summary"><span><strong>${state.campaigns.length}</strong> campanhas</span><span><strong>${state.campaigns.reduce((n,c)=>n+c.pages.length,0)}</strong> páginas</span><span><strong>${state.audioAssets.length}</strong> áudios</span></div><button type="button" class="btn primary full" id="exportBackup">${icon('download')} Exportar backup completo</button><p class="form-hint">Inclui campanhas, textos, configurações, playlists e arquivos de áudio enviados. Os seis áudios originais já acompanham o site.</p><hr><label class="field"><span>Restaurar backup (.json)</span><input type="file" id="backupInput" accept="application/json,.json"></label><p class="form-hint">A restauração substitui o espaço atual após sua confirmação.</p><button type="button" class="btn outline full" id="restoreBackup" disabled>${icon('upload')} Restaurar backup</button>`,onReady:root=>{
    $('#exportBackup',root).onclick=async e=>{e.currentTarget.disabled=true;try{persist();const blob=await exportWorkspace(state);downloadBlob(blob,`CRIS-Director-backup-${new Date().toISOString().slice(0,10)}.json`);toast('Backup completo preparado.');}catch(error){toast(error.message,true);}finally{if($('#exportBackup'))$('#exportBackup').disabled=false;}};
    $('#backupInput',root).onchange=()=>{$('#restoreBackup',root).disabled=!$('#backupInput',root).files.length;};
    $('#restoreBackup',root).onclick=async()=>{const file=$('#backupInput',root).files[0];if(!file)return;if(file.size>400*1024*1024){toast('Este backup é grande demais para ser restaurado neste navegador.',true);return;}const text=await file.text();confirmAction('Restaurar este backup?',`O conteúdo atual será substituído pelo arquivo “${file.name}”. Se precisar, exporte o espaço atual antes de continuar.`,async()=>{const restored=await importWorkspace(text);engine.stop();state=restored;editing=false;recoveryError=null;commit(true);toast('Backup restaurado.');},'Restaurar');};
  }});
}
function showHelp(){openForm({title:'Bem-vindo à sua mesa',body:`<div class="help-intro">${icon('book')}<p>O Campaign Director é independente do CRIS principal. Comece pela Casa São Martinho: as três cenas foram atualizadas e os sons de demonstração podem ser removidos na biblioteca.</p></div><div class="help-list"><p><b>Escreva.</b> Use “Editar página” para criar blocos, mudar títulos e inserir links. Digite / em um bloco vazio para escolher um tipo.</p><p><b>Prepare.</b> Nos botões + da direção, configure camadas, efeitos, cues e a timeline. Crie páginas e campanhas pela navegação.</p><p><b>Conduza.</b> Inicie uma cena e navegue à vontade. O áudio só troca de cena quando você clica em iniciar ou transicionar. No celular, toque no play para liberar o áudio.</p><p><b>Guarde.</b> Entre na mesma conta para sincronizar entre aparelhos. Backups ficam em Minha conta → Recuperação. A reprodução em segundo plano depende do navegador e do sistema.</p></div><div class="keyboard-help"><span><kbd>Espaço</kbd> Iniciar / pausar cena</span><span><kbd>1–9</kbd> Disparar gatilhos</span><span><kbd>S</kbd> Silêncio total</span><span><kbd>Ctrl / ⌘ K</kbd> Buscar na campanha</span></div><p class="form-hint">Spotify permanece conectado neste navegador. Ative o player na lateral antes da sessão. Use Transições na biblioteca para os fades gerais e a direção da cena para tempos específicos.</p>`});}

// App Shell permanece montado. Só o conteúdo do workspace é substituído.
$('#manageCampaigns').innerHTML=icon('more');$('#newPage').innerHTML=icon('plus');$('#menuToggle').innerHTML=icon('menu');$('#helpButton').innerHTML=icon('info');
$('#newPageBottom').innerHTML=icon('plus')+' Nova página';$('#openSearch').innerHTML=icon('search')+'<span>Encontrar na campanha</span><kbd>⌘ K</kbd>';
$('#openAmbiences').innerHTML=icon('rain')+'<span>Ambientes</span><span class="nav-new">✦</span>';
$('#openLibrary').innerHTML=icon('headphones')+'<span>Biblioteca de áudio</span><span class="nav-new">♫</span>';

$('#dockPrevious').innerHTML=icon('previous');$('#dockNext').innerHTML=icon('skip');$('#dockStop').innerHTML=icon('stop');$('#volumeIcon').innerHTML=icon('volume');$('#openMixer').innerHTML=icon('sliders')+'<span>Mixer</span>';
$('#homeBrand').onclick=e=>{e.preventDefault();navigate();};$('#campaignSwitch').onchange=e=>{const c=state.campaigns.find(c=>c.id===e.target.value);navigate({campaignId:c.id,pageId:c.pages[0].id,sceneId:c.pages[0].scenes[0].id});};
$('#newPage').onclick=()=>createPage();$('#newPageBottom').onclick=()=>createPage();$('#manageCampaigns').onclick=manageCampaigns;$('#openSearch').onclick=openSearch;$('#openLibrary').onclick=()=>navigate({view:'library'});$('#openAmbiences').onclick=()=>navigate({view:'ambiences'});$('#helpButton').onclick=showHelp;
const desktopSidebarToggle=$('#desktopSidebarToggle');
desktopSidebarToggle.innerHTML=icon('chevron');
let sidebarScrollTop=0;
function preserveReadingPosition(changeLayout){
  const card=$('.document-card'),body=$('#documentBody');
  // Keep the visible script block in view when its lines wrap differently.
  const readingTop=()=>Math.max(card.getBoundingClientRect().top,card.querySelector('.document-top').getBoundingClientRect().bottom);
  const topBefore=card&&readingTop();
  const anchor=card&&body
    ? [...body.children].flatMap(block=>block.matches('.editor-text-run')?[...block.children]:[block])
      .find(block=>!block.matches('.master-note,.script-note-marker')&&block.getBoundingClientRect().bottom>topBefore)
    : null;
  const anchorTop=anchor?.getBoundingClientRect().top;
  changeLayout();
  if(anchor){
    const rect=anchor.getBoundingClientRect();
    const top=Math.max(anchorTop+readingTop()-topBefore,readingTop()-rect.height+1);
    card.scrollTop+=rect.top-top;
  }
}
const directorWidthKey='cris-director:expanded-panel-width';
const minDirectorWidth=260,maxDirectorWidth=560,minScriptWidth=410;
const desktopLayout=matchMedia('(min-width:961px)');
let directorResizeObserver;
try{
  const width=Number(localStorage.getItem(directorWidthKey));
  if(width>=minDirectorWidth&&width<=maxDirectorWidth)document.body.style.setProperty('--director-width',width+'px');
}catch{/* Storage may be unavailable in a private session. */}
function setupDirectorResize(){
  directorResizeObserver?.disconnect();
  document.body.classList.remove('director-resizing');
  const handle=$('#directorResizeHandle'),stage=handle.parentElement,panel=$('#directorPanel');
  const maxWidth=()=>Math.max(minDirectorWidth,Math.min(maxDirectorWidth,stage.clientWidth-parseFloat(getComputedStyle(stage).columnGap)-minScriptWidth));
  const describe=()=>{
    if(!handle.getClientRects().length)return;
    const width=Math.round(panel.getBoundingClientRect().width);
    handle.setAttribute('aria-valuemin',String(minDirectorWidth));
    handle.setAttribute('aria-valuemax',String(maxWidth()));
    handle.setAttribute('aria-valuenow',String(width));
    handle.setAttribute('aria-valuetext',width+' pixels');
  };
  const resize=value=>{
    const width=Math.round(Math.max(minDirectorWidth,Math.min(value,maxWidth())));
    preserveReadingPosition(()=>document.body.style.setProperty('--director-width',width+'px'));
    describe();
    return width;
  };
  const save=width=>{
    try{localStorage.setItem(directorWidthKey,String(width));}catch{/* Keep the current width in memory. */}
  };
  let drag=null,frame=0;
  handle.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||!desktopLayout.matches)return;
    e.preventDefault();
    handle.focus({preventScroll:true});
    handle.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,start:e.clientX,x:e.clientX,width:panel.getBoundingClientRect().width};
    document.body.classList.add('director-resizing');
  };
  const applyDrag=()=>resize(drag.width+drag.start-drag.x);
  handle.onpointermove=e=>{
    if(e.pointerId!==drag?.id)return;
    drag.x=e.clientX;
    if(!frame)frame=requestAnimationFrame(()=>{
      frame=0;
      if(handle.isConnected&&handle.getClientRects().length)applyDrag();
    });
  };
  const finish=e=>{
    if(e.pointerId!==drag?.id)return;
    cancelAnimationFrame(frame);
    frame=0;
    if(e.type==='pointerup')drag.x=e.clientX;
    if(desktopLayout.matches&&drag.x!==drag.start&&handle.getClientRects().length)save(applyDrag());
    drag=null;
    document.body.classList.remove('director-resizing');
  };
  handle.onpointerup=handle.onpointercancel=handle.onlostpointercapture=finish;
  handle.onkeydown=e=>{
    const width=panel.getBoundingClientRect().width;
    const next={ArrowLeft:width+16,ArrowRight:width-16,Home:minDirectorWidth,End:maxWidth()}[e.key];
    if(next===undefined)return;
    e.preventDefault();
    save(resize(next));
  };
  directorResizeObserver=new ResizeObserver(describe);
  directorResizeObserver.observe(panel);
  directorResizeObserver.observe(stage);
  describe();
}
$('#previousPage').innerHTML=icon('chevron');
$('#nextPage').innerHTML=icon('chevron');
const directorLayoutButtons=$$('[data-director-layout-option]');
for(const button of directorLayoutButtons){
  button.onclick=()=>preserveReadingPosition(()=>{
    document.body.dataset.directorLayout=button.dataset.directorLayoutOption;
    for(const option of directorLayoutButtons)option.setAttribute('aria-pressed',String(option===button));
  });
}
desktopSidebarToggle.onclick=()=>{
  const sidebar=$('#sidebar');
  const collapsing=!document.body.classList.contains('desktop-sidebar-collapsed');
  if(collapsing)sidebarScrollTop=sidebar.scrollTop;
  preserveReadingPosition(()=>{
    document.body.classList.toggle('desktop-sidebar-collapsed',collapsing);
    if(!collapsing)sidebar.scrollTop=sidebarScrollTop;
  });
  const label=collapsing?'Restaurar navegação':'Recolher navegação';
  desktopSidebarToggle.setAttribute('aria-expanded',String(!collapsing));
  desktopSidebarToggle.setAttribute('aria-label',label);
  desktopSidebarToggle.title=label;
};
$('#menuToggle').onclick=()=>document.body.classList.toggle('sidebar-open');$('#sidebarScrim').onclick=()=>document.body.classList.remove('sidebar-open');
setupSessionTools();
$('#sessionMode').onclick=()=>{
  preserveReadingPosition(()=>{
    state.ui.sessionMode=!state.ui.sessionMode;
    updateSessionMode();
  });
  persist();
};
$('#dockPlay').onclick=()=>{if(engine.active||engine.musicAsset||engine.tracks.size||engine.ambiences.active)engine.toggleTransport();else playSelected();};$('#dockPrevious').onclick=()=>engine.nextMusic(-1);$('#dockNext').onclick=()=>engine.nextMusic(1);$('#dockStop').onclick=()=>engine.stopSoft();$('#openMixer').onclick=openMixer;$('#closeYoutube').onclick=()=>engine.closeYouTube();
setupYouTubeWindow({panel:$('#youtubePanel'),dock:$('#audioDock'),moveButton:$('#moveYoutube'),sizeButton:$('#sizeYoutube'),getCompact:()=>state.settings.youtubeCompact!==false,setCompact:value=>{state.settings.youtubeCompact=value;autosave();}});
$('#spotifyVolume').oninput=e=>{state.settings.spotifyVolume=Number(e.target.value)/100;engine.applySpotifyVolume();$('#spotifyVolumeValue').textContent=e.target.value+'%';autosave();};
$('#spotifyRepeat').onclick=async()=>{const button=$('#spotifyRepeat'),modes=['off','context','track'],mode=modes[(modes.indexOf(engine.spotify.repeatMode)+1)%3];button.disabled=true;try{if(await engine.spotify.setRepeatMode(mode)){if(engine.musicFadeOptions)engine.musicFadeOptions.loop=mode!=='off';updateAudioUI();}}catch(error){toast(error.message,true);}finally{button.disabled=false;}};
$('#spotifyFadeSettings').onclick=()=>library.spotify.open();$('#spotifyPlaylistView').onclick=()=>{if(!engine.musicAsset?.spotifyUri?.startsWith('spotify:playlist:'))return;if($('#directorPanel')){$('[data-mobile-pane=director]')?.click();directorPlaylist.showCurrent();}else library.spotify.openPlaylist(engine.musicAsset);};
async function seekSpotify(seconds){try{await engine.spotify.seek(seconds*1000,{fadeIn:state.settings.spotifyFadeIn,fadeOut:state.settings.spotifyFadeOut});}catch(error){toast(error.message,true);}finally{seekDragging=false;updateTick();}}
$('#spotifySeek').oninput=e=>{seekDragging=true;$('#spotifyElapsed').textContent=formatTime(Number(e.target.value));};$('#spotifySeek').onchange=e=>seekSpotify(Number(e.target.value));$('#spotifySeek').onpointercancel=()=>{seekDragging=false;updateTick();};$('#spotifyRestart').onclick=()=>seekSpotify(0);
$('#masterVolume').oninput=e=>{engine.setMix('master',Number(e.target.value)/100);autosave();};
engine.addEventListener('change',()=>{updateAudioUI();directorPlaylist.update();if(state.ui.view==='library')library.renderRows();});engine.addEventListener('tick',updateTick);engine.addEventListener('error',e=>toast(e.detail.message,true));
engine.addEventListener('message',e=>toast(e.detail.message));
engine.addEventListener('board-action',async e=>{try{await boardLink.send(e.detail.itemId,e.detail.action,e.detail.campaignId);toast('Comando enviado ao quadro do mestre.');}catch(error){toast('A pista não foi enviada: '+error.message,true);}});
engine.addEventListener('navigate',e=>{const p=campaign().pages.find(p=>p.id===e.detail.pageId);if(p)navigate({pageId:p.id,sceneId:e.detail.sceneId||p.scenes[0].id});else toast('A página desta cue não está na campanha atual.',true);});
engine.addEventListener('settings',autosave);
engine.addEventListener('youtubequeue',e=>{const asset=state.audioAssets.find(a=>a.id===e.detail.assetId);if(!asset)return;const items=e.detail.items;if(JSON.stringify(asset.youtubeTracks)!==JSON.stringify(items)){asset.youtubeTracks=items;asset.youtubeTracksAt=new Date().toISOString();autosave();}if(state.ui.view==='library'&&library.youtube.assetId===asset.id)library.youtube.render();});
engine.addEventListener('youtubetrack',e=>{const asset=state.audioAssets.find(a=>a.id===e.detail.assetId);if(asset&&e.detail.title){asset.metadataTitle=e.detail.title;if(!asset.playlistId&&/^Faixa \d+$/i.test(asset.name))asset.name=e.detail.title;autosave();}if(state.ui.view==='library')library.renderRows();});
engine.addEventListener('cue',e=>{const button=$(`[data-trigger="${CSS.escape(e.detail.id)}"]`);button?.classList.remove('fired');requestAnimationFrame(()=>{button?.classList.add('fired');setTimeout(()=>button?.classList.remove('fired'),700);});});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){$('#blockPopover')?.remove();document.body.classList.remove('sidebar-open');}
  if($('#appDialog').open||document.querySelector('.cinematic-workspace'))return;
  const target=document.activeElement,typing=target?.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(target?.tagName);
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!typing){e.preventDefault();openSearch();return;}if(typing)return;
  if(e.code==='Space'&&target?.tagName!=='BUTTON'){e.preventDefault();playSelected();}
  if(e.key.toLowerCase()==='s'){e.preventDefault();engine.stopSoft();}
  const trigger=scene().triggers.find(t=>t.key===e.key);if(trigger)fireTrigger(trigger.id);
});
window.CRIS_DIRECTOR_CINEMATIC_DIAGNOSTICS=()=>({...cinematic.diagnostics(),localCacheBytes:sequence.cacheBytes(),localSlots:sequence.slots.size});
window.addEventListener('pagehide',persist);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')persist();});
window.addEventListener('error',e=>{console.error('CRIS runtime error:',e.error);});
normalizeSelection();renderApp();
if(recoveryError)openForm({title:'Recuperar seus dados',body:'<p class="dialog-description">Os dados salvos neste navegador não puderam ser lidos. Eles foram preservados. Você pode baixar o conteúdo para recuperação ou restaurar um backup válido.</p><button type="button" class="btn outline full" id="downloadRecovery">Baixar os dados preservados</button><button type="button" class="btn primary full" id="recoveryImport">Importar um backup</button>',onReady:root=>{$('#downloadRecovery',root).onclick=()=>downloadBlob(new Blob([localStorage.getItem(STORAGE_KEY)||''],{type:'application/json'}),'CRIS-dados-recuperacao.json');$('#recoveryImport',root).onclick=openBackups;}});
else persist();
cloudUI=new CloudUI({state:()=>state,persist,blocked:()=>!!recoveryError,canApply:()=>!editing&&!playing()&&!$('#appDialog').open&&!document.querySelector('.cinematic-workspace'),backups:openBackups,restore:next=>{engine.stop();state=next;editing=false;normalizeSelection();saveState(state);renderApp();}});
cloudUI.account.addEventListener('change',reconcileCinematic);
cloudUI.sync.addEventListener('change',reconcileCinematic);

if(new URLSearchParams(location.search).get('spotify')==='connected'){history.replaceState(null,'',location.pathname);toast('Spotify conectado. Use Ativar player Spotify na lateral.');}
