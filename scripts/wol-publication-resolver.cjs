#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const registry=JSON.parse(fs.readFileSync(path.join(root,'config/publications/wol-locale-registry.json'),'utf8'));
const [kind='midweekWorkbook',language='pt-BR',yearText=String(new Date().getFullYear()),monthText='1',dayText='1']=process.argv.slice(2);
const locale=registry.languages[language];if(!locale)throw Error(`Idioma não cadastrado: ${language}`);
const year=Number(yearText),month=Number(monthText),day=Number(dayText);if(!Number.isInteger(year)||year<2016||year>2100)throw Error('Ano inválido');
let result;
if(kind==='midweekWorkbook'){
 const pub=registry.publications.midweekWorkbook;const code=`mwb${String(year).slice(-2)}`;
 const issues=(JSON.parse(fs.readFileSync(path.join(root,'tests/fixtures/weekly-history/official-weeks-pt.json'),'utf8')).publicationIssues||[]).filter(x=>x.year===year);
 result={kind,language,year,publicationCode:code,locale,canonicalTitle:pub.canonicalTitle,historicalTitle:pub.historicalTitle,issueReferences:language==='pt-BR'?issues:[],catalogUrl:language==='pt-BR'?pub.catalogUrl:null,resolution:pub.resolution,verified:false,warning:language==='pt-BR'?'O catálogo informado é a coleção histórica em pt-BR; para outros idiomas, localizar o código e edição no catálogo oficial antes de aceitar URL.':'Não há URL de catálogo validada para este idioma no registro local; não gerar slug traduzido.'};
}else if(kind==='dailyText'){
 const p=registry.publications.dailyText;if(month<1||month>12||day<1||day>31)throw Error('Data inválida');
 result={kind,language,date:`${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`,title:p.canonicalTitle,documentId:year===2026?p.known2026DocumentId:null,url:p.dailyRoutePattern.replace('{localePath}',locale.localePath).replace('{routeId}',locale.routeId).replace('{publicationId}',locale.publicationId).replace('{yyyy}',year).replace('{m}',month).replace('{d}',day),verified:false,resolution:p.resolution,warning:'A rota diária é localizada, mas a existência da edição e o conteúdo do dia precisam ser confirmados na resposta oficial.'};
}else if(kind==='meetingInstructions') result={kind,language,ptBrUrl:registry.publications.meetingInstructions.ptBrUrl,verified:language==='pt-BR',warning:'A versão pode mudar; verificar o código/edição da página antes de aplicar regras.'};
else throw Error(`Tipo desconhecido: ${kind}`);
console.log(JSON.stringify(result,null,2));
