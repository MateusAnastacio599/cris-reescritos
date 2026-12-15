# SHEET-EXPERIENCE-02 — identidade e antecedentes

Continuação isolada do PR #50, sem merge ou publicação. Base remota auditada: `f84e88e`. O #50 permanece em rascunho; este incremento deve ser revisado depois dele, preservando suas correções de UUID e CI.

## Implementado

- Retrato ocupa a composição do dossiê, com identidade sobre gradiente legível; recursos e atributos continuam imediatamente abaixo. Sem retrato, cabeçalho compacto, sem exigir uma ilustração.
- Em Regras e personalização, **Exibição do retrato** permite preencher a composição ou mostrar o token inteiro. Escala e enquadramento permanecem disponíveis.
- Cada etapa do criador explica a decisão que o jogador está tomando.
- **Vocação e passado** inclui antecedentes opcionais: de onde vim, vínculo, marca do passado e motivo para investigar. História livre permanece disponível.
- Antecedentes aparecem na revisão e na consulta de Notas e história. Não concedem bônus, não alteram vocação/perfil/atributos e não são transmitidos automaticamente ao quadro. Antecedente mecânico depende de regra específica adotada; esta rodada não inventa esse catálogo.

## Contrato

`sheetExperience.background` é um objeto opcional com `origin`, `bond`, `mark`, `drive` (textos até 2000 caracteres). Propriedades desconhecidas continuam preservadas. Não há migração de fichas antigas, obrigatoriedade retroativa ou alteração dos presets de progressão. O normalizador existente preserva os campos e o save passa pela mesma revisão/CAS/RLS do #50.

`sheetExperience.theme.portraitFit` admite `contain`; demais valores usam `cover`. Nenhum valor não confiável é interpolado como regra de CSS. Mudanças de visual não alteram dados mecânicos. Root, integração e dist recebem o mesmo componente; imports afetados usam versão 502.

## Guia

1. Edite a ficha e abra a etapa **Vocação e passado**.
2. Expanda **Construir meus antecedentes** e responda só o que ajudar seu conceito.
3. Salve o rascunho ou conclua após a revisão; a história livre não é substituída.
4. Na consulta, abra **Regras e personalização** para escolher o enquadramento do retrato, aplique e salve as alterações.

## Validação

**799 testes aprovados**, verificação estática e integração aprovadas; pacote público validado sem referências ausentes, sem publicação.

Testes adicionados cobrem campos opcionais, ausência de efeitos mecânicos, legado/propriedades extras, limites/tipos, persistência na nuvem simulada, escaping e configuração segura do retrato.

Chrome real: criação com Le reconstruído, Analista/Cientista, antecedentes preenchidos e salvos no rascunho, revisão e conclusão. Ficha consultável com 11 PV/9 PD e dois atributos d8; antecedentes preservados. Em iframe de 320 px, largura útil/conteúdo 305/305, sem rolagem horizontal. Visual com retrato fictício existente conferido a 390 px. Persistência usa adaptador real com servidor simulado; não é homologação de Supabase autenticado/RLS ou Android físico.

![Antecedentes no criador](evidence/sheet-experience-02/antecedentes.jpg)
![Composição com retrato genérico de QA](evidence/sheet-experience-02/retrato-390.jpg)

As imagens são capturas de QA isolado, com personagens fictícios. Referências artísticas e originais privados não foram adicionados ao Git. Nenhuma tabela, migration, campanha real, renderer ou Audio Engine foi alterada.

A direção de produto do roteiro está registrada em [Director: construir, preparar e mestrar](DIRECTOR-SECOND-BRAIN-01.md). É planejamento, não implementação do escudo/cronologia.
