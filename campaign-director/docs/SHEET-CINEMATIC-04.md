# Ficha cinematográfica e aparência pessoal

Base: `main` em `e30848c`, após o PR #52. Esta entrega adapta a consulta da ficha à referência cinematográfica escolhida pelo usuário e acrescenta personalização com prévia. É um novo PR em rascunho, sem merge, deploy, migration ou alteração de personagem real.

## O que mudou

- Personagem em destaque: no desktop, arte central, atributos/perícias à esquerda e recursos/conteúdo à direita; em celular vertical, retrato e identidade abrem a ficha, seguidos de recursos, atributos e seções. O conteúdo pode rolar verticalmente.
- Nome com tipografia de destaque, faixas na cor escolhida, dados desenhados em SVG e marcadores segmentados de PV/PD. Campos e escolhas continuam sendo texto/controles reais, não uma imagem da ficha.
- **Aparência** acessível diretamente na consulta, também para personagens anteriores: seis cores prontas e cor livre; tamanho/posição do retrato; imagem de fundo e escurecimento; visualização cinematográfica ou compacta.
- Prévia local antes de aplicar. Cancelar não altera a ficha. Aplicar guarda um rascunho; **Salvar** sincroniza com a revisão existente. Restaurar aparência preserva o retrato e só é efetivado ao aplicar. Remover retrato/fundo também passa pela prévia.
- Barra de salvar permanece acessível durante a rolagem; perícias continuam pesquisáveis e roláveis. A lista é única, reposicionada por CSS, sem criar outro sistema de ficha/readiness/renderer.

As duas capturas enviadas pelo usuário definem a direção: token grande, nome expressivo, faixas, dados e recursos organizados ao redor. Os CSS e trechos de montagem de tela do Dossiê foram inspecionados como referência. Não foram importados seus módulos, armazenamento, login Discord, CSS global, fontes ou artes. A implementação é própria; usa Georgia e fontes de sistema, sem carregar fontes externas.

A silhueta nas capturas é um placeholder vetorial original e neutro. Não é a arte final de um personagem. A imagem escolhida pelo jogador substitui esse espaço. PNG/WebP com transparência preserva o recorte; uma foto retangular continua sendo exibida como foto, sem remoção automática de fundo. As referências e a arte de Alan não foram incorporadas ao repositório.

## Arquitetura e compatibilidade

`quadro/sheet-cinematic.js` contém funções puras de apresentação: cores, contraste, limites de enquadramento, SVGs dos dados e marcadores. `sheet-cinematic.css` é escopado à ficha. `sheet-vulcan-ui.js` continua sendo o controlador único de consulta/criação, abrindo os mesmos editores e ações existentes. `sheet-experience.js`, CRIS Fichas e o drawer Minha ficha do Quadro usam esse componente. A cadeia de importações visuais passou para504 nas três distribuições.

Nenhuma regra VULCAN, catálogo, fórmula, nível, progressão, habilidade, permissão ou contrato SQL foi alterado. O editor legado segue disponível. Não houve consulta ou alteração em produção. A tabela segue `character_sheets`, com payload JSONB, revisão CAS e RLS já existentes. Conflitos mantêm o rascunho; não há force-save.

Os ajustes são dados de apresentação no mesmo `payload.sheetExperience.theme`:

| Campo | Valores |
| --- | --- |
| `layout` | `cinematic` (padrão quando ausente) ou `compact` |
| `accent` | Cor hexadecimal RGB; valores inválidos usam padrão Carmim |
| `artScale` | 70–150%, padrão100 |
| `artX`, `artY` | 0–100%, padrões50/100 |
| `background` | Prévia de imagem escolhida pelo usuário, ou vazio |
| `backgroundDim` | 25–90%, padrão65 |

O retrato mantém o campo anterior `payload.portrait`. Propriedades desconhecidas do tema são preservadas. Ajustes não recalculam mecânica nem inserem eventos falsos de evolução. Os limites também são aplicados na exibição de JSON importado, impedindo CSS arbitrário e enquadramentos extremos. URLs com credenciais e protocolos executáveis/SVG embutido não entram na apresentação.

As imagens usam o conversor de retrato existente (PNG/JPEG/WebP até8MB/24MP, prévia WebP até720px) e a persistência da ficha. Nenhuma arte padrão é enviada na criação. O decoder assíncrono de uma prévia cancelada não aplica a imagem na edição seguinte. Não foi criada biblioteca de mídias nem transporte novo.

