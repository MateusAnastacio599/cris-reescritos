import {occupations,reference} from './sheet-gamma.js';

// Stable keys keep existing dice controls and exported skill slots compatible.
const skills = {
  "acrobacia": [
    "Acrobacia",
    "fisico"
  ],
  "atletismo": [
    "Atletismo",
    "fisico"
  ],
  "persuasao": [
    "Carisma",
    "emocao"
  ],
  "crime": [
    "Crime",
    "fisico"
  ],
  "disciplina": [
    "Disciplina",
    "emocao"
  ],
  "enganacao": [
    "Enganação",
    "emocao"
  ],
  "furtividade": [
    "Furtividade",
    "fisico"
  ],
  "pesquisar": [
    "Inspecionar",
    "mente"
  ],
  "intimidar": [
    "Intimidar",
    "emocao"
  ],
  "intuicao": [
    "Intuição",
    "emocao"
  ],
  "luta": [
    "Luta",
    "fisico"
  ],
  "maquinas": [
    "Máquinas",
    "mente"
  ],
  "medicina": [
    "Medicina",
    "mente"
  ],
  "ocultismo": [
    "Ocultismo",
    "mente"
  ],
  "percepcao": [
    "Percepção",
    "mente"
  ],
  "pontaria": [
    "Pontaria",
    "fisico"
  ],
  "sobrevivencia": [
    "Sobrevivência",
    "mente"
  ],
  "tecnologia": [
    "Tecnologia",
    "mente"
  ],
  "vigor": [
    "Vigor",
    "fisico"
  ]
};
const jobs = ['Cativante','Curandeiro','Focado','Marcial','Mentor','Observador','Perito','Resoluto','Robusto','Talentoso'];
const profiles = {
  executor: ['Executor','Ímpeto · Uma falha preenche um dos três espaços. Como ação livre, use um para +d4 num teste ou três para subir um atributo em um passo até o fim da cena. Zere ao encerrar a cena.'],
  analista: ['Analista','Análise · Uma ação gera dois marcadores (máximo quatro). Após rolar, cada marcador ajusta um dado em ±1, respeitando seu máximo. Zere ao fim da cena.'],
  vigilante: ['Vigilante','Prontidão · Uma vez por rodada, pague 2 PD para repetir um dado que não mostrou 1 em teste seu ou de um ser em alcance curto.']
};

export const gammaActive = s => s?.sheetExperience?.gamma?.system === 'gamma-quick-1';
export const gammaReference = s => reference(s.sheetExperience.gamma.occupation,s.level);
export function gammaSkills(s) {
  const rows = Object.entries(skills).map(([id,[name,attribute]])=>({
    id,key:'skills.'+id,name,attribute,die:s.skills[id].die
  }));
  for (const [id,a] of Object.entries(s.aptidoes)) {
    rows.push({id,key:'aptidoes.'+id,name:'Aptidão ('+a.label+')',attribute:'mente',die:a.die});
  }
  return rows.map(k=>({...k,bonus:s.level>=9 && s.sheetExperience.gamma?.expert===k.key ? 1 : 0}));
}
export function checkGamma(s) {
  const g=s.sheetExperience.gamma;
  if(g?.system===undefined)return;
  if(!gammaActive(s) || !gammaReference(s) || !jobs.includes(g.job) || !Object.hasOwn(profiles,s.profile))
    throw Error('Versão ou dados Gamma incompatíveis. Preserve a ficha original.');
  if(g.job==='Perito' && !gammaSkills(s).some(k=>k.key===g.expert))
    throw Error('Confira a perícia de Perito.');
  for(const n of [3,6,9]){
    const picks=g['trained'+n];
    if(picks!==undefined && (!Array.isArray(picks)||picks.some(k=>typeof k!=='string')))
      throw Error('Treinamento Gamma inválido.');
  }
}

export function maxima(s) {
  const r=gammaReference(s), job=s.sheetExperience.gamma.job;
  const bonus=3*(1+r.bonus);
  return {pvMax:r.pvAtLevel+(job==='Robusto'?bonus:0),pdMax:r.pdAtLevel+(job==='Resoluto'?bonus:0)};
}
export function canStart(s) {
  const m=s.sheetExperience;
  return m.creation && s.level===1 && !m.vocationId && !m.paranormal?.highestNex && !m.paranormal?.powers?.length && !m.paranormal?.rituals?.length &&
    !m.progression.length && !s.nex && !m.guidedEdit &&
    Object.values(s.attributes).every(d=>d==='d6') &&
    gammaSkills(s).every(k=>k.die==='d4') &&
    !m.vulcan.proficiencies.length && !m.vulcan.preserveLegacy &&
    !m.paranormal?.affinity && s.abilities.every(a=>a.vulcanSlot==='profile') &&
    !m.vulcan.training.length && !m.vulcan.relations.length && !gammaActive(s);
}

