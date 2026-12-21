# OP2-PROGRESSÃO-01 — homologação de B1/B2 e preparação para B3

## Estado verificado

O PR #59 já estava encerrado e integrado quando esta revisão começou. A `main` contém o merge `12f0d13`, incorporando `84f9f3d`. Esta revisão não executou merge, publicação, migration ou alteração de personagens de produção. As correções permanecem na mesma branch `feature/op2-progressao-01-b1-b2`, com PR complementar para revisão, pois o PR original não pode receber novos commits como um PR aberto.

Foram conferidos os 22 arquivos do diff original: seis fontes de runtime, suas 12 cópias já existentes, dois arquivos de testes, guia e workflow. As três superfícies tinham conteúdo idêntico em cada um dos seis grupos de runtime. Não há outra ficha nem motor paralelo.

## Resultado da auditoria

- O preparador de gravação clona o payload. Suas únicas adições são contratos e metadados de aquisição em habilidades, melhorias e poderes existentes. Um teste remove apenas essas adições e compara todo o restante com o original, incluindo histórico e campos desconhecidos.
- Não há recálculo de atributos, perícias, PV, PD ou recuperação de recursos por simplesmente acrescentar contratos. Ganhos passados ausentes permanecem desconhecidos. NEX não é adicionado a quem não tinha o bloco paranormal.
- IDs, descrições, custos, fontes históricas, escolhas e extensões existentes são preservados; os registros legados não recebem uma origem de criação presumida. Aquisições atuais já presentes não são substituídas.
- Adoção pré-OP2 segue o adaptador existente: conserva valores e arquiva referências anteriores, acrescentando vínculos de catálogo reconhecidos. Isso deve ser distinguido do preparador aditivo de gravação; não é uma migração silenciosa de valores passados.
- Resolução por domínio usa ID/versão e interpretação arquivada. Snapshots conflitantes ou versões desconhecidas não viram automaticamente uma versão padrão. Reordenação de chaves pelo JSONB não causa incompatibilidade.
- Mantidos o autosave serializado, CAS por usuário/campanha/revisão, bloqueio em conflito, diário local e recuperação. Repetir salvamento, prévia ou reedição não concede novamente habilidades. Chaves duplicadas geram erro, sem remoção silenciosa.
- O catálogo privado, suas permissões e os módulos de conjuração não foram alterados.

## Correções diretamente relacionadas a B1/B2

1. **Perda de escolhas textuais na reedição.** A recomposição dos slots de perfil/vocação sobrepunha `choice` com texto vazio gerado. Reproduzido em chamada do motor e edição guiada de nome. Agora o registro anterior prevalece; resumos de escolhas estruturadas continuam sendo atualizados pelo mecanismo existente. IDs, descrições, aquisição, atributos, perícias e recursos gastos são preservados.
2. **Triagem de versão futura sem metadados gerais.** `compatibility` retornava sucesso antes de inspecionar aquisições se faltasse `sheetExperience`. Agora verifica suas versões também nesse formato, de modo que a interface oferece exportação do original e não inicia o escritor.
3. **Containers e envelopes inválidos.** Valores como `contracts: false` ou `sheetExperience: []` podiam passar por verificações de presença. Agora geram incompatibilidade antes de qualquer normalização/gravação. Não são substituídos por defaults.
4. **Limite após enriquecimento.** A verificação de tamanho ocorria antes da adição de metadados. Uma ficha perto do limite podia ultrapassá-lo. O repositório agora verifica novamente o limite de comprimento serializado já usado pelo cliente antes de chamar o cliente de banco; não altera ou corta o payload para fazê-lo caber.

5. **Concessão duplicada em ficha com slot ausente.** Uma habilidade de catálogo existente, mas sem `vulcanSlot`, podia ser mantida e novamente concedida na reedição. Se a aquisição já comprova o slot inicial, apenas o marcador é restaurado, preservando ID e origem. Sem essa evidência, a recomposição é bloqueada e pede revisão do vínculo; não duplica, apaga ou inventa uma origem. Esse legado ambíguo precisa de reconciliação antes da edição guiada; leitura, exportação e dados existentes continuam preservados.

Cinco novos testes iniciais falharam contra o conteúdo original e passaram após as correções. As demais regressões documentam preservação integral, clientes de versões distintas e o contrato reservado a B3. Comentários obsoletos e uma importação não utilizada do adaptador legado também foram corrigidos, sem mudança visual.

## Clientes antigos já abertos

Os seguintes casos foram executados com o repositório/autosave atuais e uma simulação do protocolo CAS do cliente anterior; não se trata de homologação de dois navegadores ou de duas versões físicas do aplicativo:

