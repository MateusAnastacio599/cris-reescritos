// A contenteditable host has its own browser undo stack. It must never replay DOM
// snapshots over the editor's block model, including when focus is on a toolbar.
export function bindEditorHistory(editor,signal){
 const document=editor.el.ownerDocument;
 const owns=target=>{
  if(!editor.el.isConnected||!target?.closest)return false;
  if(editor.el.contains(target))return true;
  const toolbar=target.closest('.editor-toolbar,#editorSelectionToolbar');
  if(toolbar)return editor.el.closest('.document-card')?.contains(toolbar)||editor.el.contains(document.getSelection()?.anchorNode);
  const menu=target.closest('[data-editor-history-owner]');
  return menu?.dataset.editorHistoryOwner===String(editor.surfaceId)&&!target.matches('.block-menu-search input');
 };
 const stop=event=>{if(event.cancelable)event.preventDefault();event.stopImmediatePropagation();};
 document.addEventListener('keydown',event=>{
  if(event.isComposing||event.altKey||!(event.ctrlKey||event.metaKey)||!owns(event.target))return;
  const key=event.key.toLowerCase();if(key!=='z'&&key!=='y')return;
  stop(event);editor.undo(key==='y'||event.shiftKey?1:-1);
 },{capture:true,signal});
 const direction=event=>event.inputType==='historyUndo'?-1:event.inputType==='historyRedo'?1:0;
 document.addEventListener('beforeinput',event=>{
  const offset=direction(event);if(!offset||!owns(event.target))return;
  // Some IME/menu undo events cannot be cancelled. Do not read their mutated DOM;
  // repair it from the custom history when the matching input event arrives.
  stop(event);if(event.cancelable)editor.undo(offset);
 },{capture:true,signal});
 document.addEventListener('input',event=>{
  const offset=direction(event);if(!offset||!owns(event.target))return;
  stop(event);editor.undo(offset,true);
 },{capture:true,signal});
}
