// Fictional, test-only document. Never imported by the application or a campaign.
export const unknownMarker='<!--cris:toggle:v9 {"title":"Futuro","blocks":[{"type":"unknown","secret":"preservar"}]}-->';
export function cafeDesLilasCore(){return [
  {type:'h1',text:'Café des Lilas'},
  {type:'cue',text:'Ambiente Cafeteria',triggerId:'cafe-ambience'},
  {type:'toggle',title:'Colette Bernard',text:'56 anos · Proprietária\n**Texto literal legado**'},
  {type:'columns',columns:[
    {width:50,blocks:[{type:'toggle',title:'Ao reconhecer Íris',blocks:[
      {type:'h2',text:'Estado emocional'},
      {type:'paragraph',text:'Colette está preocupada.'},
      {type:'paragraph',text:'Luc pagou um café para Íris.'},
    ]},{type:'note',text:'OFF CAM: informação exclusiva do mestre.'}]},
    {width:50,blocks:[{type:'toggle',title:'Hugo Mercier',text:'Atendente · Texto legado'},
      {type:'cue',text:'Efeito sonoro',triggerId:'cafe-sfx'},
      {type:'table',text:'',headers:['Local'],rows:[['Mesa de Íris']],align:['left']}]},
  ]},
  {type:'paragraph',text:unknownMarker},
];}