| Cenário | Resultado |
| --- | --- |
| Cliente antigo lê revisão N; cliente novo grava a evolução em N+1; antigo tenta gravar N | Conflito; evolução vencedora preservada e rascunho local antigo recuperável. |
| Cliente antigo compatível grava primeiro, antes de outro dispositivo alterar a revisão | Aceito pelo protocolo existente; o cliente novo acrescenta metadados depois, sem ganhos retroativos. |
| Cliente atual encontra um contrato futuro | Preserva/exporta e bloqueia gravação. |
| Cliente anterior sem triagem de contratos lê uma revisão atual com contrato futuro | O CAS, isoladamente, não impede gravar essa revisão. A simulação confirma esse limite; o servidor não é um gate de versão de cliente. |

Consequência: CAS resolve concorrência, não autorização de regras nem compatibilidade de todos os builds antigos. B3 precisa definir uma política explícita de atualização de clientes antes de ativar dados especializados. Avaliar o versionamento do envelope já reconhecido pelos clientes anteriores ou outro requisito mínimo de cliente, testar todos os pontos de entrada e não presumir que instruir um reload, sozinho, constitua segurança no servidor. Concessões autoritativas de mestre exigirão validação adequada, conforme o escopo futuro aprovado.

## Homologação funcional e limites

A suíte existente foi reexecutada antes das correções: 936 testes aprovados. Foram acrescentados doze testes de revisão. Resultado local final: 948 testes principais aprovados (936 anteriores e 12 novos), mais 12 testes do catálogo. Sintaxe, imports, integração e pacote estático foram verificados sem publicação. A execução de CI está no PR complementar.

Fluxos automatizados cobertos: criação, reabertura, reedição, evolução sequencial até 10, PV/PD já gastos, compatibilidade de ficha antiga, importação/recuperação, com/sem paranormal, versões por domínio, ausência de concessões duplicadas, falha de rede e conflito de revisão. Os testes exercitam o DOM real do componente com JSDOM e adaptadores de transporte fictícios. Há também 12 testes isolados do catálogo, sem acesso ao banco de produção.

Foi feita nova tentativa de navegação com o navegador real disponível para `http://127.0.0.1:8765/sheet-mobile.html`, servido somente por uma prévia local descartável. A navegação retornou `ERR_CONNECTION_REFUSED`; a tentativa de observar a aba foi recusada pela política de acesso do navegador. Não houve contorno da política nem publicação da prévia. **Homologação visual desktop/mobile e teste físico Android/PWA não estão concluídos.** Nenhuma aparência foi alterada nesta revisão.

## Preparação para B3

| Necessidade | Situação em B1/B2 | Trabalho que continua sendo B3 |
| --- | --- | --- |
| Uma vocação especializada por personagem | Um objeto opcional `contracts.vocation`, não uma coleção de vocações ativas. | Associação efetiva e validação da identidade/versão contra definições aprovadas. |
| Habilidades nos níveis 1 e 5 | Marcos representáveis com nível e IDs de habilidades. | Desbloqueio automático e idempotente, incluindo criação já acima do marco. |
| Independência de Treinamentos | Marco exige `consumesTraining: false`; origens são distintas. | Não registrar esses desbloqueios como Treinamentos ou aprimoramentos naturais. |
| Mecânicas diferentes | `choices`, `state` e campos extensíveis preservados. | Validadores específicos por vocação, sem impor posturas a todas. |
| Substituição sem acúmulo | Contrato pode referenciar origem/associação; não há substituição executável. | Prévia e confirmação explícitas; identificar exatamente as concessões do vínculo anterior. Não apagar habilidades da mesma natureza obtidas por Treinamento ou recompensa. |
| Histórico e escolhas anteriores | Histórico existente aceita eventos/snapshots e metadados são preservados. | Evento de troca com referências/versionamento, escolhas e concessões anteriores, sem reescrever o passado. |
| Espadachim v1.1 | Caso de teste representa requisitos de katana, efeitos, custos e marcos 1/5 como dados opacos. | Cadastro e associação após aprovação; nenhum ataque, postura ou consumo é executado aqui. |

A estrutura é uma base para B3, não sua implementação. Antes de ativar a próxima entrega, definir:

- Fonte única da vocação ativa entre o campo legado e o novo vínculo; política de substituição, sem benefícios cumulativos implícitos.
- Referências estáveis de associação/marco nas concessões, permitindo remover/desativar apenas o que aquela associação concedeu.
- Evento de troca e preservação das escolhas antigas; tratamento de quem já está nos níveis 5–10.
- Política de atualização/compatibilidade de clientes antigos e validação das definições aprovadas.
- Critérios de homologação visual em navegador acessível e, antes de liberar uso mobile, teste físico aplicável.

Não é necessária uma nova ficha ou uma tabela paralela de personagens para isso. Não se recomenda criar migrations especulativas nem implementar B4/B5 para antecipar essas decisões.

## Parecer

O PR #59 já está na `main`; não há mais um merge pendente desse PR para recomendar. A revisão encontrou defeitos de preservação e de validação de contrato, portanto recomenda integrar **primeiro o PR complementar corretivo**, após seus checks passarem e revisão humana. B3 pode ser planejada sobre essa base corrigida, com os pontos acima resolvidos antes da ativação. A consolidação funcional não deve ser apresentada como homologação visual concluída ou como proteção de versão garantida pelo servidor.
