import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,cpSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {shellDependencies} from '../scripts/shell-dependencies.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
test('build provenance qualifies installed shared source against exact retained archives',()=>{
  const packages=shellDependencies(root);
  assert.deepEqual(packages.map(item=>item.version),['0.6.1','0.1.1-review.3']);
  assert.ok(Object.keys(packages[0].files).includes('src/VizualLabShell.svelte'));
  assert.ok(Object.keys(packages[1].files).includes('dist/index.js'));
});

test('a modified installed shell, archive or dependency declaration cannot retain qualified provenance',()=>{
  const temporary=mkdtempSync(join(tmpdir(),'solar-package-check-'));
  try {
    for(const file of ['package.json','package-lock.json','review-dependencies','node_modules/@vizualmodel/vizuallab-shell','node_modules/@vizualmodel/bridge-model-client'])cpSync(join(root,file),join(temporary,file),{recursive:true});
    const source=join(temporary,'node_modules/@vizualmodel/vizuallab-shell/src/VizualLabShell.svelte');
    const original=readFileSync(source);
    writeFileSync(source,'changed installed package');
    assert.throws(()=>shellDependencies(temporary),/Installed package differs/);
    writeFileSync(source,original);
    const archive=join(temporary,'review-dependencies/vizualmodel-vizuallab-shell-0.6.1.tgz');
    const archiveBytes=readFileSync(archive);
    writeFileSync(archive,'changed retained archive');
    assert.throws(()=>shellDependencies(temporary),/integrity differs/);
    writeFileSync(archive,archiveBytes);
    const manifest=JSON.parse(readFileSync(join(temporary,'package.json'),'utf8'));
    manifest.dependencies['@vizualmodel/vizuallab-shell']='file:../vizuallab-shell';
    writeFileSync(join(temporary,'package.json'),JSON.stringify(manifest));
    assert.throws(()=>shellDependencies(temporary),/package lock differs/);
  } finally {rmSync(temporary,{recursive:true,force:true});}
});
