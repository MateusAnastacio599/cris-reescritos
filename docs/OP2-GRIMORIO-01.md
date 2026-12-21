# OP2-GRIMÓRIO-01 — catálogo privado de rituais

## Resultado e limites

Em 21/12/2026, o catálogo `reescritos-op2`, versão `0.4.0-preliminar`, foi persistido no Supabase usado pelo CRIS. A migração aditiva `20261221150441_op2_ritual_catalog.sql` está registrada no histórico remoto. Não houve merge, deploy, alteração de campanhas, fichas ou aprendizagem. O catálogo não é publicado para jogadores e não executa regras.

| Verificação no banco real | Resultado |
| --- | ---: |
| Rituais / IDs distintos / slugs distintos | 110 / 110 / 110 |
| Entradas Básica, Discente e Verdadeira | 330 |
| Discente/Verdadeira sem efeitos executáveis e desabilitadas | 220 |
| Rituais visíveis, habilitados ou aprendidos por padrão | 0 |
| Versões habilitadas para uso | 0 |
| Registros iguais ao JSON de origem | 110 |
| Variantes iguais ao JSON de origem | 330 |
| Exceções explícitas de custo preservadas | 2 |
| Segunda importação: inserções / atualizações | 0 / 0 |

O arquivo JSON e o SQL gerado não estão no repositório público. Os textos completos ficam no banco privado e nos arquivos de origem do usuário. Os testes públicos usam apenas registros sintéticos. Não colocar esses arquivos em `public/`, fixtures, logs, artefatos de CI, comentários ou anexos do PR.

## Auditoria anterior à implementação

Foram inspecionados o código da ficha, SQLs anteriores, tabelas, colunas, funções, chaves, políticas, ACLs e histórico real de migrações, incluindo todos os schemas relevantes. Não existia tabela de rituais, catálogo de habilidades ou staging instalado apropriado para esta importação. Nenhuma estrutura antiga de staging foi aplicada.

Estruturas existentes preservadas:

- `public.character_sheets`: `user_id` UUID como chave, `campaign_id`, `payload` JSONB, `revision` e `updated_at`. O personagem atual é persistido no payload da ficha por conta, sem UUID próprio de personagem independente.
- `public.campaigns`: identidade da campanha, proprietário e configurações.
- `public.campaign_members`: vínculo usuário/campanha e papel `gm`/`player`.
- Políticas existentes: propriedade da ficha, participação na campanha e acesso do mestre por funções auxiliares. A sincronização e a proteção por revisão continuam no fluxo atual da ficha.
- Schema `cris_private` já utilizado por funções e dados internos. Suas permissões globais não foram alteradas; revogações se limitam aos novos objetos.
- `quadro/sheet-paranormal.js`: catálogo estático pequeno com Descarnar, Domínio, NEX e Ritual Favorito já utilizados pelo fluxo atual. Isso é código da ficha, não um catálogo persistido reutilizável. Foi mantido intacto, assim como os demais módulos `sheet-*` e `board-sheet.js`.

A criação guiada, habilidades e evolução atuais continuam armazenadas na ficha existente; não foi criado outro construtor ou formato de ficha. As três fichas, uma campanha e seis vínculos existentes tiveram contagens e fingerprints integrais idênticos antes/depois, sem retornar seus conteúdos pessoais ao relatório.

## Arquitetura persistida

Todas as novas tabelas ficam em `cris_private`:

| Tabela | Responsabilidade e chave |
| --- | --- |
| `op2_ritual_catalogs` | Catálogo, versão atual, classificação experimental e metadados gerais. PK `catalog_key`. |
| `op2_catalog_releases` | Histórico imutável do documento completo, SHA-256 do arquivo e relatório de importação. PK `(catalog_key, catalog_version)`. |
| `op2_rituals` | Projeção consultável do ritual, efeitos separados e registro original completo. PK `(catalog_key, ritual_id)`; slug único por catálogo. |
| `op2_ritual_versions` | Básica/Discente/Verdadeira, requisitos, círculos, custos/PA de proposta e efeitos. PK `(catalog_key, ritual_id, code)`. |

A versão atual referencia uma release; cada ritual registra a release em que mudou. Chaves estrangeiras diferíveis permitem importar documento, projeções e histórico atomicamente. Variantes referenciam o ritual. Não há deleção em cascata nem alteração de tabelas anteriores.

