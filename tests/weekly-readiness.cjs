'use strict';
const assert=require('node:assert/strict'),cp=require('node:child_process'),path=require('node:path');
const root=path.resolve(__dirname,'..');
function run(args){const r=cp.spawnSync(process.execPath,[path.join(root,'scripts/weekly-data-readiness.cjs'),...args],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);return JSON.parse(r.stdout);}
const future=run(['--year','2026','--week','53','--type','midweek']);
assert.equal(future.status,'official-reference-in-local-corpus');assert.equal(future.known.bibleReading,'EZEQUIEL 9-10');assert.equal(future.activationAllowed,false);
const weekend=run(['--year','2023','--week','37','--type','weekend']);
assert.equal(weekend.known.watchtowerStudy.number,29);assert.equal(weekend.known.watchtowerStudy.title,'Você está pronto para a grande tribulação?');
const english=run(['--year','2023','--week','37','--type','midweek','--language','en']);
assert.equal(english.status,'official-reference-partial-language-coverage');assert.equal(english.known.bibleReading,'ESTHER 3-5');
const memorial=run(['--year','2023','--week','14','--type','midweek']);
assert.equal(memorial.specialEvents[0].event,'memorial');assert.equal(memorial.status,'no-official-reference-in-local-corpus');
console.log('PASS: readiness distinguishes published references, partial language coverage, weekend study and Memorial annotation without inventing a meeting.');
