// Display units only. No model/schema migration and no event while formatting.
export function parseStudioDecimal(text){const value=String(text).trim();return /^[-+]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(value)?Number(value.replace(',','.')):NaN;}
export const isStudioNumber=node=>node.type==='number'||node.hasAttribute?.('data-studio-number');
export function studioUnit(node){
 if(node.getAttribute('data-studio-kind')==='multiplier')return {scale:1,suffix:'×'};
 const light=node.getAttribute('data-light-field')??node.getAttribute('data-direction-value')??'',fx=node.getAttribute('data-property')??'',camera=node.getAttribute('data-camera-field')??'',name=node.name??'';
 const percentLight=/^(intensity|darkness|vignette)$|^spots\.\d+\.(x|y|intensity|radius|softness|pulse)$|\.(amount)$/.test(light);
 const percentFX=fx.startsWith('effect.')&&!/\.(duration|start|frequency|easing|enabled|repeat)$/.test(fx);
 if(percentLight||percentFX||node.hasAttribute('data-layer-opacity'))return {scale:100,suffix:'%'};
 if(/^(pose\.[xy]|instability\.(amount|horizontal|vertical|smoothness|irregularity|initial|final|fadeIn|fadeOut))$/.test(camera)||['data-layer-x','data-layer-y','data-layer-scale','data-anchor-x','data-anchor-y'].some(k=>node.hasAttribute(k))||name==='intensity')return {scale:1,suffix:'%'};
 if(/rotation/.test(light+camera)||node.hasAttribute('data-layer-rotation'))return {scale:1,suffix:'°'};
 if(/frequency/.test(light+camera+fx))return {scale:1,suffix:'Hz'};
 if(/(seconds|duration|start|hold|fadeIn|fadeOut)/i.test(name)||/\.(start|end)$/.test(camera)||/^(point\.(at|hold))$/.test(camera)||/\.(seconds|start|duration|gap)$/.test(light)||light==='duration'||node.hasAttribute('data-window-field')||node.hasAttribute('data-video-delay')||node.hasAttribute('data-background-delay')||/\.(duration|start)$/.test(fx))return {scale:1,suffix:'s'};
 if(camera==='pose.zoom'||node.hasAttribute('data-layer-parallax')||node.hasAttribute('data-video-rate')||node.hasAttribute('data-background-rate')||/\.frequency$/.test(fx))return {scale:1,suffix:'×'};
 return {scale:1,suffix:''};
}
const format=value=>Number.isFinite(value)?String(Number(value.toPrecision(15))).replace('.',','):'';
const records=new WeakMap();
export function readStudioNumber(node){const record=records.get(node);if(!record)return Number(node.value);if(node.value===record.rendered)return record.original;return parseStudioDecimal(node.value)/record.scale;}
export function setStudioNumber(node,value){const record=records.get(node);if(!record){node.value=value;return;}record.original=Number(value);record.rendered=format(Number(value)*record.scale);node.value=record.rendered;node.setCustomValidity('');node.removeAttribute('aria-invalid');if(record.slider)record.slider.value=Number(value)*record.scale;}
export function validateStudioNumber(node){const r=records.get(node);if(!r)return node.validity.valid;const value=readStudioNumber(node),valid=Number.isFinite(value)&&value>=r.min&&value<=r.max;node.setCustomValidity(valid?'':'Use um número entre '+format(r.min*r.scale)+' e '+format(r.max*r.scale)+(r.suffix?' '+r.suffix:'')+'.');if(valid)node.removeAttribute('aria-invalid');else node.setAttribute('aria-invalid','true');return valid;}
export function mountStudioNumbers(root,{changed=()=>{}}={}){
 let closed=false;
 const decorate=()=>{for(const node of root.querySelectorAll('input[type=number]')){
  const {scale,suffix}=studioUnit(node),record={scale,suffix,original:Number(node.value),min:node.min===''?-Infinity:Number(node.min),max:node.max===''?Infinity:Number(node.max)};records.set(node,record);
  const label=node.closest('label'),accessibleLabel=(label?.querySelector(':scope>span')?.textContent||label?.textContent||'Valor').trim();
  node.dataset.studioNumber='';node.type='text';node.inputMode='decimal';node.autocomplete='off';node.spellcheck=false;
  const row=node.ownerDocument.createElement('span');row.className='studio-number-control';node.before(row);row.append(node);if(suffix){const unit=node.ownerDocument.createElement('span');unit.textContent=suffix;unit.className='studio-number-unit';unit.setAttribute('aria-hidden','true');row.append(unit);}
  if(label&&!node.hasAttribute('aria-label'))node.setAttribute('aria-label',accessibleLabel+(suffix&&!accessibleLabel.includes(suffix)&&!(suffix==='°'&&accessibleLabel.includes('grau'))&&!(suffix==='s'&&/\(s\)|segundo/.test(accessibleLabel))?' ('+suffix+')':''));node.title='Limites: '+format(record.min*scale)+' a '+format(record.max*scale)+(suffix?' '+suffix:'');
  if(node.hasAttribute('data-layer-opacity')||(['intensity','darkness','vignette'].includes(node.getAttribute('data-direction-value'))||/^spots\.\d+\.(intensity|softness)$/.test(node.getAttribute('data-direction-value')??''))){const slider=node.ownerDocument.createElement('input');slider.type='range';slider.min=record.min*scale;slider.max=record.max*scale;slider.step='any';slider.disabled=node.disabled;slider.setAttribute('aria-label','Ajustar '+node.getAttribute('aria-label'));slider.dataset.studioUnitSlider='';label.append(slider);record.slider=slider;slider.oninput=()=>{if(node.disabled)return;node.value=String(slider.value).replace('.',',');node.dispatchEvent(new Event('input',{bubbles:true}));};}
  setStudioNumber(node,record.original);
 }};
 const validate=e=>{if(!records.has(e.target))return;validateStudioNumber(e.target);const r=records.get(e.target);if(r.slider){r.slider.disabled=e.target.disabled;if(e.target.validity.valid)r.slider.value=readStudioNumber(e.target)*r.scale;}queueMicrotask(()=>{if(!closed)changed();});};
 root.addEventListener('input',validate,true);root.addEventListener('change',validate,true);decorate();const observer=new MutationObserver(mutations=>{const added=mutations.some(m=>m.type==='childList'&&[...m.addedNodes].some(n=>n.nodeType===1&&(n.matches?.('input[type=number]')||n.querySelector?.('input[type=number]')))),disabled=mutations.some(m=>m.type==='attributes'&&records.has(m.target));if(!added&&!disabled)return;if(added)decorate();for(const n of root.querySelectorAll('[data-studio-number]')){const slider=records.get(n)?.slider;if(slider&&slider.disabled!==n.disabled)slider.disabled=n.disabled;}});observer.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled']});
 return {close(){closed=true;observer.disconnect();root.removeEventListener('input',validate,true);root.removeEventListener('change',validate,true);}};
}
