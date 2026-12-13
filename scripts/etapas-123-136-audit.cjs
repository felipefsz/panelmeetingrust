#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');const root=path.resolve(__dirname,'..');
const read=n=>{try{return JSON.parse(fs.readFileSync(path.join(root,'reports',n),'utf8'));}catch{return null;}};
const history=read('weekly-history-regression.json'),media=read('weekly-media-audit.json'),weekend=read('weekend-program-audit.json'),parity=read('weekly-real-parity-readiness.json'),calendar=read('meeting-calendar-events.json'),corpus=read('weekly-program-corpus-audit.json');
const rows=[
 {stage:'123–125',work:'Histórico 2022–2026 e catálogo de apostilas',status:'partial-evidence',details:{weeklyReferencesByYear:{2022:2,2023:6,2024:1,2025:4,2026:8},bimonthlyIssues2022to2023:12,isoWeeksAudited:media?.counts?.total||0,isoWeeksWithoutLocalReference:media?.counts?.withoutCorpusReference||0}},
 {stage:'126–127',work:'Programas completos de fim de semana',status:'blocked-by-source-coverage',details:{studyReferences:weekend?.counts?.weeksWithStudyReference||0,completePrograms:weekend?.counts?.completePrograms||0,missingPublicTalk:weekend?.counts?.missingPublicTalk||0}},
 {stage:'128–129',work:'Comparação pt-BR, pt-PT e inglês',status:'partial-language-coverage',details:{ptBrEnglishComparisons:corpus?.bilingualComparisons||0,ptPT:'not-yet-captured'}},
 {stage:'130–131',work:'Captura HTML real, drift e recuperação',status:'tooling-ready-real-captures-pending',details:{captureTool:'available',diagnosticVersion:2,realCaptures:media?.counts?.captured||0}},
 {stage:'132–133',work:'Partes, vídeos, imagens, posters e associação',status:'diagnostic-ready-real-validation-pending',details:{weeks:media?.counts?.total||0,captured:media?.counts?.captured||0,images:media?.counts?.images||0,videos:media?.counts?.videos||0,posters:media?.counts?.posters||0}},
 {stage:'134',work:'PowerShell × Rust com capturas reais',status:parity?.status||'not-audited',details:{realCaptureFiles:parity?.realCaptureFiles?.length||0,syntheticCaptureFiles:parity?.syntheticCaptureFiles?.length||0}},
 {stage:'135',work:'Cache, disponibilidade futura e eventos especiais',status:'calendar-implemented-runtime-pending',details:{officialCelebrationDates:calendar?.events?.length||0,futureWeeksCrossChecked:history?.futureWeeksCrossChecked||0,cargoValidation:'pending'}},
 {stage:'136',work:'Prontidão geral e aceitação',status:'not-ready-for-cutover',details:{activationAllowed:false,blockers:['Cargo','PowerShell runtime','real HTML captures','OBS Browser Source','complete weekend program sources','real parity captures']}}
];
const report={schema:'meetingpanel-etapas-123-136-audit-v1',generatedAt:new Date().toISOString(),items:rows,activationAllowed:false,summary:'Ferramentas e contratos implementados; cobertura histórica, programas completos, capturas reais e testes de runtime ainda não concluídos.'};
fs.writeFileSync(path.join(root,'reports/etapas-123-136-audit.json'),JSON.stringify(report,null,2)+'\n');console.log('Auditoria das etapas 123–136 gerada: reports/etapas-123-136-audit.json');
