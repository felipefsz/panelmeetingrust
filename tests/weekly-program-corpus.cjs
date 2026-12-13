'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const fixture = JSON.parse(fs.readFileSync(path.join(root, 'tests/fixtures/weekly-history/official-weeks-pt.json'), 'utf8'));
function isoParts(dateText) {
  const date = new Date(`${dateText}T00:00:00Z`);
  assert(!Number.isNaN(date.getTime()), `Data inválida: ${dateText}`);
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const year = date.getUTCFullYear();
  const yearStart = new Date(Date.UTC(year, 0, 1));
  return { year, week: Math.ceil((((date - yearStart) / 86400000) + 1) / 7) };
}
function addDays(text, n) { const d = new Date(`${text}T00:00:00Z`); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); }
function normalize(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[“”]/g,'"').replace(/\s+/g,' ').trim().toLowerCase(); }
function validate(row, expectedType) {
  const iso = isoParts(row.monday);
  assert.equal(iso.year, row.isoYear, `Ano ISO incorreto ${row.monday}`);
  assert.equal(iso.week, row.isoWeek, `Semana ISO incorreta ${row.monday}`);
  assert.equal(addDays(row.monday,6), row.sunday, `Domingo incorreto ${row.monday}`);
  assert.equal(row.meetingType, expectedType);
  assert.match(row.sourceUrl, /^https:\/\/(www\.)?(jw\.org|wol\.jw\.org)\//, 'Fonte oficial HTTPS obrigatória');
}
assert.equal(fixture.schema, 'meetingpanel-weekly-history-v2');
const midweek2022 = fixture.weeks.filter(x => x.isoYear === 2022);
assert(midweek2022.length >= 2, 'Cobertura de meio de semana 2022 insuficiente');
for (const row of midweek2022) validate(row, 'midweek');
const midweek2023 = fixture.weeks.filter(x => x.isoYear === 2023);
assert(midweek2023.length >= 5, 'Cobertura de meio de semana 2023 insuficiente');
for (const row of midweek2023) validate(row, 'midweek');
assert(fixture.weekendStudies.length >= 4, 'Cobertura de fim de semana 2023 insuficiente');
for (const row of fixture.weekendStudies) validate(row, 'weekend');
for (const pair of fixture.languageComparisons) {
  assert(pair.pt && pair.en && pair.ptSourceUrl.startsWith('https://www.jw.org/') && pair.enSourceUrl.startsWith('https://www.jw.org/'));
  if (pair.meetingType === 'weekend') { assert(pair.studyNumber > 0); assert.equal(pair.studyNumber, 29); }
  else { assert.equal(pair.field, 'bibleReading'); const digits = value => String(value).match(/\d+/g)?.join(',') || ''; assert.equal(digits(pair.pt), digits(pair.en), 'Referência bíblica deve preservar capítulos/intervalo entre idiomas'); }
}
for (const event of fixture.specialEvents) {
  assert.equal(event.event, 'memorial');
  assert(event.date && event.sourceUrl.startsWith('https://'));
  assert.equal(event.displayName,'Celebração da morte de Jesus');
  if (event.dateRangeStart || event.dateRangeEnd) assert(event.dateRangeStart && event.dateRangeEnd, 'Intervalo de campanha precisa ter início e fim juntos.');
  assert(isoParts(event.date).year >= 2022);
}
// Regression: special event is a calendar annotation, not an implicit cancellation.
assert(!fixture.specialEvents.some(e => Object.hasOwn(e, 'cancelMeeting') || Object.hasOwn(e, 'meetingCancelled')),
  'Evento especial não pode inferir cancelamento sem fonte explícita.');
assert(fixture.specialEvents.some(e=>e.date==='2024-03-24'));
assert(fixture.specialEvents.some(e=>e.date==='2025-04-12'));
assert(fixture.specialEvents.some(e=>e.date==='2026-04-02'));
assert(fixture.specialEvents.some(e=>e.date==='2027-03-22'));
assert(fixture.specialEvents.some(e=>e.date==='2028-04-09'));
assert(fixture.specialEvents.some(e=>e.date==='2029-03-29'));
assert.equal(fixture.weekendPrograms.length,0,'Não preencher programa completo sem evidência oficial.');
assert.equal(fixture.languageCoverage.ptPTStatus,'not-yet-captured');
assert.equal(fixture.publicationIssues.length,12);
for(const issue of fixture.publicationIssues){assert(issue.sourceUrl.startsWith('https://wol.jw.org/pt/wol/d/r5/lp-t/'));assert.match(issue.publicationCode,/^mwb\d{2}$/);}
const report = {
  schema: 'meetingpanel-weekly-program-corpus-report-v1', generatedAt: new Date().toISOString(),
  historicalMidweek2022: midweek2022.length,
  historicalMidweek2023: midweek2023.length,
  weekendStudyWeeks2023: fixture.weekendStudies.length,
  bilingualComparisons: fixture.languageComparisons.length,
  specialEvents: fixture.specialEvents.length,
  yearsCovered: [...new Set([...fixture.weeks, ...fixture.weekendStudies].map(x => x.isoYear))].sort(),
  meetingTypesCovered: ['midweek','weekend'], languagesCompared: ['pt-BR','en'],
  publicationIssues2022to2023: fixture.publicationIssues.length,
  liveFetchPerformed: false, activationAllowed: false,
  limitations: fixture.coverageNotes.limitations
};
fs.writeFileSync(path.join(root,'reports/weekly-program-corpus-audit.json'), JSON.stringify(report,null,2)+'\n');
console.log(`PASS: 2022 midweek=${report.historicalMidweek2022}, 2023 midweek=${report.historicalMidweek2023}, weekend-study=${report.weekendStudyWeeks2023}, bilingual=${report.bilingualComparisons}, special-events=${report.specialEvents}`);
