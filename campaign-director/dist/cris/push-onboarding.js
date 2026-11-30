// Account preferences never prove that this browser can receive push.
export function shouldOfferPush({device,preference,now=Date.now()}){
 if(device!=='inactive')return false;
 if(preference?.suppress_invites)return false;
 if(Date.parse(preference?.deferred_until)>now)return false;
 // Rate-limit invitations even if several pages/devices are opened in succession.
 if(now-Date.parse(preference?.last_shown_at)<86400000)return false;
 return true;
}
export async function inspectPushDevice({root,call,environment=globalThis}){
 const {navigator,Notification,PushManager}=environment;
 if(!environment.isSecureContext||!Notification||!PushManager||!navigator?.serviceWorker)return 'unsupported';
 if(Notification.permission==='denied')return 'blocked';
 if(Notification.permission!=='granted')return 'inactive';
 try{
  const registration=await navigator.serviceWorker.getRegistration(root.href);
  const subscription=await registration?.pushManager.getSubscription();
  if(!subscription||(subscription.expirationTime!=null&&subscription.expirationTime<=Date.now()))return 'inactive';
  const result=await call('device-status',{subscription:subscription.toJSON(),appBase:root.href});
  return result.registered===true?'active':'inactive';
 }catch{return 'unknown';}
}
// Logout detaches delivery for this account, without destroying a reusable native subscription.
// If the backend cannot detach, unsubscribe natively before allowing sign-out.
export async function detachPushDevice({root,call,environment=globalThis,removeNative=false}){
 const registration=await environment.navigator.serviceWorker?.getRegistration(root.href);
 const subscription=await registration?.pushManager.getSubscription();
 if(!subscription)return;
 try{await call('unsubscribe',{endpoint:subscription.endpoint});}
 catch(error){if(error.code==='PUSH_ACCOUNT_CHANGED')throw error;if(!await subscription.unsubscribe())throw error;return;}
 if(removeNative&&!await subscription.unsubscribe())throw Error('Não foi possível desativar este aparelho. Tente novamente.');
}
