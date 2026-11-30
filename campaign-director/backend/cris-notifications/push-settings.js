// Receives only the authenticated server-side user. Never trust a userId from the body.
import {validPushSubscription,allowedAppBase} from './notice-contract.js';
const checked=result=>{if(result.error)throw Error('Não foi possível consultar as preferências de notificações.');return result.data;};
export async function pushSettings(admin,user,body,now=new Date()){
 if(body.action==='device-status'){
  const subscription=validPushSubscription(body.subscription),base=allowedAppBase(body.appBase);
  const row=checked(await admin.from('cris_push_subscriptions').select('subscription,app_base').eq('user_id',user.id).eq('endpoint',subscription.endpoint).maybeSingle());
  return {registered:!!row&&row.app_base===base&&row.subscription?.keys?.auth===subscription.keys.auth&&row.subscription?.keys?.p256dh===subscription.keys.p256dh};
 }
 if(body.action==='push-preferences')return {preference:checked(await admin.from('cris_push_preferences').select('deferred_until,last_shown_at,completed_at,suppress_invites').eq('user_id',user.id).maybeSingle())};
 if(body.action==='push-preference-save'){
  const patch={user_id:user.id,updated_at:now.toISOString()};
  if(body.choice==='shown')patch.last_shown_at=now.toISOString();
  else if(body.choice==='later')patch.deferred_until=new Date(+now+7*86400000).toISOString();
  else if(body.choice==='never')patch.suppress_invites=true;
  else if(body.choice==='resume'){patch.suppress_invites=false;patch.deferred_until=null;patch.last_shown_at=null;}
  else if(body.choice==='completed'){
   const status=await pushSettings(admin,user,{...body,action:'device-status'},now);
   if(!status.registered)throw Error('Confirme a ativação deste aparelho primeiro.');
   patch.completed_at=now.toISOString();patch.deferred_until=null;
  }else throw Error('Preferência inválida.');
  return {preference:checked(await admin.from('cris_push_preferences').upsert(patch,{onConflict:'user_id',defaultToNull:false}).select('deferred_until,last_shown_at,completed_at,suppress_invites').single())};
 }
 return null;
}
