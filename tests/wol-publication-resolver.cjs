'use strict';
const assert=require('node:assert/strict'),cp=require('node:child_process'),path=require('node:path');const root=path.resolve(__dirname,'..');
function run(...args){const r=cp.spawnSync(process.execPath,[path.join(root,'scripts/wol-publication-resolver.cjs'),...args],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);return JSON.parse(r.stdout);}
const br=run('dailyText','pt-BR','2026','4','2'),pt=run('dailyText','pt-PT','2026','4','2'),en=run('dailyText','en','2026','4','2');
assert.match(br.url,/wol\.jw\.org\/pt\/wol\/dt\/r5\/lp-t\/2026\/4\/2/);assert.match(pt.url,/pt-PT\/wol\/dt\/r296\/lp-tpo/);assert.match(en.url,/en\/wol\/dt\/r1\/lp-e/);assert.equal(br.documentId,'1102026202');
const workbook=run('midweekWorkbook','pt-BR','2022');assert.equal(workbook.publicationCode,'mwb22');assert.equal(workbook.issueReferences.length,6);assert.match(workbook.issueReferences[0].sourceUrl,/202022000/);assert.equal(run('midweekWorkbook','en','2023').verified,false);
console.log('PASS: publication resolver keeps WOL route/language IDs distinct and does not claim unverified URLs as official content.');
