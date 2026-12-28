# Ficha Gamma

## Como jogar

Uma ficha nova abre a criação rápida no nível 1. Escolha Perfil → Vocação → Ocupação. O rascunho guarda a etapa, o nome e as escolhas. Confira os dados, escolha opcionalmente itens do Arsenal da Van e confirme. Em Equipamento, a ficha Gamma abre o catálogo filtrado pela Van. Selecione Todas as categorias para consultar outros itens. A mesa define o equipamento permitido.

Para manter o fluxo anterior, selecione Usar criação anterior no primeiro passo. A troca descarta as escolhas Gamma após confirmação e conserva nome e jogador. Fichas prontas e rascunhos com progressão anterior não são convertidos.

Em Habilidades, confira o perfil, marcadores, vocação, limites e bônus de ferimento e trauma. Use Evoluir para subir um nível por vez. A progressão aumenta os máximos e mantém PV e PD atuais, sem recuperar recursos. Esta é uma decisão de implementação conservadora. Poderes gerais e efeitos de especialização são acordos manuais. Registre os marcos futuros em Ocupação e especialização.

Em História, registre as relações, as motivações e o uso na missão. Desmarque manualmente após o descanso narrativo. No menu, em Habilidades ou Equipamento, consulte o resumo do Compêndio por instrumento. A mesa controla posse e autorização. O resumo não inclui os gráficos EMF nem determina a manifestação.

## Compatibilidade

A ficha mantém o envelope de armazenamento anterior e contratos existentes. sheetExperience.gamma.system igual a gamma-quick-1 identifica uma criação rápida. Fichas antigas permanecem nas regras anteriores. Usar o planejamento de ocupação nelas não ativa o motor Gamma. Não há migração de personagens, instalação SQL ou mudanças de NEX.

A tabela de perícias do Playtest Gamma orienta atributos e nomes. Os identificadores internos persuasao e pesquisar permanecem estáveis para Carisma e Inspecionar. A ocupação fornece os valores no nível 1. A natureza define os ganhos seguintes. Treinamentos nos níveis 3, 6 e 9 respeitam Mente e o limite de patamar. Perito tem progressão específica. Os três perfis e dez vocações fornecem orientação de uso. Efeitos circunstanciais dependem da mesa.

A criação avançada, o recálculo retroativo após mudança de atributos e a conversão de fichas prontas ficam fora desta versão. Inventário, condições e demais subsistemas ainda aproveitam regras preexistentes. Pecados continuam específicos de Krampus.

## Verificação antes da publicação

- Executar node --test campaign-director/tests/sheet*.js.
- Conferir no navegador desktop e mobile a criação, os campos condicionais, avanços, relações e guia por instrumento.
- Homologar ida e volta em nuvem com usuário e ficha de teste isolados, inclusive importação de cópia antiga e restauração do rascunho.

## Ideias reservadas

Preparar um guia do mestre por tipo de cena, com exemplos, Compêndio, fontes por página e regras da mesa identificadas. Derivar um escudo de consulta rápida para ações, investigação, combate, ferimentos e traumas.
