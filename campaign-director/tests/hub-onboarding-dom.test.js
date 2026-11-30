import test from 'node:test';import assert from 'node:assert/strict';import {JSDOM} from 'jsdom';
import {mountNotifications} from '../integration-main/notifications.js';
const root='https://mateusanastacio599.github.io/cris-reescritos/';
const settle=async()=>{for(let i=0;i<12;i++)await Promise.resolve();};
async function withHub(run){
 const dom=new JSDOM('<div class="topbar"></div><main id="system"><div class="content"></div></main>',{url:root}),w=dom.window;
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;};
 const names=['window','document','navigator','Notification','PushManager','localStorage','location','isSecureContext'],saved=new Map(names.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 const prefs=new Map(),subscriptions=new Set(),calls=[];let user='alice',native=false,permission='default',offline=false,requests=0;
 const sub={endpoint:'https://fcm.googleapis.com/fcm/send/test',toJSON:()=>({endpoint:sub.endpoint,keys:{}}),unsubscribe:async()=>{native=false;return true;}};
 const reg={active:{state:'activated'},pushManager:{getSubscription:async()=>native?sub:null,subscribe:async()=>{native=true;return sub;}}};
 const nav={serviceWorker:{getRegistration:async()=>reg,register:async()=>reg}};
 const notification={get permission(){return permission;},requestPermission:async()=>{requests++;permission='granted';return permission;}};
 for(const [k,v] of Object.entries({window:w,document:w.document,navigator:nav,Notification:notification,PushManager:{},localStorage:w.localStorage,location:w.location,isSecureContext:true}))Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true});
 const client={functions:{async invoke(name,{body}){
  calls.push(body.action);if(offline)return {error:Error('Offline')};const p=prefs.get(user)||{};
  if(body.action==='push-preferences')return {data:{preference:p}};
  if(body.action==='push-preference-save'){
   if(body.choice==='shown')p.last_shown_at=new Date().toISOString();if(body.choice==='later')p.deferred_until=new Date(Date.now()+7*86400000).toISOString();if(body.choice==='never')p.suppress_invites=true;if(body.choice==='completed')p.completed_at=new Date().toISOString();prefs.set(user,p);return {data:{preference:p}};
  }
  if(body.action==='device-status')return {data:{registered:subscriptions.has(user)}};
  if(body.action==='subscribe'){subscriptions.add(user);return {data:{subscribed:true}};}
  if(body.action==='unsubscribe'){subscriptions.delete(user);return {data:{subscribed:false}};}
  if(body.action==='config')return {data:{publicKey:'BKzdAcS2-34ip1mot996AChTs50pdVrpWapT8PpathQPyEQAtdaTi59K8RPSxjRGX7_FgID_8yst79ILnB_cEjI'}};
  throw Error('Unexpected action');
 }},from(){const q={select:()=>q,eq:()=>q,order:()=>q,limit:async()=>({data:[]})};return q;},channel(){return {on(){return this;},subscribe(){return this;}};},removeChannel:async()=>{}};
 const mount=()=>mountNotifications({bridge:{campaignId:'test'},identity:{userId:user,isMaster:false},client});
 const state={w,prefs,calls,subscriptions,mount,setUser:v=>user=v,setNative:v=>native=v,setPermission:v=>permission=v,setOffline:v=>offline=v,get requests(){return requests;},get native(){return native;}};
 try{await run(state);}finally{await w.CRIS_NOTIFICATIONS?.beforeLogout();dom.window.close();for(const [k,d] of saved){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}}
}
test('actual notification UI persists Later, stays hidden on reentry and keeps another account independent',()=>withHub(async s=>{
 await s.mount();await settle();assert.ok(s.w.document.querySelector('.cris-notice-setup'));assert.equal(s.requests,0);
 s.w.document.querySelector('[data-later]').click();await settle();assert.ok(s.prefs.get('alice').deferred_until);assert.equal(s.w.document.querySelector('.cris-notice-setup'),null);
 await s.w.CRIS_NOTIFICATIONS.beforeLogout();await s.mount();await settle();assert.equal(s.w.document.querySelector('.cris-notice-setup'),null);
 await s.w.CRIS_NOTIFICATIONS.beforeLogout();s.setUser('bob');await s.mount();await settle();assert.ok(s.w.document.querySelector('.cris-notice-setup'));
}));
test('actual UI reconciles a valid device without local ownership marker and remains silent on denial/outage',()=>withHub(async s=>{
 s.setPermission('granted');s.setNative(true);s.subscriptions.add('alice');await s.mount();await settle();assert.equal(s.w.document.querySelector('.cris-notice-setup'),null);assert.ok(s.calls.includes('device-status'));assert.equal(s.requests,0);
 await s.w.CRIS_NOTIFICATIONS.beforeLogout();assert.equal(s.native,true);assert.equal(s.subscriptions.has('alice'),false);
 s.setPermission('denied');await s.mount();await settle();assert.equal(s.w.document.querySelector('.cris-notice-setup'),null);
 await s.w.CRIS_NOTIFICATIONS.beforeLogout();s.setPermission('granted');s.setOffline(true);await s.mount();await settle();assert.equal(s.w.document.querySelector('.cris-notice-setup'),null);s.setOffline(false);
}));
test('activation happens only on explicit click and records completed after backend save',()=>withHub(async s=>{
 await s.mount();await settle();assert.equal(s.requests,0);s.w.document.querySelector('[data-enable]').click();await settle();await settle();assert.equal(s.requests,1);assert.ok(s.subscriptions.has('alice'));assert.ok(s.prefs.get('alice').completed_at);assert.equal(s.w.document.querySelector('.cris-notice-setup'),null);
}));
