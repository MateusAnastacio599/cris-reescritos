# OP2-GRIMÓRIO-ATIVAÇÃO-01 — NO-GO

Auditoria em 22/12/2026. Nenhuma migration remota, autorização ou ficha foi escrita. Não há evidência Auth/PostgREST real suficiente para ativação. Não solicitar instalação enquanto os critérios abaixo estiverem pendentes.

## Estado real

Main remota `40058dc30eb0b8710b9aabf40a01a526b49eb835`, PR #66 integrado. Tree `126d98a4634022d37d573e314ee261cb4571308d`, idêntica ao checkout inicial. #61–#65 já integrados. Nova branch exclusiva: `feature/op2-grimoire-activation-01`.

O projeto conectado foi identificado por correspondência com `campaign-director/dist/cloud-config.js`. Consultas administrativas somente SELECT e transações READ ONLY. Ledger remoto contém 13 migrations, encerrando em `20261221150441_op2_ritual_catalog`. As migrations abaixo NÃO constam; os objetos correspondentes também foram consultados e estão ausentes.

| Migration | Domínio | Dependências | Estado remoto |
| --- | --- | --- | --- |
| 20261221150441_op2_ritual_catalog | Catálogo privado | schema cris_private; papéis PostgreSQL/Supabase | Instalada |
| 20261222125458_op2_grimoire_authorized_read | Consulta/autorização | catálogo, auth.uid/auth.users, campaigns, campaign_members, character_sheets, can_access_campaign(uuid,boolean) | Pendente; ambas RPCs e tabela de grants ausentes |
| 20261221211328_op2_specialized_vocations_guard | B3 | estrutura de campanha/ficha e Auth | Pendente |
| 20261222030224_op2_specialized_vocations_rls_guard | B3-H | B3 instalado e RLS de character_sheets | Pendente |
| 20261222125505_op2_vocation_readiness_diagnostics | Diagnóstico de vocações | B3 e B3-H | Pendente |

A migration do Grimório foi lida integralmente: nenhuma referência a funções B3/B3-H, nenhum trigger de ficha, nenhuma mudança de opt-in de vocações. Os objetos de campanha, Auth e a função can_access_campaign existem no remoto; sua definição corresponde à foundation do repositório. Logo, a instalação e homologação do Grimório podem ser separadas das vocações. **Não executar db push geral**, que aplicaria outras pendências.

## Integridade remota conferida em leitura

- 110 rituais, 110 IDs e 110 slugs distintos; 330 variantes.
- Versão `0.4.0-preliminar`.
- Comparação com source_document/source_record: 110/110 rituais e 330/330 variantes exatos; campos de efeito completo/metade, elementos, tags, círculo, nível e custos preservados.
- 0 rituais expostos/ativados/aprendidos por padrão; 0 variantes enabled.
- 220 variantes não básicas continuam desabilitadas na fonte e sem efeitos/custos inventados.
- 2 overrides de custo; half_once/half_skip_on_completion preservados.
- RLS e FORCE RLS nas quatro tabelas privadas. anon/authenticated sem SELECT/INSERT/UPDATE/DELETE e sem EXECUTE no importador. service_role tem privilégios administrativos de catálogo: nunca usar essa chave no cliente.
- SHA da fonte persistida: `d7ab651c2f645c4b12a5d5247ab25b048278c1acf587115e5b0e59c76e0150fb`.

A consulta por RPC ainda NÃO foi validada em produção, pois não está instalada. Nenhuma enumeração de pessoas, conteúdos de fichas ou tokens foi exportada. Conteúdo privado não integra o PR.

## Ambiente e impedimento concreto

Somente um projeto Supabase acessível, o conectado ao CRIS, e zero development branches. Nenhum ambiente externo isolado pré-existente identificado; não foi criado projeto pago nem solicitado custo presumindo organização.

Executor sem Docker/Podman/socket Docker, postgres/psql ou CLI pré-instalada. A alternativa nativa foi investigada nas documentações oficiais e tentada: instalação npm isolada de `supabase@3.7.0` bem-sucedida; `--help`, `stack start --help` e init executados. A opção atual é `SUPABASE_EXPERIMENTAL_STACK_ENABLED=1` (o alias antigo é deprecated). Stack descartável inicializada em pasta separada; nenhum link remoto foi criado.

