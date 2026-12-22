// The approved definition has one source; SQL is generated and parity-tested.
import {readFile,writeFile} from 'node:fs/promises';
import {SPECIALIZED_VOCATIONS} from '../../quadro/sheet-vocations.js';
const path=new URL('../../supabase/migrations/20261221211328_op2_specialized_vocations_guard.sql',import.meta.url);
const template=await readFile(new URL('./migration-template.sql',import.meta.url),'utf8');
await writeFile(path,template.replace('@@CATALOG@@',JSON.stringify(SPECIALIZED_VOCATIONS)));
