# SESSION-RELEASE-CHECK · procedimento de fechamento

Data: 01/12/2026. Base conferida: `main b591e6e`, após merge do PR #43. Esta revisão acrescenta documentação e ferramentas de conferência; **nenhuma funcionalidade da aplicação foi alterada**.

**Decisão: bloqueado para declarar sincronização privada PC → notebook homologada.** Não houve ambiente isolado para executar o fechamento real. O procedimento abaixo não é uma lista de testes já aprovados.

## Checklist curto, nesta ordem

1. [ ] Disponibilizar um Supabase de homologação **já existente ou local, sem cobrança**, sem dados/segredos de produção. Hoje não há um conectado. Não criar infraestrutura paga.
2. [ ] No projeto isolado, conferir schema/grants e executar manualmente os dois SQLs revisados. Publicar manualmente a cópia compatível da Edge Function **somente nele**. Conferir novamente o catálogo.
3. [ ] Criar identidades fictícias A (dono), O (outro mestre na mesma campanha) e J (jogador), campanha/workspace fictícios e frontend apontado exclusivamente ao projeto isolado.
4. [ ] Executar a matriz de RLS com JWTs reais: dono acessa; O/J/anon não acessam a pasta privada; UPDATE sob o hash é negado até ao dono. Confirmar preferências próprias e tabelas push inacessíveis.
5. [ ] PC A cria imagem + WebM + áudio + cue fictícios e sincroniza. Perfil B limpo da mesma conta baixa/prepara **sem importar backup**. Exportar cópias completas A/B e comparar documento/hashes.
6. [ ] Reabrir B, conferir cache; testar falhas controladas e restaurar backup em um terceiro perfil descartável. Não apagar arquivos de A nem usar campanhas reais.
7. [ ] Windows + Android/PWA: capa temporária, confirmação humana, recuperação só de um jogador e retorno ao quadro; depois composição WebM separada.
8. [ ] Preencher evidências e resultados. Somente quando todos os P0/P1 aplicáveis passarem decidir o uso na sessão. Merge/deploy/produção continuam fora da autorização desta execução.

## Resultados separados

| Categoria | Resultado desta execução | Evidência |
| --- | --- | --- |
| Aprovado em ambiente real | Confirmação do merge do PR #43; inspeção somente de catálogo/grants/buckets e leitura do código publicado da função | `validation/session-release-check/observations.json`, GitHub e Supabase conectados |
| Aprovado em ambiente real | Estrutura do workspace compatível: UUIDs, JSONB, bigint; RLS própria, UPDATE de colunas sem `owner_id`; RPC SECURITY INVOKER, EXECUTE de authenticated sem anon | Catálogo real consultado em 01/12/2026. **Não equivale a RLS aprovada por JWTs reais** |
| Aprovado somente em simulação | 737 testes automatizados, incluindo A/B lógico, integridade, recuperação e pré-sessão; `check` e integração | Nova execução em `b591e6e`; sem navegador autenticado/dispositivo físico |
| Bloqueado | Políticas `director_cinematic_private_guard` e `director_cinematic_immutable` ausentes | Catálogo real: não instaladas |
| Bloqueado | `cris_push_preferences` ausente | Catálogo real: tabela não existe |
| Bloqueado | Função publicada não contém mudanças do PR #42 | Versão 4 ativa: somente `index.js` e `notice-contract.js`; sem `push-settings.js`, import `pushSettings` ou ações novas |
| Bloqueado | Supabase real isolado e teste PC → notebook | Apenas um projeto conectado, usado pela produção; `list_branches=[]`; sem psql/Docker/Supabase local disponível |
| Requer ação manual | Instalação isolada das migrações/função, contas fictícias e frontend isolado | Passos 1–4 abaixo. Nenhuma escrita realizada nesta execução |
| Requer ação manual | Login A/B independente, restauração real, Windows/Android/PWA e WebM | Passos 5–7 e ficha de resultados. Não executados aqui |

Verificações offline adicionais: os cinco SQLs (dois existentes + três procedimentos) passaram no parser PostgreSQL, sem execução. O comparador aceitou backups locais sintéticos iguais, ignorou somente UI, recusou corrupção e manteve os arquivos de entrada intactos. Isso valida a ferramenta de conferência, não a restauração em um browser.

