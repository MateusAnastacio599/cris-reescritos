export const occupations = [
  {
    "fisico": 6,
    "mente": 6,
    "emocao": 10,
    "skills": "Aptidão (Artes), Carisma, Enganação, Intuição, Ocultismo, Percepção",
    "pv": 9,
    "pd": 13,
    "nature": "equilibrada",
    "name": "Artista"
  },
  {
    "fisico": 8,
    "mente": 6,
    "emocao": 8,
    "skills": "Acrobacia, Atletismo, Disciplina, Luta, Percepção, Vigor",
    "pv": 12,
    "pd": 10,
    "nature": "física",
    "name": "Atleta"
  },
  {
    "fisico": 6,
    "mente": 10,
    "emocao": 6,
    "skills": "Aptidão (Exatas), Aptidão (Humanas), Aptidão (Burocracia), Disciplina, Inspecionar, Intimidar, Intuição, Medicina",
    "pv": 8,
    "pd": 10,
    "nature": "emocional",
    "name": "Cientista"
  },
  {
    "fisico": 8,
    "mente": 8,
    "emocao": 6,
    "skills": "Atletismo, Crime, Enganação, Furtividade, Intimidar, Máquinas, Tecnologia",
    "pv": 11,
    "pd": 9,
    "nature": "equilibrada",
    "name": "Criminoso"
  },
  {
    "fisico": 8,
    "mente": 6,
    "emocao": 8,
    "skills": "Atletismo, Disciplina, Inspecionar, Percepção, Sobrevivência, Vigor",
    "pv": 11,
    "pd": 11,
    "nature": "equilibrada",
    "name": "Desgarrado"
  },
  {
    "fisico": 6,
    "mente": 6,
    "emocao": 10,
    "skills": "Carisma, Disciplina, Enganação, Intuição, Medicina, Ocultismo",
    "pv": 8,
    "pd": 14,
    "nature": "emocional",
    "name": "Espiritualista"
  },
  {
    "fisico": 6,
    "mente": 8,
    "emocao": 8,
    "skills": "Acrobacia, Aptidão (Atualidades), Carisma, Disciplina, Inspecionar, Intuição, Vigor",
    "pv": 9,
    "pd": 11,
    "nature": "equilibrada",
    "name": "Estudante"
  },
  {
    "fisico": 10,
    "mente": 6,
    "emocao": 6,
    "skills": "Atletismo, Disciplina, Intimidar, Luta, Percepção, Vigor",
    "pv": 13,
    "pd": 9,
    "nature": "equilibrada",
    "name": "Lutador"
  },
  {
    "fisico": 6,
    "mente": 10,
    "emocao": 6,
    "skills": "Aptidão (Burocracia), Aptidão (Exatas), Carisma, Disciplina, Inspecionar, Intuição, Medicina, Tecnologia",
    "pv": 9,
    "pd": 9,
    "nature": "equilibrada",
    "name": "Médico"
  },
  {
    "fisico": 8,
    "mente": 8,
    "emocao": 6,
    "skills": "Aptidão (Tática), Atletismo, Intimidar, Máquinas, Percepção, Pontaria, Vigor",
    "pv": 12,
    "pd": 8,
    "nature": "física",
    "name": "Militar"
  },
  {
    "fisico": 10,
    "mente": 6,
    "emocao": 6,
    "skills": "Atletismo, Inspecionar, Intimidar, Luta, Máquinas, Vigor",
    "pv": 14,
    "pd": 8,
    "nature": "física",
    "name": "Operário"
  },
  {
    "fisico": 6,
    "mente": 8,
    "emocao": 8,
    "skills": "Aptidão (Atualidades), Aptidão (Burocracia), Carisma, Disciplina, Inspecionar, Máquinas, Tecnologia",
    "pv": 8,
    "pd": 12,
    "nature": "emocional",
    "name": "Profissional de escritório"
  }
];

