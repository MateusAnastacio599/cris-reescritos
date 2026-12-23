# Director — refinamento de documento

Base: `main f4a6bc383da41ff76b6aba8d3521b8f83ee5377d`, com PR #70 integrado. Branch própria `feature/director-document-polish-01`.

## Experiência entregue

- Paleta de dez cores: padrão, cinza, marrom, laranja, amarelo, verde, azul, roxo, rosa e vermelho. Texto e fundo têm tons diferentes, dessaturados e adequados ao tema escuro. Valores antigos como `red`, `yellow` e `purple` continuam nos documentos, sem conversão de dados.
- Cards com retrato, nome, idade/função na mesma linha e descrição com peso normal. Cabeçalhos usam a família limpa da interface; o corpo conserva a formatação do documento. Campos opcionais vazios não deixam linhas na apresentação.
- Edição direta com menus `⋯`: imagem, abertura inicial, aparência e exclusão deixam o corpo do roteiro. Controles aparecem por hover, foco ou interação por toque, com espaço reservado para evitar saltos na linha.
- Colunas com menu contextual, paleta individual, mover à esquerda/direita, transferir/remover e desagrupar. O divisor continua arrastável e operável pelo teclado; proporções por slider ficam em uma opção recolhida. Os conteúdos têm altura independente e as colunas empilham em espaços estreitos, mantendo as proporções salvas no modelo.
- Grupo de informações genérico: título/ícone opcionais, corpo com o mesmo editor completo, borda discreta e fundo cinza suave por padrão. Aceita aninhamento, pistas, listas e cues sem associar descoberta a execução automática.
- Visualizador de imagem reutilizável na leitura e na edição. Retratos e imagens abrem inteiros, com proporção preservada, fundo escuro, fechamento por botão/Escape/fundo e setas em galerias. O clique não expande cards, não executa cues e não compartilha mídia.
- Em qualquer seleção de imagem: **Enviar arquivo** ou **Inserir por URL**. URL tem prévia, confirmação e cancelamento. A confirmação importa os bytes para o armazenamento existente e conserva a URL original como referência privada; reabrir o documento não consulta novamente o site externo.
- Cabeçalho mais compacto, retirada visual de indicadores repetidos e contagem redundante, espaçamentos menores e ferramentas auxiliares de direção recolhidas durante a escrita. O botão **Direção** as reabre; o modo sessão conserva seus recursos. Nenhuma autorização muda com a remoção de um rótulo visual.

## Correspondência com as referências

As quatro imagens fornecidas foram lidas como referência de composição. Elas não foram copiadas para o repositório, pois contêm conteúdo da campanha real.

| Observado nas referências | Alteração implementada |
| --- | --- |
| Card fechado com grande área vazia ao lado do aberto | `align-items:start` no grid e altura automática nas colunas/cards |
| Grandes superfícies amarela/vermelha | Mesmos tokens persistidos, com tons de fundo mais discretos |
| Idade, função e descrição com peso excessivo | Peso normal explícito nos metadados; destaque reservado ao nome |
| Configurações e “Trocar imagem” ocupando linhas | Ações transferidas para `⋯`; o retrato passa a abrir o visualizador |
| Painel amplo de colunas | Menu de coluna, submenus compactos e controles de proporção recolhidos |
| Informações Luc/Íris, rotina e hospedagem em pequenos agrupamentos | Novo bloco Grupo de informações, livre e não recolhível |

Essa tabela descreve a implementação comparada com o material do usuário, **não uma comparação de capturas renderizadas antes/depois**. A inspeção visual real permanece pendente pelo impedimento abaixo.

## URLs: comportamento e limites

Não existe proxy, requisição no servidor, navegação automática ou contorno de CORS. O navegador busca o arquivo com CORS, sem credenciais, sem Referer e sem seguir redirecionamentos. URLs locais, IPs literais, credenciais embutidas e protocolos fora de http/https são recusados. A validação do nome não faz resolução DNS própria; a política de rede do navegador continua aplicável.

O conteúdo precisa ser PNG/JPEG/WebP válido, dentro dos limites de imagem existentes. O importador limita a resposta a 8 MB durante a leitura do stream, verifica MIME/cabeçalho/dimensões/hash e aplica tempo limite. SVG/HTML não são aceitos. A prévia usa um Blob local, não um `<img src>` apontando para a URL externa. Até confirmar, não há referência no roteiro nem gravação de mídia. Cancelamento e troca de endereço invalidam prévias pendentes.

