import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';import {spawnSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
test('the model has one Bridge agent surface, no vendored runtime and no Workspace iframe',()=>{
 const app=readFileSync(new URL('../src/App.svelte',import.meta.url),'utf8'),agent=readFileSync(new URL('../src/shell/create-agent.ts',import.meta.url),'utf8'),pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
 assert.equal((app.match(/<VizualLabShell\s/g)??[]).length,1);assert.doesNotMatch(app,/<AgentAccess\b|ResearchAgent|workspace-agent-open|iframe/);assert.equal((agent.match(/new AgentSession\(/g)??[]).length,1);assert.match(agent,/createBridgeClient/);assert.doesNotMatch(agent,/new WebSocket|VITE_VMBLU/);
 assert.equal(pkg.dependencies['@vizualmodel/bridge-model-client'],'file:review-dependencies/vizualmodel-bridge-model-client-0.1.1-review.3.tgz');assert.match(pkg.dependencies['@vizualmodel/vizuallab-shell'],/^file:review-dependencies\//);assert.equal(pkg.devDependencies['@vizualmodel/companion'],undefined);assert.equal(existsSync(new URL('../packages/companion',import.meta.url)),false);
});
test('committed Bridge tool schemas stay aligned with the model control declarations',()=>{
 const result=spawnSync(process.execPath,['--import','tsx','scripts/generate-bridge-tools.ts','--check'],{cwd:root,windowsHide:true,encoding:'utf8',timeout:15000});assert.equal(result.error,undefined);assert.equal(result.status,0,result.stderr);
});
