import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {inspectPushDevice,shouldOfferPush,detachPushDevice} from '../integration-main/push-onboarding.js';
import {pushSettings} from '../backend/cris-notifications/push-settings.js';
const root=new URL('https://mateusanastacio599.github.io/cris-reescritos/');
const subscription={endpoint:'https://fcm.googleapis.com/fcm/send/test',keys:{auth:'b'.repeat(22),p256dh:'a'.repeat(87)}};
function environment({permission='granted',sub=true}={}){
 const native={toJSON:()=>subscription,endpoint:subscription.endpoint,unsubscribe:async()=>true};
 return {isSecureContext:true,Notification:{permission,requestPermission:()=>{throw Error('Must never ask automatically');}},PushManager:{},navigator:{serviceWorker:{getRegistration:async()=>({pushManager:{getSubscription:async()=>sub?native:null}})}}};
}
test('push readiness requires permission, native subscription and backend match; owner marker is irrelevant',async()=>{
 for(const [permission,sub,registered,wanted] of [['granted',true,true,'active'],['granted',true,false,'inactive'],['granted',false,true,'inactive'],['default',true,true,'inactive'],['denied',true,true,'blocked']]){
  let calls=0;assert.equal(await inspectPushDevice({root,environment:environment({permission,sub}),call:async(action,body)=>{calls++;assert.equal(action,'device-status');assert.equal(body.subscription.endpoint,subscription.endpoint);return {registered};}}),wanted);assert.equal(calls,permission==='granted'&&sub?1:0);
 }
 assert.equal(await inspectPushDevice({root,environment:environment(),call:async()=>{throw Error('Offline');}}),'unknown');
 assert.equal(await inspectPushDevice({root,environment:{},call:()=>{throw Error();}}),'unsupported');
});
test('account deferral and opt-out survive reentry but never assert device activation',()=>{
 const now=Date.parse('2026-11-30T15:00Z');assert.equal(shouldOfferPush({device:'inactive',now}),true);
 for(const device of ['active','blocked','unsupported','unknown'])assert.equal(shouldOfferPush({device,now}),false);
 for(const preference of [{suppress_invites:true},{deferred_until:'2026-12-01T15:00Z'},{last_shown_at:'2026-11-30T14:00Z'}])assert.equal(shouldOfferPush({device:'inactive',preference,now}),false);
 assert.equal(shouldOfferPush({device:'inactive',preference:{completed_at:'2026-11-01T00:00Z',deferred_until:'2026-11-29T00:00Z'},now}),true);
});
test('logout detaches delivery retaining native registration; network failure revokes natively or blocks logout',async()=>{
 const env=environment();let unsubscribes=0;const sub=await(await env.navigator.serviceWorker.getRegistration()).pushManager.getSubscription();sub.unsubscribe=async()=>{unsubscribes++;return true;};
 await detachPushDevice({root,environment:env,call:async(action,body)=>{assert.equal(action,'unsubscribe');assert.equal(body.endpoint,subscription.endpoint);}});assert.equal(unsubscribes,0);
 await detachPushDevice({root,environment:env,call:async()=>{throw Error('Offline');}});assert.equal(unsubscribes,1);
 sub.unsubscribe=async()=>false;await assert.rejects(detachPushDevice({root,environment:env,call:async()=>{throw Error('Offline');}}),/Offline/);
});
function database(){
 const rows={cris_push_subscriptions:[],cris_push_preferences:[]},queries=[];
 return {rows,queries,from(table){const filters=[],query={select(){return this;},eq(k,v){filters.push([k,v]);return this;},upsert(patch){const row=rows[table].find(r=>r.user_id===patch.user_id);if(row)Object.assign(row,patch);else rows[table].push({...patch});filters.push(['user_id',patch.user_id]);return this;},async maybeSingle(){queries.push({table,filters});return {data:rows[table].find(r=>filters.every(([k,v])=>r[k]===v))||null};},single(){return this.maybeSingle();}};return query;}};
}
test('backend status returns a boolean for exact authenticated user/subscription, never foreign endpoints',async()=>{
 const db=database();db.rows.cris_push_subscriptions.push({user_id:'alice',subscription,endpoint:subscription.endpoint,app_base:root.href});
 assert.deepEqual(await pushSettings(db,{id:'bob'},{action:'device-status',subscription,appBase:root.href}),{registered:false});
 assert.deepEqual(await pushSettings(db,{id:'alice'},{action:'device-status',subscription,appBase:root.href}),{registered:true});
 assert.deepEqual(await pushSettings(db,{id:'alice'},{action:'device-status',subscription:{...subscription,keys:{...subscription.keys,auth:'c'.repeat(22)}},appBase:root.href}),{registered:false});
 for(const q of db.queries)assert.ok(q.filters.some(([k])=>k==='user_id'));
});
test('server owns preference identity/timestamps; partial writes preserve opt-out; completion needs backend match',async()=>{
 const db=database(),user={id:'alice'},now=new Date('2026-11-30T15:00Z');
 await pushSettings(db,user,{action:'push-preference-save',choice:'never',userId:'bob'},now);
 await pushSettings(db,user,{action:'push-preference-save',choice:'shown'},now);
 let p=(await pushSettings(db,user,{action:'push-preferences'})).preference;assert.equal(p.suppress_invites,true);assert.equal(p.last_shown_at,now.toISOString());
 await pushSettings(db,user,{action:'push-preference-save',choice:'later'},now);p=db.rows.cris_push_preferences[0];assert.equal(p.deferred_until,'2026-12-07T15:00:00.000Z');
 assert.equal((await pushSettings(db,{id:'bob'},{action:'push-preferences'})).preference,null);
 await assert.rejects(pushSettings(db,user,{action:'push-preference-save',choice:'completed',subscription,appBase:root.href}),/Confirme/);
 await assert.rejects(pushSettings(db,user,{action:'push-preference-save',choice:'anything'}),/inválida/);
 db.rows.cris_push_subscriptions.push({user_id:user.id,subscription,endpoint:subscription.endpoint,app_base:root.href});
 await pushSettings(db,user,{action:'push-preference-save',choice:'completed',subscription,appBase:root.href},now);assert.equal(p.completed_at,now.toISOString());assert.equal(p.suppress_invites,true);
});
test('direct hub menu preserves legacy anchor and mirrors; preference RLS grants read-only own data',()=>{
 const source=readFileSync(new URL('../integration-main/index.html',import.meta.url),'utf8');assert.match(source,/id="board-nav-action" href="quadro\/"/);assert.match(source,/id="quadro"/);
 for(const file of ['cris.js','notifications.js','push-device.js','push-onboarding.js'])assert.equal(readFileSync(new URL('../integration-main/'+file,import.meta.url),'utf8'),readFileSync(new URL('../dist/cris/'+file,import.meta.url),'utf8'));
 const sql=readFileSync(new URL('../schema/push-preferences.sql',import.meta.url),'utf8');assert.match(sql,/enable row level security/);assert.match(sql,/user_id=\(select auth.uid\(\)\)/);assert.ok(!/grant.*(?:insert|update|delete).*authenticated/i.test(sql));
});
test('a stale account tab cannot cancel the native subscription now used by another account',async()=>{
 const env=environment();let revoked=false;const sub=await(await env.navigator.serviceWorker.getRegistration()).pushManager.getSubscription();sub.unsubscribe=async()=>{revoked=true;return true;};
 await assert.rejects(detachPushDevice({root,environment:env,call:async()=>{throw Object.assign(Error('Account changed'),{code:'PUSH_ACCOUNT_CHANGED'});}}),/Account changed/);assert.equal(revoked,false);
});
