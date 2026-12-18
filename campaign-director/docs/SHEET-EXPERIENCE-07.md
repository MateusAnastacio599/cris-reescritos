# SHEET-EXPERIENCE-07 — Criação clara, escolhas de habilidades e edição guiada

Uma ficha concluída pode reabrir as mesmas nove etapas da criação, já preenchidas. Vocações passam a ser cartões pesquisáveis; atributos e perícias usam controles de passo com orçamento visível. As escolhas exigidas pelas habilidades são seleções próprias, registradas no cartão e na revisão final.

## Como usar

1. Na ficha pronta, abra **⋮ → Editar por etapas**. As escolhas atuais já estarão preenchidas. Use **Evoluir personagem** para subir de nível.
2. Em **Vocação**, pesquise pelo nome, habilidade ou perícia. Selecione um cartão e configure sua habilidade. As perícias sugeridas aparecem aqui e na distribuição; não são pontos gratuitos.
3. Em **Atributos**, use +/−. No nível 1 há um ponto: d6 → d8. Cada passo custa um ponto; reduzir um único atributo a d4 libera outro. O saldo acompanha as escolhas.
4. Em **Perícias**, confira total, gasto, saldo e limite do patamar. Proficiências incluídas ficam identificadas; uma categoria adicional custa um ponto do mesmo saldo.
5. Em **Habilidades**, pesquise cartões para aprender ou abra os aprimoramentos disponíveis. Faça as seleções solicitadas. Nas habilidades já adquiridas, mudanças de escolha entram no rascunho ao selecionar; não é necessário um segundo clique para guardá-las.
6. Confira **Revisão → Concluir alterações** para aplicar uma edição guiada. **Descartar alterações** restaura a ficha anterior. A criação nova continua salvando seu rascunho automaticamente.

O retrato mostra preparação, erro ou confirmação com nome do arquivo e miniatura. Uma substituição inválida mantém a imagem anterior. Vida/Determinação oferecem três sugestões em texto e divisão livre dos seis pontos por nível. O catálogo combina busca, categoria, PC disponíveis, carga até 1 ou itens já possuídos.

## Auditoria e decisões

- Base do trabalho: `main` após PR #55, commit `857f5cb`. Reutilizados o controlador único `sheet-vulcan-ui`, o catálogo existente (33 vocações/74 habilidades), o modelo de ficha, o decoder de retratos e a persistência existentes.
- `character_sheets`, permissões, CAS/revisões, rascunhos e sincronização continuam nos adaptadores anteriores. Nenhuma tabela, migration, dependência ou biblioteca de mídia nova. Nenhum acesso a campanhas reais.
- Reconsulta do PDF fornecido **Homebrews de ORDEM II — VULCAN, v8**, páginas 7–10, 25–37 e 67 (numeração do arquivo). A autoria, versão, origem homebrew e hash continuam nos metadados e documentação anteriores. Não são apresentados como regras oficiais. Avisos de implementação, vinculação de base e marca VULCAN saem da interface dos jogadores.
- `sheet-build.js` descreve escolhas tipadas, seus rótulos, alternativas válidas e resumos. Usa o mesmo catálogo; não cria outro motor de regras. As condições e bônus situacionais continuam sendo consultados e aplicados durante o jogo.
- `sheetExperience.vulcan.choices.byAbility[catalogId]` estende o payload atual. Campos antigos `detail`, `military`, `dedicatedSkill` e `extraAbility` são preservados ou espelhados para compatibilidade. Anotações livres anteriores não são reinterpretadas como escolhas mecânicas.
- `training()` e a validação existente recebem o objeto opcional `buildChoices`; clientes antigos que enviam apenas texto continuam aceitos. As novas seleções são verificadas antes de concluir e antes de confirmar uma aquisição. Um aprimoramento apenas disponível não concede seus benefícios nem exige sua segunda escolha.
- Arquivos de execução espelhados em raiz, `integration-main` e `dist/cris`; entradas recebem versão de cache 507. Audio Engine, Cinematic renderer e Quadro não recebem mudanças funcionais.

### Escolhas cobertas