Não se consultaram documentos, arquivos, linhas de assinaturas ou segredos da produção. Somente catálogo/configuração e fonte da função. Não houve aplicação de SQL, escrita de fixture, upload, deploy, criação de conta ou alteração de infraestrutura.

## 1. Compatibilidade dos dois SQLs

### `schema/cloud-cinematic-private.sql`

Pré-condições verificadas no catálogo atual:

- `storage.objects`, bucket privado `cris-images` e políticas gerais existentes para mestre.
- `public.director_workspaces.owner_id/campaign_id` UUID, `media` JSONB e `revision` bigint.
- SELECT do workspace restrito ao proprietário. Isso permite que o dono satisfaça a subconsulta da guarda usando sua própria identidade.

Efeito esperado, ainda não executado:

- Guarda **RESTRICTIVE** faz AND com as permissivas: ter papel gm ou referência numa publicação não deve abrir `<campanha>/director-private/<dono>/...` para outro usuário.
- `TO authenticated` não cria uma permissão nova para anônimo. Deve-se conferir também a ausência de política permissiva de anon/public e o bucket privado.
- A segunda guarda nega **UPDATE** nesse prefixo, inclusive ao dono. INSERT com novo hash continua possível quando a política permissiva de mestre permite.
- Não confundir com proteção absoluta contra administradores: o dono ainda pode ter DELETE pelas políticas existentes, e service-role pode contornar RLS. Não executar DELETE para homologar. Os hashes continuam necessários.
- O dono precisa de um workspace correspondente à campanha **antes** do upload. Um workspace de O na mesma campanha não autoriza O a usar o prefixo de A.

O arquivo já possui transação; executar uma única vez em isolamento. Se a política já existir com outra definição, **parar e comparar**, sem DROP automático ou substituição cega.

### `schema/push-preferences.sql`

Compatível com `auth.users(id)` e o backend autenticado existente. Adiciona apenas tabela de preferências por usuário. Após aplicação isolada:

- RLS ativada; authenticated recebe somente SELECT próprio.
- INSERT/UPDATE/DELETE pelo REST do browser devem falhar. A escrita é feita pela função usando identidade validada e timestamps do servidor.
- `service_role` é usada exclusivamente no ambiente da função; nunca no frontend ou script de jogador.
- Tabelas `cris_push_subscriptions` e `cris_push_config` permanecem sem permissões de browser. A consulta da situação do aparelho retorna um booleano, não assinaturas de terceiros.

Esse arquivo não é idempotente e não deve ser reexecutado cegamente. Em isolamento, o operador pode envolver **somente esse arquivo** em BEGIN/COMMIT. Não embrulhar o outro SQL, que já controla sua transação, no mesmo lote.

Consulta exata de verificação: [`validation/session-release-check/verify-prerequisites.sql`](validation/session-release-check/verify-prerequisites.sql). É somente leitura e não instala migrações. Comparar definições, roles e permissividade; encontrar o nome da política não basta.

Critério de aprovação estrutural: duas guardas restritivas; tabela de preferência com RLS/SELECT próprio; nenhuma permissão de browser para assinaturas/configuração; RPC invoker e grants de coluna corretos. **A aprovação funcional depende da matriz com JWTs abaixo.**

## 2. Função de notificações

A função publicada foi lida, sem invocá-la com conta real. Versão 4 possui validação manual `auth.getUser(token)` e rejeita falta de usuário. `verify_jwt=false` no gateway **não significa ausência de autenticação**, pois a implementação faz a verificação. Não mudar esse ajuste sem teste específico do fluxo de tokens existente.

A candidata precisa de **três arquivos**, todos da mesma revisão:

- `backend/cris-notifications/index.js`
- `backend/cris-notifications/notice-contract.js`
- `backend/cris-notifications/push-settings.js`

Instalar a tabela primeiro no ambiente isolado e depois a função compatível. Não publicar apenas `index.js`: o import novo precisa estar no pacote. O código do PR #42 valida usuário no servidor antes de rotear ações; usa `user.id`, não um `userId` enviado pelo browser.

### Impedimento adicional para push nativo em homologação

`allowedAppBase()` só aceita os dois endereços oficiais presentes no contrato. Um frontend de homologação em outro endereço será corretamente rejeitado. Para testar push nativo fora da produção, é necessário autorizar o endereço **somente na cópia isolada do contrato**, com aprovação do responsável por essa implantação. Não modificar/abrir a allowlist de produção, nem reutilizar chaves VAPID de produção. Registrar esse desvio de configuração no resultado.

