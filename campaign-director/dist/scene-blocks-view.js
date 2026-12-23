import {sceneIcon,sceneChevron} from './scene-icons.js?v=carddetails01';
import {toggleBackgroundAttribute} from './editor-colors.js?v=documentpolish01';
import {pointAvailable} from './scene-blocks-model.js?v=carddetails01';
export function scriptImageHTML(id,alt,esc,portrait=false){
 return id?`<span role="button" tabindex="0" data-image-view="${esc(id)}" aria-label="Ampliar ${esc(alt||'imagem')}" class="script-image-wrap${portrait?' script-portrait':''}"><img data-script-image="${esc(id)}" alt="${esc(alt)}" hidden><span data-script-image-status>Carregando imagem…</span></span>`:
  `<span class="script-portrait script-portrait-empty" aria-hidden="true">${esc((alt||'◇').slice(0,1))}</span>`;
}
export function readSceneBlock(b,{path,render,inline,esc}){
 const address=esc(JSON.stringify(path));
 if(b.type==='image')return `<figure class="script-image-block">${b.imageId?scriptImageHTML(b.imageId,b.alt,esc):'<span class="script-image-empty">Imagem não anexada</span>'}${b.caption?`<figcaption>${inline(b.caption)}</figcaption>`:''}</figure>`;
 if(b.type==='group')return `<section class="scene-info-group"${toggleBackgroundAttribute(b.background)}>${b.title||b.icon?`<div class="scene-group-title">${b.icon?`<span>${esc(b.icon)}</span>`:''}${esc(b.title)}</div>`:''}<div class="scene-group-body">${render(b.blocks,[...path,'blocks'])}</div></section>`;
 if(b.type==='gallery')return `<section class="script-gallery" data-gallery-view${toggleBackgroundAttribute(b.background)} data-gallery-layout="${esc(b.layout)}"><h3>${esc(b.title)}</h3><div class="script-gallery-items">${render(b.blocks,[...path,'blocks'])}</div></section>`;
 const character=b.type==='character',interest=b.type==='interest';
 const badge=interest?`<span class="interest-state" data-point-status>${pointAvailable(b)?'Disponível':'Oculto na investigação'}</span>`:'';
 const discover=interest?`<button type="button" class="point-discovery" data-interest-path="${address}" data-available="${!pointAvailable(b)}">${pointAvailable(b)?'Ocultar ponto':'Marcar descoberto'}</button>`:'';
 const image=interest&&!b.imageId?`<span class="scene-interest-symbol">${sceneIcon(b.icon)}</span>`:character||interest?scriptImageHTML(b.imageId,b.title,esc,true):'';
 const detail=character?[b.age&&(/^\d+$/.test(b.age)?b.age+' anos':b.age),b.role].filter(Boolean).map(esc).join(' · '):'';
 return `<details class="script-toggle scene-card scene-${b.type}" data-scene-open-path="${address}"${toggleBackgroundAttribute(b.background)}${b.initialOpen?' open':''}><summary class="scene-card-summary">${image}<span class="scene-card-copy"><strong>${interest&&b.imageId&&b.icon?`<span class="scene-title-symbol">${sceneIcon(b.icon)}</span>`:''}${esc(b.title)}</strong>${detail?`<span class="scene-card-meta">${detail}</span>`:''}${b.description?`<span class="scene-card-description">${esc(b.description)}</span>`:''}${character&&b.portrayal?`<em class="scene-card-portrayal">${esc(b.portrayal)}</em>`:''}${badge}</span><span class="scene-card-chevron" aria-hidden="true">${sceneChevron()}</span></summary>${discover?`<div class="scene-interest-controls">${discover}</div>`:''}<div class="script-toggle-content scene-card-content">${render(b.blocks,[...path,'blocks'])}</div></details>`;
}
