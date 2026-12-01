// Read-only comparison of private full backups exported independently by device A and B.
// Never import A's backup into B to make this check pass. No network or browser storage access.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {cinematicReferences} from '../../../dist/cinematic-model.js';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
function inspect(path){
 const data=JSON.parse(readFileSync(path,'utf8'));if(!data.state||data.state.schemaVersion!==3)throw Error('Backup Director V3 completo necessário.');
 const {ui,...content}=data.state,files=new Map();
 for(const id of cinematicReferences(data.state).keys()){
  const f=data.cinematicMedia?.[id];if(!f||typeof f.base64!=='string'||!/^[A-Za-z0-9+/]*={0,2}$/.test(f.base64))throw Error('Mídia Cinematic ausente ou inválida no backup.');
  const bytes=Buffer.from(f.base64,'base64'),digest=hash(bytes);if(!bytes.length||!id.endsWith('-'+digest))throw Error('Hash Cinematic divergente no backup.');files.set(id,{kind:'cinematic',type:f.type,bytes:bytes.length,sha256:digest});
 }
 for(const a of data.state.audioAssets.filter(a=>a.provider==='upload')){
  const value=data.media?.[a.id],m=typeof value==='string'&&value.match(/^data:([^;,]+)(?:;[^,]*)?;base64,([A-Za-z0-9+/]*={0,2})$/);
  if(!m)throw Error('Áudio enviado ausente ou inválido no backup.');const bytes=Buffer.from(m[2],'base64');if(!bytes.length)throw Error('Áudio vazio no backup.');files.set(a.id,{kind:'audio',type:m[1],bytes:bytes.length,sha256:hash(bytes)});
 }
 return {documentHash:hash(JSON.stringify(canonical(content))),files};
}
try{
 const [pathA,pathB]=process.argv.slice(2);if(!pathA||!pathB)throw Error('Uso: node compare-backups.mjs BACKUP_A.json BACKUP_B.json');
 const a=inspect(pathA),b=inspect(pathB),ids=new Set([...a.files.keys(),...b.files.keys()]);
 const files=[...ids].map(id=>({id,...a.files.get(id),equal:!!a.files.get(id)&&!!b.files.get(id)&&JSON.stringify(a.files.get(id))===JSON.stringify(b.files.get(id))}));
 const report={method:'local exported backup comparison; no remote storage, authentication or playback proof',documentEqualIgnoringUi:a.documentHash===b.documentHash,files,allFilesEqual:files.every(f=>f.equal)};
 console.log(JSON.stringify(report,null,2));if(!report.documentEqualIgnoringUi||!report.allFilesEqual)process.exitCode=1;
}catch{console.error('Conferência falhou. Use dois backups completos válidos, exportados separadamente por A e B; nenhum arquivo foi alterado.');process.exitCode=1;}