Alguns sites bloqueiam importação por CORS, exigem autenticação ou redirecionam o link. A interface explica a falha e mantém a alternativa de arquivo; não promete importar de qualquer site. Após confirmar, a cópia local continua disponível mesmo se o link original expirar, e acompanha os backups e a sincronização existentes.

## Compatibilidade e privacidade

Workspaces antigos continuam aceitos nos schemas 3/4. O schema **5** é usado quando o roteiro passa a conter grupos de informações, referências de URL ou novos tokens de cor. Esse limite impede clientes antigos de abrir e sobrescrever conteúdo/mídia que não compreendem, aproveitando o fluxo de recuperação existente. Não há downgrade automático nem migration SQL.

As mídias continuam no IndexedDB existente e nos manifestos privados de backup/nuvem; apenas a referência opcional de origem é acrescentada ao bloco. Arquivos substituídos não são apagados, preservando desfazer e backups. As regras de identidade, revisão/CAS e privacidade permanecem as existentes. Nenhum personagem, roteiro real, campanha ou serviço de produção foi editado.

LIVE e protocolos/renderizadores de Cinematics não são alterados. As versões de importações dos módulos que dependem do editor/armazenamento são atualizadas até a entrada para evitar mistura com código antigo em cache.

## Café des Lilas e reprodução

A fixture existente foi refinada com Colette e Hugo lado a lado, proporções 55/45, Colette aberta/Hugo fechado, três grupos de informações e a galeria. A área de backup da demonstração fica recolhida. Ela usa armazenamento prefixado, não entra na campanha real e continua fora do pacote de produção.

Na raiz do checkout:

```sh
python -m http.server 8765 --bind 127.0.0.1
```

Abrir `http://127.0.0.1:8765/campaign-director/tests/fixtures/cafe-des-lilas-rich.html`.

Sequência sugerida de conferência: alternar Editar/Apresentar; abrir `⋯`; mudar cor, proporção e ordem das colunas; usar teclado no divisor; inserir um grupo; ampliar retrato; navegar na galeria; inserir URL direta com CORS; cancelar uma prévia; confirmar outra; salvar/reabrir/exportar/importar a cópia. Os cues só devem executar por seu controle próprio.

Os testes exercitam esses controles em jsdom e verificam a persistência dos formatos, URLs, bytes e cores. Testes de CSS verificam os contratos de alinhamento/estilos, sem tratá-los como prova de altura ou legibilidade em navegador.

## Limitações da homologação

`chromium --version` continua falhando porque `/usr/lib/chromium/chromium` não existe; o caminho aponta para `/opt/codex/browsers/chromium`, também ausente. Não há capturas reais, comparação renderizada antes/depois, inspeção de contraste percebido, teste de toque/file picker nativo ou prova de layout/rolagem real. Não foi usada imagem gerada como evidência de interface.

Nenhum Supabase real ou URL externa real foi usado nos testes. As políticas privadas já existentes continuam sendo dependência da sincronização. Os testes de URL usam respostas isoladas, incluindo falhas de CORS, tamanho, formato e cancelamento.

Entrega em PR em rascunho, sem merge e sem deploy. A homologação visual real deve ser concluída em navegador disponível; as funcionalidades não foram interrompidas por esse bloqueio.

## Verificação executada

- `npm --prefix campaign-director test`: **1.041 testes aprovados**, zero falhas, zero ignorados; inclui 13 novos testes de interação, importação, visualizador, grupos e compatibilidade.
- `npm --prefix campaign-director run check`: módulos, imports, shell, CSS, manifesto e áudio aprovados.
- `node campaign-director/scripts/check-integration.mjs`: sintaxe dos motores e assets aprovada.
- Montagem, verificação e auditoria do pacote Pages: **435 arquivos, 53,16 MiB, 1.670 referências e nenhuma ausente**. Fixture e testes ficam fora do pacote; nenhuma publicação executada.
- Grafo de cache atualizado para `documentpolish01` em 54 módulos dependentes, com teste de propagação até a entrada. Mudanças em arquivos de Cinematics se limitam às URLs de importação dos módulos dependentes.

Esses resultados comprovam os comportamentos automatizados e a integridade do pacote. Não substituem a homologação visual real nem uma sincronização com Supabase real.
