const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
let playwright;
try { playwright = require('playwright'); }
catch { playwright = require(process.env.PLAYWRIGHT_PATH); }
const { chromium } = playwright;

(async () => {
  const browser = await chromium.launch({ executablePath: require("./browser-path.cjs").chromeExecutable(), headless: true });
  const output = fs.mkdtempSync(path.join(os.tmpdir(), 'panel-media-audit-'));
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    const base = process.env.PANEL_TEST_URL || 'http://127.0.0.1:9387';
    await page.goto(base + '/panel.html');
    await page.waitForFunction(() => state?.meeting && typeof renderMediaOverview === 'function');
    const fixture = await page.evaluate(() => JSON.parse(JSON.stringify(state)));
    const image = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#567575"/></svg>');
    fixture.meeting.mediaLibrary = [
      { id: 'audit-song', role: 'song', type: 'video', title: 'Cântico de abertura', sectionKey: 'neutral', url: '/audit.webm', sortOrder: 0 },
      { id: 'audit-official', type: 'image', title: 'Uma descrição longa que precisa permanecer legível no painel e no celular', sectionKey: 'life', sectionTitle: 'Nossa Vida Cristã', url: image, sortOrder: 1 },
      { id: 'audit-song-2', role: 'song', type: 'video', title: 'Cântico de encerramento', sectionKey: 'neutral', url: '/audit-2.webm', sortOrder: 2 },
      { id: 'audit-official-2', type: 'image', title: 'Outra mídia da mesma seção', sectionKey: 'life', sectionTitle: 'Nossa Vida Cristã', url: image + '&second=1', sortOrder: 3 }
    ];
    fixture.meeting.program = [];
    fixture.mediaItems = [
      { id: 'audit-image', type: 'image', title: 'Imagem personalizada', url: image, source: 'manual', sortOrder: 0 },
      ...Array.from({ length: 21 }, (_, index) => ({ id: `audit-extra-${index}`, type: 'image', title: `Imagem extra ${index + 1}`, url: image, source: 'manual', sortOrder: index + 1 }))
    ];
    fixture.overlay.video = { url: '/audit.webm', title: 'Vídeo de auditoria', sessionId: 'audit-session', sourceId: 'audit-song', mediaType: 'video', playing: false, duration: 120, currentTime: 30, volume: 50 };
    fixture.overlay.visible = true;
    fixture.overlay.mode = 'video';
    await page.route('**/api/state*', route => route.fulfill({ json: fixture }));
    await page.route('**/api/video', route => route.fulfill({ json: fixture }));
    await page.evaluate(fixture => {
      clearTimeout(pollTimer);
      localStorage.removeItem(mediaGroupStorageKey());
      renderState(fixture);
      window.auditCommands = [];
      videoAction = async (action, params) => { window.auditCommands.push({ action, params }); return state; };
      mediaOverviewDeleteMode = false;
      renderMediaOverview();
      showDialog(mediaElements.mediaOverviewDialog);
    }, fixture);
    const diagnostics = [];
    const check = (condition, message) => { if (!condition) diagnostics.push(message); };
    check(await page.evaluate(() => {
      const before = state;
      renderState(null);
      return state === before;
    }), 'renderState altera o estado quando recebe null');
    check(await page.evaluate(() => {
      const before = state;
      renderState({});
      return state === before;
    }), 'renderState aceita um estado sem revision');
    await page.route('**/cache/audit-image.png', route => route.fulfill({ contentType: 'image/svg+xml', body: decodeURIComponent(image.split(',')[1]) }));
    check(await page.evaluate(() => document.querySelectorAll('input,select,textarea').length > 0
      && [...document.querySelectorAll('input,select,textarea')].every(control => control.id || control.name)), 'Há controles sem id ou name após renderizar a Visão geral');
    check(await page.evaluate(() => document.querySelectorAll('button.media-overview-group[data-media-group="section:life"]').length === 1), 'A seção Nossa Vida Cristã foi renderizada mais de uma vez');
    await page.evaluate(() => {
      showPlaylistReview({ token: 'audit-playlist', items: [
        { id: 'playlist-image', type: 'image', title: 'Imagem importada', url: '/cache/audit-image.png', available: true, source: 'playlist' },
        { id: 'playlist-video', type: 'video', title: 'Vídeo importado', available: true, source: 'playlist' }
      ] });
    });
    check(await page.evaluate(() => [...document.querySelectorAll('#playlistReviewList input, #playlistReviewList select, #playlistReviewList textarea')].every(control => control.id || control.name)), 'Há controles sem id ou name na revisão da playlist');
    await page.locator('#playlistReviewCancel').click();
    check(await page.evaluate(() => {
      mediaElements.mediaType.value = 'image';
      mediaElements.mediaUrl.value = '/cache/audit-image.png';
      updateMediaEditorPreview();
      return !mediaElements.mediaEditorPreview.hasAttribute('src');
    }), 'Editor tenta carregar uma imagem no elemento de vídeo');
    await page.locator('#miniPlayPause').click({ timeout: 1500 }).catch(() => diagnostics.push('HUD: controle não recebe clique com modal aberto'));
    for (const [width, height] of [[1366, 900], [390, 844], [1280, 720], [1920, 1080], [3840, 2160]]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(100);
      const boxes = await page.locator('#mediaOverviewDialog').evaluate(dialog => {
        const row = dialog.querySelector('.media-overview-item[data-section="life"]');
        const copy = row.querySelector('.media-overview-copy').getBoundingClientRect();
        const thumb = row.querySelector('.media-overview-preview').getBoundingClientRect();
        const box = dialog.getBoundingClientRect();
        const hudTop = document.querySelector('#videoMiniPlayer').getBoundingClientRect().top;
        const liveBottom = document.querySelector('#priorityLiveIndicator').getBoundingClientRect().bottom;
        return { copyWidth: copy.width, thumbWidth: thumb.width, fits: box.left >= 0 && box.right <= innerWidth && box.top >= liveBottom && box.bottom <= hudTop, overflow: row.scrollWidth > row.clientWidth + 1 };
      });
      console.log(`${width}x${height}: ${JSON.stringify(boxes)}`);
      check(boxes.fits && !boxes.overflow, `Layout excede o modal em ${width}x${height}`);
      check(boxes.copyWidth >= (width < 700 ? 130 : 300), `Texto comprimido em ${width}x${height}`);
      if (width === 390 || width === 1366) await page.screenshot({ path: path.join(output, `${width}.png`) });
    }
    await page.setViewportSize({ width: 1366, height: 900 });
    check(await page.locator('#mediaOverviewPagination').isHidden() === false, 'Paginação não aparece quando a biblioteca excede 24 itens');
    check((await page.locator('#mediaOverviewPageLabel').textContent()).includes('1 de 2'), 'Indicador da primeira página incorreto');
    await page.locator('#mediaOverviewNext').click();
    check((await page.locator('#mediaOverviewPageLabel').textContent()).includes('2 de 2'), 'A próxima página não foi ativada');
    await page.locator('#mediaOverviewPrevious').click();
    check((await page.locator('#mediaOverviewPageLabel').textContent()).includes('1 de 2'), 'O botão Voltar/Anterior não retornou à página inicial');
    await page.locator('button.media-overview-group[data-media-group="section:life"]').click();
    check(await page.locator('.media-overview-item[data-section="life"]').evaluateAll(rows => rows.every(row => row.hidden)), 'Grupo recolhido continua visível');
    check(await page.locator('.media-overview-item[data-section="songs"]').evaluateAll(rows => rows.length > 0 && rows.every(row => !row.hidden)), 'Cântico desapareceu com recolhimento');
    await page.locator('#mediaOverviewSelectDelete').click();
    const external = page.locator('.media-overview-item').filter({ has: page.locator('input[value="audit-image"]') });
    await external.locator('input').check();
    await page.evaluate(() => { window.auditCommands = []; });
    await external.locator('strong').dblclick();
    check(await page.evaluate(() => window.auditCommands.length === 0), 'Duplo clique anuncia mídia durante exclusão');
    await page.evaluate(() => renderMediaOverview());
    check(await external.locator('input').isChecked(), 'Atualização perde seleção de exclusão');
    check(await page.locator('.media-overview-show').count() === 0, 'Reprodução disponível durante exclusão');
    await page.locator('#mediaOverviewDelete').click();
    await page.locator('#miniPlayPause').click({ timeout: 1500 });
    await page.locator('#mediaDeleteConfirmCancel').click();
    await page.waitForFunction(() => !document.querySelector('#mediaDeleteConfirm').open);
    await page.locator('#miniPlayPause').click({ timeout: 1500 });
    await page.evaluate(() => { state.settings.panelTheme = 'light'; applySettings(state.settings); });
    const light = await page.locator('#videoMiniPlayer').evaluate(element => getComputedStyle(element).backgroundColor);
    check(light !== 'rgb(33, 38, 38)', 'Barra permanece escura no tema claro');
    await page.screenshot({ path: path.join(output, 'light.png') });
    check(errors.length === 0, errors.join('\n'));
    assert.equal(diagnostics.length, 0, diagnostics.join('\n'));
    console.log('PASS: overview layout, modal HUD interaction, collapse, songs and safe deletion');
  } finally {
    await browser.close();
    if (process.env.PANEL_TEST_KEEP_ARTIFACTS === '1') console.log('Screenshots: ' + output);
    else fs.rmSync(output, { recursive: true, force: true });
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
