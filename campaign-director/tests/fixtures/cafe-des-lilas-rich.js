import {newSceneBlock} from '../../dist/scene-blocks-model.js?v=carddetails01';
export const demoCampaignId='qa-cafe-des-lilas-rich';
const node=(type,props)=>({...newSceneBlock(type),...props});
const p=text=>({type:'paragraph',text});
export function cafeDesLilasRich(images={}){
 const colette=node('character',{title:'Colette Bernard',age:'56',role:'Proprietária do Café des Lilas',description:'Cabelos grisalhos presos, avental marrom e olhos cansados.',portrayal:'Maternal, comunicativa e preocupada com os acontecimentos recentes.',imageId:images.colette||'',blocks:[
  {type:'h3',text:'Estado emocional'},p('Conhecia Luc há anos. Está **abalada** com a notícia da morte dele.'),
  {type:'h3',text:'Ao reconhecer Íris'},{type:'quote',text:'*Sim, conheço essa moça. Aconteceu alguma coisa com ela?*'},
  p('<!--cris:u-->Aguardar a resposta dos jogadores.<!--/cris:u-->'),
  {type:'note',text:'Caso descubra que Íris está desaparecida, demonstra preocupação e menciona Luc.'},
  node('disclosure',{title:'Possíveis desdobramentos',blocks:[
   p('Luc pagou um café para Íris certa vez. Colette acreditava que estivesse interessado nela.'),
   {type:'clue',text:'Uma mesa perto da janela',itemId:'qa-table-note',campaignId:'00000000-0000-4000-8000-000000000001',action:'reveal'},
   node('disclosure',{title:'Um detalhe durante a conversa',blocks:[p('Um copo vibra sobre o balcão.'),{type:'cue',text:'Louça e sino da porta',triggerId:'cafe-sfx'}]}),
  ]}),
 ]});
 colette.initialOpen=true;
 colette.blocks.splice(6,0,node('group',{title:'Luc e Íris',blocks:[p('— Inclusive, eu cheguei a ver os dois juntos. O Luc pagou um café para ela uma vez.'),p('Acreditava que Luc estivesse interessado nela. Não sabe se havia algo além disso.')]}),node('group',{title:'Rotina de Íris',blocks:[p('Frequentava o café desde o início do mês. Era reservada e passava bastante tempo olhando pela janela.'),p('<!--cris:color:green:none-->♧ Novo ponto de interesse: Mesa de Íris<!--/cris:color-->')]}),node('group',{title:'Hospedagem',blocks:[p('Já viu Íris entrando no edifício vizinho.'),p('— Acho que ela estava hospedada ali do lado. Vocês podem perguntar para Giselle.')]}));
 const hugo=node('character',{title:'Hugo Mercier',age:'23',role:'Atendente',description:'Mangas dobradas e um avental escuro.',portrayal:'Descontraído, prestativo e indiscreto.',imageId:images.hugo||'',blocks:[
  {type:'h3',text:'Uma conversa entre pedidos'},p('<!--cris:color:purple:none-->Ele tenta manter o café funcionando.<!--/cris:color--> Olha para Colette antes de falar de Luc.'),
  p('“A moça da janela? Ela ficava desenhando no guardanapo.”'),
 ]});
 return {
  id:'qa-cafe-rich-scene',title:'Café des Lilas',layers:[],timeline:[],cues:[],
  triggers:[{id:'cafe-ambience',name:'Ambiente Cafeteria',assetId:'asset-room',volume:.5},{id:'cafe-sfx',name:'Sino da porta',assetId:'asset-bell',volume:.5}],
  blocks:[p('*Um pequeno sino toca acima da porta quando vocês entram. O cheiro de café toma conta do ambiente. Algumas mesas estão ocupadas.*'),
   {type:'cue',text:'Ambiente Cafeteria',triggerId:'cafe-ambience'},
   {type:'columns',version:2,columns:[{width:55,blocks:[colette]},{width:45,blocks:[hugo]}]},
   node('gallery',{title:'Pontos de interesse',layout:'grid',blocks:[
    node('interest',{title:'Balcão',icon:'coffee',description:'O movimento do café passa por aqui.',imageId:images.cafe||'',initialAvailable:true,blocks:[p('Pedidos, contas e conversas entre clientes. Colette observa o salão enquanto atende.')]}),
    node('interest',{title:'Quadro de avisos',icon:'clipboard-list',description:'Cartazes e pequenos anúncios do bairro.',imageId:images.board||'',initialAvailable:true,blocks:[p('Um espaço para o mestre registrar o que os jogadores examinam.')]}),
    node('interest',{title:'Mesa de Íris',icon:'armchair',description:'A mesa junto à janela.',imageId:images.cafe||'',initialAvailable:false,blocks:[p('O mestre pode marcar este ponto como descoberto quando a conversa levar até ele.'),{type:'note',text:'Não apresentar este detalhe antes de os jogadores o descobrirem.'}]}),
   ]}),
   node('gallery',{title:'Referências da cena',layout:'grid',blocks:[node('image',{imageId:images.board||'',alt:'Referência visual de investigação',caption:'Documentos e lembranças do bairro'}),node('image',{imageId:images.cafe||'',alt:'Referência visual do ambiente',caption:'A cidade do lado de fora'})]}),
   node('disclosure',{title:'Anotações de sessão',blocks:[
    {type:'todo',text:'Perguntaram sobre Íris',checked:false},{type:'list',text:'Apresentar os pontos disponíveis.'},{type:'numbered',text:'Escutar o que os jogadores querem investigar.',number:1},
    {type:'divider',text:''},{type:'table',text:'',headers:['Pessoa','Observação'],rows:[['Colette','Preocupação com Luc'],['Hugo','Conhece a rotina do café']],align:['left','left']},
    {type:'columns',version:2,columns:[{width:50,blocks:[{type:'h3',text:'Falas de apoio'},p('Responda às ações dos jogadores, sem impor uma sequência.')]},{width:50,blocks:[{type:'note',text:'Informações exclusivamente do mestre.'}]}]},
   ]}),
   {type:'toggle',title:'Notas antigas preservadas',text:'**Este texto continua literal no recolhível antigo.**'},
  ],
 };
}