Campos normalizados incluem identificação, origem/referência, elementos em array, círculo original/adaptado, nível, categorias, contexto, etiquetas, modo, PA original, PD inicial/override, textos completos, efeito antecipado, alvo/alcance, duração, resistência, requisitos, status de balanceamento, acesso recomendado e exclusividade narrativa. O arquivo combina alvo/alcance em um campo; preservamos essa combinação sem inferir divisões. Não há categorias secundárias preenchidas na origem; a coluna existe com array vazio, sem classificações inventadas.

`source_record` preserva **todos** os campos originais, incluindo requisitos de variantes e informações ainda sem projeção. O documento completo por release também preserva mecânicas, notas, fila de pesquisa e campos futuros. A importação não reduz ou reescreve os textos.

Distinções de versão:

- `catalog_version`: versão do arquivo importado (`0.4.0-preliminar`).
- `source_version`: versão individual presente na origem (`0.3.0` nesta entrega), preservada literalmente.
- `row_revision`: revisão interna, iniciando em 1 e incrementada somente quando o registro de origem muda.

## Regras representadas, sem execução

Círculos adaptados 1/2/3/4 correspondem a níveis mínimos 1/4/7/9. Os slots Discente e Verdadeiro preservam o avanço de círculo e seus níveis; quando ultrapassam o quarto círculo, ambos permanecem nulos, conforme a origem. Valores de proposta usam `pa_original_draft`/`pd_initial_draft`, separados de custos executáveis.

`source_enabled` registra a existência da versão no arquivo. É **diferente** de `enabled`, que permanece falso em todas as versões. As variantes não revistas não podem ter efeitos completos/antecipados ou custos executáveis. A Básica também não implica autorização, aprendizagem ou acesso por nível.

`effect_full` e `effect_half` são independentes; `half_once` e `half_skip_on_completion` preservam a intenção de uma única aplicação antecipada, somente quando a conjuração não termina naquela resolução. São metadados, sem motor automático nesta etapa.

Descarnar mantém PA original 23 e PD 4. Braço de Sangue mantém PA 12, PD 3, requisitos e exclusividade textual `MATIAS`. Essa chave narrativa **não é UUID de usuário**; não houve atribuição a uma ficha real. `requires_gm` identifica rituais supervisionados/exclusivos e não concede acesso.

Todos os registros são homebrew experimental. Propostas de custos acima da faixa inicialmente aprovada e variantes não foram promovidas a decisões homologadas. PDF e JSON descrevem avanço por RB em falha comum, diferente da especificação histórica de avanço zero. A divergência fica documentada para a próxima implementação: nenhum comportamento de conjuração existente foi modificado aqui.

## Segurança

RLS habilitada e forçada nas quatro tabelas; ausência intencional de políticas para jogadores. `anon` e `authenticated` não possuem SELECT/INSERT/UPDATE/DELETE nem EXECUTE do importador. Nem mesmo o mestre autenticado pelo app lê este catálogo nesta fase.

O importador `cris_private.import_op2_ritual_catalog(jsonb,text,integer)` é `SECURITY INVOKER`, tem `search_path` vazio e é reservado a administração privilegiada/`service_role`. Não existe novo RPC público. Nunca colocar credenciais administrativas no navegador. O serviço pode inserir/atualizar projeções e inserir releases, mas não excluir os registros; releases não podem ser alteradas ou excluídas, inclusive por operações administrativas normais, devido ao trigger de imutabilidade. Usar sempre o importador para manter projeções e histórico coerentes.

Assessoria de segurança antes/depois: nenhum novo WARN/ERROR. Quatro novos avisos INFO de [RLS sem políticas](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy) correspondem ao bloqueio deliberado do catálogo. Permanece o aviso anterior de [proteção contra senhas vazadas desabilitada](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection), sem mudar autenticação fora do escopo.

## Importação e atualizações futuras

Pré-requisitos: Node 22+, conexão SQL administrativa segura e arquivo JSON privado. A CI não contém dados reais, credenciais nem aplicação automática de migrações.

```sh
npm --prefix tools/op2-grimorio ci --ignore-scripts
node tools/op2-grimorio/catalog.mjs validate /caminho/privado/catalogo.json
node tools/op2-grimorio/catalog.mjs sql /caminho/privado/catalogo.json /caminho/fora-do-repositorio/import.sql
```