O texto das faixas alterna entre claro/escuro para contraste; a cor do nome é clareada mantendo o tom quando necessário. PV/PD continuam identificados pelas siglas e números, sem depender só da cor. O PD conserva o azul semântico. Os marcadores usam os valores reais, inclusive na descrição acessível. Acima de32 pontos, há no máximo32 segmentos proporcionais; o número atual/máximo permanece exato. Não renderizamos milhares de elementos para fichas antigas.

Os dados têm nomes acessíveis com atributo/perícia e os dois valores. A navegação mantém ordem de DOM coerente em celular: atributos → seções → perícias → conteúdo. A largura disponível do componente determina o layout por container query em960px, inclusive dentro do drawer. Não há efeitos em loop, WebGL, fontes remotas ou animação de fundo. O renderer e o Audio Engine do projeto permanecem intactos.

## Como personalizar

1. Abra **Fichas** ou **Quadro → menu CRIS → Minha ficha**.
2. Na consulta, clique em **Aparência**. Escolha uma paleta ou cor livre. A prévia muda sem salvar a ficha.
3. Selecione seu retrato/token e, se desejar, um fundo. Ajuste tamanho e posição; use o escurecimento para adequar o fundo à leitura.
4. Clique em **Aplicar aparência**, confira a ficha e **Salvar**. Cancelar descarta a prévia. Para voltar ao formato anterior, escolha **Compacta** em Visualização.
5. Criação guiada, habilidades, equipamento, relações, história, regras, evolução e importação/exportação continuam nos controles existentes. Em conflito de revisão, exporte o rascunho e reconcilie com a nuvem; não há sobrescrita forçada.

## Testes e validação

**834 testes locais passaram**, incluindo10 novos de apresentação: limites e URLs de tema importado; cores extremas e contraste; marcadores exatos e limitados; SVG seguro; lista única ao navegar; prévia/cancelamento; aplicar/salvar/reabrir sem alterar dados mecânicos; visual compacto e personagens antigos; conflito de revisão; restauração mantendo retrato e extensões. A suíte VULCAN anterior continua passando.

`npm --prefix campaign-director run check`, verificação de integração e build/verify/audit do artefato Pages também foram executados. O pacote inclui os novos módulos nas distribuições existentes; docs, testes, backend e fixtures ficam fora do artefato público.

No Chrome real, com o componente e SheetRepository reais, mas **identidades, Supabase e persistência do servidor simulados**:

| Ensaio | Resultado observado |
| --- | --- |
| Consulta em320/390/768/1200px | Layout responsivo; em320:305px úteis e305px de conteúdo; em768:753/753, sem overflow horizontal |
| Carmim → Âmbar → Carmim | Prévia, aplicação, salvamento e reabertura preservaram o tema |
| Retrato e fundo pelo seletor | PNG genérico aceito, convertido em WebP; retrato reaberto decodificado com480px; remoção disponível na prévia |
| Rolagem Luta no celular | Dados reais básicos mostrados como7+4=11, RA7/RB4; sem transmissão ou teste de sucesso automático |
| CRIS Fichas | Mesmo componente abriu o personagem legado fictício Nico, sem converter sua proposta de regras |
| Quadro | Drawer abriu criação VULCAN e consulta cinematográfica; fechou mantendo as duas notas fictícias do quadro |

Capturas: [validation/sheet-cinematic-04](validation/sheet-cinematic-04/). Comparação anterior: [consulta do PR52](validation/sheet-vulcan-03/vulcan-desktop.jpg). A última alteração de CSS apenas reforça as zonas escuras para fundos muito claros; as capturas mostram as composições sem imagem de fundo e com placeholder neutro. Não representam homologação de arte ou personagens reais.

Reprodução isolada:

```sh
node campaign-director/tests/fixtures/sheet-cinematic-demo.mjs /caminho/novo/qa
sites-preview start /caminho/novo/qa
```

Abra `/sheet-qa.html?case=cinema04` para a ficha fictícia pronta; use outro caso sem prefixo`cinema` para criação vazia. O ensaio contém controles visíveis para concorrência/troca de conta. O adaptador limpa somente a chave de retorno de navegação em sua cópia local da rota Fichas, para não herdar um redirecionamento de outro ensaio. **A fixture contém mocks de autenticação e não deve ser publicada.**

Android/PWA físico, teclado virtual e leitor de tela real continuam pendentes de homologação. Não foram exercitados login real, RLS em produção ou sincronização entre aparelhos físicos. Nenhuma campanha real foi alterada.
