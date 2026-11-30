# STUDIO-UX-01B · Workspace, propriedades e edição independente

Base `7555bc9` (main com #33–#37 integrados), branch `feature/studio-ux-01b-workspace-properties`, 30/11/2026. Implementação para revisão, sem merge, implantação, SQL ou alteração de campanhas reais. Escopo: UX-001, UX-004, UX-005, UX-006 e UX-008; revalidação UX-007. [PR #38, em rascunho](https://github.com/MateusAnastacio599/cris-reescritos/pull/38); implementação em `5b4836c8aa7d4ca0062770657f3a01fa29e9ffb6`. Os requisitos permanecem **Parciais**, aguardando revisão/homologação de uso.

## Diagnóstico e arquitetura

A interface anterior já tinha painéis, contexto de propriedades, zoom/pan, enquadramento e histórico. O problema arquitetural era sua montagem por `openForm()` no `#appDialog`, com margens, cabeçalho de popup e dependência do fechamento desse diálogo. Não foi necessário criar outro editor, player ou modelo de composição.

`cinematic-workspace.js` monta uma seção dedicada do Director, com formulário próprio, em toda a área útil. `#appDialog` continua fechado e disponível para os outros formulários da aplicação. O mesmo `openCinematic`, os mesmos controles e handlers são montados nessa superfície. A tela do Director e seu player de áudio permanecem no DOM; ficam inertes/fora da árvore acessível durante a edição. Ao voltar, o host restaura os atributos anteriores, scroll e foco (ou uma âncora de navegação se o controle anterior foi recriado).

O fechamento ainda exige confirmação de rascunho; seleção de outra Cinematic também mantém sua confirmação. Escape fecha o menu ou cancela uma confirmação antes de solicitar a saída. Ctrl+S, Ctrl+Z e Ctrl+Y continuam com o controlador existente. O host bloqueia propagação dos atalhos para o roteiro, e a guarda do Director também considera o workspace. Fechar libera preview, mídia, subscriptions, observadores, intervalos e o listener de alterações não salvas. Não há dependência de fullscreen nativo nem alteração de URL para editar.

A guarda `CloudUI.canApply`, antes bloqueada pelo diálogo, agora também bloqueia aplicação de uma revisão cloud enquanto o workspace está aberto. Isso preserva o contrato anterior contra sobrescrever o documento durante edição; não modifica autenticação, política RLS ou protocolo de sincronização.

## Organização e recursos preservados

- Cabeçalho: apresentação, nome, estado de salvamento, voltar ao Director, desfazer/refazer, **Prévia local**, Salvar e opções secundárias.
- Esquerda: camadas, seleção, visibilidade, bloqueio, adicionar imagem/overlay e operações existentes. Os botões duplicados de organização no painel de propriedades ficam ocultos; os handlers são reutilizados pelas ações da lista.
- Centro: mesmo canvas e composição contain, zoom do visualizador, pan com Espaço + arraste, ajustar composição e enquadrar seleção. Nenhuma nova alça/gizmo foi implementada.
- Direita: o mesmo `StudioProperties`, com contexto, foco e scroll por categoria. Campos relacionados ficam em grids de largura mínima zero, rótulos quebram sem cortar texto, unidades ficam ao lado do valor e controles das mesmas linhas se alinham. Luzes mostram posição/intensidade/alcance antes do grupo recolhível de direção/comportamento; configurações avançadas de câmera/FX continuam disponíveis.
- Inferior: Reproduzir, Pausar, Reiniciar, posição, repetir prévia e voltar à composição, com a timeline/intervalos existentes. Não houve reformulação UX-011.
- Mobile/tablet: navegação Camadas / Canvas / Propriedades ocupa a mesma área central em vez de comprimir três painéis. Painéis desktop e modo de concentração continuam recolhíveis.

CRUD, ordenação, reassociação de cues, backups verificados e cartões Substituir/Remover continuam usando `cinematic-crud.js` e `cinematic-file-card.js`, sem segunda implementação ou novo armazenamento.

**Regressão encontrada no ensaio e corrigida:** ao excluir a cópia numa cena com várias apresentações e sem principal explícita, o seletor voltava a “Nova apresentação”. A prévia então informava corretamente que faltava imagem para esse rascunho vazio, embora ainda houvesse composições salvas. O seletor agora prioriza a principal explícita ou a primeira apresentação restante; não altera a política de principal ou IDs. A suíte browser passou novamente, incluindo a prévia após a exclusão.

## Unidades e precisão

`cinematic-studio-units.js` adapta apenas os inputs existentes. Não migra documentos. A interface aceita vírgula ou ponto decimal; rejeita valores vazios, não finitos, agrupamentos ambíguos e valores fora dos limites. Os handlers continuam recebendo suas unidades anteriores por `readStudioNumber`; `setStudioNumber` preserva atualizações programáticas e histórico. A formatação não dispara input/change e conserva o valor original exato para leitura sem edição, mesmo quando a apresentação decimal foi simplificada.

| Propriedade | Exibição | Contrato interno preservado |
| --- | --- | --- |
| Luz ambiente, escuridão, vinheta, intensidade/pulso/suavidade/raio e posição das luzes | %; sliders para ambiente/escuridão/vinheta | Normalizados; 8,5% → 0,085 |
| Opacidade da camada e valores proporcionais de FX | %; slider de opacidade | 37,5% → 0,375; amplitude/deslocamento/escala continuam nos valores do modelo |
| Posição/escala/âncora de camada e campos percentuais da câmera | % | Conversões já existentes preservadas, sem multiplicação dupla |
| Rotação | ° | Graus |
| Durações, atrasos, janelas, fades e permanências | s | Segundos na UI existente; conversões temporais da câmera preservadas |
| Frequência de tremor/flicker | Hz | Frequência existente |
| Zoom, parallax, velocidade de vídeo e velocidade de deriva | × | Multiplicador, sem conversão indiscriminada para porcentagem |

Limites refletem os atributos/modelos atuais e aparecem no título do controle/erro. A validação de relações (câmera, janelas, efeitos/luzes) continua sendo feita pelos validadores existentes. Sliders respeitam campos bloqueados; a adaptação não pode contornar lock da camada. O observador ignora atualizações do relógio/estado que não adicionem inputs ou alterem um campo numérico desabilitado. Não cria um loop de renderização ou nova instância de WebM.

## Demonstrações e fluxo de apresentação

Fundo vivo não expõe “Usar teatro corrigido” nem “Usar teatro vivo de demonstração”. Foram removidos também os handlers de importação desses exemplos. Os assets permanecem no repositório; upload próprio, transparência, fallback, loop, taxa e atraso continuam existentes.

O Studio prioriza criação, salvamento e reprodução **local** do rascunho. O envio remoto foi retirado das ações principais e fica em **Opções → Diagnóstico remoto**, explicitamente identificado como teste técnico da versão salva. Reutiliza o mesmo `present` e o transporte existente. O encerramento remoto técnico também fica nesse grupo.

Durante a sessão, a ação normal permanece a cue Cinematic do roteiro. A validação com Director, mestre e jogador chegou a `director-started`, `participant-apresentando` e `player-started`, com mídia verificada e WebM sem fallback. O encerramento foi feito pelo Director sem abrir Studio. A rede/contas desse ensaio são simuladas, com componentes reais; isso não comprova WebRTC ou Android físico.

## Estados e UX-007

A caixa de erro vazia da câmera continua escondida por `:empty`. Valor inválido continua bloqueando Salvar; a correção limpa o erro. O ensaio editou zoom inválido 0 e corrigiu para 1,25.

Rascunho, integridade/disponibilidade local, salvamento local e confirmação cloud mantêm seus escopos. Cartões seguem consultando IndexedDB e o manifesto confirmado existente. Abrir um seletor, importar ou salvar localmente não confirma upload. No ensaio sem backend real, os cartões exibiram sincronização pendente. Testes existentes continuam cobrindo manifesto confirmado, outra conta/caminho inválido, falha/conflito e mídia ausente. A homologação SQL/RLS e PC A → notebook B do G-33 continua pendente.

## Evidências visuais e área útil

Componentes reais do Director, CSS completo, dados fictícios. As capturas mobile mostram um viewport de iframe, não um telefone físico. A área externa à aplicação, quando visível, pertence ao harness.

| Anterior, modal | Workspace dedicado |
| --- | --- |
| ![Interface anterior](validation/studio-ux-01b/before.jpg) | ![Workspace com composição existente](validation/studio-ux-01b/after.jpg) |

Em 1280 × 950 CSS px, o palco medido passou de **718,39 × 545,47** para **786 × 637,02**, aproximadamente **27,8% mais área de edição**. O novo host começa em (0,0) e mede 1280 × 950; o diálogo anterior media 1254,39 × 912 e começava em (12,8;19). Isso mede espaço, não substitui a avaliação de ergonomia pelo mestre.

![Propriedades com porcentagens e unidades](validation/studio-ux-01b/properties-units.jpg)

![Workspace em notebook, viewport 1366 × 768](validation/studio-ux-01b/notebook.jpg)

| Mobile: composição | Mobile: propriedades |
| --- | --- |
| ![Canvas mobile](validation/studio-ux-01b/mobile-canvas.jpg) | ![Propriedades mobile](validation/studio-ux-01b/mobile-properties.jpg) |

A suíte verificou host sem margens e palco utilizável em **1920×1080, 1440×900, 1366×768, 768×1024 e 390×844**. Dimensões estão no `browser-tests.json`. A visualização do Studio continua contain; o cover/rotação da apresentação e o fit corrigido do PR #37 não foram modificados.

## Testes e limites

- **650/650 testes Node**, zero falhas/skips/cancelamentos (baseline 646). Quatro regressões novas para decimal português, mapa de unidades, precisão sem edição/sem eventos, limites/correção e liberação do observador.
- `npm --prefix campaign-director run check`: aprovado.
- `node campaign-director/scripts/check-integration.mjs`: aprovado.
- `git diff --check`: aprovado antes do commit.
- **16 grupos de asserções browser PASS**, em `browser-tests.json`: host independente e documento intacto ao abrir; cinco layouts; porcentagem salva no modelo; erro real → válido; ausência de demos; PNG/WebM/opacity; salvar/fechar/reabrir sem perda; confirmação e histórico; criar/renomear; duplicar/excluir com backup; prévia e retorno.
- Ensaios manuais adicionais no Chrome: recolher/expandir os dois painéis, Ctrl+S seguido de retorno sem confirmação de rascunho e alternar Canvas/Propriedades no mobile.
- Cue/coordenação em `cue-diagnostics.json` e encerramento em `cue-stopped.json`. Todas as identidades/campanhas desse harness são fictícias. Não houve login em conta real, alteração de Storage ou aplicação de SQL.

Não foram homologados Windows/Android físicos, PWA instalada, zoom de SO 125%/200%, leitor de tela, sincronização Supabase real ou todas as combinações de propriedades/FX. As fixtures manuais históricas anteriores ao workspace ainda usam seletores de diálogo/valores brutos; não foram reexecutadas como suítes atuais. O harness desta entrega usa os controles e contratos atuais. O check de integração verifica sintaxe/assets, não substitui uma sessão física. A aceitação final de usabilidade permanece aberta.

## Reproduzir sem dados reais

```sh
node campaign-director/tests/fixtures/studio-workspace-demo.mjs /tmp/cris-studio-workspace-qa
sites-preview start /tmp/cris-studio-workspace-qa
```

Clicar **Testar workspace** e aguardar `result: PASS`. O gerador reutiliza o harness isolado existente; expõe estado de teste somente na cópia descartável. **Abrir cena de captura** aguarda o seed fictício para evitar a corrida de inicialização encontrada no primeiro ensaio. **Viewport QA** altera apenas dimensões do iframe.

Para a integração: Conectar mesa → Disparar a cue no roteiro → Ler diagnóstico → conferir mestre/jogador apresentando → Encerrar pelo Director. A rede é explicitamente simulada. Não implantar esse diretório nem usar campanhas reais.

## Arquivos, pendências e próxima validação

Novos `cinematic-workspace.js` e `cinematic-studio-units.js`; integração nos editores e propriedades existentes, CSS do Studio, entrada/app e referências de cache `studioux01b`. Novo teste de unidades e harness browser, atualização do teste de compatibilidade de imports; relatório, capturas e backlog. Nenhuma alteração em CinematicFrame, fitComposition, CinematicPresentation, Audio Engine, autenticação, LiveWire, SQL, formatos de composição ou assets de campanhas.

Validar em Windows/notebook: criar/editar com teclado, campos e unidades, collapse/pan/zoom, salvar, voltar e reabrir; repetir em escala de tela 125%/200%. Em Android/PWA: abrir editor, alternar painéis, trocar PNG/WebM, corrigir valores, salvar e retornar; usar dados fictícios. Conferir com o mestre se a leitura dos controles e a área útil ficaram satisfatórias. Após G-33, confirmar que estados cloud refletem uploads/revisões reais e continuam distintos de disponibilidade local.

UX-009/010/011/012 permanecem fora desta entrega. UX-013 mantém a homologação física pendente do PR #37. Nenhum requisito é marcado Concluído apenas por esta reformulação.
