import {vocationState,VOCATION_PROTOCOL} from './sheet-vocations.js?v=512';
import {prepareProgressionWrite} from './sheet-contracts.js?v=515';
// Sheet identifiers must work in HTTP LAN previews as well as HTTPS/PWA.
// randomUUID is secure-context-only, whereas getRandomValues works in HTTP contexts.
// Never replace cryptographic randomness with Math.random.
export function makeSheetId(provider=globalThis.crypto){
 if(typeof provider?.randomUUID==='function')return provider.randomUUID();
 if(typeof provider?.getRandomValues!=='function')throw Error('Não foi possível gerar um identificador seguro. Abra a ficha em HTTPS ou localhost.');
 const bytes=new Uint8Array(16);provider.getRandomValues(bytes);
 bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
 const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
 return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
}
// Existing character_sheets contract: one row per account, JSONB + revision CAS.
export class SheetConflict extends Error{constructor(){super('A ficha mudou em outra aba ou dispositivo. Seu rascunho foi mantido. Recarregue a versão da nuvem antes de reconciliar.');this.name='SheetConflict';}}
export class SheetRepository{
 constructor({client,context}){Object.assign(this,{client,context});}
 capture(){const c={...this.context()};if(!c.userId||!c.campaignId)throw Error('Entre numa campanha para acessar sua ficha.');return c;}
 assert(c){const live=this.context();if(live.userId!==c.userId||live.campaignId!==c.campaignId)throw Error('A conta ou campanha mudou. Reabra a ficha.');}
 async load(){const ctx=this.capture(),c=await this.client();this.assert(ctx);const r=await c.from('character_sheets').select('payload,revision,campaign_id').eq('user_id',ctx.userId).maybeSingle();this.assert(ctx);if(r.error)throw r.error;if(r.data&&r.data.campaign_id!==ctx.campaignId)throw Error('Sua ficha está vinculada a outra campanha. Abra a campanha de origem.');return {...ctx,payload:r.data?.payload||null,revision:Number(r.data?.revision||0)};}
 async save(value,record){const ctx={userId:record.userId,campaignId:record.campaignId};this.assert(ctx);if(!ctx.userId||!ctx.campaignId||!Number.isSafeInteger(record.revision)||record.revision<0)throw Error('Revisão ou contexto de ficha inválido.');if(!value||typeof value!=='object'||Array.isArray(value)||JSON.stringify(value).length>3*1024*1024)throw Error('Payload de ficha inválido ou muito grande.');const payload=prepareProgressionWrite(value);if(payload.sheetExperience?.paranormalCatalog)payload.sheetExperience.paranormalWriteRevision=record.revision+1;if(JSON.stringify(payload).length>3*1024*1024)throw Error('Payload de ficha muito grande após preparar os contratos.');const c=await this.client();this.assert(ctx);if(vocationState(payload)){const r=await c.rpc('op2_save_specialized_sheet',{p_campaign_id:ctx.campaignId,p_user_id:ctx.userId,p_expected_revision:record.revision,p_payload:payload,p_protocol:VOCATION_PROTOCOL});this.assert(ctx);if(r.error){if(/REVISION_CONFLICT/.test(r.error.message||''))throw new SheetConflict();throw r.error;}if(!r.data?.payload||r.data.userId!==ctx.userId||r.data.campaignId!==ctx.campaignId)throw Error('Resposta de ficha inválida. Seus dados locais foram preservados.');return r.data;}let query;
 if(record.revision===0)query=c.from('character_sheets').insert({user_id:ctx.userId,campaign_id:ctx.campaignId,payload,revision:1}).select('revision').single();
 else query=c.from('character_sheets').update({payload,revision:record.revision+1}).eq('user_id',ctx.userId).eq('campaign_id',ctx.campaignId).eq('revision',record.revision).select('revision').maybeSingle();
 const r=await query;this.assert(ctx);if(r.error){if(r.error.code==='23505'||/UNAUTHORIZED_PARANORMAL_PROJECTION|new row violates row-level security policy/i.test(r.error.message||''))throw new SheetConflict();throw r.error;}if(!r.data)throw new SheetConflict();return {...ctx,payload,revision:Number(r.data.revision)};
 }
 async delete(record){if(record.payload?.sheetExperience?.paranormalCatalog)throw Error('Esta ficha possui aquisições paranormais protegidas. Exporte uma cópia; exclusão indisponível.');if(vocationState(record.payload))throw Error('Esta ficha possui histórico de vocação protegido. Exporte uma cópia; exclusão indisponível.');const ctx={userId:record.userId,campaignId:record.campaignId};this.assert(ctx);if(!ctx.userId||!ctx.campaignId||!Number.isSafeInteger(record.revision)||record.revision<1)throw Error('Não há ficha salva para apagar.');const c=await this.client();this.assert(ctx);const r=await c.from('character_sheets').delete().eq('user_id',ctx.userId).eq('campaign_id',ctx.campaignId).eq('revision',record.revision).select('user_id').maybeSingle();this.assert(ctx);if(r.error)throw r.error;if(!r.data)throw new SheetConflict();return {...ctx,payload:null,revision:0};}

}
export class SheetDraftJournal{
 constructor(storage,context,{writer=makeSheetId()}={}){this.storage=storage;this.prefix='cris:sheet-experience:v1:'+encodeURIComponent(context.userId)+':'+encodeURIComponent(context.campaignId)+':';this.key=this.prefix+writer;}
 read(){const rows=[];for(let i=0;i<this.storage.length;i++){const key=this.storage.key(i);if(!key?.startsWith(this.prefix))continue;try{const row=JSON.parse(this.storage.getItem(key));if(row?.version===1&&row.payload&&Number.isSafeInteger(row.revision))rows.push({...row,journalKey:key});}catch{}}return rows.sort((a,b)=>String(b.at).localeCompare(String(a.at)))[0]||null;}
 save(payload,revision,step){this.storage.setItem(this.key,JSON.stringify({version:1,revision,step,payload,at:new Date().toISOString()}));}
 backup(payload,revision){const key=this.prefix+'backup-'+makeSheetId(),raw=JSON.stringify({version:1,kind:'deletion-backup',revision,step:0,payload,at:new Date().toISOString()});try{this.storage.setItem(key,raw);if(this.storage.getItem(key)!==raw)throw Error('unverified');}catch{throw Error('Não há espaço para verificar uma cópia de segurança. Exporte a ficha e libere espaço antes de apagar.');}return key;}
 clear(key=this.key){if(key.startsWith(this.prefix))this.storage.removeItem(key);}
}
