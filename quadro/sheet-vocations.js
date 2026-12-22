// B3: definitions and projections only. Authoritative associations/grants come
// from the guarded server protocol; no combat rolls or automatic PD spending.
export const VOCATION_PROTOCOL=2;
export const SPECIALIZED_VOCATIONS=[{
 id:'espadachim',version:'1.1',name:'Espadachim',status:'playtest',maxLevel:5,
 recommendedSkills:['Luta','Acrobacia','Percepção'],proficiencies:['katana'],
 milestones:[{id:'danca',characterLevel:1,abilityRefs:['danca','vorazes','guarda'],consumesTraining:false},{id:'controle',characterLevel:5,abilityRefs:['tecnica'],consumesTraining:false}],
 abilities:[
 {id:'danca',name:'Dança das Duas Lâminas',cost:'Sem ação ou PD',description:'Pode empunhar uma katana em cada mão, ignorando a exigência habitual de empunhadura para essa combinação. No início de cada rodada, escolha uma postura disponível. Ela permanece até o início da próxima rodada; alternar não consome ação nem PD.',requirements:{weapons:['katana','katana']}},
 {id:'vorazes',name:'Lâminas Vorazes · Postura Ofensiva',cost:'Sem PD',description:'Realize dois ataques independentes, um com cada katana, em uma única ação Atacar. Cada acerto causa RB + modificador de dano da respectiva katana. Ambos os testes de Luta diminuem um passo. Recebe +2 de dano de cada ataque direto que a acerte; não se aplica a efeitos ambientais, dano contínuo ou outras fontes.',effects:{attacks:2,damageDie:'RB',fightStepDelta:-1,incomingDirectAttackDamage:2}},
 {id:'guarda',name:'Guarda Cruzada · Postura Defensiva',cost:'Uma guarda por rodada',description:'Realize um ataque normal com RA + modificador da katana. Uma vez por rodada, antes da rolagem de um ataque que possa perceber, prepare sua guarda: sem oposição, a DT para acertá-la aumenta em +2 somente naquele ataque; em teste oposto de Luta, após rolar, pode repetir o dado correspondente à RB e manter o novo resultado. Os dois benefícios compartilham a mesma utilização. Não concede ação Defender-se adicional e não recebe as penalidades da postura Ofensiva.',effects:{damageDie:'RA',guardUsesPerRound:1,unopposedDT:2,opposedReroll:'RB',extraDefendAction:false}},
 {id:'tecnica',name:'Lâmina e Controle · Postura Técnica',cost:'2 PD · uma sequência por rodada',description:'Ao realizar a ação Atacar, pode gastar 2 PD e fazer uma manobra corpo a corpo válida com uma katana. Se funcionar, ataque imediatamente com a segunda katana o mesmo alvo; um acerto causa RB + modificador dessa arma. Se a manobra falhar, a sequência termina e os 2 PD são consumidos. Uma sequência por rodada. Fora dela, pode realizar um ataque normal com RA + modificador da katana.',effects:{pd:2,usesPerRound:1,requiresSuccessfulManeuver:true,damageDie:'RB',normalDamageDie:'RA'}}
 ]
}];
const deepFreeze=o=>{if(o&&typeof o==='object'){Object.values(o).forEach(deepFreeze);Object.freeze(o);}return o;};deepFreeze(SPECIALIZED_VOCATIONS);
export const vocationState=s=>s?.sheetExperience?.contracts?.vocation?.schema===2?s.sheetExperience.contracts.vocation:null;
export const specializedDefinition=s=>{const a=vocationState(s)?.active;return SPECIALIZED_VOCATIONS.find(d=>d.id===a?.definition?.id&&d.version===a?.definition?.version);};
export const isActiveAbility=a=>!(a.activation?.associationId&&a.activation.active===false);
export const activeAbilities=s=>(s.abilities||[]).filter(isActiveAbility);
export const managedAbility=a=>!!a.acquisition?.source?.associationId||!!a.activation?.associationId;
export function validateAssociation(v){
 if(v.schema!==2||!v.active||typeof v.active.id!=='string'||!v.active.id||!Array.isArray(v.active.milestones)||!Array.isArray(v.history)||!SPECIALIZED_VOCATIONS.some(d=>d.id===v.active.definition?.id&&d.version===v.active.definition?.version))throw Error('Vocação especializada incompatível. Os dados foram preservados.');
 if(!v.active.assignedAt||!Number.isInteger(v.active.assignedLevel)||!v.active.approvedBy||new Set(v.active.milestones).size!==v.active.milestones.length)throw Error('Associação de vocação inválida.');
 return v;
}
// Selection candidates are not authority: the GM must resolve each old grant.
export function replacementCandidates(s){
 const old=vocationState(s);if(old)return (s.abilities||[]).filter(a=>a.acquisition?.source?.associationId===old.active.id&&isActiveAbility(a)).map(a=>({id:a.id,name:a.name,independent:false,exclusive:true,needsReconciliation:false}));
 const parents=(s.abilities||[]).filter(a=>['vocation','explorer'].includes(a.vulcanSlot)),parentIds=new Set(parents.map(a=>a.id)),grantIds=new Set(parents.map(a=>a.grantedAbilityId));
 return (s.abilities||[]).filter(a=>['vocation','explorer'].includes(a.vulcanSlot)||a.acquisition?.nature==='vocation'||String(a.catalogId||'').startsWith('vocation-')||parentIds.has(a.acquisition?.source?.parent)||grantIds.has(a.id)).map(a=>{const independent=['training','reward','transcend'].includes(a.acquisition?.origin),exclusive=a.acquisition?.origin==='creation'&&(a.acquisition?.source?.reference==='vocation:'+s.sheetExperience.vocationId||grantIds.has(a.id));return {id:a.id,name:a.name,independent,exclusive,needsReconciliation:!independent&&!exclusive};});
}
export function protectedVocationProjection(s){return {version:s.sheetExperience?.version,state:vocationState(s),domain:s.sheetExperience?.contracts?.domains?.vocation,legacy:s.sheetExperience?.vocationId,abilities:(s.abilities||[]).filter(managedAbility),history:(s.sheetExperience?.progression||[]).filter(e=>String(e.kind).startsWith('vocation-'))};}
// Merge server additions into newer local notes/edits without overwriting them.
export function mergeVocationAuthority(local,server){
 if(!vocationState(server))return structuredClone(local);const out=structuredClone(local);out.sheetExperience.version=2;out.sheetExperience.contracts.vocation=structuredClone(vocationState(server));out.sheetExperience.contracts.domains.vocation=structuredClone(server.sheetExperience.contracts.domains.vocation);delete out.sheetExperience.vocationId;
 const managed=(server.abilities||[]).filter(managedAbility),ids=new Set(managed.map(a=>a.id));out.abilities=[...(out.abilities||[]).filter(a=>!managedAbility(a)&&!ids.has(a.id)),...structuredClone(managed)];
 const events=(server.sheetExperience.progression||[]).filter(e=>String(e.kind).startsWith('vocation-')),eventIds=new Set(events.map(e=>e.id));out.sheetExperience.progression=[...(out.sheetExperience.progression||[]).filter(e=>!String(e.kind).startsWith('vocation-')&&!eventIds.has(e.id)),...structuredClone(events)];return out;
}
export async function vocationCapability(bridge){try{const r=await bridge.vocationCapability?.();return r?.protocol===VOCATION_PROTOCOL&&r?.guard===true&&r?.rlsGuard===true?r:{protocol:0,guard:false,gmHint:!!r?.gm||!!bridge.identity?.isMaster,reason:r?.rlsGuard!==true?'b3-h':'b3'};}catch{let gmHint=!!bridge.identity?.isMaster;try{gmHint=gmHint||!!(await bridge.vocationRoleHint?.());}catch{}return {protocol:0,guard:false,reason:'rpc',gmHint};}}

export const requestedVocation=s=>SPECIALIZED_VOCATIONS.find(d=>d.id===s?.sheetExperience?.vocationRequest?.definition?.id&&d.version===s.sheetExperience.vocationRequest.definition.version);
export function proposeVocation(source,{id='espadachim',version='1.1',requestId,at}={}){const d=SPECIALIZED_VOCATIONS.find(d=>d.id===id&&d.version===version);if(!d||!requestId||!at)throw Error('Solicitação de vocação inválida.');const s=structuredClone(source);s.sheetExperience.vocationRequest={schema:1,id:requestId,definition:{id,version},requestedAt:at};if(s.sheetExperience.creation){s.sheetExperience.vocationId='';s.occupation=d.name+' · aguardando aprovação';}return s;}
