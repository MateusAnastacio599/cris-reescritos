# OP2-FICHA-JOGÁVEL-01 — vocações e consulta autorizada

## Estado verificado em 22/12/2026

Base: `main` em `9763144212e9a36f42cb8f8e0169ec48a97c857d`, incluindo B3/B3-H (PRs 61/62). A inspeção remota foi somente leitura. O ledger do Supabase conectado termina em `20261221150441_op2_ritual_catalog`: as migrations de B3 e B3-H ainda não constam. O catálogo privado tem 110 rituais e 330 variantes, versão `0.4.0-preliminar`. Não se confundem integração de código e instalação do banco.

Nenhuma migration remota, alteração de campanha/personagem real, ativação, merge ou deploy foi executada. O bloqueio de liberação de vocações até homologação real permanece.

## Experiência entregue

- A etapa Vocação do construtor e o atalho Vocação utilizam o mesmo renderer. Há busca e filtro por tradicionais/especializadas. A edição de identidade encaminha para essa mesma experiência.
- Espadachim v1.1 aparece com requisitos, custos e marcos 1/5. Criar uma solicitação não concede proficiência, habilidade ou marco. Na criação, a solicitação fica no rascunho e segue para aprovação quando a ficha é concluída. Na substituição de personagem pronto, os benefícios atuais permanecem até confirmação autorizada.
- Prévia, reconciliação de legados, confirmação e RPCs de B3 são reutilizadas. A indicação de pendência permanece visível. A indisponibilidade técnica não bloqueia a criação tradicional.
- O mestre recebe diagnóstico específico sobre B3/B3-H, RPC de readiness e opt-in da campanha. Um hint de papel obtido das permissões existentes serve apenas para explicar o erro, nunca para autorizar operações.
- Rituais / Grimório abre consulta paginada real pelo bridge existente. Busca nome/descrição/efeito completo; filtros por elemento, círculo, nível mínimo até o valor selecionado e aprendizagem. Exibe custos originais, alcance/alvo, duração, resistência, requisitos, efeito completo, metade e variantes permitidas.
- Estados distinguem consulta disponível, bloqueio de nível, ausência de autorização e registro legado. O botão de solicitar aprendizagem permanece explicitamente desabilitado. Não há ação de conjurar.

## Segurança e dados

O catálogo central continua único e privado. Não há seed dos 110 rituais, cópia editável no navegador ou SELECT direto ao schema privado. O mestre recebe páginas autorizadas, não uma biblioteca paralela. Textos retornados são escapados na interface.

`op2_grimoire_read` é uma fachada pública SECURITY INVOKER para função privada SECURITY DEFINER, com search_path fixo e validação de `auth.uid()`, participação e papel de campanha. Anon não recebe EXECUTE. Filtros e totais são calculados após autorização. O bridge captura a campanha ativa e verifica contexto antes/depois das chamadas.

A única tabela nova, `cris_private.op2_grimoire_read_grants`, guarda permissões de **consulta**, com RLS/FORCE RLS e sem acesso direto pelos clientes. Não duplica definições ou aprendizagem. Referencia catálogo, ritual e versão, campanha, destinatário e aprovador. A autorização fica fixada à versão consultada; mudanças futuras não liberam automaticamente outra versão.

`op2_grimoire_authorize` permite ao dono/mestre autorizar/revogar leitura Básica para toda a campanha ou membro específico. Rituais exclusivos exigem destinatário nominal pertencente à campanha. Esta permissão não aprova a escolha mecânica de uma habilidade exclusiva. Discente/Verdadeira em revisão só aparecem ao mestre; não podem ser liberadas por essa RPC.

O catálogo e as fichas não são modificados pelas RPCs de leitura/autorização. Os flags globais do grimório continuam desabilitados. Registros locais de rituais antigos aparecem como **legado**, nunca como aprendizagem autorizada. `learned` retorna vazio nesta entrega: ainda não existe concessão autoritativa. Não se deve inferir aprendizagem por NEX, leitura, payload do jogador ou existência da variante Básica.

## Migrations e instalação futura

1. `20261222125458_op2_grimoire_authorized_read.sql`: permissões privadas e RPCs de consulta; depende da foundation, hub/character_sheets e catálogo anterior. Independe de B3, permitindo homologação separada.
2. `20261222125505_op2_vocation_readiness_diagnostics.sql`: depende de `20261221211328_op2_specialized_vocations_guard.sql` e `20261222030224_op2_specialized_vocations_rls_guard.sql`. Falha explicitamente se estiverem ausentes. Acrescenta diagnóstico de RLS/policies e exige proteção presente no save/transition, além do trigger.

