// Presentation of the existing remote/prewarm states; never schedules or grants readiness.
export function participantReadiness(peer,{now=Date.now(),since=0}={}){
 const p=peer.preparation,metrics=peer.metrics||{},status=peer.status;
 let state='missing',label='Sem arquivo';
 if(status==='falhou'||status==='failed'||status==='unsupported'){state='failed';label=peer.code==='receiver-disconnected'?'Desconectado':status==='unsupported'?'Atualizar CRIS':'Falhou';}
 else if(status==='lento'||status==='bloqueado'){state='intervention';label=status==='bloqueado'?'Reprodução bloqueada':'Demorando';}
 else if(status==='apresentando'){state=(metrics.videoFallbacks||metrics.videoErrors)?'fallback':'playing';label=state==='fallback'?'Apresentando com fallback':'Apresentando';}
 else if(status==='pronto'){state=(metrics.videoFallbacks||metrics.videoErrors)?'fallback':'waiting';label=state==='fallback'?'Fallback preparado':'Aguardando início';}
 else if(status==='carregando'||p==='decoding'){state='decoding';label='Decodificando';}
 else if(status==='ready'){state=p==='decoded'?'prepared':p==='fallback'?'fallback':'cached';label=({prepared:'Player preparado',fallback:'Fallback preparado · WebM indisponível',cached:'Arquivos em cache · decoder pendente'})[state];}
 else if(['recebendo','preparing','preparando','aguardando','waiting'].includes(status)){state='receiving';label='Recebendo arquivos';}
 const ready=['prepared','waiting','playing'].includes(state),start=peer.startedAt||metrics.offeredAt||since;
 const slow=!ready&&state!=='fallback'&&start>0&&now-start>20000;
 const total=peer.totalBytes??metrics.totalBytes,loaded=(peer.bytes??metrics.bytes??0)+(peer.reusedBytes??metrics.reusedBytes??0);
 return {id:peer.id,name:peer.name||'Jogador',state,label:slow?'Demorando · '+label:label,ready,red:slow||['failed','intervention'].includes(state),progress:Number.isFinite(total)&&total>0?{loaded:Math.min(total,loaded),total}:null,code:peer.code||null};
}
export function cinematicReadiness({available=false,participants=[],now=Date.now(),since=0}={}){
 const rows=participants.map(p=>participantReadiness(p,{now,since})),ready=rows.filter(p=>p.ready).length;
 const color=!available||!rows.length?'gray':rows.some(p=>p.red)?'red':ready===rows.length?'green':'yellow';
 return {color,rows,ready,total:rows.length,label:color==='gray'?'Sem jogadores ou apresentação disponível':`${ready} de ${rows.length} jogadores com player preparado`};
}
export function updateCinematicIndicator(button,model){if(!button)return;button.dataset.readiness=model.color;button.title=model.label;button.setAttribute('aria-label','Cinematic · '+model.label);const dot=button.querySelector('[data-cinematic-dot]');if(dot)dot.dataset.state=model.color;}
