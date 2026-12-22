# OP2-FICHA-JOGÁVEL-02 — navegação e apresentação

## Escopo

Branch derivada da `main` em `e16c84aec96c7b5ea917a15de11cf2b9a9dcf17b` (PR #63 integrado, incluindo correção do teste de confirmação de encerramento). Esta entrega refina a ficha atual. Não instala migrations, altera dados reais ou libera funcionalidades no servidor.

| Antes | Agora |
| --- | --- |
| Habilidades com botões de Vocação, NEX e Grimório | Habilidades contém somente suas habilidades e controles relacionados |
| Quatro destinos na barra inferior | Ficha, Habilidades, Equipamento, Paranormal e História |
| Vocação tradicional seguida de uma seção especializada separada | Uma coleção ordenada e pesquisável; escolha atual em destaque e selo discreto Da campanha |
| Progressão paranormal como painel extenso | Três etapas: Exposição, Marcos e Poderes, com navegação e prévias existentes |
| Grimório com filtros sem função e erro técnico principal | Estado de indisponibilidade legível, tentativa novamente e diagnóstico secundário exclusivo do mestre |

## Navegação

Paranormal é um destino da app bar, não uma seção de Habilidades. Progressão e Grimório compartilham uma navegação local. A aba inferior permanece marcada enquanto o usuário consulta o Grimório ou revisa um aumento de NEX. O menu contém um único atalho Paranormal e rituais. Vocação continua no menu, na edição de identidade e na etapa existente do construtor, sempre com o mesmo renderer.

A progressão guarda a etapa de leitura no estado de interface já usado pela ficha. Fechar e reabrir o drawer restaura esse destino sem alterar o payload do personagem. Voltar à ficha retorna à aba Ficha; clicar em outro destino sai da área paranormal. Trocar de etapa encaminha o foco ao conteúdo e reposiciona a rolagem, evitando que o usuário permaneça no fim da etapa anterior.

## Vocações

A mesma coleção mistura opções tradicionais e da campanha, em ordem alfabética, com busca e filtro. O card da escolha atual permanece separado da solicitação pendente. Benefícios e requisitos da Espadachim estão em detalhes recolhíveis; não são concedidos ao consultar ou solicitar.

A indisponibilidade informa que a vocação ainda não foi liberada para a campanha. O mestre pode abrir detalhes em linguagem de produto. A interface não anuncia trigger, RLS ou RPC. Os controles de liberação e revisão continuam condicionados à capability e às autorizações existentes. Prévia, reconciliação de legados, confirmação, revisão e RPCs de B3 permanecem intactas.

## Jornada paranormal

`quadro/sheet-paranormal-ui.js` é somente apresentação: usa `paranormalRules`, `domain`, `opportunities`, `paranormalResources` e `ritualPA` do motor atual. Não existe outro histórico, catálogo, armazenamento ou regra de progressão.

1. **Exposição:** NEX, Domínio, Afinidade, próximo marco e resumo de oportunidades/custos. Conferência de máximos legados e aumento de NEX ficam recolhidos, com prévia antes da aplicação.
2. **Marcos:** linha de progressão distingue futuro, marco alcançado e escolha registrada. Oportunidade de Transcender não é um poder concedido. Afinidade reutiliza sua revisão existente quando elegível.
3. **Poderes:** mostra escolhas anteriores, sacrifícios e requisitos. O único poder já definido pelo motor aparece para consulta; aquisições novas continuam desabilitadas. Os 31 candidatos do estudo não foram importados. Rituais anteriores são identificados como registros preservados, sem se tornarem aprendizagens autorizadas.

As tabelas e fórmulas versionadas de NEX não mudaram. Os números mostrados vêm dos contratos já adotados, e não homologam propostas futuras. Nenhum PV/PD, recurso gasto, habilidade ou histórico é recalculado pela navegação. Mente, Ocultismo, Domínio, sacrifícios e PA conservam o comportamento anterior. As ações de edição continuam utilizando as prévias, o CAS, o autosave e o journal atuais.

## Grimório e permissões

A consulta continua usando as RPCs e o catálogo privados do PR #63. Não há seed de rituais no cliente nem fallback público. Não há mudança no backend, nas autorizações ou no opt-in da campanha.

- Ausência da leitura instalada: mensagem curta de habilitação pendente, sem filtros inúteis.
- Falta de permissão: orientação para conferir acesso à campanha.
- Falha de conexão: tentativa novamente, preservando a ficha.
- Versão de catálogo incompatível: mensagem de atualização, sem conversão automática.
- Resposta válida sem registros: estado de nenhuma definição liberada, diferente de erro de servidor.
- Busca sem correspondência: orientação para ajustar texto/filtros.

Apenas o mestre vê diagnóstico recolhido. O hint de papel existente serve somente para apresentar esse diagnóstico; não autoriza leitura, concessão ou escrita. As regras de acesso seguem no servidor.

A busca fica imediatamente disponível após uma resposta válida. Elemento, círculo, nível mínimo e aprendizagem ficam em filtros expansíveis, em duas colunas no celular e uma nos tamanhos menores. Os argumentos reais das RPCs são preservados. PA, PD, efeitos e variantes continuam conforme a projeção autorizada. Consultar, solicitar aprendizagem (indisponível), aprender (não implementado) e conjurar (fora do escopo) permanecem distintos.

## Apresentação mobile

Cinco alvos de navegação com altura mínima de 48 px, rótulos compactos e safe area preservada. Formulários usam fonte de 16 px; seletores não ultrapassam o card. Cartões de vocação ficam em uma coluna no celular, com grade em telas maiores. A tela paranormal não repete o retrato e o painel completo da ficha, dando espaço para o conteúdo. Foco visível, labels, estados aria-current, mensagens de status e preferência por movimento reduzido são preservados.

`sheet-playable-02.css` é um refinamento compartilhado da ficha, carregado depois dos estilos existentes. `sheet-grimoire.css` foi atualizado. Cópias integration-main/dist e URLs de cache foram sincronizadas; rotas específicas do pacote dist permanecem preservadas.

## Validação

- Suíte da aplicação: **982 testes**, incluindo 12 regressões novas de navegação/estados, mais os testes existentes de preview, CAS, conflito, legado, recursos gastos e aprovação de vocação.
- As novas regressões cobrem: cinco destinos, Habilidades sem hub, jornada somente leitura, marcos e sacrifícios, reabertura, reconciliação de legado, erro amigável sem filtros, diagnóstico mestre/jogador, filtros reais, diferenças de erro, coleção única de vocações e resposta assíncrona após mudar de área.
- Não houve migration ou alteração de SQL. A homologação remota e as dependências do PR #63 continuam pendentes; esta entrega não as resolve por bypass.
- **Capturas reais e homologação visual desktop/mobile/PWA não concluídas.** O acesso ao preview local por navegador foi bloqueado por política nesta sessão de trabalho; não houve tentativa de contornar a restrição. Testes de DOM e responsividade declarada não comprovam layout renderizado ou comportamento físico.

### Roteiro para homologação visual pendente

Gerar o fixture já existente com `node campaign-director/tests/fixtures/sheet-experience-demo.mjs /tmp/cris-sheet-qa`. Essa cópia usa dados e autenticação fictícios; não deve ser publicada. Também está disponível como artefato do workflow de smoke, que não faz deploy.

Em 320, 390, 768 e 1280 px: verificar os cinco destinos, rótulos, safe areas e ausência de scroll horizontal; confirmar que Habilidades não contém atalhos paranormais. Em Vocação, pesquisar Espadachim e uma tradicional, abrir requisitos, revisar a escolha atual e a solicitação pendente. Na jornada, percorrer as três etapas e conferir foco/rolagem; abrir e cancelar a prévia de NEX sem modificar recursos. No Grimório indisponível, confirmar a mensagem curta e a ausência de filtros; para mestre, abrir diagnóstico secundário. Com backend isolado habilitado, conferir filtros, paginação, cards e autorizações conforme o roteiro do PR #63.

Aprovação visual permanece necessária antes de considerar a revisão mobile homologada. Não houve merge, deploy, ativação ou migration remota nesta entrega.
