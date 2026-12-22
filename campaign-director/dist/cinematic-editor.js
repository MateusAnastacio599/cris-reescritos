import {exportImageVariant} from './cinematic-image-variant.js?v=liveperformance01';
import {prepareAtmosphericComposition} from './cinematic-campaign-cover.js?v=atmospheric01';
import {StudioTimeline} from './cinematic-studio-timeline.js?v=richsceneblocks01';
import {StudioDevicePreview} from './cinematic-studio-preview.js?v=studioux02';
import {readStudioNumber,setStudioNumber,mountStudioNumbers} from './cinematic-studio-units.js?v=studioux02';
import {createStudioWorkspace,openStudioWorkspace} from './cinematic-workspace.js?v=richsceneblocks01';
import {StudioMediaCards} from './cinematic-file-card.js?v=studioux01c-webm01';
import {cinematicReferenceAudit,cinematicUsage,commitCinematicDeletion,reorderCinematic} from './cinematic-crud.js?v=richsceneblocks01';
import {prepareCinematicImport} from './cinematic-import.js?v=studioux01a-webm01';
import {ownsStudio,releaseStudio,numericInvalid,captureContext,restoreContext,arrangeStudio,confirmStudio} from './cinematic-studio-ui.js?v=richsceneblocks01';
import {sceneSpan} from './cinematic-timing.js?v=directorcinematic02';
const DIRECTION_KEYS=['camera','lighting','sceneDuration','backgroundVideo'];
import {StudioProperties} from './cinematic-studio-properties.js?v=richsceneblocks01';
import {StudioHistory} from './cinematic-studio-history.js?v=directorcinematic02';
import {CinematicLayersEditor} from './cinematic-layers-editor.js?v=richsceneblocks01';
import {cinematicItems,CINEMATIC_MAX_ITEMS,CINEMATIC_MOTIONS,CINEMATIC_TYPES,CINEMATIC_DEFAULTS,canLoopCinematic,cinematicEnding,cinematicFades,cinematicTotal,checkCinematicImage,checkCinematicUpload,withCinematic,duplicateCinematic} from './cinematic-model.js?v=directorcinematic02';
import {cinematicImages,imageKey,loadCinematicMedia,validateCompositionMedia} from './cinematic-media.js?v=directorcinematic02-webm01';
import {mountMotionNotice} from './cinematic-motion.js?v=directorcinematic02';
import {CinematicFrame} from './cinematic-frame.js?v=mobilefit01-webm01';
import {$,esc,field,option} from './ui.js?v=richsceneblocks01';

