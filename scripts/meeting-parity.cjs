#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const VOLATILE_KEYS = new Set([
  'fetchedAt', 'updatedAt', 'createdAt', 'resolver', 'parityAudit',
  'diagnostics', 'cacheStatus', 'cachedAt', 'cachePath', 'cacheBytes',
  'downloadedAt', 'lastCheckedAt'
]);

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (!argv[i].startsWith('--')) continue;
    const key = argv[i].slice(2);
    args[key] = argv[i + 1];
    i += 1;
  }
  return args;
}

function readJson(file) {
  const resolved = path.resolve(file);
  return JSON.parse(fs.readFileSync(resolved, 'utf8').replace(/^\uFEFF/, ''));
}

function unwrap(value) {
  if (value && typeof value === 'object' && !Array.isArray(value) && value.meeting && typeof value.meeting === 'object') return value.meeting;
  return value;
}

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).filter((key) => !VOLATILE_KEYS.has(key)).sort().map((key) => [key, canonical(value[key])]));
}

function compareValues(left, right, pointer = '') {
  const diffs = [];
  const leftArray = Array.isArray(left);
  const rightArray = Array.isArray(right);
  if (leftArray !== rightArray) return [{ path: pointer || '/', kind: 'type', legacy: leftArray ? 'array' : typeof left, rust: rightArray ? 'array' : typeof right }];
  if (leftArray) {
    if (left.length !== right.length) diffs.push({ path: pointer || '/', kind: 'array-length', legacy: left.length, rust: right.length });
    const count = Math.max(left.length, right.length);
    for (let i = 0; i < count; i += 1) {
      const child = `${pointer}/${i}`;
      if (i >= left.length) diffs.push({ path: child, kind: 'missing-legacy', rust: right[i] });
      else if (i >= right.length) diffs.push({ path: child, kind: 'missing-rust', legacy: left[i] });
      else diffs.push(...compareValues(left[i], right[i], child));
    }
    return diffs;
  }
  const leftObject = left !== null && typeof left === 'object';
  const rightObject = right !== null && typeof right === 'object';
  if (leftObject !== rightObject) return [{ path: pointer || '/', kind: 'type', legacy: left === null ? 'null' : typeof left, rust: right === null ? 'null' : typeof right }];
  if (leftObject) {
    const keys = new Set([...Object.keys(left), ...Object.keys(right)].filter((key) => !VOLATILE_KEYS.has(key)));
    for (const key of [...keys].sort()) {
      const child = `${pointer}/${key.replace(/~/g, '~0').replace(/\//g, '~1')}`;
      if (!Object.hasOwn(left, key)) diffs.push({ path: child, kind: 'missing-legacy', rust: right[key] });
      else if (!Object.hasOwn(right, key)) diffs.push({ path: child, kind: 'missing-rust', legacy: left[key] });
      else diffs.push(...compareValues(left[key], right[key], child));
    }
    return diffs;
  }
  if (left !== right) diffs.push({ path: pointer || '/', kind: 'value', legacy: left, rust: right });
  return diffs;
}

function validateIdentity(legacy, rust) {
  const fields = ['year', 'week', 'type', 'language'];
  const mismatches = [];
  for (const field of fields) {
    const rawA = legacy[field];
    const rawB = rust[field];
    const a = field === 'language' && rawA && typeof rawA === 'object' ? (rawA.writtenLanguage ?? rawA.code ?? null) : (rawA ?? null);
    const b = field === 'language' && rawB && typeof rawB === 'object' ? (rawB.writtenLanguage ?? rawB.code ?? null) : (rawB ?? null);
    if (a === null || b === null || a === '' || b === '') {
      mismatches.push({ field, kind: 'identity-missing', legacy: a, rust: b });
    } else if (String(a).toLowerCase() !== String(b).toLowerCase()) {
      mismatches.push({ field, kind: 'identity-mismatch', legacy: a, rust: b });
    }
  }
  return mismatches;
}