Uma URL local pode servir ao teste de PC, mas Android/PWA precisa de origem segura alcançável. Não contornar avisos de certificado nem afirmar que localhost no PC valida a PWA do celular. Sem endereço de teste adequado, marcar push nativo/PWA como bloqueados.

Critérios da função isolada:

| Solicitação | Resultado obrigatório |
| --- | --- |
| `push-preferences` sem JWT/com JWT inválido | HTTP 401; nenhuma preferência/assinatura |
| `push-preference-save` com `choice:later` | Data do servidor, sete dias; somente usuário do JWT |
| `never`, depois `shown` | Opt-out continua true; nova exibição não o apaga |
| `resume` | Opt-out false e adiamento/última exibição limpos |
| O envia corpo com `userId` de A | Altera apenas O; A permanece igual |
| `completed` sem assinatura correspondente | Rejeição, não conclusão falsa |
| `device-status` para assinatura conhecida de outra conta | `{registered:false}`, sem endpoint/chaves de outros |
| Mesma conta, outro aparelho | Não ativar o aparelho novo apenas pela preferência global |
| Backend indisponível/tabela ausente | UI não afirma salvo/ativo sem confirmação |

Não usar `publish` para testar preferências: ele pode enviar avisos reais. Teste de push nativo somente com conta/assinatura/VAPID fictícias do ambiente isolado e envio privado genérico.

## 3. Montagem mínima do ambiente isolado

Não há ambiente disponível para esta execução; os passos são para um operador, sem criação automática/cobrança.

1. Identificar um projeto **já isolado** ou stack local já disponível. Registrar ref e URL diferentes de `zumrguvsihtuahunxuyq`/produção. Se não houver, **parar aqui**: nenhuma homologação real foi feita.
2. Conferir que o schema básico, Auth, função `director-accounts`, buckets e políticas originais existem. Não reaplicar DML de adoção de usuário de `username-accounts.sql` em uma base com várias contas. Não clonar linhas, senhas, Storage ou segredos da campanha real.
3. Executar manualmente os dois SQLs da seção 1, verificar o catálogo e implantar os três arquivos da função no isolamento. Isso não foi realizado pelo agente.
4. No Dashboard Auth isolado, criar três usuários de teste confirmados, com senhas descartáveis: A/O/J. Não inserir diretamente em `auth.users` para simular logins reais.
5. O operador executa [`seed-fictitious.sql`](validation/session-release-check/seed-fictitious.sql) **somente no isolamento**, com os UUIDs dos usuários de teste. O script cria contas CRIS `release_owner`, `release_other_gm`, `release_player`, membros gm/player e workspace vazio fictício. Não possui DELETE/UPSERT; não reexecutar sem analisar colisões. Registrar campanha/workspace gerados.
6. Copiar o frontend para uma pasta/ambiente temporário, fora da versão publicada. Alterar `campaign-director/dist/cloud-config.js` **somente nessa cópia** para URL e chave pública do projeto isolado. Nunca service-role. No navegador, conferir na aba Network que Auth/REST/Storage apontam só ao isolamento antes de entrar/importar mídia.
7. Usar perfis independentes A/B/C, sem cookies/IndexedDB/localStorage de produção; B usa a **mesma conta A**, e C será usado para restauração. O/J são identidades adicionais para RLS. Não basta abrir duas abas do mesmo perfil.

A guarda do script de fixture verifica uma declaração de ref e impede o ref conhecido de produção; ela não consegue provar sozinha qual projeto o operador abriu. A conferência do Dashboard/URL continua obrigatória.

## 4. Matriz de RLS e pedidos reproduzíveis

Usar JWTs reais de A/O/J obtidos por login no **Auth isolado**. Nunca testar permissões com service-role. Manter tokens apenas na memória local e não anexar HAR, tokens ou assinaturas aos relatórios.

Variáveis PowerShell, preenchidas localmente pelo operador:

