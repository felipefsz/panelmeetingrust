#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
function argsOf(argv) { const a = {}; for (let i=0;i<argv.length;i+=1) if(argv[i].startsWith('--')) { a[argv[i].slice(2)]=argv[i+1]; i+=1; } return a; }
function esc(value) { return String(value ?? '').replace(/[|\n\r]/g, (c) => c === '|' ? '\\|' : ' '); }
function main(argv=process.argv.slice(2)) {
  const args=argsOf(argv); if(!args.input || !args.out) { process.stderr.write('Uso: node scripts/meeting-parity-report.cjs --input <report.json> --out <report.md>\n'); return 2; }
  const report=JSON.parse(fs.readFileSync(path.resolve(args.input),'utf8'));
  const semantic=report.semanticAudit || {checked:0,differences:[]};
  const lines=[`# Relatório de paridade — MeetingPanel`,``,`- Gerado: ${report.generatedAt || 'não informado'}`,
    `- Equivalência JSON: **${report.equivalent ? 'sim' : 'não'}**`,`- Identidade válida: **${report.identityMismatches?.length===0 && report.captureErrors?.length===0 ? 'sim' : 'não'}**`,
    `- Divergências estruturais/JSON: **${report.differenceCount ?? 0}**`,`- Divergências semânticas: **${semantic.differences?.length ?? 0}**`,
    `- Ativação autorizada: **não**`,``,`## Classificação`];
  const severity=report.severityCounts || {};
  for(const level of ['critical','major','minor']) lines.push(`- ${level}: ${severity[level] ?? 0}`);
  lines.push('', '## Divergências JSON', '| Severidade | Tipo | Caminho | PowerShell | Rust |','|---|---|---|---|---|');
  for(const item of report.differences || []) lines.push(`| ${item.severity || 'minor'} | ${esc(item.kind)} | \`${esc(item.path)}\` | ${esc(JSON.stringify(item.legacy))} | ${esc(JSON.stringify(item.rust))} |`);
  if(!(report.differences || []).length) lines.push('| — | — | — | — | — |');
  lines.push('', '## Auditoria semântica', `Campos avaliados: ${semantic.checked ?? 0}.`,'');
  for(const item of semantic.differences || []) lines.push(`- **${item.severity || 'major'}** \`${item.path}\`: ${esc(item.reason)} (PowerShell: ${esc(item.legacy)}; Rust: ${esc(item.rust)}).`);
  if(!(semantic.differences || []).length) lines.push('Nenhuma divergência semântica detectada pelas regras limitadas deste auditor.');
  lines.push('', '## Limitações e decisão', report.note || 'A comparação automatizada não substitui revisão humana.', '', '**Atenção:** resultado equivalente não prova completude funcional, qualidade do conteúdo, disponibilidade de mídia nem segurança. A ativação continua bloqueada.','');
  const target=path.resolve(args.out); fs.mkdirSync(path.dirname(target),{recursive:true}); fs.writeFileSync(target,lines.join('\n')); process.stdout.write(`Relatório Markdown salvo: ${target}\n`); return 0;
}
if(require.main===module){try{process.exitCode=main();}catch(e){process.stderr.write(`${e.message}\n`);process.exitCode=1;}}
module.exports={main};
