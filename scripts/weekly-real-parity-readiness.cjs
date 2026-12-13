#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');const root=path.resolve(__dirname,'..');
const dirs=[path.join(root,'reports/meeting-parity'),path.join(root,'tests/fixtures/meeting-parity')];const files=[];
function walk(d){if(!fs.existsSync(d))return;for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())walk(p);else if(e.name.endsWith('.json'))files.push(p);}}
dirs.forEach(walk);
const classified=files.map(p=>{let x={};try{x=JSON.parse(fs.readFileSync(p,'utf8'));}catch{}const synthetic=x?.metadata?.isSynthetic===true||x?.isSynthetic===true||x?.captureKind==='synthetic'||p.replaceAll('\\','/').includes('/synthetic/');const real=x?.metadata?.isSynthetic===false||x?.isSynthetic===false||x?.captureKind==='real';return {path:path.relative(root,p),synthetic,real};});
const real=classified.filter(x=>x.real&&!x.synthetic);
const report={schema:'meetingpanel-real-parity-readiness-v1',generatedAt:new Date().toISOString(),filesScanned:files.length,realCaptureFiles:real.map(x=>x.path),syntheticCaptureFiles:classified.filter(x=>x.synthetic).map(x=>x.path),unclassifiedCaptureFiles:classified.filter(x=>!x.synthetic&&!x.real).map(x=>x.path),status:real.length?'real-captures-found-needs-pairing':'waiting-for-real-captures',activationAllowed:false,note:'Comparação real PowerShell × Rust só pode ser executada quando houver capturas reais pareadas da mesma semana, idioma e tipo. Fixtures sintéticas nunca contam como evidência de paridade.'};
fs.writeFileSync(path.join(root,'reports/weekly-real-parity-readiness.json'),JSON.stringify(report,null,2)+'\n');console.log(`${report.status}: ${real.length} arquivos reais; ${report.syntheticCaptureFiles.length} sintéticos; ${report.unclassifiedCaptureFiles.length} sem classificação.`);
