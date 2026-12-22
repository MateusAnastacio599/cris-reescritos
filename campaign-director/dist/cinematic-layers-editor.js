import {StudioGestures} from './cinematic-studio-gestures.js?v=studioux02';
import {generateVideoFallback} from './cinematic-video-import.js?v=autofallback01';
import {readStudioNumber,setStudioNumber} from './cinematic-studio-units.js?v=studioux02';
import {prepareCinematicImport} from './cinematic-import.js?v=studioux01a-webm01';
import {layerRows,confirmStudio} from './cinematic-studio-ui.js?v=richsceneblocks01';
import {CINEMATIC_ASSETS,FOG_VIDEO_ASSET} from './cinematic-assets.js?v=directorcinematic02';
import {newEffect} from './cinematic-direction-model.js?v=directorcinematic02';
import {defaultWindow} from './cinematic-timing.js?v=directorcinematic02';
import {duplicateCinematicLayer} from './cinematic-layer-operations.js?v=directorcinematic02';
import {cameraPoints,cameraPoint} from './cinematic-camera-model.js?v=directorcinematic02';
import {CINEMATIC_MAX_LAYERS,checkCinematicUpload} from './cinematic-model.js?v=directorcinematic02';
import {cinematicImages,imageKey,cinematicDimensions,loadCinematicMedia} from './cinematic-media.js?v=directorcinematic02-webm01';
import {loadComposition,fitComposition,positionCinematicLayer} from './cinematic-composition.js?v=mobilefit01-webm01';
import {ANCHORS,bounded,safeCameraPose} from './cinematic-direction-model.js?v=directorcinematic02';
import {checkCinematicVideo} from './cinematic-video.js?v=directorcinematic02-webm01';
import {$,esc} from './ui.js?v=richsceneblocks01';