```powershell
$Base = (Read-Host 'URL do Supabase ISOLADO').TrimEnd('/')
if (([uri]$Base).Host -eq 'zumrguvsihtuahunxuyq.supabase.co') { throw 'PRODUCAO PROIBIDA' }
$Key = Read-Host 'Chave PUBLICA do projeto isolado'
$Campaign = Read-Host 'UUID da campanha FICTICIA'
$Workspace = Read-Host 'UUID do workspace FICTICIO'
function Login-Teste([pscredential]$Credential) {
  $Body = @{ email=$Credential.UserName; password=$Credential.GetNetworkCredential().Password } | ConvertTo-Json
  $Result = Invoke-RestMethod -Method Post -Uri "$Base/auth/v1/token?grant_type=password" -Headers @{apikey=$Key} -ContentType 'application/json' -Body $Body
  return $Result.access_token
}
$A = Login-Teste (Get-Credential -Message 'Auth isolado: DONO A')
$O = Login-Teste (Get-Credential -Message 'Auth isolado: OUTRO MESTRE O')
$J = Login-Teste (Get-Credential -Message 'Auth isolado: JOGADOR J')
$HA = @{apikey=$Key; Authorization="Bearer $A"}
$HO = @{apikey=$Key; Authorization="Bearer $O"}
$HJ = @{apikey=$Key; Authorization="Bearer $J"}
$HN = @{apikey=$Key}
```

Não mostrar as variáveis na tela ou salvar sua saída. Se o endereço for um alias, verificar explicitamente o ref no Dashboard; a comparação acima não identifica aliases. A função de login retorna somente token em memória e não muda a autenticação da aplicação.

### Workspaces e metadados

```powershell
$Row = @(Invoke-RestMethod "$Base/rest/v1/director_workspaces?id=eq.$Workspace&select=id,owner_id,campaign_id,revision,media" -Headers $HA)
if ($Row.Count -ne 1) { throw 'Dono nao recebeu exatamente o workspace ficticio' }
$OwnerId = $Row[0].owner_id
$WhoA = Invoke-RestMethod "$Base/auth/v1/user" -Headers $HA
$WhoO = Invoke-RestMethod "$Base/auth/v1/user" -Headers $HO
$WhoJ = Invoke-RestMethod "$Base/auth/v1/user" -Headers $HJ
if ($WhoA.id -ne $OwnerId -or @(@($WhoA.id,$WhoO.id,$WhoJ.id) | Sort-Object -Unique).Count -ne 3) { throw 'Identidades de teste invalidas' }
$Members = @(Invoke-RestMethod "$Base/rest/v1/campaign_members?campaign_id=eq.$Campaign&select=user_id,role" -Headers $HA)
if (@($Members | Where-Object { $_.user_id -eq $WhoO.id -and $_.role -eq 'gm' }).Count -ne 1) { throw 'O precisa ser mestre da MESMA campanha' }
if (@($Members | Where-Object { $_.user_id -eq $WhoJ.id -and $_.role -eq 'player' }).Count -ne 1) { throw 'J precisa ser jogador da MESMA campanha' }
$OtherRows = @(Invoke-RestMethod "$Base/rest/v1/director_workspaces?id=eq.$Workspace&select=id" -Headers $HO)
$PlayerRows = @(Invoke-RestMethod "$Base/rest/v1/director_workspaces?id=eq.$Workspace&select=id" -Headers $HJ)
if ($OtherRows.Count -ne 0 -or $PlayerRows.Count -ne 0) { throw 'Vazamento de workspace' }
```

Anon deve ser negado (401/403) ou não receber linhas, conforme grants do projeto. Não concluir acesso privado só pela falta de resultado; os testes Storage abaixo precisam usar um arquivo existente confirmado por A.

### Pasta privada — executar depois do upload fictício de A

