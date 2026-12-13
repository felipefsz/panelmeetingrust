#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const input=process.argv[2];
if(!input){console.error('Uso: node scripts/diagnose-weekly-html.cjs <arquivo.html>');process.exit(2);}
const file=path.resolve(process.cwd(),input);if(!fs.existsSync(file)){console.error(`Arquivo não encontrado: ${file}`);process.exit(2);}
const html=fs.readFileSync(file,'utf8');
const decode=s=>String(s||'').replace(/&amp;/g,'&').replace(/&#x2F;/gi,'/').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&nbsp;/g,' ');
function attrs(tag){const out={};for(const m of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g))out[m[1].toLowerCase()]=decode(m[2]??m[3]??m[4]);return out;}
function clean(s){return decode(String(s||'').replace(/<[^>]+>/g,' ')).replace(/\s+/g,' ').trim();}
const count=re=>[...html.matchAll(re)].length;
const headingRe=/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi;
const headings=[...html.matchAll(headingRe)].map(m=>({level:Number(m[1]),title:clean(m[2]),offset:m.index,end:m.index+m[0].length}));
const partHeads=headings.filter(h=>h.level===3);
const numbered=partHeads.map(h=>({title:h.title,number:Number((h.title.match(/^(\d+)\s*[.)]/)||[])[1]),offset:h.offset})).filter(x=>Number.isFinite(x.number)&&x.number>0);
const duplicateNumbers=[...new Set(numbered.filter((x,i,a)=>a.findIndex(y=>y.number===x.number)!==i).map(x=>x.number))];
const order=numbered.map(x=>x.number),outOfOrder=order.some((n,i)=>i>0&&n<order[i-1]);
const tags=[...html.matchAll(/<(img|video|source|picture|a)\b[^>]*>/gi)].map(m=>({tag:m[1].toLowerCase(),offset:m.index,attrs:attrs(m[0]),raw:m[0]}));
const candidateKeys=['src','data-src','data-original','data-img-src','data-img-large-src','poster','data-poster','data-poster-url','data-video','data-media-url','href'];
function isMediaUrl(u){return /\.(?:mp4|webm|m3u8|mov|jpg|jpeg|png|webp|avif)(?:[?#]|$)/i.test(u)||/(?:video|image|poster|thumbnail|thumb)/i.test(u);}
function canonical(u){try{const x=new URL(u,'https://wol.jw.org');x.hash='';return x.href.replace(/([?&])(?:width|height|quality)=\d+/g,'$1').replace(/[?&]$/,'');}catch{return u;}}
function nearestPart(offset){let prior=null;for(const h of partHeads){if(h.offset<=offset)prior=h;else break;}if(!prior)return null;const idx=partHeads.indexOf(prior);const end=partHeads[idx+1]?.offset??html.length;return offset<end?prior:null;}
const media=tags.flatMap(t=>candidateKeys.filter(k=>t.attrs[k]&&isMediaUrl(t.attrs[k])).map(k=>({tag:t.tag,attribute:k,url:t.attrs[k],canonicalUrl:canonical(t.attrs[k]),offset:t.offset,partTitle:nearestPart(t.offset)?.title||null,partNumber:Number((nearestPart(t.offset)?.title||'').match(/^(\d+)\s*[.)]/)?.[1])||null,alt:t.attrs.alt||t.attrs.title||null,poster:t.tag==='video'&&(k==='poster'||k.startsWith('data-poster'))})));
const byPart={};for(const m of media){const key=m.partNumber?`part-${m.partNumber}`:(m.partTitle||'unassociated');(byPart[key]??=[]).push(m);}
const duplicateMedia=[];const seen=new Map();for(const m of media){if(seen.has(m.canonicalUrl))duplicateMedia.push({url:m.url,first:seen.get(m.canonicalUrl).url,part:m.partNumber,firstPart:seen.get(m.canonicalUrl).partNumber});else seen.set(m.canonicalUrl,m);}
const posters=media.filter(m=>m.poster||/poster|thumb/i.test(m.attribute)||/poster|thumb/i.test(m.alt||''));
const videos=media.filter(m=>m.tag==='video'||m.attribute==='data-video'||/\.(?:mp4|webm|m3u8)(?:[?#]|$)/i.test(m.url));
const images=media.filter(m=>m.tag==='img'||/\.(?:jpg|jpeg|png|webp|avif)(?:[?#]|$)/i.test(m.url));
const paragraphs=[...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map(m=>({text:clean(m[1]),partNumber:Number((nearestPart(m.index)?.title||'').match(/^(\d+)\s*[.)]/)?.[1])||null})).filter(p=>p.text);
const report={schema:'meetingpanel-weekly-html-diagnostic-v2',file:path.basename(file),bytes:Buffer.byteLength(html),markers:{h1:count(/<h1\b/gi),h2:count(/<h2\b/gi),h3:count(/<h3\b/gi),images:count(/<img\b/gi),videos:count(/<video\b/gi),sources:count(/<source\b/gi),posterAttributes:count(/\b(?:poster|data-poster|data-poster-url)\s*=/gi),mediaCandidates:media.length,unassociatedMedia:media.filter(x=>!x.partNumber).length},headings:headings.map(({level,title})=>({level,title})),parts:numbered.map(x=>({number:x.number,title:x.title,mediaCount:(byPart[`part-${x.number}`]||[]).length,mediaTypes:[...new Set((byPart[`part-${x.number}`]||[]).map(m=>m.tag==='video'?'video':m.tag==='img'?'image':m.attribute))]})),mediaByPart:byPart,media:{images,videos,posters,duplicates:duplicateMedia},paragraphAssociation:{count:paragraphs.length,unassociated:paragraphs.filter(p=>!p.partNumber).length},duplicatePartNumbers:duplicateNumbers,outOfOrder,missingExpectedStructure:[],warnings:[]};
if(!report.markers.h1)report.missingExpectedStructure.push('h1/date-range');if(!report.markers.h2)report.missingExpectedStructure.push('h2/section');if(!report.markers.h3)report.missingExpectedStructure.push('h3/parts');
if(videos.length&&!posters.length)report.warnings.push('Vídeos encontrados sem poster/miniatura associado no HTML capturado.');
if(report.markers.unassociatedMedia)report.warnings.push('Há mídias fora de uma parte numerada; verificar cards/elementos separados e associação editorial.');
if(duplicateMedia.length)report.warnings.push('URLs de mídia duplicadas ou repetidas em elementos diferentes.');
if(duplicateNumbers.length)report.warnings.push('Números de partes duplicados.');if(outOfOrder)report.warnings.push('Ordem numérica das partes não crescente.');
if(report.missingExpectedStructure.length)report.warnings.push('Estrutura diferente ou incompleta; parser precisa de revisão.');
console.log(JSON.stringify(report,null,2));if(report.missingExpectedStructure.length||duplicateNumbers.length||outOfOrder)process.exitCode=1;