Comando de start nativo falhou antes de iniciar PostgreSQL: downloads dos manifests de postgres `17.12.0.009-r0` em `github.com/supabase/slim-services/releases/...` e `supabase-cli-artifacts.s3.us-east-1.amazonaws.com/postgres/...` retornaram `getaddrinfo EAI_AGAIN`. O próprio CLI tentou o fallback oficial. Sem alteração de proxy/DNS/TLS, túneis ou contorno. Auth e PostgREST não iniciaram.

Ação que permite continuar: executar o kit em máquina Linux/macOS suportada com acesso autorizado aos hosts de artefatos (ou Windows com Docker), ou disponibilizar um projeto de homologação vazio expressamente autorizado. Acesso ao npm sozinho não permite baixar os serviços. Não usar produção para substituir esse ambiente.

## Procedimento reproduzível — stack local vazia

Em máquina autorizada, com Node 20+ e acesso aos hosts oficiais, fora do checkout para não executar migrations pendentes automaticamente:

```bash
mkdir cris-grimoire-qa
cd cris-grimoire-qa
npm install --save-exact supabase@3.7.0
export SUPABASE_EXPERIMENTAL_STACK_ENABLED=1
npx supabase --help
npx supabase stack start --help
npx supabase init
npx supabase stack start --runtime native --stack grimoire-activation-01 --exclude realtime,storage,functions,studio,mail,analytics,pooler --eager
npx supabase status --help
npx supabase status --stack grimoire-activation-01 -o env
```

Guardar a saída de status somente em arquivo privado com permissões restritas: contém credenciais locais. Não colar tokens em PR/logs. Para Docker, usar outra pasta/stack nova e `--runtime docker`; nunca converter ou destruir stack existente que contenha dados úteis.

No checkout desta branch:

```bash
npm ci --prefix tools/op2-grimoire-activation
# Preencher em terminal privado, com os valores da stack LOCAL:
export QA_SUPABASE_URL='http://127.0.0.1:PORTA_API'
export QA_DATABASE_URL='postgresql://postgres:SENHA_LOCAL@127.0.0.1:PORTA_DB/postgres'
export QA_ANON_KEY='CHAVE_ANON_LOCAL'
export QA_SERVICE_KEY='CHAVE_SERVICE_LOCAL'
export QA_DISPOSABLE_STACK='grimoire-activation-01'
export GRIMOIRE_SOURCE='/caminho/privado/Grimorio_Reescritos_OP2_v04_progressao.json'
node tools/op2-grimoire-activation/homologate.mjs > /caminho/privado/grimoire-backend-report.json
```

O runner também aceita o SQL privado gerado pelo importador existente; extrai só JSON/SHA e chama o importador parametrizado, sem executar SQL arbitrário do arquivo. Valida o catálogo de 110 entradas e o SHA auditado. Requer base vazia, Auth vazio e postgres, além de endpoints loopback; recusa destinos externos. Não é instalador de produção. Se a execução falhar, conservar erro privado, diagnosticar e recomeçar em outra stack vazia, sem reaplicar bootstrap numa base parcialmente preenchida.

Ordem dentro do runner: Auth do Supabase já em execução → trechos exatos da foundation para campanhas/membros e de hub-integration para fichas → migration do catálogo → importação parametrizada da cópia autorizada → somente migration de leitura autorizada → reload PostgREST → três contas fictícias via API administrativa Auth e login por senha via Auth real → campanhas/ficha descartáveis → testes por HTTP com JWTs reais. Não instala B3/B3-H nem substitui auth.uid.

O runner compara 110 rituais paginados, totais/IDs, 330 variantes, efeitos/custos/requisitos/elementos com linhas persistidas. Testa nome/descrição, todos os elementos/círculos e limites de nível, grant nominal e por campanha, revogação, negação de anônimo/jogador/fora da campanha, SQL direto e schema privado, remoção de membro e snapshots integrais de catálogo/ficha. A saída BACKEND-PASS-UI-PENDING jamais significa GO. Código preparado e checado sintaticamente; **não executado contra stack real nesta sessão**.

## Interface existente — gate manual após backend

Usar checkout isolado do site e a mesma aba Paranormal → Grimório, configurando apenas o client Supabase do preview para a stack local. Não publicar essa configuração, chaves ou dataset. Não usar a sessão do site de produção com os tokens fictícios.

