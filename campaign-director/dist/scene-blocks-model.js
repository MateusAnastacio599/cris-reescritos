import {publicImageURL} from './image-url-policy.js?v=documentpolish01';
import {walkBlocks} from './editor-tree.js?v=documentpolish01';
import {toggleBackground} from './editor-colors.js?v=documentpolish01';

export const sceneContainerTypes=new Set(['disclosure','character','interest','gallery','group']);
export const isSceneContainer=b=>sceneContainerTypes.has(b?.type);
export const isSceneBlock=b=>isSceneContainer(b)||b?.type==='image'||b?.type==='columns'&&b.version===2;
export const sceneFields={
 disclosure:['title','initialOpen','blocks','background'],
 group:['title','icon','blocks','background'],
 character:['title','age','role','description','portrayal','imageId','sourceUrl','initialOpen','blocks','background'],
 interest:['title','icon','description','imageId','sourceUrl','initialAvailable','discovered','initialOpen','blocks','background'],
 gallery:['title','layout','blocks','background'],image:['imageId','alt','caption','sourceUrl'],
};
export const imageReference=value=>typeof value==='string'&&(!value||/^image-[a-f0-9]{64}$/.test(value));
export const pointAvailable=b=>b.discovered??b.initialAvailable;
const textFields=['title','age','role','description','alt','caption','icon','sourceUrl','portrayal'];
const oldFields={paragraph:['text'],h1:['text'],h2:['text'],h3:['text'],list:['text'],quote:['text'],note:['text'],divider:['text'],
 numbered:['text','number'],todo:['text','checked'],cue:['text','triggerId'],clue:['text','itemId','campaignId','action'],table:['text','headers','rows','align']};

export function validSceneBlock(block){
 try{walkBlocks([block],b=>{
  let fields=sceneFields[b.type]??oldFields[b.type];
  if(b.type==='toggle')fields=['title','background',...('blocks' in b?['blocks']:['text'])];
  if(b.type==='columns')fields=['version','columns'];
  if(!fields||Object.keys(b).some(k=>k!=='type'&&!fields.includes(k)))throw Error('Unknown field');
  for(const k of textFields)if(k in b&&typeof b[k]!=='string')throw Error('Invalid text');
  if('text' in b&&typeof b.text!=='string')throw Error('Invalid text');
  if('background' in b&&b.background!=null&&!toggleBackground(b.background))throw Error('Invalid background');
  if(b.sourceUrl){publicImageURL(b.sourceUrl);}
  if('imageId' in b&&!imageReference(b.imageId))throw Error('Invalid media');
  if(isSceneContainer(b)&&(!Array.isArray(b.blocks)||typeof b.title!=='string'))throw Error('Invalid container');
  if(['disclosure','character','interest'].includes(b.type)&&typeof b.initialOpen!=='boolean')throw Error('Invalid opening');
  if(b.type==='image'&&(!imageReference(b.imageId)||typeof b.alt!=='string'||typeof b.caption!=='string'))throw Error('Invalid image');
  if(['character','interest'].includes(b.type)&&(typeof b.description!=='string'||!imageReference(b.imageId)))throw Error('Invalid card');
  if(b.type==='character'&&[b.age,b.role].some(v=>typeof v!=='string'))throw Error('Invalid character');
  if(b.type==='interest'&&(typeof b.initialAvailable!=='boolean'||b.discovered!==null&&typeof b.discovered!=='boolean'))throw Error('Invalid discovery');
  if(b.type==='gallery'&&!['grid','list'].includes(b.layout))throw Error('Invalid gallery');
  if(b.type==='toggle'){
   if(typeof b.title!=='string'||b.background!=null&&!toggleBackground(b.background))throw Error('Invalid legacy toggle');
   if('blocks' in b){if(!Array.isArray(b.blocks)||b.blocks.some(c=>!['paragraph','h1','h2','h3'].includes(c.type)||Object.keys(c).some(k=>!['type','text'].includes(k))))throw Error('Invalid v2');}
   else if(typeof b.text!=='string')throw Error('Invalid v1');
  }
  if(b.type==='columns'){
   if(b.version!==undefined&&b.version!==2||!Array.isArray(b.columns)||![2,3].includes(b.columns.length)||b.columns.reduce((n,c)=>n+c.width,0)!==100)throw Error('Invalid columns');
   for(const c of b.columns){
    if(!Number.isInteger(c.width)||c.width<20||!Array.isArray(c.blocks)||c.background!=null&&!toggleBackground(c.background)||Object.keys(c).some(k=>!['width','blocks','background'].includes(k)))throw Error('Invalid column');
    if(b.version!==2&&c.blocks.some(child=>!['paragraph','h1','h2','h3','list','numbered','quote','note','toggle','table','cue','divider'].includes(child.type)))throw Error('Invalid v1 column child');
   }
  }
  if(b.type==='table'&&(!Array.isArray(b.headers)||!b.headers.length||!b.headers.every(v=>typeof v==='string')||!Array.isArray(b.rows)||b.rows.some(row=>!Array.isArray(row)||row.length!==b.headers.length||row.some(v=>typeof v!=='string'))))throw Error('Invalid table');
  if(b.type==='cue'&&typeof b.triggerId!=='string')throw Error('Invalid cue');
  if(b.type==='todo'&&typeof b.checked!=='boolean')throw Error('Invalid checklist');
  if(b.type==='numbered'&&b.number!==undefined&&!Number.isSafeInteger(b.number))throw Error('Invalid list');
 });return true;}catch{return false;}
}

export function newSceneBlock(type){
 const paragraph=()=>({type:'paragraph',text:''});
 if(type==='group')return {type,title:'',icon:'',background:'gray',blocks:[paragraph()]};
 if(type==='disclosure')return {type,title:'Recolhível',initialOpen:false,blocks:[paragraph()]};
 if(type==='character')return {type,title:'Novo personagem',age:'',role:'',description:'',imageId:'',initialOpen:false,blocks:[paragraph()]};
 if(type==='interest')return {type,title:'Novo ponto de interesse',description:'',imageId:'',initialAvailable:true,discovered:null,initialOpen:false,blocks:[paragraph()]};
 if(type==='gallery')return {type,title:'Galeria',layout:'grid',blocks:[]};
 if(type==='image')return {type,imageId:'',alt:'',caption:''};
 return null;
}
