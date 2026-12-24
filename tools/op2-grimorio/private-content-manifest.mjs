// Integrity only; contains no catalogue definitions. JSONB key order is irrelevant.
import {createHash} from 'node:crypto';
export function canonicalHash(value){const order=v=>Array.isArray(v)?v.map(order):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,order(v[k])])):v;return createHash('sha256').update(JSON.stringify(order(value))).digest('hex');}
