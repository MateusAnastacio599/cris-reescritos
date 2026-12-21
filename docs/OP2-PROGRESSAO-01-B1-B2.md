# OP2-PROGRESSÃO-01 — B1 e B2

Escopo: contratos, versões por domínio e origem das concessões na ficha existente. Não implementa B3/B4/B5, combate de Espadachim, novas regras de NEX, poderes, aprendizagem ou acesso ao grimório. Não requer migration; nenhum dado de produção foi alterado.

## Persistência e leitura

Mantidos `character_sheets`, `payload`, `revision`, isolamento de usuário/campanha, `SheetRepository`, `SheetAutosave`, rascunhos e histórico `sheetExperience.progression`. Não há outra ficha, construtor, tabela de personagens ou histórico paralelo. Contratos são campos aditivos no JSONB.

A leitura não preenche ganhos passados, não recalcula recursos, não inventa eventos históricos e não classifica automaticamente uma habilidade antiga como adquirida na criação. A normalização conserva campos desconhecidos. A antiga adoção de fichas pré-OP2 agora conserva os textos autorais das habilidades e não concede habilidades históricas ausentes. IDs existentes continuam preservados.

Na próxima gravação autorizada pelo próprio fluxo de edição, `prepareProgressionWrite` clona o payload e acrescenta contratos e metadados conservadores. Não há atualização em lote. A reabertura sozinha não salva dados. As versões antigas sem histórico continuam aceitas; dados futuros/incompatíveis não são convertidos para a versão atual.

## Contrato de domínios

```json
{
  "sheetExperience": {
    "contracts": {
      "schema": 1,
      "domains": {
        "mundane": { "id": "vulcan-v8", "version": 8 },
        "abilities": { "id": "vulcan-abilities", "version": 8 },
        "vocation": { "id": "vulcan-vocations", "version": 8 },
        "paranormal": { "id": "reescritos-op2-paranormal", "version": 1 }
      }
    }
  }
}
```

O domínio paranormal só é vinculado quando esse bloco existe ou é adotado pelo fluxo anterior; não é criado em fichas antigas que não o possuem. Os campos antigos `rules`, `vulcan`, `paranormal` e `sheetExperience.version` permanecem.

`sheet-contracts.js` contém interpretações históricas imutáveis. Resolução por ID/versão nunca usa um futuro padrão global como fallback para uma referência explícita desconhecida. Snapshots antigos reconhecidos, com parâmetros ausentes, utilizam a interpretação arquivada v8; parâmetros comportamentais conflitantes são incompatíveis, não ignorados. Referências de domínios diferentes não são intercambiáveis.

Marcos atuais preservados: nível 1–10; atributos 2/5/8; Treinamentos 3/6/9; patamares 1/4/7/10; distribuição individual de seis pontos PV/PD por nível; aprimoramentos naturais opcionais 4/7/10. As prévias e o motor consultam o domínio resolvido. O NEX mantém exatamente o comportamento existente v1; não houve novo balanceamento ou expansão do catálogo.

Para futuras versões: adicionar definições/implementações com novos IDs ou versões e manter as antigas. O catálogo v8 atual é a fonte histórica de habilidades/vocações; não editar seus efeitos retroativamente. Suporte a uma versão futura requer a implementação correspondente, testes e uma decisão explícita de adoção. Esta entrega não inventa uma versão 9 nem fornece migração automática de regras.

## Concessões e origens

As habilidades continuam em `abilities`; melhorias continuam em `upgrades`; poderes anteriores continuam em `paranormal.powers`. Metadado aditivo `acquisition`:

```json
{
  "schema": 1,
  "key": "training:3:vocation-militar",
  "nature": "vocation",
  "origin": "training",
  "level": 3,
  "source": { "reference": "level:3" },
  "rules": { "domain": "abilities", "id": "vulcan-abilities", "version": 8 },
  "choices": { "military": "fogo" }
}
```

Naturezas: `profile`, `vocation`, `general`, `paranormal-power`, `exclusive`; `unknown` é reservado a dados sem classificação segura. Origens: `creation`, `training`, `automatic-milestone`, `transcend`, `reward`, `legacy`.

A natureza e a aquisição são eixos independentes: uma habilidade de vocação pode ser adquirida por Treinamento. Habilidades adicionais ligadas a outra habilidade registram `source.parent`. Melhorias recebem sua própria aquisição sem reescrever a aquisição inicial. O fluxo anterior de Transcender recebe apenas metadados de origem; não há novos poderes, autorizações ou opções.

