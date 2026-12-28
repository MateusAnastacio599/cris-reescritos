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

// Original line icons on a shared 32-unit grid.
const approach={
  executor:['#ed896e','M19 2 5 18h9l-2 12 15-18H17Z','Agir primeiro','A porta está trancada. Você testa a fechadura, força a maçaneta e aprende com cada tentativa.','Ímpeto'],
  analista:['#87baff','M4 25 12 9l8 14 8-17M8 9a4 4 0 1 0 8 0 4 4 0 1 0-8 0M16 23a4 4 0 1 0 8 0 4 4 0 1 0-8 0','Preparar o caminho','Você compara os horários, liga os nomes e espera a peça que falta antes de agir.','Análise'],
  vigilante:['#b3d692','M2 16Q16-2 30 16 16 34 2 16ZM10 16a6 6 0 1 0 12 0 6 6 0 1 0-12 0M16 3v4m0 18v4','Intervir na hora certa','Enquanto todos olham para a porta, você percebe a sombra se movendo atrás de um aliado.','Prontidão']
};
const talents={
  Cativante:['M16 28 5 16C-3 5 11 1 16 10 21 1 35 5 27 16Z','Você faz um desconhecido se sentir em casa.','+1 ponto de relação por patamar'],
  Curandeiro:['M12 4h8v8h8v8h-8v8h-8v-8H4v-8h8Z','Você sabe cuidar de uma ferida e acalmar alguém em choque.','+2 PV ou PD ao curar no início'],
  Focado:['M4 12V4h8m8 0h8v8m0 8v8h-8m-8 0H4v-8M16 10l6 6-6 6-6-6Z','Você treinou corpo, mente ou emoção até poder confiar nesse atributo sob pressão.','2 PD por +d4 no atributo escolhido'],
  Marcial:['M5 27 25 7l3-3-1 7-15 15M4 18l10 10M6 5l6 2 4 5m4 8 7 7m-9 1 10-10','Você sabe quando atacar e como tirar proveito de uma arma.','2 PD por +d6 no ataque · Proficiência'],
  Mentor:['M3 6q7-2 13 3 6-5 13-3v20q-7-2-13 2-6-4-13-2ZM16 9v19','Você enxerga onde um colega hesitou e sabe como orientar a próxima tentativa.','Ajuda · Teste contra DT 7'],
  Observador:['M22 13a9 9 0 1 0-18 0 9 9 0 1 0 18 0ZM20 20l9 9M9 13h8m-4-4v8','Você percebe a tinta na manga da testemunha e o mesmo tom na moldura.','Duas perícias ao investigar · +d4 ao examinar'],
  Perito:['M16 3 28 10v13L16 30 4 23V10ZM9 17l5 5 9-11','Quando o grupo esbarra num problema da sua área, todos olham para você.','Uma perícia começa em d8'],
  Resoluto:['M16 2C21 13 29 14 26 23Q16 36 6 23 2 15 11 9l1 8Z','Mesmo diante do horror, você encontra forças para continuar.','+3 PD por patamar'],
  Robusto:['M16 3 28 8v7q-1 9-12 15Q5 24 4 15V8ZM16 9v14M9 15h14','Você aguenta o impacto e continua de pé quando o corpo pede uma pausa.','+3 PV por patamar'],
  Talentoso:['M16 2l4 10 10 4-10 4-4 10-4-10L2 16l10-4Z','Você tem um talento especial que surpreende até quem conhece você bem.','Um poder geral à escolha']
};
const backgrounds={
  Artista:['M4 4q11 5 24 0v11Q27 26 16 29 5 26 4 15ZM9 12l4 2m6 0 4-2M11 20q5 6 10 0','Você dá forma ao que sente, no palco, na tela ou em uma canção.'],
  Atleta:['M8 4h16v8q0 9-8 9t-8-9ZM8 7H3q0 10 7 10m14-10h5q0 10-7 10M16 21v7m-6 0h12','Treinos e competições ensinaram você a lidar com pressão e cansaço.'],
  Cientista:['M11 3h10m-8 0v10L4 27h24l-9-14V3M9 20h14','Um resultado estranho é o começo de uma nova hipótese.'],
  Criminoso:['M16 11a6 6 0 1 0-12 0 6 6 0 1 0 12 0ZM14 15l14 14m-5-5 4-4m-9-1 3-3','Você conhece as rotas de fuga e as regras que ninguém põe no papel.'],
  Desgarrado:['M16 3 28 16 16 29 4 16ZM21 10l-3 8-8 4 4-8Z','Você aprendeu a improvisar abrigo e encontrar caminhos por conta própria.'],
  Espiritualista:['M10 28V14h12v14M6 28h20M16 11Q9 9 16 2q7 7 0 9Z','Você escuta relatos sobre o invisível com a atenção de quem já ouviu algo parecido.'],
  Estudante:['M2 12 16 5l14 7-14 7ZM8 16v7q8 6 16 0v-7m5-3v10','Entre aulas e pesquisas, você aprende a fazer a pergunta certa.'],
  Lutador:['M7 20V8q2-4 5 0V5q3-4 5 0v2q3-4 5 0v3q4-4 5 1v9l-5 5v4H10v-5L4 16q-1-5 5-2l4 4','Você conhece a distância de um golpe e o preço de baixar a guarda.'],
  Médico:['M3 16h7l4-11 5 22 4-11h6','Você reconhece sintomas, investiga causas e age quando cada segundo conta.'],
  Militar:['M4 5v15l12 9 12-9V5ZM9 11l7 5 7-5M9 17l7 5 7-5','Você aprendeu a agir em equipe e avaliar riscos sob fogo.'],
  Operário:['M17 10Q17 2 25 4l-5 5 4 4 5-5Q31 18 21 17L9 29l-6-6Z','Ferramentas, máquinas e esforço físico fazem parte da sua rotina.'],
  'Profissional de escritório':['M3 9h26v18H3ZM11 9V5h10v4M3 15l13 4 13-4M16 16v6','Você encontra padrões entre documentos, números e prazos apertados.']
};