1. Ler `media.cinematics` do workspace pelo REST acima. Escolher um descritor existente e guardar `bucket/path/sha256/bytes/type` localmente; não publicar caminhos de mídia privada. Não usar um caminho inventado para afirmar negação.
2. `GET /storage/v1/object/authenticated/cris-images/<path>` com `$HA`: HTTP 200; SHA-256, bytes e MIME devem conferir. Usar a rota de **objeto autenticado**, não URL assinada pelo dono (ela concederia acesso por outro mecanismo).
3. Repetir o mesmo GET com `$HO`, `$HJ` e `$HN`: nenhum pode retornar 2xx/com bytes. 400/401/403/404 podem mascarar negação; 5xx/timeouts são erro de teste, não aprovação de RLS.
4. `POST /storage/v1/object/list/cris-images`, body `{"prefix":"<Campaign>/director-private/<OwnerId>","limit":100,"offset":0}`: A deve listar seu arquivo; O/J/anon devem receber lista vazia ou negação, nunca nomes de arquivos privados.
5. **UPDATE**: `PUT /storage/v1/object/cris-images/<path>`, `Content-Type` original, body com os bytes de teste já guardados. Até A deve ser negado pela guarda de imutabilidade. O/J/anon também. Não usar POST duplicado/409 como prova de UPDATE negado. Depois baixar como A e reconferir hash.
6. **INSERT**: em prefixo privado de A, usar um nome novo `policy-probe-<UUID>` para não confundir colisão com autorização. POST de bytes fictícios deve passar para A; outro nome novo para cada O/J/anon deve ser negado. Uma inserção indevida é FALHA, mesmo se ninguém conhecer o caminho. Não executar DELETE para limpar automaticamente.
7. **Política permissiva alternativa**: no isolamento, o operador usa [`publication-controls.sql`](validation/session-release-check/publication-controls.sql) para criar quadro/publicação fictícios cujo `payload.imgs` referencia o arquivo privado real de A (tabelas `investigation_boards` e `investigation_board_publications`, schema existente). Confirmar pelo REST de J que a publicação fictícia é legível. Repetir GET/list de J: pasta privada continua negada. Sem a publicação acessível, esse teste está incompleto.
8. Como controle positivo, uma imagem comum publicada fora de `director-private` continua legível a J; a guarda não deve quebrar o quadro normal. Confirmar antes/depois que todos os arquivos de A mantêm seus hashes.

Exemplo para baixar sem imprimir bytes e conferir hash local:

```powershell
# $Path e $ExpectedHash vieram do manifesto FICTICIO confirmado, nunca da campanha real.
$EncodedPath = (($Path -split '/') | ForEach-Object { [uri]::EscapeDataString($_) }) -join '/'
$TempFile = Join-Path $env:TEMP ('cris-release-' + [guid]::NewGuid() + '.bin')
Invoke-WebRequest -UseBasicParsing -Uri "$Base/storage/v1/object/authenticated/cris-images/$EncodedPath" -Headers $HA -OutFile $TempFile | Out-Null
if ((Get-FileHash $TempFile -Algorithm SHA256).Hash.ToLowerInvariant() -ne $ExpectedHash) { throw 'HASH DIVERGENTE' }
# Conferir tamanho/MIME na resposta e registrar apenas status, contagem e hash.
```

Não guardar HAR de uma sessão autenticada como evidência pública. Para falhas, guardar só código HTTP, código sanitizado, alias A/O/J e resultado esperado/observado.

### Preferências e privacidade push

```powershell
$Function = "$Base/functions/v1/cris-notifications"
$Later = @{action='push-preference-save'; choice='later'} | ConvertTo-Json
$Saved = Invoke-RestMethod -Method Post -Uri $Function -Headers $HA -ContentType 'application/json' -Body $Later
$Read = Invoke-RestMethod -Method Post -Uri $Function -Headers $HA -ContentType 'application/json' -Body '{"action":"push-preferences"}'
```

Confirmar `deferred_until` futuro (~7 dias do servidor). Repetir `never`, `shown`, `resume` e as condições da seção 2. Com O, enviar `{"action":"push-preference-save","choice":"never","userId":"<A_UUID>"}`: ler depois A e O e comprovar que somente O mudou.

`GET /rest/v1/cris_push_preferences?user_id=eq.<A_UUID>&select=user_id,suppress_invites` com A mostra somente A; O/J não veem A; anon é negado. DML REST direto deve ser negado. `GET /rest/v1/cris_push_subscriptions?select=id&limit=1` e `cris_push_config?select=id&limit=1` devem ser negados a todos os clientes A/O/J/anon: nem o mestre pode ler diretamente a tabela de endpoints/chaves.

Para `device-status`, usar assinatura real de teste obtida no browser **isolado**, sem registrá-la em relatório. A conta correspondente retorna somente `{registered:true}`; outra conta retorna `{registered:false}` para o mesmo objeto. Repetir sem assinatura e com outro aparelho. Sem suporte/configuração push isolados, esse item continua pendente; não criar inscrição fictícia contra um serviço externo para simular sucesso.

## 5. PC A → notebook/perfil B e backup

