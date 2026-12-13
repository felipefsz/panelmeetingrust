'use strict';
const assert=require('node:assert/strict'),cp=require('node:child_process'),path=require('node:path');const root=path.resolve(__dirname,'..');
function run(date){const r=cp.spawnSync(process.execPath,[path.join(root,'scripts/meeting-calendar-events.cjs'),date],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);return JSON.parse(r.stdout);}
assert.equal(run('2022-04-15').label,'Celebração da morte de Jesus');
assert.deepEqual(run('2022-04-15').impact.cancelledSegments,['midweek-meeting']);
assert.deepEqual(run('2024-03-24').impact.cancelledSegments,['public-talk','watchtower-study']);
assert.deepEqual(run('2025-04-12').impact.cancelledSegments,['public-talk','watchtower-study']);
assert.deepEqual(run('2026-04-02').impact.cancelledSegments,['midweek-meeting']);
assert.deepEqual(run('2027-03-22').impact.cancelledSegments,['midweek-meeting']);
assert.deepEqual(run('2028-04-09').impact.cancelledSegments,['public-talk','watchtower-study']);
assert.deepEqual(run('2029-03-29').impact.cancelledSegments,['midweek-meeting']);
const unknown=run('2030-01-01');assert.equal(unknown.known,false);assert.equal(unknown.impact,null);
console.log('PASS: annual Memorial dates map to weekday/weekend schedule rules; unknown dates remain unclassified.');
