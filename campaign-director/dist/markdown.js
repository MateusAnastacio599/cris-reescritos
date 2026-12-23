import {isSceneBlock,validSceneBlock,sceneFields} from './scene-blocks-model.js?v=documentpolish01';
import {readSceneBlock} from './scene-blocks-view.js?v=documentpolish01';
import {walkBlocks} from './editor-tree.js?v=documentpolish01';
import {protectColorMarkup,serializeColor,toggleBackground,toggleBackgroundAttribute} from './editor-colors.js?v=documentpolish01';
import {isColumnBlock,validColumns,readColumnsHTML} from './editor-columns-model.js?v=documentpolish01';

const decodeURIComponentSafe=value=>{try{return decodeURIComponent(value);}catch{return value;}};
export const escapeHTML = value => String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
export const TOGGLE_CHILD_TYPES = Object.freeze(['paragraph','h1','h2','h3']);
function validToggleChildren(children){
  if(!Array.isArray(children))return false;
  for(const child of children){
    if(!TOGGLE_CHILD_TYPES.includes(child?.type)||typeof child.text!=='string'||
      Object.keys(child).some(key=>key!=='type'&&key!=='text'))return false;
  }
  return true;
}
export const isRichToggle = block => block?.type === 'toggle' && Array.isArray(block.blocks);

function validColumnContent(block){
  if(!isColumnBlock(block))return false;
  const hasOnly=(...keys)=>Object.keys(block).every(key=>keys.includes(key));
  switch(block.type){
    case 'toggle': {
      if(typeof block.title!=='string'||(block.background!=null&&!toggleBackground(block.background)))return false;
      return 'blocks' in block
        ? hasOnly('type','title','background','blocks')&&validToggleChildren(block.blocks)
        : hasOnly('type','title','background','text')&&typeof block.text==='string';
    }
    case 'table': {
      const {text,headers,rows,align}=block;
      return hasOnly('type','text','headers','rows','align')&&(text===undefined||typeof text==='string')&&
        Array.isArray(headers)&&headers.length>0&&headers.every(cell=>typeof cell==='string')&&
        Array.isArray(rows)&&rows.every(row=>Array.isArray(row)&&row.length===headers.length&&row.every(cell=>typeof cell==='string'))&&
        (align===undefined||Array.isArray(align)&&align.length===headers.length&&align.every(value=>['left','right','center'].includes(value)));
    }
    case 'cue': return hasOnly('type','text','triggerId')&&typeof block.text==='string'&&typeof block.triggerId==='string';
    case 'numbered': return hasOnly('type','text','number')&&typeof block.text==='string'&&(block.number===undefined||Number.isSafeInteger(block.number));
    default: return hasOnly('type','text')&&typeof block.text==='string';
  }
}


