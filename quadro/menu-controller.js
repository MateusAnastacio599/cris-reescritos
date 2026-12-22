// One transient history entry per open menu. Back closes the menu first.
export function transientMenu({document:doc,window:win=doc.defaultView,trigger,panel,onChange=()=>{}}){
 const token='cris-menu-'+Math.random().toString(36).slice(2);let opened=false,disposed=false,returning=false,afterReturn=[];
 const element=fn=>typeof fn==='function'?fn():fn;
 function paint(value,focus){opened=value;const button=element(trigger),content=element(panel);button?.setAttribute('aria-expanded',String(value));onChange(value);if(focus)(value?element(panel)?.querySelector('button,a[href],summary,input'):element(trigger))?.focus?.({preventScroll:true});}
 function close({focus=false,afterClose}={}){if(!opened){if(returning&&afterClose)afterReturn.push(afterClose);else afterClose?.();return;}paint(false,focus);if(win.history.state?.crisMenu===token){returning=true;if(afterClose)afterReturn.push(afterClose);win.history.back();}else afterClose?.();}
 function open(){if(disposed||opened||returning)return;const transfer=!!win.history.state?.crisMenu;doc.dispatchEvent(new win.CustomEvent('cris:menu-open',{detail:{token,transfer}}));win.history[transfer?'replaceState':'pushState']({...win.history.state,crisMenu:token},'');paint(true,true);}
 const outside=e=>{if(!opened||element(panel)?.contains(e.target)||element(trigger)?.contains(e.target))return;const link=e.target.closest?.('a[href]');if(link&&!link.download&&(!link.target||link.target==='_self')&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();close({afterClose:()=>win.location.assign(link.href)});}else close();};
 const key=e=>{if(opened&&e.key==='Escape'){e.preventDefault();close({focus:true});}};
 const pop=()=>{if(opened)paint(false,true);returning=false;const callbacks=afterReturn;afterReturn=[];for(const fn of callbacks)fn();};
 const competing=e=>{if(e.detail?.token!==token){if(e.detail?.transfer){if(opened)paint(false,false);}else close();}};
 doc.addEventListener('click',outside);doc.addEventListener('keydown',key);doc.addEventListener('cris:menu-open',competing);win.addEventListener('popstate',pop);win.addEventListener('hashchange',outsideNavigation);
 function outsideNavigation(){close();}
 return {get opened(){return opened;},toggle(){opened?close({focus:true}):open();},close,dispose(){if(disposed)return;close();disposed=true;doc.removeEventListener('click',outside);doc.removeEventListener('keydown',key);doc.removeEventListener('cris:menu-open',competing);win.removeEventListener('popstate',pop);win.removeEventListener('hashchange',outsideNavigation);}};
}