function assign(s,row,die) {
  const [group,id]=row.key.split('.');
  s[group][id].die='d'+die;
  if(group==='skills')s.skills[id].atributo=row.attribute;
}

export function createGamma(source,v) {
  if(!canStart(source))throw Error('Use um rascunho novo de nível 1.');
  if(!v.name?.trim() || !reference(v.occupation,1) || !Object.hasOwn(profiles,v.profile) || !jobs.includes(v.job))
    throw Error('Preencha nome, perfil, ocupação e vocação.');
  const s=structuredClone(source), m=s.sheetExperience;
  const g=m.gamma={...m.gamma,system:'gamma-quick-1',occupation:v.occupation,job:v.job};
  const r=gammaReference(s);
  s.name=v.name.trim();
  s.player=v.player ?? s.player;
  s.occupation=v.occupation;
  s.profile=v.profile;
  for(const id of ['fisico','mente','emocao'])s.attributes[id]='d'+r[id];
  const rows=gammaSkills(s);
  if(v.job==='Perito'){
    if(!rows.some(k=>k.key===v.expert))throw Error('Escolha a perícia de Perito.');
    g.expert=v.expert;
  }
  if(v.job==='Focado'||v.job==='Marcial'){
    const options=v.job==='Focado'?['Físico','Mente','Emoção']:['Históricas','Táticas'];
    g.choice=v.job==='Focado'?v.focus:v.weapons;
    if(!options.includes(g.choice))throw Error('Confira a escolha da vocação.');
  }
  const trained=r.skills.split(', ');
  for(const k of rows)assign(s,k,k.key===g.expert?8:trained.includes(k.name)?6:4);
  const {pvMax,pdMax}=maxima(s);
  s.resources={...s.resources,pvMax,pdMax,pvCurrent:pvMax,pdCurrent:pdMax};
  s.abilities=[];
  delete m.gammaDraft;
  m.creation=false;
  m.status='complete';
  m.step=0;
  m.vulcan.tracker=0;
  m.progression.push({kind:'gamma-creation',level:1,at:new Date().toISOString(),
    occupation:s.occupation,job:g.job,profile:s.profile});
  return s;
}

export function advanceGamma(source,v) {
  if(!gammaActive(source)||source.level>=10)throw Error('Não há próximo nível Gamma.');
  const s=structuredClone(source),g=s.sheetExperience.gamma;
  const before=maxima(s);
  const n=++s.level,r=gammaReference(s);
  if(n%3===0){
    const picks=[];
    for(let i=0;i<r.training;i++){
      const row=gammaSkills(s).find(k=>k.key===v['pick'+i]);
      if(!row || row.key===g.expert)throw Error('Complete o treinamento com perícias válidas.');
      const next=Number(row.die.slice(1))+2;
      if(next>r.cap)throw Error(row.name+' ultrapassa d'+r.cap+'. Distribua os passos restantes.');
      assign(s,row,next);
      picks.push(row.name);
    }
    g['trained'+n]=picks;
    if(g.expert)assign(s,gammaSkills(s).find(k=>k.key===g.expert),Math.min(12,8+2*r.bonus));
  } else {
    if(n===4)g.specialization=v.specialization;
    g['at'+n]=v.note;
  }
  const after=maxima(s);
  for(const id of ['pvMax','pdMax'])s.resources[id]+=after[id]-before[id];
  s.sheetExperience.progression.push({kind:'gamma-level',level:n,from:n-1,to:n,at:new Date().toISOString(),
    before:{resources:structuredClone(source.resources)},after:{resources:structuredClone(s.resources)},
    choices:n%3===0?{skills:g['trained'+n]}:{note:v.note||''}});
  return s;
}

function benefit(s) {
  const g=s.sheetExperience.gamma,r=gammaReference(s),i=r.bonus;
  return {
    Cativante:'+'+(i+1)+' ponto(s) de relação. Pode começar com um ponto adicional já gasto.',
    Curandeiro:'Ao curar PV ou PD, some '+(2+i)+' ao recurso curado.',
    Focado:g.choice+' · '+(2+i)+' PD por +d'+(4+2*i)+' em um teste do atributo.',
    Marcial:'Armas '+g.choice+' · '+(2+i)+' PD por +d'+(6+2*i)+' ao atacar.',
    Mentor:'Ao ajudar, teste a perícia usada contra DT 7. Com sucesso, o aliado pode trocar um dado pela sua rolagem alta.'+(i?' Recupere '+i+' PD quando o aliado ajudado passar em teste relevante.':''),
    Observador:'Investigue duas perícias do ponto. Ao examinar, adicione d'+(4+2*i)+'.',
    Perito:gammaSkills(s).find(k=>k.key===g.expert)?.name+' · d'+Math.min(12,8+2*i)+(i===3?' +1 fora do limite de bônus.':''),
    Resoluto:'+'+(3+3*i)+' PD incluídos no máximo.',
    Robusto:'+'+(3+3*i)+' PV incluídos no máximo.',
    Talentoso:i>=2?'Dois poderes gerais à escolha.':'Um poder geral à escolha.'
  }[g.job];
}

