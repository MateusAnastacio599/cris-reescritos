import {exportWorkspace,getMedia,putMedia} from './storage.js?v=directorcinematic02-webm01';
import {sha256} from './cloud-workspace.js?v=studioux01a-webm01';
import {cinematicImages} from './cinematic-media.js?v=directorcinematic02-webm01';
import {cinematicItems,validateSceneCinematics} from './cinematic-model.js?v=directorcinematic02';
// Commands are scene-scoped, like CinematicCues. Never remove blobs or rewrite prose.
export function cinematicReferenceAudit(scene,id){
 const actions=[],metadata=[],orphanActions=[],ids=new Set(cinematicItems(scene).map(i=>i.id));
 for(const [ci,cue]of (scene.cues||[]).entries())for(const [ai,action]of (cue.actions||[]).entries())if(action.type==='cinematic-start'){
  const path=`cues.${ci}.actions.${ai}`,triggers=(scene.triggers||[]).filter(t=>t.cue&&(t.cueId||t.id)===cue.id),timeline=(scene.timeline||[]).filter(t=>t.action==='cue'&&t.cueId===cue.id),locations=[...triggers.map(t=>'Gatilho: '+t.name),...timeline.map(t=>'Timeline: '+t.at+' s')];
  const reference={action,path,label:'Cue: '+cue.name,kind:'cue',cueId:cue.id,locations:locations.length?locations:['Cue salva nas configurações · sem gatilho associado']};
  if(action.cinematicId===id)actions.push(reference);if(!ids.has(action.cinematicId))orphanActions.push(reference);
 }
 const seen=new WeakSet(),visit=(value,path,depth=0)=>{if(!value||typeof value!=='object'||seen.has(value)||depth>12)return;seen.add(value);if(value.type==='cinematic-start'&&(value.cinematicId===id||value.cinematicId&&!ids.has(value.cinematicId)))metadata.push({action:value,path,label:'Referência antiga não executável',kind:'legacy'});for(const [k,v]of Object.entries(value))if(v&&typeof v==='object')visit(v,path+'.'+k,depth+1);};
 for(const key of ['triggers','timeline','onStart','alternates','alternatives'])visit(scene[key],key);
 if(scene.cinematic?.primaryId===id)metadata.push({kind:'primary',label:'Apresentação principal da cena',path:'cinematic.primaryId'});
 if(scene.cinematic?.remotePrewarmIds?.includes(id))metadata.push({kind:'preload',label:'Autorização de preload remoto',path:'cinematic.remotePrewarmIds'});
 for(const value of scene.cinematic?.remotePrewarmIds||[])if(!ids.has(value))metadata.push({kind:'orphan-index',label:'Índice de preload inválido',path:'cinematic.remotePrewarmIds'});
 if(scene.cinematic?.primaryId&&!ids.has(scene.cinematic.primaryId))metadata.push({kind:'orphan-index',label:'Principal inválida',path:'cinematic.primaryId'});
 return {actions,metadata,orphanActions};
}
export function cinematicUsage(scene,id){return cinematicReferenceAudit(scene,id).actions;}
export function planCinematicDeletion(scene,id,{replacementId,primaryId,removeLinked=false,cleanOrphans=false}={}){
 if(!cinematicItems(scene).some(i=>i.id===id))throw Error('A apresentação não existe mais.');
 const next=structuredClone(scene),remaining=cinematicItems(next).filter(i=>i.id!==id),audit=cinematicReferenceAudit(next,id),uses=audit.actions;
 if(uses.length&&!removeLinked){if(!remaining.some(i=>i.id===replacementId))throw Error('Há cues vinculadas: '+uses.map(u=>u.label+' ('+u.path+')').join('; ')+'. Escolha outra Cinematic ou confirme a remoção apenas das ações Cinematic.');for(const use of uses)use.action.cinematicId=replacementId;}
 if(removeLinked)for(const cue of next.cues||[])cue.actions=cue.actions.filter(a=>a.type!=='cinematic-start'||a.cinematicId!==id);
 if(cleanOrphans){for(const entry of audit.metadata)if(entry.kind==='legacy')delete entry.action.cinematicId;const valid=new Set(remaining.map(i=>i.id));for(const cue of next.cues||[])cue.actions=cue.actions.filter(a=>a.type!=='cinematic-start'||valid.has(a.cinematicId));}
 next.cinematic.items=remaining;const valid=new Set(remaining.map(i=>i.id));next.cinematic.remotePrewarmIds=[...new Set((next.cinematic.remotePrewarmIds||[]).filter(value=>valid.has(value)))];
 if(next.cinematic.primaryId===id){if(remaining.length>1&&!remaining.some(i=>i.id===primaryId))throw Error('Escolha a nova Cinematic principal.');if(remaining.length)next.cinematic.primaryId=primaryId||remaining[0].id;else delete next.cinematic.primaryId;}else if(!valid.has(next.cinematic.primaryId))delete next.cinematic.primaryId;
 validateSceneCinematics(next.cinematic);return next;
}
// Complete recovery snapshot before changing a saved scene; failure aborts deletion.
export async function commitCinematicDeletion(scene,id,{save,backup,valid=()=>true,...choices}){
 const next=planCinematicDeletion(scene,id,choices),stamp=JSON.stringify(scene);await backup();if(!valid()||JSON.stringify(scene)!==stamp)throw Error('A cena mudou durante o backup. Revise antes de excluir.');
 const before=structuredClone(scene);for(const key of Object.keys(scene))delete scene[key];Object.assign(scene,next);
 try{if(!await save(scene))throw Error('Não foi possível salvar a exclusão.');}catch(error){for(const key of Object.keys(scene))delete scene[key];Object.assign(scene,before);throw error;}
 return next;
}

export async function createStudioRecovery(state,owner,{write=putMedia,read=getMedia,storage=localStorage,images=cinematicImages}={}){
 const blob=await exportWorkspace(state,true,images),hash=await sha256(blob),id='studio-recovery-'+crypto.randomUUID();await write(id,blob);const stored=await read(id);if(!stored||await sha256(stored)!==hash)throw Error('O backup da exclusão não pôde ser verificado.');const records=listStudioRecoveries(owner,storage);records.push({id,hash,at:new Date().toISOString()});storage.setItem('cris:studio-recovery:'+owner,JSON.stringify(records));
}
export function listStudioRecoveries(owner,storage=localStorage){const value=JSON.parse(storage.getItem('cris:studio-recovery:'+owner)||'null');return (Array.isArray(value)?value:value?[value]:[]).filter(r=>typeof r.id==='string'&&/^[a-f0-9]{64}$/.test(r.hash));}
export async function readStudioRecovery(owner,{read=getMedia,storage=localStorage,backupId}={}){const records=listStudioRecoveries(owner,storage),record=backupId?records.find(r=>r.id===backupId):records.at(-1);if(!record)throw Error('Nenhum backup de exclusão neste dispositivo.');const blob=await read(record.id);if(!blob||await sha256(blob)!==record.hash)throw Error('Backup de exclusão divergente.');return blob;}
export function reorderCinematic(scene,id,delta,save){const items=cinematicItems(scene),index=items.findIndex(i=>i.id===id),target=index+delta;if(index<0||target<0||target>=items.length)return false;const prior=scene.cinematic;const ordered=[...items];[ordered[index],ordered[target]]=[ordered[target],ordered[index]];scene.cinematic={...prior,items:ordered};try{if(!save(scene))throw Error('Não foi possível salvar a ordem.');}catch(error){scene.cinematic=prior;throw error;}return true;}
