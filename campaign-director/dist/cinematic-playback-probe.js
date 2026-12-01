// Passive diagnostics on the existing player. Never drives playback or claims physical display.
export class CinematicPlaybackProbe{
 constructor(frame,{now=Date.now,changed=()=>{}}={}){Object.assign(this,{frame,now,changed});this.metrics={};this.listeners=[];this.callbacks=[];this.begun=now();this.closed=false;}
 start(){
  const videos=[...(this.frame.element?.querySelectorAll?.('video')||[])];
  for(const video of videos){
   const on=(type,handler)=>{video.addEventListener(type,handler);this.listeners.push(()=>video.removeEventListener(type,handler));};
   const waiting=()=>{if(this.closed||video.paused||video.hidden)return;if(!this.waits)this.waits=new Map();if(this.waits.has(video))return;this.waits.set(video,this.now());this.metrics.bufferingEvents=(this.metrics.bufferingEvents||0)+1;this.changed(this.snapshot());};
   const playing=()=>{if(this.waits?.has(video)){this.metrics.bufferingMs=(this.metrics.bufferingMs||0)+this.now()-this.waits.get(video);this.waits.delete(video);this.changed(this.snapshot());}};
   on('waiting',waiting);on('stalled',waiting);on('playing',playing);on('ended',playing);on('pause',playing);on('error',()=>{if(this.closed)return;this.metrics.videoErrors=(this.metrics.videoErrors||0)+1;this.changed(this.snapshot());});
   if(typeof video.requestVideoFrameCallback==='function'){
    const callback=()=>{if(this.closed)return;if(video.hidden||video.ownerDocument?.hidden)return;if(this.metrics.observedVideoFrameMs===undefined){this.metrics.observedVideoFrameMs=Math.max(0,this.now()-this.begun);this.evidence='video-compositor';this.changed(this.snapshot());}};
    const id=video.requestVideoFrameCallback(callback);this.callbacks.push(()=>video.cancelVideoFrameCallback?.(id));
   }
  }
  return this;
 }
 snapshot(){return {metrics:{...this.metrics},evidence:this.evidence||'unmeasured'};}
 close(){if(this.closed)return;this.closed=true;for(const clean of [...this.listeners,...this.callbacks])clean();this.listeners=[];this.callbacks=[];for(const start of this.waits?.values()||[])this.metrics.bufferingMs=(this.metrics.bufferingMs||0)+Math.max(0,this.now()-start);this.waits?.clear();}
}
export function participantDetails(peer){
 const m=peer.metrics||{},ms=key=>Number.isFinite(m[key])?Math.round(m[key])+' ms':'Não medido';
 return {cueToReady:ms('cueToReadyMs'),cueToPlayer:ms('cueToPlayerMs'),cueToVideoFrame:ms('cueToVideoFrameMs'),phase:peer.phase||'connected',visualConfirmation:peer.visualConfirmed?'Confirmada pelo jogador':'Não confirmada pelo jogador',preparation:ms('prepareMs'),transfer:ms('transferMs'),receipt:ms('receiveMs'),decoded:ms('decodeReadyMs'),playerStart:ms('playerStartMs'),videoFrame:ms('observedVideoFrameMs'),frameEvidence:peer.frameEvidence==='video-compositor'?'Frame de vídeo observado pelo compositor':'Frame visual não medido',startSkew:Number.isFinite(m.playerStartSkewMs)?Math.round(m.playerStartSkewMs)+' ms (relógio estimado)':'Não medido',reusedBytes:m.reusedBytes||0,videoErrors:m.videoErrors||0,bufferingEvents:m.bufferingEvents||0,bufferingMs:ms('bufferingMs'),reconnections:peer.reconnections||0,retries:peer.retries||0,code:peer.code||null};
}
