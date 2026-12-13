#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
function clean(s){return String(s||'').replace(/<[^>]+>/g,' ').replace(/&nbsp;|&#160;/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();}
function inspect(html,{language='pt-BR',year=null,sourceUrl=null}={}){
 const title=clean((html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)||[])[1]||'');
 const headings=[...html.matchAll(/<h[1-4]\b[^>]*>([\s\S]*?)<\/h[1-4]>/gi)].map(m=>clean(m[1]));
 const text=clean(html.replace(/<script\b[\s\S]*?<\/script>/gi,' ').replace(/<style\b[\s\S]*?<\/style>/gi,' '));
 const datePatterns=[/(?:segunda-feira|terça-feira|quarta-feira|quinta-feira|sexta-feira|sábado|domingo),?\s*(?:dia\s*)?\d{1,2}\s+de\s+(?:janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\s+de\s+\d{4}/i,/(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),?\s+(?:April|May|March)\s+\d{1,2},?\s+\d{4}/i];
 const memorialDateMatches=[];for(const re of datePatterns){const matches=[...text.matchAll(new RegExp(re.source,'gi'))];for(const m of matches){const context=text.slice(Math.max(0,m.index-180),Math.min(text.length,m.index+220));if(/celebração|memorial|comemoraç|morte de jesus|death of jesus/i.test(context))memorialDateMatches.push({dateText:m[0],context});}}
 const yearTextMatch=text.match(/(?:texto do ano|texto bíblico do ano|yeartext|year text)[\s:—-]{0,50}([^.!?]{8,220})/i);
 const editionDetected=/examine as escrituras/i.test(`${title} ${headings.join(' ')}`)||/examine the scriptures/i.test(`${title} ${headings.join(' ')}`);
 const requestedYear=year?Number(year):null;const titleHasYear=new RegExp(`\\b${requestedYear||'20\\d{2}'}\\b`).test(`${title} ${headings.join(' ')}`);
 return {schema:'meetingpanel-daily-text-edition-inspection-v1',language,requestedYear,sourceUrl,documentTitle:title,headings:headings.slice(0,30),editionDetected,titleHasYear,annualText:yearTextMatch?clean(yearTextMatch[1]):null,memorialDateMatches,confidence:editionDetected&&(titleHasYear||!requestedYear)?'edition-signals-found':'insufficient-edition-signals',activationAllowed:false,note:'O inspetor apenas extrai sinais presentes no HTML salvo; não calcula data anual nem completa texto ausente.'};
}
if(require.main===module){const file=process.argv[2],language=process.argv[3]||'pt-BR',year=process.argv[4]||null;if(!file){console.error('Uso: node scripts/inspect-daily-text-edition.cjs <arquivo.html> [idioma] [ano]');process.exit(2);}const html=fs.readFileSync(path.resolve(file),'utf8');const result=inspect(html,{language,year,sourceUrl:null});console.log(JSON.stringify(result,null,2));if(result.confidence!=='edition-signals-found')process.exitCode=1;}
module.exports={inspect};
