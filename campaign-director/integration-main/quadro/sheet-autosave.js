// A serialized, trailing-edge writer. New local edits never get replaced by an
// older response. A revision conflict pauses the queue until explicit recovery.
export class SheetAutosave {
 constructor({record,save,guard=()=>{},onState=()=>{},onCommit=()=>{},rebase=(payload)=>payload,delay=650}){
  Object.assign(this,{record,save,guard,onState,onCommit,rebase,delay});this.pending=null;this.timer=null;this.flight=null;this.sequence=0;this.error=null;this.disposed=false;
 }
 get dirty(){return !!this.pending||!!this.flight;}
 schedule(payload){if(this.disposed)return;if(this.error?.name==='SheetValidation')this.error=null;this.pending=structuredClone(payload);this.sequence++;clearTimeout(this.timer);if(this.error)return;this.onState('pending');this.timer=setTimeout(()=>{void this.flush();},this.delay);}
 async flush(){
  clearTimeout(this.timer);if(this.flight){await this.flight;return this.pending&&!this.error&&!this.disposed?this.flush():!this.error;}
  if(this.disposed||this.error||!this.pending)return !this.error;
  const payload=this.pending,sequence=this.sequence,record=this.record;this.pending=null;this.onState('saving');
  this.flight=(async()=>{try{this.guard();const next=await this.save(payload,record);this.guard();this.record=next;if(this.pending)this.pending=this.rebase(this.pending,next);const clean=sequence===this.sequence&&!this.pending;this.onCommit(next,clean&&!this.error);if(!this.error)this.onState(clean?'saved':'pending');return true;}catch(error){this.pending??=payload;this.error=error;this.onState('error',error);return false;}})();
  const result=await this.flight;this.flight=null;if(this.pending&&!this.error&&!this.disposed){clearTimeout(this.timer);this.timer=setTimeout(()=>{void this.flush();},this.delay);}return result;
 }
 invalid(error){clearTimeout(this.timer);this.pending=null;this.sequence++;this.error=Object.assign(new Error(error.message),{name:'SheetValidation'});this.onState('error',this.error);}
 get conflict(){return this.error?.name==='SheetConflict'||/conflit|outra (aba|revisão)|mudou em outra/i.test(this.error?.message||'');}
 retry(){if(this.conflict||this.error?.name==='SheetValidation'||this.disposed)return Promise.resolve(false);this.error=null;return this.flush();}
 replaceRecord(record){if(this.flight)throw Error('Aguarde o salvamento atual.');clearTimeout(this.timer);this.record=record;this.pending=null;this.error=null;this.onState('saved');}
 dispose(){clearTimeout(this.timer);this.disposed=true;}
}
