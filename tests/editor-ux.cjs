const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');
const base = process.env.PANEL_TEST_URL || 'http://127.0.0.1:9387';
const inspect = process.argv.includes('--inspect');

(async () => {
  const artifacts = fs.mkdtempSync(path.join(os.tmpdir(), 'panel-editor-ux-'));
  const browser = await chromium.launch({ headless: true, executablePath: require("./browser-path.cjs").chromeExecutable() });
  const errors = [];
  try {
    const context = await browser.newContext();
    const current = await (await context.request.get(`${base}/api/state`)).json();
    current.settings.performanceMode = 'full';
    current.settings.performanceOptions = { ...current.settings.performanceOptions, animations: 'full' };
    current.overlay.visible = false;
    current.overlay.video = { ...current.overlay.video, url: '', status: 'stopped' };
    await context.route('**/api/state', route => route.fulfill({ json: current }));
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`${base}/panel.html`);
    await page.waitForFunction(() => state?.meeting && document.querySelector('#loadingLayer').hidden);
    for (const theme of ['light', 'dark']) {
      current.settings.panelTheme = theme;
      await page.evaluate(theme => { state.settings.panelTheme = theme; applySettings(); }, theme);
      for (const [width, height] of [[390, 844], [1280, 720], [1920, 1080], [3840, 2160]]) {
        await page.setViewportSize({ width, height });
        if (process.env.PANEL_TEST_KEEP_ARTIFACTS === '1' && width <= 1280) {
          await page.evaluate(() => window.scrollTo(0, 0));
          await page.screenshot({ path: path.join(artifacts, `${theme}-${width}-panel.png`), fullPage: true });
        }
        for (const id of ['programDialog', 'resourceDialog', 'mediaDialog', 'settingsDialog', 'playlistReviewDialog', 'mediaOverviewDialog', 'confirmDialog', 'mediaDeleteConfirm']) {
          await page.evaluate(id => {
            if (id === 'mediaDialog') openMediaEditor();
            else if (id === 'programDialog') openProgramDialog();
            else if (id === 'resourceDialog') openResourceDialog();
            else if (id === 'settingsDialog') openSettingsDialog();
            else if (id === 'playlistReviewDialog') showPlaylistReview({ items: Array.from({ length: 40 }, (_, i) => ({ title: `Playlist material ${i}`, available: false, warning: 'Arquivo indisponivel para revisao' })) });
            else if (id === 'mediaOverviewDialog') { renderMediaOverview(); showDialog(document.getElementById(id)); }
            else showDialog(document.getElementById(id));
          }, id);
          await page.waitForTimeout(280);
          const geometry = await page.evaluate(id => {
            const dialog = document.getElementById(id), form = dialog.querySelector('form');
            const rect = element => element?.getBoundingClientRect().toJSON();
            const owners = [...form.querySelectorAll('*'), form].filter(e => ['auto', 'scroll'].includes(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 2 && e.getClientRects().length);
            const heading = form.querySelector('.modal-heading');
            const footer = form.querySelector('.settings-modal-footer') || form.querySelector('.modal-actions');
            for (const owner of owners) owner.scrollTop = owner.scrollHeight;
            const body = form.querySelector('.modal-body');
            return { id, dialog: rect(dialog), heading: rect(heading), body: rect(body), footer: rect(footer), owners: owners.map(e => e.id || e.className), horizontal: form.scrollWidth > form.clientWidth + 2, theme: document.body.dataset.panelTheme, headingBackground: heading && getComputedStyle(heading).backgroundColor };
          }, id);
          if (inspect && ['mediaDialog', 'programDialog', 'settingsDialog'].includes(id) && width <= 1280) {
            console.log(JSON.stringify({ theme, width, ...geometry }));
            if (theme === 'dark' && width === 390) await page.screenshot({ path: path.join(artifacts, `${id}-before.png`) });
          }
          if (!inspect) {
            assert.equal(geometry.theme, theme);
            assert(geometry.owners.length <= 1, `${id}: nested scrolling ${geometry.owners}`);
            assert(!geometry.horizontal, `${id} overflows at ${width}`);
            assert(geometry.dialog.top >= -1 && geometry.dialog.bottom <= height + 1, `${id} outside viewport`);
            if (geometry.heading) assert(geometry.heading.top >= geometry.dialog.top - 1, `${id}: heading scrolled away`);
            if (geometry.footer) assert(geometry.footer.bottom <= geometry.dialog.bottom + 1, `${id}: footer is inaccessible`);
            if (geometry.body && geometry.heading) assert(geometry.body.top >= geometry.heading.bottom - 1, `${id}: body leaks behind heading`);
            if (geometry.body && geometry.footer) assert(geometry.body.bottom <= geometry.footer.top + 1, `${id}: body leaks behind footer`);
          }
          if (process.env.PANEL_TEST_KEEP_ARTIFACTS === '1' && ['mediaDialog', 'programDialog', 'settingsDialog'].includes(id) && width <= 1280) await page.screenshot({ path: path.join(artifacts, `${theme}-${width}-${id}.png`) });
          await page.evaluate(id => closeDialog(document.getElementById(id)), id);
          await page.waitForFunction(id => !document.getElementById(id).open, id);
        }
      }
    }
    if (!inspect) await checkFullscreenUx(page, current, artifacts);
    if (!inspect) await checkWeekPickerMobile(page, artifacts);
    if (!inspect) await checkOverviewExpansion(page, artifacts);
    if (!inspect) await checkEditorRecovery(page, current);
    if (!inspect) await checkClickMotion(page);
    assert.deepEqual(errors, []);
    console.log(inspect || process.env.PANEL_TEST_KEEP_ARTIFACTS === '1' ? `Screenshots: ${artifacts}` : 'PASS: editor geometry, themes, upload/save recovery and one scroll owner at mobile, 720p, 1080p and 4K');
  } finally {
    await browser.close();
    if (!inspect && process.env.PANEL_TEST_KEEP_ARTIFACTS !== '1') fs.rmSync(artifacts, { recursive: true, force: true });
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

async function checkFullscreenUx(page, current, artifacts) {
  await page.setViewportSize({ width: 390, height: 844 });
  const media = current.meeting?.mediaLibrary?.find(item => item.type === 'video' && item.available !== false && item.url)
    || current.meeting?.mediaLibrary?.find(item => item.available !== false && item.url)
    || { id: 'fullscreen-test', type: 'image', title: 'Mídia de teste', url: '/favicon.ico' };
  const testVideo = {
    ...(current.overlay?.video || {}),
    ...media,
    mediaType: media.type === 'image' ? 'image' : 'video',
    sessionId: 'fullscreen-ux',
    playing: false,
    status: 'paused'
  };
  const fullscreenState = {
    ...current,
    overlay: { ...current.overlay, visible: true, mode: testVideo.mediaType, video: testVideo }
  };
  // Replace the context fixture with the fullscreen-specific snapshot before
  // installing page routes, so two handlers cannot fulfill the same request.
  await page.context().unroute('**/api/state');
  await page.route('**/api/state', route => route.fulfill({ json: fullscreenState }));
  await page.route('**/api/video/state', route => route.fulfill({ json: {
    revision: Number(current.revision || 0),
    visible: true,
    mode: testVideo.mediaType,
    video: testVideo
  } }));
  await page.evaluate(media => {
    openMediaEditor();
    elements.liveIndicator.classList.add('is-visible');
    elements.liveIndicatorLabel.textContent = 'VIVO';
    state = {
      ...state,
      overlay: {
        ...state.overlay,
        visible: true,
        mode: media.type === 'image' ? 'image' : 'video',
        video: {
          ...(state.overlay?.video || {}),
          ...media,
          mediaType: media.type === 'image' ? 'image' : 'video',
          sessionId: 'fullscreen-ux',
          playing: false,
          status: 'paused'
        }
      }
    };
    videoState = { ...state.overlay.video };
    renderVideoHud();
    openFullscreenModal();
  }, media);
  await page.waitForFunction(() => !document.querySelector('#videoFullscreenModal').hidden);
  await page.waitForTimeout(280);
  const geometry = await page.evaluate(() => {
    const rect = selector => document.querySelector(selector)?.getBoundingClientRect().toJSON();
    const back = rect('#fullscreenBack');
    const live = rect('#priorityLiveIndicator');
    const header = rect('.fullscreen-header');
    const stage = rect('.fullscreen-video-wrap');
    const controls = rect('.fullscreen-controls-bar');
    const overlaps = (a, b) => Boolean(a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top);
    return {
      dialogs: document.querySelectorAll('dialog[open]').length,
      inert: document.querySelector('.app-shell').hasAttribute('inert'),
      fullscreenControls: document.querySelectorAll('.fullscreen-header button').length,
      legacyClose: document.querySelectorAll('#fullscreenClose').length,
      miniHidden: getComputedStyle(document.querySelector('#videoMiniPlayer')).display === 'none',
      liveVisible: getComputedStyle(document.querySelector('#priorityLiveIndicator')).display !== 'none',
      overlap: overlaps(back, live),
      back,
      live,
      header,
      stage,
      controls
    };
  });
  assert.equal(geometry.dialogs, 0, 'fullscreen closes native dialogs first');
  assert.equal(geometry.inert, true, 'background shell is inert while media is expanded');
  assert.equal(geometry.fullscreenControls, 1, 'fullscreen header exposes one minimize action');
  assert.equal(geometry.legacyClose, 0, 'duplicate close action was removed');
  assert.equal(geometry.miniHidden, true, 'mini player does not cover expanded media');
  assert.equal(geometry.liveVisible, true, 'live state remains visible above expanded media');
  assert.equal(geometry.overlap, false, 'live state does not overlap minimize action');
  assert(geometry.stage.top >= geometry.header.bottom - 1, 'media stage starts below its header');
  assert(geometry.stage.bottom <= geometry.controls.top + 1, `media stage ends above controls: ${JSON.stringify(geometry)}`);
  assert(geometry.controls.bottom <= 845, `expanded controls remain in the viewport: ${JSON.stringify(geometry)}`);
  if (process.env.PANEL_TEST_KEEP_ARTIFACTS === '1') await page.screenshot({ path: path.join(artifacts, 'mobile-fullscreen.png') });
  await page.locator('#fullscreenBack').click();
  await page.waitForFunction(() => document.querySelector('#videoFullscreenModal').hidden);
  assert.equal(await page.locator('.app-shell').getAttribute('inert'), null, 'minimize restores panel interaction');
  await page.unroute('**/api/video/state');
  await page.unroute('**/api/state');
}

async function checkWeekPickerMobile(page, artifacts) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    const picker = document.querySelector('.week-picker');
    picker.open = false;
  });
  await page.locator('.week-picker > summary').click();
  await page.waitForFunction(() => document.querySelector('.week-picker').open);
  await page.waitForTimeout(240);
  const geometry = await page.evaluate(() => {
    const summary = document.querySelector('.week-picker > summary').getBoundingClientRect();
    const form = document.querySelector('.week-picker-form').getBoundingClientRect();
    return { summary: summary.toJSON(), form: form.toJSON(), viewport: window.visualViewport?.height || window.innerHeight };
  });
  assert(geometry.form.top >= geometry.summary.bottom + 5, 'week picker opens below its control on mobile');
  assert(geometry.form.bottom <= geometry.viewport + 1, 'week picker remains inside the mobile viewport');
  if (process.env.PANEL_TEST_KEEP_ARTIFACTS === '1') await page.screenshot({ path: path.join(artifacts, 'mobile-week-picker.png') });
  await page.locator('.week-picker > summary').click();
}

