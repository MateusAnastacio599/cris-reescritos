import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
const run=overrides=>spawnSync(process.execPath,[new URL('./homologate.mjs',import.meta.url).pathname],{encoding:'utf8',env:{...process.env,QA_SYNTHETIC:'1',QA_DISPOSABLE_STACK:'grimoire-activation-01',QA_ANON_KEY:'qa',QA_SERVICE_KEY:'qa',QA_DATABASE_URL:'postgres://postgres:qa@127.0.0.1:1/postgres',QA_SUPABASE_URL:'http://127.0.0.1:1',...overrides}});
test('CI runner refuses a nonloopback API before network or SQL',()=>{const r=run({QA_SUPABASE_URL:'https://production.invalid'});assert.notEqual(r.status,0);assert.match(r.stderr,/Only loopback/);});
test('CI runner refuses a nonloopback database before network or SQL',()=>{const r=run({QA_DATABASE_URL:'postgres://postgres:qa@production.invalid/postgres'});assert.notEqual(r.status,0);assert.match(r.stderr,/Only loopback/);});
test('CI runner refuses mixed synthetic and private data inputs',()=>{const r=run({GRIMOIRE_SOURCE:'/never-read-private.json'});assert.notEqual(r.status,0);assert.match(r.stderr,/exactly one data mode/);});
