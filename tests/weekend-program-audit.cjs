'use strict';
const assert=require('node:assert/strict'),cp=require('node:child_process'),path=require('node:path');const root=path.resolve(__dirname,'..');
const r=cp.spawnSync(process.execPath,[path.join(root,'scripts/weekend-program-audit.cjs')],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/0\/4 programas completos/);const report=require('../reports/weekend-program-audit.json');assert.equal(report.counts.missingPublicTalk,4);assert.equal(report.activationAllowed,false);console.log('PASS: weekend references are not falsely treated as complete programs.');