const profileGuide={
  executor:[
    'Você aprende tentando. Cada falha alimenta o Ímpeto, que pode melhorar um teste ou fortalecer um atributo.',
    'Você toma a iniciativa mesmo sem conhecer todos os riscos. Pode ser o policial que invade a mansão ao ouvir um grito ou a pessoa que testa caminhos até conseguir entrar num sistema.',
    'Ao falhar em um teste, preencha um dos três espaços de Ímpeto. Como ação livre, escolha como gastar os espaços preenchidos.',
    '1 espaço · Receba +d4 em um teste.',
    '3 espaços · Aumente um atributo em um passo até o fim da cena.',
    'Ao final da cena, esvazie a barra.'
  ],
  analista:[
    'Você usa uma ação para se preparar. Depois de rolar, pode gastar marcadores para ajustar os resultados dos seus dados.',
    'Você observa antes de interferir. Ao investigar uma sala, pode comparar a posição dos objetos com um depoimento e guardar essa análise para quando precisar testar uma hipótese.',
    'Gaste uma ação para ganhar 2 marcadores de Análise. Você pode guardar até 4.',
    'Após uma rolagem sua, gaste quantos marcadores quiser. Cada um altera o resultado de um dado em +1 ou −1, respeitando o máximo do dado.',
    'Por exemplo, com dois marcadores você pode transformar um 4 em um 6 num d6.',
    'Descarte os marcadores restantes ao final da cena.'
  ],
  vigilante:[
    'Você reage a uma rolagem sua ou de alguém próximo. Por 2 PD, pode mandar repetir um dado que não mostrou 1.',
    'Você acompanha o que acontece ao redor e intervém quando algo ameaça sair do controle. É a atenção de um guarda-costas que percebe o perigo antes da pessoa que protege.',
    'Uma vez por rodada, quando você ou outro ser em alcance curto fizer um teste, você pode gastar 2 PD.',
    'Escolha um dado desse teste com resultado diferente de 1. Quem fez o teste rola esse dado novamente.',
    'Por exemplo, se um aliado próximo rolou 1 e 3, você pode pedir que repita o 3. O 1 permanece.'
  ]
};
const vocationGuide={
  Cativante:'Sua facilidade para criar laços dá 1 ponto de relação por patamar, totalizando 1, 2, 3 e 4. Você também pode começar com 1 ponto de relação adicional já gasto.',
  Curandeiro:'Sempre que um efeito seu restaurar PV ou PD, some o bônus ao recurso recuperado. A cura adicional é de +2, +3, +4 e +5 conforme o patamar.',
  Focado:'Escolha Físico, Mente ou Emoção. Em testes desse atributo, você pode pagar PD para acrescentar um dado. A progressão é 2 PD por +d4, 3 por +d6, 4 por +d8 e 5 por +d10.',
  Marcial:'Escolha proficiência com armas históricas ou táticas. Em um teste de ataque, você pode gastar PD para acrescentar um dado. A progressão é 2 PD por +d6, 3 por +d8, 4 por +d10 e 5 por +d12.',
  Mentor:'Ao ajudar, teste a perícia usada contra DT 7. Se passar, seu aliado pode substituir um dos dados dele pela sua rolagem alta. A partir de Veterano, quando a pessoa ajudada passa em um teste relevante você recupera 1 PD, depois 2 em Elite e 3 em Lenda.',
  Observador:'Ao investigar, escolha duas perícias da lista do ponto de interesse. Se optar por examinar, some ao teste um dado que cresce com o patamar, de +d4 para +d6, +d8 e +d10.',
  Perito:'Escolha uma perícia. Ela começa em d8 mesmo acima do limite comum, sobe para d10 em Veterano e d12 em Elite. Em Lenda você recebe +1 fora do limite de bônus numérico, chegando a até +3 nessa perícia.',
  Resoluto:'Aumente seus PD máximos em 3 por patamar. O bônus total é de 3, 6, 9 e 12 PD. A ficha já inclui esse ganho no cálculo.',
  Robusto:'Aumente seus PV máximos em 3 por patamar. O bônus total é de 3, 6, 9 e 12 PV. A ficha já inclui esse ganho no cálculo.',
  Talentoso:'Você começa com um poder geral à escolha e recebe outro em Elite. O playtest ainda não apresenta a lista de poderes gerais. Combine as escolhas com o mestre.'
};
const occupationGuide={
  Artista:'Você pode atuar, escrever, pintar, criar vídeos ou fazer música. Sua prática é dar forma a uma ideia e entender como ela chega ao público.',
  Atleta:'Do futebol à natação ou à ginástica, sua rotina gira em torno da competição. Você conhece o peso de um treino e a pressão de ter uma única chance.',
  Cientista:'Você investiga perguntas que ainda não têm resposta. Pode reunir documentos, confrontar hipóteses e usar conhecimentos de diferentes áreas para interpretar uma evidência.',
  Criminoso:'Você conhece os caminhos à margem da lei. Pode ter aprendido a abrir fechaduras, enganar alguém ou usar tecnologia para conseguir o que queria.',
  Desgarrado:'Por escolha ou necessidade, você viveu à margem da sociedade. Um andarilho, ermitão ou explorador aprende a reconhecer perigos e a sobreviver com poucos recursos.',
  Espiritualista:'Você se dedica ao que não se vê. A fé, os costumes e as experiências de quem procura sua ajuda podem orientar seu modo de lidar com o inexplicável.',
  Estudante:'Na escola ou na faculdade, você ainda está descobrindo seu caminho. A curiosidade e o contato com assuntos atuais ajudam a buscar informação e a entender outras pessoas.',
  Lutador:'Seu corpo é sua arma. Você pode ter treinado karatê, jiu-jítsu ou capoeira, ou aprendido a lutar fora de uma academia.',
  Médico:'Esta ocupação também representa profissionais de enfermagem, farmácia, psicologia e odontologia. Você aprendeu a observar sinais e a cuidar de pessoas em situações difíceis.',
  Militar:'Você tem experiência numa organização de segurança ou combate. Pode ter atuado como policial, soldado ou mercenário, com treinamento em tática, armamento e operações em equipe.',
  Operário:'Seu trabalho exige esforço físico, seja numa indústria ou em outro ambiente de produção. A rotina dá experiência com máquinas, ferramentas e tarefas pesadas.',
  'Profissional de escritório':'Sua rotina envolve analisar dados e produzir documentos. Você pode trabalhar com processos, planilhas ou projetos técnicos e criativos, como na advocacia, arquitetura ou programação.'
};