export function gammaPlay(s,{esc,input,select,area,btn,tracker,items=[]}) {
  const options=arr=>arr.map(x=>[x,x]);
  const g=s.sheetExperience.gamma||{};
  const draft=s.sheetExperience.gammaDraft||{};
  const page=draft.page||1;
  const van=items.filter(i=>i.source==='gamma-playtest');
  function setup() {
    const heading=['Perfil','Vocação','Ocupação'][page-1];
    return `<form class="vs-form" data-form="gamma-start">
      <header class="su-view-heading"><span class="su-kicker">CRIAÇÃO RÁPIDA · GAMMA · ${page} DE 3</span>
        <h2 tabindex="-1">${heading}</h2>
        <progress aria-label="Etapa de criação" value="${page}" max="3"></progress>
      </header>
      ${page===1?`
        ${input('name','Personagem',draft.name??s.name,'text','required maxlength="120"')}
        ${input('player','Jogador',draft.player??s.player,'text','maxlength="120"')}
        ${select('profile','Como você age?',draft.profile||'',[['','Escolher perfil'],...Object.entries(profiles).map(([id,[title]])=>[id,title])])}
      `:page===2?`
        ${select('job','Em que você se destaca?',draft.job||'',[['','Escolher vocação'],...options(jobs)])}
        <div data-choice="Focado">${select('focus','Atributo',draft.focus,options(['Físico','Mente','Emoção']))}</div>
        <div data-choice="Marcial">${select('weapons','Armas',draft.weapons,options(['Históricas','Táticas']))}</div>
        <div data-choice="Perito">${select('expert','Perícia',draft.expert,gammaSkills(s).map(k=>[k.key,k.name]))}</div>
      `:`
        <p>${esc(draft.name)} · ${esc(profiles[draft.profile]?.[0])} · ${esc(draft.job)}</p>
        ${select('occupation','Qual é seu papel na sociedade?',draft.occupation||g.occupation||s.occupation,[['','Escolher ocupação'],...options(occupations.map(o=>o.name))])}
      `}
      <div aria-live="polite" data-preview></div>
      ${page===3?`<details class="vs-ability"><summary>Arsenal da Van · <span data-count></span></summary>
        <p>Combine os itens iniciais com o mestre. Você também pode equipar depois.</p>
        ${[...new Set(van.map(i=>i.category))].map(category=>`<details><summary>${esc(category.replace(/^GAMMA · /,''))}</summary>
          ${van.filter(i=>i.category===category).map(i=>`<label><input type="checkbox" data-gear="${esc(i.id)}" ${draft.gear?.includes(i.id)?'checked':''}> ${esc(i.name.replace(/^\[GAMMA\] /,''))} · carga ${esc(i.load??'—')}</label>`).join('')}
        </details>`).join('')}
      </details>`:''}
      <button type="submit">${['Continuar para vocação','Continuar para ocupação','Criar ficha Gamma'][page-1]}</button>
      ${page>1?btn('gamma-back','Voltar'):btn('legacy-create','Usar criação anterior')}
    </form>`;
  }
  function bind(form,fields,save) {
    function update(changed) {
      const v={...draft,...fields(form,{}),page};
      if(page===3){
        v.gear=[...form.querySelectorAll('[data-gear]:checked')].map(el=>el.dataset.gear);
        form.querySelector('[data-count]').textContent=v.gear.length+' selecionado(s)';
      }
      if(changed)save(v);
      const node=form.querySelector('[data-preview]');
      if(page===1){
        node.textContent=profiles[v.profile]?.[1]||'Escolha um perfil para conhecer sua habilidade.';
        return;
      }
      for(const el of form.querySelectorAll('[data-choice]'))el.hidden=el.dataset.choice!==v.job;
      if(!v.job){node.textContent='Escolha uma vocação para ver seu efeito.';return;}
      const r=reference(v.occupation,1);
      if(page===3&&!r){node.textContent='A ocupação determina atributos, perícias e recursos iniciais.';return;}
      const demo=createGamma(s,{...v,name:'Prévia',occupation:r?.name||occupations[0].name});
      node.innerHTML='<p>'+esc(benefit(demo))+'</p>'+(page===3?`<section class="vs-section"><h3>Nível 1 · Natureza ${r.nature}</h3>
        <p>Físico d${r.fisico} · Mente d${r.mente} · Emoção d${r.emocao}</p>
        <strong>${demo.resources.pvMax} PV · ${demo.resources.pdMax} PD</strong>
        <p>${esc(gammaSkills(demo).filter(k=>k.die!=='d4').map(k=>k.name+' '+k.die).join(' · '))}</p></section>`:'');
    }
    form.oninput=e=>{if(e.target.tagName==='INPUT'&&e.target.type!=='checkbox')update(true);};
    form.onchange=()=>update(true);
    update(false);
  }
  function progress() {
    const n=s.level+1,r=reference(g.occupation,n);
    if(!r)return '<h2>Nível máximo</h2>'+btn('play','Voltar');
    const next=maxima({...s,level:n}),current=maxima(s);
    const choices=[['','Escolher perícia'],...gammaSkills(s).filter(k=>k.key!==g.expert && Number(k.die.slice(1))<r.cap).map(k=>[k.key,k.name+' · '+k.die])];
    return `<form class="vs-form" data-form="gamma-level">
      <h2>Nível ${n} · ${r.tier}</h2>
      <p>Máximos +${next.pvMax-current.pvMax} PV e +${next.pdMax-current.pdMax} PD. Os valores atuais serão mantidos.</p>
      ${n%3===0?`<p>Distribua ${r.training} passos. Você pode repetir uma perícia até d${r.cap}. Os dados exibidos são os de antes do treinamento.</p>
      ${Array.from({length:r.training},(_,i)=>select('pick'+i,'Passo '+(i+1),'',choices)).join('')}`:
      (n===4?input('specialization','Especialização da mesa',g.specialization||'','text','maxlength="120"'):'')+
        area('note',n%3===1?'Habilidade de especialização':'Poder geral',g['at'+n],'Combine o efeito com o mestre. Você pode preencher depois.')}
      <button type="submit">Confirmar nível ${n}</button>${btn('play','Cancelar')}</form>`;
  }
  function abilities(){
    const r=gammaReference(s);
    return `<section class="vs-section"><h3>${profiles[s.profile][0]} · ${r.tier}</h3>
      <p>${profiles[s.profile][1]}</p>${tracker()}
      <h3>${esc(g.job)}</h3><p>${esc(benefit(s))}</p>
      <p>Ferimento e trauma +${r.bonus} · Limites d${r.attributeCap} em atributos e d${r.cap} em perícias.</p>
      ${[3,6,9].filter(n=>g['trained'+n]).map(n=>`<details class="vs-ability"><summary>Treinamento · nível ${n}</summary><p>${esc(g['trained'+n].join(', '))}</p></details>`).join('')}
      ${s.level<10?btn('evolve','Evoluir para o nível '+(s.level+1)):''}
      ${btn('gamma-compendium','Compêndio da Ordem')}</section>`;
  }
  return {setup,bind,progress,abilities};
}