function classifyDifferences(differences) {
  const counts = { identity: 0, structure: 0, content: 0, media: 0, other: 0 };
  for (const item of differences) {
    const path = item.path.toLowerCase();
    if (path.includes('language') || path.includes('year') || path.includes('week') || path.includes('/type')) counts.identity += 1;
    else if (/media|image|video|poster|cover|url/.test(path)) counts.media += 1;
    else if (/\/(program|songs)(\/|$)/.test(path) || item.kind === 'array-length') counts.structure += 1;
    else if (/title|detail|study|publication|bible|speaker|duration|section/.test(path)) counts.content += 1;
    else counts.other += 1;
  }
  return counts;
}

function severityForDifference(item) {
  const p = item.path.toLowerCase();
  if (/language|year|week|\/type/.test(p) || item.kind.startsWith('identity')) return 'critical';
  if (item.kind === 'array-length' || item.kind.startsWith('missing-') || p === '/program' || p === '/songs') return 'critical';
  if (/media|image|video|poster|cover|url|title|detail|study|publication|bible|speaker|duration|section/.test(p)) return 'major';
  return 'minor';
}

function parseDuration(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string') return null;
  const text = value.trim().toLowerCase();
  if (/^\d+(?:\.\d+)?$/.test(text)) return Number(text);
  let match = text.match(/^(\d+(?:\.\d+)?)\s*(s|sec|secs|second|seconds|seg|segs|segundo|segundos)$/);
  if (match) return Number(match[1]);
  match = text.match(/^(\d+(?:\.\d+)?)\s*(m|min|mins|minute|minutes|minuto|minutos)$/);
  if (match) return Number(match[1]) * 60;
  match = text.match(/^(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours|hora|horas)$/);
  if (match) return Number(match[1]) * 3600;
  match = text.match(/^(\d{1,3}):(\d{2})(?::(\d{2}))?$/);
  if (match) return match[3] === undefined ? Number(match[1]) * 60 + Number(match[2]) : Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
  return null;
}
function semanticAuditForCaptures(left, right) {
  const differences = []; let checked = 0;
  function visit(a, b, pointer = '') {
    if (Array.isArray(a) && Array.isArray(b)) { for (let i=0;i<Math.min(a.length,b.length);i+=1) visit(a[i],b[i],`${pointer}/${i}`); return; }
    if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
      for (const key of new Set([...Object.keys(a),...Object.keys(b)])) if (Object.hasOwn(a,key) && Object.hasOwn(b,key)) visit(a[key],b[key],`${pointer}/${key}`);
      return;
    }
    const key = pointer.split('/').pop().toLowerCase();
    if (/duration|lengthseconds|durationseconds/.test(key) && a !== b) {
      const da=parseDuration(a), db=parseDuration(b); checked += 1;
      if (da === null || db === null) differences.push({path:pointer,legacy:a,rust:b,reason:'Formato de duração não reconhecido; requer revisão manual.',severity:'major'});
      else if (Math.abs(da-db) > 1) differences.push({path:pointer,legacy:a,rust:b,reason:`Duração divergente (${da}s versus ${db}s).`,severity:'major'});
    }
    if (/(date|datetime|publishedat|scheduledat)$/.test(key) && a !== b && typeof a === 'string' && typeof b === 'string') {
      const da=Date.parse(a), db=Date.parse(b); checked += 1;
      if (Number.isFinite(da) && Number.isFinite(db)) {
        if (da !== db) differences.push({path:pointer,legacy:a,rust:b,reason:'Instantes diferentes após normalização ISO.',severity:'major'});
      } else differences.push({path:pointer,legacy:a,rust:b,reason:'Data em formato não reconhecido; requer revisão manual.',severity:'major'});
    }
  }
  visit(left,right);
  return {checked,differences};
}

