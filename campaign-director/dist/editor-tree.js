// Shared document addressing. Paths describe model locations, never DOM IDs or cues.
// A scope is an array of blocks; a block path ends in its index in that scope.
export const TREE_LIMITS = Object.freeze({depth:64,blocks:10000});
const index = value => Number.isSafeInteger(value)&&value>=0;
const starts = (path,prefix) => prefix.every((part,i)=>path[i]===part);

export function containerScopes(block) {
  if(['toggle','disclosure','character','interest','gallery','group'].includes(block?.type)&&Array.isArray(block.blocks))return [['blocks']];
  if(block?.type==='columns'&&Array.isArray(block.columns))return block.columns.map((_,i)=>['columns',i,'blocks']);
  return []; // Unknown nodes are opaque. Do not infer containers from their properties.
}

export function scopeAt(blocks,path=[]) {
  if(!Array.isArray(blocks)||!Array.isArray(path)||path.length>TREE_LIMITS.depth*4)throw new TypeError('Endereço de blocos inválido.');
  let scope=blocks,offset=0;
  while(offset<path.length){
    const position=path[offset++];
    if(!index(position)||position>=scope.length)throw new RangeError('Bloco não encontrado.');
    const block=scope[position];
    const slot=containerScopes(block).find(parts=>parts.every((part,i)=>path[offset+i]===part));
    if(!slot)throw new TypeError('O endereço não aponta para um contêiner conhecido.');
    let next=block;
    for(const key of slot)next=next[key];
    if(!Array.isArray(next))throw new TypeError('Conteúdo do contêiner inválido.');
    scope=next;offset+=slot.length;
  }
  return scope;
}

export function blockAt(blocks,path) {
  if(!Array.isArray(path)||!path.length||!index(path.at(-1)))throw new TypeError('Endereço de bloco inválido.');
  const block=scopeAt(blocks,path.slice(0,-1))[path.at(-1)];
  if(!block)throw new RangeError('Bloco não encontrado.');
  return block;
}

export function walkBlocks(blocks,visit) {
  const seen=new Set();let total=0;
  function walk(scope,path,depth){
    if(!Array.isArray(scope)||depth>TREE_LIMITS.depth||seen.has(scope))throw new TypeError('Árvore de blocos inválida ou profunda demais.');
    seen.add(scope);
    for(let i=0;i<scope.length;i++){
      const block=scope[i],address=[...path,i];
      if(!block||typeof block!=='object'||typeof block.type!=='string'||seen.has(block)||++total>TREE_LIMITS.blocks)throw new TypeError('Árvore de blocos inválida ou grande demais.');
      seen.add(block);visit(block,address);
      for(const slot of containerScopes(block)){
        let children=block;for(const key of slot)children=children[key];
        walk(children,[...address,...slot],depth+1);
      }
    }
  }
  walk(blocks,[],0);
}

// Transitional adapter for existing editor/column call sites. New scopes pass a path.
export function blockPath(active,child=null,scope=null) {
  const path=scope?.path?[...scope.path]:scope?.layout!==undefined
    ?[scope.layout,'columns',scope.column,'blocks',scope.block]:[active];
  const inner=scope?.path?null:scope?.child??child;
  return inner==null?path:[...path,'blocks',inner];
}

export function rebasePath(path,scope,at,removed,inserted) {
  if(!Array.isArray(path))return null;
  if(!starts(path,scope)||path.length<=scope.length)return [...path];
  const n=path[scope.length];
  if(n>=at&&n<at+removed)return null;
  const next=[...path];if(n>=at+removed)next[scope.length]+=inserted-removed;
  return next;
}

function apply(blocks,edit) {
  if(edit.kind==='splice'){
    const scope=scopeAt(blocks,edit.scope),{at,remove=0,insert=[]}=edit;
    if(!index(at)||at>scope.length||!index(remove)||at+remove>scope.length||!Array.isArray(insert))throw new RangeError('Intervalo de edição inválido.');
    const removed=scope.splice(at,remove,...structuredClone(insert));
    return {path:scope.length?[...edit.scope,Math.min(at,scope.length-1)]:null,removed,
      mapPath:path=>rebasePath(path,edit.scope,at,remove,insert.length)};
  }
  if(edit.kind==='patch'){
    const block=blockAt(blocks,edit.path);
    if(!edit.changes||typeof edit.changes!=='object'||Array.isArray(edit.changes)||
      Object.keys(edit.changes).some(key=>['__proto__','prototype','constructor','type','blocks','columns'].includes(key)))throw new TypeError('Alteração de conteúdo inválida.');
    Object.assign(block,structuredClone(edit.changes));
    return {path:[...edit.path],mapPath:path=>[...path]};
  }
  if(edit.kind==='move'){
    const value=blockAt(blocks,edit.from),source=edit.from.slice(0,-1),from=edit.from.at(-1);
    const target=scopeAt(blocks,edit.scope);
    if(!index(edit.at)||edit.at>target.length||starts(edit.scope,edit.from))throw new RangeError('Destino de movimento inválido.');
    const same=JSON.stringify(source)===JSON.stringify(edit.scope);
    const at=edit.at-Number(same&&edit.at>from);
    const targetPath=rebasePath(edit.scope,source,from,1,0);
    scopeAt(blocks,source).splice(from,1);
    scopeAt(blocks,targetPath).splice(at,0,value);
    const path=[...targetPath,at];
    return {path,mapPath:address=>starts(address,edit.from)?[...path,...address.slice(edit.from.length)]:
      rebasePath(rebasePath(address,source,from,1,0),targetPath,at,0,1)};
  }
  throw new TypeError('Operação de edição desconhecida.');
}

// Validate a candidate before touching live references. Callers keep their current
// serializer as the format gate: this does not enable a new persisted block format.
export function editTree(blocks,edit,{validate=()=>{}}={}) {
  walkBlocks(blocks,()=>{});
  const command=structuredClone(edit),candidate=structuredClone(blocks);
  apply(candidate,command);
  walkBlocks(candidate,()=>{});
  validate(candidate);
  return apply(blocks,command);
}

export function mapSelection(selection,result) {
  if(!selection)return null;
  const map=point=>{
    if(!point)return null;
    const path=result.mapPath(point.path);
    return path?{...point,path}:result.path?{...point,path:[...result.path],offset:0}:null;
  };
  const anchor=map(selection.anchor),focus=map(selection.focus);
  return anchor&&focus?{...selection,anchor,focus}:null;
}
