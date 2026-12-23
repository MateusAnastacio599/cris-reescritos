// Keep the current reading position when an editing surface is rebuilt. A deferred
// restore after image hydration is cancelled if focus or the user moved the pane.
export function editorViewport(surface){
 const records=[];
 for(let node=surface;node;node=node.parentElement)if(node.scrollTop||node.scrollLeft)records.push({node,top:node.scrollTop,left:node.scrollLeft});
 const view=surface.ownerDocument.defaultView,windowPosition={top:view.scrollY,left:view.scrollX};
 let observed=[];
 const restore=()=>{
  for(const r of records){r.node.scrollTop=r.top;r.node.scrollLeft=r.left;}
  if(view.scrollY!==windowPosition.top||view.scrollX!==windowPosition.left)view.scrollTo(windowPosition.left,windowPosition.top);
  observed=records.map(r=>({top:r.node.scrollTop,left:r.node.scrollLeft}));windowPosition.observedTop=view.scrollY;windowPosition.observedLeft=view.scrollX;
 };
 const afterImages=()=>{
  if(!surface.isConnected)return;
  records.forEach((r,i)=>{if(r.node.isConnected&&r.node.scrollTop===observed[i]?.top&&r.node.scrollLeft===observed[i]?.left){r.node.scrollTop=r.top;r.node.scrollLeft=r.left;}});
  if(view.scrollY===windowPosition.observedTop&&view.scrollX===windowPosition.observedLeft&&(view.scrollY!==windowPosition.top||view.scrollX!==windowPosition.left))view.scrollTo(windowPosition.left,windowPosition.top);
 };
 return {restore,afterImages};
}