Habilidades antigas são marcadas `legacy` na gravação, com `level: null` quando não há nível registrado. IDs de catálogo permitem reconhecer natureza, mas não provam a aquisição histórica. Regras de concessões legadas ficam nulas quando não é seguro atribuí-las. Textos antigos de `origin`, `sourceRules`, escolhas, melhorias e campos desconhecidos são preservados. Metadados já existentes não são substituídos. As escolhas da aquisição são uma referência histórica; edições posteriores continuam registradas pelas escolhas atuais e pelo histórico de edição existente.

Chaves de concessão são estáveis para a origem; slots iniciais preservam IDs nas reaplicações; Treinamentos do mesmo nível continuam rejeitando repetição; duplicatas de chaves são rejeitadas sem apagar registros. Isso impede repetir benefícios por salvar, reabrir ou reconstruir a mesma prévia. Prévia de nível ainda exige a revisão/nível de origem, e o CAS impede que dois dispositivos gravem a mesma evolução sobre uma revisão vencida.

## Versões incompatíveis

`compatibility` retorna diagnóstico; `assertCompatible` impede interpretação/gravação. A interface mostra o aviso, permite baixar o payload original e retornar ao Quadro, sem criar autosave nem alterar rascunhos. O repositório também verifica o contrato antes de chamar o cliente SQL.

O carregamento de uma versão remota incompatível não substitui a revisão local do escritor. Rascunhos incompatíveis continuam exportáveis pelo mecanismo existente, sem serem aplicados automaticamente. Isso complementa, sem substituir, os controles de revisão existentes.

## Contrato reservado para B3

Há validação estrutural opcional em `contracts.vocation` com `schema`, `id`, `version`, `milestones`, `choices` e `state`. Cada marco identifica nível do personagem, referências de habilidades e `consumesTraining: false`. Custos, requisitos e efeitos podem ser extensões de dados sem forçar posturas ou marcadores para todas as vocações.

Um caso sintético de Espadachim v1.1 com marcos 1/5 valida o formato. Nenhuma vocação especializada é registrada no catálogo de produção, atribuída a Celine ou executada. O contrato é opaco para o motor atual: não concede habilidades, não consome Treinamentos e não define substituição/acumulação de vocações. Essas operações pertencem a B3.

## Verificação e limites

Foram aprovados 936 testes da suíte principal (913 anteriores e 23 novos), além dos 12 testes do catálogo. As verificações de sintaxe, integração, montagem e links do pacote passaram, sem deploy.

Testes novos cobrem legado sem histórico, dados atuais, com/sem paranormal, versões por domínio, evolução sequencial até 10, recursos gastos, campos desconhecidos, origens de habilidades/melhorias, idempotência, reedição, autosave, conflito entre dispositivos, rascunho recuperável e carregamento remoto incompatível. Duas expectativas legadas foram atualizadas para testar preservação de texto e benefícios existentes, em vez de substituição/remoção durante adoção.

Comandos:

```sh
npm --prefix campaign-director test
npm --prefix campaign-director run check
node campaign-director/scripts/check-integration.mjs
node campaign-director/scripts/build-pages-artifact.mjs
node campaign-director/scripts/verify-pages-artifact.mjs
node campaign-director/scripts/audit-pages-links.mjs
npm --prefix tools/op2-grimorio test
```

As cópias já existentes em `integration-main/quadro` e `dist/cris/quadro` acompanham a fonte principal; não são uma segunda implementação. A CI apenas valida e monta artefatos, sem publicar ou aplicar migrations.

Limites: metadados e histórico no payload continuam editáveis pelo proprietário autorizado, como antes. Não representam uma autorização de servidor para aprender rituais ou receber recompensas do mestre. O CAS permanece no protocolo existente; não foi criado um novo mecanismo de sincronização/Realtime ou validação de regras no banco. Clientes antigos já abertos antes desta atualização não conhecem o novo contrato; compatibilidade de implantação deve ser homologada antes de publicar.

B3: cadastro/associação efetiva das vocações, desbloqueios automáticos e política de substituição. B4: novas regras e evolução do catálogo paranormal somente após homologação. B5: relações e autorização no servidor, mapeamento dos IDs legados de rituais e consulta seletiva ao catálogo central. Nenhuma dessas permissões foi antecipada.

A interface foi exercitada pelos testes automatizados de DOM (JSDOM). O Chromium disponível no ambiente não possui o binário, e o download do navegador de teste foi bloqueado pela rede; por isso não se declara validação em navegador real nem em Android físico nesta rodada. A homologação visual mobile permanece uma verificação de revisão, sem alteração da estética da ficha.

## Revisão posterior à integração

O PR #59 foi integrado à `main`. A [homologação de B1/B2](OP2-PROGRESSAO-01-HOMOLOGACAO.md) registra defeitos encontrados, correções na mesma branch, testes de clientes antigos e os critérios para B3. A afirmação de preservação de escolhas textuais depende dessas correções complementares.