async function checkOverviewExpansion(page, artifacts) {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.evaluate(() => openMediaOverview(false));
  await page.waitForFunction(() => document.querySelector('#mediaOverviewDialog').open);
  const trigger = page.locator('#mediaOverviewList [data-media-card-trigger]').first();
  if (await trigger.count()) {
    await trigger.click();
    const card = trigger.locator('xpath=ancestor::article[1]');
    assert.equal(await trigger.getAttribute('aria-expanded'), 'true');
    assert(await card.locator('.media-overview-details').isVisible());
    await page.waitForTimeout(280);
    const geometry = await card.evaluate(element => ({
      width: element.getBoundingClientRect().width,
      scrollWidth: element.scrollWidth,
      rows: element.querySelectorAll('.media-overview-detail-row').length
    }));
    assert(geometry.rows >= 2, 'expanded media presents structured metadata');
    assert(geometry.scrollWidth <= geometry.width + 2, 'expanded media does not overflow horizontally');
    if (process.env.PANEL_TEST_KEEP_ARTIFACTS === '1') {
      await page.screenshot({ path: path.join(artifacts, 'overview-expanded-list.png') });
      await page.locator('#mediaOverviewGridView').click();
      await page.waitForTimeout(280);
      await page.screenshot({ path: path.join(artifacts, 'overview-expanded-grid.png') });
    }
    await trigger.press('Escape');
    await page.waitForFunction(() => !document.querySelector('.media-overview-item.is-expanded'));
  }
  await page.evaluate(() => closeDialog(document.querySelector('#mediaOverviewDialog')));
  await page.waitForFunction(() => !document.querySelector('#mediaOverviewDialog').open);
}