function validateCapture(capture, expectedSource) {
  const errors = [];
  if (!capture || typeof capture !== 'object' || Array.isArray(capture)) return ['A captura precisa ser um objeto JSON.'];
  if (capture.schema !== 'meetingpanel-parity-capture-v1') errors.push('Schema de captura ausente ou incompatível.');
  if (expectedSource && capture.source !== expectedSource) errors.push(`Origem esperada ${expectedSource}, recebida ${capture.source || 'ausente'}.`);
  if (!capture.identity || typeof capture.identity !== 'object') errors.push('Identidade da captura ausente.');
  if (!capture.meeting || typeof capture.meeting !== 'object' || Array.isArray(capture.meeting)) errors.push('Objeto meeting ausente ou inválido.');
  if (capture.identity && capture.meeting) {
    for (const field of ['year', 'week', 'type']) {
      if (capture.identity[field] == null || capture.meeting[field] == null) errors.push(`Campo ${field} ausente na identidade ou na reunião.`);
      else if (String(capture.identity[field]) !== String(capture.meeting[field])) errors.push(`Campo ${field} diverge entre identidade e reunião.`);
    }
    if (!capture.identity.language) errors.push('Idioma ausente na identidade da captura.');
  }
  return errors;
}

function run(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  if (!args.legacy || !args.rust) {
    process.stderr.write('Uso: node scripts/meeting-parity.cjs --legacy <powershell.json> --rust <rust.json> [--out <report.json>]\n');
    return 2;
  }
  const legacyCapture = readJson(args.legacy);
  const rustCapture = readJson(args.rust);
  const legacy = unwrap(legacyCapture);
  const rust = unwrap(rustCapture);
  const captureErrors = [...validateCapture(legacyCapture, 'powershell').map((message) => ({ source: 'legacy', message })), ...validateCapture(rustCapture, 'rust').map((message) => ({ source: 'rust', message }))];
  const legacyIdentity = legacyCapture.identity || legacy;
  const rustIdentity = rustCapture.identity || rust;
  const identityMismatches = validateIdentity(legacyIdentity, rustIdentity);
  const differences = compareValues(canonical(legacy), canonical(rust));
  const semanticAudit = semanticAuditForCaptures(legacy, rust);
  const severityCounts = { critical: 0, major: 0, minor: 0 };
  const classifiedDifferences = differences.map((item) => { const severity = severityForDifference(item); severityCounts[severity] += 1; return { ...item, severity }; });
  severityCounts.critical += captureErrors.length + identityMismatches.length;
  severityCounts.major += semanticAudit.differences.length;
  const report = {
    schema: 'meetingpanel-parity-report-v1',
    generatedAt: new Date().toISOString(),
    sources: { legacy: path.resolve(args.legacy), rust: path.resolve(args.rust) },
    captureErrors,
    identityMismatches,
    differenceCategories: classifyDifferences(differences),
    compared: { legacyType: legacy.type ?? null, rustType: rust.type ?? null, legacyParts: Array.isArray(legacy.program) ? legacy.program.length : null, rustParts: Array.isArray(rust.program) ? rust.program.length : null },
    differenceCount: differences.length,
    differences: classifiedDifferences,
    severityCounts,
    semanticAudit,
    equivalent: captureErrors.length === 0 && identityMismatches.length === 0 && differences.length === 0,
    activationAllowed: false,
    note: 'Equivalência JSON não comprova validade semântica nem autoriza ativação. Revisão humana e testes Rust continuam obrigatórios.'
  };
  const output = JSON.stringify(report, null, 2) + '\n';
  if (args.out) fs.writeFileSync(path.resolve(args.out), output);
  process.stdout.write(`Comparação concluída: ${differences.length} divergência(s); equivalência ${report.equivalent ? 'sim' : 'não'}.\n`);
  if (args.out) process.stdout.write(`Relatório: ${path.resolve(args.out)}\n`);
  if (differences.length) process.stdout.write(differences.slice(0, 30).map((item) => `${item.kind}: ${item.path}`).join('\n') + '\n');
  return report.equivalent ? 0 : 1;
}

if (require.main === module) process.exitCode = run();
module.exports = { canonical, compareValues, validateIdentity, validateCapture, classifyDifferences, severityForDifference, parseDuration, semanticAudit: semanticAuditForCaptures, unwrap, run };
