'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..');
function run(file,args=[]){const r=cp.spawnSync(process.execPath,[path.join(root,file),...args],{cwd:root,encoding:'utf8'});assert.equal(r.status,0,`${file} falhou: ${r.stderr||r.stdout}`);}
run('scripts/audit-rust-migration.cjs');
const routes=JSON.parse(fs.readFileSync(path.join(root,'reports/rust-migration-audit.json'),'utf8'));
assert.ok(routes.counts.legacyRoutes>0);assert.ok(routes.counts.missingExactRoutes>0,'A auditoria deve expor endpoints legados ainda sem rota Rust.');
assert.ok(routes.routes.some(x=>x.path==='/api/refresh'&&x.status==='declared-not-implemented'));
run('scripts/audit-panel-integration.cjs');
const integration=JSON.parse(fs.readFileSync(path.join(root,'reports/panel-rust-integration.json'),'utf8'));
assert.ok(integration.counts.uiEndpoints>0);assert.equal(integration.websocket.rustRoutePresent,true);
run('scripts/platform-acceptance.cjs',['--platform=all']);
const platforms=JSON.parse(fs.readFileSync(path.join(root,'reports/platform-acceptance.json'),'utf8'));
assert.deepEqual(platforms.targets.map(x=>x.platform),['windows','linux','macos']);
assert.equal(platforms.policy.powershellRemovalAllowed,false);assert.equal(platforms.policy.lanExposureAllowed,false);
for(const target of platforms.targets)assert.ok(target.checks.some(x=>x.status==='manual'));
console.log('Migration audit, integration audit and platform acceptance tests passed.');
