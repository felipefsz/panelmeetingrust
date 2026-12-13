'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..');
const file=path.join(root,'tests/fixtures/wol-html-drift/representative-structures.html');
const result=cp.spawnSync(process.execPath,[path.join(root,'scripts/diagnose-weekly-html.cjs'),file],{encoding:'utf8'});
assert.equal(result.status,0,result.stderr||result.stdout);
const report=JSON.parse(result.stdout);
assert.equal(report.markers.h1,1);assert.equal(report.markers.h3,2);assert.equal(report.markers.images,1);assert.equal(report.markers.videos,1);assert.equal(report.markers.sources,1);assert.equal(report.markers.posterAttributes,1);assert.equal(report.duplicatePartNumbers.length,0);assert.equal(report.outOfOrder,false);
console.log('PASS: HTML drift diagnostic detects representative date, parts, image, video source and poster markers.');
