# DEPLOY-HYGIENE-01 · GitHub Pages com pacote público mínimo

**Escopo:** somente pipeline e validações. Não altera Quadro, Director, LUME, autenticação, armazenamento, banco nem arte da campanha. Sem deploy/merge automático.

## Diagnóstico na main anterior

Auditoria da árvore Git de 02/12/2026 (763 blobs versionados):
- Total lógico da árvore: **65,66 MiB**.
- Diretórios `campaign-director/integration-main/`, `docs/`, `tests/`, `backend/`, `schema/` e ferramentas de desenvolvimento eram enviados ao Pages porque o workflow usava `path: .`.
- As cópias dentro de `campaign-director/dist/cris/` são de runtime e **permanecem**.
- Os overlays `campaign-director/dist/assets/campaign-cover/*.b64` são usados pelo preset atmosférico e **permanecem**.

A seleção inicial da árvore aponta aproximadamente **347 arquivos e 51,67 MiB lógicos** no pacote, contra 763 arquivos e 65,66 MiB da raiz, diferença nominal de **416 arquivos e 13,99 MiB**. A medida final deve vir do job, não desta estimativa. Isso mede conteúdo lógico transferido para o artefato, não economia de Git, tráfego de cada jogador ou melhora de FPS.

## Implementação

- `scripts/build-pages-artifact.mjs`: lê caminhos versionados de `git ls-files -z`, copia somente arquivos estáticos de runtime selecionados para `build/pages/`, preservando URLs e estrutura. Recusa arquivos faltantes, symlinks e ausência de entradas críticas.
- `scripts/verify-pages-artifact.mjs`: confere lista exata de arquivos, SHA-256 de cada arquivo com a origem, seis rotas principais, links locais em HTML e imports relativos estáticos de JS. Recusa docs, fixtures, scripts, backend e outros itens de desenvolvimento no pacote.
- `.github/workflows/pages.yml`: em push da `main` ou execução manual, publica **somente** `build/pages` após validação. A publicação não é disparada pela abertura do PR.
- `.github/workflows/pages-smoke.yml`: executa build, validação, suíte Node e check de integração em PR, sem publicar.
- `tests/pages-artifact.test.js`: cobre arquivos obrigatórios, sobreposição do Director, recursos de áudio/PWA e exclusão de materiais privados/de desenvolvimento.

### Inclusões deliberadas

`index.html`, `sw.js`, `manifest.webmanifest`, scripts/estilos/ícones da raiz, `assets/`, `quadro/`, `lume/` e `campaign-director/dist/`. Os diretórios de recursos preservam os caminhos atualmente usados, inclusive a cópia integrada e os PNG/WebM em Base64.

### Exclusões deliberadas **do pacote publicado**, não do Git

`campaign-director/integration-main/`, `campaign-director/docs/`, `campaign-director/tests/`, `campaign-director/backend/`, `campaign-director/schema/`, `campaign-director/scripts/`, arquivos de configuração e documentação da raiz. Sem exclusões físicas ou mudanças nas versões fonte.

## Critérios de aceite

1. CI do PR aprova seleção, cópia, hashes, links e imports; os comandos `npm --prefix campaign-director run check`, `npm --prefix campaign-director test` e `node campaign-director/scripts/check-integration.mjs` passam.
2. Artefato não contém relatórios, SQL, segredos, mocks, testes nem utilitários de desenvolvimento.
3. Mesmo layout de URLs para Hub, Quadro principal e integrado, LUME, Director, mídia, efeitos e recursos PWA.
4. Antes de merge, executar smoke manual em preview/ambiente isolado: login, PWA, Quadro (mestre/jogador), cena do Director, WebM e áudio. Não usar campanhas reais como fixture.
5. Manter PR em rascunho até os checks e a revisão; **não** mesclar nem disparar deploy.

## Limites

Teste de existência/hash/import não comprova renderização, WebRTC ou cache offline em aparelho físico. Falhas de CSS `url()` ou referências construídas dinamicamente podem exigir validação manual adicional. A mudança afeta somente qual conteúdo entra no artefato do GitHub Pages; não reduz o tamanho do clone Git ou modifica hospedagens externas do Director.

A pendência histórica de privacidade no PR #45 é **independente**: não é resolvida pela redução do pacote publicado.


## Homologação adicional de artefato (02/12/2026)

O smoke do GitHub Actions para o commit `8dbb9a7` passou: seleção, montagem, verificação, suíte completa do Campaign Director e integração, com artefato `cris-pages-candidate` anexado sem publicação. Foi baixado e inspecionado o ZIP gerado pelo próprio Actions, não apenas a árvore de código.

- **347 arquivos**, **51,67 MiB lógicos** após extração.
- **1.486 referências estáticas locais** de HTML, CSS, manifestos PWA, imports JS e `new URL(..., import.meta.url)` validadas, **zero caminhos ausentes**.
- Teste HTTP local: retorno **200** para Hub, Quadro, LUME, notícias da LUME, Director, Hub integrado, Quadro integrado, `sw.js`, manifesto, áudio e overlay WebM em Base64.
- O verificador adicional `scripts/audit-pages-links.mjs` foi incorporado ao CI de PR e ao pipeline Pages antes do upload.
- **Limite expresso:** a tentativa de teste visual em Chromium/Playwright foi bloqueada por política do ambiente de execução (`ERR_BLOCKED_BY_ADMINISTRATOR` para servidor localhost). Nenhuma homologação visual, login real, WebRTC, Supabase, Spotify, Cinematic/PWA físico ou entrega da arte no GitHub Pages foi comprovada por esse bloqueio. Precisam de teste manual autorizado antes do merge.

O PR permanece em rascunho, e a `main` não foi alterada.