As funções existentes substituídas preservam seus ACLs; a nova migration não opta campanhas nem associa personagens. A capability exige protocolo compatível, trigger ativo e políticas B3-H presentes. A interface não substitui a proteção do banco.

Antes de instalar remotamente: reproduzir Auth/PostgREST e permissões em ambiente isolado; aplicar a cadeia na ordem; testar mestre/jogador e clientes antigos; homologar navegador; revisar backup/recuperação. Só depois, mediante autorização própria, planejar instalação do banco, cliente compatível e opt-in. Não remover triggers/RLS como rollback: manter escritas protegidas e desabilitar novas associações enquanto se recupera o cliente/servidor compatível.

## NEX e poderes: limites preservados

Não houve mudança em `sheet-paranormal.js` além de versões de import/cache. A implementação existente usa Domínio por Ocultismo d4/d6/d8/d10/d12 → 0/1/2/3/4; +2 PV/PD a cada 10% de NEX; Afinidade em 50%; oportunidades 20/40/60/80 com sacrifícios 3/4/5/6; Ritual Favorito reduz 2, ou 4 com Afinidade correspondente. Esses são os contratos atuais, não homologação automática das propostas recentes.

Canalizar/Romper, Ruptura/Sobrecarga, componentes e novas fórmulas citadas no planejamento não substituem esses contratos. Esta entrega não recalcula NEX, recursos, poderes ou histórico. O antigo fluxo local de aprender Descarnar/Transcender foi retirado da interface para não apresentar autodeclaração como concessão autorizada; registros existentes, funções de compatibilidade e cálculos permanecem preservados. Isso não constitui proteção de autorização de poderes no servidor, que continua pendente.

Os 31 candidatos do estudo não foram importados. Próxima entrega poderá apresentar catálogo de poderes na mesma área paranormal, com filtros por elemento, requisitos e oportunidade de Transcender, definições versionadas e concessões autorizadas pelo mestre. Primeiro definir quais candidatos foram aprovados e a política de migração; não transformar propostas em regras por importação.

## Validação e limites

- Aplicação: `npm --prefix campaign-director test` — 970/970.
- SQL/catálogo: `npm --prefix tools/op2-grimorio test` — 44/44.
- Regressões cobrem seleção unificada, criação pendente, substituição sem perda de benefícios, cancelamento da proposta no rascunho, indisponibilidade/opt-in, legados, permissões mestre/jogador/externo/anon, grants nominativos, revogação, filtros, escape de HTML, isolamento de campanha e ausência de alteração de fichas/catálogo.
- SQL usa PGlite, fixtures fictícias, DDL/RLS reais do projeto e `auth.uid()` simulado. A paginação de 110 registros utiliza 110 registros sintéticos; a contagem dos 110 reais foi somente leitura. Não se afirma que PGlite homologa JWT, PostgREST ou Supabase real.
- A suíte de vocações verifica criação pendente, aprovação após conclusão e bloqueio de gravação quando falta policy B3-H; preserva testes anteriores de concorrência/clientes antigos.
- Cópias integration-main/dist permanecem equivalentes e URLs foram atualizadas para evitar módulos antigos misturados.
- Navegador real desktop/mobile/PWA **não homologado**: o acesso local pelo ambiente foi bloqueado por política; nenhuma captura visual real é apresentada. Layout responsivo e fluxos DOM são testados, mas não substituem essa validação.
- Supabase local completo indisponível por bloqueio DNS de downloads. Auth/PostgREST real isolado continua pendente. Nenhuma tentativa de contornar esses bloqueios é necessária para revisar o código.

## Roteiro de homologação antes de ativar

Em campanha fictícia, mestre + jogador: abrir ficha/criação em desktop e celular vertical; localizar tradicionais/Espadachim na mesma etapa; confirmar pedido pendente sem benefícios; finalizar, aprovar via prévia e reabrir. Repetir substituição com legado ambíguo e nível 5, autosave/reconexão/cliente antigo. Verificar que capability nega opt-in/gravações quando falta proteção.

Instalar somente no ambiente isolado as RPCs de leitura: mestre pesquisa/pagina os 110 registros importados a partir da fonte privada; jogador começa com zero; autorizar um Básico, verificar conteúdo e metade sem variantes em revisão; testar destinatário exclusivo, revogar, retirar participação, tentar outra campanha e chamada anon. Reabrir fichas antigas e comparar recursos/histórico. Confirmar que nenhum ritual foi aprendido e nenhum personagem mudou pelo ato de consultar.

O aceite de produção permanece condicionado a essas evidências reais. Próximas entregas: aprendizagem com concessão autoritativa e referência ao catálogo; poderes aprovados/versionados e suas permissões; revisão das regras paranormais. Conjuração permanece fora deste PR.
