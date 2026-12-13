'use strict';
const assert=require('node:assert/strict');const {inspect}=require('../scripts/inspect-daily-text-edition.cjs');
const synthetic='<!-- synthetic fixture --> <html><head><title>Examine as Escrituras Diariamente — 2026</title></head><body><h1>Examine as Escrituras Diariamente — 2026</h1><h2>Texto do ano: “Jeová é o meu Pastor.”</h2><p>A Celebração da morte de Jesus será realizada na quinta-feira, dia 2 de abril de 2026.</p></body></html>';
const report=inspect(synthetic,{language:'pt-BR',year:2026,sourceUrl:'synthetic://daily-text'});assert.equal(report.editionDetected,true);assert.equal(report.titleHasYear,true);assert.match(report.annualText,/Jeová é o meu Pastor/);assert.equal(report.memorialDateMatches.length,1);assert.equal(report.activationAllowed,false);
const empty=inspect('<html><title>Livro</title><h1>Livro</h1></html>',{language:'en',year:2027});assert.equal(empty.confidence,'insufficient-edition-signals');
console.log('PASS: annual daily-text inspector extracts edition/year/year-text/Memorial date without inference (synthetic fixture).');