export function tableCells(line){
  const value=line.trim().replace(/^\|/,'').replace(/(?<!\\)\|$/,'');const cells=[];let cell='',escaped=false,wiki=0;
  for(let i=0;i<value.length;i++){const ch=value[i];if(escaped){cell+=ch==='|'?'|':'\\'+ch;escaped=false;continue;}if(ch==='\\'){escaped=true;continue;}if(value.slice(i,i+2)==='[[')wiki++;if(value.slice(i,i+2)===']]')wiki=Math.max(0,wiki-1);if(ch==='|'&&!wiki){cells.push(cell.trim());cell='';}else cell+=ch;}
  if(escaped)cell+='\\';cells.push(cell.trim());return cells.map(cell=>cell.replace(/<br\s*\/?>/gi,'\n'));
}
export function parseBlocks(markdown) {
  const result=[],lines=String(markdown??'').split(/\r?\n/);let paragraph=[];
  const flush=()=>{if(paragraph.length){result.push({type:'paragraph',text:paragraph.join('\n')});paragraph=[];}};
  for(let i=0;i<lines.length;i++){
    const raw=lines[i],text=raw.trim();if(!text){flush();continue;}
    const sceneMarker=raw.match(/^<!--cris:block:v1 (.*)-->$/s);
    if(sceneMarker){
      let block={type:'paragraph',text:raw};
      try{const data=JSON.parse(sceneMarker[1]);if(isSceneBlock(data)&&validSceneBlock(data))block=data;}catch{}
      flush();result.push(block);continue;
    }
    const columnsMarker=raw.match(/^<!--cris:columns:v1 (.*)-->$/s);
    if(columnsMarker){
      let block={type:'paragraph',text:raw};
      try{
        const data=JSON.parse(columnsMarker[1]);
        if(data&&Object.keys(data).every(key=>key==='columns')&&validColumns(data.columns,validColumnContent)){
          block={type:'columns',columns:data.columns};
        }
      }catch{/* Keep the original marker visible for recovery. */}
      flush();result.push(block);continue;
    }
    const toggle = raw.match(/^<!--cris:toggle:v1 (.+)-->$/);
    if(toggle){
      try {
        const data=JSON.parse(toggle[1]);
        const {title, text: content, background} = data??{};
        if(typeof title==='string' && typeof content==='string'&&Object.keys(data).every(key=>['title','text','background'].includes(key))){
          const block={type:'toggle',title,text:content};
          const color=toggleBackground(background);
          if(color)block.background=color;
          flush();result.push(block);continue;
        }
      } catch { /* Preserve malformed markers as ordinary text. */ }
    }
    const richToggle = raw.match(/^<!--cris:toggle:v2 (.*)-->$/s);
    if(richToggle){
      let block={type:'paragraph',text:raw};
      try {
        const data=JSON.parse(richToggle[1]);
        if(typeof data?.title==='string' && validToggleChildren(data.blocks) &&
          Object.keys(data).every(key=>['title','background','blocks'].includes(key))){
          block={type:'toggle',title:data.title,blocks:data.blocks};
          const color=toggleBackground(data.background);
          if(color)block.background=color;
        }
      } catch { /* Retain malformed v2 markers verbatim for recovery. */ }
      flush();result.push(block);continue;
    }
    if(text.includes('|')&&i+1<lines.length&&tableCells(lines[i+1]).every(cell=>/^:?-{3,}:?$/.test(cell))){
      flush();const headers=tableCells(text),align=tableCells(lines[++i]).map(v=>v.startsWith(':')&&v.endsWith(':')?'center':v.endsWith(':')?'right':'left'),rows=[];
      while(i+1<lines.length&&lines[i+1].trim()&&lines[i+1].includes('|')){const row=tableCells(lines[++i]);rows.push(headers.map((_,n)=>row[n]||''));}
      result.push({type:'table',text:'',headers,rows,align});continue;
    }
    let type='paragraph',value=text,extra={},match;
    if(text==='<!--cris:empty-->'){flush();result.push({type:'paragraph',text:''});continue;}
    if((match=text.match(/^\[\[clue(-hide)?:([^:|\]]*):([^|\]]*)\|(.*)\]\]$/))){type='clue';extra={campaignId:match[2],itemId:decodeURIComponentSafe(match[3]),action:match[1]?'hide':'reveal'};value=match[4];}
    else if((match=text.match(/^\[\[cue:([^|\]]*)\|(.*)\]\]$/))){type='cue';extra={triggerId:match[1]};value=match[2];}
    else if((match=text.match(/^\[\[note:(.*)\]\]$/))){type='note';value=match[1];}
    else if(text==='---'||text==='***'){type='divider';value='';}
    else if((match=text.match(/^(#{1,3}) (.*)$/))){type='h'+match[1].length;value=match[2];}
    else if(text.startsWith('> ')){type='quote';value=text.slice(2);}
    else if((match=text.match(/^- \[([ xX])\] ?(.*)$/))){type='todo';value=match[2];extra={checked:match[1].toLowerCase()==='x'};}
    else if(/^[-*] /.test(text)){type='list';value=text.slice(2);}
    else if((match=text.match(/^(\d+)\. (.*)$/))){type='numbered';value=match[2];extra={number:Number(match[1])};}
    if(type==='paragraph')paragraph.push(value);else{flush();result.push({type,text:value.replace(/<br\s*\/?>/gi,'\n'),...extra});}
  }
  flush();return result.length?result:[{type:'paragraph',text:''}];
}
const lineEscape=value=>String(value??'').replace(/\n/g,'<br>');
const tableEscape=value=>lineEscape(value).replace(/\|/g,'\\|');
const persistedFields={
  paragraph:['text'],h1:['text'],h2:['text'],h3:['text'],quote:['text'],list:['text'],note:['text'],divider:['text'],
  numbered:['text','number'],todo:['text','checked'],cue:['text','triggerId'],clue:['text','itemId','campaignId','action'],
  table:['text','headers','rows','align'],columns:['columns'],
};
export function blocksToMarkdown(blocks){
  walkBlocks(blocks,block=>{
    const keys=sceneFields[block.type]??(block.type==='columns'&&block.version===2?['version','columns']:block.type==='toggle'?['title','background',...('blocks' in block?['blocks']:['text'])]:persistedFields[block.type]);
    if(!keys||Object.keys(block).some(key=>key!=='type'&&!keys.includes(key)))throw new TypeError('O documento contém dados desconhecidos que não podem ser descartados.');
  });
  return blocks.map(b=>{
  if(isSceneBlock(b)){
    if(!validSceneBlock(b))throw new TypeError('Conteúdo rico inválido ou incompatível. Preserve o documento original.');
    return '<!--cris:block:v1 '+JSON.stringify(b).replace(/-/g,'\\u002d').replace(/</g,'\\u003c')+'-->';
  }
  const prefix={h1:'# ',h2:'## ',h3:'### ',quote:'> ',list:'- '};
  if(b.type==='columns'){
    if(!validColumns(b.columns,validColumnContent))throw new TypeError('Estrutura de colunas inválida.');
    const data=JSON.stringify({columns:b.columns}).replace(/-/g,'\\u002d').replace(/</g,'\\u003c');
    return `<!--cris:columns:v1 ${data}-->`;
  }
  if(b.type==='toggle'){
    const rich='blocks' in b;
    if(rich&&(typeof b.title!=='string'||!validToggleChildren(b.blocks)))throw new TypeError('Estrutura do recolhível inválida.');
    const content=rich?{blocks:b.blocks}:{text:b.text??''};
    const data=JSON.stringify({title:b.title??'',...content,background:toggleBackground(b.background)}).replace(/-/g,'\\u002d').replace(/</g,'\\u003c');
    return `<!--cris:toggle:${rich?'v2':'v1'} ${data}-->`;
  }
  if(b.type==='table'){const headers=b.headers||['Coluna 1','Coluna 2'];return ['| '+headers.map(tableEscape).join(' | ')+' |','| '+headers.map((_,i)=>({left:'---',right:'---:',center:':---:'})[b.align?.[i]]||'---').join(' | ')+' |',...(b.rows||[]).map(row=>'| '+headers.map((_,i)=>tableEscape(row[i])).join(' | ')+' |')].join('\n');}
  if(b.type==='clue')return `[[clue${b.action==='hide'?'-hide':''}:${b.campaignId||''}:${encodeURIComponent(b.itemId||'')}|${lineEscape(b.text).replace(/\|/g,'·')}]]`;
  if(b.type==='cue')return `[[cue:${b.triggerId||''}|${lineEscape(b.text)}]]`;
  if(b.type==='note')return `[[note:${lineEscape(b.text)}]]`;
  if(b.type==='divider')return '---';
  if(b.type==='todo')return `- [${b.checked?'x':' '}] ${lineEscape(b.text)}`;
  if(b.type==='numbered')return `${b.number||1}. ${lineEscape(b.text)}`;
  if(!b.text)return '<!--cris:empty-->';
  return (prefix[b.type]||'')+(b.type==='paragraph'?b.text:lineEscape(b.text));
}).join('\n\n');}
function protectUnderlineMarkup(source,token){
  const open=[],paired=new Set(),markers=[...source.matchAll(/<!--cris:u-->|<!--\/cris:u-->/g)];
  for(const marker of markers){if(marker[0]==='<!--cris:u-->')open.push(marker);else if(open.length){paired.add(open.pop());paired.add(marker);}}
  let result='',offset=0;for(const marker of markers){if(!paired.has(marker))continue;result+=source.slice(offset,marker.index)+token(marker[0]==='<!--cris:u-->'?'<u>':'</u>');offset=marker.index+marker[0].length;}
  return result+source.slice(offset);
}
export function inlineHTML(text,pages=[],editing=false) {
  const tokens=[];const token=html=>{tokens.push(html);return `\u0000${tokens.length-1}\u0000`;};
  let source=String(text??'').replace(/`([^`]+)`/g,(_,code)=>token('<code>'+escapeHTML(code)+'</code>')).replace(/\[\[([^\]\n]+)\]\]/g,(_,value)=>{
    const [target,label]=value.split('|');if(target.startsWith('cue:')||target.startsWith('note:'))return _;
    const lookup=target.replace(/^page:/,''),page=pages.find(p=>p.id===lookup||p.title.toLocaleLowerCase()===lookup.toLocaleLowerCase());
    return token(editing?`<span class="wiki-token" contenteditable="false" data-markdown="${escapeHTML(_)}">↗ ${escapeHTML(label||page?.title||lookup)}</span>`:`<button class="wiki-link ${page?'':'unresolved'}" data-page-link="${escapeHTML(page?.id||'')}" data-link-title="${escapeHTML(lookup)}">↗ ${escapeHTML(label||page?.title||lookup)}</button>`);
  });
  source=escapeHTML(protectColorMarkup(protectUnderlineMarkup(source,token),token)).replace(/\*\*\*([\s\S]+?)\*\*\*/g,'<strong><em>$1</em></strong>').replace(/\*\*([\s\S]+?)\*\*/g,'<strong>$1</strong>').replace(/\*([^*]+)\*/g,'<em>$1</em>').replace(/~~(.+?)~~/g,'<s>$1</s>').replace(/\n/g,'<br>');
  return source.replace(/\u0000(\d+)\u0000/g,(_,index)=>tokens[Number(index)]||'');
}
export function renderToggleChildren(children,pages=[]){
  return children.map(child=>{
    const tag=child.type==='paragraph'?'p':child.type;
    return `<${tag}>${inlineHTML(child.text,pages)||'<br>'}</${tag}>`;
  }).join('');
}

export function editableToMarkdown(element,{trim=true}={}) {
  function walk(node){
    if(node.nodeType===3)return node.textContent.replace(/\u00a0/g,' ');if(node.nodeType!==1)return '';
    if(node.dataset?.markdown)return node.dataset.markdown;
    const text=[...node.childNodes].map(walk).join('');
    if(['STRONG','B'].includes(node.tagName))return text?`**${text}**`:'';
    if(['EM','I'].includes(node.tagName))return text?`*${text}*`:'';
    if(['S','STRIKE','DEL'].includes(node.tagName))return text?`~~${text}~~`:'';
    if(node.tagName==='U')return text?'<!--cris:u-->'+text+'<!--/cris:u-->':'';
    if(node.tagName==='CODE')return text?'`'+text+'`':'';
    if(node.tagName==='BR')return '\n';
    if(['DIV','P'].includes(node.tagName))return '\n'+text;
    return serializeColor(node,text);
  }
  const text=[...element.childNodes].map(walk).join('').replace(/\n{3,}/g,'\n\n');return trim?text.trim():text;
}
export function renderTable(block,pages=[],editing=false,index=0){
  const row=(cells,r,header=false)=>'<tr>'+cells.map((cell,c)=>{const tag=header?'th':'td';return `<${tag} style="text-align:${['left','right','center'].includes(block.align?.[c])?block.align[c]:'left'}">${editing?`<div class="table-cell" data-block="${index}" data-cell-row="${r}" data-cell-col="${c}" contenteditable="true" role="textbox" aria-label="${header?'Cabeçalho':'Linha '+r}, coluna ${c+1}">${inlineHTML(cell,pages,true)}</div>`:inlineHTML(cell,pages)}</${tag}>`;}).join('')+'</tr>';
  return '<div class="document-table-scroll"><table class="document-table"><thead>'+row(block.headers,0,true)+'</thead><tbody>'+block.rows.map((cells,i)=>row(cells,i+1)).join('')+'</tbody></table></div>';
}
export function renderReadBlocks(blocks,pages=[],scope=[]) {
  let html='',listType=null;
  blocks.forEach((b,i)=>{
    const list=['list','numbered'].includes(b.type)?b.type:null;if(listType&&listType!==list){html+=listType==='numbered'?'</ol>':'</ul>';listType=null;}
    if(b.type==='columns'){
      html+=readColumnsHTML(b.columns,(children,column)=>renderReadBlocks(children,pages,[...scope,i,'columns',column,'blocks']));return;
    }
    if(b.type==='toggle'){
      const content=isRichToggle(b)?renderToggleChildren(b.blocks,pages):String(b.text??'').split(/\n{2,}/).map(part=>'<p>'+escapeHTML(part)+'</p>').join('');
      html+=`<details class="script-toggle"${toggleBackgroundAttribute(b.background)}><summary>${escapeHTML(b.title||'Recolhível')}</summary><div class="script-toggle-content">${content}</div></details>`;return;
    }
    const text=inlineHTML(b.text,pages);
    if(list){if(!listType){html+=list==='numbered'?`<ol class="document-list" start="${b.number||1}">`:'<ul class="document-list">';listType=list;}html+=`<li>${text}</li>`;return;}
    if(isSceneBlock(b)){html+=readSceneBlock(b,{path:[...scope,i],render:(children,path)=>renderReadBlocks(children,pages,path),inline:text=>inlineHTML(text,pages),esc:escapeHTML});return;}
    if(b.type==='table'){html+=renderTable(b,pages);return;}
    if(b.type==='clue'){html+=`<div class="inline-board-clue"><div><span aria-hidden="true">◇</span><span><small>PISTA DO QUADRO</small>${text||'Escolher pista'}</span></div><button type="button" class="btn" data-inline-clue="${escapeHTML(b.itemId)}" data-board-campaign="${escapeHTML(b.campaignId)}" data-board-action="${b.action==='hide'?'hide':'reveal'}">${b.action==='hide'?'Ocultar':'Revelar pista'}</button></div>`;return;}
    if(b.type==='cue'){html+=`<div class="inline-cue"><div><span class="cue-glyph">♫</span><span>${text}</span></div><button class="btn cue-fire" data-inline-cue="${escapeHTML(b.triggerId)}" aria-label="Disparar ${escapeHTML(b.text)}">▶ <span>Disparar</span></button></div>`;return;}
    if(b.type==='note'){html+=`<aside class="master-note"><span class="note-label">✦ OFF CAM · SÓ PARA O MESTRE</span><p>${text}</p></aside>`;return;}
    if(b.type==='divider'){html+='<hr>';return;}
    if(b.type==='todo'){html+=`<label class="read-todo"><input type="checkbox" data-todo="${i}" data-todo-path="${escapeHTML(JSON.stringify([...scope,i]))}" ${b.checked?'checked':''}> <span>${text}</span></label>`;return;}
    const tag={paragraph:'p',quote:'blockquote',h1:'h1',h2:'h2',h3:'h3'}[b.type]||'p';html+=`<${tag}>${text||'<br>'}</${tag}>`;
  });if(listType)html+=listType==='numbered'?'</ol>':'</ul>';return html;
}
export function parseYouTube(value) {
  let url;try{url=new URL(value);}catch{throw new Error('Cole um link completo do YouTube.');}
  if(!['https:','http:'].includes(url.protocol))throw new Error('Link do YouTube inválido.');
  const host=url.hostname.toLowerCase().replace(/^www\./,'').replace(/^m\./,'');
  if(!['youtube.com','youtu.be','music.youtube.com','youtube-nocookie.com'].includes(host))throw new Error('Use um link de youtube.com ou youtu.be.');
  const videoId=host==='youtu.be'?url.pathname.slice(1).split('/')[0]:url.searchParams.get('v')||url.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)/)?.[1];
  const playlistId=url.searchParams.get('list');
  if(videoId&&!/^[\w-]{11}$/.test(videoId))throw new Error('O identificador do vídeo está incompleto.');
  if(playlistId&&!/^[\w-]{10,}$/.test(playlistId))throw new Error('A playlist do YouTube é inválida.');
  if(!videoId&&!playlistId)throw new Error('O link precisa conter um vídeo ou uma playlist.');
  const t=url.searchParams.get('t')||url.searchParams.get('start')||'0';let start=0;
  if(/^\d+$/.test(t))start=Number(t);else{const m=t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);if(m)start=Number(m[1]||0)*3600+Number(m[2]||0)*60+Number(m[3]||0);}
  return {videoId:videoId||null,playlistId:playlistId||null,start};
}
