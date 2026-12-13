const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
function loadPlaywright(){
 try { return require("playwright"); }
 catch (localError) {
  const fallback=process.env.PLAYWRIGHT_PATH;
  try { return require(fallback); }
  catch { throw localError; }
 }
}
const {chromium} = loadPlaywright();
const base = process.env.PANEL_TEST_URL || "http://127.0.0.1:9387";
const keepArtifacts = process.env.PANEL_TEST_KEEP_ARTIFACTS === "1";
const output = process.env.PANEL_TEST_OUTPUT || path.join(os.tmpdir(), "painel-obs-reuniao-tests");
fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser = await chromium.launch({executablePath:require("./browser-path.cjs").chromeExecutable(),headless:true,args:["--autoplay-policy=no-user-gesture-required"]});
 const context = await browser.newContext({viewport:{width:1366,height:900}});
 const outputContext = await browser.newContext({viewport:{width:1920,height:1080}});
 const panel = await context.newPage(), overlay = await outputContext.newPage();
 const errors = [];
 const createdMediaIds = [];
 let originalState = null;
 for(const p of [panel,overlay]) p.on("pageerror",error=>errors.push(error.message));
 const api = async (route,data) => {
   const response=await context.request.post(base+route,{data});
   const body=await response.json();
   assert(response.ok(),JSON.stringify(body));return body;
 };
 try {
 await panel.goto(base+"/panel.html");
 await overlay.goto(base+"/overlay.html");
 await panel.waitForFunction(()=>typeof state!=="undefined" && state?.meeting);
 originalState = await panel.evaluate(()=>JSON.parse(JSON.stringify(state)));
 await api("/api/settings",{settings:{sourceLanguage:"pt"}});
 await api("/api/refresh",{year:2026,week:37});
 await panel.waitForFunction(()=>state.startup?.status==="ready"&&state.meeting?.year===2026&&state.meeting?.week===37,null,{timeout:90000});
 await panel.waitForFunction(()=>document.querySelector("#connectionLabel")?.textContent.trim() !== "Conectando",{timeout:10000});
 assert.notEqual((await panel.locator("#connectionLabel").textContent()).trim(),"Conectando");
 await panel.waitForFunction(()=>document.querySelector("#sourceLanguage")?.options.length>=2);
 assert.deepEqual(await panel.locator("#sourceLanguage option").evaluateAll(options=>options.map(option=>option.value).sort()),["en","pt"]);
 // Generate a local video deterministically; no remote test asset is required.
 const bytes = await panel.evaluate(async()=>{
   const canvas=document.createElement("canvas");canvas.width=640;canvas.height=360;
   const ctx=canvas.getContext("2d"), stream=canvas.captureStream(15);
   const recorder=new MediaRecorder(stream,{mimeType:"video/webm;codecs=vp8"});
   const chunks=[]; recorder.ondataavailable=e=>chunks.push(e.data);
   const done=new Promise(resolve=>recorder.onstop=resolve);
   let frame=0;const timer=setInterval(()=>{ctx.fillStyle=frame++%2?"#365b61":"#883838";ctx.fillRect(0,0,640,360);ctx.fillStyle="white";ctx.font="40px serif";ctx.fillText("Teste de reprodução "+frame,40,180);},66);
   recorder.start();await new Promise(r=>setTimeout(r,8000));recorder.stop();await done;clearInterval(timer);stream.getTracks().forEach(t=>t.stop());
   return Array.from(new Uint8Array(await new Blob(chunks).arrayBuffer()));
 });
 const buffer=Buffer.from(bytes);
 const imageBytes=await panel.evaluate(async()=>{
   const canvas=document.createElement("canvas");canvas.width=320;canvas.height=180;
   const ctx=canvas.getContext("2d");ctx.fillStyle="#577375";ctx.fillRect(0,0,320,180);ctx.fillStyle="#fff";ctx.font="28px sans-serif";ctx.fillText("Imagem de teste",28,96);
   return Array.from(new Uint8Array(await new Promise(resolve=>canvas.toBlob(async blob=>resolve(await blob.arrayBuffer()),"image/png"))));
 });
 for(const title of ["Vídeo A","Vídeo B"]){
   await panel.locator("#mediaAdd").click();
   await panel.locator("#mediaTitle").fill(title);
   await panel.locator("#videoFileInput").setInputFiles({name:"teste.webm",mimeType:"video/webm",buffer});
   await panel.waitForFunction(()=>document.querySelector("#mediaUrl").value.startsWith("/cache/"));
   assert(await panel.locator("#mediaEditorPreview").isVisible());
   const uploadedUrl=await panel.locator("#mediaUrl").inputValue();
   await panel.locator("#mediaSave").click();
   await panel.waitForFunction(url => state.mediaItems?.some(item => item.url === url), uploadedUrl);
   createdMediaIds.push(await panel.evaluate(url => state.mediaItems.find(item => item.url === url)?.id, uploadedUrl));
   await panel.waitForFunction(()=>!document.querySelector("#mediaDialog").open);
 }
 await panel.reload();await panel.waitForFunction(()=>document.querySelector("#mediaSource").options.length>=2);
 assert((await panel.locator("#mediaSource option").allTextContents()).some(text=>text.includes("Vídeo B")));
 const [videoA,videoB]=createdMediaIds;
 // Official items are intentionally listed first. Playback tests must select
 // their deterministic local fixture instead of relying on option order.
 await panel.locator("#mediaSource").selectOption(videoA);
 await panel.locator("#mediaPlayBtn").click();
 await overlay.waitForFunction(()=>document.querySelector("#videoPlayer")?.currentTime>0.5,{timeout:15000});
 assert.equal(await overlay.locator("#videoPlayer").getAttribute("poster"),null,"O overlay exibiu a thumb do vídeo.");
 assert.equal(await overlay.locator("#videoPlayer").getAttribute("data-media-type"),"video");
 assert.equal(await overlay.locator("#videoScene").isVisible(),true);
 assert.equal(await overlay.locator("#imageScene").isHidden(),true);
 await panel.locator("#miniPlayPause").click();
 await overlay.waitForFunction(()=>document.querySelector("#videoPlayer").paused);
 const before=await overlay.locator("#videoPlayer").evaluate(v=>v.currentTime);
 await panel.waitForTimeout(350);
 assert(Math.abs(before-await overlay.locator("#videoPlayer").evaluate(v=>v.currentTime))<0.2);
 await api("/api/video",{action:"seek",position:0});
 await overlay.waitForFunction(()=>document.querySelector("#videoPlayer").currentTime<0.2);
 await api("/api/video",{action:"volume",volume:37});
 await overlay.waitForFunction(()=>Math.abs(document.querySelector("#videoPlayer").volume-.37)<.01);
 const initialUrl=await overlay.locator("#videoPlayer").evaluate(v=>v.src);
 const retiredSession=await panel.evaluate(()=>state.overlay.video.sessionId);
 await overlay.evaluate(()=>{ window.auditRetiredVideo=document.querySelector("#videoPlayer"); });
 await panel.locator("#mediaSource").selectOption(videoB);
 await overlay.waitForFunction(url=>document.querySelector("#videoPlayer").src!==url,initialUrl);
 await overlay.waitForFunction(()=>document.querySelector("#videoPlayer").currentTime>0.3);
 let retiredEvents=0;
 const trackRetired=request=>{ if(request.url().endsWith("/api/video")&&["ended","error"].includes(request.postDataJSON()?.action)) retiredEvents++; };
 overlay.on("request",trackRetired);
 await overlay.evaluate(()=>{ window.auditRetiredVideo.dispatchEvent(new Event("ended")); window.auditRetiredVideo.dispatchEvent(new Event("error")); });
 await overlay.waitForTimeout(250);
 overlay.off("request",trackRetired);
 assert.equal(retiredEvents,0,"Eventos de um player descartado atingiram a sessão atual.");
 for(const action of ["pause","seek","stop"]){
   const next=await api("/api/video",{action,sessionId:retiredSession,position:0});
   assert.notEqual(next.overlay.video.sessionId,retiredSession);
   assert.equal(next.overlay.video.playing,true,"Comando atrasado alterou o vídeo atual.");
 }
 const range=await context.request.get(await overlay.locator("#videoPlayer").evaluate(v=>v.src),{headers:{Range:"bytes=0-99"}});
 assert.equal(range.status(),206);assert.equal((await range.body()).length,100);
 await api("/api/video",{action:"pause"});
 await overlay.waitForFunction(()=>document.querySelector("#videoPlayer").paused);
 await panel.locator("#miniExpand").click();
 assert(await panel.locator("#panelVideo").evaluate(v=>v.muted&&v.volume===0));
 await panel.locator("#fsProgressInput").evaluate(input=>{
   input.value="65";
   input.dispatchEvent(new Event("input",{bubbles:true}));
   renderVideoPlayer();
 });
 assert.equal(await panel.locator("#fsProgressInput").evaluate(input=>input.value),"65");
 assert.equal(await panel.locator("#miniProgressInput").evaluate(input=>input.style.getPropertyValue("--progress")),"65%");
 await panel.locator("#fsProgressInput").evaluate(input=>{
   input.value="50";
   input.dispatchEvent(new Event("input",{bubbles:true}));
   input.dispatchEvent(new Event("change",{bubbles:true}));
 });
 await panel.waitForFunction(()=>{
   const mini=document.querySelector("#miniProgressInput");
   const input=document.querySelector("#fsProgressInput");
   const bar=document.querySelector("#fsProgressBar");
   const ratio = Number.parseFloat(bar?.parentElement?.style.getPropertyValue("--progress-ratio") || "0");
    return mini && input && Math.abs(Number(mini.value)-50)<3 && Math.abs(Number(input.value)-50)<3 && ratio > 0.45 && ratio < 0.55;
 },{timeout:10000});
 const progressPair=await panel.evaluate(()=>({mini:Number(document.querySelector("#miniProgressInput")?.value),full:Number(document.querySelector("#fsProgressInput")?.value)}));
 assert(Math.abs(progressPair.mini-progressPair.full)<3,"Mini-player e tela cheia perderam o mesmo progresso.");
 const hudState=await panel.evaluate(()=>({open:document.querySelector("#priorityHud")?.matches(":popover-open"),z:getComputedStyle(document.querySelector("#priorityHud")).zIndex}));
 assert(hudState.open || Number(hudState.z)>=2147483647,"HUD prioritário não está acima dos modais.");
 for(const [panelEngine,overlayEngine] of [["native","native"],["native","plyr"],["plyr","native"],["plyr","plyr"]]){
   await api("/api/settings",{settings:{panelVideoEngine:panelEngine,overlayVideoEngine:overlayEngine}});
   await panel.waitForFunction(engine=>document.querySelector("#panelVideo")?.dataset.engine===engine,panelEngine);
   await overlay.waitForFunction(engine=>document.querySelector("#videoPlayer")?.dataset.engine===engine,overlayEngine);
 }
 await panel.screenshot({path:path.join(output,"player-desktop.png")});
 // Leave the installation in the product defaults after exercising all pairs.
 await api("/api/settings",{settings:{panelVideoEngine:"plyr",overlayVideoEngine:"plyr"}});
 await panel.locator("#fullscreenBack").click();
 await panel.locator("#hideOverlay").click();
 await overlay.waitForFunction(()=>document.querySelector("#videoScene").hidden);
 // Images use the same library and output protocol, but intentionally have no time controls.
 await panel.locator("#mediaAdd").click();
 await panel.locator("#mediaTitle").fill("Imagem A");
 await panel.locator("#videoFileInput").setInputFiles({name:"teste.png",mimeType:"image/png",buffer:Buffer.from(imageBytes)});
 await panel.waitForFunction(()=>document.querySelector("#mediaType").value==="image"&&document.querySelector("#mediaUrl").value.startsWith("/cache/"));
 await panel.waitForFunction(()=>!document.querySelector("#mediaEditorImagePreview").hidden);
 const uploadedImageUrl=await panel.locator("#mediaUrl").inputValue();
 await panel.locator("#mediaSave").click();
 await panel.waitForFunction(url=>state.mediaItems?.some(item=>item.url===url),uploadedImageUrl);
 const imageId=await panel.evaluate(url=>state.mediaItems.find(item=>item.url===url)?.id,uploadedImageUrl);
 createdMediaIds.push(imageId);
 await panel.waitForFunction(()=>!document.querySelector("#mediaDialog").open);
 await panel.locator("#mediaSource").selectOption(imageId);
 await panel.locator("#mediaPlayBtn").click();
 await overlay.waitForFunction(()=>!document.querySelector("#imageScene").hidden&&document.querySelector("#mediaImage").naturalWidth>0);
 assert.equal(await overlay.locator("#videoScene").isHidden(),true);
 assert.equal(await panel.locator("#mediaVisibilityToggle").isChecked(),true);
 // Switch with the output already active: stale scenes must never overlap.
 await panel.locator("#mediaSource").selectOption(videoA);
 await overlay.waitForFunction(()=>!document.querySelector("#videoScene").hidden&&document.querySelector("#imageScene").hidden);
 await panel.locator("#mediaSource").selectOption(imageId);
 await overlay.waitForFunction(()=>!document.querySelector("#imageScene").hidden&&document.querySelector("#videoScene").hidden&&document.querySelector("#mediaImage").naturalWidth>0);
 await panel.locator("#mediaPlayBtn").click();
 await overlay.waitForFunction(()=>document.querySelector("#imageScene").hidden);
 await panel.waitForFunction(()=>!document.querySelector("#mediaVisibilityToggle").checked);
 // Image title is a session-scoped lower third and is off by default.
 await panel.locator("#mediaSource").selectOption(imageId);
 await panel.locator("#mediaPlayBtn").click();
 await overlay.waitForFunction(()=>!document.querySelector("#imageScene").hidden);
 assert.equal(await panel.locator("#mediaTitleToggle").isDisabled(),false);
 assert.equal(await panel.locator("#mediaTitleToggle").isChecked(),false);
 await panel.locator("#mediaTitleToggle").locator("..").click();
 await overlay.waitForFunction(()=>!document.querySelector("#mediaTitleLowerThird").hidden);
 assert.equal(await overlay.locator("#mediaTitleLowerThird").getAttribute("data-section"),"neutral");
 assert.equal(await panel.evaluate(()=>state.overlay.video.showTitle),true);
 await panel.locator("#mediaTitleToggle").locator("..").click();
 await panel.waitForFunction(()=>state.overlay.video.showTitle===false);
 await overlay.waitForFunction(()=>document.querySelector("#mediaTitleLowerThird").hidden);
 assert.equal(await panel.evaluate(()=>state.overlay.video.showTitle),false);
 await panel.locator("#mediaPlayBtn").click();
 await panel.waitForFunction(()=>!document.querySelector("#mediaVisibilityToggle").checked);
 // Overview starts in read/announce mode. Deletion is explicit and official
 // media must remain protected from batch removal.
 await panel.locator("#mediaOverview").click();
 await panel.waitForFunction(()=>document.querySelector("#mediaOverviewDialog").open);
 assert((await panel.locator("#mediaOverviewList input[type=checkbox]").count()) > 0);
 assert.equal(await panel.locator("#mediaOverviewList input[type=checkbox]").first().isHidden(),true);
 const groupButton=panel.locator("button.media-overview-group").first();
 if(await groupButton.count()){
   const groupKey=await groupButton.getAttribute("data-media-group");
   assert.equal(await groupButton.getAttribute("aria-expanded"),"true");
   await groupButton.click();
   await panel.waitForFunction(key=>[...document.querySelectorAll(`.media-overview-item[data-media-group="${key}"]`)].every(row=>getComputedStyle(row).display==="none"),groupKey);
   await groupButton.click();
   await panel.waitForFunction(key=>[...document.querySelectorAll(`.media-overview-item[data-media-group="${key}"]`)].some(row=>!row.hidden),groupKey);
 }
 const officialId=await panel.evaluate(()=>state.meeting.mediaLibrary?.find(item=>item.available!==false)?.id || "");
 if(officialId){
   const officialCheckbox=panel.locator(`#mediaOverviewList input[value="${officialId}"]`);
   if(await officialCheckbox.count()) assert.equal(await officialCheckbox.isDisabled(),true);
 }
 const imageRow=panel.locator(".media-overview-item",{has:panel.locator(`input[value="${imageId}"]`)});
 for(let page=0;page<32&&await imageRow.count()===0;page++){
  const nextPage=panel.locator("#mediaOverviewNext");
  if(await nextPage.isDisabled()) break;
  await nextPage.click();
  await panel.waitForTimeout(40);
 }
 assert.equal(await imageRow.count(),1,"A paginação não encontrou a mídia externa criada no teste.");
 await imageRow.locator(".media-overview-show").click();
 await overlay.waitForFunction(()=>!document.querySelector("#imageScene").hidden);
 await imageRow.locator(".media-overview-title-toggle").click();
 await overlay.waitForFunction(()=>!document.querySelector("#mediaTitleLowerThird").hidden);
 assert.equal(await panel.evaluate(()=>state.overlay.video.showTitle),true);
 assert.equal(await panel.locator("#mediaOverviewDialog").evaluate(d=>d.open),true);
 await panel.waitForFunction(()=>document.querySelector(".media-overview-item.is-active .media-overview-show")?.getAttribute("aria-pressed")==="true");
 const overviewTitleState=await panel.evaluate(id=>({
   activeSourceId:state.overlay.video.sourceId,
   activeUrl:state.overlay.video.url,
   mediaType:state.overlay.video.mediaType,
   mode:state.overlay.mode,
   visible:state.overlay.visible,
   item:availableMedia().find(entry=>entry.id===id),
   active:isMediaItemActive(availableMedia().find(entry=>entry.id===id))
 }),imageId);
 assert.equal(overviewTitleState.active,true,`overview image lost active identity: ${JSON.stringify(overviewTitleState)}`);
 await imageRow.locator(".media-overview-title-toggle").click();
 await panel.waitForFunction(()=>state.overlay.video.showTitle===false);
 await overlay.waitForFunction(()=>document.querySelector("#mediaTitleLowerThird").hidden);
 assert.equal(await imageRow.locator(".media-overview-title-toggle").getAttribute("aria-pressed"),"false");
 const videoRow=panel.locator(".media-overview-item",{has:panel.locator(`input[value="${videoB}"]`)});
 await videoRow.dblclick();
 await overlay.waitForFunction(()=>!document.querySelector("#videoScene").hidden);
 assert.equal(await panel.locator("#mediaOverviewDialog").evaluate(d=>d.open),true);
 await panel.locator("#mediaOverviewSelectDelete").click();
 await panel.waitForFunction(()=>[...document.querySelectorAll("#mediaOverviewList input[type=checkbox]")].some(input=>!input.hidden));
 assert.equal(await panel.locator("#mediaOverviewList .media-overview-show").count(),0);
 assert.equal(await panel.locator("#mediaOverviewList .media-overview-title-toggle").count(),0);
 await panel.locator(`#mediaOverviewList input[value="${imageId}"]`).check();
 await panel.locator("#mediaOverviewDelete").click();
 await panel.waitForFunction(()=>document.querySelector("#mediaDeleteConfirm").open);
 await panel.locator("#mediaDeleteConfirmCancel").click();
 assert(await panel.evaluate(id=>state.mediaItems.some(item=>item.id===id),imageId));
 await panel.locator(`#mediaOverviewList input[value="${imageId}"]`).check();
 await panel.locator("#mediaOverviewDelete").click();
 await panel.locator("#mediaDeleteConfirmForm button[type=submit]").click();
 await panel.waitForFunction(id=>!state.mediaItems.some(item=>item.id===id),imageId);
 await panel.waitForFunction(()=>!document.querySelector("#mediaDeleteConfirm").open);
 await panel.locator("#mediaOverviewCancel").click();
 const invalidVideoResponse = await context.request.post(base+"/api/video",{data:{action:"invalid"}});
 assert.equal(invalidVideoResponse.status(),400);
 const invalidVideoBody = await invalidVideoResponse.json();
 assert.equal(invalidVideoBody.code,"invalidVideoCommand");
 // Visible meeting controls must use the dedicated meeting-type endpoint.
 await panel.locator('[data-meeting-mode="midweek"]').click();
 await panel.waitForFunction(()=>state.settings.meetingMode==="midweek" && state.meeting?.type==="midweek" && document.querySelector('[data-meeting-mode="midweek"]')?.getAttribute("aria-pressed")==="true",null,{timeout:90000});
 await panel.locator('[data-meeting-mode="auto"]').click();
 await panel.waitForFunction(()=>state.settings.meetingMode==="auto" && document.querySelector('[data-meeting-mode="auto"]')?.getAttribute("aria-pressed")==="true",null,{timeout:90000});
 await panel.locator('[data-meeting-mode="weekend"]').click();
 await panel.waitForFunction(()=>state.settings.meetingMode==="weekend" && state.meeting?.type==="weekend" && document.querySelector('[data-meeting-mode="weekend"]')?.getAttribute("aria-pressed")==="true",null,{timeout:90000});
 // Switch away and back, proving caches do not collide.
 await panel.locator("#meetingMode").selectOption("midweek");
 await panel.waitForFunction(()=>state.startup.status!=="preparing" && state.meeting?.type==="midweek" && state.meeting.program.some(p=>p.sectionKey==="treasures"),{timeout:90000});
 await panel.locator("#meetingMode").selectOption("weekend");
 await panel.waitForFunction(()=>state.startup.status!=="preparing" && state.meeting?.type==="weekend" && state.meeting.program.some(p=>p.id.endsWith("-study")),{timeout:90000});
 const studyId=await panel.evaluate(()=>state.meeting.program.find(p=>p.id.endsWith("-study")).id);
 await panel.locator("#programSelect").selectOption(studyId);
 await panel.waitForFunction(id=>state.overlay?.selectedPartId===id,studyId);
 await panel.locator("#showProgramPart").click();
 await panel.locator("#programQrToggle").locator("..").click();
 await overlay.waitForFunction(()=>!document.querySelector("#partInlineQr").hidden);
 await panel.locator("#programImageToggle").locator("..").click();
 await overlay.waitForFunction(()=>document.querySelector("#partImage").hidden);
 await panel.locator("#programImageToggle").locator("..").click();
 await overlay.waitForFunction(()=>!document.querySelector("#partImage").hidden && document.querySelector("#partImage").naturalWidth>0);
 await overlay.screenshot({path:path.join(output,"weekend-overlay.png")});
 await panel.setViewportSize({width:390,height:844});
 await panel.locator("#mediaEdit").click();
 await panel.screenshot({path:path.join(output,"media-mobile.png")});
 const fits=await panel.locator("#mediaDialog").evaluate(d=>d.getBoundingClientRect().right<=innerWidth&&d.getBoundingClientRect().left>=0);
 assert(fits,"Mobile editor overflows");
 await panel.locator("#mediaDialogCancel").click();
 for (const [width,height] of [[1280,720],[1920,1080],[3840,2160]]) {
   await overlay.setViewportSize({width,height});
   const viewportFits=await overlay.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.documentElement.scrollHeight<=innerHeight+1);
   assert(viewportFits,`Overlay overflows at ${width}x${height}`);
 }
 const selectedWeek=await panel.evaluate(()=>({year:state.meeting.year,week:state.meeting.week,type:state.meeting.type}));
 await api("/api/settings",{settings:{sourceLanguage:"en"}});
 await panel.waitForFunction(identity=>state.settings.sourceLanguage==="en"&&state.meeting?.language==="en"&&state.meeting.year===identity.year&&state.meeting.week===identity.week&&state.meeting.type===identity.type,selectedWeek,{timeout:90000});
 await api("/api/settings",{settings:{sourceLanguage:"pt"}});
 await panel.waitForFunction(identity=>state.settings.sourceLanguage==="pt"&&state.meeting?.language==="pt"&&state.meeting.year===identity.year&&state.meeting.week===identity.week&&state.meeting.type===identity.type,selectedWeek,{timeout:90000});
 assert.equal(errors.length,0,errors.join("\n"));
 console.log("PASS: video/image upload, persistence, preview, playback, pause, seek, volume, switch source, HTTP range, hide, meeting modes, study image/QR, mobile editor");
 } finally {
   try {
    for (const id of createdMediaIds.filter(Boolean)) await context.request.post(base+"/api/media",{data:{action:"delete",id}});
    await context.request.post(base+"/api/video",{data:{action:"stop"}});
   } catch (cleanupError) { console.error("Test cleanup:", cleanupError.message); }
   if(originalState){
     try{
       await api("/api/settings",{settings:originalState.settings});
       await api("/api/refresh",{year:originalState.meeting.year,week:originalState.meeting.week});
       await panel.waitForFunction(identity=>state.startup?.status==="ready"&&state.meeting?.year===identity.year&&state.meeting?.week===identity.week&&state.meeting?.language===identity.language,originalState.meeting,{timeout:90000});
     }catch(restoreError){ console.error("State restore:",restoreError.message); process.exitCode=1; }
   }
   console.log("Browser errors:",JSON.stringify(errors));
   await browser.close();
   if (!keepArtifacts) fs.rmSync(output,{recursive:true,force:true});
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
