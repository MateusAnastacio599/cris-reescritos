# Studio · controles e importação de mídia — 30/11/2026

Base: `0ffc562` (merge do PR #38). Branch: `fix/studio-controls-media-followup`. [PR #39, em rascunho](https://github.com/MateusAnastacio599/cris-reescritos/pull/39). Implementação: `39ff53e85f44add705700a0a04a8381154f72a4d`.

## Solicitação e diagnóstico

O mestre relatou seleção de WebM sem resposta visível, presets que voltam a “Personalizado”, ações encostadas, números grandes e excesso de texto na seção Cinematic do roteiro.

**Confirmado por código e regressão:** os seletores de movimento, instabilidade e iluminação aplicavam o perfil e reconstruíam o painel sem selecionar a opção correspondente. O painel agora deduz o perfil dos valores salvos. Ajustes manuais mostram Personalizado imediatamente, sem gravar metadados paralelos ou alterar o renderer; IDs aleatórios das luzes não afetam a comparação.

**Confirmado por código e regressão:** o cartão de arquivo substituía seu estado temporário ao terminar a tentativa, sem transportar a falha capturada pelo importador. Agora a falha permanece junto ao seletor, com `role=alert`, até uma nova tentativa ou mudança de camada. Falhas de leitura lançadas também são capturadas; uma importação recusada preserva o vídeo anterior. Tentativa durante carregamento informa a indisponibilidade, em vez de retornar silenciosamente.

**Ainda não confirmado:** por que o WebM específico do usuário foi recusado. O arquivo não foi disponibilizado. A fixture VP9 alpha real passa na primeira chamada do importador, porém isso não comprova funcionamento do seletor nativo no computador do usuário. Permanecem os limites existentes: VP9 com alpha e sem áudio nas camadas, PNG de fallback compatível, até dois vídeos e limites de duração/dimensões/tamanho. Nenhum limite ou verificação foi removido para aparentar sucesso.

## Alterações

- Perfis de câmera, instabilidade e luzes mantêm seleção após reconstrução/reabertura baseada nos valores; divergências reais exibem Personalizado.
- Menu de opções com espaçamento, ações comuns em ícones com nomes acessíveis e títulos; exclusão e diagnóstico continuam identificados por texto.
- Campos numéricos com largura de até 92 px, fonte de 12 px e unidade separada. Alvos de interação preservados.
- Cartões de mídia e botões dos enquadramentos ganham espaçamento e quebra de linha.
- Painel de direção mostra apenas **Cinematic ▸** inicialmente. Expandir revela seleção principal, prontidão e configurações existentes. A preferência de abertura dura enquanto a mesma cena está em memória; não altera o documento da campanha. A cue permanece responsável por Disparar.
- Entradas CSS/JS e imports do grafo UI atualizados para `studioux01c`, preservando versões do renderer e protocolo.

## Evidências e limites

- `npm test`: **661/661 aprovados**. Onze regressões novas: perfis, handlers que remontam painéis, primeira anexação de WebM válido, falhas de formato/fallback/renderização/busy, preservação da associação anterior, mensagem persistente/limpeza por contexto e disclosure do roteiro.
- `npm run check`: aprovado.
- `node scripts/check-integration.mjs`: aprovado.
- Testes do importador utilizam bytes reais de `iris.webm`/`iris.png`, com renderização e callbacks simulados. Testes dos painéis/cartões utilizam DOM mínimo de teste. Não são homologação visual, decoder real ou dispositivo físico.
- Browser: tentativa de abrir o servidor isolado recebeu `ERR_CONNECTION_REFUSED`; observação subsequente foi bloqueada pela política do browser. Não houve teste visual ou captura nova nesta execução. Capturas de entregas anteriores não são reapresentadas como evidência das alterações atuais.
- Windows, Android/PWA, importação nativa e o arquivo original do usuário seguem necessários. SQL/RLS e sincronização real entre computadores (G-33) permanecem pendentes. Nenhuma campanha, Storage, Audio Engine, renderer, transporte ou autenticação foi alterado.

## Homologação curta

1. Em campanha fictícia, selecionar camada PNG e anexar WebM VP9 alpha válido. Conferir nome/estado, prévia, salvar, fechar e reabrir.
2. Repetir com arquivo inválido e fallback incompatível: erro deve aparecer junto ao arquivo, preservar mídia anterior e limpar após tentativa válida. Testar o WebM originalmente recusado e registrar o erro exato se ocorrer.
3. Em Câmera, selecionar Tensão crescente; alternar abas/reabrir. Conferir rótulo e efeito. Alterar intensidade manualmente: Personalizado. Repetir movimento e perfil de luz.
4. Conferir menu de ícones, exclusão com confirmação, backup e ordenação; campos com vírgula e porcentagem; teclado, zoom 125%/200% e viewport estreito.
5. No roteiro, conferir Cinematic recolhido. Abrir, consultar prontidão, trocar principal e fechar; disparar pela cue existente. Repetir no Android/PWA.

Nada foi marcado Concluído. Não houve merge ou publicação.