1. Login fictício mestre; abrir Grimório; total 110 e paginação sem repetição. Conferir busca por nome/descrição e filtros reais. Abrir resultado: nome, elemento, círculo, nível, PA, PD, requisitos e efeitos completo/metade; variantes em revisão só na administração.
2. Jogador sem grants: estado vazio autorizado, distinto do erro de servidor. Conceder somente uma consulta BASICO pelo mestre; jogador vê exatamente essa definição, nenhuma aprendizagem ou efeito aplicado. Revogar e atualizar: some da consulta.
3. Tentar contas/campanhas trocadas e erro de conexão; preservar mensagens existentes e retorno da navegação. Desktop e mobile 320/390 px, teclado e rolagem; registrar capturas reais fictícias e erros de console sem tokens.
4. Comparar snapshots de fichas (payload, revision, PV/PD, NEX, habilidades, vocações e histórico) antes/depois. A ação administrativa altera somente grants. Sem interface paralela ou alteração estética.

Bridge existente usa op2_grimoire_read/op2_grimoire_authorize com contexto de usuário/campanha capturado. UI já distingue falta de RPC, permissão, versão e conexão de resultado vazio. Isto é inspeção de código, não evidência de integração real.

## Instalação futura — somente após GO e autorização específica

1. Capturar backup verificado e restaurável do schema/ACL/functions, catálogo privado/releases e grants se existirem, ledger e evidência dos snapshots de fichas/revisões. Armazenar criptografado e fora do Git. Validar restauração em ambiente isolado; não restaurar cópia de pessoas/campanhas reais na QA desta tarefa.
2. Reconsultar ledger, objetos e SHA/versão imediatamente antes de instalar. Divergência implica NO-GO. Não importar novamente o catálogo de produção já íntegro.
3. Instalar **apenas** `20261222125458_op2_grimoire_authorized_read.sql`, como postgres, numa transação. Revisar DDL e ACL conforme homologação; grants começam vazios. Não tocar nas três migrations de vocações.
4. Registrar a migration no ledger usando o mecanismo aprovado de instalação. Se DDL for aplicado por SQL, só marcar como applied após conferir todos os objetos/ACL: CLI 3.7.0 oferece `supabase migration repair 20261222125458 --status applied --remote=<ref>`. Esse comando altera ledger e requer autorização futura; não usar como substituto de DDL. Não executar push de todas as pendências.
5. Reload de schema PostgREST; verificar RPCs com mestre existente em consulta e total110. Não criar contas de QA em produção, não conceder rituais a jogadores nesta etapa de instalação. Concessões são decisão separada.
6. Validar site publicado na interface já existente com sessão de mestre autorizada, estados e filtros. Confirmação de segurança e monitoramento de erros; assinatura de aceite do operador.

## Reversão segura

Se a transação DDL falhar: rollback sem registro de applied; não retry cego. Se falhar após instalação: suspender novos grants e executar, apenas com autorização, `tools/op2-grimoire-activation/disable-read.sql`. Revoga EXECUTE público e privado de leitura/autorização de authenticated, preserva todas as tabelas, grants, fichas e RLS. UI volta ao estado de consulta indisponível. Não usar DROP CASCADE, desabilitar RLS ou restaurar todo banco por uma falha de consulta. Migration permanece no ledger se seus objetos continuam instalados. Reabilitar exige corrigir causa, repetir homologação e conceder EXECUTE apenas nas quatro assinaturas previstas. Perda de dados exige recuperação seletiva verificada do backup, nunca sobrescrever fichas mais novas.

## Checklist GO/NO-GO

| Gate | Resultado |
| --- | --- |
| Ledger e catálogo reais conferidos em leitura | PASS |
| Independência de B3/B3-H por dependências SQL | PASS |
| Ambiente real isolado inicializado | BLOCKED — download de serviços |
| Auth/PostgREST real, permissões/revogação e 110/330 pela RPC | PENDING |
| Comparação de conteúdo RPC e snapshots reais de fichas QA | PENDING |
| Integração visual desktop/mobile na UI existente | PENDING |
| Backup/restauração ensaiados e aceite de operador | PENDING |
| Autorização para instalação de produção | NÃO SOLICITADA — NO-GO |

Nenhuma rodada adicional de testes sintéticos foi usada para declarar homologação. Apenas checks de sintaxe/dependências do kit. Escopo sem aprendizagem, poderes, NEX, conjuração, LIVE/Cinematic/Director, merge ou deploy.

Referências oficiais consultadas: https://supabase.com/changelog.md ; https://supabase.com/docs/guides/local-development/cli/getting-started ; https://supabase.com/docs/guides/local-development/docker-and-native-runtimes . A documentação atual pode diferir nos nomes experimentais; usar o --help da versão fixada, como foi feito nesta investigação.