| Passo executável | Critério de aprovação | Evidência a guardar |
| --- | --- | --- |
| A entra na conta fictícia e abre workspace sem mídia | Documento de teste, nenhuma campanha real; requests somente ao Supabase isolado | Ref, build, revisão e alias A |
| Criar Cinematic IMAGEM e outra WEBM; criar cue `Teste start/stop` no roteiro e áudio enviado curto | WebM/fallback/camadas preservados; não usar a capa secreta na biblioteca pública | IDs e hashes, sem bytes de campanha |
| Salvar A e aguardar confirmação | Objetos confirmados antes da revisão; `media.cinematics` completo e áudio presente | Revisão, tipo, bytes, hashes, tempos |
| Abrir B com perfil/armazenamento vazio, mesma conta A | Nenhuma importação manual de backup/mídia; baixar automaticamente | Nome do perfil e storages inicialmente vazios |
| B → Minha conta → Preparar sessão neste computador | `Pronto neste dispositivo`; imagem, WebM e áudio reproduzem; roteiro/cues iguais | Revisão, IDs, captura fictícia e resultado de reprodução |
| Exportar backup COMPLETO em A e B independentemente | Mesmo documento, ignorando somente UI; mesmos bytes/tipos/hashes | Saída do comparador abaixo |
| Fechar/reabrir B sem limpar dados; preparar e reproduzir novamente | Cache local válido reutilizado; sem download repetido dos blobs já íntegros | Network: zero GETs de bytes dessas mídias; consultas de metadados/revisão são permitidas |
| Alterar A e sincronizar B | Só nova mídia precisa baixar; referências/cues preservadas | Revisão antes/depois, novos hashes |
| Criar conflito fictício A/B | Exigir escolha, preservar as duas versões | Captura/resultado de recuperação |

Usar imagens geométricas/arquivos fictícios ou as fixtures públicas já usadas pelos testes; nunca apagar mídia de campanha para provocar falha. Para exercitar TUS, usar WebM válido >6 MiB e ≤8 MiB dentro dos limites existentes; caso não exista esse arquivo, marcar **TUS não testado**, sem inflar um vídeo inválido para passar.

**Comparação exata dos backups**, sem transmissão ou alteração dos arquivos:

```powershell
node campaign-director/docs/validation/session-release-check/compare-backups.mjs 'C:\teste-privado\A.json' 'C:\teste-privado\B.json'
```

Saída obrigatória: `documentEqualIgnoringUi=true`, `allFilesEqual=true`, hash de cada Cinematic coerente com seu ID e todos os áudios enviados presentes. O comparador lê somente os arquivos exportados; isso não prova Storage, Auth, decoder ou frame. B deve exportar seu próprio backup depois do download: **não importar A em B** antes dessa prova.

### Falhas controladas, somente em homologação

- Interromper rede durante upload, reconectar, tentar sincronizar: sem revisão/estado completos enquanto faltar arquivo. Para TUS >6 MiB, observar HEAD/offset e retomada; não confundir novo envio integral com retomada aprovada.
- Interromper download B: documento/cache anterior preservado; repetir e conferir hash. Não apagar IndexedDB de A.
- Editar o roteiro em A durante download B: B deve recusar preparar uma revisão que mudou e pedir sincronização.
- Simular indisponibilidade de Storage bloqueando a requisição no DevTools, sem mudar políticas de produção. 403 não pode disparar overwrite; nenhuma falsa confirmação.
- Para corrupção/ausência remota, usar **somente objetos descartáveis de uma cópia de teste** sob controle do operador. Não realizar exclusão aqui; registrar esse ensaio como pendente se não for seguro. A falha deve bloquear a nova revisão e preservar o original local.

### Restauração real em C

1. Em A, Minha conta → Recuperação e opções avançadas → Exportar ou recuperar backup → exportar completo (inclui áudios e Cinematics). Guardar fora do perfil de browser.
2. C é um terceiro perfil descartável, sem dados da campanha. Restaurar o backup pela interface existente; não usar a conta real nem sobrescrever um perfil pessoal.
3. Para não confundir restauração com download automático, bloquear acesso ao Supabase durante esse teste, ou usar uma cópia isolada sem sessão autenticada. Não prometer funcionamento offline do shell: carregar a interface de teste antes de interromper rede.
4. Reabrir a cena restaurada, conferir roteiro/cue/IDs, reproduzir imagem/WebM/áudio. Exportar C e comparar com A pelo mesmo comando.
5. Backup com mídia faltante/corrompida (cópia descartável do arquivo JSON) deve ser recusado, preservando a restauração anterior. Nunca editar o backup original para esse teste.

