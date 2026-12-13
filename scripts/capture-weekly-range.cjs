#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const corpus = JSON.parse(fs.readFileSync(path.join(root, 'tests/fixtures/weekly-history/official-weeks-pt.json'), 'utf8'));
const args = process.argv.slice(2);
const value = (flag, fallback = null) => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : fallback; };
const yearArg = value('--year');
const languageArg = value('--language', 'all');
const dryRun = args.includes('--dry-run');
const allowedHosts = new Set(['wol.jw.org', 'www.jw.org', 'jw.org']);
function inferSourceLanguage(url) { const m = new URL(url).pathname.match(/^\/([a-z]{2}(?:-[A-Z]{2})?)\//); return m ? m[1] : 'und'; }
function isWeeklyProgramUrl(url) { const u = new URL(url); if (!allowedHosts.has(u.hostname)) return false; if (/\/wol\/dt\//i.test(u.pathname)) return false; return /\/wol\/d\//i.test(u.pathname) || /\/biblioteca\//i.test(u.pathname); }
if (yearArg && (!/^\d{4}$/.test(yearArg) || Number(yearArg) < 2016 || Number(yearArg) > 2100)) { console.error('--year deve ser um ano entre 2016 e 2100.'); process.exit(2); }
if (languageArg !== 'all' && !/^[a-z]{2}(?:-[A-Z]{2})?$/.test(languageArg)) { console.error('--language deve ser all ou um código como pt, pt-AO ou en.'); process.exit(2); }
const seen = new Set();
const selected = (corpus.weeks || []).filter(r => !yearArg || Number(r.isoYear) === Number(yearArg)).filter(r => r.meetingType === 'midweek' || !r.meetingType).filter(r => typeof r.sourceUrl === 'string' && r.sourceUrl.trim()).map(row => ({ row, language: row.language || inferSourceLanguage(row.sourceUrl) })).filter(x => languageArg === 'all' || x.language === languageArg).filter(x => { try { return isWeeklyProgramUrl(x.row.sourceUrl); } catch { return false; } }).filter(x => { const k = x.row.isoYear + '-W' + x.row.isoWeek + '-' + x.language; if (seen.has(k)) return false; seen.add(k); return true; }).sort((a,b) => a.row.isoYear-b.row.isoYear || a.row.isoWeek-b.row.isoWeek);
const results = [];
for (const item of selected) {
  const r = item.row;
  if (dryRun) { results.push({ year:r.isoYear, week:r.isoWeek, language:item.language, url:r.sourceUrl, status:'planned' }); continue; }
  const run = spawnSync(process.execPath, [path.join(root,'scripts/capture-weekly-html.cjs'), r.sourceUrl, String(r.isoYear), String(r.isoWeek), item.language], { cwd:root, encoding:'utf8', timeout:45000, maxBuffer:2*1024*1024 });
  results.push({ year:r.isoYear, week:r.isoWeek, language:item.language, url:r.sourceUrl, status:run.status===0?'captured':'failed', output:(run.stdout||'').trim(), error:(run.stderr||'').trim(), exitCode:run.status });
}
const report = { schema:'meetingpanel-weekly-capture-batch-v1', mode:dryRun?'dry-run':'capture', generatedAt:new Date().toISOString(), filter:{year:yearArg?Number(yearArg):null,language:languageArg}, counts:{selected:results.length,planned:results.filter(x=>x.status==='planned').length,captured:results.filter(x=>x.status==='captured').length,failed:results.filter(x=>x.status==='failed').length}, results, note:'Somente URLs oficiais de páginas de programa já registradas no corpus são selecionadas. Rotas /wol/dt/ (texto diário) são excluídas. Nenhum URL, slug, semana ou conteúdo é inventado.' };
if (!dryRun) { const out=path.join(root,'reports/weekly-capture-batch.json'); fs.mkdirSync(path.dirname(out),{recursive:true}); fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n'); report.reportPath=path.relative(root,out); }
console.log(JSON.stringify(report,null,2));
if (report.counts.failed) process.exitCode=1;