export class CinematicLayersEditor{
  constructor(root,{background,onChange,onError,onSelect=()=>{},generateFallback=generateVideoFallback}){
    Object.assign(this,{root,background,onChange,onError,onSelect,generateFallback});
    this.layers=[];this.files=new Map();this.revision=0;this.view={zoom:1,x:0,y:0};
    root.innerHTML=`<summary>Composição</summary><div class="cinematic-layout-controls"><button type="button" data-collapse-side="left" aria-expanded="true">Camadas</button><button type="button" data-collapse-side="right" aria-expanded="true">Propriedades</button><button type="button" data-studio-expand>Área ampliada</button></div><div class="cinematic-studio-mobile"><button type="button" data-pane="layers">Camadas</button><button type="button" data-pane="canvas">Canvas</button><button type="button" data-pane="properties">Propriedades</button></div>
      <div class="cinematic-composer"><aside class="cinematic-layer-list-panel"><h3>Camadas</h3><label class="field">Biblioteca de overlays<select data-cinematic-asset><option value="">Adicionar…</option>${[...CINEMATIC_ASSETS,FOG_VIDEO_ASSET].map(a=>`<option value="${a.id}">${a.name}</option>`).join('')}</select></label><p class="form-hint">Fundo → primeiro plano</p><select data-layer-list data-search-enhanced="true" size="5" aria-label="Selecionar camada" hidden></select><div data-layer-rows aria-label="Camadas da composição"></div><div class="studio-layer-quick"><button type="button" data-quick="back" title="Subir na lista · para trás" aria-label="Mover camada para trás">↑</button><button type="button" data-quick="front" title="Descer na lista · para frente" aria-label="Mover camada para frente">↓</button><button type="button" data-quick="duplicate">Duplicar</button><button type="button" data-quick="solo">Solo</button><button type="button" data-quick="remove" class="studio-danger">Excluir</button></div><label class="field"><span>+ Imagem ou WebM</span><input type="file" data-layer-file accept="image/png,image/jpeg,image/webp,video/webm"></label><p data-layer-import-status role="status" class="form-hint"></p><p class="form-hint">Até 12 camadas, respeitando orçamento de mídia e FX. WebM transparente gera uma imagem alternativa automaticamente.</p></aside>
      <section class="cinematic-canvas-panel"><div class="cinematic-view-tools"><button type="button" data-view-fit>Ajustar</button><button type="button" data-view-out aria-label="Afastar visualizador">−</button><output data-view-zoom>100%</output><button type="button" data-view-in aria-label="Aproximar visualizador">+</button><button type="button" data-view-frame>Enquadrar seleção</button></div><p class="form-hint">Zoom do visualizador não altera a câmera. Espaço + arraste move o visualizador.</p><div class="cinematic-composer-canvas" tabindex="0" role="group" aria-label="Composição. Setas movem a camada; Shift faz ajuste fino."></div><div class="cinematic-studio-preview cinematic-frame" hidden></div><div class="cinematic-transport"><button type="button" data-studio-play>Reproduzir</button><button type="button" data-studio-pause>Pausar</button><button type="button" data-studio-restart>Reiniciar</button><output data-studio-time>0 / 0 s</output><input aria-label="Posição da prévia" data-studio-seek type="range" min="0" max="12" step="any" value="0"><label><input type="checkbox" data-studio-loop>Repetir prévia</label><button type="button" data-studio-edit>Voltar à composição</button></div><p class="form-hint" data-composer-status role="status"></p></section>
      <aside class="cinematic-layer-tools"><div data-studio-properties></div></aside></div>`;
    this.root.open=true;this.root.dataset.pane='canvas';
    this.transformFields=document.createElement('div');this.transformFields.innerHTML=`<div data-layer-fields hidden><label class="field"><span>Nome</span><input data-layer-name maxlength="100"></label><label class="field">Arquivo da camada<input type="file" data-layer-replace accept="image/png,image/jpeg,image/webp"></label><h3>Transformação</h3><div class="cinematic-form-grid">${['x','y'].map(k=>`<label class="field"><span>${k.toUpperCase()} (%)</span><input data-layer-${k} type="number" min="0" max="100" step="any"></label>`).join('')}</div><label class="field">Escala (%)<input data-layer-scale type="number" min="0.1" max="300" step="any"></label><input type="range" data-layer-scale-log min="-3" max="0.477121" step="0.001" aria-label="Ajustar escala da camada"><label class="field">Rotação (graus)<input data-layer-rotation type="number" min="-180" max="180" step="0.1"></label><label class="field">Âncora<select data-layer-anchor>${Object.entries({center:'Centro',feet:'Pés',top:'Topo',left:'Esquerda',right:'Direita',custom:'Personalizada'}).map(([id,title])=>`<option value="${id}">${title}</option>`).join('')}</select></label><div class="cinematic-form-grid"><label class="field">Âncora X (%)<input data-anchor-x type="number" min="0" max="100" step="1"></label><label class="field">Âncora Y (%)<input data-anchor-y type="number" min="0" max="100" step="1"></label></div><h3>Profundidade e aparência</h3><label class="field">Parallax (× de profundidade)<input data-layer-parallax type="number" min="0" max="2" step="any"></label><label class="field">Opacidade (%)<input data-layer-opacity type="number" min="0" max="1" step="any"></label><label class="check-field"><input data-layer-visible type="checkbox">Visível</label><label><input type="checkbox" data-layer-locked>Bloquear transformação</label><div class="cinematic-actions"><button type="button" data-layer-duplicate>Duplicar</button><button type="button" data-layer-solo>Solo temporário</button><button type="button" data-layer-back>Para trás</button><button type="button" data-layer-front>Para frente</button><button type="button" data-layer-remove>Excluir camada</button></div><details><summary>Mídia animada</summary><p class="form-hint">WebM VP9 com alpha, sem áudio. Até dois vídeos, 8 MB / 12 s cada. O PNG alternativo é gerado automaticamente, sem precisar anexar uma imagem antes.</p><input type="file" data-video-file accept="video/webm"><p data-video-import-status role="status"></p><details><summary>Imagem alternativa · avançado</summary><label class="check-field"><input type="checkbox" data-video-manual-fallback>Manter o PNG atual ao anexar WebM</label><p class="form-hint">Opcional: use um PNG manual com a mesma proporção. Para trocar o PNG, use Substituir em Arquivo da camada.</p><label class="field">Novo instante do PNG (s)<input data-fallback-time type="number" min="0" max="12" value="0.5" step="any"></label><button type="button" data-fallback-generate>Gerar PNG deste instante</button></details><div data-video-settings hidden><label><input type="checkbox" data-video-enabled>Ativo</label><label><input type="checkbox" data-video-loop>Repetir</label><label class="field">Velocidade<input data-video-rate type="number" min="0.25" max="2" step="0.05"></label><label class="field">Atraso (s)<input data-video-delay type="number" min="0" max="60" step="0.1"></label><label class="field">Ao terminar<select data-video-end><option value="freeze">Manter último quadro</option><option value="fallback">Mostrar PNG</option><option value="hide">Ocultar</option></select></label><button type="button" data-video-remove>Remover vídeo, manter PNG</button></div></details></div><p data-layer-empty class="form-hint">Selecione ou adicione uma camada.</p>`;
    $('[data-studio-properties]',root).append(this.transformFields);
    this.transformFields.querySelector('[data-layer-duplicate]').parentElement.hidden=true; // existing handlers remain behind the layer-list actions
    const $f=q=>$(q,this.transformFields);
    $('[data-layer-list]',root).onchange=e=>{if(this.beforeSelect?.()===false){e.target.value=this.selected;return;}this.selected=e.target.value;this.list();this.updateControls();this.onSelect();};
    $('[data-layer-file]',root).onchange=()=>void this.add();
    $('[data-cinematic-asset]',root).onchange=e=>void this.addAsset(e.target.value);
    for(const button of root.querySelectorAll('[data-collapse-side]'))button.onclick=()=>{const key=button.dataset.collapseSide+'Hidden',grid=$('.cinematic-composer',root);grid.dataset[key]=grid.dataset[key]==='true'?'false':'true';button.setAttribute('aria-expanded',String(grid.dataset[key]!=='true'));};
    $('[data-studio-expand]',root).onclick=e=>{root.dataset.expanded=root.dataset.expanded==='true'?'false':'true';e.currentTarget.setAttribute('aria-pressed',String(root.dataset.expanded==='true'));};

    for(const key of ['x','y','scale','parallax','rotation','opacity'])$f('[data-layer-'+key+']').oninput=e=>{
      const layer=this.current();if(!layer||!e.target.validity.valid)return;
      layer[key]=readStudioNumber(e.target)/(['x','y','scale'].includes(key)?100:1);this.place();this.onChange();
    };
    $f('[data-layer-scale-log]').oninput=e=>{if(!this.current())return;this.current().scale=bounded(10**readStudioNumber(e.target),.001,3);this.place();this.updateControls();this.onChange();};
    $f('[data-layer-anchor]').onchange=e=>{if(e.target.value!=='custom')this.setAnchor(ANCHORS[e.target.value]);};
    for(const k of ['x','y'])$f('[data-anchor-'+k+']').onchange=e=>{if(e.target.validity.valid)this.setAnchor({x:readStudioNumber($f('[data-anchor-x]'))/100,y:readStudioNumber($f('[data-anchor-y]'))/100});};
    $f('[data-layer-name]').oninput=e=>{if(!this.current()||!e.target.value.trim())return;this.current().name=e.target.value.trim();this.list();this.onChange();};
    $f('[data-layer-visible]').onchange=e=>{this.current().visible=e.target.checked;this.applyVisibility();this.list();this.updateControls();this.onChange();};
    $f('[data-layer-locked]').onchange=e=>{this.current().locked=e.target.checked;this.updateControls();this.onChange();};
    $f('[data-layer-duplicate]').onclick=()=>{try{this.layers=duplicateCinematicLayer(this.layers,this.selected,!!this.backgroundVideo);this.selected=this.layers.at(-1).id;this.list();this.updateControls();this.onChange();void this.render();}catch(error){this.onError(error.message);}};
    $f('[data-layer-solo]').onclick=()=>{this.solo=this.solo===this.selected?null:this.selected;this.applyVisibility();this.list();this.updateControls();this.onSolo?.();};
    $f('[data-layer-remove]').onclick=()=>{const layer=this.current();if(!layer)return;const id=layer.id;confirmStudio(this.root.closest('.cinematic-studio'),'Excluir a camada “'+layer.name+'”? Você poderá desfazer esta operação.',()=>{const index=this.layers.findIndex(l=>l.id===id);if(index<0)return;this.layers.splice(index,1);if(this.solo===id)this.solo=null;this.selected=this.layers[Math.min(index,this.layers.length-1)]?.id;this.list();this.updateControls();this.onChange();this.onSelect();void this.render();});};
    for(const [selector,direction] of [['back',-1],['front',1]])$f('[data-layer-'+selector+']').onclick=()=>{const from=this.layers.findIndex(l=>l.id===this.selected),to=from+direction;if(to<0||to>=this.layers.length)return;[this.layers[from],this.layers[to]]=[this.layers[to],this.layers[from]];this.list();this.updateControls();this.onChange();void this.render();};
    $f('[data-video-file]').onchange=()=>this.addVideo();
    $f('[data-fallback-generate]').onclick=()=>void this.regenerateFallback();
    $f('[data-video-remove]').onclick=()=>{delete this.current().video;this.updateControls();this.onChange();};
    for(const k of ['enabled','loop','rate','delay','end'])$f('[data-video-'+k+']').onchange=e=>{if(!e.target.validity.valid)return;this.current().video[k]=e.target.type==='checkbox'?e.target.checked:['rate','delay'].includes(k)?readStudioNumber(e.target):e.target.value;this.onChange();};
    for(const b of root.querySelectorAll('[data-quick]'))b.onclick=()=> $f('[data-layer-'+b.dataset.quick+']').click();
    const canvas=$('.cinematic-composer-canvas',root);this.canvas=canvas;this.gestures=new StudioGestures(this);
    for(const b of root.querySelectorAll('[data-pane]'))b.onclick=()=>root.dataset.pane=b.dataset.pane;
    $('[data-view-fit]',root).onclick=()=>{this.view={zoom:1,x:0,y:0};this.applyView();};
    for(const [id,factor] of [['in',1.5],['out',1/1.5]])$('[data-view-'+id+']',root).onclick=()=>{this.view.zoom=bounded(this.view.zoom*factor,.5,30);this.applyView();};
    $('[data-view-frame]',root).onclick=()=>{const l=this.current();if(!l)return;const image=this.composition?.planes.find(p=>p.entry.id===l.id)?.plane.querySelector('img'),aspect=image?image.naturalWidth/image.naturalHeight:1;this.view.zoom=bounded(Math.min(.45/l.scale,.65/(l.scale*(this.composition?.aspect??1)/aspect)),1,30);this.view.x=.5-l.x;this.view.y=.5-l.y;this.applyView();};
    canvas.onwheel=e=>{if(!e.ctrlKey)return;e.preventDefault();this.view.zoom=bounded(this.view.zoom*(e.deltaY<0?1.1:1/1.1),.25,40);this.applyView();};
    canvas.onpointerdown=e=>{
      if(e.button!==0||!this.composition||this.drag)return;
      const bounds=this.composition.world.getBoundingClientRect();
      if(this.space){e.preventDefault();this.drag={kind:'view',pointer:e.pointerId,x:e.clientX,y:e.clientY,startX:this.view.x,startY:this.view.y,width:bounds.width,height:bounds.height};}
      else if(this.cameraEdit&&e.target.closest('[data-camera-handle],[data-camera-select]')){e.preventDefault();const key=e.target.closest('[data-camera-select]')?.dataset.cameraSelect;if(key){this.cameraEdit=key;this.onCameraSelect?.(key);}const pose=cameraPoint(this.camera,this.cameraEdit)?.pose;if(!pose)return;this.drag={kind:'camera',pointer:e.pointerId,bounds,x:e.clientX,y:e.clientY,startX:pose.x,startY:pose.y};}
      else{
        const id=e.target.closest('[data-cinematic-layer]')?.dataset.cinematicLayer;if(!id)return;
        e.preventDefault();if(this.beforeSelect?.()===false)return;this.selected=id;this.list();this.updateControls();this.onSelect();const l=this.current();if(l.locked||!l.visible||this.solo&&l.id!==this.solo)return;
        this.drag={kind:e.target.hasAttribute('data-layer-resize')?'scale':'position',pointer:e.pointerId,x:e.clientX,y:e.clientY,startX:l.x,startY:l.y,scale:l.scale,width:bounds.width,height:bounds.height};
      }
      canvas.focus();canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove=e=>{
      const d=this.drag;if(!d||d.pointer!==e.pointerId)return;
      if(d.kind==='view'){this.view.x=d.startX+(e.clientX-d.x)/d.width;this.view.y=d.startY+(e.clientY-d.y)/d.height;this.applyView();return;}
      if(d.kind==='camera'){const pose=this.camera&&cameraPoint(this.camera,this.cameraEdit)?.pose;if(pose){pose.x=bounded(d.startX+(e.clientX-d.x)/d.bounds.width,0,1);pose.y=bounded(d.startY+(e.clientY-d.y)/d.bounds.height,0,1);this.drawCamera();}return;}
      const l=this.current();if(d.kind==='scale')l.scale=bounded(d.scale+2*(e.clientX-d.x)/d.width,.001,3);
      else{l.x=bounded(d.startX+(e.clientX-d.x)/d.width,0,1);l.y=bounded(d.startY+(e.clientY-d.y)/d.height,0,1);}
      this.place();this.updateControls();
    };
    const finish=(event,cancel=false)=>{const d=this.drag;if(!d||event&&d.pointer!==event.pointerId)return;this.drag=null;if(cancel){if(d.kind==='camera'){const pose=cameraPoint(this.camera,this.cameraEdit)?.pose;if(pose){pose.x=d.startX;pose.y=d.startY;}this.drawCamera();}if(d.kind==='view'){this.view.x=d.startX;this.view.y=d.startY;this.applyView();}return;}if(d.kind==='camera')this.onCameraChange?.(this.camera);else if(d.kind!=='view')this.onChange();};
    canvas.onpointerup=e=>finish(e);canvas.onpointercancel=e=>finish(e,true);canvas.onlostpointercapture=e=>finish(e,true);
    canvas.onkeyup=e=>{if(e.code==='Space')this.space=false;};canvas.onblur=()=>{this.space=false;};
    canvas.onkeydown=e=>{
      if(e.key==='Escape'&&this.drag){finish(null,true);e.preventDefault();e.stopPropagation();return;}
      if(e.code==='Space'){e.preventDefault();this.space=true;return;}
      if(this.cameraEdit&&this.camera&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
        const pose=cameraPoint(this.camera,this.cameraEdit)?.pose,step=e.shiftKey?.0005:.005;if(!pose)return;e.preventDefault();
        pose.x=bounded(pose.x+({ArrowLeft:-step,ArrowRight:step}[e.key]??0),0,1);pose.y=bounded(pose.y+({ArrowUp:-step,ArrowDown:step}[e.key]??0),0,1);this.drawCamera();this.onCameraChange?.(this.camera);return;
      }
      const l=this.current(),step=e.shiftKey?.0005:.005;if(!l||l.locked||!l.visible||this.solo&&l.id!==this.solo||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();
      l.x=bounded(l.x+({ArrowLeft:-step,ArrowRight:step}[e.key]??0),0,1);l.y=bounded(l.y+({ArrowUp:-step,ArrowDown:step}[e.key]??0),0,1);this.place();this.updateControls();this.onChange();
    };
  }
  mountMediaCards(){
    const input=this.transformFields.querySelector('[data-layer-replace]');input.onchange=()=>this.replaceImage();
    this.mediaCards.mount(input,{resolve:async()=>({id:this.current()?.imageId,blob:this.files.get(this.current()?.imageId)}),remove:()=>{const layer=this.current();if(!layer)return;confirmStudio(this.root.closest('.cinematic-studio'),'Remover a imagem desta camada do rascunho? Seu WebM também será desassociado. Os arquivos físicos serão preservados.',()=>{layer.imageId=null;delete layer.video;this.disposeView();this.onMediaRemoved?.();this.updateControls();this.onChange();this.mediaCards.invalidate();});}});
    this.mediaCards.mount(this.transformFields.querySelector('[data-video-file]'),{context:()=>this.current()?.id,resolve:async()=>({id:this.current()?.video?.mediaId,blob:this.files.get(this.current()?.video?.mediaId)}),remove:()=>{if(this.current())delete this.current().video;this.updateControls();this.onChange();this.mediaCards.invalidate();}});
    this.transformFields.querySelector('[data-video-remove]').hidden=true;
  }
  async replaceImage(){
    const input=this.transformFields.querySelector('[data-layer-replace]'),file=input.files[0],layer=this.current();if(!file||!layer||this.busy)return;const revision=this.revision;this.busy=true;this.onChange();
    try{await checkCinematicUpload(file);const size=await cinematicDimensions(file);if(layer.video){if(file.type!=='image/png')throw Error('Use PNG para a imagem alternativa do WebM.');const video=this.files.get(layer.video.mediaId)??await cinematicImages.get(layer.video.mediaId);if(!video)throw Error('WebM indisponível para conferir a proporção.');const metadata=await checkCinematicVideo(video);if(Math.abs(size.width/size.height-metadata.width/metadata.height)>.01)throw Error('O PNG de fallback deve ter a mesma proporção do vídeo. Gere-o automaticamente ou use outro PNG.');}if(size.pixels>8000000)throw Error('Use uma camada de até 8 megapixels.');const image=(await prepareCinematicImport(file)).blob,id=await imageKey(image);if(revision!==this.revision)return;this.pool(id,image);layer.imageId=id;this.onChange();await this.render();}catch(error){this.onError(error.message);}finally{if(revision===this.revision){this.busy=false;input.value='';this.onChange();}}
  }
  current(){return this.layers.find(l=>l.id===this.selected);}
  value(){return structuredClone(this.layers);}
  setAnchor(anchor){if(this.current()?.locked)return;try{this.onAnchor?.(this.current(),anchor);this.place();this.updateControls();this.onChange();}catch(e){this.onError(e.message);this.updateControls();}}
  reset(item,{retainFiles=false}={}){this.gestures?.end(null,true);this.importing?.abort();this.mediaContext=null;this.revision++;this.busy=false;this.loading?.abort();if(!retainFiles)this.files.clear();this.disposeView();this.solo=null;this.backgroundVideo=item?.backgroundVideo;this.layers=structuredClone(item?.layers??[]);this.selected=this.layers.some(l=>l.id===this.selected)?this.selected:this.layers[0]?.id;this.camera=item?.camera;this.list();this.updateControls();void this.render();}
  list(){$('[data-layer-list]',this.root).innerHTML=this.layers.map(l=>`<option value="${esc(l.id)}" ${l.id===this.selected?'selected':''}>${esc(l.name)}${l.visible?'':' · oculta'}${l.locked?' · bloqueada':''}${l.video?' · WebM':''}</option>`).join('');$('[data-layer-file]',this.root).disabled=this.layers.length>=CINEMATIC_MAX_LAYERS||!!this.busy;layerRows($('[data-layer-rows]',this.root),this);for(const b of this.root.querySelectorAll('[data-quick]'))b.disabled=!this.current()||!!this.busy;}
  updateControls(){
    const layer=this.current(),f=this.transformFields;$('[data-layer-fields]',f).hidden=!layer;$('[data-layer-empty]',f).hidden=!!layer;if(!layer)return;
    if(this.mediaContext!==layer.id){this.mediaContext=layer.id;$('[data-video-import-status]',f).textContent='';$('[data-video-manual-fallback]',f).checked=false;setStudioNumber($('[data-fallback-time]',f),.5);}
    $('[data-layer-name]',f).value=layer.name;
    for(const k of ['x','y','scale','parallax','rotation','opacity'])setStudioNumber($('[data-layer-'+k+']',f),(layer[k]??(k==='opacity'?1:0))*(['x','y','scale'].includes(k)?100:1));
    $('[data-layer-scale-log]',f).value=Math.log10(layer.scale);
    const a=layer.anchor??ANCHORS.center;setStudioNumber($('[data-anchor-x]',f),a.x*100);setStudioNumber($('[data-anchor-y]',f),a.y*100);$('[data-layer-anchor]',f).value=Object.keys(ANCHORS).find(k=>ANCHORS[k].x===a.x&&ANCHORS[k].y===a.y)??'custom';
    for(const k of ['x','y','scale','scale-log','rotation','parallax','opacity','anchor'])$('[data-layer-'+k+']',f).disabled=!!layer.locked;for(const k of ['x','y'])$('[data-anchor-'+k+']',f).disabled=!!layer.locked;$('[data-layer-locked]',f).checked=!!layer.locked;
    $('[data-layer-visible]',f).checked=layer.visible;const i=this.layers.indexOf(layer);$('[data-layer-back]',f).disabled=i===0;$('[data-layer-front]',f).disabled=i===this.layers.length-1;
    $('[data-video-settings]',f).hidden=!layer.video;$('[data-fallback-generate]',f).disabled=!layer.video||!!this.busy;
    if(layer.video)for(const k of ['enabled','loop','rate','delay','end']){const node=$('[data-video-'+k+']',f);if(node.type==='checkbox')node.checked=layer.video[k];else setStudioNumber(node,layer.video[k]);}
    $('[data-layer-solo]',f).textContent=this.solo===this.selected?'Sair do solo':'Solo temporário';
    for(const node of this.root.querySelectorAll('[data-cinematic-layer]'))node.classList.toggle('is-selected',node.dataset.cinematicLayer===this.selected);
    this.placeHandles();this.mediaCards?.refresh();
  }
  applyVisibility(){for(const p of this.composition?.planes??[])if(p.entry.id!=='background')p.plane.hidden=!this.layers.find(l=>l.id===p.entry.id)?.visible||!!this.solo&&p.entry.id!==this.solo;}
  place(){const node=this.root.querySelector(`.cinematic-layer-position[data-cinematic-layer="${this.selected}"]`);if(node)positionCinematicLayer(node,this.current());this.placeHandles();}
  placeHandles(){this.gestures?.draw();}
  refreshLights(){this.gestures?.refreshLights();this.gestures?.draw();}
  applyView(){if(!this.composition)return;const v=this.view;this.composition.world.style.transform=`translate(-50%,-50%) scale(${v.zoom}) translate(${v.x*100}%,${v.y*100}%)`;$('[data-view-zoom]',this.root).textContent=Math.round(v.zoom*100)+'%';this.placeHandles();}
  drawCamera(){
    for(const node of this.canvas.querySelectorAll('.cinematic-camera-path,[data-camera-handle],[data-camera-select]'))node.remove();
    if(!this.cameraEdit||!this.composition||!this.camera)return;
    const points=cameraPoints(this.camera),document=this.root.ownerDocument,world=this.composition.world;
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.classList.add('cinematic-camera-path');svg.setAttribute('viewBox','0 0 1000 1000');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');
    const line=document.createElementNS('http://www.w3.org/2000/svg','polyline');line.setAttribute('points',points.map(p=>{const safe=safeCameraPose(p.pose);return `${safe.x*1000},${safe.y*1000}`;}).join(' '));svg.append(line);world.append(svg);
    for(const [i,point] of points.entries()){
      const pose=safeCameraPose(point.pose),marker=document.createElement('button');marker.type='button';marker.className='cinematic-camera-marker';marker.dataset.cameraSelect=point.id;marker.textContent=String.fromCharCode(65+i);marker.setAttribute('aria-label','Editar enquadramento '+marker.textContent);marker.setAttribute('aria-pressed',String(point.id===this.cameraEdit));marker.style.left=pose.x*100+'%';marker.style.top=pose.y*100+'%';
      marker.onclick=()=>{this.cameraEdit=point.id;this.onCameraSelect?.(point.id);};world.append(marker);
    }
    const selected=cameraPoint(this.camera,this.cameraEdit);if(!selected)return;
    const p=safeCameraPose(selected.pose),rect=document.createElement('div');rect.dataset.cameraHandle='';rect.className='cinematic-camera-handle';Object.assign(rect.style,{left:(p.x-.5/p.zoom)*100+'%',top:(p.y-.5/p.zoom)*100+'%',width:100/p.zoom+'%',height:100/p.zoom+'%'});rect.textContent='Enquadramento '+String.fromCharCode(65+points.findIndex(point=>point.id===selected.id));world.append(rect);
  }

  pool(id,file){const total=[...this.files].reduce((sum,[key,blob])=>sum+(key===id?0:blob.size),0)+file.size;if(total>64*1024*1024)throw Error('O rascunho atingiu 64 MB. Salve e reabra o Studio para liberar os arquivos do histórico.');this.files.set(id,file);}
  async preparedVideo(file,{seconds,signal}={}){
    const generated=await (this.generateFallback??generateVideoFallback)(file,{document:this.root.ownerDocument,seconds,signal});
    await checkCinematicUpload(generated.blob);
    return {...generated,imageId:await imageKey(generated.blob),mediaId:await imageKey(file),file};
  }
  poolPrepared(prepared){
    const files=new Map(this.files);files.set(prepared.imageId,prepared.blob);files.set(prepared.mediaId,prepared.file);
    if([...files.values()].reduce((n,b)=>n+b.size,0)>64*1024*1024)throw Error('O rascunho atingiu 64 MB. Salve e reabra o Studio para liberar os arquivos do histórico.');
    this.pool(prepared.imageId,prepared.blob);this.pool(prepared.mediaId,prepared.file);
  }
  videoConfig(mediaId){return {mediaId,enabled:true,loop:true,rate:1,delay:0,end:'freeze'};}
  importStatus(message){const status=this.root.querySelector('[data-layer-import-status]');if(status)status.textContent=message;this.onError(message);}
  async add(){
    const file=$('[data-layer-file]',this.root).files[0];if(!file||this.busy||this.layers.length>=CINEMATIC_MAX_LAYERS)return;
    const revision=this.revision,controller=new AbortController();this.importing=controller;this.busy=true;this.list();this.onChange();let added;const priorSelected=this.selected;
    try{
      let imageId,video;
      if(file.type==='video/webm'||/\.webm$/i.test(file.name)){
        if(this.layers.filter(l=>l.video).length+Number(!!this.backgroundVideo)>=2)throw Error('Use no máximo duas camadas de vídeo.');
        this.importStatus('Preparando WebM e gerando imagem alternativa…');
        const prepared=await this.preparedVideo(file,{signal:controller.signal});if(revision!==this.revision)return;this.poolPrepared(prepared);imageId=prepared.imageId;video=this.videoConfig(prepared.mediaId);
      }else{
        await checkCinematicUpload(file);const size=await cinematicDimensions(file);if(size.pixels>8000000)throw Error('Use uma camada de até 8 megapixels.');
        const optimized=await prepareCinematicImport(file),image=optimized.blob;imageId=await imageKey(image);if(revision!==this.revision)return;this.pool(imageId,image);
      }
      added={id:crypto.randomUUID(),name:file.name.slice(0,100),imageId,x:.5,y:.5,scale:.35,visible:true,parallax:1,...(video?{video}:{})};
      this.layers.push(added);this.selected=added.id;await this.render(true);if(revision!==this.revision)return;this.list();this.updateControls();this.onSelect();this.onChange();this.importStatus(video?'WebM preparado · PNG alternativo gerado · Alterações não salvas.':'Imagem validada · Alterações não salvas.');
    }catch(e){if(revision!==this.revision)return;if(added)this.layers=this.layers.filter(l=>l!==added);this.selected=priorSelected;this.list();this.updateControls();this.importStatus(e.message);}
    finally{if(revision===this.revision){this.busy=false;this.importing=null;$('[data-layer-file]',this.root).value='';this.list();this.updateControls();this.onChange();}}
  }
  async addAsset(id){
    const asset=[...CINEMATIC_ASSETS,FOG_VIDEO_ASSET].find(a=>a.id===id);if(!asset||this.busy||this.layers.length>=CINEMATIC_MAX_LAYERS)return;
    const revision=this.revision;this.busy=true;this.onChange();
    try{const response=await fetch(asset.url);if(!response.ok)throw Error('Overlay da biblioteca indisponível.');const file=new File([await response.arrayBuffer()],asset.id+'.png',{type:'image/png'});await checkCinematicUpload(file);const imageId=await imageKey(file);if(revision!==this.revision)return;this.pool(imageId,file);
      const layer={id:crypto.randomUUID(),name:asset.name,imageId,x:.5,y:.5,scale:1,parallax:0,visible:true,...asset.placement};
      if(asset.effect){const fx=newEffect(asset.effect);fx.amount=asset.amount;fx.window=defaultWindow(12);layer.effects=[fx];}if(asset.videoURL){if(this.layers.filter(l=>l.video).length+Number(!!this.backgroundVideo)>=2)throw Error('A composição permite até dois vídeos.');const movie=new Blob([await(await fetch(asset.videoURL)).arrayBuffer()],{type:'video/webm'}),mediaId=await imageKey(movie);if(revision!==this.revision)return;this.pool(mediaId,movie);layer.video={mediaId,enabled:true,loop:true,rate:1,delay:0,end:'freeze'};}this.layers.push(layer);this.selected=layer.id;this.list();this.updateControls();this.onSelect();this.onChange();await this.render();}
    catch(error){this.onError(error.message);}finally{if(revision===this.revision){this.busy=false;this.list();$('[data-cinematic-asset]',this.root).value='';this.onChange();}}
  }
  async addVideo(){
    const file=$('[data-video-file]',this.transformFields).files[0],layer=this.current();if(!file)return;if(!layer)return {error:'Selecione uma camada ou adicione o WebM pela lista de camadas.'};if(this.busy)return {error:'Aguarde o carregamento atual e selecione o WebM novamente.'};
    const revision=this.revision,controller=new AbortController();this.importing=controller;this.busy=true;this.onChange();const prior={imageId:layer.imageId,video:layer.video};
    const status=this.transformFields.querySelector('[data-video-import-status]');if(status&&this.current()===layer)status.textContent='Preparando WebM e imagem alternativa…';
    try{
      if(!layer.video&&this.layers.filter(l=>l.video).length+Number(!!this.backgroundVideo)>=2)throw Error('Use no máximo duas camadas de vídeo.');
      if(this.transformFields.querySelector('[data-video-manual-fallback]')?.checked){
        await checkCinematicVideo(file,{extension:true});const fallback=this.files.get(layer.imageId)??await cinematicImages.get(layer.imageId);if(fallback?.type!=='image/png')throw Error('Selecione um PNG de fallback ou desmarque Manter o PNG atual.');const id=await imageKey(file);if(revision!==this.revision)return;this.pool(id,file);layer.video=this.videoConfig(id);
      }else{
        const prepared=await this.preparedVideo(file,{signal:controller.signal});if(revision!==this.revision)return;this.poolPrepared(prepared);layer.imageId=prepared.imageId;layer.video=this.videoConfig(prepared.mediaId);
      }
      try{await this.render(true);}catch(error){layer.imageId=prior.imageId;if(prior.video)layer.video=prior.video;else delete layer.video;throw error;}
      if(revision!==this.revision)return;this.list();this.updateControls();this.onChange();if(status&&this.current()===layer)status.textContent='WebM e PNG alternativo preparados · Alterações não salvas.';
    }catch(e){if(revision===this.revision){if(status&&this.current()===layer)status.textContent=e.message;this.onError(e.message);return {error:e.message};}}
    finally{if(revision===this.revision){this.busy=false;this.importing=null;$('[data-video-file]',this.transformFields).value='';this.updateControls();this.onChange();}}
  }
  async regenerateFallback(){
    const layer=this.current(),input=this.transformFields.querySelector('[data-fallback-time]');if(!layer?.video||this.busy)return;
    if(!input.validity.valid){this.onError('Confira o instante do vídeo.');return;}
    const revision=this.revision,controller=new AbortController();this.importing=controller;this.busy=true;this.onChange();const status=this.transformFields.querySelector('[data-video-import-status]');if(status&&this.current()===layer)status.textContent='Gerando PNG do instante escolhido…';const prior=layer.imageId;
    try{
      const file=this.files.get(layer.video.mediaId)??await cinematicImages.get(layer.video.mediaId);if(!file)throw Error('WebM indisponível neste dispositivo.');
      const prepared=await this.preparedVideo(file,{seconds:readStudioNumber(input),signal:controller.signal});if(revision!==this.revision)return;
      this.poolPrepared(prepared);layer.imageId=prepared.imageId;
      try{await this.render(true);}catch(error){layer.imageId=prior;throw error;}
      if(revision!==this.revision)return;this.mediaCards?.invalidate();this.onChange();if(status&&this.current()===layer)status.textContent='PNG atualizado · Alterações não salvas.';
    }catch(error){if(revision===this.revision){if(status&&this.current()===layer)status.textContent=error.message;this.onError(error.message);}}
    finally{if(revision===this.revision){this.busy=false;this.importing=null;this.updateControls();this.onChange();}}
  }
  assets(item,background){return loadCinematicMedia(item,cinematicImages,{background,files:this.files});}
  async render(throwErrors=false){
    if(this.layers.some(l=>!l.imageId)){this.disposeView();$('[data-composer-status]',this.root).textContent='Há camada sem imagem. Anexe o arquivo ou exclua a camada.';return;}
    this.loading?.abort();const controller=new AbortController();this.loading=controller;this.canvas.setAttribute('aria-busy','true');
    try{const background=await this.background();if(controller.signal.aborted)throw new DOMException('Composição cancelada.','AbortError');const id=await imageKey(background),item={name:'Composição',imageId:id,layers:this.value(),...(this.lighting?{lighting:this.lighting}:{})};const asset=item.layers.length?await this.assets(item,background):{[id]:background};const composition=await loadComposition(asset,item,this.root.ownerDocument,{signal:controller.signal});if(controller.signal.aborted){composition.dispose();return;}this.loading=null;this.canvas.setAttribute('aria-busy','false');this.disposeView();this.composition=composition;this.applyVisibility();this.canvas.style.aspectRatio=composition.aspect;this.canvas.replaceChildren(composition.world);this.removeFit=fitComposition(composition,this.canvas,{contain:true});this.updateControls();this.applyView();this.drawCamera();$('[data-composer-status]',this.root).textContent='Visualizador estático. Prévia reproduz câmera, efeitos, iluminação e vídeo.';}
    catch(e){if(controller.signal.aborted)return;this.canvas.setAttribute('aria-busy','false');if(throwErrors)throw e;$('[data-composer-status]',this.root).textContent=e.message;}
  }
  disposeView(){this.removeFit?.();this.removeFit=null;this.composition?.dispose();this.composition=null;this.canvas.replaceChildren();}
  close(){this.gestures?.close();this.importing?.abort();this.drag=null;this.revision++;this.loading?.abort();this.disposeView();this.files.clear();}
}
