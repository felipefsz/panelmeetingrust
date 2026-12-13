#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const ps = fs.readFileSync(path.join(root, 'src/server/Routes.ps1'), 'utf8');
const rs = fs.readFileSync(path.join(root, 'rust-server/src/main.rs'), 'utf8');
const psRoutes = new Map();
for (const match of ps.matchAll(/\$path\s+-eq\s+'([^']+)'\s+-and\s+\$method\s+-in\s+@\(([^)]+)\)|\$path\s+-eq\s+'([^']+)'\s+-and\s+\$method\s+-eq\s+'([^']+)'/g)) {
  const route = match[1] || match[3];
  const methods = match[2] ? [...match[2].matchAll(/'([A-Z]+)'/g)].map(x => x[1]) : [match[4]];
  for (const method of methods) psRoutes.set(`${method} ${route}`, { method, path: route });
}
const rustRoutes = new Set();
const rustRouteHandlers = new Map();
for (const m of rs.matchAll(/\.route\("([^\"]+)"\s*,\s*([\s\S]*?)\)\s*(?=\.route|\.nest_service|\.fallback_service|\.layer|\.with_state)/g)) {
  const route = m[1], handlers = m[2];
  for (const method of ['get','post','put','patch','delete']) {
    if (new RegExp(`\\b${method}\\s*\\(`).test(handlers)) {
      const key = `${method.toUpperCase()} ${route}`;
      rustRoutes.add(key);
      rustRouteHandlers.set(key, handlers);
    }
  }
}
// Rotas explicitamente declaradas como 501 não contam como migração funcional.
const entries = [...psRoutes.values()].sort((a,b) => a.path.localeCompare(b.path) || a.method.localeCompare(b.method)).map(r => {
  const key = `${r.method} ${r.path}`;
  const handlers = rustRouteHandlers.get(key) || '';
  const notImplemented = handlers.includes('post_refresh_not_supported');
  return { ...r, status: notImplemented ? 'declared-not-implemented' : rustRoutes.has(key) ? 'implemented-route' : 'not-found-in-rust-router', rustMatch: rustRoutes.has(key) ? key : null };
});
const report = {
  schema: 'meetingpanel-rust-migration-audit-v1', generatedAt: new Date().toISOString(),
  source: { legacy: 'src/server/Routes.ps1', rust: 'rust-server/src/main.rs' },
  counts: { legacyRoutes: entries.length, exactRustRouteMatches: entries.filter(x=>x.status==='implemented-route').length, missingExactRoutes: entries.filter(x=>x.status!=='implemented-route').length, rustRoutes: rustRoutes.size },
  note: 'Correspondência exata de método e caminho não prova equivalência funcional. Ausência de correspondência não avalia rotas dinâmicas nem serviços estáticos.',
  routes: entries,
  rustOnlyRoutes: [...rustRoutes].filter(k=>!psRoutes.has(k)).sort()
};
const jsonOut = path.join(root, 'reports/rust-migration-audit.json');
const mdOut = path.join(root, 'reports/rust-migration-audit.md');
fs.mkdirSync(path.dirname(jsonOut), {recursive:true});
fs.writeFileSync(jsonOut, JSON.stringify(report,null,2)+'\n');
const lines = ['# Auditoria de cobertura de rotas — PowerShell × Rust','',`Gerado em: ${report.generatedAt}`,'',`- Rotas/métodos detectados no legado: **${report.counts.legacyRoutes}**`,`- Correspondências exatas no roteador Rust: **${report.counts.exactRustRouteMatches}**`,`- Sem correspondência exata: **${report.counts.missingExactRoutes}**`,`- Rotas Rust detectadas: **${report.counts.rustRoutes}**`,'','> Correspondência de rota não comprova equivalência de payload, efeitos colaterais, persistência, erros ou comportamento. Rotas dinâmicas e arquivos estáticos exigem revisão separada.','','## Rotas legadas','', '| Método | Caminho | Resultado |','|---|---|---|',...entries.map(x=>`| ${x.method} | \`${x.path}\` | ${x.status==='implemented-route'?'Rota Rust encontrada':x.status==='declared-not-implemented'?'Rota declarada, mas retorna não implementado':'Não encontrada no roteador Rust'} |`),'','## Rotas exclusivas do Rust','',...(report.rustOnlyRoutes.length?report.rustOnlyRoutes.map(x=>`- ${x}`):['- Nenhuma detectada.']),'','## Limitações','',report.note,''];
fs.writeFileSync(mdOut, lines.join('\n'));
console.log(JSON.stringify({ ...report.counts, json: path.relative(root,jsonOut), markdown: path.relative(root,mdOut) },null,2));