const gains = { física: 4, equilibrada: 3, emocional: 2 };
export function reference(name, level) {
  const job = occupations.find(o => o.name === name);
  if (!job || !Number.isInteger(level) || level < 1 || level > 10) return null;
  const tier = Math.floor(level / 3);
  const hp = gains[job.nature];
  return {
    ...job, tier: ['Iniciante','Veterano','Elite','Lenda'][tier],
    pvAtLevel: job.pv + (level - 1) * hp,
    pdAtLevel: job.pd + (level - 1) * (6 - hp),
    cap: [6,8,10,12][tier], attributeCap: tier < 2 ? 10 : 12,
    bonus: tier, training: 6 + (job.mente - 6) / 2
  };
}

export function gammaView(sheet, {esc, select, input, area, btn}) {
  const saved = sheet.sheetExperience.gamma ?? {};
  const choice = saved.occupation ?? (occupations.some(o => o.name === sheet.occupation) ? sheet.occupation : "");
  const level = Number(sheet.level);
  function preview(name) {
    const r = reference(name, level);
    if (!r) return '<p>Escolha uma ocupação para consultar os valores de referência.</p>';
    return `<section class="vs-section">
      <h3>${r.name} · natureza ${r.nature}</h3>
      <p>Físico d${r.fisico} · Mente d${r.mente} · Emoção d${r.emocao}</p>
      <p>Nível 1 · ${r.pv} PV e ${r.pd} PD</p>
      <p><strong>Nível ${level} · ${r.pvAtLevel} PV e ${r.pdAtLevel} PD</strong> antes de ajustes</p>
      <p>Perícias iniciais · ${r.skills}.</p>
      <p>${r.tier} · limites de atributos d${r.attributeCap} e perícias d${r.cap} · +${r.bonus} em ferimento e trauma</p>
      <small>Com Mente d${r.mente}, ${r.training} passos por treinamento nos níveis 3, 6 e 9. Se Mente subir, revise também os treinamentos anteriores.</small>
    </section>`;
  }
  const steps = [2,3,4,5,6,7,8,9,10];
  function label(n) {
    return ['Treinamento em perícia','Habilidade de especialização','Poder geral'][n % 3];
  }
  function editor() {
    return `<form class="vs-form" data-form="gamma">
      <h2>Ocupação e especialização</h2>
      <p>Playtest Gamma · Anotações da mesa. Salvar o planejamento não altera recursos ou perícias.</p>
      ${saved.system==='gamma-quick-1'?`<h3>${esc(saved.occupation)}</h3>`:select('occupation','Ocupação',choice,[['','Sem ocupação definida'],...occupations.map(o=>[o.name,o.name])])}
      <div data-gamma-preview aria-live="polite">${preview(choice)}</div>
      ${input('specialization','Especialização da mesa',saved.specialization ?? '','text','maxlength="120"')}
      <p>Registre as escolhas combinadas com o mestre. Marcos futuros ficam no planejamento.</p>
      ${steps.map(n=>`<details class="vs-ability" ${level===n?'open':''}><summary>Nível ${n} · ${label(n)}${n>level?' · Futuro':saved['at'+n]?' ✓':''}</summary>
        ${area('at'+n,'Nível '+n+' · '+label(n),saved['at'+n],n%3?'Nome e efeito':'Perícias e passos distribuídos')}</details>`).join('')}
      <button type="submit">Salvar planejamento</button>${btn('gamma-close','Cancelar')}
    </form>`;
  }
  function summary() {
    const title = [saved.occupation, saved.specialization].filter(Boolean).map(esc).join(' · ');
    return `<section class="vs-section"><div class="vs-section-head"><h3>${title || 'Playtest Gamma'}</h3>${btn('gamma-open','Ocupação e especialização')}</div>
      ${steps.filter(n=>n<=level && saved['at'+n]).map(n=>`<details class="vs-ability"><summary>Nível ${n} · ${label(n)}</summary><p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(saved['at'+n])}</p></details>`).join('')}
    </section>`;
  }
  return {preview, editor, summary};
}
