// Presentation metadata for the adopted homebrew. No effects are executed here.
export const conditionSource=Object.freeze({id:'vulcan-status',name:'Homebrews de ORDEM II — VULCAN',version:'v8 · 09/12/2026'});
const extra={
 'dano-continuo':{effect:'Dano por rodada do tipo e com a resistência indicados pelo efeito. Aplicações do mesmo tipo aumentam o dado em um passo e acrescentam uma rodada.',duration:'Padrão de 3 rodadas; confira a duração e a resistência indicadas pelo efeito.',interactions:'Proteções não reduzem este dano; RD passiva pode reduzi-lo. O dado-base do resumo existente aguarda conferência visual do símbolo na fonte.'},
 desprevenido:{interactions:'Também se aplica contra alvos que você não possa ver.'},
 doente:{duration:'Em cada interlúdio, repita a resistência: sucesso reduz o grau em 1 e encerra em grau 0; falha aumenta em 1, até grau 4.',interactions:'As demais consequências dependem da doença.'},
 escondido:{effect:'Furtividade oposta à Percepção de um alvo, sem gastar ação. Sucesso concede ocultação leve contra ele; esse alvo fica desprevenido contra seus ataques.',duration:'O alvo pode repetir Percepção no início de cada rodada, sem ação. Ações chamativas revelam quem se esconde.',interactions:'Uma ação chamativa antes da tentativa reduz Furtividade em dois passos; esconder-se novamente na mesma rodada após se revelar também sofre a redução.'},
 fascinado:{duration:'Disciplina DT 10 no início do turno: falha perde o turno; dois sucessos consecutivos encerram. Uma ação hostil também encerra. Um aliado adjacente pode gastar uma ação para chamar sua atenção e encerrar.',interactions:'Enquanto durar, o personagem fica Abalado e Desprevenido.'},
 inconsciente:{duration:'Outro ser pode gastar uma ação para acordar o personagem. A fonte também prevê acordar de forma livre, com redução de um passo em todos os testes pela rodada.',interactions:'Confira com o mestre se o efeito que causou a inconsciência permite esse despertar.'},
 vulneravel:{interactions:'Cada acúmulo aumenta o dado de dano extra em um passo. O dado-base do resumo existente aguarda conferência visual do símbolo na fonte.'}
};
export function conditionInfo(definition){return {effect:definition.description,duration:'Conforme o efeito que aplicou a condição; não há duração universal confirmada para esta definição.',...extra[definition.id]};}
