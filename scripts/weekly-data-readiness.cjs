#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const data=JSON.parse(fs.readFileSync(path.join(root,'tests/fixtures/weekly-history/official-weeks-pt.json'),'utf8'));
const args=process.argv.slice(2); const opts={};
for(let i=0;i<args.length;i++){if(args[i].startsWith('--'))opts[args[i].slice(2)]=args[i+1]||'';}
const year=Number(opts.year),week=Number(opts.week),type=opts.type||'midweek',language=opts.language||'pt-BR';
if(!Number.isInteger(year)||!Number.isInteger(week)||week<1||week>53||!['midweek','weekend'].includes(type)){console.error('Uso: node scripts/weekly-data-readiness.cjs --year 2026 --week 52 --type midweek [--language pt-BR]');process.exit(2);}
const mid=data.weeks.find(x=>x.isoYear===year&&x.isoWeek===week);
const weekend=(data.weekendStudies||[]).find(x=>x.isoYear===year&&x.isoWeek===week);
const future=(data.annualReadingPlan?.futureWeeks||[]).find(x=>x.isoYear===year&&x.isoWeek===week);
const selected=type==='midweek'?mid:weekend;
const languagePairs=(data.languageComparisons||[]).filter(x=>x.isoYear===year&&x.isoWeek===week&&x.meetingType===type);
const isEnglish=/^(en|en-)/i.test(language);
const translated=languagePairs.map(x=>({field:x.field,value:x.en,sourceUrl:x.enSourceUrl,studyNumber:x.studyNumber||null}));
const event=(data.specialEvents||[]).filter(e=>{const d=new Date(`${e.date}T00:00:00Z`);const day=d.getUTCDay()||7;d.setUTCDate(d.getUTCDate()+4-day);const isoYear=d.getUTCFullYear();const y0=new Date(Date.UTC(isoYear,0,1));const isoWeek=Math.ceil((((d-y0)/86400000)+1)/7);return isoYear===year&&isoWeek===week;});
const eventImpact=event.map(e=>{const d=new Date(`${e.date}T12:00:00Z`);const day=d.getUTCDay();return {event:e.event,date:e.date,weekday:['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'][day],impact:(day===0||day===6)?{scope:'weekend',cancelledSegments:['public-talk','watchtower-study']}:{scope:'midweek',cancelledSegments:['midweek-meeting']},sourceUrl:e.sourceUrl};});
const status=selected?(isEnglish?(translated.length?'official-reference-partial-language-coverage':'official-reference-other-language-only'):'official-reference-in-local-corpus'):(type==='midweek'&&future?'annual-plan-reference-only':'no-official-reference-in-local-corpus');
const report={schema:'meetingpanel-weekly-data-readiness-v1',requested:{year,week,type,language},status,known:{dateRange:selected?.dateRange||future?.dateRange||null,bibleReading:type==='midweek'?(isEnglish?(translated.find(x=>x.field==='bibleReading')?.value||null):(selected?.bibleReading||future?.bibleReading||null)):null,watchtowerStudy:type==='weekend'&&selected?{number:selected.studyNumber,title:isEnglish?(translated.find(x=>x.field==='studyTitle')?.value||null):selected.studyTitle}:null,sourceUrl:isEnglish?(translated[0]?.sourceUrl||null):(selected?.sourceUrl||future?.sourceUrl||null),translatedFields:translated},specialEvents:event.map(e=>({event:e.event,label:e.displayName||'Celebração da morte de Jesus',date:e.date,campaign:e.campaign,sourceUrl:e.sourceUrl})),eventImpact,weekendProgramStatus:type==='weekend'?((data.weekendPrograms||[]).some(x=>x.isoYear===year&&x.isoWeek===week)?'program-record-present':'study-reference-only-or-missing-public-talk'):null,unknownFields:status==='official-reference-in-local-corpus'?['media inventory','part-by-part images and videos','poster availability','live parser completeness','PowerShell parity']:status==='official-reference-partial-language-coverage'?['all untranslated program fields','parts','media','posters','songs','speakers','PowerShell parity']:['meeting content','parts','media','posters','songs','speakers'],predictionPolicy:'No meeting content is inferred. A week is confirmed only when an official reference exists in the local corpus; annual plan alone may establish a reading, not the complete meeting program.',activationAllowed:false};
const out=path.join(root,'reports',`weekly-readiness-${year}-W${String(week).padStart(2,'0')}-${type}.json`);fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
