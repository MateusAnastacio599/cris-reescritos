import {watchSearchSelects} from './search-select.js?v=richsceneblocks01';
// A Director surface, not a dialog or another editor. Keep the underlying
// Director mounted (including its audio) and restore its focus on return.
export function createStudioWorkspace(document=globalThis.document){
 const host=document.createElement('section');host.className='cinematic-workspace';host.setAttribute('aria-label','Cinematic Studio');host.tabIndex=-1;
 host.innerHTML='<form id="studioForm" novalidate><h1 class="studio-workspace-title">Cinematic Studio · criação</h1><button type="button" id="studioBack">← Director</button><div id="studioBody" class="dialog-body"></div><div id="studioError" class="form-error" role="alert" hidden></div><footer hidden><button type="submit" id="studioSave" class="primary">Salvar</button></footer></form>';
 return host;
}
export function openStudioWorkspace(host,{body,onSubmit,onReady}){
 const d=host.ownerDocument,focus=d.activeElement,scroll={x:d.defaultView.scrollX,y:d.defaultView.scrollY},siblings=[...d.body.children].filter(n=>n.matches('.sidebar,.main-shell,#audioDock,.sidebar-scrim')).map(n=>[n,n.hasAttribute('inert'),n.getAttribute('aria-hidden')]);
 const root=host.querySelector('#studioBody'),form=host.querySelector('#studioForm'),error=host.querySelector('#studioError');root.innerHTML=body;
 for(const [node]of siblings){node.setAttribute('inert','');node.setAttribute('aria-hidden','true');}d.body.classList.add('studio-workspace-active');d.body.append(host);host.open=true;
 let stopWatch=()=>{};
 host.close=()=>{if(!host.open)return;host.open=false;host.dispatchEvent(new Event('close'));stopWatch();host.remove();for(const [node,inert,aria]of siblings){if(!inert)node.removeAttribute('inert');if(aria===null)node.removeAttribute('aria-hidden');else node.setAttribute('aria-hidden',aria);}d.body.classList.remove('studio-workspace-active');d.defaultView.scrollTo(scroll.x,scroll.y);queueMicrotask(()=>{const target=focus?.isConnected?focus:d.querySelector('#toggleSessionTools');target?.focus({preventScroll:true});});};
 form.onsubmit=async e=>{e.preventDefault();if(!form.checkValidity()){form.reportValidity();return;}error.hidden=true;try{await onSubmit();}catch(e){if(host.open){error.textContent=e.message;error.hidden=false;}}};
 host.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();const back=host.querySelector('[data-studio-confirm]:not([hidden]) [data-studio-confirm-no]');if(back){back.click();return;}const menu=host.querySelector('.studio-more[open]');if(menu){menu.open=false;return;}host.dispatchEvent(new Event('cancel',{cancelable:true}));}});
 host.addEventListener('input',()=>{error.hidden=true;});
 try{onReady(root);stopWatch=watchSearchSelects(root);host.querySelector('#studioBack').focus();}catch(error){host.close();throw error;}
 return host;
}