const signals = [
  ['Temperatura','Calor','Frio','Ambiente','Extremos ou variação brusca'],
  ['Pó revelador','Ondas irregulares, úmidas e avermelhadas','Espirais ou ondas escuras','Geometria e escrita escondida','Sem reação'],
  ['Luz UV','Sem reação','Repulsão ou alteração temporal','Reação visível ao pulso','Luz errática'],
  ['Infravermelho','Movimentos violentos e calor','Silhuetas frias em ciclos','Sombras imóveis','Espectros variados'],
  ['EMF','Sem reação','Padrão de Morte','Padrão de Conhecimento','Padrão de Energia'],
  ['Rádio modificado','Sem reação','Tempo distorcido','Ecos e sussurros','Ruído ou falhas'],
  ['Laboratório portátil','Autofagia e movimento avermelhado','Estrutura impossível e autofagia','Sem reação','Sem reação'],
  ['Câmera modificada','Sem reação','Dessaturação e vultos cinzentos','Objetos desaparecem ou mudam','Imagem corrompida e ruído']
];
export function compendium(btn) {
  const elements=['Sangue','Morte','Conhecimento','Energia'];
  return `<section class="vs-section"><h2>Compêndio da Ordem</h2>
    <p>Consulte se estiver com o Compêndio ou se um aliado no mesmo ambiente permitir.</p><p>Compare os sinais da cena com os instrumentos usados. Medo pode reproduzir qualquer reação.</p>
    ${signals.map(([tool,...row])=>`<details class="vs-ability"><summary>${tool}</summary>${row.map((result,i)=>`<p><strong>${elements[i]}</strong> · ${result}</p>`).join('')}</details>`).join('')}
    <h3>Opressão</h3><p>Sangue oprime Conhecimento, que oprime Energia. Energia oprime Morte, que oprime Sangue.</p>
    ${btn('play','Voltar à ficha')}</section>`;
}
