// Fictional game equipment only; numbers refer to VULCAN v8 PDF pages.
const rows=(category,page,data)=>data.trim().split('\n').map(line=>{const [name,cost,load,description]=line.split('|');return {id:name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-'),name,cost:Number(cost),load:Number(load),description,category,page,source:'vulcan-v8'};});
// Gamma: arsenal de missão, sem custo de PC; preço original consta na descrição.
export const GAMMA_ITEMS = [
  {
    "id": "gamma-soco-ingles",
    "name": "[GAMMA] Soco-inglês",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: I. Disponível na van sem custo de PC. Corpo a corpo, uma mão; RA+1 Impacto; ágil, funcional, pequena.",
    "category": "GAMMA · Armas simples",
    "page": 2,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-soqueira-com-espinhos",
    "name": "[GAMMA] Soqueira com Espinhos",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. Corpo a corpo, uma mão; RA+1 Perfuração; ágil, funcional, pequena.",
    "category": "GAMMA · Armas simples",
    "page": 2,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-soqueira-com-laminas",
    "name": "[GAMMA] Soqueira com Lâminas",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. Corpo a corpo, uma mão; RA+1 Corte; ágil, funcional, pequena.",
    "category": "GAMMA · Armas simples",
    "page": 2,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-martelo",
    "name": "[GAMMA] Martelo",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: I. Disponível na van sem custo de PC. Corpo a corpo, uma mão; RA+1 Impacto; cruel.",
    "category": "GAMMA · Armas simples",
    "page": 2,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-pistola",
    "name": "[GAMMA] Pistola",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: III. Disponível na van sem custo de PC. À distância, uma mão; RA+3 Perfuração; disparo (10), fogo.",
    "category": "GAMMA · Armas simples",
    "page": 2,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-revolver",
    "name": "[GAMMA] Revólver",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. À distância, uma mão; RA+3 Perfuração; disparo (6), fogo.",
    "category": "GAMMA · Armas simples",
    "page": 2,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-arco",
    "name": "[GAMMA] Arco",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. À distância, duas mãos; RA+1 Perfuração; disparo (1), recarga livre.",
    "category": "GAMMA · Armas simples",
    "page": 2,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-besta",
    "name": "[GAMMA] Besta",
    "cost": 0,
    "load": 2,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. À distância, duas mãos; RA+2 Perfuração; disparo (1).",
    "category": "GAMMA · Armas simples",
    "page": 2,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-faca-militar",
    "name": "[GAMMA] Faca Militar",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. Corpo a corpo, uma mão; RA+2 Corte; arremessável, pequena.",
    "category": "GAMMA · Armas táticas",
    "page": 3,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-machado-de-bombeiro",
    "name": "[GAMMA] Machado de Bombeiro",
    "cost": 0,
    "load": 2,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. Corpo a corpo, duas mãos; RA+4 Corte; pungente.",
    "category": "GAMMA · Armas táticas",
    "page": 3,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-marreta",
    "name": "[GAMMA] Marreta",
    "cost": 0,
    "load": 2,
    "description": "Preço de referência: I. Disponível na van sem custo de PC. Corpo a corpo, duas mãos; RA+4 Impacto.",
    "category": "GAMMA · Armas táticas",
    "page": 3,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-taser",
    "name": "[GAMMA] Taser",
    "cost": 0,
    "load": 2,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. Corpo a corpo, duas mãos; alvo atordoado por 1 rodada; Físico + Vigor DT 13 evita. Bateria: 2 usos.",
    "category": "GAMMA · Armas táticas",
    "page": 3,
    "source": "gamma-playtest",
    "usesMax": 2
  },
  {
    "id": "gamma-submetralhadora",
    "name": "[GAMMA] Submetralhadora",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: III. Disponível na van sem custo de PC. À distância, uma mão; RA+4 Perfuração; disparo (20), fogo, rajada.",
    "category": "GAMMA · Armas táticas",
    "page": 3,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-espingarda",
    "name": "[GAMMA] Espingarda",
    "cost": 0,
    "load": 2,
    "description": "Preço de referência: III. Disponível na van sem custo de PC. À distância, duas mãos; RA+5 Perfuração; disparo (6), fogo; +1 passo no ataque em alcance curto.",
    "category": "GAMMA · Armas táticas",
    "page": 3,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-espada",
    "name": "[GAMMA] Espada",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. Corpo a corpo, uma mão; RA+4 Corte.",
    "category": "GAMMA · Armas históricas",
    "page": 4,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-lanca",
    "name": "[GAMMA] Lança",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. Corpo a corpo, uma mão; RA+2 Perfuração; alongada.",
    "category": "GAMMA · Armas históricas",
    "page": 4,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-balas-curtas-10",
    "name": "[GAMMA] Balas curtas (10)",
    "cost": 0,
    "load": 0.5,
    "description": "Preço de referência: I. Disponível na van sem custo de PC. Pacote de 10; pistolas, revólveres e submetralhadoras.",
    "category": "GAMMA · Munição",
    "page": 4,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-balas-longas-10",
    "name": "[GAMMA] Balas longas (10)",
    "cost": 0,
    "load": 0.5,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. Pacote de 10; fuzis e metralhadoras.",
    "category": "GAMMA · Munição",
    "page": 4,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-cartuchos-10",
    "name": "[GAMMA] Cartuchos (10)",
    "cost": 0,
    "load": 0.5,
    "description": "Preço de referência: I. Disponível na van sem custo de PC. Pacote de 10; espingardas.",
    "category": "GAMMA · Munição",
    "page": 4,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-flechas-10",
    "name": "[GAMMA] Flechas (10)",
    "cost": 0,
    "load": 0.5,
    "description": "Preço de referência: I. Disponível na van sem custo de PC. Pacote de 10; arcos e bestas. Recupere metade das disparadas ao fim da cena se puder recolhê-las.",
    "category": "GAMMA · Munição",
    "page": 4,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-amuleto",
    "name": "[GAMMA] Amuleto",
    "cost": 0,
    "load": 0.5,
    "description": "Preço de referência: I. Disponível na van sem custo de PC. +1 em Disciplina.",
    "category": "GAMMA · Vestuário",
    "page": 5,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-bandoleira",
    "name": "[GAMMA] Bandoleira",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. Uma vez por rodada, saque um item como ação livre.",
    "category": "GAMMA · Vestuário",
    "page": 5,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-coturno",
    "name": "[GAMMA] Coturno",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: I. Disponível na van sem custo de PC. +1 em Atletismo.",
    "category": "GAMMA · Vestuário",
    "page": 5,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-jaleco",
    "name": "[GAMMA] Jaleco",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: I. Disponível na van sem custo de PC. +1 em Inspecionar.",
    "category": "GAMMA · Vestuário",
    "page": 5,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-jaqueta-de-couro",
    "name": "[GAMMA] Jaqueta de Couro",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: I. Disponível na van sem custo de PC. Uma vez por cena, ao passar em teste social, some uma rolagem adicional à PA.",
    "category": "GAMMA · Vestuário",
    "page": 5,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-mochila",
    "name": "[GAMMA] Mochila",
    "cost": 0,
    "load": 0,
    "description": "Preço de referência: I. Disponível na van sem custo de PC. Vestida, aumenta a capacidade de carga em 2 espaços; não ocupa espaço.",
    "category": "GAMMA · Vestuário",
    "page": 5,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-oculos-escuros",
    "name": "[GAMMA] Óculos Escuros",
    "cost": 0,
    "load": 0.5,
    "description": "Preço de referência: I. Disponível na van sem custo de PC. Uma vez por cena, repita um dado de teste social.",
    "category": "GAMMA · Vestuário",
    "page": 5,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-protecao-antichama",
    "name": "[GAMMA] Proteção Antichama",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: III. Disponível na van sem custo de PC. 2 PA contra fogo mundano ou paranormal.",
    "category": "GAMMA · Vestuário",
    "page": 5,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-protecao-anticorte",
    "name": "[GAMMA] Proteção Anticorte",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: III. Disponível na van sem custo de PC. 2 PA contra corte mundano ou paranormal.",
    "category": "GAMMA · Vestuário",
    "page": 5,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-protecao-antiperfuracao",
    "name": "[GAMMA] Proteção Antiperfuração",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: III. Disponível na van sem custo de PC. 2 PA contra perfuração mundana ou paranormal, exceto armas de fogo.",
    "category": "GAMMA · Vestuário",
    "page": 5,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-protecao-balistica",
    "name": "[GAMMA] Proteção Balística",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: III. Disponível na van sem custo de PC. 2 PA contra perfuração de armas de fogo mundana ou paranormal.",
    "category": "GAMMA · Vestuário",
    "page": 5,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-protecao-de-choque",
    "name": "[GAMMA] Proteção de Choque",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: III. Disponível na van sem custo de PC. 2 PA contra impacto mundano ou paranormal.",
    "category": "GAMMA · Vestuário",
    "page": 5,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-protecao-isolante",
    "name": "[GAMMA] Proteção Isolante",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: III. Disponível na van sem custo de PC. 2 PA contra eletricidade mundana ou paranormal.",
    "category": "GAMMA · Vestuário",
    "page": 6,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-protecao-quimica",
    "name": "[GAMMA] Proteção Química",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: III. Disponível na van sem custo de PC. 2 PA contra dano químico mundano ou paranormal.",
    "category": "GAMMA · Vestuário",
    "page": 6,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-protecao-radiologica",
    "name": "[GAMMA] Proteção Radiológica",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: III. Disponível na van sem custo de PC. 2 PA contra radiação mundana ou paranormal.",
    "category": "GAMMA · Vestuário",
    "page": 6,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-protecao-termica",
    "name": "[GAMMA] Proteção Térmica",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: III. Disponível na van sem custo de PC. 2 PA contra frio mundano ou paranormal.",
    "category": "GAMMA · Vestuário",
    "page": 6,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-roupa-de-ginastica",
    "name": "[GAMMA] Roupa de Ginástica",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: I. Disponível na van sem custo de PC. +1 em Acrobacia.",
    "category": "GAMMA · Vestuário",
    "page": 6,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-traje-social",
    "name": "[GAMMA] Traje Social",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: I. Disponível na van sem custo de PC. +1 em Carisma.",
    "category": "GAMMA · Vestuário",
    "page": 6,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-anti-hemorragico",
    "name": "[GAMMA] Anti-Hemorrágico",
    "cost": 0,
    "load": 0.5,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. Ação: 2 PA contra hemorragia até o fim da cena; não acumula na mesma cena.",
    "category": "GAMMA · Medicamentos",
    "page": 6,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-betabloqueador",
    "name": "[GAMMA] Betabloqueador",
    "cost": 0,
    "load": 0.5,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. Ação: 2 PA contra dano emocional até o fim da cena; não acumula na mesma cena.",
    "category": "GAMMA · Medicamentos",
    "page": 6,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-cicatrizante",
    "name": "[GAMMA] Cicatrizante",
    "cost": 0,
    "load": 0.5,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. Ação: recupera 2d4 PV.",
    "category": "GAMMA · Medicamentos",
    "page": 6,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-coagulante",
    "name": "[GAMMA] Coagulante",
    "cost": 0,
    "load": 0.5,
    "description": "Preço de referência: I. Disponível na van sem custo de PC. Ação: evita o próximo aumento de DT do teste de morte nesta cena.",
    "category": "GAMMA · Medicamentos",
    "page": 6,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-estimulante",
    "name": "[GAMMA] Estimulante",
    "cost": 0,
    "load": 0.5,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. Ação: recupera 2d4 PD.",
    "category": "GAMMA · Medicamentos",
    "page": 6,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-binoculos",
    "name": "[GAMMA] Binóculos",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: I. Disponível na van sem custo de PC. +1d8 em Percepção para enxergar à distância.",
    "category": "GAMMA · Itens gerais",
    "page": 7,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-celular",
    "name": "[GAMMA] Celular",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. Lanterna fraca: reduz em um passo as penalidades de iluminação.",
    "category": "GAMMA · Itens gerais",
    "page": 7,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-corda",
    "name": "[GAMMA] Corda",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: I. Disponível na van sem custo de PC. 10 m; +1d6 em Atletismo para descer buracos ou muros; rompe com 2 de dano de corte ou Atletismo DT 13.",
    "category": "GAMMA · Itens gerais",
    "page": 7,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-decodificador-eletronico",
    "name": "[GAMMA] Decodificador Eletrônico",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. Evita −2 passos em Tecnologia para desabilitar dispositivos.",
    "category": "GAMMA · Itens gerais",
    "page": 7,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-estojo-de-disfarces",
    "name": "[GAMMA] Estojo de Disfarces",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. Evita −2 passos em Enganação para disfarçar-se.",
    "category": "GAMMA · Itens gerais",
    "page": 7,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-gazua",
    "name": "[GAMMA] Gazua",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: I. Disponível na van sem custo de PC. Evita −2 passos em Crime para abrir fechaduras.",
    "category": "GAMMA · Itens gerais",
    "page": 7,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-kit-de-primeiros-socorros",
    "name": "[GAMMA] Kit de Primeiros Socorros",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: I. Disponível na van sem custo de PC. +1d6 em Medicina para primeiros socorros; se o dado de bônus cair em 1, descarte o kit.",
    "category": "GAMMA · Itens gerais",
    "page": 7,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-lanterna",
    "name": "[GAMMA] Lanterna",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: I. Disponível na van sem custo de PC. Ignora penalidades de escuridão.",
    "category": "GAMMA · Itens gerais",
    "page": 7,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-maleta-de-medicamentos",
    "name": "[GAMMA] Maleta de Medicamentos",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. Evita −2 passos em Medicina.",
    "category": "GAMMA · Itens gerais",
    "page": 7,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-notebook",
    "name": "[GAMMA] Notebook",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. +1 em Tecnologia.",
    "category": "GAMMA · Itens gerais",
    "page": 7,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-armadilha-de-presas-rubras",
    "name": "[GAMMA] Armadilha de Presas Rubras",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: III. Disponível na van sem custo de PC. No jogo: alvo fica agarrado, sofre 1d6 Perfuração de Sangue e 1d6 hemorragia por rodada até o fim da cena. Ação para colocar; Percepção DT 12 como reação. Não se rearma; quebra DT 7, RD 5, PV 5. Limite: 1 unidade para a equipe.",
    "category": "GAMMA · Itens paranormais",
    "page": 8,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-bola-de-pem",
    "name": "[GAMMA] Bola de PEM",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: III. Disponível na van sem custo de PC. No jogo: efeito paranormal de Energia após 1d4 rodadas ou desconexão; 2d4 eletricidade em alcance curto e eletrônicos indisponíveis por 1d4 rodadas. Limite: 1 unidade para a equipe.",
    "category": "GAMMA · Itens paranormais",
    "page": 8,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-fio-espiralado",
    "name": "[GAMMA] Fio Espiralado",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: III. Disponível na van sem custo de PC. No jogo: alvo atordoado por 1 rodada. Ação para colocar; Percepção DT 12 como reação; ação para recolher se não acionado. Limite: 1 unidade para a equipe.",
    "category": "GAMMA · Itens paranormais",
    "page": 8,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-mascara-espelhada",
    "name": "[GAMMA] Máscara Espelhada",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: III. Disponível na van sem custo de PC. Ação para vestir; −2 Percepção. Reação quando você é alvo único de um ser: interrompe a ação dele (ainda gasta) e a máscara se quebra. Limite: 1 unidade para a equipe.",
    "category": "GAMMA · Itens paranormais",
    "page": 8,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-camera-modificada",
    "name": "[GAMMA] Câmera Modificada",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. Fotografe um ponto de interesse para revelar possíveis vestígios de eventos paranormais. Limite: 1 unidade para a equipe.",
    "category": "GAMMA · Ferramentas da Ordem",
    "page": 9,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-compendio-da-ordem",
    "name": "[GAMMA] Compêndio da Ordem",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. Consulte o documento de pesquisa da Ordem e compare evidências para identificar a manifestação. PDF distribuído separadamente. Limite: 1 unidade para a equipe.",
    "category": "GAMMA · Ferramentas da Ordem",
    "page": 9,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-lanterna-de-estouro-ultravioleta",
    "name": "[GAMMA] Lanterna de Estouro Ultravioleta",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. Revela vestígios e reações paranormais à luz UV; 3 cargas. Iluminação comum não consome carga. Limite: 1 unidade para a equipe.",
    "category": "GAMMA · Ferramentas da Ordem",
    "page": 9,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-leitor-infravermelho",
    "name": "[GAMMA] Leitor Infravermelho",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. Lê gradientes e padrões térmicos paranormais, silhuetas e movimentos residuais; requer interpretação. Limite: 1 unidade para a equipe.",
    "category": "GAMMA · Ferramentas da Ordem",
    "page": 10,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-medidor-emf",
    "name": "[GAMMA] Medidor EMF",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. Capta resíduos paranormais por ondas e apitos de frequência específica no ponto correto. Limite: 1 unidade para a equipe.",
    "category": "GAMMA · Ferramentas da Ordem",
    "page": 10,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-po-revelador",
    "name": "[GAMMA] Pó Revelador",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. Reage sobre superfícies em cores e formas conforme o elemento paranormal; 5 usos. Limite: 1 unidade para a equipe.",
    "category": "GAMMA · Ferramentas da Ordem",
    "page": 10,
    "source": "gamma-playtest",
    "usesMax": 5
  },
  {
    "id": "gamma-radio-modificado",
    "name": "[GAMMA] Rádio Modificado",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. Recupera registros sonoros de eventos que danificaram a Membrana; exige interpretação. Limite: 1 unidade para a equipe.",
    "category": "GAMMA · Ferramentas da Ordem",
    "page": 10,
    "source": "gamma-playtest"
  },
  {
    "id": "gamma-termometro-diferencial",
    "name": "[GAMMA] Termômetro Diferencial",
    "cost": 0,
    "load": 1,
    "description": "Preço de referência: II. Disponível na van sem custo de PC. Compara a temperatura de objetos com o ambiente para identificar variações paranormais sutis. Limite: 1 unidade para a equipe.",
    "category": "GAMMA · Ferramentas da Ordem",
    "page": 10,
    "source": "gamma-playtest"
  }
];
export const ITEMS=[
 ...GAMMA_ITEMS,
 ...rows('Munição',46,`Pacote de munição curta|1|1|10 ataques; anote se são balas, flechas ou cartuchos.
Pacote de munição grossa|1|1|5 ataques; anote se são balas, flechas, cartuchos ou outro tipo.`),
 ...rows('Consumíveis',57,`
Cafeína|0|1|Uma ação remove Cansado e dá +d4 em agilidade, reação e resistir ao sono até terminar a cena; impede dormir nas próximas 3 cenas.
Garrafa de álcool|0|1|2 usos. Uma ação suprime condições; Vigor DT 7 (+3 por uso no dia), falha deixa Confuso até o interlúdio. Efeitos mais duradouros retornam depois.
Gazua|1|1|Consumir aumenta Crime um passo ao Abrir Fechaduras.
Incenso|1|1|3 usos. Um uso no interlúdio recupera d6 PD de cada presente, sem ação. Benefício uma vez por dia.
Kit de análise de evidências|1|3|3 usos; ação armazena provas e permite Revisar Caso sem ambiente confortável. Cada uso reduz carga em 1.
Kit de fabricação|1|3|3 usos; permite Fabricar/Consertar sem acesso a recursos. Cada uso reduz carga em 1.
Maço de cigarro|0|1|20 usos. Ação e Vigor DT 7 (+3 por uso desde o interlúdio) recuperam 1 PD; falha também deixa Fraco até terminar a cena.
Refeição nutritiva|1|1|Permite Alimentar-se sem recursos e aumenta um passo de recuperação de PV ao Dormir.
Refeição rápida|1|1|Permite Alimentar-se sem recursos; +d4 nos testes do interlúdio (a ação da p.84 diz d6; confirmar com a mesa).
Refeição saborosa|1|1|Permite Alimentar-se sem recursos e concede ambiente confortável durante o interlúdio.
`),
 ...rows('Eletrônicos',59,`
Alarme de movimento|1|1|Uma ação instala; movimento significativo em alcance longo aciona alerta e reduz Furtividade de quem o ativou em 2 passos.
Aparelho hacker|2|1|Hack técnico recebe 5 segundos adicionais.
Bloqueador de sinal|2|1|Impede comunicação dos dispositivos de rádio num local inteiro.
Câmera digital|0|1|Uma ação registra foto/vídeo; permite examinar visualmente pontos à distância. Registros relevantes dão +d6 em Revisar Caso e Recapitular.
Celular|1|1|Com internet: +d4 em Atualidades. Lanterna fraca ilumina cone curto.
Drone|3|2|Uma ação liga; exige Tecnologia treinada e uma mão para controlar. Usa bônus de animal: guarda auxilia aliados na zona, esperto leva 3 espaços, guia ajuda espionagem/hack.
Equipamento de escuta|1|2|Receptor e 3 transmissores. Instalação Crime DT 10 (+3 se discreta); resultado também é a DT para encontrar. Capta alcance longo.
Lanterna|0|1|Ilumina cone longo; uma ação pode ofuscar alvo próximo por uma rodada, imune depois. +1 PC permite UV, com +d6 em Examinar.
Leitor EMF|1|1|Empunhado revela pontos próximos que aceitam Ocultismo, Tecnologia ou Máquinas, sem ação.
Notebook|1|2|Internet dá +d4 em Atualidades; Relaxar recupera +d4 PD. Tela ilumina cone curto.
Óculos de visão noturna|1|1|Vestidos ignoram Ocultação; resistências a luz e Ofuscado sofrem −1 passo.
Ponto espião|3|1|Comunicação entre usuários; +d6 em Crime para ocultar o aparelho.
Radar|1|2|Uma ação e uma mão para ligar; localiza seres em alcance longo, exceto incorpóreos. Observar deixa Sobrecarregado.
Rádio portátil|1|1|Permite comunicação livre entre rádios enquanto empunhado com uma mão.
`),
 ...rows('Explosivos',62,`
Galão vermelho|2|3|Dano de fogo/balístico detona raio curto: RA+8, metade Impacto/metade Fogo; dano contínuo. Acrobacia DT 13 reduz e evita condição.
Mina antipessoal|2|2|Instale com Tática DT 10/PA 10; detone com ação em alcance longo. Tática causa RA+10 Perfuração em raio curto; Acrobacia reduz à metade.
Granada de atordoamento|1|1|Ação e Pontaria arremessam em alcance curto; raio curto, resistência DT do teste. Atordoado 1 rodada; Vigor muda para Fraco e Desorientado.
Granada de borracha|1|1|Arremesso de Pontaria; raio curto, RB+3 Impacto não letal. Acrobacia reduz metade.
Granada de fragmentação|1|1|Arremesso de Pontaria; raio curto, RA+5 metade Impacto/metade Perfuração. Acrobacia reduz metade.
Granada de gás lacrimogêneo|1|1|Raio curto: Cego por rodada; Vigor muda para Desorientado. Gás dura 2 rodadas.
Granada de gás sonífero|1|1|Raio curto: Inconsciente/Caído ou, em ação intensa, Fraco/Desorientado. Vigor reduz ou evita conforme situação. Gás dura 2 rodadas.
Granada incendiária|1|1|Raio curto: RA+3 Fogo e dano contínuo 2 rodadas; Acrobacia reduz metade e evita condição.
Granada de fumaça|1|1|Raio curto recebe Ocultação Total por 2 rodadas.
Granada de PEM|2|1|Raio curto: RA+3 elétrico, Vigor reduz metade. Desativa eletrônicos em alcance longo até terminar a cena. Também classificada como eletrônico no PDF.
`),
 ...rows('Medicamentos',64,`
Kit de primeiros socorros|1|3|3 usos. Um uso permite Primeiros Socorros/Cuidados Prolongados sem recursos. Carga cai 1 por uso.
Anestesia|2|1|Ação: DT de Lesão −3 na cena. Fora de 0 PV ou ao recuperar PV, fica Inconsciente; Vigor DT 10 muda para Fraco/Desorientado 2 rodadas.
Antibiótico|2|1|Ação remove 1 acúmulo de condição; sem condições, concede +d6 em resistências por 2 rodadas.
Calmante|1|1|Ação e Disciplina DT 7: sucesso cura RA PD.
Cicatrizante|1|1|Ação e Medicina DT 7: sucesso cura RA PV.
Estimulante|2|1|Ação aumenta Físico e Mente em um passo por 3 rodadas; depois Cansado até terminar a cena.
`),
 ...rows('Operacionais',65,`
Acessório reconfortante|2|1|Vestido/empunhado: +d4 em Disciplina. Permite Relaxar sem conforto, com recuperação −1 passo.
Algemas|0|1|Agarrar por 3 acima ou duas vezes seguidas prende pulsos; mãos −1 passo ou impede movimento. Escapar: Abrir Fechaduras 3d6 ou chave.
Animal adestrado|1|0|+d4 em ações de guarda, esperto ou guia. Se o dado rolar 1, não ajuda mais na cena.
Aplicador de medicamentos|2|1|Armazena 3 doses, consideradas empunhadas enquanto vestido. Uma vez por rodada aplica sem ação; recarregar dose custa ação.
Arpéu|1|1|Pontaria fixa o gancho; +d6 em Atletismo para Alcançar/Escalar quando adequado.
Bandoleira|1|1|Armazena 3 itens de carga 1; contam como empunhados enquanto vestida. Guardar nela custa ação.
Binóculos|1|1|+d4 para observar coisas distantes.
Brinquedo de animal|1|1|+d4 em Sobrevivência para adestrar; bônus dos animais adestrados sobe um passo.
Caderno de investigação|2|1|Permite Compartilhar ou Recapitular uma vez adicional na cena, inclusive fora da investigação original.
Casaco furtivo|1|1|Vestido: +d6 em Furtividade para esconder-se; concede dado de esconderijo adicional.
Corda|0|2|Rolo de 10 metros para usos narrativos.
Documentos falsos|1|1|Autoridade: +1 passo em Burocracia, Enganação, Intimidar e Persuasão. Verificação treinada DT 7 pode reverter o bônus para penalidade do grupo. +1 PC para documentos reais.
Equipamento de sobrevivência|1|2|+d6 em Sobrevivência para acampar/orientar; ignora Ambiente Precário.
Fita de isolamento policial|1|2|Uma ação isola área; Atenção Inesperada/Distração viram Sem Evento na investigação opcional.
Granada falsa|0|1|Arremesse como granada: quem acredita fica Desprevenido por rodada; Intuição evita.
Instrumento musical|1|1|+d4 em Artes empunhado. Artes DT 10 com ação estende bônus a testes de Emoção contra até Emoção seres na cena.
Isqueiro|0|1|Produz chama e luz em 3 metros.
Manual de treinamento|2|1|Escolha uma perícia; permite usar treinamento especial ao Treinar com o item.
Máscara de gás|1|1|Vestida: resistências dependentes de respiração +1 passo.
Mochila|1|0|Vestida: armazena 4 espaços; +1 PC aumenta para 8. Não usa espaço próprio.
Óculos escuros|0|1|Vestidos: imune a Ofuscado.
Paraquedas|1|3|Anula queda com Acrobacia/Tática d8+. Sem treino ou queda curta, +d6 em Acrobacia para reduzir dano.
Pé de cabra|1|1|Duas mãos: +d6 em Arrombar/Sustentar. Arma improvisada RA+1 Impacto, ataque −1 passo, destrói cobertura parcial.
Pistola sinalizadora|2|1|Sinal ilumina e reduz Furtividade em alcance longo; +d6 para rastrear. Munição de 2 usos. Arma improvisada RA+1 Fogo com dano contínuo.
Roupa de camuflagem|1|2|Permite esconder-se com Sobrevivência em ambientes apropriados.
Sapatos de corrida|0|1|Vestidos: um dado de fôlego adicional em Perseguição.
Soqueiras|0|1|+1 dano desarmado; aceitam propriedades de armas corpo a corpo.
Trajes elegantes|2|1|2/4/6/8/10 PC concedem d4/d6/d8/d10/d12 em Enganação, Intimidar e Persuasão. Alvo pode resistir com Disciplina DT 10.
Traje hazmat|2|2|+d6 em resistência ambiental e 1 ponto de armadura.
Vestes sagradas|2|1|Pode usar Ocultismo em Persuasão e Defender-se.
Arame farpado|2|2|Armadilha: 9 metros difíceis; RB+2 Corte ao atravessar, Acrobacia evita. Instalar: Crime/Sobrevivência, resultado define DT.
Armadilha de urso|2|2|RA+4 Corte e imobiliza; Percepção reduz metade/evita. Atletismo solta, cada falha causa RB+2 Corte.
Armadilha de descarga elétrica|2|2|RA+5 Eletricidade em 3m; Vigor reduz metade, exceto quem acionou.
Armadilha de rede|2|2|Cone de 6m, Agarrado; Acrobacia evita.
Armadilha de fosso camuflado|2|2|Queda de 3m, RB+2 Impacto; Acrobacia evita, Atletismo para sair.
`)
];
export const WEAPON_PROPERTIES=`
anexada|Anexada|1|all|47|Vestida em vez de empunhada; apenas arma de uma mão, não pesada.
acoplavel|Acoplável|1|all|47|Duas armas com a propriedade podem ser unidas; uma deve ser simples, com dano reduzido uma categoria.
destrutiva|Destrutiva|1|all|48|Destrói cobertura parcial; uma segunda aplicação ignora 5 RD de pontos de armadura.
discreta|Discreta|1|all|48|Carga −1; +d4 em Crime para ocultar. Não pesada nem Chamativa.
flexivel|Flexível|1|all|48|Uma ou duas mãos; não pesada.
impetuosa|Impetuosa|1|all|48|Primeiro ataque contra quem ainda não te atacou +1 passo.
util|Útil|1|all|48|+d4 em uma perícia adequada, exceto Luta/Pontaria; escolha ao obter.
versatil|Versátil|1|all|48|Escolha tipos de dano não paranormal/emocional; usa um ou metade de cada.
aprimorada|Aprimorada|2|all|48|+2 dano; pode repetir uma vez por +1 PC, total +4 dano.
area|Área|2|all|48|Atinge alvos adjacentes ao original; podem reagir se defenderam.
efeito-critico|Efeito crítico|2|all|48|Crítico aplica condição por rodada; resistência escolhida DT do dano evita.
perigosa|Perigosa|2|all|48|Crítico com dois resultados 5 ou mais.
efeito-especial|Efeito especial|3|all|48|Aplica condição; resistência escolhida DT do dano reduz metade e evita.
arremessavel|Arremessável|1|melee|49|Arremessa a alcance longo, soma RB ao dano; não pesada.
alongada|Alongada|1|melee|49|Ataques opostos ao seu −1 passo.
aparada|Aparada|1|melee|49|Se perde ataque oposto com total 10+, reduz RB do dano.
poderosa|Poderosa|1|melee|49|Manobra bem-sucedida causa RB + metade do bônus de dano.
tecnica|Técnica|1|melee|49|Manobras +1 passo.
sequencial|Sequencial|3|melee|49|Ataque adicional; todos os ataques da ação com Luta −1 passo.
mira-livre|Mira livre|1|ranged|49|Mirar sem ação, reduzindo um passo do bônus.
reaproveitamento|Reaproveitamento|1|ranged|49|Ação e Percepção DT 7 recuperam RB munições.
mista|Mista|2|ranged|49|Derrubar/Desarmar/Quebrar com Pontaria contra Luta; causa RB + metade do bônus.
visao-calor|Visão de calor|1|firearm|49|Ocultação reduz uma categoria.
mira-laser|Mira laser|1|firearm|49|Mirar +1 passo; incompatível com Imprecisa.
mira-telescopica|Mira telescópica|1|firearm|49|Alcance +1 categoria.
silenciador|Silenciador|1|firearm|49|Penalidade de Furtividade após disparo passa a −1 passo.
rajada|Rajada|3|firearm|50|Ataque adicional; todos os ataques com Pontaria −1 passo.
amena|Amena|-1|all|50|Dano usa RB em vez de RA, ou −2 se já usava RB.
chamativa|Chamativa|-1|all|50|Crime para ocultar e Furtividade −1 passo; incompatível com Discreta.
fragil|Frágil|-1|all|50|Quebra após 3 usos; repetição reduz usos, mínimo 1.
espacosa|Espaçosa|-1|all|50|Dobra a carga. Alguns exemplos do livro usam valores divergentes.
improvisada|Improvisada|-1|all|50|Teste de ataque −1 passo.
inofensiva|Inofensiva|-2|all|50|Dano não letal.
desperdicante|Desperdiçante|-1|ranged|50|Gasta 2 munições por ataque.
impotente|Impotente|-1|ranged|50|Alcance −1 categoria.
imprecisa|Imprecisa|-1|ranged|50|Mirar −1 passo; incompatível com Mira Laser.
recarga-lenta|Recarga lenta|-1|ranged|50|Recarrega com ação após ataque; livre implica −1 passo em todos os testes da rodada.
mecanismo-falho|Mecanismo falho|-1|ranged|50|Disparo: d12, 1 trava. Falha crítica também trava. Ação e Máquinas DT 7 destravam.
`.trim().split('\n').map(line=>{const [id,name,cost,scope,page,description]=line.split('|');return {id,name,cost:Number(cost),scope,page:Number(page),description};});
export const ARMOR_PROPERTIES=`
discreta|Discreta|1|all|Carga −1; +d4 para ocultar. Incompatível com Espaçosa.
espacosa|Espaçosa|-1|all|Carga +1.
atrapalhada|Atrapalhada|-1|armor|Uma perícia sofre −1 passo; pode repetir em perícias ou intensidade.
improvisada|Improvisada|-2|armor|Ponto de armadura reduz 5 em vez de 10 dano.
alto-impacto|Alto impacto|1|shield|Pode atacar como arma tática corpo a corpo e receber propriedades positivas dela.
amplo|Amplo|1|shield|Pode proteger aliados adjacentes; limiar para reduzir dano +2.
anexado|Anexado|1|shield|Pode vestir em vez de empunhar.
sacrificavel|Sacrificável|1|shield|+1 ponto de armadura; pode repetir.
tatico|Tático|1|shield|Limiar para reduzir dano −2.
aprimorado|Aprimorado|2|shield|Reduz RA em vez de RB.
`.trim().split('\n').map(line=>{const[id,name,cost,scope,description]=line.split('|');return{id,name,cost:Number(cost),scope,description,page:54};});