export function openCinematic({scene,save,present,stop,subscribe,cloud=()=>({}),backup=async()=>{throw Error('Backup indisponível.');},recoverBackup=()=>{},recoveryList=()=>[],onDeleted=()=>{},openReference=()=>{},onClose=()=>{}}){
  if(document.querySelector('.cinematic-workspace')){document.querySelector('.cinematic-workspace').focus();return;}
  const dialog=createStudioWorkspace(),initial=cinematicItems(scene)[0],instance=crypto.randomUUID();
  const owns=()=>ownsStudio(root,instance);
  const history=new StudioHistory();
  let direction={},draftId,backgroundId=null,backgroundRemoved=false,mediaCards,wasInvalid=false,restoring=false,properties,clockTimer;
  let root,frame,composer,unsubscribe,removeNotice,closed=false,selectionVersion=0,presenting=false,lastSelected=initial?.id??'';
  const item=()=>cinematicItems(scene).find(entry=>entry.id===$('[name=selected]',root).value);
  const status=message=>{if(!closed&&owns())$('.cinematic-status',root).textContent=message;};
  const imageFor=async()=>{
    if(backgroundRemoved)throw Error('Adicione uma imagem de fundo antes de salvar ou usar Prévia.');
    const file=$('[name=image]',root).files[0];
    const image=(backgroundId&&(composer.files.get(backgroundId)??await cinematicImages.get(backgroundId)))??file??(item()&&await cinematicImages.get(item().imageId));
    if(!image)throw Error('Imagem indisponível neste navegador. Anexe o arquivo novamente.');
    return checkCinematicImage(image);
  };
  const values=()=>({
    id:item()?.id??draftId,
    name:$('[name=title]',root).value.trim(),motion:$('[name=motion]',root).value,
    seconds:readStudioNumber($('[name=seconds]',root)),intensity:readStudioNumber($('[name=intensity]',root)),
    ending:$('[name=ending]',root).value,hold:readStudioNumber($('[name=hold]',root)),
    fadeIn:readStudioNumber($('[name=fadeIn]',root)),fadeOut:readStudioNumber($('[name=fadeOut]',root)),
    ...(composer?.layers.length?{layers:composer.value()}:{}),...structuredClone(direction),
  });
  const dirty=()=>{
    const saved=item();
    if(numericInvalid(root)||root.querySelector('[data-camera-invalid=true],[data-direction-invalid=true],[data-properties-invalid=true]'))return true;
    if(!saved||backgroundRemoved||backgroundId&&backgroundId!==saved.imageId||$('[name=image]',root).files.length||composer?.busy)return true;
    if(JSON.stringify(composer?.value()??[])!==JSON.stringify(saved.layers??[]))return true;
    if(JSON.stringify(direction)!==JSON.stringify(Object.fromEntries(DIRECTION_KEYS.filter(k=>saved[k]!==undefined).map(k=>[k,saved[k]]))))return true;
    const draft=values(),settings={...saved,...cinematicEnding(saved),...cinematicFades(saved)};
    return ['name','motion','seconds','intensity','ending','hold','fadeIn','fadeOut'].some(key=>draft[key]!==settings[key]);
  };
  const syncDraft=()=>{if(closed||!owns())return;
    const motion=$('[name=motion]',root).value,ending=$('[name=ending]',root);
    const loop=canLoopCinematic(motion);
    ending.querySelector('[value=loop]').disabled=!loop;
    if(!loop)ending.value='auto';
    const hold=$('[name=hold]',root);
    hold.disabled=ending.value==='loop';
    hold.closest('label').hidden=hold.disabled;
    const draft=values();
    $('[data-duration]',root).textContent=ending.value==='loop'
      ?'Repete até encerrar. A saída respeita o fade configurado.'
      :`Duração total: ${cinematicTotal(draft).toLocaleString('pt-BR')} s. A cena permanece ativa até ${sceneSpan(draft).toLocaleString('pt-BR')} s; depois acontece o fade de saída.`;
    $('[data-undo]',root).disabled=history.index<=0;$('[data-redo]',root).disabled=history.index>=history.entries.length-1;
    const changed=dirty();
    const invalid=numericInvalid(root)||!!root.querySelector('[data-camera-invalid=true],[data-direction-invalid=true],[data-properties-invalid=true]');
    if(wasInvalid&&!invalid)status('Parâmetros válidos.');wasInvalid=invalid;
    const missing=backgroundRemoved||composer.layers.some(l=>!l.imageId);
    $('[data-present]',root).disabled=changed||composer?.busy;$('#studioSave',dialog).disabled=invalid||missing||!!composer?.busy||saving;
    root.dataset.playback=frame?.item?(frame.playing?'playing':'paused'):'editing';
    for(const b of root.querySelectorAll('[data-cinematic-order]')){const index=cinematicItems(scene).findIndex(i=>i.id===item()?.id);b.disabled=changed||saving||index<0||index+Number(b.dataset.cinematicOrder)<0||index+Number(b.dataset.cinematicOrder)>=cinematicItems(scene).length;}
    $('[data-delete-cinematic]',root).disabled=!item()||changed||saving||presenting;
    $('[data-duplicate]',root).disabled=changed||cinematicItems(scene).length>=CINEMATIC_MAX_ITEMS;
    $('[data-cinematic-draft]',root).textContent=invalid?'Confira os parâmetros indicados antes de salvar ou apresentar.':composer?.busy?'Carregando mídia…':changed
      ?'Alterações não salvas. Prévia testa o rascunho; Salvar guarda os ajustes.'
      :'Salvo localmente. Apresente aos jogadores pela cue no roteiro.';
  };
  let saving=false,units;
  const fill=({preserveHistory=false}={})=>{
    timeline?.finish(null,true);
    const context=captureContext(properties.root);
    selectionVersion++;
    draftId=crypto.randomUUID();backgroundId=null;backgroundRemoved=false;direction={};
    const selected=item();
    for(const key of DIRECTION_KEYS)if(selected?.[key])direction[key]=structuredClone(selected[key]);
    $('[name=title]',root).value=selected?.name??'';
    const config=selected?{...selected,...cinematicEnding(selected),...cinematicFades(selected)}:CINEMATIC_DEFAULTS;
    for(const key of ['motion','seconds','intensity','ending','hold','fadeIn','fadeOut'])setStudioNumber($('[name='+key+']',root),config[key]);
    $('[name=image]',root).value='';
    composer.lighting=direction.lighting;composer.backgroundVideo=direction.backgroundVideo;composer?.reset(selected,{retainFiles:preserveHistory});lastSelected=selected?.id??'';
    if(!preserveHistory){properties.contexts.clear();properties.renderedKey=null;}properties.render();if(!preserveHistory)history.reset(snapshot());syncDraft();
    if(!preserveHistory)frame.clear({immediate:true});else restoreContext(properties.root,context);refreshTracks();
    mediaCards?.invalidate();status(selected?'':'Anexe uma imagem para preparar a apresentação.');
  };
  const snapshot=()=>({draft:values(),backgroundId:backgroundRemoved?null:backgroundId??item()?.imageId??null,backgroundRemoved});
  const refreshTracks=()=>{const duration=root.querySelector('[data-track-duration]');if(duration)duration.textContent=sceneSpan(values())+' s';timeline?.render();};
  let previewRefresh,timeline,devicePreview,preparingSeek,requestedTime=0;
  const record=()=>{if(closed||!owns())return;selectionVersion++;if(!restoring)history.record(snapshot());syncDraft();refreshTracks();mediaCards?.refresh();if(frame?.item&&!composer.busy&&!numericInvalid(root)){clearTimeout(previewRefresh);previewRefresh=setTimeout(async()=>{if(!closed&&owns()&&frame.item)await $('[data-preview]',root).onclick({refresh:true});},450);}};
  const restore=state=>{
    if(!state)return;timeline?.finish(null,true);const context=captureContext(properties.root);restoring=true;direction={};for(const k of DIRECTION_KEYS)if(state.draft[k])direction[k]=structuredClone(state.draft[k]);
    backgroundId=state.backgroundId;backgroundRemoved=!!state.backgroundRemoved;draftId=state.draft.id;for(const k of ['title','motion','seconds','intensity','ending','hold','fadeIn','fadeOut'])setStudioNumber($('[name='+k+']',root),state.draft[k==='title'?'name':k]);
    $('[name=image]',root).value='';composer.lighting=direction.lighting;composer.backgroundVideo=direction.backgroundVideo;composer.reset(state.draft,{retainFiles:true});properties.render();restoring=false;selectionVersion++;syncDraft();refreshTracks();mediaCards?.invalidate();restoreContext(properties.root,context);void frame.clear({immediate:true});
  };
  const run=async(action)=>{
    const version=selectionVersion;
    try{await action(()=>!closed&&owns()&&version===selectionVersion);}
    catch(error){if(!closed&&owns()&&version===selectionVersion)status(error.message);}
  };
  openStudioWorkspace(dialog,{

    body:`<p class="form-hint">${esc(scene.title)} · Arquivos locais e sincronização da sessão são conferidos separadamente.</p>
      <label class="field"><span>Qualidade da cópia de visualização</span><select data-image-variant><option value="screen">Tela · até 1920 px · WebP 90%</option><option value="light">Leve · até 1280 px · WebP 80%</option></select></label><button class="btn outline" type="button" data-export-variant>Baixar cópia de visualização</button><small data-variant-hint>Gera outro arquivo. O fundo e as mídias salvas permanecem originais; importe a cópia somente se desejar.</small>
      <button class="btn outline" type="button" data-campaign-cover>Aplicar composição atmosférica</button>
      <label class="field"><span>Apresentação</span><select name="selected">${option('','Nova apresentação',!initial)}${cinematicItems(scene).map(entry=>option(entry.id,entry.name,entry===initial)).join('')}</select></label>
      ${field('Nome','title','','required maxlength="100"')}
      ${field('Imagem (PNG, JPEG ou WebP, até 12 MB)','image','',`type="file" accept="${CINEMATIC_TYPES.join(',')}"`)}

      <label class="field"><span>Estilo cinematográfico</span><select name="motion">${Object.entries(CINEMATIC_MOTIONS).map(([id,label])=>option(id,label)).join('')}</select></label>
      <div class="cinematic-form-grid">${field('Duração do movimento (s)','seconds','12','type="number" min="3" max="60" required')}${field('Intensidade (0–30%)','intensity','12','type="number" min="0" max="30" required')}</div>
      <div class="cinematic-form-grid">
        <label class="field"><span>Ao terminar</span><select name="ending"><option value="auto">Encerrar automaticamente</option><option value="loop">Repetir até encerrar</option></select></label>
        ${field('Permanência (segundos)','hold','2','type="number" min="0" max="20" required')}
      </div>
      <div class="cinematic-form-grid">${field('Fade de entrada (s)','fadeIn','.3','type="number" min="0" max="5" step="0.1" required')}${field('Fade de saída (s)','fadeOut','.3','type="number" min="0" max="5" step="0.1" required')}</div>
      <p class="form-hint" data-duration></p>
      <div class="cinematic-motion-notice" data-motion-notice role="status" hidden></div>
      <p class="form-hint">A prévia é local. Apresente aos jogadores pela cue no roteiro.</p>
      <p class="form-hint cinematic-draft" data-cinematic-draft aria-live="polite"></p>
      <div class="cinematic-actions"><button class="btn outline" type="button" data-undo>Desfazer</button><button class="btn outline" type="button" data-redo>Refazer</button><button class="btn outline" type="button" data-preview>Prévia local</button>
      <button class="btn primary" type="button" data-present>Apresentar</button>
      <button class="btn outline" type="button" data-duplicate>Duplicar apresentação salva</button>
      <button class="btn outline" type="button" data-cinematic-order="-1">Mover apresentação antes</button><button class="btn outline" type="button" data-cinematic-order="1">Mover apresentação depois</button><button class="btn outline" type="button" data-delete-cinematic>Excluir apresentação</button><button class="btn outline" type="button" data-recovery>Baixar backup de exclusão</button>
      <button class="btn outline" type="button" data-stop>Encerrar apresentação</button></div>
      <p role="status" class="cinematic-status"></p>
      <section class="cinematic-layers-editor"></section>`,
    async onSubmit(){
      if(saving)return false;
      if(numericInvalid(root)||root.querySelector('[data-camera-invalid=true],[data-direction-invalid=true],[data-properties-invalid=true]'))throw Error('Corrija os ajustes inválidos da câmera ou da direção antes de salvar.');
      saving=true;syncDraft();try{
      const version=selectionVersion,selected=item(),draft=values(),image=await imageFor();
      if(!selected&&cinematicItems(scene).length>=CINEMATIC_MAX_ITEMS)throw Error('Esta cena já tem 12 apresentações.');
      if(composer.busy)throw Error('Aguarde o carregamento da camada antes de salvar.');
      draft.imageId=await imageKey(image);
      const media=await composer.assets(draft,image);
      if(draft.layers?.length||draft.backgroundVideo)await validateCompositionMedia(draft,media,{decode:true});
      else{
        const bitmap=await createImageBitmap(image).catch(()=>{throw Error('Não foi possível abrir a imagem. Escolha outro arquivo.');});
        const pixels=bitmap.width*bitmap.height;bitmap.close();
        if(!pixels||pixels>40000000)throw Error('Use uma imagem com até 40 megapixels.');
      }
      if(closed||!owns()||version!==selectionVersion)return false;
      const entries=(draft.layers?.length||draft.backgroundVideo)?Object.entries(media):[[draft.imageId,image]];
      await cinematicImages.putAll(entries);
      if(closed||!owns()||version!==selectionVersion)return false;
      const prior=scene.cinematic;
      scene.cinematic=withCinematic(scene,draft);
      if(!save(scene)){
        if(prior===undefined)delete scene.cinematic;else scene.cinematic=prior;
        throw Error('A apresentação não pôde ser salva nesta cena.');
      }
      $('[name=selected]',root).innerHTML=option('','Nova apresentação')+cinematicItems(scene).map(entry=>option(entry.id,entry.name,entry.id===draft.id)).join('');
      fill({preserveHistory:true});
      status('Apresentação salva nesta cena.');
      return false;
      }finally{saving=false;syncDraft();}
    },
    onReady(body){
      root=body;root.dataset.studioInstance=instance;root.classList.add('cinematic-studio');
      mediaCards=new StudioMediaCards({cloud,report:status});
      const settings=document.createElement('div');settings.className='cinematic-studio-settings';
      for(const selector of ['[name=selected]','[name=title]','[name=image]','[name=motion]'])settings.append($(selector,root).closest('label'));
      for(const node of [...root.querySelectorAll('.cinematic-form-grid,[data-duration]')])settings.append(node);
      settings.prepend($('[data-campaign-cover]',root));settings.append($('[data-image-variant]',root).closest('label'),$('[data-export-variant]',root),$('[data-variant-hint]',root));
      composer=new CinematicLayersEditor($('.cinematic-layers-editor',root),{background:imageFor,onChange:record,onError:status,onSelect:()=>{if(properties){if(!['effects','transform'].includes(properties.section))properties.section='transform';properties.render();}}});
      composer.mediaCards=mediaCards;composer.onMediaRemoved=()=>void frame?.clear({immediate:true});composer.mountMediaCards();
      properties=new StudioProperties($('[data-studio-properties]',root),{composer,read:()=>structuredClone(direction),change:value=>{const lightingChanged=JSON.stringify(direction.lighting)!==JSON.stringify(value.lighting);direction=value;composer.lighting=direction.lighting;composer.backgroundVideo=direction.backgroundVideo;composer.camera=direction.camera;record();if(lightingChanged)composer.refreshLights();}});
      composer.useBackground=async file=>{file=(await prepareCinematicImport(file)).blob;const id=await imageKey(file);composer.pool(id,file);backgroundId=id;backgroundRemoved=false;$('[name=image]',root).value='';record();void composer.render();};
      composer.onSelectLight=id=>{composer.selectedLight=id;properties.section='lighting';properties.render();};composer.onLightingChange=lighting=>{direction.lighting=lighting;record();properties.render();};composer.onLightFeedback=()=>{for(const input of properties.root.querySelectorAll('[data-direction-value]')){const path=input.dataset.directionValue.split('.');let v=composer.lighting;for(const k of path)v=v?.[k];if(typeof v==='number')setStudioNumber(input,v);}};
      properties.preview=()=>$('[data-preview]',root).click();properties.presentation=settings;properties.section='presentation';composer.onAnchor=(layer,anchor)=>properties.anchor(layer,anchor);composer.onCameraChange=camera=>{direction.camera=camera;record();properties.render();};
      properties.render();
      arrangeStudio(root,dialog);
      frame=new CinematicFrame($('.cinematic-frame',root),{onWarning:status,fit:'contain'});devicePreview=new StudioDevicePreview($('.cinematic-stage',root),frame);
      timeline=new StudioTimeline($('[data-studio-tracks]',root),{read:()=>({...values(),...direction,layers:composer.layers}),commit:()=>{record();properties.render();},error:status,seek:async time=>{requestedTime=time;if(!frame.item){preparingSeek??=$('[data-preview]',root).onclick({paused:true}).finally(()=>preparingSeek=null);await preparingSeek;}if(!closed&&frame.item)frame.seek(requestedTime);},inspect:(index,track)=>{if(composer.beforeSelect?.()===false)return false;properties.section='direction';properties.render();const details=properties.root.querySelectorAll('.cinematic-window-list>details')[index];if(details){details.open=true;details.dataset.timelineSelected='true';details.scrollIntoView({block:'nearest'});}},feedback:(index,window)=>{for(const n of properties.root.querySelectorAll('[data-window-field^="'+index+'."]'))setStudioNumber(n,window[n.dataset.windowField.split('.')[1]]);}});removeNotice=mountMotionNotice($('[data-motion-notice]',root));
      const requestClose=()=>{if(saving){status('Aguarde o salvamento terminar.');return;}if(dirty())confirmStudio(root,'Fechar sem salvar as alterações desta apresentação?',()=>dialog.close());else dialog.close();};
      const unload=e=>{if(dirty()){e.preventDefault();e.returnValue='';}};window.addEventListener('beforeunload',unload);
      $('#studioBack',dialog).onclick=requestClose;dialog.addEventListener('cancel',cancelClose);function cancelClose(e){e.preventDefault();requestClose();}
      $('[name=selected]',root).onchange=e=>{const next=e.target.value;e.target.value=lastSelected;if(dirty())confirmStudio(root,'Trocar de apresentação e descartar as alterações não salvas?',()=>{e.target.value=next;fill();});else{e.target.value=next;fill();}};
      composer.beforeSelect=()=>{if(numericInvalid(properties.root)||properties.root.querySelector('[data-camera-invalid=true],[data-direction-invalid=true],[data-properties-invalid=true]')){status('Corrija o parâmetro indicado antes de mudar de contexto.');properties.root.querySelector('input:invalid')?.focus();return false;}return true;};
      composer.onSolo=()=>{if(frame.item)$('[data-preview]',root).onclick({refresh:true});};
      const refresh=async event=>{
        if(closed||event.target.name==='selected'||!event.target.name)return;
        if(event.target.name==='image'){
          if(event.type!=='change')return;const file=event.target.files[0];if(!file)return;const version=++selectionVersion,revision=composer.revision;composer.busy=true;syncDraft();
          try{await checkCinematicUpload(file);const optimized=await prepareCinematicImport(file),image=optimized.blob,id=await imageKey(image);if(closed||!owns()||version!==selectionVersion)return;composer.pool(id,image);backgroundId=id;backgroundRemoved=false;$('[name=image]',root).value='';record();void composer.render();status('Arquivo validado · Alterações não salvas.'+(optimized.savedBytes?' PNG otimizado sem perda · '+Math.round(optimized.savedBytes/1024)+' KiB a menos.':''));}catch(error){$('[name=image]',root).value='';status(error.message);}finally{if(!closed&&owns()&&revision===composer.revision){composer.busy=false;syncDraft();}}return;
        }
        record();
      };
      const backgroundInput=$('[name=image]',root);backgroundInput.onchange=e=>{e.stopPropagation();return refresh(e);};
      mediaCards.mount(backgroundInput,{resolve:async()=>({id:backgroundRemoved?null:backgroundId||item()?.imageId,blob:composer.files.get(backgroundId)}),remove:()=>confirmStudio(root,'Remover o fundo e seu WebM do rascunho? O arquivo original e a versão salva serão preservados até substituir e salvar.',()=>{backgroundRemoved=true;backgroundId=null;delete direction.backgroundVideo;composer.backgroundVideo=null;backgroundInput.value='';composer.disposeView();void frame.clear({immediate:true});record();mediaCards.invalidate();})});
      root.addEventListener('input',refresh);
      root.addEventListener('change',refresh);
      $('[data-preview]',root).onclick=event=>run(async current=>{
        const automatic=!!event?.refresh;
        const draft=values();
        if(composer.layers.some(l=>!l.imageId))throw Error('Há camada sem imagem. Anexe o arquivo ou exclua a camada.');
        if(numericInvalid(root)||root.querySelector('[data-camera-invalid=true],[data-direction-invalid=true],[data-properties-invalid=true]')){status('Corrija os parâmetros indicados antes de iniciar a prévia.');return;}
        status('Carregando prévia…');
        if(['seconds','intensity','hold','fadeIn','fadeOut'].some(key=>!$('[name='+key+']',root).reportValidity()))return;
        const image=await imageFor();
        if(!current())return;
        draft.imageId=await imageKey(image);
        const media=await composer.assets(draft,image);if(!current())return;
        if(composer.solo)draft.layers=draft.layers.map(l=>({...l,visible:l.id===composer.solo&&l.visible}));
        const time=frame.item?frame.time():0,playing=event?.paused?false:frame.item?frame.playing:true;
        const show=playing?frame.show.bind(frame):frame.prepare.bind(frame);const shown=await show(media,{...draft,name:draft.name||'Prévia'},()=>{
          if(current()&&!presenting)status('Prévia concluída.');
        });
        if(shown&&current()){frame.element.classList.remove('cinematic-prepared');devicePreview.apply();if(!automatic)$('.cinematic-layers-editor',root).dataset.pane='canvas';if(time)frame.seek(Math.min(time,sceneSpan(draft)));if(!playing)frame.pause();if(!presenting)status('Prévia pronta · Reproduzindo.');}
      });
      $('[data-studio-play]',root).onclick=()=>frame.item?frame.play():$('[data-preview]',root).click();
      $('[data-studio-pause]',root).onclick=()=>frame.pause();$('[data-studio-restart]',root).onclick=()=>frame.item?frame.restart():$('[data-preview]',root).click();
      $('[data-studio-seek]',root).oninput=event=>void timeline.seek(readStudioNumber(event.target));$('[data-studio-edit]',root).onclick=()=>void frame.clear({immediate:true});
      $('[data-undo]',root).onclick=()=>restore(history.undo());$('[data-redo]',root).onclick=()=>restore(history.redo());
      const keyboard=event=>{if(!(event.ctrlKey||event.metaKey)||event.altKey)return;const key=event.key.toLowerCase();if(key==='s'){event.preventDefault();event.stopPropagation();if(!$('#studioSave',dialog).disabled)$('#studioForm',dialog).requestSubmit();return;}if(key==='z'||key==='y'){event.preventDefault();restore(event.shiftKey||key==='y'?history.redo():history.undo());}};root.addEventListener('keydown',keyboard);
      clockTimer=setInterval(()=>{
        if(closed||!owns())return;$('[data-studio-pause]',root).disabled=!frame.item||!frame.playing;$('[data-studio-restart]',root).disabled=!frame.item;$('[data-studio-edit]',root).disabled=!frame.item;$('[data-studio-play]',root).setAttribute('aria-pressed',String(!!frame.item&&frame.playing));const total=frame.item?sceneSpan(frame.item):sceneSpan(values()),time=frame.time();
        $('[data-studio-time]',root).textContent=`${time.toFixed(1)} / ${total} s · ${frame.item?(frame.playing?'Reproduzindo':'Pausada'):'Composição'}`;root.dataset.playback=frame.item?(frame.playing?'playing':'paused'):'editing';timeline?.position(time);devicePreview?.sync();$('.studio-direction-dock',root).style.setProperty('--playhead',Math.min(100,time/total*100)+'%');$('[data-studio-seek]',root).max=total;$('[data-studio-seek]',root).value=time;
        if(frame.item&&$('[data-studio-loop]',root).checked&&time>=total-.15)frame.restart();
      },100);
      $('[data-present]',root).onclick=()=>run(async current=>{
        if(dirty())return;
        const selected=item(),image=await loadCinematicMedia(selected);
        if(!image)throw Error('Imagem indisponível neste navegador. Anexe novamente e salve.');
        if(current()&&!dirty())await present(selected,image);
      });
      $('[data-export-variant]',root).onclick=()=>void run(async current=>{
        const button=$('[data-export-variant]',root);button.disabled=true;
        try{const result=await exportImageVariant(await imageFor(),$('[data-image-variant]',root).value);if(!current())return;
          const url=URL.createObjectURL(result.blob),link=document.createElement('a');link.href=url;link.download='visualizacao-'+result.width+'x'+result.height+'-q'+Math.round(result.quality*100)+'.webp';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
          status('Cópia exportada: '+Math.round(result.originalBytes/1024)+' → '+Math.round(result.variantBytes/1024)+' KiB. Fundo original preservado.');
        }finally{if(!closed&&owns())button.disabled=false;}
      });
      const coverButton=$('[data-campaign-cover]',root);
      coverButton.onclick=()=>{
        if(saving||composer.busy)return;
        if(cinematicItems(scene).length>=CINEMATIC_MAX_ITEMS){status('Esta cena já tem 12 apresentações.');return;}
        const load=()=>void run(async current=>{
          coverButton.disabled=true;status('Preparando composição atmosférica…');
          try{
            const image=await imageFor();if(!current())return;
            const prepared=await prepareAtmosphericComposition(image);if(!current())return;
            $('[name=selected]',root).value='';lastSelected='';
            for(const [id,blob] of Object.entries(prepared.media))composer.pool(id,blob);
            restore({draft:prepared.item,backgroundId:prepared.item.imageId,backgroundRemoved:false});
            history.reset(snapshot());syncDraft();
            status('Composição atmosférica pronta para editar. Use Prévia local e Salvar; a versão anterior foi preservada.');
          }finally{if(!closed&&owns())coverButton.disabled=false;}
        });
        if(backgroundRemoved||!backgroundId&&!item()&&!$('[name=image]',root).files.length){status('Escolha uma imagem de fundo no Studio antes de aplicar o preset.');return;}
        if(item()||composer.layers.length)confirmStudio(root,'Criar uma nova apresentação atmosférica com o fundo escolhido? Os efeitos do rascunho serão substituídos; apresentações salvas serão preservadas.',load);else load();
      };
      $('[data-duplicate]',root).onclick=()=>run(async()=>{
        if(dirty())return;
        const copy=duplicateCinematic(scene,item().id),prior=scene.cinematic;
        scene.cinematic=withCinematic(scene,copy);
        if(!save(scene)){scene.cinematic=prior;throw Error('Não foi possível salvar a cópia.');}
        $('[name=selected]',root).innerHTML=option('','Nova apresentação')+cinematicItems(scene).map(entry=>option(entry.id,entry.name,entry.id===copy.id)).join('');
        fill();status('Cópia salva. As imagens são compartilhadas com a apresentação original.');
      });
      for(const b of root.querySelectorAll('[data-cinematic-order]'))b.onclick=()=>run(async()=>{if(dirty()||!item())return;const id=item().id;reorderCinematic(scene,id,Number(b.dataset.cinematicOrder),save);$('[name=selected]',root).innerHTML=option('','Nova apresentação')+cinematicItems(scene).map(entry=>option(entry.id,entry.name,entry.id===id)).join('');fill();status('Ordem salva localmente.');});
      $('[data-delete-cinematic]',root).onclick=()=>{
        const selected=item();if(!selected||dirty())return;root.querySelector('.studio-more').open=false;const remaining=cinematicItems(scene).filter(i=>i.id!==selected.id),audit=cinematicReferenceAudit(scene,selected.id),uses=audit.actions,version=selectionVersion;
        confirmStudio(root,'Excluir “'+selected.name+'”? '+uses.length+' ação(ões) Cinematic encontrada(s). Revise os locais abaixo. Um backup completo será verificado antes de excluir. Os arquivos físicos não serão apagados.',()=>void run(async()=>{
          const options={replacementId:replacement?.value,primaryId:principal?.value,removeLinked:removeLinks?.checked===true,cleanOrphans:cleanup?.checked===true,backup,save,valid:()=>!closed&&owns()&&version===selectionVersion};saving=true;syncDraft();try{await commitCinematicDeletion(scene,selected.id,options);onDeleted();$('[name=selected]',root).innerHTML=option('','Nova apresentação')+cinematicItems(scene).map(entry=>option(entry.id,entry.name,entry.id===(scene.cinematic.primaryId??cinematicItems(scene)[0]?.id))).join('');fill();status('Apresentação excluída. Backup disponível; mídias preservadas.');}finally{saving=false;syncDraft();}
        }));
        const holder=$('[data-studio-confirm]',root);let replacement,principal,removeLinks,cleanup;
        const chooser=(label)=>{const field=document.createElement('label');field.textContent=label;const select=document.createElement('select');select.setAttribute('aria-label',label);select.innerHTML=option('','Escolha…')+remaining.map(i=>option(i.id,i.name)).join('');field.append(select);holder.insertBefore(field,$('[data-studio-confirm-yes]',holder));return select;};
        const links=document.createElement('ul');links.className='studio-reference-list';holder.append(links);
        for(const ref of [...uses,...audit.metadata,...audit.orphanActions.map(ref=>({...ref,label:'Ação órfã: '+ref.label}))]){const li=document.createElement('li'),label=document.createElement('span');label.textContent=ref.label+' · '+ref.path+(ref.locations?' · '+ref.locations.join(' / '):'');li.append(label);if(ref.kind==='cue'){const open=document.createElement('button');open.type='button';open.textContent='Abrir vínculo';open.onclick=()=>{dialog.close();openReference(ref);};li.append(open);}links.append(li);}
        if(!links.children.length){const li=document.createElement('li');li.textContent='Nenhum vínculo executável encontrado.';links.append(li);}
        const checkbox=(text)=>{const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';label.append(input,document.createTextNode(text));holder.append(label);return input;};
        if(uses.length){if(remaining.length)replacement=chooser('Reassociar cues à Cinematic');removeLinks=checkbox(' Remover apenas as ações Cinematic listadas; preservar áudio, cues e texto do roteiro.');}
        if(audit.metadata.some(r=>r.kind==='legacy')||audit.orphanActions.length)cleanup=checkbox(' Limpar referências antigas não executáveis e ações que apontam para apresentações inexistentes.');
        if(scene.cinematic.primaryId===selected.id&&remaining.length>1)principal=chooser('Nova Cinematic principal');
        const issue=document.createElement('p');issue.setAttribute('role','status');holder.append(issue);const validate=()=>{if(replacement)replacement.disabled=!!removeLinks?.checked;const problem=uses.length&&!removeLinks?.checked&&!replacement?.value?'Escolha uma substituta ou confirme a remoção das ações Cinematic.':principal&&!principal.value?'Escolha a nova apresentação principal.':'';issue.textContent=problem||'A exclusão fará um backup verificado antes de alterar os vínculos.';$('[data-studio-confirm-yes]',holder).disabled=!!problem;};for(const input of [replacement,removeLinks,cleanup,principal])if(input)input.onchange=validate;validate();
      };
      $('[data-recovery]',root).onclick=()=>{root.querySelector('.studio-more').open=false;const records=recoveryList();if(!records.length){status('Nenhum backup de exclusão neste dispositivo.');return;}confirmStudio(root,'Escolha a versão completa para baixar. A restauração usa a opção de backup existente na conta.',()=>void run(()=>recoverBackup(select.value)));const select=document.createElement('select');select.setAttribute('aria-label','Versão do backup de exclusão');select.innerHTML=records.map((r,i)=>option(r.id,(i+1)+' · '+(r.at?new Date(r.at).toLocaleString('pt-BR'):'Backup anterior'),i===records.length-1)).join('');$('[data-studio-confirm]',root).insertBefore(select,$('[data-studio-confirm-yes]',root));};
      $('[data-stop]',root).onclick=()=>stop();
      fill();
      unsubscribe=subscribe(({message,active})=>{if(!owns())return;presenting=active;if(message)status(message);$('[data-stop]',root).disabled=!active;$('[data-stop]',root).hidden=!active;});
      const cleanup=()=>{
        if(dialog.open&&frame.element.isConnected)return;
        closed=true;selectionVersion++;window.removeEventListener('beforeunload',unload);dialog.removeEventListener('cancel',cancelClose);clearInterval(clockTimer);clearTimeout(previewRefresh);root.removeEventListener('keydown',keyboard);releaseStudio(root,dialog,instance);
        root.removeEventListener('input',refresh);root.removeEventListener('change',refresh);
        dialog.removeEventListener('close',cleanup);
        timeline?.close();devicePreview?.close();unsubscribe();removeNotice();units?.close();mediaCards.close();composer.close();frame.clear({immediate:true});onClose();
      };
      dialog.addEventListener('close',cleanup);units=mountStudioNumbers(root,{changed:syncDraft});
    },
  });
}