async function checkEditorRecovery(page, current) {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.evaluate(() => {
    window.testUploads = [];
    window.XMLHttpRequest = class {
      constructor() { this.upload = {}; window.testUploads.push(this); }
      open() {}
      setRequestHeader() {}
      send() {}
      abort() { this.aborted = true; this.onabort?.(); this.onloadend?.(); }
    };
    openMediaEditor();
  });
  const file = { name: 'editor-test.png', mimeType: 'image/png', buffer: Buffer.from('editor fixture') };
  await page.locator('#videoFileInput').setInputFiles(file);
  assert(await page.locator('#mediaSave').isDisabled());
  await page.evaluate(() => { closeMediaEditor(); openMediaEditor(); });
  assert(await page.locator('#mediaSave').isEnabled(), 'reopening resets busy state');
  await page.evaluate(() => {
    const upload = testUploads[0];
    if (!upload.aborted) throw Error('Closing must abort upload');
    upload.status = 200; upload.responseText = JSON.stringify({ ok: true, type: 'image', url: '/cache/stale.png' });
    upload.onload(); upload.onloadend();
  });
  assert.equal(await page.locator('#mediaUrl').inputValue(), '', 'late upload cannot overwrite reopened editor');
  for (const failure of ['ontimeout', 'onerror', 'onabort']) {
    await page.locator('#videoFileInput').setInputFiles(file);
    await page.evaluate(failure => { const x = testUploads.at(-1); x[failure](); x.onloadend(); }, failure);
    assert(await page.locator('#mediaSave').isEnabled(), `${failure}: Save recovered`);
    assert(await page.locator('#mediaForm .form-feedback').isVisible());
    await page.locator('#videoFileInput').setInputFiles([]);
  }
  await page.locator('#mediaTitle').fill('Keep my title');
  await page.evaluate(() => document.querySelector('#mediaForm').requestSubmit());
  assert(await page.locator('#mediaForm .form-feedback').isVisible(), 'missing media source explained inline');
  await page.locator('#mediaUrl').fill('https://example.com/media');
  let requests = 0;
  await page.route('**/api/media', async route => {
    requests++;
    await new Promise(resolve => setTimeout(resolve, 180));
    await route.fulfill({ status: 500, json: { ok: false, error: 'Test save failure' } });
  });
  await page.evaluate(() => { const form = document.querySelector('#mediaForm'); form.requestSubmit(); form.requestSubmit(); });
  await page.waitForFunction(() => document.querySelector('#mediaForm').getAttribute('aria-busy') === 'false');
  assert.equal(requests, 1, 'double submit sent once');
  assert(await page.locator('#mediaDialog').isVisible());
  assert.equal(await page.locator('#mediaTitle').inputValue(), 'Keep my title');
  assert(await page.locator('#mediaForm .form-feedback').isVisible());
  await page.unroute('**/api/media');
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route('**/api/media', async route => {
    await gate;
    await route.fulfill({ json: { ok: true, state: { ...current, mediaItems: [{ id: 'test-save', type: 'image', title: 'Previous editor', url: '/cache/test.png' }] } } });
  });
  await page.evaluate(() => document.querySelector('#mediaForm').requestSubmit());
  await page.waitForTimeout(50);
  await page.evaluate(() => { closeMediaEditor(); openMediaEditor(); });
  release();
  await page.waitForTimeout(300);
  assert.equal(await page.locator('#mediaTitle').inputValue(), '', 'old save cannot alter new editor');
  assert(await page.locator('#mediaDialog').isVisible(), 'old save cannot close new editor');
  assert(await page.locator('#mediaSave').isEnabled());
  await page.unroute('**/api/media');
  await page.evaluate(() => closeMediaEditor());
  await page.waitForFunction(() => !document.querySelector('#mediaDialog').open);
  await page.route('**/api/settings', route => route.fulfill({ status: 500, json: { ok: false, error: 'Test settings failure' } }));
  await page.evaluate(() => openResourceDialog());
  await page.locator('#resourceDialogName').fill('Keep this QR');
  await page.locator('#resourceDialogUrl').fill('https://www.jw.org/');
  await page.evaluate(() => document.querySelector('#resourceForm').requestSubmit());
  await page.waitForFunction(() => document.querySelector('#resourceForm').getAttribute('aria-busy') === 'false');
  assert(await page.locator('#resourceDialog').isVisible(), 'failed QR save stays open');
  assert(await page.locator('#resourceForm .form-feedback').isVisible());
  assert.equal(await page.locator('#resourceDialogName').inputValue(), 'Keep this QR');
}

