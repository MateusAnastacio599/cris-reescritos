import {pointerPoint,gestureLayer,gestureLight,restoreSpatial,wrapDegrees} from './cinematic-studio-geometry.js?v=studioux02';
import {changeLayerAnchor,bounded} from './cinematic-direction-model.js?v=directorcinematic02';
import {mountLighting} from './cinematic-direction-player.js?v=directorcinematic02';
import {mountDirectorLights} from './cinematic-light-player.js?v=directorcinematic02';
// Studio-only overlay. Gesture moves never call the history recorder.
export class StudioGestures{
 constructor(composer){
  this.composer=composer;this.canvas=composer.canvas;this.listeners=[];
  for(const [name,fn]of [['pointerdown',e=>this.begin(e)],['pointermove',e=>this.move(e)],['pointerup',e=>this.end(e,false)],['pointercancel',e=>this.end(e,true)],['lostpointercapture',e=>this.end(e,true)],['keydown',e=>this.key(e)]]){this.canvas.addEventListener(name,fn,true);this.listeners.push([name,fn]);}
 }
 imageAspect(layer){const img=this.composer.composition?.planes.find(p=>p.entry.id===layer.id)?.plane.querySelector('img');return img?.naturalWidth/img?.naturalHeight||1;}
 begin(event){
  const c=this.composer;if(this.active){event.preventDefault();event.stopImmediatePropagation();return;}if(event.button!==0||c.space||c.busy||!c.composition)return;
  const light=event.target.closest('[data-studio-light]'),layer=event.target.closest('[data-cinematic-layer]');
  if(c.lightEdit&&!light){if(layer){event.preventDefault();event.stopImmediatePropagation();}return;}if(!c.lightEdit&&(!layer||c.cameraEdit))return;
  if(c.beforeSelect?.()===false)return;
  const target=light?c.lighting?.spots.find(l=>l.id===light.dataset.studioLight):c.layers.find(l=>l.id===layer.dataset.cinematicLayer);
  if(!target||!light&&(target.locked||!target.visible||c.solo&&c.solo!==target.id))return;
  event.preventDefault();event.stopImmediatePropagation();
  const kind=event.target.closest('[data-spatial-action]')?.dataset.spatialAction??'move';
  if(light){c.selectedLight=target.id;c.onSelectLight?.(target.id);}else{c.selected=target.id;c.list();c.updateControls();c.onSelect();}
  const bounds=c.composition.world.getBoundingClientRect();if(!bounds.width||!bounds.height)return;
  this.active={pointer:event.pointerId,target,before:structuredClone(target),light:!!light,kind,bounds,start:pointerPoint(event,bounds),aspect:light?1:this.imageAspect(target)};
  this.canvas.focus({preventScroll:true});this.canvas.setPointerCapture(event.pointerId);this.draw();
 }
 move(event){
  const a=this.active;if(!a||a.pointer!==event.pointerId)return;event.preventDefault();event.stopImmediatePropagation();
  try{const value=a.light?gestureLight(a.before,a.kind,a.start,pointerPoint(event,a.bounds),a.bounds):gestureLayer(a.before,a.kind,a.start,pointerPoint(event,a.bounds),a.bounds,a.aspect);restoreSpatial(a.target,value);this.feedback(a.light);}catch(error){this.composer.onError(error.message);}
 }
 feedback(light){const c=this.composer;if(light){this.refreshLights();c.onLightFeedback?.();}else{c.place();c.updateControls();}this.draw();}
 end(event,cancel){
  const a=this.active;if(!a||event&&a.pointer!==event.pointerId)return;
  event?.preventDefault();event?.stopImmediatePropagation();this.active=null;
  if(cancel)restoreSpatial(a.target,a.before);this.feedback(a.light);
  if(this.canvas.hasPointerCapture?.(a.pointer))this.canvas.releasePointerCapture(a.pointer);
  if(!cancel&&JSON.stringify(a.target)!==JSON.stringify(a.before)){if(a.light)this.composer.onLightingChange?.(this.composer.lighting);else this.composer.onChange();}
 }
 key(event){
  if(event.key==='Escape'&&this.active){this.end(null,true);event.preventDefault();event.stopImmediatePropagation();return;}
  if(this.active&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();event.stopImmediatePropagation();return;}
  const handle=event.target.closest('[data-spatial-action]');if(!handle||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key))return;
  const c=this.composer,light=handle.closest('[data-studio-light]'),target=light?c.lighting?.spots.find(s=>s.id===light.dataset.studioLight):c.current();
  if(!target||!light&&(target.locked||!target.visible))return;
  event.preventDefault();event.stopImmediatePropagation();const before=structuredClone(target),kind=handle.dataset.spatialAction,sign=['ArrowUp','ArrowRight'].includes(event.key)?1:-1,step=event.shiftKey?.001:.01;
  try{
   if(kind==='rotate')target.rotation=wrapDegrees((target.rotation??0)+sign*(event.shiftKey?.1:1));
   else if(kind==='scale')target.scale=bounded(target.scale*(1+sign*step),.001,3);
   else if(kind==='radius')target.radius=bounded(target.radius+sign*step,.05,.8);
   else if(kind==='anchor'){const a=target.anchor??{x:.5,y:.5},x=event.key.includes('Left')?-step:event.key.includes('Right')?step:0,y=event.key.includes('Up')?-step:event.key.includes('Down')?step:0;Object.assign(target,changeLayerAnchor(target,{x:bounded(a.x+x,0,1),y:bounded(a.y+y,0,1)},c.composition.aspect,this.imageAspect(target)));}
   else{const horizontal=['ArrowLeft','ArrowRight'].includes(event.key),key=horizontal?'x':'y';target[key]=bounded(target[key]+(['ArrowLeft','ArrowUp'].includes(event.key)?-step:step),0,1);}
   this.feedback(!!light);if(JSON.stringify(before)!==JSON.stringify(target)){if(light)c.onLightingChange?.(c.lighting);else c.onChange();}
   this.canvas.querySelector((light?'[data-studio-light="'+target.id+'"] ':'[data-cinematic-layer="'+target.id+'"] ')+'[data-spatial-action="'+kind+'"]')?.focus({preventScroll:true});
  }catch(error){restoreSpatial(target,before);c.onError(error.message);}
 }
 refreshLights(){
  const c=this.composer;if(!c.composition)return;
  for(const n of c.composition.world.querySelectorAll('[class^="cinematic-light-"]'))n.remove();
  c.composition.pulses=mountLighting(c.composition,c.lighting,c.root.ownerDocument);mountDirectorLights(c.composition,c.lighting,c.root.ownerDocument);
 }
 draw(){
  const c=this.composer,world=c.composition?.world;if(!world)return;
  for(const n of world.querySelectorAll('.studio-spatial-overlay,.cinematic-layer-handle'))n.remove();
  const document=c.root.ownerDocument;
  const button=(parent,kind,label,text)=>{const n=document.createElement('button');n.style.setProperty('--studio-handle-scale',String(1/(c.view?.zoom??1)));n.type='button';n.dataset.spatialAction=kind;n.className='studio-spatial-'+kind;n.setAttribute('aria-label',label);n.title=label+' · arraste ou use as setas';n.textContent=text;parent.append(n);return n;};
  if(c.lightEdit){
   if(c.showLightGuides===false||!c.lighting?.enabled)return;
   if(!c.lighting.spots.some(s=>s.id===c.selectedLight))c.selectedLight=c.lighting.spots[0]?.id;
   for(const [i,light]of c.lighting.spots.entries()){
    const n=document.createElement('div');n.className='studio-spatial-overlay studio-light-gizmo';n.dataset.studioLight=light.id;n.dataset.selected=String(light.id===c.selectedLight);n.dataset.kind=light.kind??'spot';
    Object.assign(n.style,{left:light.x*100+'%',top:light.y*100+'%',width:light.radius*200+'%',aspectRatio:'1',transform:`translate(-50%,${light.kind==='beam'?'0':'-50%'}) rotate(${light.rotation??0}deg)`,transformOrigin:light.kind==='beam'?'50% 0':'50% 50%'});
    const center=button(n,'move','Selecionar e mover luz '+(i+1),'☼');center.dataset.lightCenter='';if(light.kind==='beam')center.style.top='0';
    if(light.kind==='global'){center.textContent='Global';center.disabled=true;}
    else if(light.id===c.selectedLight){button(n,'radius','Alcance da luz '+(i+1),'↔');if(light.kind==='beam')button(n,'rotate','Direção do feixe '+(i+1),Math.round(light.rotation??0)+'°');}
    world.append(n);
   }return;
  }
  const layer=c.current();if(!layer||!layer.visible||layer.locked||c.solo&&c.solo!==layer.id||c.cameraEdit)return;
  const n=document.createElement('div'),anchor=layer.anchor??{x:.5,y:.5};n.className='studio-spatial-overlay studio-layer-gizmo';n.dataset.cinematicLayer=layer.id;
  Object.assign(n.style,{left:layer.x*100+'%',top:layer.y*100+'%',width:layer.scale*100+'%',aspectRatio:String(this.imageAspect(layer)),transform:`translate(${-anchor.x*100}%,${-anchor.y*100}%) rotate(${layer.rotation??0}deg)`,transformOrigin:`${anchor.x*100}% ${anchor.y*100}%`});
  for(const [x,y]of [[0,0],[1,0],[0,1],[1,1]]){const b=button(n,'scale','Escala de '+layer.name+' · '+(layer.scale*100).toFixed(1)+'%','');b.style.left=x*100+'%';b.style.top=y*100+'%';}
  button(n,'rotate','Rotação de '+layer.name,Math.round(layer.rotation??0)+'°');const pivot=button(n,'anchor','Âncora de '+layer.name,'⊕');pivot.style.left=anchor.x*100+'%';pivot.style.top=anchor.y*100+'%';world.append(n);
 }
 close(){this.end(null,true);for(const [name,fn]of this.listeners)this.canvas.removeEventListener(name,fn,true);this.listeners=[];}
}
