// Table labels/ranges explicitly supplied by the table. Effects remain editable;
// Effects transcribed by the user; no mechanical side effects.
export const consequences={
 injuries:[['1–4','Morte Súbita'],['5–9','Morte Lenta'],['10','Laceração Profunda'],['11','Sem Olho'],['12','Sem Mão'],['13','Sem Pé'],['14','Tendão Comprometido'],['15','Músculo Comprometido'],['16','Órgão Interno Comprometido'],['17','Órgão Sensorial Comprometido'],['18','Cicatrizes Assustadora'],['19','Contusão'],['20+','Surto de Adrenalina']],
 traumas:[['1–4','Colapso Total'],['5–6','Transtorno de Estresse Pós-Traumático'],['7–8','Degradação Cognitiva'],['9–10','Mácula Psíquica'],['11–12','Chaga da Alma'],['13–14','Retração Defensiva'],['15–17','Pânico'],['18–19','Estupor Catatônico'],['20+','Injeção de Ânimo']]
};
for(const [group,rows]of Object.entries(consequences))consequences[group]=rows.map(([range,name],i)=>({id:`${group}-${i}`,range,name}));
const effects={
 injuries:[
 'Você morre! Hora de criar um personagem novo.',
 'O ferimento é fatal. Você recupera 1 PV e, se estava inconsciente, acorda, podendo agir na rodada seguinte. Ao fim dela, você morre. Nenhum efeito pode impedir isso. Use esse tempo para um último ato heroico ou suas últimas palavras.',
 'Uma ferida reduz sua capacidade física. Perde 2 PV. Você pode ter este ferimento permanente mais de uma vez; seus efeitos se acumulam.',
 'Você perde o uso de um olho. Sofre −1 em Percepção e Pontaria.',
 'Você perde o uso de uma mão ou de um braço, decepado ou inutilizado. Só pode empunhar um item e, em tarefas que precisam das duas mãos, sofre uma redução de passo ou até mesmo falha automaticamente, a critério do mestre.',
 'Você perde o uso de um pé ou de uma perna, decepado ou inutilizado. Sofre duas reduções de passo em testes da ação movimentar-se e em testes de perseguição a pé.',
 'Um tendão tem sua capacidade reduzida, diminuindo agilidade e flexibilidade. Sofre −2 em Acrobacia.',
 'Um músculo tem sua capacidade reduzida, diminuindo força e rapidez. Sofre −2 em Atletismo.',
 'Um órgão interno, como coração, pulmão ou fígado, tem sua capacidade reduzida. Sofre −2 em Vigor.',
 'Um órgão sensorial, como olho, ouvido ou nariz, tem sua capacidade reduzida. Sofre −2 em Percepção.',
 'Sofre −2 em Persuasão, mas recebe +1 em Intimidar.',
 'Reduz seu Físico em um passo até o fim da cena.',
 'O ferimento não deixa sequelas e causa um surto de adrenalina que faz você recuperar 1 PV!'],
 traumas:[
 'Sua mente sucumbe perante o horror. Seu corpo continua vivo, mas torna-se uma casca oca… Hora de criar um novo personagem.',
 'Sempre que você sofre dano emocional, aumenta esse dano em +1.',
 'O medo corrói sua capacidade de raciocínio. Sofre −1 em Mente.',
 'Sua visão de mundo se torna mais cinzenta. Sofre −1 em Emoção.',
 'Algo em seu espírito se quebra. Perde 2 PD.',
 'O trauma faz você se retrair e evitar contatos sociais. Sofre −2 em Persuasão e Intuição.',
 'Recebe um dado de pavor.',
 'Perde sua ação na próxima rodada.',
 'O trauma não deixa sequelas e causa uma injeção de ânimo que faz você recuperar 1 PD!']
};
for(const [group,rows]of Object.entries(consequences))for(const [i,row]of rows.entries())row.effect=effects[group][i];
consequences.injuries[10].name='Cicatriz Assustadora';