| Habilidade | Seleção inicial | Quando aprimorada |
| --- | --- | --- |
| Mão pesada | Uma das cinco propriedades, com explicação | Segunda propriedade diferente |
| Gambiarra | Categoria de equipamento | Bônus maior ou outra categoria |
| Especialista em elemento | Elemento, exceto Medo | Resistências ou elemento adicional |
| Instinto de sobrevivência | PV/PD e atributo | Outro atributo |
| Companheiro animal | Guarda, Esperto ou Guia | Bônus, outra função ou outro companheiro |
| Para bellum | Proficiência Tática/Fogo | Outra proficiência, incluída sem gastar perícia |
| Dedicação | Perícia d10 | Outra por patamar avançado; a evolução pede a escolha ao entrar no novo patamar |
| Explorador / Criativo | Habilidade compatível, incluindo escolhas próprias dela | O aprimoramento acompanha a habilidade concedida |
| Reação | Bloqueio, Contra-ataque ou Esquiva | Mantém o tipo escolhido |
| Multifacetado / Amigão | Efeito normal | Alternativa do aprimoramento |
| Quebrar limites | Novo ponto de atributo | Efeito situacional consultável; não sacrifica recurso automaticamente |

Aprender e aprimorar são alternativas mutuamente exclusivas. Habilidades de outros perfis e iniciais indisponíveis são filtradas. Criativo mantém a restrição anterior para recursos exclusivos sem adaptação. Trocar uma habilidade concedida substitui o vínculo anterior, sem acumular poderes. A configuração da habilidade concedida aparece uma única vez no formulário do poder que a concede.

### Edição segura de uma ficha pronta

A edição guiada mantém `creation=false`. Não reconstrói inventário nem aplica o reset de recursos usado na criação nova. Enquanto as etapas são percorridas, grava apenas no journal local, marcado `guidedEdit`; o CAS não recebe estados intermediários. O indicador acessível informa que a edição está neste aparelho.

Ao confirmar, calcula a diferença entre os máximos derivados antes/depois e soma essa diferença aos valores já registrados. Assim, conserva os ferimentos e ajustes manuais; valores atuais nunca ficam negativos. Não repõe PC iniciais. IDs das habilidades que permanecem são conservados; o histórico registra a revisão com atributos, recursos, perfil, vocação e escolhas das habilidades. Inventário, lesões, traumas, condições e extensões do payload permanecem.

Atributos antigos inalterados não precisam ser redistribuídos para editar apenas o nome. Dados d20 anteriores são preservados. A revisão de atributos usa o orçamento da ficha e o limite prévio quando há compatibilidade legada; não converte números silenciosamente.

Ao reabrir um rascunho, conserva a revisão original do CAS. Se outra aba alterou a ficha, a confirmação falha com a mensagem de conflito, guardando a versão local para recuperação. Cancelar não escreve na nuvem. Importação, exclusão e evolução são impedidas durante uma edição guiada ainda aberta. Decode tardio de retrato não grava após fechar, trocar a conta/campanha ou abandonar o fluxo.

## Validação

- **887 testes automatizados aprovados** (863 anteriores + 24 novos). Casos novos incluem orçamento/cap de dados, sugestões sem concessão automática, proficiência gratuita/paga, escolhas inválidas e aprimoramentos condicionais, Criativo/Explorador com Reação, progressão de Dedicação, recuperação local, conflito de revisão, troca de conta, recursos feridos, PC/inventário e imagens inválidas.
- Verificações de módulos/imports/CSS, integração e pacote público executadas sem publicação; resultados no PR.
- **Chrome real, aplicação local com dados fictícios e servidor CAS simulado:** criação completa de Lutador em larguras 320/390 px; gasto em Luta e proficiência de Fogo; plano Resistir; upload do PNG de QA, prévia e confirmação; conclusão; reabertura por etapas e alteração de Mão pesada; consulta do cartão atualizado; descarte de uma segunda edição.
- **Desktop 1200 px no mesmo navegador:** treinamento de nível 3, busca de Criativo, concessão de Reação e seleção Esquiva, aplicadas e exibidas nas habilidades adquiridas.
- As larguras são de viewport/iframe, **não testes em aparelho físico**. Android/PWA instalado, teclado virtual e iOS precisam de homologação física. Rede, autenticação e CAS de produção não foram usados nessa validação.
- Efeitos condicionais, ataques, minijogos e bônus contextuais não são automatizados por este PR. A ficha registra e apresenta as escolhas; não há rolagem de dados nova.

## Capturas

Somente personagens e retrato genéricos de QA. Nenhuma arte privada nova incluída.

| Vocações em cartões · 390 px | Upload com confirmação · 390 px |
| --- | --- |
| ![Vocações](validation/sheet-experience-07/vocacoes-mobile.jpg) | ![Retrato](validation/sheet-experience-07/retrato-mobile.jpg) |

[Distribuição em 320 px](validation/sheet-experience-07/atributos-320.jpg) · [Habilidades no desktop](validation/sheet-experience-07/habilidades-desktop.jpg) · [Criação antes deste refinamento](validation/sheet-experience-06/creation-320.jpg)