O SQL é criado com permissão `0600`, sem sobrescrever arquivos existentes e recusando saída dentro do checkout. Inspecionar o relatório de contagens antes de executar o arquivo por conexão SQL administrativa (por exemplo `psql "$OP2_DATABASE_URL" -v ON_ERROR_STOP=1 -f /caminho/privado/import.sql`). O arquivo executa uma chamada transacional: qualquer erro desfaz a importação inteira. O checksum identifica os bytes do arquivo; a igualdade idempotente usa o documento JSONB completo, permitindo diferenças apenas de formatação.

A migração já foi aplicada no projeto atual. Em outro ambiente, aplicar somente a migração versionada após auditar o schema/histórico daquele ambiente; não executar um push cego de todas as migrações.

Para atualizar textos, PA, custos ou descrições:

1. Editar uma cópia privada do JSON, manter IDs e aumentar a versão numérica do catálogo, por exemplo `0.4.1-preliminar`.
2. Validar e gerar um novo SQL privado. O padrão exige 110 registros; crescimento intencional exige informar explicitamente a nova contagem no quarto argumento do comando `sql`.
3. Importar por conexão administrativa e executar as duas consultas de `tools/op2-grimorio/verify.sql` separadamente para conferir dados e permissões.
4. Guardar o arquivo fonte privado. A release anterior fica preservada no banco; só registros alterados incrementam `row_revision`.

Reimportar a mesma versão/documento é no-op, inclusive se essa release já não for a atual. Alterar uma versão existente, regredir versão numérica, omitir IDs existentes ou substituir IDs silenciosamente provoca erro. Remoção/arquivamento ou futura liberação exigirá mudança explícita e revisada; não apagar diretamente registros. As constraints atuais deliberadamente impedem habilitar ou publicar conteúdo antes dessa próxima etapa.

## Testes e conferências

Executados nesta entrega:

- 12 testes automatizados sobre a migração real em PostgreSQL isolado (PGlite): importação, atomicidade, idempotência, histórico, atualizações parciais, duplicatas, restrições, acesso anon/autenticado, RLS mesmo com SELECT acidental, administração e preservação de fichas.
- Importação do arquivo privado completo em banco isolado: 110 registros e 330 variantes comparados campo a campo como JSONB, reimportação sem alterações e ficha de teste preservada.
- XLSX: 4.290 células comparadas entre três planilhas e os 110 rituais, sem divergências; PDF lido integralmente para conferir regras e pendências. O JSON é a fonte de importação.
- Supabase real: migration registrada, importação e reimportação, dados normalizados e registros originais conferidos, privilégios dos três papéis inspecionados, RLS forçada e integridade anterior preservada.
- 913 testes de regressão existentes passaram, incluindo fichas e compatibilidade. Nenhuma interface mudou; não há nova experiência visual a homologar nesta etapa.

Reproduzir sem acesso ao Supabase:

```sh
npm --prefix tools/op2-grimorio test
node tools/op2-grimorio/verify-private-source.mjs /caminho/privado/catalogo.json
python tools/op2-grimorio/verify-references.py /caminho/privado/catalogo.json /caminho/privado/catalogo.xlsx
npm --prefix campaign-director test
```

SHA-256 do JSON importado: `d7ab651c2f645c4b12a5d5247ab25b048278c1acf587115e5b0e59c76e0150fb`.

## Pontos de integração da próxima etapa

A aprendizagem deverá referenciar `(catalog_key, ritual_id)` e o proprietário real da ficha, validando campanha/participação/permissão do mestre, nível e aprendizado. Não usar nome ou slug como chave de personagem. As tabelas de aprendizagem/liberação ainda não existem porque sua política e fluxo pertencem à próxima entrega.

Será necessário mapear explicitamente o ID legado `descarnar` para `OP2-046`, preservando ficha e histórico. Não trocar silenciosamente os IDs presentes no payload atual. A futura camada autorizada deverá expor apenas conteúdo liberado para aquela campanha/personagem; as tabelas privadas não devem receber SELECT genérico para todos os autenticados.

A PA final deverá derivar da PA original, Ocultismo/Domínio e poderes da ficha. PD, Descontrole, efeitos, estado da conjuração, NEX e habilidades exclusivas continuarão no fluxo existente de ficha, usando controle de revisão e sincronização atuais. Esta entrega armazena o catálogo necessário e deixa essas ações desativadas.
