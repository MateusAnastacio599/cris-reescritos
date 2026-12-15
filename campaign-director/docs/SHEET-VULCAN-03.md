# Ficha VULCAN v8 · criação e consulta

Esta entrega substitui a apresentação anterior e a base de **novas** fichas por VULCAN v8, conforme a revisão do usuário. Base de código: `main` em `dce2957` (PR #50 integrado). Não inclui o trabalho do PR #51, integrado somente na antiga branch de feature. Nenhum banco ou personagem real foi consultado ou modificado; nenhuma migration é necessária.

## Auditoria da estrutura existente

`campaign-director/backend/hub-integration.sql` mantém `character_sheets(user_id PK, campaign_id, payload JSONB, revision, updated_at)`: **uma ficha por conta**, não uma ficha por campanha. O proprietário membro pode inserir, atualizar e excluir; o operador autorizado pode consultar a campanha. A RLS e os grants existentes não mudam. Não foram criadas tabelas, novas permissões ou outra biblioteca de mídia.

`SheetRepository` em `quadro/sheet-store.js` continua sendo o caminho de persistência através do bridge existente. Cada editor captura conta, campanha e revisão; atualização/exclusão usam compare-and-swap. A fila do bridge não vira um upsert sem revisão. Conflito, conta trocada e resposta obsoleta não autorizam sobrescrita. O journal local usa conta + campanha + editor. Exportação/importação JSON e backup antes da exclusão permanecem.

O mesmo componente público é aberto por `cris.js` na área Fichas e por `quadro/board-sheet.js` no drawer Minha ficha. Não há novo personagem no snapshot do quadro, nova rota de ficha, mudança no renderer, no Audio Engine ou nas Cinematics. As cópias root, integration-main e dist/cris têm os mesmos módulos, com caminhos relativos de distribuição preservados e versão de importação 503.

O contrato anterior (`attributes`, `skills`, `aptidoes`, `resources`, `abilities`, `inventory`, retrato, identidade e texto) permanece. Novos dados ficam em `sheetExperience.vulcan`, schema 1; o snapshot de regras identifica fonte/hash/versão. Há alocações de recursos por nível, escolhas, proficiências, relações, condições, lesões/traumas, treinamentos, opções, ajustes e saldo PC. Campos desconhecidos e antecedentes anteriores sobrevivem à normalização. O histórico guarda escolhas, regras e valores antes/depois da evolução.

Fichas existentes recebem a consulta nova **sem recalcular números nem mudar a proposta de regras**. O editor anterior está em `sheet-legacy.js/.css`, disponível explicitamente para preservar a edição dos dados antigos. Em Regras, vincular VULCAN exige revisão e não recalcula o passado: mantém valores e marca `preserveLegacy`. Não existe migração automática nem renomeação silenciosa das vocações antigas. Para reconstrução completa, exporte e revise uma criação/importação explicitamente.

## Fontes lidas e decisões

Foi lido integralmente o PDF **Homebrews de ORDEM II — VULCAN**, 179 páginas, de Paola “Vulcano” Alice, versão 8, atualizado em 09/12/2026. SHA-256: `7467b4d0878f9e3536e0fef7faf11bbf967e951e483b9288b6ca3b3d92b8ac3e`. O homebrew é a base adotada pela mesa; não é rotulado como regra oficial. Le/Teorias não são opções de criação nova nesta interface; continuam apenas na compatibilidade anterior.

O HTML RPGpedia fornecido também foi lido: identifica retrato, perfil, ocupação, nível, atributos e PV/PD. Não contém CSS e scripts suficientes para reconstrução fiel. A implementação usa essa organização como referência, com CSS próprio e nenhum asset ou código copiado do RPGpedia. O PDF, seu texto integral e suas ilustrações não foram adicionados ao repositório.

| Páginas auditadas | Conteúdo e aplicação |
| --- | --- |
| 1–6 | Apresentação/índice/autoria/versão; identidade da fonte |
| 7–10 | Criação, progressão, proficiências, relações, riqueza e PC |
| 11–43 | Três perfis, 33 vocações (24 modernas + 9 Vigília), poderes e aprimoramentos |
| 44–70 | Equipamento, armas, proteções e catálogo |
| 71–110 | Testes, perícias, condições, cenas, desafios, descanso e opções de evolução; consulta resumida e registros manuais |
| 111–141 | Ameaças/bestiário; não são escolhas de criação de jogador nem um novo construtor de ameaças |
| 142–149 | Encerramento/changelog; propostas antigas não sobrescrevem as regras atuais |
| 150–179 | Fontes e modelos, incluindo ficha ilustrada; conferência visual sem publicar a arte |

| Regra | Decisão implementada |
| --- | --- |
| Atributos, p.7 | d6 inicial, +1 ponto; reduzir no máximo um atributo a d4 concede mais um. Aumentos em 2/5/8. Limite d12 é uma convenção explícita do editor, pois não há máximo inequívoco para jogadores no texto. |
| Recursos, p.7 | Físico inicia PV, Emoção inicia PD; 6 pontos livres em **cada** nível, inclusive 1. 4/2, 3/3 e 2/4 são sugestões, não restrições. |
| Perícias, p.8 | Mente atual +2 por nível, cada passo custa 1; d8 inicial, d10 em 4, d12 em 7/10. Aumentar Mente amplia o orçamento disponível; pontos não gastos podem ser usados em Editar perícias. |
| Patamares e treinamento | Patamares 1/4/7/10; treinamento 3/6/9. Aprimoramento natural 4/7/10, p.103, é opcional, desligado por padrão e sem concessões retroativas. |
| Habilidades | 28 de perfil +33 de vocação +13 gerais =74 registros com efeito resumido, aprimoramento e página. Dedicado, Militar, Explorador, Criativo e Quebrar Limites têm escolhas concretas. Criativo não concede reservas iniciais de outro perfil. |
| Passivas determinísticas | Recursos de Guardião, Oportunista, Resoluto e Cientista aprimorado; riqueza Magnata; capacidade de relações Amigão; orçamento Quebrar Limites; exceção d10 de Dedicado. Outras condições contextuais continuam descritas para aplicação pela mesa. |
| Percepção | Núcleo p.72 associa a Emoção; modelo p.159 diverge para Mente. Novas fichas usam o núcleo; antigas preservam seu atributo. Intuição permanece Emoção. |
| Equipamento | 75 linhas gerais únicas após deduplicar PEM +2 pacotes de munição =77 entradas. O cabeçalho do livro diz 76; não foi usado como contagem confiável. Recomendações de vocação não concedem equipamento nem pontos grátis. |
| Armas/proteções | Fórmulas gerais e 38/10 propriedades; repetições específicas e incompatibilidades validadas. Fórmula prevalece sobre exemplos contraditórios. Custo mínimo zero impede gerar PC negativos a favor do jogador. Dano especial, munição e condições podem ser detalhados manualmente. |
| Carga / riqueza | Carga considera quantidade e mochila; Fraco acima da capacidade, Sobrecarregado acima do dobro. NR inicia em1 e aumenta por patamar; saldo inicial 5×NR. Compras gastam saldo; remover item em jogo não inventa reembolso. Ajustes/ganhos exigem motivo. |
| Relações | Orçamento Emoção, modelo até3 por pessoa; concessão por cena e invocação por sessão são orientadas no texto e controladas manualmente. |
| Divergências | Refeição rápida d4/p.58 versus d6/p.84 e Professor aprimorado (dois treinamentos versus PA10) ficam sinalizados para decisão da mesa; nenhum resultado arbitrário foi automatizado. |
| NEX / rituais | NEX independente, manual 0–100 para compatibilidade. Não inventa catálogo de rituais nem completa trechos especulativos/inacabados. |

“Usar a base do documento” não significa automatizar integralmente todo combate, recuperação, ameaça ou decisão narrativa. Os efeitos estão consultáveis; bônus contextuais, PA variáveis, ações de cena, consumo de recursos e consequências de condições exigem aplicação pela mesa. Rolagem local mostra dados básicos, soma, RA/RB; não envia dados a jogadores e não anuncia sucesso/crítico sem contexto.

## Experiência e guia curto

A consulta tem retrato pequeno junto da identidade, atributos/PV/PD próximos e abas Perícias, Habilidades, Equipamento, Relações, História e Regras. Em celular as abas ficam em duas linhas; o conteúdo continua vertical e não tenta caber inteiro em 9:16. Desktop usa identidade à esquerda e consulta à direita. Cor de destaque por perfil, editável; sem fonte de cartaz ou decoração dominante.

1. Abra **Fichas** ou **Quadro → menu CRIS → Minha ficha**. Sem ficha salva, inicia a criação VULCAN de nove etapas.
2. Escolha identidade/retrato, perfil e vocação. Em História e antecedentes, anote origem, vínculo e motivação; são narrativa opcional, não vantagens oficiais inventadas.
3. Distribua atributos e perícias; escolha proficiências, PV/PD por nível e habilidades. Em nível inicial elevado, registre treinamentos anteriores sem inventar sessões passadas.
4. Escolha itens no catálogo ou monte arma/proteção; confira PC/carga. Revise e conclua. **Salvar rascunho** permite interromper antes da conclusão.
5. Na consulta, toque numa perícia para rolar, use PV/PD e reservas manualmente, expanda habilidades para ler efeito/aprimoramento/página. **Editar personagem** permite retrato, história e antecedentes. **Habilidades → Personalizar** registra conteúdo próprio, identificado como homebrew da mesa.
6. **Habilidades → Evoluir** apresenta o próximo nível, ganhos e escolhas; revise, aplique ao rascunho e salve. O déficit de ferimentos é preservado. História guarda o registro. **Regras** oferece consulta, cor, opções/ajustes, importação/exportação e vínculo explícito para fichas anteriores.
7. Em conflito, exporte o rascunho e recarregue a nuvem para reconciliar. Não há botão para sobrescrever outra revisão à força. Retratos são escolhidos pelo usuário; uma prévia WebP de até720px fica no payload com a RLS existente.

## Validação

824 testes automatizados aprovados, incluindo 28 VULCAN novos e 24 de compatibilidade anterior. Cobrem as33 vocações, orçamentos/limites, passivas, escolhas especiais, propriedades repetíveis, aquisições/carga, relações, avanço sequencial, ferimentos, snapshots, opções, payload futuro/inválido, XSS, campos desconhecidos, rascunhos, conflitos e respostas obsoletas. Não são prova de homologação do banco real nem de fidelidade de cada efeito contextual.

No Chrome real, a fixture usa os componentes/repositório/CAS reais com adaptador Supabase simulado, atraso de70ms e identidades descartáveis. Não acessa campanhas reais. Foram exercitados:

- Criação completa de Noa Reis: Analista/Cientista, Físico d8, Mente/Emoção d6, Pesquisar d8, alocação4/2, Lanterna; conclusão com12PV/8PD.
- Upload real pelo seletor do retrato genérico de QA e conversão canvas/WebP.
- Evolução1→2, Mente d8, recursos3/3, Medicina d6; resultado15PV/11PD; relação Mentora com2pontos e salvamento.
- Larguras320/390/1200; em320 o documento mediu305px de viewport útil e305px de conteúdo, sem overflow horizontal.
- Conflito de revisão induzido: tentativa de save recusada, rascunho mantido; reabertura ofereceu nuvem/rascunho.
- Rota Fichas real com personagem legado fictício (sem conversão); drawer real no quadro, fechamento e manutenção das duas notas de teste.

Capturas em [validation/sheet-vulcan-03](validation/sheet-vulcan-03/), todas com dados fictícios. O retrato é um pictograma de teste, não uma arte definitiva. As telas incluem a barra do ensaio para evidenciar a simulação. Antecedentes e habilidade personalizada também foram preenchidos e salvos no Chrome em390px; a habilidade ficou identificada como homebrew da mesa. Isso não se confunde com homologação física.

Pendente fora deste ambiente: Android/PWA físico, teclado virtual, leitor de tela e Supabase autenticado com duas contas reais. Esses testes devem ser feitos em homologação, sem alterar personagens de campanha. A fixture gerada contém mocks de autenticação e **não deve ser publicada**. Build/audit de Pages exclui fixtures, testes, docs e backend.

Comandos executados: `npm --prefix campaign-director test`, `npm --prefix campaign-director run check`, `node campaign-director/scripts/check-integration.mjs`, build/verify/audit do artefato Pages. A entrega é PR em rascunho, sem merge, deploy ou migration automática.