export function gammaPlay(s,{esc,input,select,area,btn,tracker,items=[]}) {
  const options=arr=>arr.map(x=>[x,x]);
  const g=s.sheetExperience.gamma||{};
  const draft=s.sheetExperience.gammaDraft||{};
  const page=draft.page||1;
  const van=items.filter(i=>i.source==='gamma-playtest');
  function cards(key,question,entries,current) {
    return `<fieldset class="gc-picker gc-${key}"><legend>${question}</legend><div class="gc-grid">
      ${entries.map(([id,title,path,story,stat,kicker,color])=>`
        <div class="gc-option" style="--ink:${color||'var(--gc-tone)'}">
          <label class="gc-card">
            <input type="radio" aria-haspopup="dialog" name="${key}" value="${esc(id)}" ${id===current?'checked':''}>
            <span class="gc-face">
              <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="24" cy="24" r="22" opacity=".35" stroke-dasharray="31 4 2 4"/>
                <path transform="translate(8 8)" d="${path}"/>
              </svg>
              <span class="gc-copy"><strong>${esc(title)}</strong>${kicker?`<em>${esc(kicker)}</em>`:''}</span>
              <span class="gc-mark" aria-hidden="true"></span>
              <span class="gc-story">${esc(key==='profile'?profileGuide[id][0]:story)}</span>
              <span class="gc-stat">${esc(stat)}</span>
            </span>
          </label>
        </div>`).join('')}
    </div></fieldset>`;
  }
  function setup() {
    const heading=['Perfil','Vocação','Ocupação'][page-1];
    return `<form class="vs-form" data-form="gamma-start">
      <header class="su-view-heading"><span class="su-kicker">CRIAÇÃO RÁPIDA · GAMMA · ${page} DE 3</span>
        <h2 tabindex="-1">${heading}</h2>
        <progress aria-label="Etapa de criação" value="${page}" max="3"></progress>
      </header>
      ${page===1?`
        <div class="gc-identity">
          ${input('name','Personagem',draft.name??s.name,'text','required maxlength="120"')}
          ${input('player','Jogador',draft.player??s.player,'text','maxlength="120"')}
        </div>
        ${cards('profile','Como você reage quando tudo dá errado?',Object.entries(approach).map(([id,[color,path,kicker,story,stat]])=>[id,profiles[id][0],path,story,stat,kicker,color]),draft.profile)}
      `:page===2?`
        ${cards('job','Em que você se destaca?',jobs.map(id=>[id,id,...talents[id]]),draft.job)}
      `:`
        <p>${esc(draft.name)} · ${esc(profiles[draft.profile]?.[0])} · ${esc(draft.job)}</p>
        ${cards('occupation','O que você fazia antes de entrar na Ordem?',occupations.map(o=>[
          o.name,o.name,...backgrounds[o.name],
          `Físico d${o.fisico} · Mente d${o.mente} · Emoção d${o.emocao}`,
          `${o.pv} PV · ${o.pd} PD de base`
        ]),draft.occupation||g.occupation||s.occupation)}
      `}
      <dialog class="gc-dialog" aria-label="${heading}">
        <div class="gc-dialog-head"><small>${heading} · Gamma</small><button type="button" data-dismiss aria-label="Fechar sem alterar">×</button></div>
        <h3 tabindex="-1"></h3>
        <p data-story></p>
        <div data-preview></div>
        ${page===2?`
        <div data-choice="Focado">${select('focus','Atributo',draft.focus,options(['Físico','Mente','Emoção']))}</div>
        <div data-choice="Marcial">${select('weapons','Armas',draft.weapons,options(['Históricas','Táticas']))}</div>
        <div data-choice="Perito">${select('expert','Perícia',draft.expert,gammaSkills(s).map(k=>[k.key,k.name]))}</div>
        `:''}
        <footer><button type="button" data-confirm></button></footer>
      </dialog>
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
    const node=form.querySelector('[data-preview]');
    const actions=form.querySelector('button[type=submit]').parentElement;
    if(actions.classList.contains('su-actions'))actions.classList.add('gc-actions');
    const choices=[...form.querySelectorAll('[data-choice]')];
    const dialog=form.querySelector('dialog');
    const radios=[...form.querySelectorAll('.gc-card input')];
    const controls=[...dialog.querySelectorAll('select')];
    const selected=()=>radios.find(r=>r.checked);
    let committed=selected(), pending=null, snapshot=[];
    const tint=id=>form.style.setProperty('--gc-tone',approach[id]?.[0]||'#d8b780');
    tint(page===1?committed?.value:draft.profile);
    function values(){
      const v={...draft,...fields(form,{}),page};
      if(page===3){
        v.gear=[...form.querySelectorAll('[data-gear]:checked')].map(el=>el.dataset.gear);
        form.querySelector('[data-count]').textContent=v.gear.length+' selecionado(s)';
      }
      return v;
    }
    function paint(){
      const id=pending.value;
      const v={...values(),[pending.name]:id};
      dialog.querySelector('h3').textContent=page===1?profiles[id][0]:id;
      dialog.querySelector('[data-confirm]').textContent='Escolher '+(page===1?profiles[id][0]:id);
      dialog.querySelector('[data-story]').textContent=page===1?profileGuide[id][1]:page===2?talents[id][1]:occupationGuide[id];
      for(const el of choices)el.hidden=el.dataset.choice!==id;
      const heading=title=>`<h4>${esc(title)}</h4>`;
      if(page===1){
        node.innerHTML=heading(approach[id][4])+profileGuide[id].slice(2).map(line=>`<p>${esc(line)}</p>`).join('');
        return;
      }
      if(page===2){
        node.innerHTML=heading('Como funciona')+`<p>${esc(vocationGuide[id])}</p><small>Patamares · Iniciante → Veterano → Elite → Lenda</small>`;
        return;
      }
      const demo=createGamma(s,{...v,name:'Prévia'});
      const r=reference(id,1);
      const rows=gammaSkills(demo).filter(k=>k.die!=='d4');
      node.innerHTML=heading('Nível 1 · Natureza '+r.nature)+
        `<div class="gc-dice">${[['Físico',r.fisico],['Mente',r.mente],['Emoção',r.emocao]].map(([key,n])=>`<span>${key} <b>d${n}</b></span>`).join('')}</div>
        <p><strong>${demo.resources.pvMax} PV · ${demo.resources.pdMax} PD</strong> com ${esc(v.job)}</p>
        ${heading('Perícias treinadas')}<ul>${rows.map(k=>`<li>${esc(k.name)} <b>${esc(k.die)}</b></li>`).join('')}</ul>
        <p>As demais perícias começam em d4.</p>`;
    }
    function open(radio){
      pending=radio;
      snapshot=controls.map(c=>c.value);
      if(page===1)tint(radio.value);
      paint();
      if(!dialog.open){
        if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');
      }
      dialog.scrollTop=0;
      dialog.querySelector('h3').focus({preventScroll:true});
    }
    function finish(accept){
      if(!pending)return;
      const target=pending;
      pending=null;
      if(accept){
        committed=target;
        committed.checked=true;
        save(values());
      }else{
        controls.forEach((el,i)=>el.value=snapshot[i]);
        if(page===1)tint(committed?.value);
      }
      if(dialog.close)dialog.close();else dialog.removeAttribute('open');
      target.focus({preventScroll:true});
    }
    for(const radio of radios){
      radio.onclick=e=>{e.preventDefault();open(radio);};
    }
    dialog.querySelector('[data-confirm]').onclick=()=>finish(true);
    dialog.querySelector('[data-dismiss]').onclick=()=>finish(false);
    dialog.oncancel=e=>{e.preventDefault();finish(false);};
    dialog.onclick=e=>{
      if(e.target!==dialog)return;
      const b=dialog.getBoundingClientRect();
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)finish(false);
    };
    form.oninput=e=>{if(e.target.type==='text')save(values());};
    form.onchange=e=>{
      if(dialog.contains(e.target))return;
      if(e.target.type==='radio'){
        e.target.checked=false;
        if(committed)committed.checked=true;
        open(e.target);
      }else save(values());
    };
    values();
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
