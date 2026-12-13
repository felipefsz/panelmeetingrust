#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const fixturePath = path.join(root, 'tests/fixtures/weekly-history/official-weeks-pt.json');
const fixture = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));

function isoParts(dateText) {
  const date = new Date(`${dateText}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) throw new Error(`Data inválida: ${dateText}`);
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const year = date.getUTCFullYear();
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const week = Math.ceil((((date - yearStart) / 86400000) + 1) / 7);
  return { year, week };
}
function addDays(dateText, count) {
  const date = new Date(`${dateText}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}
function normalize(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toUpperCase();
}
function assert(condition, message) { if (!condition) throw new Error(message); }

function validateRecords(records, label, expectedType = 'midweek') {
  let count = 0;
  for (const row of records) {
    const iso = isoParts(row.monday);
    assert(iso.year === row.isoYear && iso.week === row.isoWeek,
      `${label}: ${row.monday} deveria ser ${row.isoYear}-W${String(row.isoWeek).padStart(2, '0')}, calculado ${iso.year}-W${iso.week}`);
    assert(addDays(row.monday, 6) === row.sunday, `${label}: domingo incorreto para ${row.monday}`);
    assert(/^https:\/\/(?:wol\.jw\.org|(?:www\.)?jw\.org)\//.test(row.sourceUrl), `${label}: fonte não oficial/HTTPS em ${row.monday}`);
    assert((row.meetingType || 'midweek') === expectedType, `${label}: tipo inesperado em ${row.monday}`);
    assert(row.dateRange && (expectedType === 'midweek' ? row.bibleReading : row.studyTitle), `${label}: faltam conteúdo ou intervalo em ${row.monday}`);
    count++;
  }
  return count;
}

async function liveCheck(baseUrl) {
  const records = [...fixture.weeks, ...(fixture.weekendStudies || [])];
  const beforeResponse = await fetch(`${baseUrl}/api/state`);
  assert(beforeResponse.ok, `GET /api/state falhou: HTTP ${beforeResponse.status}`);
  const before = await beforeResponse.json();
  const beforeMeeting = JSON.stringify(before.meeting ?? null);
  const results = [];
  for (const row of records) {
    const response = await fetch(`${baseUrl}/api/meeting/preview`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ year: row.isoYear, week: row.isoWeek, type: row.meetingType || 'midweek', force: true })
    });
    const payload = await response.json().catch(() => ({}));
    assert(response.ok && payload.ok === true, `${row.isoYear}-W${row.isoWeek}: HTTP ${response.status} ${payload.error || ''}`);
    assert(payload.year === row.isoYear && payload.week === row.isoWeek && payload.type === (row.meetingType || 'midweek'), `${row.isoYear}-W${row.isoWeek}: identidade/tipo da resposta divergente`);
    assert(payload.complete === false && payload.canActivate === false, `${row.isoYear}-W${row.isoWeek}: prévia indevidamente marcada como ativável`);
    if ((row.meetingType || 'midweek') === 'midweek') {
      assert(normalize(payload.meeting?.bibleReading) === normalize(row.bibleReading), `${row.isoYear}-W${row.isoWeek}: leitura divergente: ${payload.meeting?.bibleReading}`);
      assert(normalize(payload.meeting?.dateRange) === normalize(row.dateRange), `${row.isoYear}-W${row.isoWeek}: intervalo divergente: ${payload.meeting?.dateRange}`);
    } else {
      assert(payload.meeting?.watchtower && typeof payload.meeting.watchtower === 'object', `${row.isoYear}-W${row.isoWeek}: prévia não retornou bloco watchtower`);
    }
    results.push({ year: row.isoYear, week: row.isoWeek, type: row.meetingType || 'midweek', ok: true, dateRange: payload.meeting.dateRange, bibleReading: payload.meeting.bibleReading || null, watchtowerTitle: payload.meeting.watchtower?.title || null, resolver: payload.meeting.resolver || null, cache: payload.cache || null });
  }
  const afterResponse = await fetch(`${baseUrl}/api/state`);
  assert(afterResponse.ok, `GET /api/state final falhou: HTTP ${afterResponse.status}`);
  const after = await afterResponse.json();
  assert(JSON.stringify(after.meeting ?? null) === beforeMeeting, 'A auditoria alterou a reunião ativa; teste abortado.');
  return results;
}

(async () => {
  const historicalCount = validateRecords(fixture.weeks, 'histórico');
  const weekendCount = validateRecords(fixture.weekendStudies || [], 'fim de semana', 'weekend');
  const forecastCount = validateRecords(fixture.annualReadingPlan.futureWeeks, 'projeção futura');
  for (const future of fixture.annualReadingPlan.futureWeeks) {
    const matching = fixture.weeks.find(row => row.isoYear === future.isoYear && row.isoWeek === future.isoWeek);
    assert(matching && normalize(matching.bibleReading) === normalize(future.bibleReading), `A projeção futura não coincide com a semana publicada ${future.isoYear}-W${future.isoWeek}`);
  }
  const report = {
    schema: 'meetingpanel-weekly-history-report-v1', generatedAt: new Date().toISOString(),
    mode: process.env.MEETINGPANEL_TEST_BASE_URL ? 'live-rust-api' : 'offline-fixture',
    referenceWeeks: historicalCount, weekendStudyWeeks: weekendCount, futureWeeksCrossChecked: forecastCount,
    yearsCovered: [...new Set([...fixture.weeks, ...(fixture.weekendStudies || [])].map(row => row.isoYear))].sort(),
    liveResults: process.env.MEETINGPANEL_TEST_BASE_URL ? await liveCheck(process.env.MEETINGPANEL_TEST_BASE_URL.replace(/\/$/, '')) : [],
    activationAllowed: false,
    note: 'A validação offline comprova consistência do corpus e do calendário, não executa o parser HTTP Rust. Use MEETINGPANEL_TEST_BASE_URL para testar o servidor real sem alterar a reunião ativa.'
  };
  const out = path.join(root, 'reports/weekly-history-regression.json');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, `${JSON.stringify(report, null, 2)}\n`);
  console.log(`Weekly history regression passed: ${historicalCount} midweek references, ${weekendCount} weekend study references, ${forecastCount} future weeks cross-checked (${report.mode}).`);
  console.log(`Report: ${path.relative(root, out)}`);
})().catch(error => { console.error(error.stack || error.message); process.exitCode = 1; });
