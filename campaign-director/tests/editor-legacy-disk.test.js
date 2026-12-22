import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

test('legacy editor copy persists across independent processes and isolated backup import',t=>{
  if(!process.allowedNodeEnvironmentFlags.has('--experimental-webstorage')){
    t.skip('Node Web Storage unavailable; no disk persistence evidence produced');return;
  }
  const directory=mkdtempSync(join(tmpdir(),'cris-director-legacy-qa-'));
  const storageFile=join(directory,'localstorage.db'),backupFile=join(directory,'workspace.json');
  try{
    const worker=fileURLToPath(new URL('./fixtures/editor-legacy-disk-worker.mjs',import.meta.url));
    for(const phase of ['write','reload','import']){
      const file=phase==='import'?join(directory,'imported-localstorage.db'):storageFile;
      const result=spawnSync(process.execPath,['--experimental-webstorage',`--localstorage-file=${file}`,worker,phase,backupFile],{encoding:'utf8',timeout:30000});
      assert.equal(result.error,undefined,result.error?.message);
      assert.equal(result.status,0,result.stderr);
      const evidence=JSON.parse(result.stdout.trim());
      assert.equal(evidence.status,'PASS');assert.equal(evidence.realBrowser,false);assert.equal(evidence.productionTouched,false);
      assert.ok(existsSync(file));assert.ok(existsSync(backupFile));
      t.diagnostic(JSON.stringify(evidence));
    }
  }finally{rmSync(directory,{recursive:true,force:true});}
});