## 6. Ensaio prático Windows + Android/PWA

Não foi executado em aparelhos físicos nesta revisão.

### Imagem estática — capa temporária

1. Mestre no Windows abre a mesa de homologação e confirma que cada jogador entrou por link/código e terminou o snapshot.
2. Mesa compartilhada → Teste pré-sessão → selecionar **o arquivo original `Capa Reescritos.webp`**. Referência do anexo: 305188 bytes, 1672×941. Não recomprimir, recortar ou colocar no Git; seleção é temporária e não envia automaticamente.
3. Clicar **Pré-carregar teste**. Registrar, por alias de jogador, conexão, progresso/preparo, bytes e cache. `Pronto` de preload significa mídia recebida, não decoder nem pessoa vendo.
4. Clicar **Apresentar teste** e observar o pré-roll. Cada jogador confirma enquadramento e toca **Consigo ver a imagem**. O mestre registra player iniciado e confirmação humana separadamente.
5. Imagem estática: primeiro frame automático pode ficar **Não medido**. Isso é o resultado correto quando não há API de observação; não preencher zero nem usar ACK como frame.
6. Repetir só em um jogador. Apenas ele recebe nova tentativa; outro jogador e mestre não reiniciam. Conferir cache reutilizado e rejeição de mensagens antigas.
7. Android: testar browser e PWA separadamente, primeira abertura, portrait com rotação do palco, landscape físico, barras/safe areas. Não atribuir ao relógio estimado uma precisão física em ms.
8. Encerrar teste; aguardar confirmação de cada participante; conferir UI, câmera, itens, imagens e cursores do quadro intactos.

A capa fica fora do código e não foi reenviada nesta execução. A mídia recebida pelo teste pode permanecer no cache temporário com o ciclo normal de expiração; isso não é publicação nem inclusão na biblioteca permanente.

### WebM — teste separado

1. Criar no Studio uma composição **fictícia** com WebM válido e fallback; preferir uma camada alpha e fundo simples, com cue no roteiro. Não usar o seletor de imagem do pré-sessão para importar WebM: ele aceita somente imagem estática.
2. Selecionar cena, preparar e disparar a cue pelo roteiro. Registrar manifesto/recepção, preparo de decoder, fallback, início do player e primeiro frame de vídeo **observado**, se o navegador disponibilizar `requestVideoFrameCallback`.
3. Frame do compositor não comprova instante físico da tela; pedir confirmação verbal do jogador. O botão humano foi implementado para o teste temporário de imagem, não para toda Cinematic normal.
4. Provocar uma falha controlada em apenas um cliente de teste; conferir código/fase e ação **Tentar só neste jogador** quando segura. Não reiniciar todos para esconder a falha.
5. Se autoplay estiver bloqueado, o jogador toca no próprio aparelho. Se decoder não suportar alpha, registrar fallback como fallback, não como WebM aprovado.
6. Testar substituição e encerramento; retornar ao quadro. Repetir após fechar/reabrir a PWA e após reconexão.

Registrar em [`participant-results.csv`](validation/session-release-check/participant-results.csv): build/modo/browser, conexão/snapshot, tempos disponíveis, evidência de frame, confirmação humana, erro, cache, recuperação, reinício dos demais e retorno ao quadro. Campos não medidos ficam vazios/`NOT_MEASURED`; as linhas iniciais são explicitamente **não executadas**.

## 7. Condições finais para mudar o estado

**Aprovado em ambiente real** somente com evidência das três identidades/JWTs, objetos existentes, hashes A/B, reprodução real, restauração C e aparelhos físicos. Guardar relatório sanitizado localmente; nenhum token, senha, assinatura, URL assinada, arquivo de campanha ou HAR deve entrar no GitHub.

**Aprovado somente em simulação** continua sendo a classificação dos testes Node/JSDOM e benchmarks do PR #43. Eles não fecham os itens reais acima.

**Bloqueado** continua sendo o estado dos dois SQLs/Edge Function não implantados no backend conectado e da ausência de isolamento. Nenhum item mudou para homologado só pela revisão do código.

**Requer ação manual** identifica os passos que um responsável precisa executar num ambiente isolado já disponível, ou autorizar em outro momento para produção. Este documento não solicita nem presume autorização de produção.
