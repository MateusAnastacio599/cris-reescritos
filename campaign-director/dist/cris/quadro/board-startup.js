// Presentation only: readiness continues to come from the board's existing integrity/sync lifecycle.
const loading=document.getElementById('crisLoading');
const status=loading.querySelector('[role=status]');
const actions=loading.querySelector('.cris-loading-actions');
const retry=loading.querySelector('[data-retry]');
const wait=loading.querySelector('[data-wait]');
const paper=loading.querySelector('.cris-loading-paper');
let timer,pending=true,lastStamp=-Infinity,disposed=false,listening=false,stampCount=0;
const stampOptions=[['AMALDIÇOADO','#7a2a8a'],['EXORCIZADO','#4f7a52'],['URGENTE','#b8312b'],['ASSOMBRADO','#2f5d8a'],['SELADO','#6b3a12'],['NÃO ABRA','#b8312b']];
function stage(message,phase){
 if(!pending||disposed)return;
 status.textContent=message;
 if(phase)for(const row of loading.querySelectorAll('[data-boot-phase]'))row.dataset.state=row.dataset.bootPhase===phase?'active':'pending';
}
function fail(message){if(!pending||disposed)return;clearTimeout(timer);stage(message);actions.hidden=false;loading.dataset.slow='true';}
function stampsClear(){for(const stamp of loading.querySelectorAll('.cris-loading-stamp'))stamp.remove();}
function stamp(event){
 if(!pending||disposed||event.target.closest('button,a,details')||performance.now()-lastStamp<120)return;
 if(event.type==='keydown'&&!['Enter',' '].includes(event.key))return;
 if(event.type==='pointerdown'&&event.button!==0)return;
 if(event.type==='keydown')event.preventDefault();
 lastStamp=performance.now();const stamps=loading.querySelectorAll('.cris-loading-stamp');if(stamps.length>=16)stamps[0].remove();
 const bounds=paper.getBoundingClientRect(),node=document.createElement('span');node.className='cris-loading-stamp ql-c';node.setAttribute('aria-hidden','true');const [text,color]=stampOptions[stampCount++%stampOptions.length];node.textContent=text;node.style.color=color;
 node.style.left=Math.max(0,Math.min(bounds.width,event.type==='keydown'?bounds.width/2:event.clientX-bounds.left))+'px';
 node.style.top=Math.max(0,Math.min(bounds.height,event.type==='keydown'?bounds.height/2:event.clientY-bounds.top))+'px';
 node.style.setProperty('--r',(Math.random()*24-12)+'deg');paper.append(node);
}
function reload(){location.reload();}
function keepWaiting(){sync('Aguardando a mesa. Os arquivos ainda estão sendo conferidos…');}
function listen(enabled){
 if(enabled===listening)return;listening=enabled;const method=enabled?'addEventListener':'removeEventListener';
 paper[method]('pointerdown',stamp);paper[method]('keydown',stamp);retry[method]('click',reload);wait[method]('click',keepWaiting);
}
function ready(){
 if(!pending||disposed)return;if(window.CRIS_BOARD_LOADING?.pending())return;pending=false;clearTimeout(timer);listen(false);stampsClear();
 document.body.classList.remove('cris-loading');loading.dataset.slow='false';
}
function sync(message='Recebendo o quadro da mesa…'){
 if(disposed)return;pending=true;clearTimeout(timer);actions.hidden=true;loading.dataset.slow='false';stampsClear();listen(true);
 loading.dataset.compact='false';document.body.classList.add('cris-loading');stage(message,'sync');
 timer=setTimeout(()=>fail('A mesa ainda está sendo recebida. Você pode aguardar ou tentar novamente.'),20000);
}
function dispose(){disposed=true;pending=false;clearTimeout(timer);listen(false);stampsClear();window.removeEventListener('pagehide',pagehide);window.removeEventListener('pageshow',pageshow);}
stage('Abrindo quadro…','table');listen(true);timer=setTimeout(()=>fail('O quadro está demorando para responder. Confira a conexão ou tente novamente.'),15000);
function pagehide(event){if(event.persisted){clearTimeout(timer);listen(false);stampsClear();}else dispose();}
function pageshow(event){if(event.persisted&&pending&&!disposed)sync(status.textContent);}
window.addEventListener('pagehide',pagehide);window.addEventListener('pageshow',pageshow);
function progress(value,total,label){const bar=loading.querySelector('progress');if(!bar)return;if(Number.isFinite(value)&&Number.isFinite(total)&&total>0){bar.max=total;bar.value=value;bar.setAttribute('aria-label',label||'Recebimento do quadro');}else bar.removeAttribute('value');}
function minimize(){if(pending)loading.dataset.compact='true';}
window.CRIS_BOARD_BOOT={stage,fail,ready,sync,dispose,progress,minimize};
