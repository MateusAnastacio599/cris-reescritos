import {blockPath} from './editor-tree.js?v=documentpolish01';
import {blocksToMarkdown} from './markdown.js?v=documentpolish01';
import {scriptColors,toggleBackground,toggleBackgroundAttribute} from './editor-colors.js?v=documentpolish01';
import {isColumnBlock,addColumn,removeColumn,columnBlockDestination,moveColumnBlock,columnTracks,resizedWidths,MIN_COLUMN_WIDTH} from './editor-columns-model.js?v=documentpolish01';
import {planColumnRemoval} from './editor-column-removal.js?v=documentpolish01';

export const EDITOR_SURFACE = '[data-editor-surface]';

export function editableColumnsHTML(layout,index) {
  const three=layout.columns.length===3;
  const dividers=layout.columns.slice(0,-1).map((_,i)=>
    `<div class="script-column-divider" role="separator" tabindex="0" aria-orientation="vertical" aria-label="Ajustar colunas ${i+1} e ${i+2}" data-column-divider="${i}"></div>`
  );
  const options=layout.columns.map((column,i)=>`<details class="column-settings-entry"><summary>Coluna ${i+1}<span class="column-color-dot" data-palette-color="${column.background||'none'}"></span></summary><div>
    <div class="column-color-grid" role="group" aria-label="Fundo da coluna ${i+1}">${scriptColors.map(([color,label])=>`<button type="button" data-column-color="${color}" data-column-id="${i}" data-palette-color="${color}" aria-label="${label}" title="${label}" aria-pressed="${color===(column.background||'none')}"><span aria-hidden="true">${color==='none'?'∅':''}</span></button>`).join('')}</div>
    <div class="column-order-actions"><button type="button" data-column-move="-1" data-column-id="${i}"${i===0?' disabled':''}>← Mover à esquerda</button><button type="button" data-column-move="1" data-column-id="${i}"${i===layout.columns.length-1?' disabled':''}>Mover à direita →</button></div>
    <button type="button" data-remove-column="${i}">${three?'Transferir conteúdo e remover':'Transferir conteúdo e desagrupar'}</button>
   </div></details>`);
  const groups=layout.columns.map((column,i)=>
    `<section class="script-column" aria-label="Coluna ${i+1}"${toggleBackgroundAttribute(column.background)}>
      <div class="script-column-editor" data-column-editor="${i}"></div>
    </section>`
  );
  return `<section class="editor-block script-columns script-columns-edit" data-block-row="${index}" data-columns-layout="${index}" aria-label="Layout de colunas">
    <details class="script-columns-options">
      <summary aria-label="Menu das colunas" title="Colunas">⋯</summary>
      <div class="script-columns-menu">
        ${options.join('')}
        <details class="script-column-widths"><summary>Proporções e acessibilidade</summary>${dividers.map((_,i)=>
          `<label>Colunas ${i+1} e ${i+2} <input type="range" step="1" data-column-slider="${i}"><output data-column-widths="${i}"></output></label>`
        ).join('')}</details>
        <div class="script-column-options-actions">
          ${layout.version!==2?'<button type="button" data-upgrade-columns>Usar editor completo nas colunas</button>':''}
          ${three?'':'<button type="button" data-add-column>Adicionar terceira coluna</button>'}
          <button type="button" data-unpack-columns>Desagrupar colunas</button>

          <button type="button" data-delete-columns>Excluir layout</button>
        </div>
        <span role="status" data-column-status></span>
      </div>
    </details>
    <div class="script-column-grid" data-count="${layout.columns.length}" style="--script-column-tracks:${columnTracks(layout.columns.map(column=>column.width),true)}">${layout.columns.map((_,i)=>groups[i]+(dividers[i]??'')).join('')}</div>
  </section>`;
}

