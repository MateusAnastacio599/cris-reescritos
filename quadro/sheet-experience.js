import {mountVulcanSheet,characterCard} from './sheet-vulcan-ui.js?v=515';
export {characterCard};
export {portraitFromFile} from './sheet-media.js?v=512';
export const mountSheetExperience=mountVulcanSheet;
const views=new Map();
export async function openSheetExperience({bridge,identity,...options}={}){
 const document=globalThis.document;if(document.querySelector('.se-drawer'))return;
 const active=document.activeElement,key=identity.userId+':'+bridge.campaignId,memory=views.get(key),drawer=document.createElement('aside');drawer.className='se-drawer su-drawer';drawer.setAttribute('role','dialog');drawer.setAttribute('aria-modal','true');drawer.setAttribute('aria-label','Minha ficha');drawer.innerHTML='<div class="se-drawer-body"><main></main></div>';document.body.append(drawer);
 let api,closed=false,closing=false;
 const close=async()=>{if(closed||closing)return;closing=true;await api?.flush();if(closed)return;views.set(key,{...api?.viewState,top:drawer.querySelector('.se-drawer-body').scrollTop});closed=true;api?.close();drawer.remove();document.removeEventListener('keydown',keyboard,true);active?.focus?.({preventScroll:true});};
 const keyboard=e=>{if(!drawer.isConnected)return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();const quick=drawer.querySelector('[data-action=close-quick]');if(quick){quick.click();return;}void close();return;}if(e.key==='Tab'){const nodes=[...drawer.querySelectorAll('button,input,select,textarea,summary,[tabindex="0"]')].filter(n=>!n.disabled&&n.getClientRects().length);if(e.shiftKey&&document.activeElement===nodes[0]){e.preventDefault();nodes.at(-1)?.focus();}else if(!e.shiftKey&&document.activeElement===nodes.at(-1)){e.preventDefault();nodes[0]?.focus();}}};document.addEventListener('keydown',keyboard,true);for(const event of ['keydown','pointerdown','pointermove','pointerup','wheel','click'])drawer.addEventListener(event,e=>e.stopPropagation());
 try{api=await mountVulcanSheet(drawer.querySelector('main'),{bridge,identity,onClose:close,initialUI:memory,...options});if(closed){api.close();return;}const body=drawer.querySelector('.se-drawer-body');body.scrollTo?.({top:memory?.top||0});drawer.querySelector('[data-action=return-board]')?.focus({preventScroll:true});return {close,get dirty(){return api.dirty;}};}catch(error){drawer.querySelector('main').textContent=error.message;}
}

