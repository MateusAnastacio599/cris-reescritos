# OP2-GRIMÓRIO-HOMOLOGAÇÃO-02

Base conferida: main c5ba84a (PR #67 integrado), tree ced1e5847c720f935a88c7d1972e4d852779e3ec, idêntica ao checkout inicial. Branch feature/op2-grimoire-homologation-02. Nenhuma mudança de produção.

## Execução manual numa branch sem merge

O workflow existente `.github/workflows/op2-grimorio.yml` já está registrado na branch padrão com workflow_dispatch. A branch proposta mantém os testes de PR e acrescenta o job `isolated-auth-rest` exclusivamente para workflow_dispatch. Assim não é necessário integrar um workflow novo para registrá-lo antes de testar.

Disparo autorizado em terminal autenticado:

```bash
gh workflow run op2-grimorio.yml --repo MateusAnastacio599/cris-reescritos --ref feature/op2-grimoire-homologation-02
gh run list --repo MateusAnastacio599/cris-reescritos --workflow op2-grimorio.yml --branch feature/op2-grimoire-homologation-02 --event workflow_dispatch
# Selecionar o run ID retornado:
gh run watch RUN_ID --repo MateusAnastacio599/cris-reescritos --exit-status
```

Também é possível Actions → Validar catalogo OP2 → Run workflow → selecionar **feature/op2-grimoire-homologation-02**, nunca main para esta primeira execução. O job real não roda em pull_request, push ou agenda. A execução manual de main anterior ao merge desta entrega executa o workflow antigo, sem a nova stack.

## Stack e proteção

Runner efêmero ubuntu-24.04, Node22, CLI oficial Supabase3.7.0. Pasta da stack e SUPABASE_HOME exclusivos em runner.temp. CLI inicia runtime Docker oficial, com PostgreSQL/Auth/PostgREST; serviços desnecessários excluídos. Versões efetivas das imagens aparecem no resumo via nomes de imagens de docker ps (sem credenciais). CLI fixada; as versões de serviços resolvidas pelo CLI devem ser conferidas na primeira execução, sem alegar versões ainda não observadas.

Nenhum secrets.* de produção, nenhum token administrativo remoto, nenhum SUPABASE_URL de produção. Checkout sem persistir credencial; permissions contents:read. Dataset sintético existente de dois rituais/seis variantes reutilizado. Não há upload de catálogo privado, chaves, snapshots ou logs brutos. Chaves da stack geradas somente no runner, saída de start/status em arquivos temporários com permissão restrita, máscaras para os valores usados. ci-run.mjs exporta só whitelist de resultados sanitizados para job summary. Erros brutos não são publicados; nome do check que falhou pode aparecer no relatório sanitizado. Nenhum artefato é publicado.

Runner do PR #67 mantém modo privado com contagem110/SHA auditado. Modo sintético exige QA_SYNTHETIC=1 e proíbe GRIMOIRE_SOURCE simultâneo. O runner recusa API externa/HTTPS, database externa e base/Auth não vazios. Fetch HTTP recusa redirects e tem timeout. A suite reaproveitada aplica apenas estrutura mínima, catálogo e migration de leitura, sem B3/B3-H. Auth usa contas fictícias reais e PostgREST recebe JWTs reais. Paginação sintética usa página de um item para exercitar múltiplas páginas, sem chamar dois registros de uma validação de110.

O step always tenta destruir a stack e remove arquivos de credenciais mesmo se o comando de destroy falhar. A VM hospedada também é descartada ao terminar o job. Sem alteração de configuração do repositório, infraestrutura paga adicional ou agendamento.

## Evidências e estado atual

- CLI/workflow viáveis em princípio em runner Linux com Docker e acesso às distribuições oficiais; ainda não é sucesso observado.
- Checks locais: sintaxe dos dois módulos, YAML parseado e três guardas de destino/modo aprovadas. Não houve nova tentativa de baixar serviços no executor Work bloqueado.
- Conector GitHub disponível permite ler workflows e resultados, mas não oferece dispatch. gh local está instalado porém sem sessão autenticada.
- Navegador alcançou a página do workflow no GitHub, mas está **desconectado (Sign in)**, sem botão Run workflow disponível. É necessário autenticar o navegador ou executar o comando acima com gh já autenticado. Nenhuma execução de CI foi alegada ou identificada nesta etapa.

| Marco | Estado |
| --- | --- |
| Stack real iniciou no Actions | PENDENTE de dispatch autenticado |
| Primeira consulta Auth/PostgREST real | PENDENTE |
| Segurança, autorização, revogação, isolamento | Suite preparada; execução PENDENTE |
| Conteúdo110/330 pela RPC | PENDENTE; nenhuma cópia privada transferida |
| UI desktop/mobile existente integrada | PENDENTE após backend |
| Produção | Intocada; NO-GO |

A integração visual continua sendo uma etapa separada da suite HTTP. Mesmo BACKEND-PASS com fixture não autoriza instalar em produção nem valida os110 rituais. Sem aprendizagem, poderes, NEX, vocações, conjuração, LIVE/Cinematic/Director ou alterações de fichas reais.
