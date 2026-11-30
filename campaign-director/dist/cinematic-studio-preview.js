import {fitComposition,compositionSize} from './cinematic-composition.js?v=mobilefit01-webm01';
export function previewViewport({width,height,mode='original',deviceWidth=1920,deviceHeight=1080,portrait=false,aspect=16/9}){
 const target=mode==='original'?{width:aspect,height:1}:{width:deviceWidth,height:deviceHeight};const scale=Math.min(width/target.width,height/target.height),outer={width:target.width*scale,height:target.height*scale};
 const rotate=mode==='mobile'&&portrait;return {outer,frame:{width:rotate?outer.height:outer.width,height:rotate?outer.width:outer.height},rotation:rotate?90:0,fit:mode==='original'?'contain':'cover'};
}
export class StudioDevicePreview{
 constructor(stage,frame){
  Object.assign(this,{stage,frame,mode:'original',orientation:'portrait',width:1920,height:1080});const d=stage.ownerDocument;
  this.shell=d.createElement('div');this.shell.className='studio-device-shell';this.shell.hidden=true;frame.element.before(this.shell);this.viewport=d.createElement('div');this.viewport.className='studio-device-viewport';this.shell.append(this.viewport);this.viewport.append(frame.element);
  this.tools=d.createElement('div');this.tools.className='studio-device-tools';this.tools.innerHTML='<label>Prévia <select aria-label="Dispositivo da prévia"><option value="original">Composição original</option><option value="desktop">Desktop · cover</option><option value="mobile">Mobile</option></select></label><label data-device-orientation hidden>Orientação <select aria-label="Orientação da prévia"><option value="portrait">Portrait · palco a 90°</option><option value="landscape">Landscape físico</option></select></label><label data-device-size>Tela <select aria-label="Tamanho da prévia"></select></label><output aria-live="polite"></output>';
  stage.before(this.tools);this.modeInput=this.tools.querySelector('[aria-label="Dispositivo da prévia"]');this.sizeInput=this.tools.querySelector('[aria-label="Tamanho da prévia"]');this.orientationInput=this.tools.querySelector('[aria-label="Orientação da prévia"]');
  this.modeInput.onchange=()=>{this.mode=this.modeInput.value;this.options();this.apply();};this.orientationInput.onchange=()=>{this.orientation=this.orientationInput.value;this.options();this.apply();};this.sizeInput.onchange=()=>{[this.width,this.height]=this.sizeInput.value.split('x').map(Number);this.apply();};this.options();
  this.observer=new ResizeObserver(()=>this.apply());this.observer.observe(stage);
 }
 options(){
  this.tools.querySelector('[data-device-orientation]').hidden=this.mode!=='mobile';this.tools.querySelector('[data-device-size]').hidden=this.mode==='original';
  const sizes=this.mode==='mobile'?(this.orientation==='portrait'?['390x844','412x915']:['844x390','915x412']):['1920x1080','1366x768','1440x900'];this.sizeInput.innerHTML=sizes.map(size=>'<option>'+size+'</option>').join('');[this.width,this.height]=sizes[0].split('x').map(Number);
 }
 apply(){
  const {frame,stage}=this;this.shell.hidden=frame.element.hidden;
  const aspect=frame.composition?.aspect||frame.image?.naturalWidth/frame.image?.naturalHeight||16/9;
  const layout=previewViewport({width:stage.clientWidth,height:stage.clientHeight,mode:this.mode,deviceWidth:this.width,deviceHeight:this.height,portrait:this.orientation==='portrait',aspect});if(!layout.frame.width||!layout.frame.height)return;
  Object.assign(this.viewport.style,{width:layout.outer.width+'px',height:layout.outer.height+'px'});
  Object.assign(frame.element.style,{position:'absolute',inset:'auto',left:'50%',top:'50%',width:layout.frame.width+'px',height:layout.frame.height+'px',transform:`translate(-50%,-50%) rotate(${layout.rotation}deg)`});frame.fit=layout.fit;
  if(frame.composition){frame.removeFit?.();frame.removeFit=fitComposition(frame.composition,frame.element,{contain:layout.fit==='contain'});}else if(frame.image)frame.image.style.objectFit=layout.fit;
  const world=layout.fit==='contain'?layout.frame:compositionSize(layout.frame.width,layout.frame.height,aspect),cropX=Math.max(0,1-layout.frame.width/world.width),cropY=Math.max(0,1-layout.frame.height/world.height);
  this.tools.querySelector('output').textContent=this.mode==='original'?'Composição completa':`${this.width} × ${this.height} · recorte de tela ${(cropX*100).toFixed(1)}% H / ${(cropY*100).toFixed(1)}% V`;
 }
 sync(){const identity=this.frame.composition??this.frame.image;if(identity!==this.identity||this.shell.hidden!==this.frame.element.hidden){this.identity=identity;this.apply();}}
 close(){this.observer.disconnect();}
}