export class ColumnLayouts {
  constructor(editor) {
    this.editor=editor;
    this.layouts=new Map();
    this.surfaces=new WeakMap();
    this.drag=null;
  }
  destroy() {
    this.clearDrop();
    for(const editors of this.layouts.values())for(const column of editors)column.destroy();
    this.layouts.clear();
  }
  editorAt(node) {
    const element=node?.nodeType===1?node:node?.parentElement;
    return this.surfaces.get(element?.closest(EDITOR_SURFACE));
  }
  attach(Editor) {
    const root=this.editor;
    for(const container of root.el.querySelectorAll('[data-columns-layout]')){
      if(!root.owns(container))continue;
      const index=+container.dataset.columnsLayout,layout=root.blocks[index];
      const editors=[...container.querySelectorAll('[data-column-editor]')].map((surface,column)=>{
        const track=layout.columns[column];
        const activate=editor=>{root.active=index;root.activeChild=null;root.columnEditor=editor;root.options.columnContext?.activate(root);};
        const editor=new Editor(surface,{
          ...root.options,blocks:track.blocks,openToggles:root.openToggles,
          scopePath:[...(root.scopePath??[]),index,'columns',column,'blocks'],
          columnContext:{
            activate,allowColumns:layout.version===2,canUseType:type=>layout.version===2||root.canUseType(type)&&!['disclosure','character','interest','gallery','image','group'].includes(type)&&type!=='clue'&&type!=='todo',
            validate:blocks=>{
              const candidate=structuredClone(root.blocks);
              candidate[index].columns[column].blocks=blocks;
              (root.options.columnContext?.validate??blocksToMarkdown)(candidate);
            },
            presentation:()=>root.rememberPresentation(),
            changed:(editor,typing,scope)=>{
              activate(editor);
              root.changed(typing,scope??{path:[...editor.scopePath,...blockPath(editor.active,editor.activeChild)],cell:editor.activeCell,toggleField:editor.activeToggleField});
            },
            remember:bookmark=>this.remember(index,column,bookmark),
            undo:direction=>root.undo(direction),
            destinations:()=>layout.columns.map((_,i)=>i).filter(i=>i!==column),
            move:(from,to)=>this.move(index,column,from,to),
            dragStart:(event,block)=>this.startDrag(event,index,column,block),
            dragOver:event=>this.overDrag(event,index,column),
            drop:event=>this.drop(event,index,column),
          },
        });
        const section=surface.closest('.script-column');
        section.addEventListener('click',event=>{
          if((event.target===section||event.target===surface)&&getSelection()?.isCollapsed!==false)editor.writeInColumn();
        });
        this.surfaces.set(surface,editor);
        return editor;
      });
      this.layouts.set(index,editors);
      const options=container.querySelector('.script-columns-options');
      options.addEventListener('keydown',event=>{
        if(event.key==='Escape'&&options.open){
          options.open=false;
          options.querySelector('summary').focus();
        }
      });
      container.addEventListener('dragend',()=>this.clearDrop());
      container.addEventListener('dragleave',event=>{
        if(this.drag?.marker?.contains(event.target)&&!this.drag.marker.contains(event.relatedTarget))this.clearMarker();
      });
      options.querySelector('[data-upgrade-columns]')?.addEventListener('click',()=>{
        this.remember(index,0);root.treeEdit({kind:'splice',scope:[],at:index,remove:1,insert:[{...layout,version:2}]});root.active=index;root.activeChild=null;root.changed(false,{path:[...root.scopePath,index]});root.render({index});
      });
      this.resizeControls(container,index,layout.columns,editors);
      options.querySelector('[data-add-column]')?.addEventListener('click',()=>{
        this.remember(index,1);
        if(addColumn(layout.columns)){
          layout.columns[2].blocks.push({type:'paragraph',text:''});
          this.commit({layout:index,column:2,block:0,offset:0});
        }
      });
      options.querySelectorAll('[data-remove-column]').forEach(button=>button.addEventListener('click',()=>{
        this.remember(index,+button.dataset.removeColumn);
        if(layout.columns.length===2){changeLayout('unpack');return;}
        const address=removeColumn(layout.columns,+button.dataset.removeColumn);
        if(address)this.commit({layout:index,...address});
      }));
      const changeLayout=action=>{
        if(root.blocks[index]!==layout)return;
        let plan=planColumnRemoval(layout,action);
        if(plan.confirmation){
          if(!window.confirm('Excluir este layout? Os blocos internos de todas as colunas também serão apagados.'))return;
          plan=planColumnRemoval(layout,action,true);
        }
        if(plan.error){container.querySelector('[data-column-status]').textContent=plan.error;return;}
        const activeColumn=Math.max(0,editors.indexOf(root.columnEditor));
        const activeBlock=editors[activeColumn].active;
        const offset=layout.columns.slice(0,activeColumn).reduce((total,column)=>total+column.blocks.length,0)+activeBlock;
        this.remember(index,activeColumn);
        root.blocks.splice(index,1,...plan.blocks);
        if(!root.blocks.length)root.blocks.push({type:'paragraph',text:''});
        root.active=Math.min(index+Math.min(offset,Math.max(0,plan.blocks.length-1)),root.blocks.length-1);
        root.activeChild=null;
        root.changed();root.render({index:root.active});
      };
      options.querySelectorAll('[data-unpack-columns]').forEach(button=>button.addEventListener('click',()=>changeLayout('unpack')));
      options.querySelector('[data-delete-columns]').addEventListener('click',()=>changeLayout('delete'));
      options.querySelectorAll('[data-column-color]').forEach(button=>button.addEventListener('click',event=>{
        event.stopPropagation();const column=+button.dataset.columnId,track=layout.columns[column],color=toggleBackground(button.dataset.columnColor);
        if(color===track.background)return;this.remember(index,column);
        const section=editors[column].el.closest('.script-column');
        if(color){track.background=color;section.dataset.toggleBackground=color;}else{delete track.background;delete section.dataset.toggleBackground;}
        const entry=button.closest('.column-settings-entry');entry.querySelectorAll('[data-column-color]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));entry.querySelector('.column-color-dot').dataset.paletteColor=color||'none';
        root.active=index;root.activeChild=null;root.changed(false,{path:[...root.scopePath,index,'columns',column,'blocks',editors[column].active]});
      }));
      options.querySelectorAll('[data-column-move]').forEach(button=>button.addEventListener('click',()=>{
        const from=+button.dataset.columnId,to=from+Number(button.dataset.columnMove);if(to<0||to>=layout.columns.length)return;
        this.remember(index,from);const [track]=layout.columns.splice(from,1);layout.columns.splice(to,0,track);this.commit({layout:index,column:to,block:0,offset:0});
      }));
    }
  }
  resizeControls(container,index,columns,editors) {
    const root=this.editor,grid=container.querySelector('.script-column-grid');
    const handles=[...grid.children].filter(child=>child.matches('[data-column-divider]'));
    const sliders=[...container.querySelector('.script-columns-options').querySelectorAll('[data-column-slider]')];
    const outputs=[...container.querySelector('.script-columns-options').querySelectorAll('[data-column-widths]')];
    const widths=()=>columns.map(column=>column.width);
    const show=values=>{
      grid.style.setProperty('--script-column-tracks',columnTracks(values,true));
      handles.forEach((handle,i)=>{
        const left=values[i],right=values[i+1],max=left+right-MIN_COLUMN_WIDTH;
        handle.setAttribute('aria-valuemin',String(MIN_COLUMN_WIDTH));
        handle.setAttribute('aria-valuemax',String(max));
        handle.setAttribute('aria-valuenow',String(left));
        handle.setAttribute('aria-valuetext',`${left}% e ${right}%`);
        sliders[i].min=String(MIN_COLUMN_WIDTH);sliders[i].max=String(max);sliders[i].value=String(left);
        outputs[i].textContent=`${left}% / ${right}%`;
      });
    };
    const commit=(values,column)=>{
      if(values.every((value,i)=>value===columns[i].width))return;
      const previous=editors.indexOf(root.columnEditor);
      const active=previous>=0?previous:column,editor=editors[active];
      this.remember(index,active);
      columns.forEach((track,i)=>{track.width=values[i];});
      root.active=index;root.activeChild=null;
      root.changed(false,{layout:index,column:active,block:editor.active,child:editor.activeChild,cell:editor.activeCell});
    };
    show(widths());
    handles.forEach((handle,i)=>{
      let drag=null;
      handle.onpointerdown=event=>{
        if(event.button!==0||drag)return;
        const space=grid.clientWidth-handles.length*12;
        if(space<=0)return;
        event.preventDefault();
        drag={id:event.pointerId,start:event.clientX,width:columns[i].width,space,values:widths()};
        handle.setPointerCapture(event.pointerId);
      };
      handle.onpointermove=event=>{
        if(drag?.id!==event.pointerId)return;
        drag.values=resizedWidths(columns,i,drag.width+(event.clientX-drag.start)*100/drag.space);
        show(drag.values);
      };
      handle.onpointerup=event=>{
        if(drag?.id!==event.pointerId)return;
        commit(drag.values,i);drag=null;
      };
      handle.onpointercancel=handle.onlostpointercapture=()=>{if(drag){drag=null;show(widths());}};
      handle.onkeydown=event=>{
        const step=event.shiftKey?5:1;
        const requested={ArrowLeft:columns[i].width-step,ArrowRight:columns[i].width+step,Home:0,End:100}[event.key];
        if(requested===undefined)return;
        event.preventDefault();
        const values=resizedWidths(columns,i,requested);
        show(values);commit(values,i);
      };
      sliders[i].oninput=()=>show(resizedWidths(columns,i,Number(sliders[i].value)));
      sliders[i].onchange=()=>commit(resizedWidths(columns,i,Number(sliders[i].value)),i);
    });
  }
  remember(layout,column,bookmark={}) {
    const editor=this.layouts.get(layout)?.[column];
    const scope={layout,column,block:bookmark.start??editor?.active??0,child:editor?.activeChild??null,cell:editor?.activeCell??null,toggleField:editor?.activeToggleField??null,...bookmark.scope};
    this.editor.rememberBookmark({...bookmark,scope,path:bookmark.path??[...(this.editor.scopePath??[]),...blockPath(scope.layout,null,scope)]});
  }
  startDrag(event,layout,column,block) {
    if(this.editor.blocks[layout]?.version===2){this.editor.rootEditor.startScopedDrag(event,this.layouts.get(layout)[column],block);return;}
    this.clearDrop();
    const value=this.editor.blocks[layout]?.columns[column]?.blocks[block];
    if(!isColumnBlock(value)||!event.dataTransfer){event.preventDefault();return;}
    // Identity checks at drop time prevent a stale drag from moving a different block.
    const type=this.editor.dragType+'-column';
    this.drag={layout,column,block,value,type,marker:null};
    event.dataTransfer.setData(type,String(block));
    event.dataTransfer.effectAllowed='move';
  }
  clearMarker() {
    if(this.drag?.marker){
      delete this.drag.marker.dataset.columnDrop;
      this.drag.marker=null;
    }
  }
  clearDrop() {
    this.clearMarker();
    this.drag=null;
  }
  dropTarget(event,layout,column) {
    const drag=this.drag,columns=this.editor.blocks[layout]?.columns;
    if(!drag||drag.layout!==layout||!event.dataTransfer?.types.includes(drag.type)||
      columns?.[drag.column]?.blocks[drag.block]!==drag.value)return null;
    const row=event.target.closest('[data-block-row]');
    const surface=this.layouts.get(layout)?.[column]?.el;
    const ownRow=row?.closest(EDITOR_SURFACE)===surface?row:null;
    const bottom=surface?.querySelector('.add-block-line');
    if(!ownRow&&!bottom?.contains(event.target)&&event.target!==surface)return null;
    const bounds=ownRow?.getBoundingClientRect();
    const after=!!bounds&&event.clientY>bounds.top+bounds.height/2;
    const slot=ownRow?+ownRow.dataset.blockRow+Number(after):columns[column].blocks.length;
    if(columnBlockDestination(columns,drag.column,drag.block,column,slot)===null)return null;
    return {marker:ownRow??bottom,edge:after?'after':'before',slot};
  }
  overDrag(event,layout,column) {
    if(this.editor.rootEditor?.scopedDrag){this.editor.rootEditor.overScopedDrag(event,this.layouts.get(layout)[column]);return;}
    const target=this.dropTarget(event,layout,column);
    this.clearMarker();
    if(!target)return;
    event.preventDefault();
    event.dataTransfer.dropEffect='move';
    this.drag.marker=target.marker;
    target.marker.dataset.columnDrop=target.edge;
  }
  drop(event,layout,column) {
    if(this.editor.rootEditor?.scopedDrag)return this.editor.rootEditor.dropScopedDrag(event,this.layouts.get(layout)[column]);
    // Even a refused internal drop must never fall through to native DOM insertion.
    if(!event.dataTransfer?.types.includes(this.editor.dragType+'-column'))return false;
    event.preventDefault();
    const target=this.dropTarget(event,layout,column),drag=this.drag;
    this.clearDrop();
    if(target&&event.dataTransfer.getData(drag.type)===String(drag.block)){
      this.move(layout,drag.column,drag.block,column,target.slot);
    }
    return true;
  }
  move(layout,column,block,destination,slot) {
    const columns=this.editor.blocks[layout]?.columns;
    if(!columns||columnBlockDestination(columns,column,block,destination,slot)===null)return;
    const source=this.layouts.get(layout)?.[column];
    const focus=source?.moveFocus(block)??{};
    this.remember(layout,column,{start:block,end:block,startOffset:focus.offset,
      scope:{layout,column,block,child:focus.child,cell:focus.cell,toggleField:focus.toggleField}});
    const index=moveColumnBlock(columns,column,block,destination,slot);
    this.commit({layout,column:destination,block:index,...focus});
  }
  commit(scope) {
    const root=this.editor;
    root.active=scope.layout;root.activeChild=null;
    root.changed(false,{...scope,path:[...root.scopePath,...blockPath(scope.layout,null,scope)]});
    root.render();
    this.focus(scope);
    this.layouts.get(scope.layout)?.[scope.column]?.rememberDOMSelection();
  }
  focus(scope,bookmark) {
    const editor=this.layouts.get(scope.layout)?.[scope.column];
    if(!editor)return false;
    editor.options.columnContext.activate(editor);
    if(!editor.blocks.length){editor.el.querySelector('[data-start-column]')?.focus({preventScroll:true});return true;}
    const index=bookmark?.start??scope.block;
    if(scope.child!=null||scope.toggleField==='text'){
      const toggle=editor.blocks[index];
      if(toggle?.type==='toggle'&&!editor.openToggles.has(toggle)){
        editor.openToggles.add(toggle);
        editor.render();
      }
    }
    editor.restoreBookmark(bookmark,{index,child:scope.child??null,cell:scope.cell??null,offset:scope.offset??null,toggleField:scope.toggleField});
    return true;
  }
}
