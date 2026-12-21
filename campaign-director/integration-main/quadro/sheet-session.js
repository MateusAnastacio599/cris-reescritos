// Explicit bookkeeping actions. No rolls, hidden damage or inferred recovery.
import {makeSheetId} from './sheet-store.js?v=510';
export function itemUses(item){
 const explicit=item.usesMax;
 const match=String(item.details||'').match(/(\d+)\s+(?:usos?|ataques?)/i);
 const max=Math.max(0,Math.min(9999,Number.isInteger(explicit)?explicit:Number(match?.[1]||0)));
 return {max,current:Math.max(0,Math.min(max,item.usesRemaining??max))};
}
export function consumeItem(inventory,index){
 const out=structuredClone(inventory),item=out[index];if(!item)throw Error('Item não encontrado.');
 const uses=itemUses(item);
 if(uses.max>1&&uses.current>1){
  let target=item;
  if(item.quantity>1){item.quantity--;target={...structuredClone(item),id:makeSheetId(),quantity:1};out.splice(index+1,0,target);}
  target.usesRemaining=uses.current-1;
  if(/cada uso reduz carga em 1/i.test(item.details||''))target.load=Math.max(0,(item.load??0)-1);
 }else if(item.quantity>1){item.quantity--;delete item.usesRemaining;}
 else out.splice(index,1);
 return out;
}
