import {mountVulcanSheet,characterCard} from './sheet-vulcan-ui.js?v=503';
export {characterCard};
export {portraitFromFile} from './sheet-legacy.js?v=503';
export const mountSheetExperience=mountVulcanSheet;
export async function openSheetExperience({bridge,identity,...options}={}){
 const document=globalThis.document;if(document.querySelector('.se-drawer'))return;
 const active=document.activeElement,drawer=document.createElement('aside');drawer.className='se-drawer';drawer.setAttribute('role','dialog');drawer.setAttribute('aria-modal','true');drawer.setAttribute('aria-label','Minha ficha');drawer.innerHTML='<header><strong>Minha ficha</strong><button type="button" aria-label="Fechar ficha">×</button></header><div class="se-drawer-body"><main></main></div>';document.body.append(drawer);
 let api,closed=false;const close=()=>{if(closed)return;if(api?.dirty&&!globalThis.confirm('Há alterações. Fechar mantendo o rascunho local?'))return;closed=true;api?.close();drawer.remove();document.removeEventListener('keydown',keyboard,true);active?.focus?.();};
 const keyboard=e=>{if(!drawer.isConnected)return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return;}if(e.key==='Tab'){const nodes=[...drawer.querySelectorAll('button,input,select,textarea,[tabindex="0"]')].filter(n=>!n.disabled&&n.getClientRects().length);if(e.shiftKey&&document.activeElement===nodes[0]){e.preventDefault();nodes.at(-1)?.focus();}else if(!e.shiftKey&&document.activeElement===nodes.at(-1)){e.preventDefault();nodes[0]?.focus();}}};document.addEventListener('keydown',keyboard,true);for(const event of ['keydown','pointerdown','pointermove','pointerup','wheel','click'])drawer.addEventListener(event,e=>e.stopPropagation());drawer.querySelector('button').onclick=close;
 try{api=await mountVulcanSheet(drawer.querySelector('main'),{bridge,identity,...options});if(closed){api.close();return;}drawer.querySelector('button').focus();return {close,get dirty(){return api.dirty;}};}catch(error){drawer.querySelector('main').textContent=error.message;}
}