async function checkClickMotion(page) {
  await page.evaluate(() => closeDialog(document.querySelector('#resourceDialog')));
  await page.waitForFunction(() => !document.querySelector('#resourceDialog').open);
  await page.evaluate(() => {
    document.body.dataset.motion = 'full';
    const original = window.PanelMotion.openDialog;
    window.PanelMotion = { ...window.PanelMotion, openDialog(dialog, source) {
      const result = original(dialog, source);
      window.testDialogMotion = { source: source?.id, frames: dialog.querySelector('form').getAnimations().flatMap(animation => animation.effect.getKeyframes()) };
      return result;
    } };
  });
  await page.locator('#mediaAdd').click();
  const motion = await page.evaluate(() => window.testDialogMotion);
  assert.equal(motion.source, 'mediaAdd', 'modal receives the real clicked source');
  assert(motion.frames.some(frame => /scale\((?:0?\.92)\)/.test(frame.transform || '')), `visible source-directed expansion is running: ${JSON.stringify(motion.frames)}`);
  await page.evaluate(() => { closeMediaEditor(); openMediaEditor(); });
  await page.waitForTimeout(350);
  assert(await page.locator('#mediaDialog').isVisible(), 'rapid reversal keeps editor open');
  const clean = await page.locator('#mediaForm').evaluate(form => ({ opacity: getComputedStyle(form).opacity, animations: form.getAnimations().filter(a => a.playState === 'running').length }));
  assert.equal(clean.opacity, '1');
  assert.equal(clean.animations, 0);
  await page.evaluate(() => closeMediaEditor());
}
