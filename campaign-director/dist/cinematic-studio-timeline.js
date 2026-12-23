import {sceneSpan,windowRange,validWindow} from './cinematic-timing.js?v=directorcinematic02';
import {temporalTracks} from './cinematic-studio-ui.js?v=richsceneblocks01';
import {esc} from './ui.js?v=richsceneblocks01';
export function trackWindow(track,item){
 const span=sceneSpan(item),t=track.target;
 if(t.window)return {...t.window,...windowRange(t.window,span)};
 let start=0,end=span,fadeIn=0,fadeOut=0;
 if(track.kind==='effect'){start=Math.min(span-.05,t.start??0);end=t.repeat?span:Math.min(span,start+t.duration);}
 if(track.kind==='camera'&&track.label==='Movimento da câmera')end=Math.min(span,item.seconds);
 if(t===item.camera?.instability){start=t.start*item.seconds;end=Math.min(span,t.end*item.seconds);fadeIn=t.fadeIn*(end-start);fadeOut=t.fadeOut*(end-start);}
 if(track.kind==='media')start=Math.min(span-.05,t.delay??0);
 return {mode:'range',start:Math.max(0,start),end:Math.max(start+.05,end),fadeIn,fadeOut};
}
export function editTrackWindow(before,kind,delta,span){
 const w={...before,mode:'range'},length=Math.min(span,Math.max(.05,w.end-w.start));
 if(kind==='move'){w.start=Math.max(0,Math.min(span-length,w.start+delta));w.end=w.start+length;}
 if(kind==='start')w.start=Math.max(0,Math.min(w.end-.05,w.start+delta));
 if(kind==='end')w.end=Math.max(w.start+.05,Math.min(span,w.end+delta));
 const fades=w.fadeIn+w.fadeOut,available=w.end-w.start;if(fades>available){w.fadeIn*=available/fades;w.fadeOut=available-w.fadeIn;}
 if(!validWindow(w))throw Error('O intervalo não cabe na duração da cena.');return w;
}
export function applyTrackWindow(track,item,window){
 const target=track.target;
 if(!target.window){if(track.kind==='effect')target.start=0;if(track.kind==='media')target.delay=0;if(target===item.camera?.instability){target.start=0;target.end=1;}}
 target.window=window;
}
export class StudioTimeline{
 constructor(root,{read,commit,seek,inspect,feedback=()=>{},error=()=>{}}){Object.assign(this,{root,read,commit,seek,inspect,feedback,error});this.zoom=1;this.selected=-1;this.listeners=[];root.tabIndex=0;root.setAttribute('role','group');root.setAttribute('aria-label','Timeline da Cinematic');
  for(const [event,fn]of [['pointerdown',e=>this.begin(e)],['pointermove',e=>this.move(e)],['pointerup',e=>this.finish(e,false)],['pointercancel',e=>this.finish(e,true)],['lostpointercapture',e=>this.finish(e,true)],['keydown',e=>this.key(e)]]){root.addEventListener(event,fn);this.listeners.push([event,fn]);}
 }
 render(){
  if(this.active)return;const item=this.read(),span=sceneSpan(item),tracks=temporalTracks(item);this.item=item;this.tracks=tracks;
  const scroll=this.root.querySelector('.studio-time-scroll'),left=scroll?.scrollLeft??0,top=scroll?.scrollTop??0;
  const step=span>60?10:span>20?5:1,ticks=Array.from({length:Math.floor(span/step)+1},(_,i)=>`<span style="left:${i*step/span*100}%">${i*step}s</span>`).join('');
  this.root.innerHTML=`<div class="studio-time-toolbar"><label>Zoom temporal <input data-time-zoom type="range" min="1" max="8" step=".5" value="${this.zoom}"></label><output data-time-position>0 s</output><small>Arraste barras e extremidades · Escape cancela</small></div><div class="studio-time-scroll"><div class="studio-time-content" style="width:${this.zoom*100}%"><div class="studio-time-row"><strong>Trilhas</strong><div class="studio-time-lane studio-time-ruler" data-time-ruler><div class="studio-time-ticks">${ticks}</div><button type="button" class="studio-time-playhead" data-time-playhead role="slider" aria-label="Playhead em segundos" aria-valuemin="0" aria-valuemax="${span}" aria-valuenow="0"></button></div></div>${tracks.map((track,index)=>{
   const w=trackWindow(track,item);return `<div class="studio-time-row" data-kind="${track.kind}" data-selected="${index===this.selected}"><button type="button" class="studio-time-label" data-time-select="${index}" title="${esc(track.label)}">${esc(track.label)}</button><div class="studio-time-lane" data-time-lane="${index}"><div class="studio-time-bar" data-time-track="${index}" style="left:${w.start/span*100}%;width:${(w.end-w.start)/span*100}%" title="${esc(track.label)} · ${w.start.toFixed(2)}–${w.end.toFixed(2)} s${track.target.window?'':' · legado'}"><button type="button" data-time-edge="start" aria-label="Início de ${esc(track.label)}">‹</button><button type="button" data-time-edge="move" aria-label="Mover ${esc(track.label)}">${w.start.toFixed(1)}–${w.end.toFixed(1)}s</button><button type="button" data-time-edge="end" aria-label="Fim de ${esc(track.label)}">›</button></div><i class="studio-time-line"></i></div></div>`;}).join('')}</div></div>`;
  this.root.querySelector('[data-time-zoom]').oninput=e=>{this.zoom=Number(e.target.value);this.root.querySelector('.studio-time-content').style.width=this.zoom*100+'%';};
  for(const button of this.root.querySelectorAll('[data-time-select]'))button.onclick=()=>this.select(Number(button.dataset.timeSelect));
  const viewport=this.root.querySelector('.studio-time-scroll');viewport.scrollLeft=left;viewport.scrollTop=top;this.position(this.time??0);
 }
 select(index){if(this.inspect(index,this.tracks[index])===false)return false;this.selected=index;for(const row of this.root.querySelectorAll('.studio-time-row[data-selected]'))row.dataset.selected=String(Number(row.querySelector('[data-time-select]').dataset.timeSelect)===index);}
 begin(event){
  if(event.button!==0||this.active)return;const bar=event.target.closest('[data-time-track]'),ruler=event.target.closest('[data-time-ruler]');if(!bar&&!ruler)return;
  event.preventDefault();const index=bar?Number(bar.dataset.timeTrack):-1,lane=bar?bar.parentElement:ruler,bounds=lane.getBoundingClientRect();
  if(index>=0&&this.select(index)===false)return;
  this.active={pointer:event.pointerId,index,bounds,x:event.clientX,edge:event.target.closest('[data-time-edge]')?.dataset.timeEdge??'move',before:index>=0?structuredClone(this.tracks[index].target):null,window:index>=0?trackWindow(this.tracks[index],this.item):null,time:this.time??0};
  this.root.focus({preventScroll:true});this.root.setPointerCapture(event.pointerId);if(index<0)this.move(event);
 }
 move(event){
  const a=this.active;if(!a||event.pointerId!==a.pointer)return;event.preventDefault();const span=sceneSpan(this.item);
  if(a.index<0){const time=Math.max(0,Math.min(span,(event.clientX-a.bounds.left)/a.bounds.width*span));this.position(time);this.requestSeek(time);return;}
  if(!a.moved&&Math.abs(event.clientX-a.x)<2)return;a.moved=true;
  try{const track=this.tracks[a.index],window=editTrackWindow(a.window,a.edge,(event.clientX-a.x)/a.bounds.width*span,span);applyTrackWindow(track,this.item,window);const bar=this.root.querySelector('[data-time-track="'+a.index+'"]');bar.style.left=window.start/span*100+'%';bar.style.width=(window.end-window.start)/span*100+'%';bar.querySelector('[data-time-edge=move]').textContent=window.start.toFixed(1)+'–'+window.end.toFixed(1)+'s';this.feedback(a.index,window);}catch(error){this.error(error.message);}
 }
 finish(event,cancel){
  const a=this.active;if(!a||event&&event.pointerId!==a.pointer)return;this.active=null;
  if(a.index>=0){const target=this.tracks[a.index].target;if(cancel){for(const key of Object.keys(target))delete target[key];Object.assign(target,a.before);this.feedback?.(a.index,trackWindow(this.tracks[a.index],this.item));}else if(JSON.stringify(target)!==JSON.stringify(a.before))this.commit();}
  else if(cancel){this.position(a.time);this.requestSeek(a.time);}
  if(this.root.hasPointerCapture?.(a.pointer))this.root.releasePointerCapture(a.pointer);this.render();
 }
 requestSeek(time){this.seekTime=time;if(this.seekFrame)return;this.seekFrame=requestAnimationFrame(()=>{this.seekFrame=null;Promise.resolve(this.seek(this.seekTime)).catch(error=>this.error(error.message));});}
 key(event){
  if(event.key==='Escape'&&this.active){event.preventDefault();event.stopPropagation();this.finish(null,true);return;}
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;const playhead=event.target.closest('[data-time-playhead]'),bar=event.target.closest('[data-time-track]');if(!playhead&&!bar)return;event.preventDefault();event.stopPropagation();const span=sceneSpan(this.item),delta=(event.key==='ArrowLeft'?-1:1)*(event.shiftKey?.01:.1);
  if(playhead){const time=event.key==='Home'?0:event.key==='End'?span:Math.max(0,Math.min(span,(this.time??0)+delta));this.position(time);this.requestSeek(time);return;}
  if(['Home','End'].includes(event.key))return;const index=Number(bar.dataset.timeTrack),track=this.tracks[index],kind=event.target.dataset.timeEdge??'move';applyTrackWindow(track,this.item,editTrackWindow(trackWindow(track,this.item),kind,delta,span));this.commit();this.render();this.root.querySelector('[data-time-track="'+index+'"] [data-time-edge="'+kind+'"]')?.focus({preventScroll:true});
 }
 position(time){this.time=time;const span=sceneSpan(this.item??this.read()),percent=Math.max(0,Math.min(100,time/span*100));this.root.style.setProperty('--studio-time-head',percent+'%');const output=this.root.querySelector('[data-time-position]');if(output)output.textContent=time.toFixed(2)+' s';this.root.querySelector('[data-time-playhead]')?.setAttribute('aria-valuenow',time.toFixed(2));}
 close(){this.finish(null,true);if(this.seekFrame)cancelAnimationFrame(this.seekFrame);for(const [event,fn]of this.listeners)this.root.removeEventListener(event,fn);}
}
