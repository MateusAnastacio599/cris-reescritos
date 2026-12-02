// Existing character_sheets contract: one row per account, JSONB + revision CAS.
export class SheetConflict extends Error{constructor(){super('A ficha mudou em outra aba ou dispositivo. Seu rascunho foi mantido. Recarregue a versão da nuvem antes de reconciliar.');this.name='SheetConflict';}}
export class SheetRepository{
 constructor({client,context}){Object.assign(this,{client,context});}
 capture(){const c={...this.context()};if(!c.userId||!c.campaignId)throw Error('Entre numa campanha para acessar sua ficha.');return c;}
 assert(c){const live=this.context();if(live.userId!==c.userId||live.campaignId!==c.campaignId)throw Error('A conta ou campanha mudou. Reabra a ficha.');}
 async load(){const ctx=this.capture(),c=await this.client();this.assert(ctx);const r=await c.from('character_sheets').select('payload,revision,campaign_id').eq('user_id',ctx.userId).maybeSingle();this.assert(ctx);if(r.error)throw r.error;if(r.data&&r.data.campaign_id!==ctx.campaignId)throw Error('Sua ficha está vinculada a outra campanha. Abra a campanha de origem.');return {...ctx,payload:r.data?.payload||null,revision:Number(r.data?.revision||0)};}
 async save(value,record){const ctx={userId:record.userId,campaignId:record.campaignId};this.assert(ctx);if(!ctx.userId||!ctx.campaignId||!Number.isSafeInteger(record.revision)||record.revision<0)throw Error('Revisão ou contexto de ficha inválido.');if(!value||typeof value!=='object'||Array.isArray(value)||JSON.stringify(value).length>3*1024*1024)throw Error('Payload de ficha inválido ou muito grande.');const payload=structuredClone(value),c=await this.client();this.assert(ctx);let query;
 if(record.revision===0)query=c.from('character_sheets').insert({user_id:ctx.userId,campaign_id:ctx.campaignId,payload,revision:1}).select('revision').single();
 else query=c.from('character_sheets').update({payload,revision:record.revision+1}).eq('user_id',ctx.userId).eq('campaign_id',ctx.campaignId).eq('revision',record.revision).select('revision').maybeSingle();
 const r=await query;this.assert(ctx);if(r.error){if(r.error.code==='23505')throw new SheetConflict();throw r.error;}if(!r.data)throw new SheetConflict();return {...ctx,payload,revision:Number(r.data.revision)};
 }
 async delete(record){const ctx={userId:record.userId,campaignId:record.campaignId};this.assert(ctx);if(!ctx.userId||!ctx.campaignId||!Number.isSafeInteger(record.revision)||record.revision<1)throw Error('Não há ficha salva para apagar.');const c=await this.client();this.assert(ctx);const r=await c.from('character_sheets').delete().eq('user_id',ctx.userId).eq('campaign_id',ctx.campaignId).eq('revision',record.revision).select('user_id').maybeSingle();this.assert(ctx);if(r.error)throw r.error;if(!r.data)throw new SheetConflict();return {...ctx,payload:null,revision:0};}

}
export class SheetDraftJournal{
 constructor(storage,context,{writer=crypto.randomUUID()}={}){this.storage=storage;this.prefix='cris:sheet-experience:v1:'+encodeURIComponent(context.userId)+':'+encodeURIComponent(context.campaignId)+':';this.key=this.prefix+writer;}
 read(){const rows=[];for(let i=0;i<this.storage.length;i++){const key=this.storage.key(i);if(!key?.startsWith(this.prefix))continue;try{const row=JSON.parse(this.storage.getItem(key));if(row?.version===1&&row.payload&&Number.isSafeInteger(row.revision))rows.push({...row,journalKey:key});}catch{}}return rows.sort((a,b)=>String(b.at).localeCompare(String(a.at)))[0]||null;}
 save(payload,revision,step){this.storage.setItem(this.key,JSON.stringify({version:1,revision,step,payload,at:new Date().toISOString()}));}
 backup(payload,revision){const key=this.prefix+'backup-'+crypto.randomUUID(),raw=JSON.stringify({version:1,kind:'deletion-backup',revision,step:0,payload,at:new Date().toISOString()});try{this.storage.setItem(key,raw);if(this.storage.getItem(key)!==raw)throw Error('unverified');}catch{throw Error('Não há espaço para verificar uma cópia de segurança. Exporte a ficha e libere espaço antes de apagar.');}return key;}
 clear(key=this.key){if(key.startsWith(this.prefix))this.storage.removeItem(key);}
}
