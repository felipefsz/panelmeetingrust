#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');

function argsOf(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) { out[argv[i].slice(2)] = argv[i + 1]; i += 1; }
  }
  return out;
}
function readJson(file) { return JSON.parse(fs.readFileSync(path.resolve(file), 'utf8').replace(/^\uFEFF/, '')); }
function main(argv = process.argv.slice(2)) {
  const args = argsOf(argv);
  const required = ['legacy-input', 'legacy-out', 'year', 'week', 'type', 'language'];
  const missing = required.filter((key) => !args[key]);
  const year = Number(args.year); const week = Number(args.week);
  if (missing.length || !Number.isInteger(year) || year < 1 || !Number.isInteger(week) || week < 1 || week > 53 || !['midweek', 'weekend'].includes(args.type)) {
    process.stderr.write('Uso: node scripts/prepare-meeting-parity-pair.cjs --legacy-input <json> --legacy-out <captura.json> --year <ano> --week <semana> --type midweek|weekend --language <idioma>\n');
    return 2;
  }
  const input = readJson(args['legacy-input']);
  const meeting = input && input.meeting && typeof input.meeting === 'object' ? input.meeting : input;
  for (const [key, expected] of Object.entries({ year, week, type: args.type })) {
    if (String(meeting[key]) !== String(expected)) throw new Error(`A reunião PowerShell não corresponde: ${key} esperado=${expected}, recebido=${meeting[key] ?? 'ausente'}.`);
  }
  if (!meeting || typeof meeting !== 'object' || Array.isArray(meeting)) throw new Error('JSON PowerShell precisa conter um objeto de reunião.');
  const capture = {
    schema: 'meetingpanel-parity-capture-v1', source: 'powershell', capturedAt: new Date().toISOString(),
    identity: { year, week, type: args.type, language: args.language }, meeting,
    runtime: { importedFrom: path.resolve(args['legacy-input']), mode: 'offline-export', activeMeetingChanged: false }
  };
  const target = path.resolve(args['legacy-out']); fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `${JSON.stringify(capture, null, 2)}\n`);
  process.stdout.write(`Captura PowerShell preparada: ${target}\n`);
  process.stdout.write('A origem foi um JSON exportado; nenhum processo PowerShell foi executado e nenhuma reunião foi ativada.\n');
  return 0;
}
if (require.main === module) { try { process.exitCode = main(); } catch (error) { process.stderr.write(`${error.message}\n`); process.exitCode = 1; } }
module.exports = { argsOf, main };
