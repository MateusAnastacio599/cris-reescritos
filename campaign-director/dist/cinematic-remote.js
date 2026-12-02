import {sessionTestItem} from './cinematic-session-test.js?v=sessionreliability01';
import {CinematicPlaybackProbe,participantDetails} from './cinematic-playback-probe.js?v=liveperformance01';
import {CinematicPrewarm} from './cinematic-prewarm.js?v=liveperformance02';
import {CINEMATIC_BUILD,cinematicEnvironment,safeEnvironment,safeBuild,cinematicFailure,safeErrorType} from './cinematic-compat.js?v=sessionreliability01';
export const CINEMATIC_REMOTE_BUILD='directorcinematic02';
import {isCinematic,cinematicMediaIds,CINEMATIC_COMPOSITION_BYTES,cinematicTotal} from './cinematic-model.js?v=directorcinematic02';
import {sceneSpan} from './cinematic-timing.js?v=directorcinematic02';
import {imageKey,validateCompositionMedia} from './cinematic-media.js?v=directorcinematic02-webm01';
const key=v=>typeof v==='string'&&/^[\w-]{1,128}$/.test(v);
const statuses=new Set(['preparando','aguardando','pronto','fullscreen','lento','bloqueado','conectado','recebendo','carregando','apresentando','falhou','encerrando','encerrado']);
const mime=new Set(['image/png','image/jpeg','image/webp','video/webm']);
const bytes64=bytes=>btoa(String.fromCharCode(...bytes));
const from64=text=>{const binary=atob(text),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);return bytes;};
export const publicCinematic=item=>({...structuredClone(item),...(item.layers?{layers:item.layers.filter(l=>l.visible).map(l=>structuredClone(l))}:{})});
export const hostChallenge=(nonce,campaign,room,session)=>JSON.stringify({nonce,campaign,room,session});
export async function createHostProof(register,room){
 const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']);
 const publicKey=await crypto.subtle.exportKey('jwk',pair.publicKey);await register(room,publicKey);
 return async text=>bytes64(new Uint8Array(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},pair.privateKey,new TextEncoder().encode(text))));
}
export async function verifyHostProof(publicKey,text,signature){
 if(!publicKey||publicKey.kty!=='EC'||publicKey.crv!=='P-256'||publicKey.d||typeof signature!=='string'||signature.length>256)return false;
 try{const imported=await crypto.subtle.importKey('jwk',publicKey,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);return await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},imported,from64(signature),new TextEncoder().encode(text));}catch{return false;}
}
export function validateManifest(message){
 if(!key(message.sid)||!Number.isSafeInteger(message.revision)||message.revision<1||!isCinematic(message.item)||!Array.isArray(message.assets)||!Number.isFinite(message.startedAt))return false;
 const ids=cinematicMediaIds(message.item);
 return ids.length===message.assets.length&&new Set(message.assets.map(a=>a.id)).size===ids.length&&message.assets.every(a=>ids.includes(a.id)&&mime.has(a.type)&&Number.isInteger(a.size)&&a.size>0&&a.size<=(a.type==='video/webm'?8:12)*1024*1024)&&message.assets.reduce((sum,a)=>sum+a.size,0)<=CINEMATIC_COMPOSITION_BYTES&&!(message.item.layers||[]).some(l=>!l.visible);
}
export const CINEMATIC_PREROLL_MS=1800;
export const CINEMATIC_NOTICE_MS=1500;
export class RemoteCinematics{
 constructor({Wire,frame,bridge,changed=()=>{},now=Date.now,presentation=null,mediaCache=null,lead=CINEMATIC_PREROLL_MS,notice=CINEMATIC_NOTICE_MS,prepareTimeout=20000}){
  Object.assign(this,{Wire,frame,bridge,changed,now,presentation,mediaCache,lead,notice,prepareTimeout});this.peers=new Map();this.cache=new Map();this.revision=0;this.watermark=0;this.generation=0;
  this.events=[];this.departed=new Map();this.hostFailure=null;this.prewarm=new CinematicPrewarm(this,{project:publicCinematic,validate:validateManifest});
  this.lease=setInterval(()=>{for(const p of this.peers.values())if(p.live.role==='client'&&p.verified&&!p.closed&&this.now()-(p.clockSampleAt||0)>10000)this.control(p,'clock',{sent:this.now()});if(this.pending&&this.now()-this.pending.lastSeen>45000)void this.endClient('expired',true);},5000);
 }
 trace(peer,phase,code=''){if(peer)peer.phase=phase;this.events.push({at:this.now(),phase,...(code?{code}:{})});if(this.events.length>80)this.events.shift();}
 diagnostics(){return {build:CINEMATIC_BUILD,prewarm:this.prewarm.diagnostics(),reentryCache:this.mediaCache?{available:this.mediaCache.available,restoredBytes:this.mediaCache.restoredBytes}:null,environment:cinematicEnvironment(),hostReady:!!this.sign,hostFailure:this.hostFailure,active:!!this.active,coordination:this.active?{phase:this.active.phase,startAt:this.active.startAt||null,local:this.active.metrics,canProceed:!!this.active.canProceed}:this.lastCoordination||null,peers:[...this.peers.values()].map(p=>({id:p.connection._identity||p.connection.peer||'unknown',phase:p.phase,failurePhase:p.failurePhase||null,errorType:p.errorType||null,build:safeBuild(p.connection._cinematicBuild),environment:p.environment||null,status:p.status,code:p.code||null,verified:p.verified,boardSynced:!!p.connection._syncReady,metrics:p.metrics||{},frameEvidence:p.frameEvidence||'unmeasured',visualConfirmed:!!p.visualConfirmed,reconnections:p.reconnections||0,retries:p.retries||0,version:p.connection._cinematicVersion||1})),disconnected:[...this.departed.values()],events:this.events.slice()};}
 notify(){const rows=[...this.peers.values()].map(p=>({id:p.connection._identity||p.connection.peer,name:String(p.connection._name||'Jogador').slice(0,80),status:p.status,label:({conectado:'Conectado',preparando:'Preparando apresentação',aguardando:'Aguardando preparo do jogador',pronto:'Decodificação pronta · aguardando início',fullscreen:'Preparando tela',lento:'Demorando · mestre pode prosseguir',bloqueado:'Reprodução bloqueada · aguardando recuperação',recebendo:'Recebendo mídia',carregando:'Preparando decodificação',apresentando:'Apresentando',falhou:p.code==='legacy-client'?'Atualização necessária':'Falhou',encerrando:'Encerrando',encerrado:'Encerrado'})[p.status]+(p.status==='apresentando'&&(p.metrics?.videoFallbacks||p.metrics?.videoErrors)?' · WebM com fallback/erro':'')+(p.visualConfirmed?' · imagem confirmada pelo jogador':''),error:p.error||'',code:p.code||null,metrics:this.safeMetrics(p.metrics),details:participantDetails(p),canRetry:this.canRetry(p),sessionTest:!!this.active?.test,prewarm:this.prewarm.states.get(p)?.status||null}));for(const [id,name]of this.active?.expected||[])if(!rows.some(p=>p.id===id))rows.push({id,name,status:'falhou',code:'receiver-disconnected',label:'Desconectado',metrics:{}});this.changed(rows);this.checkCompletion();this.maybeStart();this.prewarm.kick();}
 state(peer,status,error=''){if(peer.status===status&&peer.error===error)return;peer.status=status;peer.error=error;this.notify();}
 fail(peer,code,text=cinematicFailure(code),error){clearTimeout(peer.timeout);peer.errorType=error?safeErrorType(error):null;peer.failurePhase=peer.phase;peer.code=code;this.trace(peer,'failed',code);this.state(peer,'falhou',text);if(peer.live.role==='client')this.control(peer,'failure',{code,phase:peer.failurePhase,errorType:peer.errorType,environment:cinematicEnvironment(),sid:this.pending?.sid||null});}
 refresh(){for(const peer of this.peers.values())if(peer.live.role==='host'&&peer.verified&&this.active&&!peer.run&&peer.offered!==this.active.sid&&peer.connection._syncReady!==false)void this.offer(peer,this.active);}
 waitForCompletion(){
  if(!this.operation&&!this.active)return Promise.resolve();
  return new Promise(resolve=>{this.completion??=new Set();const entry={resolve};this.completion.add(entry);this.checkCompletion();});
 }
 checkCompletion(){
  if(this.operation)return;
  const waiting=!!this.active&&[...this.peers.values()].some(p=>p.live.role==='host'&&(p.run===this.active||p.expected===this.active.sid)&&!['encerrado','falhou'].includes(p.status));
  if(waiting)return;
  for(const entry of this.completion||[])entry.resolve();this.completion?.clear();
 }
 async prepareHost(room){
  this.prewarm.cancel();this.stop(true);this.sign=null;const generation=this.hostGeneration=(this.hostGeneration||0)+1;
  try{const sign=await createHostProof((r,jwk)=>this.bridge.registerLiveHost(r,jwk),room);if(this.hostGeneration!==generation)return;this.sign=sign;this.hostError='';this.hostFailure=null;this.trace(null,'host-key-registered');this.notify();return true;}
  catch(error){if(this.hostGeneration!==generation)return false;this.sign=null;const cause=/^(?:42501|PGRST\d+)$/.test(error?.code||'')?error.code:'host-registration-failed';this.hostFailure={phase:'host-key-registration',code:cause};this.trace(null,'host-key-registration',cause);this.hostError='Cinematics indisponíveis: não foi possível validar o mestre nesta campanha. Confira o acesso e reabra a mesa.';this.notify();return false;}
 }
 control(peer,kind,fields={}){
  if(peer.closed||!peer.connection.open||!peer.connection._session)return;
  try{const packet={...fields,cinematic:1,kind,campaign:peer.live.campaign,room:peer.live.code,session:peer.connection._session};if(JSON.stringify(packet).length>32768){this.fail(peer,'manifest-too-large','A apresentação excede o limite de instruções. Simplifique a composição.');return false;}peer.connection.send(packet);return true;}catch{this.state(peer,'falhou','A conexão foi interrompida.');}
 }
 bind(connection,live){
  const identity=connection._identity||connection.peer,previous=this.departed.get(identity);this.departed.delete(identity);
  const peer={connection,live,status:'conectado',phase:'connected',verified:false,closed:false,reconnections:previous?(previous.reconnections||0)+1:0};this.peers.set(connection,peer);this.notify();
  if(connection._legacy||connection._cinematicVersion!==undefined&&connection._cinematicVersion<4){peer.incompatible=true;this.fail(peer,'legacy-client','Este cliente precisa atualizar o CRIS para receber Cinematics.');return;}
  if(live.role==='client'&&!globalThis.crypto?.subtle){this.fail(peer,'crypto-unavailable');return;}
  if(live.role==='client'){this.watermark=0;peer.nonce=crypto.randomUUID();this.control(peer,'challenge',{nonce:peer.nonce});peer.proofTimer=setTimeout(()=>{if(!peer.verified)this.fail(peer,'host-proof-timeout','O mestre não confirmou a apresentação. Atualize os dois aparelhos e reabra a mesa.');},15000);}
 }
 packet(packet,connection){
  const peer=this.peers.get(connection);if(!peer)return false;if(peer.incompatible)return packet?.lane==='cinematic'||packet?.cinematic===1;
  if(packet?.lane==='cinematic'){
   if(peer.verified&&peer.wire)peer.wire.handle(packet);return true;
  }
  if(packet?.cinematic!==1)return false;
  if(peer.closed||packet.session!==connection._session||packet.campaign!==peer.live.campaign||packet.room!==peer.live.code||JSON.stringify(packet).length>32768)return true;
  void this.handle(peer,packet).catch(error=>{if(error?.name==='AbortError'||peer.closed)return;this.fail(peer,'presentation-failed','Não foi possível carregar a apresentação. Consulte o diagnóstico da mesa.');if(this.pending?.peer===peer)void this.endClient('failed',true);});return true;
 }
 async handle(peer,m){
  if(await this.prewarm.handle(peer,m))return;
  const host=peer.live.role==='host';
  if(host){
   if(m.kind==='clock'&&Number.isFinite(m.sent)){this.control(peer,'clock-result',{sent:m.sent,hostNow:this.now()});return;}
   if(m.kind==='clock-sample'&&Number.isFinite(m.rtt)&&m.rtt>=0&&m.rtt<=5000){peer.rttJitter=Math.abs((peer.rtt??m.rtt)-m.rtt);peer.rtt=m.rtt;peer.clockSampleAt=this.now();return;}
   if(m.kind==='failure'){if(m.sid&&m.sid!==(peer.attemptSid||peer.expected))return;const code=/^[a-z-]{1,64}$/.test(m.code||'')?m.code:'client-failed';this.fail(peer,code,cinematicFailure(code),m.errorType?{name:m.errorType}:null);peer.environment=safeEnvironment(m.environment)||peer.environment;if(/^[a-z-]{1,64}$/.test(m.phase||''))peer.failurePhase=m.phase;return;}
   if(m.kind==='challenge'&&key(m.nonce)){
    if(!this.sign){this.control(peer,'unavailable');this.state(peer,'falhou',this.hostError||'Reabra o compartilhamento.');return;}
    this.trace(peer,'host-proof-signing');const signature=await this.sign(hostChallenge(m.nonce,m.campaign,m.room,m.session));
    this.trace(peer,'host-proof-sent');this.control(peer,'proof',{nonce:m.nonce,signature,hostNow:this.now()});return;
   }
   if(m.kind==='verified'){peer.environment=safeEnvironment(m.environment);peer.verified=true;this.trace(peer,'host-proof-confirmed');this.refresh();return;}
   if(m.kind==='need'&&peer.run&&(peer.attemptSid||peer.run.sid)===m.sid&&Array.isArray(m.ids)&&m.ids.length<=27&&new Set(m.ids).size===m.ids.length&&m.ids.every(id=>peer.run.assets.some(a=>a.id===id))){
    if(peer.sending)return;peer.sending=true;this.trace(peer,'media-requested');this.state(peer,'recebendo');void this.transfer(peer,peer.run,m.ids);return;
   }
   if(m.kind==='ready'&&peer.run&&(peer.attemptSid||peer.run.sid)===m.sid&&peer.transferred&&!peer.ready){peer.ready=true;peer.metrics={...peer.metrics,...this.safeMetrics(m.metrics),readyAt:this.now()};this.trace(peer,'receiver-ready');this.state(peer,'pronto');if(peer.run.startAt)this.playPeer(peer,peer.run);else this.maybeStart();return;}
   if(m.kind==='state'&&(!peer.expected||(peer.attemptSid||peer.expected)===m.sid)&&(peer.run&&(peer.attemptSid||peer.run.sid)===m.sid||!peer.run&&peer.ending===m.sid)&&statuses.has(m.status)){
    if(m.status==='encerrado'){peer.ending=null;if(peer.run){peer.run.completed??=new Set();peer.run.completed.add(peer.connection._identity||peer.connection.peer||peer.connection);}}if(m.status==='falhou'){peer.run=null;peer.wire?.close();}peer.metrics={...peer.metrics,...this.safeMetrics(m.metrics)};if(m.evidence==='video-compositor')peer.frameEvidence=m.evidence;if(peer.run?.test&&m.visualConfirmed===true)peer.visualConfirmed=true;if(m.status!=='falhou')this.trace(peer,'participant-'+m.status);this.state(peer,m.status,m.status==='falhou'?cinematicFailure(peer.code):'');if(['apresentando','falhou','encerrando','encerrado'].includes(m.status))clearTimeout(peer.timeout);if(m.status==='apresentando'){if(!peer.run)return;if(Number.isFinite(m.actualAt)&&Math.abs(m.actualAt-peer.run.startAt)<3600000)peer.metrics.playerStartSkewMs=m.actualAt-peer.run.startAt;peer.run.started??=new Map();if(!peer.run.started.has(peer.connection._identity||peer.connection.peer||peer.connection))peer.run.started.set(peer.connection._identity||peer.connection.peer||peer.connection,peer.run.startAt);}this.notify();return;
   }
   // Incoming client start/stop/media commands never reach the player or other peers.
   return;
  }
  if(m.kind==='clock-result'&&Number.isFinite(m.sent)&&Number.isFinite(m.hostNow)){const rtt=this.now()-m.sent;if(rtt>=0&&rtt<=5000){peer.clockOffset=this.now()-rtt/2-m.hostNow;peer.rtt=rtt;peer.clockSampleAt=this.now();this.control(peer,'clock-sample',{rtt});}return;}
  if(m.kind==='unavailable'){this.state(peer,'falhou','O mestre precisa reabrir o compartilhamento para habilitar Cinematics.');return;}
  if(m.kind==='proof'&&m.nonce===peer.nonce&&!peer.verified){
   this.trace(peer,'host-key-reading');let publicKey;try{publicKey=await this.bridge.liveHostKey(peer.live.code);}catch{this.fail(peer,'host-key-unavailable','Não foi possível validar a chave da mesa. Peça ao mestre para reabrir o compartilhamento.');return;}
   const valid=await verifyHostProof(publicKey,hostChallenge(peer.nonce,m.campaign,m.room,m.session),m.signature);
   if(peer.closed)return;
   if(!valid){this.fail(peer,'host-proof-invalid','A identidade do mestre não foi confirmada. Reabra a mesa e tente novamente.');return;}
   peer.verified=true;this.trace(peer,'host-proof-verified');peer.clockOffset=Number.isFinite(m.hostNow)?this.now()-m.hostNow:0;clearTimeout(peer.proofTimer);this.control(peer,'verified',{environment:cinematicEnvironment()});this.control(peer,'clock',{sent:this.now()});this.state(peer,'conectado');return;
  }
  if(!peer.verified)return;
  if(m.kind==='prepare'){
   if(m.revision<=this.watermark)return;if(!validateManifest(m)){this.fail(peer,'manifest-invalid');return;}const reusedPrepared=await this.prewarm.promote(m);peer.code=null;peer.failurePhase=null;peer.errorType=null;
   this.pending?.controller?.abort();await this.presentation?.end();if(peer.closed||m.revision<=this.watermark)return;
   this.trace(peer,'manifest-received');this.watermark=m.revision;const generation=++this.generation;
   if(!reusedPrepared)await this.frame.clear({immediate:true});if(peer.closed||generation!==this.generation)return;
   this.pending={...m,peer,reusedPrepared,lastSeen:this.now(),generation,controller:new AbortController()};
   this.pending.metrics={commandMs:Math.max(0,this.now()-(peer.clockOffset||0)-(m.offeredAt||this.now())),bytes:0,integrityMs:0};this.pending.receivedAt=this.now();
   this.trace(peer,'receiver-setup');try{await this.presentation?.begin({frame:this.frame,signal:this.pending.controller.signal});}catch(error){if(error?.name==='AbortError')return;this.fail(peer,'receiver-setup-failed',cinematicFailure('receiver-setup-failed'),error);await this.endClient('failed',true);return;}if(peer.closed||generation!==this.generation)return;clearTimeout(this.cacheTimer);
   if(reusedPrepared&&this.frame.element&&this.frame.mount)this.frame.mount.append(this.frame.element);
   this.makeWire(peer,m.sid);this.evict(m.assets);
   const cacheBegin=this.now(),pending=this.pending;await this.restoreMedia(m.assets);if(peer.closed||generation!==this.generation||this.pending!==pending)return;pending.metrics.cacheMs=this.now()-cacheBegin;
   for(const a of m.assets){const cached=this.cache.get(a.id);if(cached&&(cached.type!==a.type||cached.size!==a.size))this.cache.delete(a.id);}
   const ids=m.assets.filter(a=>!this.cache.has(a.id)).map(a=>a.id);
   this.pending.metrics.reusedBytes=m.assets.filter(a=>this.cache.has(a.id)).reduce((n,a)=>n+a.size,0);this.state(peer,'recebendo');this.control(peer,'need',{sid:m.sid,ids});return;
  }
  if(m.kind==='stop'&&Number.isSafeInteger(m.revision)&&m.revision>=this.watermark){
   this.watermark=m.revision;await this.endClient('manual',m.immediate===true);return;
  }
  if(!this.pending||this.pending.sid!==m.sid)return;
  if(m.kind==='heartbeat'){this.pending.lastSeen=this.now();return;}
  if(m.kind==='media-complete'){await this.prepareClient(this.pending);return;}
  if(m.kind==='play'&&this.pending.prepared&&Number.isFinite(m.startAt)){this.pending.startAt=m.startAt;await this.playClient(this.pending);}else if(m.kind==='play')this.trace(peer,'play-before-ready','protocol-order');
 }
 evict(assets){const allowed=new Set(assets.map(a=>a.id));let count=new Set([...this.cache.keys(),...assets.map(a=>a.id)]).size;let budget=assets.reduce((n,a)=>n+a.size,0)+[...this.cache].filter(([id])=>!allowed.has(id)).reduce((n,[,b])=>n+b.size,0);for(const [id,blob] of this.cache)if(!allowed.has(id)&&(budget>CINEMATIC_COMPOSITION_BYTES||count>64)){this.cache.delete(id);budget-=blob.size;count--;}}
 async restoreMedia(assets,valid=()=>true){if(!this.mediaCache)return;const generation=this.generation,rows=await this.mediaCache.load(assets.filter(a=>!this.cache.has(a.id)));if(this.closed||generation!==this.generation||!valid())return;for(const [id,blob]of rows)this.cache.set(id,blob);}
 makeWire(peer,sid){
  peer.wire?.close();peer.sending=false;peer.wireSid=sid;
  const connection={get open(){return peer.connection.open&&!peer.closed;},send:packet=>peer.connection.send({...packet,lane:'cinematic'})};
  const wire=peer.wire=new this.Wire({connection,sendWindow:4,beforeChunk:message=>message.t==='cinematic-prewarm-asset'?this.prewarm.beforeChunk(peer):undefined,scope:peer.live.campaign+':'+peer.live.code+':cinematic',session:peer.connection._session+':'+sid,
   receive:message=>message.t==='cinematic-prewarm-asset'?this.prewarm.receive(peer,message):this.receiveAsset(peer,message),fail:error=>{if(this.prewarm.background(peer,wire)){this.prewarm.failed(peer);return;}if(!peer.closed){const code=/integridade|hash|fragmento|divergente|formato/i.test(error?.message||'')?'media-integrity-failed':/esgotado|timeout|prazo/i.test(error?.message||'')?'media-transfer-timeout':'media-transfer-failed';this.fail(peer,code,cinematicFailure(code));if(peer.live.role==='client')void this.endClient('failed',true);}}});
 }
 async present(item,asset,{prepareLocal=async()=>true,startLocal=async()=>true,countdownLocal=()=>{},sessionTest=false}={}){
  const expectedWarm=this.prewarm.target&&JSON.stringify(this.prewarm.target.item)===JSON.stringify(publicCinematic(item))?new Map(this.prewarm.expected||[]):new Map();
  this.prewarm.cancel({retainPrepared:true});this.stop(true);const revision=++this.revision,operation={revision,cueAt:this.now()};this.operation=operation;
  try{
   if(!isCinematic(item))throw Error('Apresentação inválida');
   const projected=publicCinematic(item),source=asset instanceof Blob?{[item.imageId]:asset}:asset;
   const media=Object.fromEntries(cinematicMediaIds(projected).map(id=>[id,source[id]]));
   await validateCompositionMedia(projected,media);if(this.operation!==operation)return;
   const run=this.active={sid:crypto.randomUUID(),revision,item:projected,media,assets:Object.entries(media).map(([id,b])=>({id,type:b.type,size:b.size})),offeredAt:this.now(),startedAt:this.now(),completed:new Set(),started:new Map(),expected:new Map([...expectedWarm,...[...this.peers.values()].filter(p=>p.live.role==='host'&&!p.closed&&!p.connection._obs&&!p.connection._kick).map(p=>[p.connection._identity||p.connection.peer,p.connection._name||'Jogador'])]),cueAt:operation.cueAt,test:sessionTest,phase:'preparando',metrics:{},startLocal,countdownLocal,localReady:false};
   run.begun=new Promise(resolve=>run.resolve=resolve);
   for(const peer of this.peers.values())if(peer.live.role==='host'){
    peer.ready=false;peer.expected=run.sid;
    if(peer.verified&&peer.connection._syncReady!==false)void this.offer(peer,run);else if(peer.verified)this.state(peer,'preparando','Aguardando sincronização do quadro.');else if(!peer.incompatible&&peer.status!=='falhou')this.state(peer,'aguardando');else if(peer.incompatible)this.state(peer,'falhou','Atualize o CRIS do jogador para receber a apresentação.');
   }
   this.operation=null;this.checkCompletion();
   run.timeout=setTimeout(()=>{if(this.active===run&&!run.startAt){run.canProceed=true;run.phase='aguardando';for(const peer of this.peers.values())if(peer.expected===run.sid&&!peer.ready&&!['falhou','encerrado'].includes(peer.status))peer.status='lento';this.notify();}},this.prepareTimeout);
   void (async()=>{try{const begin=this.now();const ready=await prepareLocal();if(this.active!==run)return;if(!ready)throw Error('Local prepare failed');run.metrics.prepareMs=this.now()-begin;run.localReady=true;this.maybeStart();}catch{if(this.active===run){run.phase='falhou';run.resolve(false);this.stop(true);this.hostError='Não foi possível preparar a apresentação local.';this.notify();}}})();
   this.heartbeat=setInterval(()=>{for(const peer of this.peers.values())if(peer.run===run)this.control(peer,'heartbeat',{sid:peer.attemptSid||run.sid});},4000);return run;
  }catch{if(this.operation===operation){this.operation=null;this.checkCompletion();for(const peer of this.peers.values())this.state(peer,'falhou','A composição não pôde ser preparada para transmissão.');}}
 }
 safeMetrics(value){const result={};for(const key of ['cueToReadyMs','cueToPlayerMs','cueToVideoFrameMs','cacheMs','validationMs','preparedReuse','plannedPrerollMs','commandMs','bytes','decodeBase64Ms','integrityMs','transferMs','receiveMs','prepareMs','decodeReadyMs','playerStartMs','observedVideoFrameMs','bufferingEvents','bufferingMs','videoErrors','visualConfirmationMs','readyToPlayMs','imageMs','videoMs','videoFallbacks','reusedBytes'])if(Number.isFinite(value?.[key])&&value[key]>=0&&value[key]<=1e9)result[key]=Math.round(value[key]*100)/100;return result;}
 maybeStart(){
  const run=this.active;if(!run||run.startAt||!run.localReady)return;
  const peers=[...this.peers.values()].filter(p=>p.live.role==='host'&&p.expected===run.sid);
  if(!run.proceed&&peers.some(p=>!p.ready&&!['falhou','encerrado'].includes(p.status)))return;
  const rtt=Math.max(0,...peers.map(p=>p.rtt||0)),adaptive=peers.length>0&&peers.every(p=>p.ready&&p.connection._cinematicPerformance===1&&this.now()-p.clockSampleAt<30000);const delay=Math.max(this.notice,adaptive?Math.min(1800,Math.max(250,rtt*2+Math.max(...peers.map(p=>p.rttJitter||0))*2+100)):Math.max(this.lead,Math.min(2000,rtt*1.5+100)));run.metrics.plannedPrerollMs=delay;run.startAt=this.now()+delay;run.startedAt=run.startAt;run.phase='avisando';run.canProceed=false;clearTimeout(run.timeout);
  for(const peer of peers)if(peer.ready)this.playPeer(peer,run);
  run.countdownLocal(Math.max(0,run.startAt-this.now()));this.notify();run.startTimer=setTimeout(async()=>{
   if(this.active!==run)return;
   run.phase='iniciando';this.notify();
   try{const shown=await run.startLocal(Math.max(0,(this.now()-run.startAt)/1000));if(this.active!==run)return;if(!shown)throw Error('Local play failed');run.metrics.startSkewMs=this.now()-run.startAt;run.metrics.cueToStartMs=this.now()-run.cueAt;run.phase='apresentando';run.resolve(true);this.notify();}catch{if(this.active===run){run.phase='falhou';run.resolve(false);this.hostError='Não foi possível iniciar a apresentação local.';this.stop(true);this.notify();}}
  },Math.max(0,run.startAt-this.now()));
 }
 proceed(){const run=this.active;if(!run?.canProceed||!run.localReady)return false;run.proceed=true;this.maybeStart();return true;}
 playPeer(peer,run){if(peer.playSent||!run.startAt)return;peer.playSent=true;this.control(peer,'play',{sid:peer.attemptSid||run.sid,startAt:run.startAt});}
 waitStart(pending,delay){return new Promise((resolve,reject)=>{const signal=pending.controller?.signal,abort=()=>{clearTimeout(timer);reject(new DOMException('Cancelado','AbortError'));},timer=setTimeout(()=>{signal?.removeEventListener('abort',abort);resolve();},delay);if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});});}
 async offer(peer,run,{retry=false}={}){
  if(peer.closed||this.active!==run)return;run.expected?.set(peer.connection._identity||peer.connection.peer,peer.connection._name||'Jogador');const identity=peer.connection._identity||peer.connection.peer||peer.connection;if(run.completed?.has(identity)){this.state(peer,'encerrado');return;}peer.code=null;peer.failurePhase=null;peer.errorType=null;peer.transferred=false;peer.playSent=false;peer.ready=false;peer.expected=run.sid;peer.frameEvidence='unmeasured';peer.visualConfirmed=false;peer.attemptSid=retry?crypto.randomUUID():run.sid;const attemptSid=peer.attemptSid,revision=retry?++this.revision:run.revision;peer.metrics={offeredAt:this.now(),totalBytes:run.assets.reduce((n,a)=>n+a.size,0)};peer.offered=run.sid;peer.run=run;this.trace(peer,'manifest-sent');this.state(peer,'preparando');peer.ending=null;this.makeWire(peer,attemptSid);
  this.control(peer,'prepare',{sid:attemptSid,revision,item:run.item,assets:run.assets,test:!!run.test,startedAt:run.startedAt,cueAt:run.cueAt,offeredAt:this.now()});
  clearTimeout(peer.timeout);peer.timeout=setTimeout(()=>{if(peer.run===run&&peer.attemptSid===attemptSid){peer.run=null;peer.wire?.close();this.control(peer,'stop',{sid:attemptSid,revision,immediate:true});this.fail(peer,'receiver-timeout','O jogador não confirmou a apresentação no prazo.');}},180000);
 }
 async transfer(peer,run,ids){
  const sid=peer.attemptSid||run.sid,wire=peer.wire,token={};peer.transferToken=token;const valid=()=>!peer.closed&&peer.run===run&&this.active===run&&peer.attemptSid===sid;
  try{
   const begin=this.now();peer.metrics.bytes=0;peer.metrics.reused=run.assets.length-ids.length;peer.metrics.reusedBytes=run.assets.filter(a=>!ids.includes(a.id)).reduce((n,a)=>n+a.size,0);peer.metrics.base64Ms=0;
   for(const id of ids){
    if(!valid())return;
    const encodeBegin=this.now(),blob=run.media[id],bytes=new Uint8Array(await blob.arrayBuffer()),parts=[];
    for(let i=0;i<bytes.length;i+=24576){if(!valid())return;parts.push(bytes64(bytes.subarray(i,i+24576)));if(i% (24576*32)===0)await new Promise(resolve=>setTimeout(resolve,0));}
    if(!valid())return;
    peer.metrics.bytes+=blob.size;peer.metrics.base64Ms+=this.now()-encodeBegin;
    await wire.send({t:'cinematic-asset',sid,id,type:blob.type,base64:parts.join('')});
   }
   if(valid()){peer.transferred=true;peer.metrics.transferMs=this.now()-begin;peer.metrics.applicationChars=peer.wire.stats.bytes;peer.metrics.maxInFlight=peer.wire.stats.maxInFlight;this.state(peer,'aguardando');this.control(peer,'media-complete',{sid});}
  }catch{if(valid()){peer.run=null;peer.wire?.close();this.control(peer,'stop',{sid,revision:this.revision,immediate:true});this.fail(peer,peer.code||'media-transfer-failed',cinematicFailure(peer.code||'media-transfer-failed'));}}
  finally{if(peer.transferToken===token){peer.sending=false;if(peer.status==='falhou')this.notify();}}
 }
 async receiveAsset(peer,message){
  const pending=this.pending,entry=pending?.assets.find(a=>a.id===message.id);
  if(peer.live.role!=='client'||!peer.verified||pending?.peer!==peer||pending.sid!==message.sid||message.t!=='cinematic-asset'||!entry||entry.type!==message.type||typeof message.base64!=='string'||message.base64.length!==4*Math.ceil(entry.size/3)||!/^[A-Za-z0-9+/]*={0,2}$/.test(message.base64))throw Error('Mídia não solicitada ou inválida');
  const begin=this.now(),blob=new Blob([from64(message.base64)],{type:entry.type});
  const decodeMs=this.now()-begin,hashBegin=this.now();if(blob.size!==entry.size||await imageKey(blob)!==entry.id)throw Error('Integridade da mídia inválida');
  if(!this.current(pending))return;
  pending.metrics.decodeBase64Ms=(pending.metrics.decodeBase64Ms||0)+decodeMs;pending.metrics.integrityMs+=this.now()-hashBegin;pending.metrics.bytes+=blob.size;this.trace(peer,'media-validated');this.cache.set(entry.id,blob);if([...this.cache.values()].reduce((sum,b)=>sum+b.size,0)>CINEMATIC_COMPOSITION_BYTES)throw Error('Limite de mídia excedido');await this.mediaCache?.save(entry.id,blob);
 }
 current(pending){return this.pending===pending&&pending.generation===this.generation&&!pending.controller?.signal.aborted;}
 async prepareClient(pending){
  if(!this.current(pending)||pending.preparing)return;pending.preparing=true;const {peer,item}=pending;
  pending.metrics.receiveMs=this.now()-pending.receivedAt;this.trace(peer,'media-received');const prepareBegin=this.now();this.trace(peer,'receiver-preparing');this.state(peer,'carregando');this.control(peer,'state',{sid:pending.sid,status:'carregando',metrics:pending.metrics});
  let preparationPhase='media-validation';
  try{
   pending.media=Object.fromEntries(pending.assets.map(a=>[a.id,this.cache.get(a.id)]));const validationBegin=this.now();await validateCompositionMedia(item,pending.media);pending.metrics.validationMs=this.now()-validationBegin;if(!this.current(pending))return;
   const asset=item.layers?.length||item.backgroundVideo?pending.media:pending.media[item.imageId];preparationPhase='media-decode';
   if(pending.reusedPrepared){pending.metrics.preparedReuse=1;this.frame.onEnd=()=>{if(this.current(pending))void this.endClient('automatic',true);};}
   else if(this.frame.prepare&&!await this.frame.prepare(asset,item,()=>{if(this.current(pending))void this.endClient('automatic',true);}))throw Error('Player recusou o preparo');
   if(!this.current(pending))return;pending.prepared=true;pending.readyAt=this.now();if(Number.isFinite(pending.cueAt))pending.metrics.cueToReadyMs=Math.max(0,this.now()-(peer.clockOffset||0)-pending.cueAt);pending.metrics.prepareMs=this.now()-prepareBegin;pending.metrics.decodeReadyMs=this.now()-pending.receivedAt;Object.assign(pending.metrics,this.frame.metrics||{});this.presentation?.ready();this.trace(peer,'media-ready');this.state(peer,'pronto');this.control(peer,'ready',{sid:pending.sid,metrics:pending.metrics});
  }catch(error){if(this.current(pending)&&error?.name!=='AbortError'){const code=preparationPhase==='media-validation'?'media-invalid':error?.name==='TimeoutError'?'media-decode-timeout':'media-decode-failed';this.fail(peer,code,cinematicFailure(code),error);await this.endClient('failed',true);}}
 }
 async playClient(pending){
  if(!this.current(pending)||pending.playing)return;pending.playing=true;
  const {peer,item}=pending;
  try{
   if(!pending.prepared){await this.prepareClient(pending);if(!this.current(pending))return;}
   const start=async()=>{
    if(!this.current(pending))return false;
    pending.probe?.close();pending.probe=new CinematicPlaybackProbe(this.frame,{now:this.now,changed:()=>this.reportPlayback(pending)}).start();pending.playAttemptAt=this.now();
    const offset=Number.isFinite(pending.startAt)?Math.max(0,(this.now()-(peer.clockOffset||0)-pending.startAt)/1000):Number.isFinite(pending.offset)?Math.max(0,pending.offset):0;
    if(item.ending!=='loop'&&Number.isFinite(pending.startAt)&&offset>=cinematicTotal(item)){await this.endClient('automatic',true);return false;}
    this.trace(peer,'player-loading');
    const shown=this.frame.startPrepared?await this.frame.startPrepared():await this.frame.show(item.layers?.length||item.backgroundVideo?pending.media:pending.media[item.imageId],item,()=>{if(this.current(pending))void this.endClient('automatic',true);});
    if(!this.current(pending))return false;if(!shown)throw Error('Player recusou a apresentação');
    const position=Number.isFinite(pending.startAt)?Math.max(0,(this.now()-(peer.clockOffset||0)-pending.startAt)/1000):offset;this.frame.seek(item.ending==='loop'?position%sceneSpan(item):Math.min(position,Math.max(0,cinematicTotal(item)-.1)));return true;
   };
   if(Number.isFinite(pending.startAt)){const delay=Math.max(0,pending.startAt+(peer.clockOffset||0)-this.now());this.presentation?.countdown?.(delay);await this.waitStart(pending,delay);if(!this.current(pending))return;}
   const shown=this.presentation?await this.presentation.start(start,{signal:pending.controller.signal}):await start();
   if(!this.current(pending))return;if(!shown)throw Error('Player não iniciou');
   this.trace(peer,'player-started');this.state(peer,'apresentando');pending.startedConfirmed=true;pending.playerStartedAt=this.now();if(Number.isFinite(pending.cueAt))pending.metrics.cueToPlayerMs=Math.max(0,this.now()-(peer.clockOffset||0)-pending.cueAt);pending.metrics.playerStartMs=Math.max(0,this.now()-pending.playAttemptAt);pending.metrics.readyToPlayMs=this.now()-(pending.readyAt||this.now());this.reportPlayback(pending);if(pending.test)this.presentation?.confirmTest?.(()=>{if(!this.current(pending)||!pending.startedConfirmed||pending.visualConfirmed)return;pending.visualConfirmed=true;pending.metrics.visualConfirmationMs=this.now()-pending.playerStartedAt;this.reportPlayback(pending);});
  }catch(error){if(this.current(pending)&&error?.name!=='AbortError'){this.fail(peer,error?.name==='NotAllowedError'?'autoplay-blocked':'player-start-failed',cinematicFailure(error?.name==='NotAllowedError'?'autoplay-blocked':'player-start-failed'),error);await this.endClient('failed',true);}}
 }
 reportPlayback(pending){
  if(!this.current(pending)||!pending.startedConfirmed)return;
  const observation=pending.probe?.snapshot()||{metrics:{},evidence:'unmeasured'};Object.assign(pending.metrics,observation.metrics);if(Number.isFinite(pending.cueAt)&&Number.isFinite(observation.metrics.observedVideoFrameMs))pending.metrics.cueToVideoFrameMs=Math.max(0,pending.playAttemptAt+observation.metrics.observedVideoFrameMs-(pending.peer.clockOffset||0)-pending.cueAt);
  this.control(pending.peer,'state',{sid:pending.sid,status:'apresentando',actualAt:pending.playerStartedAt-(pending.peer.clockOffset||0),metrics:pending.metrics,evidence:observation.evidence,visualConfirmed:pending.visualConfirmed===true});
 }
 canRetry(peer){
  const run=this.active;return !!run&&!!this.sign&&peer.live.role==='host'&&!peer.closed&&peer.connection.open&&peer.verified&&peer.connection._syncReady===true&&peer.expected===run.sid&&(peer.status==='falhou'||run.test&&['apresentando','encerrado'].includes(peer.status))&&!peer.sending&&(run.test||!run.completed?.has(peer.connection._identity||peer.connection.peer||peer.connection))&&(run.item.ending==='loop'||!run.startAt||this.now()<run.startAt+cinematicTotal(run.item)*1000);
 }
 retryParticipant(id){
  const peer=[...this.peers.values()].find(p=>(p.connection._identity||p.connection.peer)===id);if(!peer||!this.canRetry(peer))return false;
  if(this.active.test)this.active.completed?.delete(peer.connection._identity||peer.connection.peer||peer.connection);
  const warm=this.prewarm.states.get(peer);if(warm){warm.controller?.abort();warm.wire?.close();warm.finish?.();clearTimeout(warm.timeout);this.control(peer,'warm-cancel',{sid:warm.sid});this.prewarm.states.delete(peer);}
  peer.retries=(peer.retries||0)+1;this.trace(peer,'manual-recovery');void this.offer(peer,this.active,{retry:true});return true;
 }
 async prewarmSessionTest(blob){
  if(this.active||this.operation||!this.sign)throw Error('Encerre a apresentação atual e confira a mesa antes do teste.');
  const item=await sessionTestItem(blob);if(this.active||this.operation)throw Error('Uma apresentação começou durante a seleção.');
  return this.prewarm.set(item,blob,{authorized:true});
 }
 async startSessionTest(blob){
  if(this.active||this.operation||!this.sign)throw Error('Encerre a apresentação atual e confira a mesa antes do teste.');
  const item=await sessionTestItem(blob);if(this.active||this.operation)throw Error('Uma apresentação começou durante a seleção.');
  const controller=new AbortController(),signal=controller.signal;
  const run=await this.present(item,blob,{sessionTest:true,
   prepareLocal:async()=>{await this.presentation?.begin({frame:this.frame,signal,host:true});return this.frame.prepare(blob,item);},
   countdownLocal:delay=>this.presentation?.countdown?.(delay),
   startLocal:offset=>{const start=async()=>{if(signal.aborted)return false;const shown=await this.frame.startPrepared();if(shown)this.frame.seek(offset%12);return shown;};return this.presentation?this.presentation.start(start,{signal}):start();}
  });
  if(!run)throw Error('Não foi possível preparar o teste.');run.test=true;run.testController=controller;this.notify();return run;
 }
 stopSessionTest(){if(!this.active?.test)return false;this.stop(true);return true;}
 async endClient(reason,immediate=false){
  this.prewarm.discardPrepared(this.prewarm.client);const pending=this.pending;this.pending=null;this.generation=(this.generation||0)+1;const generation=this.generation;
  if(pending){pending.probe?.close();Object.assign(pending.metrics,pending.probe?.snapshot().metrics||{});pending.controller?.abort();pending.peer.wire?.close();this.state(pending.peer,reason==='failed'?'falhou':'encerrando',reason==='failed'?cinematicFailure(pending.peer.code):'');}
  await this.frame.clear({immediate});if(this.generation!==generation)return;await this.presentation?.end();if(this.generation!==generation)return;
  if(pending){if(reason!=='failed')this.trace(pending.peer,'player-ended');const status=reason==='failed'?'falhou':'encerrado';this.state(pending.peer,status,reason==='failed'?cinematicFailure(pending.peer.code):'');this.control(pending.peer,'state',{sid:pending.sid,status,metrics:pending.metrics});}
  if(reason==='failed')this.presentation?.failure();
  clearTimeout(this.cacheTimer);if(!this.closed){this.cacheTimer=setTimeout(()=>{if(!this.prewarm.client)this.cache.clear();},30000);this.prewarm.resumeIdle();}
 }
 stop(immediate=false){
  this.prewarm.interrupt();
  const run=this.active;this.operation=null;this.active=null;if(run?.test){run.testController?.abort();void this.frame.clear({immediate:true});void this.presentation?.end();}if(run){this.lastCoordination={phase:run.startAt?'encerrado':'cancelado',startAt:run.startAt||null,local:{...run.metrics},canProceed:false};clearTimeout(run.timeout);clearTimeout(run.startTimer);run.resolve?.(false);}this.checkCompletion();clearInterval(this.heartbeat);const revision=++this.revision;
  for(const peer of this.peers.values())if(peer.live.role==='host'){
   const run=peer.run;if(!run||['encerrado','falhou'].includes(peer.status)){peer.run=null;peer.wire?.close();clearTimeout(peer.timeout);peer.ending=null;continue;}peer.run=null;peer.ending=peer.attemptSid||run.sid;peer.wire?.close();clearTimeout(peer.timeout);
   this.control(peer,'stop',{sid:peer.attemptSid||run.sid,revision,immediate});this.state(peer,'encerrando');peer.timeout=setTimeout(()=>{if(!peer.run&&peer.ending===(peer.attemptSid||run.sid))this.fail(peer,'stop-timeout','O jogador não confirmou o encerramento.');},8000);
  }
 }
 disconnect(connection){const peer=this.peers.get(connection);if(!peer)return;peer.closed=true;this.trace(peer,'disconnected');const id=connection._identity||connection.peer;this.departed.set(id,{id,phase:'disconnected',status:'desconectado',reconnections:peer.reconnections||0,metrics:this.safeMetrics(peer.metrics)});while(this.departed.size>16)this.departed.delete(this.departed.keys().next().value);this.prewarm.disconnect(peer);peer.wire?.close();clearTimeout(peer.timeout);clearTimeout(peer.proofTimer);this.peers.delete(connection);if(this.pending?.peer===peer)void this.endClient('disconnected',true);this.notify();}
 close(){this.closed=true;this.prewarm.close();this.stop(true);for(const connection of this.peers.keys())this.disconnect(connection);clearInterval(this.lease);clearTimeout(this.cacheTimer);this.cache.clear();void this.presentation?.close();this.checkCompletion();}
}
