#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');const root=path.resolve(__dirname,'..');const f=JSON.parse(fs.readFileSync(path.join(root,'tests/fixtures/weekly-history/official-weeks-pt.json'),'utf8'));
const counts={};for(const y of [2024,2025,2026])counts[y]=f.weeks.filter(x=>x.isoYear===y).length;
const items=[
 {stage:111,scope:'Semanas de meio de semana 2024–2026',implemented:'corpus parcial e regressão de calendário',evidence:counts,liveVerified:false,gap:'Não há cobertura de todas as semanas nem execução do parser Rust ao vivo.'},
 {stage:112,scope:'Partes com imagens',implemented:'diagnóstico de atributos src/data-src/data-original/data-img-src/data-img-large-src',liveVerified:false,gap:'Fixture sintética; faltam capturas HTML reais por semana.'},
 {stage:113,scope:'Partes com vídeos',implemented:'diagnóstico de video/source/data-video/data-media-url',liveVerified:false,gap:'Fixture sintética; resolução oficial real ainda não verificada.'},
 {stage:114,scope:'Posters e miniaturas separados',implemented:'diagnóstico de poster/data-poster/data-poster-url e atributos lazy-load',liveVerified:false,gap:'Sem captura oficial para provar os padrões reais e o carregamento.'},
 {stage:115,scope:'Associação vídeo/imagem/parágrafo/parte',implemented:'associação heurística pela parte h3 mais próxima e relatório de órfãos',liveVerified:false,gap:'Precisa de HTML real para validar cards e elementos deslocados.'},
 {stage:116,scope:'Mídias duplicadas e URLs alternativas',implemented:'normalização básica de URL e detecção de duplicatas no diagnóstico',liveVerified:false,gap:'Não comprova correção no seletor de mídia do produto.'},
 {stage:117,scope:'Materiais de estudo vinculados às partes',implemented:'contratos e campos de conteúdo existentes; sem auditoria completa por semana',liveVerified:false,gap:'Falta inventário oficial completo de publicações por parte.'},
 {stage:118,scope:'Resolução de vídeo oficial e cache local',implemented:'contratos e testes unitários Rust adicionados anteriormente',liveVerified:false,gap:'Cargo não disponível; sem teste real de download/cache nesta sessão.'},
 {stage:119,scope:'Posters no OBS Browser Source',implemented:'testes estáticos do overlay existentes',liveVerified:false,gap:'Sem execução no OBS Browser Source real.'},
 {stage:120,scope:'PowerShell × Rust',implemented:'comparador JSON e fixtures sintéticas',liveVerified:false,gap:'Nenhum par de capturas reais foi fornecido.'},
 {stage:121,scope:'Relatório de mídia por semana',implemented:'weekly-media-audit.cjs nesta entrega',liveVerified:false,gap:'0 capturas HTML oficiais; semanas ficam como não verificadas.'},
 {stage:122,scope:'Prontidão e critérios',implemented:'migration-readiness.cjs e relatórios atualizados',liveVerified:false,gap:'Migração continua bloqueada até validação de runtime e OBS.'}
];
const report={schema:'meetingpanel-etapas-111-122-evidence-v1',generatedAt:new Date().toISOString(),yearReferenceCounts:counts,items,fullyLiveVerified:0,activationAllowed:false,interpretation:'As etapas anteriores deixaram código, contratos e testes estáticos para várias frentes, mas não executaram todas as verificações reais descritas. Esta auditoria evita marcar como concluído o que ainda depende de HTML oficial, Cargo, PowerShell ou OBS.'};
fs.writeFileSync(path.join(root,'reports/etapas-111-122-evidence.json'),JSON.stringify(report,null,2)+'\n');console.log(`Auditoria 111–122: ${items.length} itens; 0 integralmente validados em runtime real.`);
