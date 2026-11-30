# CRIS · HUB-UX-01

PR em rascunho: [#42](https://github.com/MateusAnastacio599/cris-reescritos/pull/42).
Branch: `feature/cris-hub-ux-notifications-board-loading`. Base auditada: `6ff2294`.
Commit principal de implementação: `bb12d341c8f95012da300d9c16211fc2724ce6b7`.
Status: implementação em revisão; nenhum SQL, deploy ou acesso a campanhas reais executado.

## Causas comprovadas no código anterior

1. `offerSetup()` verificava permissão, assinatura nativa e `cris:push-owner:<appBase>`, mas não conferia a inscrição privada no backend. Perder o marcador local fazia uma inscrição válida parecer desativada; possuir o marcador também não provava um registro válido no servidor.
2. `setupDismissed` existia somente em memória. “Depois” voltava a oferecer o convite após recarregar. Não havia preferência de onboarding durável.
3. `beforeLogout()` chamava `deactivate()`, que removia o vínculo no servidor **e** cancelava a assinatura nativa em toda saída, inclusive quando o servidor falhava. Isso obrigava uma nova ativação no retorno.
4. A navegação apontava para `#quadro`, enquanto o botão dentro dessa seção já resolvia o acesso real em `quadro/`.

Essas causas são verificáveis no diff e nas regressões. Não há telemetria de um aparelho real nesta execução para atribuir a elas um episódio específico do usuário.

## Notificações: comportamento e segurança

- `inspectPushDevice()` combina contexto seguro, suporte, permissão, assinatura nativa não expirada e `device-status` autenticado. A consulta cruza **usuário do JWT + endpoint fornecido pelo próprio browser + appBase + chaves da assinatura**; retorna somente `{registered:boolean}`. Não lista endpoints, chaves ou inscrições de terceiros.
- O marcador local é apenas compatibilidade. Sua ausência, armazenamento bloqueado ou existência não definem ativação. Falhas ao gravá-lo não desfazem um cadastro confirmado.
- `cris_push_preferences` persiste por conta: adiamento, última exibição, conclusão e não lembrar novamente. “Depois” adia sete dias; exibições automáticas têm intervalo mínimo de um dia. Conclusão é histórica, não habilita outro aparelho.
- Datas e identidade vêm do servidor. O frontend não pode completar o onboarding sem registro correspondente. Gravações parciais preservam opt-out.
- Permissão negada, browser incompatível ou backend desconhecido não geram convite automático repetitivo. O sino → **Este aparelho** mantém orientação e ativação explícita. Nunca se chama `requestPermission()` durante carregamento.
- Há ação de voltar a permitir lembretes. Preferência indisponível não é falsamente marcada como salva: a oferta automática é omitida e o gerenciamento continua acessível.
- No logout, espera-se eventual ativação em andamento, retira-se o vínculo de entrega **da conta autenticada** e preserva-se a assinatura nativa reutilizável. Se a retirada falhar, cancela-se nativamente; se ambas falharem, a saída é interrompida para não deixar entrega privada habilitada. O retorno requer ativação explícita para vincular novamente. Isso é intencional em dispositivos compartilhados.
- Chamadas verificam se a sessão do cliente ainda corresponde à identidade montada. Uma aba antiga não cancela nativamente a inscrição que outra conta passou a utilizar; essa saída é interrompida em caso de troca de identidade. Não se reassocia um aparelho automaticamente à próxima conta. Avisos já entregues pelo sistema operacional antes do logout continuam sujeitos ao histórico de notificações do aparelho.
- Nenhuma leitura direta da tabela privada de assinaturas foi concedida. Sem service-role no navegador.

### SQL revisável e ordem para homologação

`schema/push-preferences.sql` é aditivo. Não modifica campanhas, assinaturas existentes ou autenticação; não foi aplicado. A nova tabela usa RLS, SELECT próprio para authenticated e escrita pela Edge Function autenticada existente. Usuários anônimos não têm privilégios.

Em projeto Supabase **isolado**, com contas fictícias A e B:

1. Aplicar manualmente o SQL revisado; conferir `relrowsecurity=true`, grants e política `user_id=auth.uid()`.
2. Implantar manualmente `backend/cris-notifications/index.js`, `push-settings.js` e o contrato existente nesse projeto. Aguardar essa versão antes de homologar o frontend. Nenhum desses passos foi executado aqui.
3. Autenticado como A, chamar `push-preference-save` com `later`, depois `push-preferences`; conferir datas do servidor. Repetir em outro navegador da mesma conta.
4. Como B, conferir que a preferência de A não é retornada; enviar um `userId` de A no corpo e confirmar que somente B é alterado. SELECT REST enxerga só a própria linha; INSERT/UPDATE/DELETE REST devem ser negados.
5. Sem JWT e com JWT inválido, as ações devem retornar 401. Não registrar endpoints/chaves nos logs.
6. Confirmar `device-status` falso para outra conta, chaves diferentes, assinatura ausente ou outro appBase. Uma conta pode possuir vários aparelhos, mas isso não ativa o browser atual.
7. Interromper a rede, testar backend antigo/tabela ausente, recuperar rede e ativar explicitamente. A UI nunca deve afirmar estado confirmado sem resposta válida.

Rollback: restaurar o frontend/Edge Function anterior; deixar a tabela aditiva preservada. Não é necessário apagar preferências, mídias ou inscrições para reverter código.

## Navegação direta

O link `#board-nav-action` abre `quadro/` e recebe, em `applyAccessMode()`, o mesmo destino resolvido de `#board-primary-action`. Não foi criada rota, sala ou autenticação paralela. Removido o fallback literal `CASO26107` do href inicial do botão principal; o seletor de salas existente continua responsável pela mesa.

`integration-bridge.js` e o fluxo de `cris_quadro_retorno` permanecem intactos. A seção `id=quadro` continua disponível para links antigos e retorno. Convites, preferências de sala por conta, mudança de mesa e controle de mestre/jogador continuam nos módulos existentes. O link secundário de visualização do mestre mantém sua compatibilidade anterior.

## Recuperação do loader original

A busca histórica encontrou o loader completo em `quadro/index.html` no commit **`3795d9a`** (Alpha 0.31), removido na simplificação posterior `ac5ac9b`. O changelog do motor registra sua introdução na Alpha 0.30.1.

Reaproveitados: layout `.ql-w`, formulário inclinado `.ql-f`, tipografia/paleta/bordas/sombra, lupa SVG inline, checklist e seis variações de texto/cor de carimbo. Adaptados para `#crisLoading` e para os rótulos solicitados. Não se importou um novo asset ou player.

Não foram recuperados os percentuais e conclusão atrasada do código antigo: a barra é indeterminada, o checklist apenas destaca a fase conhecida e **não afirma concluir subsistemas sem sinal individual**. As fases efetivamente disponíveis são abertura e recebimento/reconexão, com mensagens do `CRIS_BOARD_BOOT` atual. Não há medição percentual individual dos cinco itens no motor atual.

A prontidão continua vindo do ciclo já existente do quadro: `ready()` após preparação local, `sync()` ao iniciar a conexão e `ready()` após snapshot confirmado. O carregamento local que libera o seletor de sala não é tratado como confirmação remota. O motor, câmera, evidências, LiveWire e verificação de integridade não foram modificados.

- Carimbos limitados a 16 nós, intervalo mínimo 120 ms, mouse/toque/teclado, somente decorativos no papel.
- Sem áudio novo. `prefers-reduced-motion` remove animações/transições.
- `ready()` encerra timers e listeners de interação sem esperar animação. `sync()` reaproveita a tela na reconexão. `dispose()` limpa o ciclo da página; bfcache suspende e restaura o carregamento pendente sem duplicar listeners.
- Mensagem de demora e ações Aguardar / Tentar novamente / Voltar ao CRIS, com orientação para diagnóstico. Nenhuma mesa é considerada pronta por timeout.

## Arquivos e distribuição

Fontes principais: `notifications.js`, `push-device.js`, novo `push-onboarding.js`, `cris.js`, `index.html`; `quadro/board-startup.js`, novo `board-startup.css`, `quadro/index.html` e import versionado em `quadro/board-session.js`.

Backend: `backend/cris-notifications/index.js`, novo `push-settings.js`; SQL: `schema/push-preferences.sql`.

Cópias sincronizadas em `integration-main/` e `dist/cris/`: script existente `scripts/sync-live-board.mjs` (agora inclui o CSS do loader), e novo `scripts/sync-hub-surface.mjs` para a superfície do hub, com diferença de caminho do Director explicitada. Imports alterados usam `v=338`; o SW continua sem cache de fetch. Não foi criado outro sistema de cache.

Testes: `hub-reliability.test.js`, `hub-loading.test.js`, `hub-onboarding-dom.test.js`; regressão adicional em `push-device.test.js`; o harness da Edge Function em `notification-drafts.test.js` recebe a nova dependência, mantendo os testes reais do handler de publicação. `jsdom@31.0.1` é dependência apenas de desenvolvimento para os testes de DOM (Node compatível: 20.19+, 22.12+ ou 24+).

## Validação executada e limitações

- `npm test`: **727/727 aprovados**, incluindo 15 novas regressões.
- `npm run check`: aprovado.
- `node scripts/check-integration.mjs`: aprovado.
- Sintaxe dos módulos frontend/backend e `git diff --check`: aprovados.
- JSDOM usa a marcação real do quadro e monta o módulo real de notificações com servidor/PushManager simulados. Isso não comprova push nativo, PWA instalada, WebRTC entre aparelhos, RLS PostgreSQL real ou desempenho visual.
- Não houve SQL, deploy, envio de notificações reais, mudança em contas/campanhas nem teste destrutivo em produção.
- Chromium nativo não abriu uma janela; a prévia HTTP local no browser automatizado retornou `ERR_CONNECTION_REFUSED`. **Capturas reais antes/depois, Android/PWA e homologação integrada do Supabase permanecem pendentes.** Não foram criadas imagens artificiais como evidência.

### Prévia reproduzível antes/depois

Na raiz do repositório:

```sh
node campaign-director/tests/fixtures/hub-loading-preview.mjs /tmp/cris-hub-preview
python -m http.server 8899 --directory /tmp/cris-hub-preview
```

Abrir `http://localhost:8899/before.html` e `/after.html`. A fixture extrai o loader anterior de `6ff2294` e o novo diretamente das fontes; não monta campanha, login ou rede multiplayer. Serve para capturas e aparência/interação do loader, **não** para declarar sincronização real. Conferir também o quadro real isolado com todas as folhas de estilo carregadas.

## Roteiro curto Windows + Android/PWA

1. Publicar manualmente **apenas em homologação isolada**, depois de conferir SQL/Edge Function. Usar contas e campanha fictícias; manter produção intacta.
2. No Windows, primeira entrada sem permissão: convite uma vez, nenhum prompt nativo antes do clique. “Depois”, recarregar e entrar em outro navegador da mesma conta: adiamento respeitado. Testar opt-out e a ação de voltar a permitir lembretes.
3. Ativar por clique; conferir resposta de subscribe/device-status, fechar/reabrir. Apagar somente o marcador `cris:push-owner` de teste: continua ativo se o registro válido existir. Negar permissão, expirar/remover assinatura e desligar backend separadamente: estados corretos, sem repetição automática em falha.
4. Instalar a PWA Android da homologação, repetir ativação/reabertura, testar notificação privada genérica. Outro aparelho da conta não deve ativar este. Logout remove entrega dessa conta; login B não recebe avisos de A; reativação é explícita. Testar logout com rede indisponível.
5. Mestre e jogador: clicar QUADRO deve abrir a mesa real. Testar sala lembrada, convite que exige login, Trocar mesa e retorno `#quadro`. Conferir também link antigo do hub e alternância de conta.
6. Abrir quadro real com rede lenta, aguardar mestre, receber snapshot com imagem, interromper conexão e reconectar. Loader deve continuar até integridade/prontidão, sem mover câmera. Rede indisponível deve mostrar recuperação. Conferir teclado, mouse, toque, movimento reduzido e retorno pelo histórico.
7. Capturar loader antes/depois em desktop e celular; verificar texto legível, papel inteiro e ações acessíveis em portrait/landscape. Validar câmera, imagens, cursores e Cinematic após entrada como regressão funcional, sem alterar dados reais.

Liberação depende dessa homologação física e do backend/RLS real. O PR não declara esses itens concluídos.
