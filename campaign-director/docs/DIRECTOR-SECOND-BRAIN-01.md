# Director: construir, preparar e mestrar

Status: proposta de produto baseada em auditoria do código em 15/12/2026. **Este documento não afirma que os recursos propostos estão implementados.** A ficha é a implementação desta rodada; o Director não foi reescrito.

## Direção

O mesmo conteúdo deve servir para criar a campanha e consultar durante o jogo. Uma página de lugar pode conter descrição, pessoas, pistas e possibilidades; a sessão referencia essa página e seleciona o necessário. Corrigir o lugar atualiza a referência, sem exigir manter outra cópia no roteiro. Um registro do que aconteceu continua datado, sem reescrever o passado quando o planejamento mudar.

Três modos de trabalho sobre a mesma campanha:

| Modo | Pergunta | Conteúdo principal |
| --- | --- | --- |
| Construir | O que existe e o que ainda estou imaginando? | Caixa de ideias, lugares, pessoas, ameaças, pistas, regras da mesa e relações |
| Preparar | O que preciso para a próxima sessão? | Abertura, situações possíveis, referências escolhidas, pendências e recursos |
| Mestrar | O que preciso saber ou acionar agora? | Cena atual, escudo contextual, atalhos, estados e captura rápida |

Esses modos não devem ser três aplicativos ou três bases duplicadas. No celular, uma coluna com gaveta de consulta e retorno à cena; no desktop, cena central e referência lateral redimensionável. Navegar numa referência nunca dispara áudio, cue ou Cinematic.

## O que o CRIS já possui

Auditoria do estado remoto do PR #50 (`f84e88e`) e de sua base `main` (`29f056d`):

- `dist/storage.js`: workspace V3 com campanhas, páginas, pastas, tags e cenas; `makePage` e `makeScene`; validação e exportação. Cada cena mantém markdown, áudio, triggers, timeline e cues.
- `dist/markdown.js`: links wiki `[[página]]` / `[[page:id|rótulo]]`, tabelas, tarefas, blocos recolhíveis e cues. Isso permite começar com modelos e referências sem trocar o editor.
- `dist/app.js`: busca por página, cena e conteúdo (Ctrl/⌘ K), navegação e modo de sessão; controles de Direção/Trilha/Cinematic já existentes.
- `dist/cloud-workspace.js`: o fluxo ativo sincroniza o payload do workspace por `director_workspaces`, revisão esperada e RPC `save_director_workspace`. Não confundir com a tabela `director_pages` da fundação SQL: sua existência não comprova que seja a persistência ativa dessas telas.
- Histórico textual e backups já existem. Timeline de áudio não equivale a cronologia narrativa.
- Não foi identificado um contrato específico e integrado de entidades de lore, backlinks indexados, cronologia narrativa, modelos por tipo e escudo contextual. Estender exige validar round-trip pela nuvem, backup/importação e versões antigas, além da UI.

## Estruturas propostas

### Caixa de ideias

Captura rápida: texto livre, uma etiqueta e estado **rascunho / proposta / adotado / descartado**. Nada vira cânone por ser digitado. Promover uma ideia a lugar, pessoa ou situação preserva a origem; não copia o mesmo texto para bases independentes. Adotar conteúdo da conversa é ação explícita do mestre, não sincronização automática do chat.

### Páginas de campanha

Tipos leves sobre as páginas existentes: lugar, pessoa, ameaça, pista, regra, evento e nota livre. Tipo serve para modelo/consulta, sem bloquear a escrita.

- Lugar: resumo em uma frase, impressão sensorial, quem está ali, o que pode acontecer, pistas e conexões.
- Pessoa: desejo, postura, modo de falar, o que sabe, vínculos e condições de mudança. Biografia longa fica recolhida.
- Ameaça: objetivo, recursos, sinais e o que faz se ninguém intervier. Possibilidades não são resultados obrigatórios.
- Pista: informação, meios possíveis de descoberta e referências. Distinguir **preparada / apresentada / percebida / interpretada**; mostrar uma pista no quadro não prova que o grupo a entendeu.
- Regra: procedimento curto, teste, consequência, fonte/versão e classificação (confirmada / reconstrução / homebrew). Resumos precisam apontar para a regra completa e a versão adotada.
- Evento: data ou intervalo, precisão conhecida, envolvidos, fonte e estado **planejado / ocorrido / rumor**. Não inventar datas exatas; calendário do mundo e data da sessão são campos distintos.

IDs estáveis identificam relações; títulos são rótulos editáveis. Backlinks podem ser derivados dos vínculos, sem escrever cópias do mesmo histórico em cada entidade. Um grafo é uma visualização futura desse índice, não o primeiro recurso obrigatório.

### Preparação da sessão

Modelo inicial, com campos opcionais:

