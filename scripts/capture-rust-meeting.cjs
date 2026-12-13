#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');

function argsOf(argv) {
  const result = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) { result[argv[i].slice(2)] = argv[i + 1]; i += 1; }
  }
  return result;
}

async function main(argv = process.argv.slice(2)) {
  const args = argsOf(argv);
  const year = Number(args.year);
  const week = Number(args.week);
  const type = args.type;
  if (!Number.isInteger(year) || !Number.isInteger(week) || week < 1 || week > 53 || !['midweek', 'weekend'].includes(type) || !args.out) {
    process.stderr.write('Uso: node scripts/capture-rust-meeting.cjs --year 2026 --week 12 --type midweek|weekend --out capture.json [--url http://127.0.0.1:3210]\n');
    return 2;
  }
  const baseUrl = (args.url || 'http://127.0.0.1:3210').replace(/\/$/, '');
  const response = await fetch(`${baseUrl}/api/meeting/preview`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ year, week, type, force: true }), signal: AbortSignal.timeout(180000)
  });
  const payload = await response.json();
  if (!response.ok || payload.ok !== true || !payload.meeting) {
    throw new Error(`Prévia Rust falhou (HTTP ${response.status}): ${payload.error || 'resposta sem meeting'}`);
  }
  if (payload.year !== year || payload.week !== week || payload.type !== type || !payload.language) {
    throw new Error('A resposta Rust não corresponde à identidade solicitada.');
  }
  const capture = {
    schema: 'meetingpanel-parity-capture-v1', source: 'rust', capturedAt: new Date().toISOString(),
    identity: { year, week, type, language: payload.language }, meeting: payload.meeting,
    runtime: { baseUrl, httpStatus: response.status, complete: payload.complete === true, canActivate: payload.canActivate === true }
  };
  const target = path.resolve(args.out);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `${JSON.stringify(capture, null, 2)}\n`, { flag: 'w' });
  process.stdout.write(`Captura Rust salva: ${target}\n`);
  process.stdout.write(`Identidade: ${year}-W${String(week).padStart(2, '0')} ${type} ${payload.language}; complete=${capture.runtime.complete}; canActivate=${capture.runtime.canActivate}\n`);
  return 0;
}
main().then((code) => { process.exitCode = code; }).catch((error) => { process.stderr.write(`${error.message}\n`); process.exitCode = 1; });
