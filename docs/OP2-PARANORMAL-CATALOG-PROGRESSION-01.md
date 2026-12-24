# OP2 — catálogo, aprendizagem e progressão paranormal

Base conferida: main `0bb4d22befdea0a625dee85f39536976b2b7f054` (PR #73 integrado). Branch própria: `feature/op2-paranormal-catalog-progression-01`. Não reutiliza a branch do Grimório. Sem merge, deploy, migrations conectadas, liberações a jogadores ou mudanças em campanhas reais nesta entrega.

## O que a interface faz

Na aba Paranormal existente, a etapa Poderes consulta o catálogo autorizado da campanha, permite buscar por nome/efeito e filtrar por elemento. Cada poder apresenta efeito, requisito, Afinidade, custo de uso e, separadamente, o sacrifício permanente da oportunidade de Transcender. A escolha envia uma solicitação; não concede o poder e não altera recursos. O mestre aprova ou recusa na mesma área. Uma ficha modificada desde a solicitação exige nova prévia.

Aprender Ritual usa uma oportunidade de Transcender e aprende exatamente um ritual Básico aprovado e compatível com o nível. É repetível para rituais diferentes, até o limite das quatro oportunidades existentes. Consulta, aprendizagem e conjuração são operações distintas. Ritual Favorito exige um ritual já conhecido. Outros poderes não exigem ritual conhecido. Nenhuma variante Discente/Verdadeira em revisão é liberada.

Rituais aprendidos aparecem na ficha com efeitos completo/de metade, PA, PD, elemento, círculo, nível e requisitos. O Grimório existente mantém busca, filtros, paginação e permissões de consulta e passa a reconhecer o filtro “aprendidos com autorização”. Revogar consulta impede novas consultas ao catálogo, sem apagar o registro versionado que o personagem já aprendeu. Nenhuma conjuração é executada nesta entrega.

A revisão privada 0.4.0-playtest contém 27 poderes e 4 exclusões. Restaura Aprender Ritual, esclarece Sangue de Ferro (+1 PV máximo por nível, incluindo os anteriores; Afinidade soma +2 fixos), amplia a utilidade contextual de Encarar a Morte/Instintos Sanguinários e esclarece as ações de investigação de Causalidade Fortuita. São adaptações da mesa para playtest, não regras oficiais confirmadas de poderes/aprendizagem em Ordem 2. A referência oficial conferida foi o playtest Alpha v1.1 fornecido pelo usuário, especialmente Investigação/Examinar/Recapitular/Compartilhar. O conteúdo privado completo não faz parte deste repositório público.

## Arquitetura e compatibilidade

- `paranormalCatalog` é uma projeção adicional, versionada e autorizada. O contrato paranormal v1 e os registros antigos de Ritual Favorito/Descarnar continuam no formato original; não há conversão automática.
- As oportunidades e os cálculos de recursos existentes integram as duas origens. Um mesmo marco não pode ser consumido duas vezes. Sangue de Ferro acompanha nível; Afinidade substitui/aprimora o bônus por diferença, sem cura. Sacrifícios são descontados uma única vez. Evolução de nível preserva o comportamento mundano anterior, mas o aumento passivo dos poderes não cura recursos atuais.
- Aquisições guardam definição, versão de catálogo/definição, escolhas, nível/NEX efetivos, oportunidade, sacrifício, aprovador e data. Definições futuras não reconhecidas abrem a tela de preservação/exportação, sem autosave.
- Releases privados são imutáveis. A importação da mesma release é idempotente; conteúdo diferente exige outra versão e compatibilização explícita.
- A aprovação trava a ficha, confere a revisão e valida novamente nível, NEX, marcos, escolhas, poderes elementais anteriores, duplicidade, permissão de consulta e Básica disponível. Só então grava projeção, recursos e histórico no mesmo commit SQL.
- Uma tabela privada conserva a projeção autorizada. Trigger compara todo caminho de escrita com essa autoridade, inclusive RPCs SECURITY DEFINER existentes. Políticas RLS restritivas independentes impedem forjar/remover a projeção. Novas aprovações exigem trigger/RLS/políticas ativos.
- Escritas com novas aquisições incluem `paranormalWriteRevision` igual à revisão seguinte. Clientes anteriores que preservam o campo antigo não conseguem sobrescrever essas fichas sem atualização. Isso é compatibilidade de escrita, não um segredo ou substituto das verificações de autorização.
- O repositório de fichas, revisão CAS, rascunhos, histórico e interface existentes são reutilizados. Uma aprovação própria atualiza a revisão do autosave. Atualizar a área busca aprovações recebidas quando não há edição local pendente. Exclusão de fichas com histórico aprovado é bloqueada; exportação continua disponível.
- B3/B3-H não são dependências desta migration. As autorizações e os guards das vocações continuam independentes. Os espelhos existentes de integração/distribuição são atualizados juntos.

## Limites funcionais

Automáticos: concessão aprovada, aprendizagem Básica, ocupação das oportunidades, sacrifício e bônus permanentes em PV/PD máximos, incluindo nível e Afinidade. Efeitos de combate, dados adicionais, reduções de dano, contexto de investigação e limites por cena/missão continuam descritos para execução manual na mesa. Não há automação de conjuração, dano, recuperação por poder ou aprendizado automático ao aumentar NEX. Nenhuma mudança em LIVE/Cinematics/Director.

## Verificação reproduzível

```sh
npm --prefix tools/op2-grimorio ci --ignore-scripts
npm --prefix campaign-director ci
node --test --test-concurrency=1 tools/op2-grimorio/*.test.mjs
node --test campaign-director/tests/sheet-*.test.js
node tools/op2-grimorio/verify-private-powers.mjs /caminho/privado/poderes.json
node tools/op2-grimorio/verify-private-paranormal.mjs /caminho/privado/rituais.json /caminho/privado/poderes.json
```

Os testes privados importam os dados reais em PGlite isolado e comparam projeções, contagens, efeitos, busca, filtros, paginação e uma aquisição aprovada. PGlite não substitui Auth/PostgREST.

O workflow manual existente `op2-grimorio.yml`, selecionando esta branch, inicia stack descartável oficial e executa o kit de Auth/PostgREST, agora estendido com poderes e aprendizagem. Instala Playwright 1.66.1 e Chromium no runner e abre a ficha real em desktop/mobile, com Auth/PostgREST locais, aprovação, salvamento e reabertura. O servidor de QA só aceita loopback e não importa a configuração de produção. O cliente usa o SDK já distribuído pelo CRIS e o repositório de fichas existente. Apenas contas/campanhas fictícias são criadas.

O modo padrão do Actions usa 2 rituais/6 variantes e 27 poderes **sintéticos**. Capturas desse modo contêm somente dados de QA. Não publicar seeds, logs brutos, tokens, estado de autenticação ou capturas de definições privadas. O runner elimina serviços/credenciais ao terminar. Para usar cópias privadas fora do Actions, o kit aceita `GRIMOIRE_SOURCE` e `PRIVATE_POWER_SOURCE` em stack vazia de loopback; não preencher essas variáveis com um destino de produção.

## Estado conectado e instalação futura

A leitura do ledger conectado confirmou 13 migrations, terminando em `20261221150441_op2_ritual_catalog`. A existência do SQL na main não indica instalação. O catálogo conectado permanece íntegro com 110 rituais e 330 variantes. A leitura autorizada e B3/B3-H/diagnóstico continuam pendentes. Não foi aplicada nenhuma migration nesta execução.

Ordem seletiva, somente depois de homologação e autorização específica:

1. Backup privado verificável dos releases/catálogos, autorizações, fichas/revisões e configurações das campanhas afetadas; registrar ledger/contagens e testar a restauração em outro banco isolado. Não exportar dados pessoais para artefatos públicos.
2. Confirmar o catálogo de rituais já instalado e sua versão `0.4.0-preliminar`; não reimportar indiscriminadamente.
3. Instalar apenas `20261222125458_op2_grimoire_authorized_read.sql` se ausente.
4. Instalar `20261224023717_op2_paranormal_catalog_progression.sql`. Não habilita campanhas nem modifica fichas existentes.
5. Importar o release privado dos poderes, usando SQL gerado fora do repositório:

```sh
node tools/op2-grimorio/generate-private-power-import.mjs /privado/poderes.json /privado/importar-poderes.sql
```

6. Homologar com contas fictícias em ambiente separado, incluindo os 110 rituais reais por Auth/PostgREST e a interface; conferir permissões, revogação, duplicidade, slots, revisões e recursos gastos. Não usar a produção como QA.
7. Publicação do código e ativação de campanha exigem autorização posterior. O mestre habilita solicitações e libera consultas deliberadamente; não há concessão em massa. B3/B3-H e diagnóstico permanecem em instalação/homologação separadas.

Reversão segura: pausar solicitações pelo controle do mestre; preservar projeções, histórico, bônus já aprovados e autorizações existentes. Não apagar releases/autoridade, reduzir máximos em massa, desligar RLS ou remover guards. Cliente anterior pode não editar aquisições novas; manter a interface compatível disponível ou pausar edição até correção. Restauração de uma ficha só deve ocorrer após comparar revisão e backup e conciliar alterações posteriores; não restaurar um dump global sobre personagens ativos.

## Evidências obtidas em 24/12/2026

Código homologado: `21c31164dd3999446210706ce689b392e92bdbd4`.

| Verificação | Resultado | Evidência |
| --- | --- | --- |
| Ficha | 229 testes aprovados | [Actions ficha](https://github.com/MateusAnastacio599/cris-reescritos/actions/runs/51583098910) |
| SQL/catálogo e regressões do Director | 54 testes SQL/catálogo e suíte completa aprovados | [Actions catálogo](https://github.com/MateusAnastacio599/cris-reescritos/actions/runs/51583098878) |
| Pacote de distribuição | Aprovado, sem deploy | [Actions pacote](https://github.com/MateusAnastacio599/cris-reescritos/actions/runs/51583098862) |
| Cópia privada real em PGlite | 110 rituais, 330 variantes, 27 poderes; projeções, efeitos, busca/filtros/paginação e aprendizagem aprovados | Scripts privados reproduzíveis acima; conteúdo não publicado |
| Auth/PostgREST e Chromium reais | PASS com 2 rituais/6 variantes/27 poderes sintéticos | [Homologação descartável](https://github.com/MateusAnastacio599/cris-reescritos/actions/runs/51583368982) |

A stack oficial iniciou; 15 verificações de backend/permissões e o fluxo de navegador concluíram. O Chromium abriu a ficha existente, solicitou e aprovou Aprender Ritual, consultou o Grimório por nome, verificou conteúdo completo, abriu poderes no viewport mobile e recarregou a ficha. A aprovação avança exatamente uma revisão; reabrir preserva a revisão e o payload completo. As comparações usam a revisão efetivamente persistida, sem presumir um número fixo nem confundir o bigint textual do PostgreSQL com um número JavaScript.

Capturas reais sintéticas desktop (1440 px) e mobile (390 px) foram inspecionadas: sem transbordamento horizontal, botões e campos acessíveis e metadados separados nos cards. [Artefato de capturas](https://github.com/MateusAnastacio599/cris-reescritos/actions/runs/51583368982/artifacts/17767282131), retenção de 3 dias no Actions; cópias também entregues privadamente ao solicitante. São capturas integrais: barras fixas podem aparecer no ponto de rolagem usado pelo navegador. Mobile foi emulado no Chromium, não homologado em aparelho físico. Não houve teste visual do site de produção com estas mudanças.

As execuções anteriores expuseram problemas no teste de navegador: espera por conteúdo ainda recolhido, corrida na atualização da busca e suposição de revisão fixa. Foram corrigidos e o fluxo completo voltou a executar com sucesso; não são apresentados como homologações aprovadas. A revisão visual também corrigiu mensagem vazia contraditória e espaçamento entre nome/metadados dos poderes.

**Lacuna restante:** os 110 rituais privados completos ainda não foram exercitados por Auth/PostgREST real. A cópia autorizada foi usada somente no PGlite local, sem publicá-la em repositório/artefatos. Para concluir essa verificação, executar o mesmo kit em stack isolada vazia autorizada com `GRIMOIRE_SOURCE` e `PRIVATE_POWER_SOURCE`, ou disponibilizar essas cópias ao runner por canal privado autorizado. Não utilizar produção nem segredos de produção. B3/B3-H permanecem independentes.

## Parecer

Pronto para revisão do código após os checks. Ativação em produção permanece **NO-GO** até evidência dos 110 rituais reais com Auth/PostgREST e aprovação da instalação específica. Resultados obtidos e limitações devem ser atualizados no PR, distinguindo PGlite com conteúdo real, stack real com fixtures e capturas de navegador.