1. Onde paramos e abertura jogável.
2. Intenções dos personagens e fios que podem reaparecer.
3. Situações possíveis: gatilho, envolvidos e escolhas abertas.
4. Pistas disponíveis e como adaptar sua descoberta sem exigir uma única solução.
5. Lugares e pessoas referenciados por ID.
6. Testes e tabelas mais prováveis, com versão de regra e consequências.
7. Áudios, imagens e Cinematics vinculados pelos controles já existentes.
8. Pendências e encerramentos possíveis.

Texto para ler em voz alta é um bloco específico. Orientação ao mestre é outro. Ambos coexistem com improvisação; o usuário não precisa preencher um formulário inteiro para escrever uma cena.

### Escudo contextual

Ao lado da cena: referências vinculadas e itens fixados. Abrir uma referência preserva posição de leitura e cena em execução. Trocar de cena não troca a música até a ação explícita atual.

Cartão de teste: **quando pedir → dado/perícia → dificuldade adotada → sucesso → custo/falha → alternativas**. Não introduzir números oficiais inexistentes. Falha não deve esconder automaticamente uma informação essencial: a decisão narrativa é do mestre.

Tabela: linhas legíveis, faixa de dado opcional, consulta manual sempre disponível. Sorteio não executa cues nem publica resultado aos jogadores. Favoritos podem incluir regras, tabelas e pessoas; limite visual e recolhimento evitam outra parede de texto.

Captura durante o jogo: uma frase com referência à cena, opção de marcar decisão ou pendência. No encerramento, revisão explícita transforma registros em acontecimentos, atualiza fios e prepara o resumo. Não promover automaticamente toda improvisação a cânone.

## Segurança e persistência

O conteúdo do mestre permanece privado. Vínculos, busca, previews e backlinks não podem vazar títulos ou trechos secretos para jogadores. Compartilhar uma pista deve reutilizar a autorização/publicação do quadro, sem criar um segundo canal automático. Antecedentes da ficha não são publicados por incluir um vínculo.

Começar avaliando metadados opcionais versionados no payload atual. Não criar tabelas apenas por conveniência de UI; também não assumir que o validador aceitar campos extras é garantia de sincronização correta. Antes de cada recurso persistente: testar serialização, save RPC, revisão/CAS, importação/exportação, troca de conta e limites de tamanho. Compatibilidade não inclui autoeditar campanhas reais.

## Sequência recomendada

| Entrega | Recorte completo | Critério observável |
| --- | --- | --- |
| DIRECTOR-SHIELD-01 | Referências laterais, favoritos e consulta de regras/tabelas nas páginas existentes | Encontrar um teste e voltar à mesma linha da cena sem trocar a reprodução |
| DIRECTOR-PREP-01 | Modelos opcionais de cena, pessoa e lugar; referências em vez de cópias | Preparar uma pequena sessão usando conteúdo reutilizável, salvar e reabrir |
| DIRECTOR-KNOWLEDGE-01 | Tipos, vínculos, backlinks, busca filtrada e caixa de ideias | Renomear uma pessoa mantém seus vínculos; proposta não aparece como fato |
| DIRECTOR-CONTINUITY-01 | Registro ocorrido, pendências, cronologia e revisão pós-sessão | Registrar uma decisão e encontrá-la por pessoa, lugar e sessão, com origem |

Começar pelo escudo é recomendação de prioridade, não autorização para implementar as quatro entregas de uma vez. Evitar engine de plugins, múltiplos editores, grafo antes de busca útil e cópia integral de Notion/Obsidian.

## Validação futura

Medir tarefas, não quantidade de recursos: tempo para encontrar uma regra, abrir/fechar um NPC, registrar uma decisão e retomar a leitura; número de cliques; preservação da posição e do áudio. Comparar a UI atual e a proposta usando conteúdo fictício idêntico. Testar desktop, mobile vertical, teclado e dados secretos. Só estabelecer metas numéricas após a linha de base; não há benchmark do escudo nesta rodada.

## Inspirações consultadas

- [LegendKeeper — páginas, referências, modelos e blocos](https://www.legendkeeper.com/help/): aproveitar padrões de consulta e reutilização, adaptados aos controles de sessão do CRIS.
- [Kanka — construir a partir do necessário e conectar registros](https://kanka.io/learn/worldbuilding): crescer a base conforme a campanha exige e registrar improvisos sem perder continuidade.
- [Sly Flourish — usar a preparação na mesa](https://slyflourish.com/using_the_8_steps_at_the_table.html): preparar situações, lugares, pessoas e pistas utilizáveis em contextos diferentes, com abertura forte e espaço para escolhas.

As fontes são referências de produto e método. A arquitetura e a sequência acima são propostas próprias para o CRIS; não comprovam recursos já implementados nem regras oficiais de Ordem Paranormal.
