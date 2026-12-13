const elements = {
    connectionStatus: document.querySelector("#connectionStatus"),
    connectionLabel: document.querySelector("#connectionLabel"),
    onAirRibbon: document.querySelector("#onAirRibbon"),
    onAirRibbonLabel: document.querySelector("#onAirRibbonLabel"),
    onAirRibbonTitle: document.querySelector("#onAirRibbonTitle"),
    meetingTitle: document.querySelector("#meetingTitle"),
    meetingScripture: document.querySelector("#meetingScripture"),
    meetingPublication: document.querySelector("#meetingPublication"),
    startupStatus: document.querySelector("#startupStatus"),
    startupStatusMessage: document.querySelector("#startupStatusMessage"),
    startupStatusPercent: document.querySelector("#startupStatusPercent"),
    startupProgressBar: document.querySelector("#startupProgressBar"),
    onlineStatusText: document.querySelector("#onlineStatusText"),
    lastOnlineUpdate: document.querySelector("#lastOnlineUpdate"),
    lastOperatorChange: document.querySelector("#lastOperatorChange"),
    lastLocalUpdate: document.querySelector("#lastLocalUpdate"),
    sourceLink: document.querySelector("#sourceLink"),
    lastUpdated: document.querySelector("#lastUpdated"),
    projectNotice: document.querySelector("#projectNotice"),
    themeToggle: document.querySelector("#themeToggle"),
    openSearch: document.querySelector("#openSearch"),
    openSearchRail: document.querySelector("#openSearchRail"),
    liveIndicator: document.querySelector("#liveIndicator"),
    liveIndicatorLabel: document.querySelector("#liveIndicatorLabel"),
    historyCount: document.querySelector("#historyCount"),
    notificationHistoryList: document.querySelector("#notificationHistoryList"),
    weekYear: document.querySelector("#weekYear"),
    weekNumber: document.querySelector("#weekNumber"),
    weekDate: document.querySelector("#weekDate"),
    weekDateResult: document.querySelector("#weekDateResult"),
    weekModeButtons: [...document.querySelectorAll("[data-week-mode]")],
    weekPanes: [...document.querySelectorAll("[data-week-pane]")],
    meetingModeButtons: [...document.querySelectorAll("[data-meeting-mode]")],
    meetingMode: document.querySelector("#meetingMode"),
    chooseWeekendSong: document.querySelector("#chooseWeekendSong"),
    weekendSongSummary: document.querySelector("#weekendSongSummary"),
    weekendSongDialog: document.querySelector("#weekendSongDialog"),
    weekendSongForm: document.querySelector("#weekendSongForm"),
    weekendSongClose: document.querySelector("#weekendSongClose"),
    weekendSongCancel: document.querySelector("#weekendSongCancel"),
    weekendSongClear: document.querySelector("#weekendSongClear"),
    weekendSongSearch: document.querySelector("#weekendSongSearch"),
    weekendSongCurrent: document.querySelector("#weekendSongCurrent"),
    weekendSongList: document.querySelector("#weekendSongList"),
    weekendSongSelection: document.querySelector("#weekendSongSelection"),
    weekendSongSave: document.querySelector("#weekendSongSave"),
    meetingCoverPreview: document.querySelector("#meetingCoverPreview"),
    operationStrip: document.querySelector("#operationStrip"),
    smartNextCue: document.querySelector("#smartNextCue"),
    toggleMultiview: document.querySelector("#toggleMultiview"),
    openPreflight: document.querySelector("#openPreflight"),
    meetingTimeline: document.querySelector("#meetingTimeline"),
    timelineToggle: document.querySelector("#timelineToggle"),
    timelinePanelBody: document.querySelector("#timelinePanelBody"),
    timelineTrack: document.querySelector("#timelineTrack"),
    timelinePacing: document.querySelector("#timelinePacing"),
    timelineStatus: document.querySelector("#timelineStatus"),
    timelineReset: document.querySelector("#timelineReset"),
    timelineNextPart: document.querySelector("#timelineNextPart"),
    waveformMarkers: document.querySelector("#waveformMarkers"),
    multiviewPanel: document.querySelector("#multiviewPanel"),
    multiviewStatus: document.querySelector("#multiviewStatus"),
    multiviewPreviewImage: document.querySelector("#multiviewPreviewImage"),
    multiviewPreviewTitle: document.querySelector("#multiviewPreviewTitle"),
    multiviewPreviewMeta: document.querySelector("#multiviewPreviewMeta"),
    multiviewProgramImage: document.querySelector("#multiviewProgramImage"),
    multiviewProgramTitle: document.querySelector("#multiviewProgramTitle"),
    multiviewProgramMeta: document.querySelector("#multiviewProgramMeta"),
    multiviewHint: document.querySelector("#multiviewHint"),
    multiviewTake: document.querySelector("#multiviewTake"),
    refreshCurrent: document.querySelector("#refreshCurrent"),
    loadWeek: document.querySelector("#loadWeek"),
    visibilityToggle: document.querySelector("#visibilityToggle"),
    visibilityLabel: document.querySelector("#visibilityLabel"),
    showCover: document.querySelector("#showCover"),
    showSelectedPart: document.querySelector("#showSelectedPart"),
    showProgramPart: document.querySelector("#showProgramPart"),
    programVisibilityToggle: document.querySelector("#programVisibilityToggle"),
    programVisibilityLabel: document.querySelector("#programVisibilityLabel"),
    hideOverlay: document.querySelector("#hideOverlay"),
    showTimer: document.querySelector("#showTimer"),
    previousPart: document.querySelector("#previousPart"),
    nextPart: document.querySelector("#nextPart"),
    programSelect: document.querySelector("#programSelect"),
    addProgramPart: document.querySelector("#addProgramPart"),
    editProgramPart: document.querySelector("#editProgramPart"),
    deleteProgramPart: document.querySelector("#deleteProgramPart"),
    programQrControl: document.querySelector("#programQrControl"),
    programQrToggle: document.querySelector("#programQrToggle"),
    programQrLabel: document.querySelector("#programQrLabel"),
    programMediaControls: document.querySelector("#programMediaControls"),
    programImageControl: document.querySelector("#programImageControl"),
    programImageToggle: document.querySelector("#programImageToggle"),
    programImageLabel: document.querySelector("#programImageLabel"),
    programStudyControl: document.querySelector("#programStudyControl"),
    programStudyToggle: document.querySelector("#programStudyToggle"),
    programStudyLabel: document.querySelector("#programStudyLabel"),
    partPreview: document.querySelector("#partPreview"),
    partSection: document.querySelector("#partSection"),
    partTitle: document.querySelector("#partTitle"),
    partDuration: document.querySelector("#partDuration"),
    partDetail: document.querySelector("#partDetail"),
    partPreviewToggle: document.querySelector("#partPreviewToggle"),
    partPreviewDetails: document.querySelector("#partPreviewDetails"),
    onAirPreview: document.querySelector("#onAirPreview"),
    onAirPreviewStage: document.querySelector("#onAirPreviewStage"),
    onAirPreviewLabel: document.querySelector("#onAirPreviewLabel"),
    onAirPreviewTitle: document.querySelector("#onAirPreviewTitle"),
    onAirPreviewMeta: document.querySelector("#onAirPreviewMeta"),
    onAirPreviewText: document.querySelector("#onAirPreviewText"),
    onAirPreviewJump: document.querySelector("#onAirPreviewJump"),
    speakerSlots: [...document.querySelectorAll(".speaker-slot")],
    speakerFields: [...document.querySelectorAll("[data-speaker-field]")],
    slotAirButtons: [...document.querySelectorAll("[data-slot-action]")],
    slotUpdateButtons: [...document.querySelectorAll("[data-slot-update]")],
    speakerBatchOptions: [...document.querySelectorAll("[data-batch-index]")],
    showSelectedSpeakers: document.querySelector("#showSelectedSpeakers"),
    speakersVisibilityToggle: document.querySelector("#speakersVisibilityToggle"),
    speakersVisibilityLabel: document.querySelector("#speakersVisibilityLabel"),
    speakerPositionFields: [...document.querySelectorAll("[data-speaker-position]")],
    speakerSlotCount: document.querySelector("#speakerSlotCount"),
    lowerThirdLongName: document.querySelector("#lowerThirdLongName"),
    slotCountLabel: document.querySelector(".slot-count"),
    speakerHeading: document.querySelector("#speakerHeading"),
    lowerThirdLayout: document.querySelector("#lowerThirdLayout"),
    applySpeakerPosition: document.querySelector("#applySpeakerPosition"),
    applySpeakerPositionToAll: document.querySelector("#applySpeakerPositionToAll"),
    applySpeakerPositionField: document.querySelector("#applySpeakerPositionField"),
    settingsProfileSummary: document.querySelector("#settingsProfileSummary"),
    settingsThemeSummary: document.querySelector("#settingsThemeSummary"),
    settingsGridSummary: document.querySelector("#settingsGridSummary"),
    performanceHint: document.querySelector("#performanceHint"),
    dockSections: document.querySelector("#dockSections"),
    sectionRail: document.querySelector("#sectionRail"),
    sectionRailList: document.querySelector("#sectionRail .section-rail-list"),
    sectionRailMarker: document.querySelector("#sectionRail .section-rail-marker"),
    sectionRailButtons: [...document.querySelectorAll("#sectionRail [data-section-target]")],
    timerDisplayMode: document.querySelector("#timerDisplayMode"),
    timerDuration: document.querySelector("#timerDuration"),
    timerApplyDuration: document.querySelector("#timerApplyDuration"),
    durationField: document.querySelector("#durationField"),
    timerDisplay: document.querySelector("#timerDisplay"),
    timerVisibilityToggle: document.querySelector("#timerVisibilityToggle"),
    timerVisibilityLabel: document.querySelector("#timerVisibilityLabel"),
    timerStart: document.querySelector("#timerStart"),
    timerPause: document.querySelector("#timerPause"),
    timerReset: document.querySelector("#timerReset"),
    timerPresets: document.querySelector("#timerPresets"),
    timerAutoOption: document.querySelector("#timerAutoOption"),
    timerAutoCover: document.querySelector("#timerAutoCover"),
    timerAutoCoverLabel: document.querySelector("#timerAutoCoverLabel"),
    timerModeHelp: document.querySelector("#timerModeHelp"),
    resourceVisibilityToggle: document.querySelector("#resourceVisibilityToggle"),
    resourceVisibilityLabel: document.querySelector("#resourceVisibilityLabel"),
    toastRegion: document.querySelector("#toastRegion"),
    programDialog: document.querySelector("#programDialog"),
    programForm: document.querySelector("#programForm"),
    programDialogTitle: document.querySelector("#programDialogTitle"),
    programEditId: document.querySelector("#programEditId"),
    programSection: document.querySelector("#programSection"),
    programTitle: document.querySelector("#programTitle"),
    programTime: document.querySelector("#programTime"),
    programDetail: document.querySelector("#programDetail"),
    programShowTitle: document.querySelector("#programShowTitle"),
    programShowDuration: document.querySelector("#programShowDuration"),
    programShowDetail: document.querySelector("#programShowDetail"),
    programShowImage: document.querySelector("#programShowImage"),
    programShowQr: document.querySelector("#programShowQr"),
    programShowStudy: document.querySelector("#programShowStudy"),
    editorStudyFields: document.querySelector("#editorStudyFields"),
    programStudyBook: document.querySelector("#programStudyBook"),
    programStudyContext: document.querySelector("#programStudyContext"),
    programStudyTitle: document.querySelector("#programStudyTitle"),
    programImageFile: document.querySelector("#programImageFile"),
    programImageField: document.querySelector("#programImageField"),
    programImageUrlField: document.querySelector("#programImageUrlField"),
    programImageUrl: document.querySelector("#programImageUrl"),
    programQrSource: document.querySelector("#programQrSource"),
    programQrTitle: document.querySelector("#programQrTitle"),
    programQrUrl: document.querySelector("#programQrUrl"),
    programPreviewTitle: document.querySelector("#programPreviewTitle"),
    programPreviewStudy: document.querySelector("#programPreviewStudy"),
    programPreviewMeta: document.querySelector("#programPreviewMeta"),
    programPreviewDetail: document.querySelector("#programPreviewDetail"),
    programPreviewMedia: document.querySelector("#programPreviewMedia"),
    programPreviewImage: document.querySelector("#programPreviewImage"),
    programPreviewQr: document.querySelector("#programPreviewQr"),
    programPreviewQrCard: document.querySelector("#programPreviewQrCard"),
    programPreviewQrTitle: document.querySelector("#programPreviewQrTitle"),
    programPreviewQrUrl: document.querySelector("#programPreviewQrUrl"),
    confirmDialog: document.querySelector("#confirmDialog"),
    confirmTitle: document.querySelector("#confirmTitle"),
    confirmMessage: document.querySelector("#confirmMessage"),
    confirmAction: document.querySelector("#confirmAction"),
    openSettings: document.querySelector("#openSettings"),
    openSettingsPanel: document.querySelector("#openSettingsPanel"),
    settingsDialog: document.querySelector("#settingsDialog"),
    settingsForm: document.querySelector("#settingsForm"),
    closeSettings: document.querySelector("#closeSettings"),
    cancelSettings: document.querySelector("#cancelSettings"),
    finishSettings: document.querySelector("#finishSettings"),
    quickPerformanceMode: document.querySelector("#quickPerformanceMode"),
    quickPanelScale: document.querySelector("#quickPanelScale"),
    quickOverlayScale: document.querySelector("#quickOverlayScale"),
    quickPanelTheme: document.querySelector("#quickPanelTheme"),
    quickCacheWeeks: document.querySelector("#quickCacheWeeks"),
    videoQuality: document.querySelector("#videoQuality"),
    outputResolution: document.querySelector("#outputResolution"),
    panelVideoEngine: document.querySelector("#panelVideoEngine"),
    overlayVideoEngine: document.querySelector("#overlayVideoEngine"),
    sourceLanguage: document.querySelector("#sourceLanguage"),
    officialFirst: document.querySelector("#officialFirst"),
    allowPlaylist: document.querySelector("#allowPlaylist"),
    jwLibraryMode: document.querySelector("#jwLibraryMode"),
    cacheRevalidateHours: document.querySelector("#cacheRevalidateHours"),
    jwLibraryStatus: document.querySelector("#jwLibraryStatus"),
    wolCatalogMode: document.querySelector("#wolCatalogMode"),
    wolCatalogRefreshDays: document.querySelector("#wolCatalogRefreshDays"),
    wolCatalogStatus: document.querySelector("#wolCatalogStatus"),
    refreshWolCatalog: document.querySelector("#refreshWolCatalog"),
    quickAutoCoverDelay: document.querySelector("#quickAutoCoverDelay"),
    performanceCustom: document.querySelector("#performanceCustom"),
    performanceAnimations: document.querySelector("#performanceAnimations"),
    performanceOnlineFonts: document.querySelector("#performanceOnlineFonts"),
    performanceFastUpdates: document.querySelector("#performanceFastUpdates"),
    nextCueBehavior: document.querySelector("#nextCueBehavior"),
    timelineEnabled: document.querySelector("#timelineEnabled"),
    timelineAutomatic: document.querySelector("#timelineAutomatic"),
    timelineOpeningSeconds: document.querySelector("#timelineOpeningSeconds"),
    timelineAutoPrepare: document.querySelector("#timelineAutoPrepare"),
    timelineAutoStartOnHide: document.querySelector("#timelineAutoStartOnHide"),
    mediaDownloadEnabled: document.querySelector("#mediaDownloadEnabled"),
    mediaDownloadToast: document.querySelector("#mediaDownloadToast"),
    mediaDownloadTitle: document.querySelector("#mediaDownloadTitle"),
    mediaDownloadPercent: document.querySelector("#mediaDownloadPercent"),
    mediaDownloadBar: document.querySelector("#mediaDownloadBar"),
    mediaDownloadMeta: document.querySelector("#mediaDownloadMeta"),
    timelineSongCompletePercent: document.querySelector("#timelineSongCompletePercent"),
    timelinePrepareLeadSeconds: document.querySelector("#timelinePrepareLeadSeconds"),
    timelinePrepareAfterHideSeconds: document.querySelector("#timelinePrepareAfterHideSeconds"),
    timelineUnknownPolicy: document.querySelector("#timelineUnknownPolicy"),
    timelinePacingToleranceSeconds: document.querySelector("#timelinePacingToleranceSeconds"),
    timelinePacingWarningSeconds: document.querySelector("#timelinePacingWarningSeconds"),
    multiviewEnabled: document.querySelector("#multiviewEnabled"),
    preflightEnabled: document.querySelector("#preflightEnabled"),
    touchGestures: document.querySelector("#touchGestures"),
    touchLongPressMs: document.querySelector("#touchLongPressMs"),
    touchSwipeThreshold: document.querySelector("#touchSwipeThreshold"),
    waveformMarkersSetting: document.querySelector("#waveformMarkersSetting"),
    qrPanelEnabled: document.querySelector("#qrPanelEnabled"),
    qrSelectionMode: document.querySelector("#qrSelectionMode"),
    qrDisplayMode: document.querySelector("#qrDisplayMode"),
    qrInPartEnabled: document.querySelector("#qrInPartEnabled"),
    studyMaterialRotationMode: document.querySelector("#studyMaterialRotationMode"),
    studyMaterialRotationSeconds: document.querySelector("#studyMaterialRotationSeconds"),
    qrPartList: document.querySelector("#qrPartList"),
    partVisualList: document.querySelector("#partVisualList"),
    sectionVisibilityFields: [...document.querySelectorAll("[data-section-visibility]")],
    settingsMetrics: document.querySelector("#settingsMetrics"),
    graphAnimations: document.querySelector("#graphAnimations"),
    graphFonts: document.querySelector("#graphFonts"),
    graphUpdates: document.querySelector("#graphUpdates"),
    resourceSource: document.querySelector("#resourceSource"),
    resourceTitle: document.querySelector("#resourceTitle"),
    resourceUrl: document.querySelector("#resourceUrl"),
    showResource: document.querySelector("#showResource"),
    resourcePrevious: document.querySelector("#resourcePrevious"),
    resourceNext: document.querySelector("#resourceNext"),
    resourceAdd: document.querySelector("#resourceAdd"),
    resourceEdit: document.querySelector("#resourceEdit"),
    resourceDelete: document.querySelector("#resourceDelete"),
    resourceDialog: document.querySelector("#resourceDialog"),
    resourceForm: document.querySelector("#resourceForm"),
    resourceDialogTitle: document.querySelector("#resourceDialogTitle"),
    resourceEditId: document.querySelector("#resourceEditId"),
    resourceDialogLabel: document.querySelector("#resourceDialogLabel"),
    resourceDialogName: document.querySelector("#resourceDialogName"),
    resourceDialogSubtitle: document.querySelector("#resourceDialogSubtitle"),
    resourceDialogUrl: document.querySelector("#resourceDialogUrl"),
    resourceDialogCaption: document.querySelector("#resourceDialogCaption"),
    quickSpeakerSlotCount: document.querySelector("#quickSpeakerSlotCount"),
    quickLowerThirdLayout: document.querySelector("#quickLowerThirdLayout"),
    quickLowerThirdLongName: document.querySelector("#quickLowerThirdLongName"),
    quickSpeakerPositions: document.querySelector("#quickSpeakerPositions"),
    quickSpeakerPositionFields: [...document.querySelectorAll("[data-quick-speaker-position]")],
    gridColumns: document.querySelector("#gridColumns"),
    liveIndicatorStyle: document.querySelector("#liveIndicatorStyle"),
    liveIndicatorPosition: document.querySelector("#liveIndicatorPosition"),
    sectionSizeFields: [...document.querySelectorAll("[data-section-size]")],
    sectionHeightFields: [...document.querySelectorAll("[data-section-height]")],
    settingsNavButtons: [...document.querySelectorAll("[data-settings-page]")],
    settingsPages: [...document.querySelectorAll("[data-settings-panel]")],
    settingsDraftStatus: document.querySelector("#settingsDraftStatus"),
    shortcutList: document.querySelector("#shortcutList"),
    addShortcut: document.querySelector("#addShortcut"),
    resetShortcuts: document.querySelector("#resetShortcuts"),
    resetLayout: document.querySelector("#resetLayout"),
    resetAllSettings: document.querySelector("#resetAllSettings"),
    loadingLayer: document.querySelector("#loadingLayer"),
    loadingTitle: document.querySelector("#loadingTitle"),
    loadingMessage: document.querySelector("#loadingMessage"),
    loadingProgressBar: document.querySelector("#loadingProgressBar"),
    commandPaletteDialog: document.querySelector("#commandPaletteDialog"),
    commandPaletteForm: document.querySelector("#commandPaletteForm"),
    commandPaletteClose: document.querySelector("#commandPaletteClose"),
    commandPaletteCancel: document.querySelector("#commandPaletteCancel"),
    commandPaletteInput: document.querySelector("#commandPaletteInput"),
    commandPaletteResults: document.querySelector("#commandPaletteResults"),
    commandPaletteEmpty: document.querySelector("#commandPaletteEmpty"),
    preflightDialog: document.querySelector("#preflightDialog"),
    preflightForm: document.querySelector("#preflightForm"),
    preflightClose: document.querySelector("#preflightClose"),
    preflightCancel: document.querySelector("#preflightCancel"),
    preflightRefresh: document.querySelector("#preflightRefresh"),
    preflightList: document.querySelector("#preflightList"),
    preflightSummary: document.querySelector("#preflightSummary"),
    preflightCheckedAt: document.querySelector("#preflightCheckedAt"),
    mediaVisibilityToggle: document.querySelector("#mediaVisibilityToggle"),
    mediaVisibilityLabel: document.querySelector("#mediaVisibilityLabel")
};

const priorityElements = {
    hud: document.querySelector("#priorityHud"),
    live: document.querySelector("#priorityLiveIndicator"),
    liveLabel: document.querySelector("#priorityLiveIndicatorLabel")
};
let overviewActiveIdentity = "";
const openDialogStack = [];
const dialogCloseTimers = new WeakMap();
const dialogTransitionTokens = new WeakMap();
let priorityResizeObserver = null;

function syncPriorityHud() {
    const live = Boolean(elements.liveIndicator?.classList.contains("is-visible"));
    const fullscreenElement = document.getElementById("videoFullscreenModal");
    const fullscreen = Boolean(fullscreenElement && !fullscreenElement.hidden);
    const modalOpen = Boolean(document.querySelector("dialog[open]"));
    const mirror = live && (modalOpen || fullscreen);
    if (priorityElements.live) {
        priorityElements.live.hidden = !mirror;
        priorityElements.live.setAttribute("aria-hidden", String(!mirror));
        priorityElements.live.setAttribute("aria-label", elements.liveIndicator?.getAttribute("aria-label") || "");
        priorityElements.live.classList.toggle("is-visible", mirror);
    }
    if (priorityElements.liveLabel) priorityElements.liveLabel.textContent = elements.liveIndicatorLabel?.textContent || uiText("live", "VIVO");
    const liveSpace = mirror ? Math.ceil(priorityElements.live?.getBoundingClientRect().height || 0) + 28 : 0;
    const liveAtBottom = document.body.dataset.liveIndicatorPosition?.startsWith("bottom");
    document.documentElement.style.setProperty("--live-hud-top", `${liveAtBottom ? 0 : liveSpace}px`);
    document.documentElement.style.setProperty("--live-hud-bottom", `${liveAtBottom ? liveSpace : 0}px`);
}

function setupPriorityHud() {
    const hud = priorityElements.hud;
    if (!hud) return;
    try {
        if (typeof hud.showPopover === "function" && !hud.matches(":popover-open")) hud.showPopover();
        else hud.hidden = false;
    }
    catch (_) { hud.hidden = false; }
    const mini = document.getElementById("videoMiniPlayer");
    if (mini && !priorityResizeObserver) {
        priorityResizeObserver = new ResizeObserver(() => {
            document.documentElement.style.setProperty("--media-hud-height", `${mini.hidden ? 0 : Math.ceil(mini.getBoundingClientRect().height)}px`);
        });
        priorityResizeObserver.observe(mini);
    }
    syncPriorityHud();
}

function bringPriorityHudToFront() {
    const hud = priorityElements.hud;
    if (!hud) return;
    if (typeof hud.hidePopover === "function" && hud.matches(":popover-open")) hud.hidePopover();
    // Popovers escape stacking, but only modal descendants escape native inertness.
    const host = openDialogStack.filter(dialog => dialog.open).at(-1) || document.body;
    if (hud.parentElement !== host) host.append(hud);
    requestAnimationFrame(() => {
        try {
            if (typeof hud.showPopover === "function") hud.showPopover();
            else hud.hidden = false;
        }
        catch (_) { hud.hidden = false; }
        syncPriorityHud();
    });
}

function uiText(key, fallback = "") {
    return window.PanelI18n?.t(key, fallback) || fallback;
}

function uiTextFormat(key, fallback = "", values = {}) {
    return window.PanelI18n?.format?.(key, fallback, values)
        || Object.entries(values || {}).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, String(value)), fallback);
}

function interfaceLocale() {
    return window.PanelI18n?.locale() || document.documentElement.lang || "pt-BR";
}

function controlToken(value, fallback = "field") {
    const token = String(value || "").trim().replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "");
    return token || fallback;
}

function isStateObject(value) {
    return Boolean(value && typeof value === "object" && !Array.isArray(value)
        && Object.prototype.hasOwnProperty.call(value, "revision")
        && Number.isFinite(Number(value.revision)));
}

function ensureFormControlMetadata() {
    const groups = [
        ["[data-speaker-position]", "speaker-position", "speakerPosition"],
        ["[data-section-visibility]", "section-visibility", "sectionVisibility"],
        ["[data-section-size]", "section-size", "sectionSize"],
        ["[data-section-height]", "section-height", "sectionHeight"],
        ["[data-quick-speaker-position]", "quick-speaker-position", "quickSpeakerPosition"]
    ];
    groups.forEach(([selector, idPrefix, name]) => {
        document.querySelectorAll(selector).forEach((control, index) => {
            const value = Object.values(control.dataset).find(Boolean) || String(index);
            if (!control.id) control.id = `${idPrefix}-${controlToken(value, String(index))}`;
            if (!control.name) control.name = name;
        });
    });
}

function localizeLoadingMessage(message) {
    const raw = String(message || "");
    if (interfaceLocale() !== "en-US") return raw;
    const patterns = [
        [/^Iniciando a atualização da semana (\d+\/\d+)\.\.\.$/i, "Starting the update for week $1..."],
        [/^Consultando a página da semana (\d+\/\d+)\.\.\.$/i, "Checking the page for week $1..."],
        [/^Localizando a programação oficial\.\.\.$/i, "Finding the official program..."],
        [/^Lendo partes, durações e referências\.\.\.$/i, "Reading parts, durations and references..."],
        [/^Preparando a parte (\d+) da programação\.\.\.$/i, "Preparing program part $1..."],
        [/^Preparando os dados oficiais\.?$/i, "Preparing official data."],
        [/^Consultando os dados e preparando as imagens para o painel\.?$/i, "Fetching data and preparing panel images."],
        [/^Organizando o painel e salvando suas preferências\.?$/i, "Organizing the panel and saving your preferences."]
    ];
    for (const [pattern, replacement] of patterns) {
        if (pattern.test(raw)) return raw.replace(pattern, replacement);
    }
    return window.PanelI18n?.translateValue(raw) || raw;
}

function localizeSourceDiagnostic(message) {
    const raw = String(message || "");
    if (!raw) return raw;
    const translated = window.PanelI18n?.translateValue(raw);
    if (translated && translated !== raw) return translated;
    if (interfaceLocale() !== "en-US") return raw;
    const incompatible = raw.match(/^A fonte retornou uma reunião incompatível com (\d+)\/(\d+) no idioma ([^.]+)\. Os dados válidos foram preservados\.$/i);
    if (incompatible) return uiTextFormat("sourceIncompatible", "The source returned an incompatible meeting for {week}/{year} in language {language}. Valid data was preserved.", { week: incompatible[1], year: incompatible[2], language: incompatible[3] });
    if (/^Cache local será consultado apenas como fallback\.$/i.test(raw)) return uiText("jwLibraryFallback", "Local cache will only be consulted as a fallback.");
    if (/^Cache local detectado, mas desativado por configuração\.$/i.test(raw)) return uiText("jwLibraryDisabled", "Local cache detected but disabled by configuration.");
    return raw;
}

let state = null;
let pollTimer = null;
let clockTimer = null;
let lastKnownRevision = -1;
let weekPickerMode = "number";
let reorderState = null;
let sectionResizeState = null;
let dockLayoutFrame = null;
let dockLayoutInitialized = false;
let dockResizeObserver = null;
let sectionRailResizeObserver = null;
let sectionNavigationFrame = null;
let reorderAutoScrollFrame = null;
let loadingShowTimer = null;
let loadingHideTimer = null;
let loadingVisibleAt = 0;
let loadingOperation = 0;
let videoStateEtag = "";
let renderedPartId = "";
let programPreviewTimer = 0;
let shortcutSignature = "";
let programSignature = "";
let pendingDeleteId = "";
let pendingSettingsReset = "";
let pendingResourceDeleteId = "";
let settingsDraft = null;
let settingsDraftDirty = false;
let sourceLanguages = [];
let overlaySaveQueue = Promise.resolve();
let overlayWritesPending = 0;
let timerActionQueue = Promise.resolve();
let settingsSaveQueue = Promise.resolve();
let weekendSongCatalog = [];
let weekendSongCatalogStatus = "idle";
let weekendSongSelectedNumber = 0;
let outputActionQueue = Promise.resolve();
let operationActionQueue = Promise.resolve();
const textSaveTimers = [null, null, null, null];
const speakerDraftDirty = new Set();
let speakerBatchSelection = new Set();
let notificationHistory = [];
let notificationSignature = "";
const toastTimers = new WeakMap();
let presentationInViewport = true;
let presentationObserver = null;
let multiviewOpen = false;
let timelineClockTimer = 0;
let commandPaletteResults = [];
let commandPaletteIndex = -1;
let commandPaletteSearchTimer = 0;
let commandPaletteIndexCache = { key: "", entries: [] };
let multiviewTransitionToken = 0;
let preflightRequest = null;
let touchGestureBindings = [];
let timelineCollapseToken = 0;
let timelineCollapseInitialized = false;
let pendingVolumeValue = null;
let pendingVolumeTimer = 0;

window.PanelI18n?.onChange(() => {
    if (state) renderState(state);
});

const defaultShortcuts = () => [
    { id: "cover", action: "cover", key: "C" },
    { id: "part", action: "part", key: "P" },
    { id: "previous-part", action: "previousPart", key: "ArrowLeft" },
    { id: "next-part", action: "nextPart", key: "ArrowRight" },
    { id: "timer", action: "timer", key: "T" },
    { id: "timer-play", action: "timerPlayPause", key: "Space" },
    { id: "speaker-1", action: "speaker1", key: "1" },
    { id: "speaker-2", action: "speaker2", key: "2" },
    { id: "speaker-3", action: "speaker3", key: "3" },
    { id: "speaker-4", action: "speaker4", key: "4" },
    { id: "hide", action: "hide", key: "Escape" },
    { id: "next-cue", action: "nextCue", key: "Enter" },
    { id: "open-search", action: "openSearch", key: "Ctrl+K" },
    { id: "timeline-reset", action: "timelineReset", key: "Ctrl+Alt+R" },
    { id: "open-preflight", action: "openPreflight", key: "Ctrl+Alt+P" },
    { id: "toggle-multiview", action: "toggleMultiview", key: "Ctrl+Alt+M" },
    { id: "media-play-pause", action: "mediaPlayPause", key: "" },
    { id: "media-rewind-10", action: "mediaRewind10", key: "" },
    { id: "media-forward-15", action: "mediaForward15", key: "" },
    { id: "media-stop", action: "mediaStop", key: "" },
    { id: "media-title", action: "mediaTitle", key: "" }
];

function cloneValue(value) {
    return typeof structuredClone === "function" ? structuredClone(value) : JSON.parse(JSON.stringify(value));
}

function defaultPanelSettings() {
    return {
        meetingMode: "auto",
        panelScale: "normal",
        overlayScale: "normal",
        sectionOrder: ["presentation", "program", "timer", "media", "resource", "speakers", "settings"],
        lowerThirdLayout: "split",
        speakerPositions: ["left", "center", "right", "right"],
        speakerSlotCount: 2,
        lowerThirdLongName: "shrink",
        panelTheme: "dark",
        cacheWeeks: 3,
        videoQuality: "1080p",
        outputResolution: "auto",
        panelVideoEngine: "plyr",
        overlayVideoEngine: "plyr",
        sourceLanguage: "pt",
        sourceOptions: { officialFirst: true, allowPlaylist: true, jwLibraryMode: "off", cacheRevalidateHours: 72, wolCatalogMode: "suggest", wolCatalogRefreshDays: 7 },
        autoCoverDelaySeconds: 5,
        gridColumns: 3,
        liveIndicatorStyle: "dot",
        liveIndicatorPosition: "top-right",
        performanceOptions: { animations: "full", onlineFonts: true, fastUpdates: true },
        nextCueBehavior: "preview",
        timelineEnabled: true,
        timelineAutomatic: true,
        timelineOpeningSeconds: 300,
        timelineAutoPrepare: true,
        timelineAutoStartOnHide: true,
        mediaDownloadEnabled: true,
        timelineSongCompletePercent: 90,
        timelinePrepareLeadSeconds: 15,
        timelinePrepareAfterHideSeconds: 300,
        timelineUnknownPolicy: "exclude",
        timelinePacingToleranceSeconds: 30,
        timelinePacingWarningSeconds: 120,
        multiviewEnabled: true,
        preflightEnabled: true,
        touchGestures: false,
        touchLongPressMs: 1000,
        touchSwipeThreshold: 72,
        waveformMarkers: "auto",
        qrPanelEnabled: false,
        qrSelectionMode: "all",
        qrDisplayMode: "detailed",
        qrInPartEnabled: true,
        studyMaterialRotationMode: "manual",
        studyMaterialRotationSeconds: 5,
        partQrIds: [],
        partImageHiddenIds: [],
        partStudyDetailsIds: [],
        qrCustomItems: [],
        qrPartIds: [],
        sectionVisibility: { presentation: true, timer: true, program: true, media: true, resource: true, speakers: true, settings: true },
        sectionLayout: { presentation: "1", timer: "1", program: "1", media: "1", resource: "1", speakers: "2", settings: "1" },
        sectionHeight: { presentation: "auto", timer: "auto", program: "auto", media: "auto", resource: "auto", speakers: "auto", settings: "auto" },
        shortcuts: defaultShortcuts()
    };
}

const formButtonLabels = new WeakMap();
const editorFormSessions = new WeakMap();
function resetEditorForm(form) {
    editorFormSessions.set(form, (editorFormSessions.get(form) || 0) + 1);
    setFormBusy(form, false);
    setFormFeedback(form);
}
function setFormBusy(form, busy) {
    const wasBusy = form.getAttribute("aria-busy") === "true";
    form.setAttribute("aria-busy", String(busy));
    for (const button of form.querySelectorAll('button[type="submit"]')) {
        if (!wasBusy || !formButtonLabels.has(button)) formButtonLabels.set(button, button.textContent);
        button.disabled = busy;
        button.textContent = busy ? uiText("savingForm", "Salvando...") : formButtonLabels.get(button);
    }
}

function setFormFeedback(form, message = "", tone = "error") {
    let feedback = form.querySelector(".form-feedback");
    if (!feedback && message) {
        feedback = document.createElement("p");
        feedback.className = "form-feedback";
        feedback.id = `${form.id}-feedback`;
        feedback.setAttribute("role", "status");
        form.setAttribute("aria-describedby", feedback.id);
        (form.querySelector(".modal-body") || form).append(feedback);
    }
    if (!feedback) return;
    feedback.textContent = message;
    feedback.dataset.tone = tone;
    feedback.hidden = !message;
    if (message) feedback.scrollIntoView({ block: "nearest" });
}

function showDialog(dialog, source = document.activeElement) {
    if (!dialog) return;
    const pageScroll = { x: window.scrollX, y: window.scrollY };
    const restorePageScroll = () => window.scrollTo(pageScroll.x, pageScroll.y);
    const pendingClose = dialogCloseTimers.get(dialog);
    if (pendingClose) window.clearTimeout(pendingClose);
    dialogCloseTimers.delete(dialog);
    dialogTransitionTokens.set(dialog, (dialogTransitionTokens.get(dialog) || 0) + 1);
    window.PanelMotion?.cancel(dialog);
    if (!dialog.open) dialog.showModal();
    restorePageScroll();
    dialog.classList.remove("is-closing");
    dialog.classList.add("is-open");
    if (!openDialogStack.includes(dialog)) openDialogStack.push(dialog);
    bringPriorityHudToFront();
    window.PanelMotion?.openDialog(dialog, source);
    window.requestAnimationFrame(restorePageScroll);
}

function closeDialog(dialog) {
    if (!dialog?.open || dialog.classList.contains("is-closing")) return;
    const token = (dialogTransitionTokens.get(dialog) || 0) + 1;
    dialogTransitionTokens.set(dialog, token);
    const pendingClose = dialogCloseTimers.get(dialog);
    if (pendingClose) window.clearTimeout(pendingClose);
    const motionDuration = window.PanelMotion?.closeDialog(dialog) || 0;
    dialog.classList.add("is-closing");
    dialog.classList.remove("is-open");
    const reduced = document.body?.dataset.motion === "reduced"
        || document.body?.dataset.motion === "off"
        || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const closeDelay = motionDuration || (reduced ? 0 : Math.round((window.PanelMotion?.policy?.dialogExit || 0.18) * 1000));
    const timer = window.setTimeout(() => {
        if (dialogTransitionTokens.get(dialog) !== token || !dialog.classList.contains("is-closing")) return;
        dialog.close();
        dialog.classList.remove("is-closing");
        dialogCloseTimers.delete(dialog);
        syncPriorityHud();
    }, closeDelay);
    dialogCloseTimers.set(dialog, timer);
}

function closeDialogsForFullscreen() {
    settingsDraft = null;
    settingsDraftDirty = false;
    for (const dialog of document.querySelectorAll("dialog[open]")) {
        const pendingClose = dialogCloseTimers.get(dialog);
        if (pendingClose) window.clearTimeout(pendingClose);
        dialogCloseTimers.delete(dialog);
        dialogTransitionTokens.set(dialog, (dialogTransitionTokens.get(dialog) || 0) + 1);
        window.PanelMotion?.cancel(dialog);
        dialog.classList.remove("is-open", "is-closing");
        dialog.close();
    }
    for (const disclosure of document.querySelectorAll("details[open]")) disclosure.open = false;
}

function showLoading(title, message) {
    const operation = ++loadingOperation;
    window.clearTimeout(loadingShowTimer);
    window.clearTimeout(loadingHideTimer);
    elements.loadingTitle.textContent = window.PanelI18n?.translateValue(title) || title;
    elements.loadingMessage.textContent = localizeLoadingMessage(message);
    delete elements.loadingLayer.dataset.status;
    elements.loadingProgressBar.style.setProperty("--loading-level", "0%");
    elements.loadingLayer.hidden = false;
    loadingVisibleAt = performance.now();
    requestAnimationFrame(() => {
        if (operation === loadingOperation) {
            elements.loadingLayer.classList.add("is-visible");
        }
    });
    return operation;
}

function updateLoadingProgress(progress, message = "") {
    const safeProgress = Math.max(0, Math.min(100, Number(progress) || 0));
    elements.loadingProgressBar.style.setProperty("--loading-level", `${safeProgress}%`);
    if (message) elements.loadingMessage.textContent = localizeLoadingMessage(message);
}

function hideLoading(operation) {
    if (operation && operation !== loadingOperation) return;
    window.clearTimeout(loadingShowTimer);
    window.clearTimeout(loadingHideTimer);
    const elapsed = loadingVisibleAt ? performance.now() - loadingVisibleAt : 800;
    const delay = elements.loadingLayer.hidden ? 0 : Math.max(0, 800 - elapsed);
    elements.loadingProgressBar.style.setProperty("--loading-level", "100%");
    loadingHideTimer = window.setTimeout(() => {
        if (operation && operation !== loadingOperation) return;
        elements.loadingLayer.classList.remove("is-visible");
        window.setTimeout(() => {
            if (!elements.loadingLayer.classList.contains("is-visible")) {
                elements.loadingLayer.hidden = true;
                loadingVisibleAt = 0;
            }
        }, 180);
    }, delay);
}

function showLoadingError(operation, error) {
    if (operation && operation !== loadingOperation) return;
    window.clearTimeout(loadingShowTimer);
    window.clearTimeout(loadingHideTimer);
    elements.loadingLayer.dataset.status = "error";
    elements.loadingTitle.textContent = uiText("operationFailed", "Falha na operação.");
    elements.loadingMessage.textContent = error?.message || uiText("operationFailed", "Falha na operação.");
    elements.loadingProgressBar.style.setProperty("--loading-level", "100%");
    elements.loadingLayer.hidden = false;
    elements.loadingLayer.classList.add("is-visible");
    const elapsed = loadingVisibleAt ? performance.now() - loadingVisibleAt : 0;
    loadingHideTimer = window.setTimeout(() => hideLoading(operation), Math.max(2200 - elapsed, 0));
}

function friendlyError(error, fallback = uiText("unableAction", "Não foi possível concluir a ação.")) {
    const raw = String(error?.message || error || "").trim();
    if (!raw) return fallback;
    if (error?.code) return uiTextFormat(error.code, raw, error.params || {});
    if (/formatar uma cadeia|índice \(baseado em zero\)|lista de argumentos/i.test(raw)) {
        return uiText("weekReadFailed", "Não foi possível ler essa semana. Tente atualizar novamente.");
    }
    if (/failed to fetch|networkerror|servidor indisponível/i.test(raw)) {
        return uiText("serverUnavailable", "Servidor local indisponível. Abra o painel novamente.");
    }
    if (interfaceLocale() === "en-US" && /[À-ÿ]|não|erro|fonte|semana|servidor/i.test(raw)) {
        return uiText("serverRequestFailed", "O servidor não conseguiu concluir a solicitação.");
    }
    return window.PanelI18n?.translateValue(raw) || (raw.length > 150 ? `${raw.slice(0, 147)}...` : raw);
}

function setConnection(status, label) {
    elements.connectionStatus.classList.toggle("is-online", status === "online");
    elements.connectionStatus.classList.toggle("is-error", status === "error");
    elements.connectionLabel.textContent = status === "error" ? uiText("operationFailed", "Falha na operação") : label;
}

function renderNotificationHistory(entries = notificationHistory) {
    const merged = new Map();
    for (const entry of [...notificationHistory, ...(Array.isArray(entries) ? entries : [])]) {
        if (entry?.id) merged.set(entry.id, entry);
    }
    const normalized = [...merged.values()].slice(-100);
    const signature = JSON.stringify([interfaceLocale(), normalized.map((entry) => [entry.id, entry.timestamp, entry.message, entry.code, entry.params, entry.tone])]);
    if (signature === notificationSignature) return;
    notificationSignature = signature;
    notificationHistory = normalized;
    elements.notificationHistoryList.replaceChildren();
    if (!normalized.length) {
        const empty = document.createElement("p");
        empty.className = "notification-history-empty";
        empty.textContent = uiText("noNotifications", "Nenhuma notificação nesta sessão.");
        elements.notificationHistoryList.append(empty);
    }
    else {
        for (const entry of [...normalized].reverse()) {
            const item = document.createElement("article");
            item.className = `notification-history-item is-${entry.tone === "error" ? "error" : "info"}`;
            const date = new Date(entry.timestamp);
            const time = Number.isNaN(date.getTime()) ? uiText("now", "Agora") : date.toLocaleString(interfaceLocale(), { year: "2-digit", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
            const timeElement = document.createElement("time");
            const messageElement = document.createElement("p");
            timeElement.textContent = time;
            messageElement.textContent = entry.code
                ? uiTextFormat(entry.code, entry.message || "", entry.params || {})
                : (window.PanelI18n?.translateValue(entry.message) || entry.message);
            item.append(timeElement, messageElement);
            elements.notificationHistoryList.append(item);
        }
    }
    elements.historyCount.textContent = String(Math.min(normalized.length, 99));
    elements.historyCount.hidden = normalized.length === 0;
}

function recordNotification(entry) {
    notificationHistory = [...notificationHistory.filter((item) => item.id !== entry.id), entry].slice(-100);
    notificationSignature = "";
    renderNotificationHistory();
    fetch("/api/notification", {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(entry)
    }).catch(() => {});
}

function dismissToast(toast) {
    if (!toast || !toast.isConnected || toast.dataset.closing === "true") return;
    const timer = toastTimers.get(toast);
    if (timer) window.clearTimeout(timer);
    toastTimers.delete(toast);
    toast.dataset.closing = "true";
    toast.classList.add("is-closing");
    const reduced = document.body?.dataset.motion === "reduced"
        || document.body?.dataset.motion === "off"
        || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(() => {
        if (toast.dataset.closing === "true") toast.remove();
    }, reduced ? 0 : Math.round((window.PanelMotion?.policy?.quick || 0.15) * 1000));
}

function notify(message, tone = "info") {
    const originalMessage = String(message?.message || message);
    const messageCode = message?.code || inferErrorCode(originalMessage, tone);
    const rawMessage = tone === "error" ? friendlyError(message) : originalMessage;
    const displayMessage = messageCode
        ? uiTextFormat(messageCode, rawMessage, message?.params || {})
        : (window.PanelI18n?.translateValue(rawMessage) || rawMessage);
    while (elements.toastRegion.children.length >= 5) elements.toastRegion.firstElementChild?.remove();
    const toast = document.createElement("div");
    toast.className = `toast toast-${tone}`;
    toast.textContent = displayMessage;
    elements.toastRegion.append(toast);
    toastTimers.set(toast, window.setTimeout(() => dismissToast(toast), 3600));
    recordNotification({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        timestamp: new Date().toISOString(),
        message: originalMessage,
        code: messageCode,
        params: message?.params || {},
        tone
    });
}

function notifyKey(key, fallback, tone = "info", params = {}) {
    notify({ code: key, message: fallback, params }, tone);
}

function inferErrorCode(message, tone) {
    if (tone !== "error") return "";
    if (/formatar uma cadeia|índice \(baseado em zero\)|lista de argumentos/i.test(message)) return "weekReadFailed";
    if (/semana ISO inválida/i.test(message)) return "invalidWeek";
    if (/servidor remoto retornou.*404|não localizado/i.test(message)) return "remoteNotFound";
    if (/servidor remoto retornou/i.test(message)) return "remoteError";
    if (/nenhuma rota oficial respondeu|fonte online/i.test(message)) return "sourceUnavailable";
    if (/não trouxe o programa|formato da página/i.test(message)) return "programNotFound";
    if (/dados de outra semana|reunião .* não foi substituída/i.test(message)) return "wrongWeek";
    if (/link da miniatura.*inválido/i.test(message)) return "thumbnailInvalid";
    if (/referência oficial não possui uma mídia reproduzível/i.test(message)) return "officialMediaUnavailable";
    return interfaceLocale() === "en-US" && /[À-ÿ]|não|erro|fonte|semana|servidor/i.test(message) ? "serverRequestFailed" : "";
}

function formatUpdatedAt(value) {
    if (!value) return uiText("noUpdate", "Sem atualização registrada");
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return uiText("updatedLocally", "Atualizado localmente");
    return `${uiText("updated", "Atualizado")}: ${date.toLocaleString(interfaceLocale(), { dateStyle: "short", timeStyle: "short" })}`;
}

function formatTimestamp(value, empty = uiText("notRecorded", "Ainda não registrado")) {
    if (!value) return empty;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return empty;
    return date.toLocaleString(interfaceLocale(), { dateStyle: "short", timeStyle: "short" });
}

function setCssColor(name, value) {
    if (/^#[0-9a-f]{6}$/i.test(String(value || ""))) document.documentElement.style.setProperty(name, value);
}

function blendHexColor(color, target = "#ffffff", amount = 0.68) {
    const source = String(color || "").match(/^#([0-9a-f]{6})$/i);
    const destination = String(target || "").match(/^#([0-9a-f]{6})$/i);
    if (!source || !destination) return color;
    const sourceRgb = [0, 2, 4].map((offset) => Number.parseInt(source[1].slice(offset, offset + 2), 16));
    const targetRgb = [0, 2, 4].map((offset) => Number.parseInt(destination[1].slice(offset, offset + 2), 16));
    const channels = sourceRgb.map((value, index) => Math.round(value + ((targetRgb[index] - value) * amount)));
    return `#${channels.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

function applyMeetingTheme(meeting) {
    const theme = meeting?.publication?.theme || {};
    const title = theme.title || theme.primary || "#4f2b0f";
    const line = theme.line || "#577375";
    const accent = theme.accent || line;
    const lineSoft = theme.lineSoft || "#d9e0df";
    const accentSoft = theme.accentSoft || lineSoft;
    const meta = theme.meta || "#686868";
    setCssColor("--month-title", title);
    setCssColor("--month-primary", title);
    setCssColor("--month-line", line);
    setCssColor("--month-line-soft", lineSoft);
    setCssColor("--month-accent", accent);
    setCssColor("--month-accent-soft", accentSoft);
    setCssColor("--month-meta", meta);
    setCssColor("--month-soft", theme.soft || "#f7efe8");
    setCssColor("--month-muted", theme.muted || "#d5c2af");
    setCssColor("--month-ink", theme.ink || title);
    setCssColor("--month-title-dark", blendHexColor(title, "#ffffff", 0.46));
    setCssColor("--month-line-dark", blendHexColor(line, "#ffffff", 0.27));
    setCssColor("--month-line-soft-dark", blendHexColor(lineSoft, "#202526", 0.5));
    setCssColor("--month-accent-dark", blendHexColor(accent, "#ffffff", 0.27));
    setCssColor("--month-accent-soft-dark", blendHexColor(accentSoft, "#202526", 0.48));
    setCssColor("--month-meta-dark", blendHexColor(meta, "#ffffff", 0.48));
}

function normalizePerformance(value) {
    return ["low", "normal", "full", "custom"].includes(value) ? value : "low";
}

function performanceOptionsFor(mode, settings = {}) {
    const presets = {
        low: { animations: "off", onlineFonts: false, fastUpdates: false },
        normal: { animations: "reduced", onlineFonts: true, fastUpdates: false },
        full: { animations: "full", onlineFonts: true, fastUpdates: true }
    };
    const custom = { animations: "reduced", onlineFonts: false, fastUpdates: false, ...(settings.performanceOptions || {}) };
    return mode === "custom" ? custom : (presets[mode] || presets.low);
}

function normalizeSpeakers(speakers, legacySpeaker) {
    const source = Array.isArray(speakers) ? speakers : [];
    return Array.from({ length: 4 }, (_, index) => {
        const speaker = source[index] || (index === 0 ? legacySpeaker : null) || {};
        return { name: speaker.name || "", description: speaker.description || "", showDescription: speaker.showDescription !== false };
    });
}

function getActiveSpeakerIndices() {
    const rawIndices = state?.overlay?.activeSpeakerIndices;
    const indices = rawIndices == null
        ? []
        : Array.isArray(rawIndices)
            ? rawIndices
            : rawIndices && typeof rawIndices === "object"
                ? Object.values(rawIndices)
                : [rawIndices];
    return [...new Set(indices.map(Number).filter((index) => index >= 0 && index < 4))];
}

function ensureExternalFonts(enabled) {
    const existing = document.querySelector("#jwRemoteFonts");
    if (enabled && !existing) {
        const stylesheet = document.createElement("link");
        stylesheet.id = "jwRemoteFonts";
        stylesheet.rel = "stylesheet";
        stylesheet.href = "/jw-remote.css";
        document.head.append(stylesheet);
    }
    else if (!enabled && existing) {
        existing.remove();
    }
}

function renderPerformanceProfile(performance) {
    const options = performanceOptionsFor(performance, state?.settings);
    document.body.dataset.performance = performance;
    document.body.dataset.motion = options.animations;
    document.body.dataset.onlineFonts = String(options.onlineFonts);
    const labels = {
        low: uiText("lightPerformance", "Leve"),
        normal: uiText("normal", "Normal"),
        full: uiText("complete", "Completo"),
        custom: uiText("custom", "Personalizado")
    };
    elements.settingsProfileSummary.textContent = labels[performance] || uiText("lightPerformance", "Leve");
    if (!elements.settingsDialog.open) elements.quickPerformanceMode.value = performance;
    ensureExternalFonts(options.onlineFonts);
}

const bibleBooks = new Map([
    ["gen", [1, "Gênesis"]], ["exo", [2, "Êxodo"]], ["lev", [3, "Levítico"]], ["num", [4, "Números"]], ["deut", [5, "Deuteronômio"]],
    ["jos", [6, "Josué"]], ["jui", [7, "Juízes"]], ["rute", [8, "Rute"]], ["1 sam", [9, "1 Samuel"]], ["2 sam", [10, "2 Samuel"]],
    ["1 reis", [11, "1 Reis"]], ["2 reis", [12, "2 Reis"]], ["1 cro", [13, "1 Crônicas"]], ["2 cro", [14, "2 Crônicas"]], ["esd", [15, "Esdras"]],
    ["nee", [16, "Neemias"]], ["ester", [17, "Ester"]], ["jo", [18, "Jó"]], ["sal", [19, "Salmos"]], ["pro", [20, "Provérbios"]],
    ["ecl", [21, "Eclesiastes"]], ["can", [22, "Cântico de Salomão"]], ["isa", [23, "Isaías"]], ["jer", [24, "Jeremias"]], ["lam", [25, "Lamentações"]],
    ["eze", [26, "Ezequiel"]], ["dan", [27, "Daniel"]], ["ose", [28, "Oseias"]], ["joel", [29, "Joel"]], ["amo", [30, "Amós"]],
    ["oba", [31, "Obadias"]], ["jon", [32, "Jonas"]], ["miq", [33, "Miqueias"]], ["nau", [34, "Naum"]], ["hab", [35, "Habacuque"]],
    ["sof", [36, "Sofonias"]], ["age", [37, "Ageu"]], ["zac", [38, "Zacarias"]], ["mal", [39, "Malaquias"]], ["mat", [40, "Mateus"]],
    ["mar", [41, "Marcos"]], ["luc", [42, "Lucas"]], ["joao", [43, "João"]], ["atos", [44, "Atos"]], ["rom", [45, "Romanos"]],
    ["1 cor", [46, "1 Coríntios"]], ["2 cor", [47, "2 Coríntios"]], ["gal", [48, "Gálatas"]], ["efe", [49, "Efésios"]], ["fil", [50, "Filipenses"]],
    ["col", [51, "Colossenses"]], ["1 tes", [52, "1 Tessalonicenses"]], ["2 tes", [53, "2 Tessalonicenses"]], ["1 tim", [54, "1 Timóteo"]], ["2 tim", [55, "2 Timóteo"]],
    ["tito", [56, "Tito"]], ["file", [57, "Filemom"]], ["heb", [58, "Hebreus"]], ["tia", [59, "Tiago"]], ["1 ped", [60, "1 Pedro"]],
    ["2 ped", [61, "2 Pedro"]], ["1 joao", [62, "1 João"]], ["2 joao", [63, "2 João"]], ["3 joao", [64, "3 João"]], ["jud", [65, "Judas"]], ["apo", [66, "Apocalipse"]]
]);

function normalizedReferenceKey(value) {
    return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\./g, "").replace(/\s+/g, " ").trim().toLowerCase();
}

function selectedContentLanguage() {
    const code = String(state?.settings?.sourceLanguage || "pt").toLowerCase();
    return sourceLanguages.find((language) => String(language.code).toLowerCase() === code) || { code, writtenLanguage: code === "en" ? "E" : "T" };
}

function selectedJwLocale() {
    return String(selectedContentLanguage().writtenLanguage || (selectedContentLanguage().code === "en" ? "E" : "T"));
}

function resourceForPart(part) {
    if (!part) return null;
    if (part.resourceCustom && part.resourceUrl) return { id: part.id, label: part.resourceLabel || "Material para leitura", title: part.resourceTitle || part.title, subtitle: part.resourceSubtitle || "Leia no JW.ORG", url: part.resourceUrl, caption: part.resourceCaption || "Leia no site" };
    if (/^https?:\/\//i.test(String(part.resourceUrl || ""))) {
        return {
            id: part.id,
            label: uiText("materialForReading", "Material para leitura"),
            title: part.resourceTitle || part.title || uiText("bibleStudy", "Estudo bíblico"),
            subtitle: part.resourceSubtitle || uiText("congregationBibleStudy", "Estudo bíblico de congregação"),
            url: String(part.resourceUrl),
            caption: part.resourceCaption || uiText("readOnSite", "Leia no site")
        };
    }
    const detail = String(part.detail || "");
    const bible = detail.match(/^\s*([1-3]?\s*[A-Za-zÀ-ÿ.]+)\s+(\d+):(\d+)(?:\s*[-–]\s*(?:(\d+):)?(\d+))?/i);
    if (bible) {
        const book = bibleBooks.get(normalizedReferenceKey(bible[1]));
        if (book) {
            const chapter = Number(bible[2]);
            const firstVerse = Number(bible[3]);
            const lastChapter = Number(bible[4] || chapter);
            const lastVerse = Number(bible[5] || firstVerse);
            const encodeVerse = (bookNumber, chapterNumber, verse) => `${String(bookNumber).padStart(2, "0")}${String(chapterNumber).padStart(3, "0")}${String(verse).padStart(3, "0")}`;
            const range = `${encodeVerse(book[0], chapter, firstVerse)}-${encodeVerse(book[0], lastChapter, lastVerse)}`;
            const reference = `${book[1]} ${chapter}:${firstVerse}${lastVerse !== firstVerse ? `-${lastVerse}` : ""}`;
            return { id: part.id, label: uiText("materialForReading", "Material para leitura"), title: `${uiText("bibleReadingTitle", "Leitura da Bíblia")} — ${reference}`, subtitle: uiText("newWorldTranslation", "Tradução do Novo Mundo"), url: `https://www.jw.org/finder?srcid=jwlshare&wtlocale=${encodeURIComponent(selectedJwLocale())}&prefer=lang&bible=${range}&pub=nwtsty`, caption: uiText("readOnSite", "Leia no site") };
        }
    }
    const study = part.study || {};
    const documentId = String(study.documentId || "").match(/^\d+$/)?.[0];
    if (documentId) return { id: part.id, label: uiText("materialForReading", "Material para leitura"), title: study.book || part.title || uiText("bibleStudy", "Estudo bíblico"), subtitle: [study.chapter, study.subject, study.title].filter(Boolean).join(" · ") || uiText("congregationBibleStudy", "Estudo bíblico de congregação"), url: `https://www.jw.org/finder?srcid=jwlshare&wtlocale=${encodeURIComponent(selectedJwLocale())}&prefer=lang&docid=${documentId}`, caption: uiText("readOnSite", "Leia no site") };
    return null;
}

function resourcesForPart(part) {
    if (!part) return [];
    const materials = Array.isArray(part.study?.materials) ? part.study.materials : [];
    const studyMaterials = materials.map((material, index) => {
        const documentId = String(material?.documentId || "").match(/^\d+$/)?.[0];
        if (!documentId) return null;
        return {
            id: index === 0 ? part.id : `${part.id}::study-${index}`,
            partId: part.id,
            materialIndex: index,
            label: uiText("materialForReading", "Material para leitura"),
            title: material.book || part.study?.book || part.title || uiText("bibleStudy", "Estudo bíblico"),
            subtitle: [material.chapter, material.subject, material.title].filter(Boolean).join(" · ") || uiText("congregationBibleStudy", "Estudo bíblico de congregação"),
            url: `https://www.jw.org/finder?srcid=jwlshare&wtlocale=${encodeURIComponent(selectedJwLocale())}&prefer=lang&docid=${documentId}`,
            caption: uiText("readOnSite", "Leia no site")
        };
    }).filter(Boolean);
    return studyMaterials.length ? studyMaterials : (resourceForPart(part) ? [resourceForPart(part)] : []);
}

function recognizedResources() {
    return (state?.meeting?.program || []).flatMap(resourcesForPart);
}

function availableResources(settings = state?.settings || {}) {
    const resources = recognizedResources();
    const custom = Array.isArray(settings.qrCustomItems) ? settings.qrCustomItems.filter((item) => item?.id && item?.title && item?.url).map((item) => ({ id: item.id, label: item.label || "Material para leitura", title: item.title, subtitle: item.subtitle || "", url: item.url, caption: item.caption || "Leia no site" })) : [];
    if (settings.qrSelectionMode !== "selected") return [...resources, ...custom];
    const selected = new Set(settings.qrPartIds || []);
    return [...resources.filter((resource) => selected.has(resource.id) || selected.has(resource.partId)), ...custom];
}

function getSelectedPart() {
    if (!state?.meeting?.program?.length) return null;
    const controlId = elements.programSelect?.value || "";
    return state.meeting.program.find((part) => part.id === controlId)
        || state.meeting.program.find((part) => part.id === state.overlay.selectedPartId)
        || state.meeting.program[0];
}

function getActivePart() {
    if (!state?.meeting?.program?.length) return null;
    const activeId = state.overlay?.activePartId || state.overlay?.selectedPartId || "";
    return state.meeting.program.find((part) => part.id === activeId) || null;
}

function renderProgramOptions() {
    const selectedId = state?.overlay?.selectedPartId || "";
    const signature = JSON.stringify({ selectedId, program: (state?.meeting?.program || []).map((part) => [part.id, part.title, part.duration]) });
    if (signature === programSignature) return;
    programSignature = signature;
    elements.programSelect.replaceChildren();
    for (const part of state?.meeting?.program || []) {
        const option = document.createElement("option");
        option.value = part.id;
        option.textContent = `${part.title} (${part.duration || uiText("notAvailable", "-" )})`;
        option.selected = part.id === selectedId;
        elements.programSelect.append(option);
    }
    const hasPart = Boolean(getSelectedPart());
    elements.editProgramPart.disabled = !hasPart;
    elements.deleteProgramPart.disabled = !hasPart;
}

function appendPreviewDetail(container, label, value) {
    const text = String(value || "").trim();
    if (!container || !text) return;
    const row = document.createElement("div");
    row.className = "preview-detail-row";
    const name = document.createElement("span");
    name.className = "preview-detail-label";
    name.textContent = label;
    const content = document.createElement("span");
    content.className = "preview-detail-value";
    content.textContent = text;
    row.append(name, content);
    container.append(row);
}

function renderPartPreviewDetails(part) {
    const details = elements.partPreviewDetails;
    const toggle = elements.partPreviewToggle;
    if (!details || !toggle) return;
    details.replaceChildren();
    if (!part) {
        details.hidden = true;
        toggle.setAttribute("aria-expanded", "false");
        return;
    }
    appendPreviewDetail(details, uiText("section", "Section"), part.section);
    appendPreviewDetail(details, uiText("partTitle", "Part title"), part.title);
    appendPreviewDetail(details, uiText("mediaPublication", "Publication"), part.publicationTitle || part.study?.book);
    appendPreviewDetail(details, uiText("mediaReference", "Reference"), part.reference || part.scripture || part.detail);
    const materials = Array.isArray(part.study?.materials) ? part.study.materials : [];
    appendPreviewDetail(details, uiText("mediaDetails", "Details"), materials.length > 1 ? `${materials.length} ${uiText("media", "media")}` : "");
}

function togglePartPreviewDetails() {
    const details = elements.partPreviewDetails;
    const toggle = elements.partPreviewToggle;
    if (!details || !toggle || !getSelectedPart()) return;
    const expanded = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!expanded));
    toggle.textContent = uiText(expanded ? "expandPreview" : "collapsePreview", expanded ? "Details" : "Hide details");
    if (expanded) {
        const duration = window.PanelMotion?.collapseCard(details) || 0;
        if (!duration) details.hidden = true;
        return;
    }
    details.hidden = false;
    if (!window.PanelMotion?.expandCard(details, true)) details.classList.add("is-expanded");
}

function renderPartPreview() {
    const part = getSelectedPart();
    if (!part) {
        elements.partPreview.dataset.section = "neutral";
        elements.partSection.textContent = "-";
        elements.partTitle.textContent = uiText("noPart", "Nenhuma parte carregada");
        elements.partDuration.textContent = "";
        elements.partDetail.textContent = "";
        renderPartPreviewDetails(null);
        elements.programQrControl.hidden = true;
        return;
    }
    elements.partPreview.dataset.section = part.sectionKey || "neutral";
    elements.partSection.textContent = part.section || uiText("program", "Programa");
    elements.partTitle.textContent = part.title;
    elements.partDuration.textContent = part.duration ? `(${part.duration})` : "";
    elements.partDetail.textContent = part.detail || "";
    renderPartPreviewDetails(part);
    if (renderedPartId && renderedPartId !== part.id) {
        elements.partPreview.classList.remove("is-changing");
        elements.programSelect.classList.remove("is-changing");
        void elements.partPreview.offsetWidth;
        elements.partPreview.classList.add("is-changing");
        elements.programSelect.classList.add("is-changing");
        window.setTimeout(() => {
            elements.partPreview.classList.remove("is-changing");
            elements.programSelect.classList.remove("is-changing");
        }, 420);
    }
    renderedPartId = part.id;
    renderProgramQrControl(part);
}

function renderProgramQrControl(part = getSelectedPart()) {
    const resource = resourceForPart(part);
    const display = part?.display || {};
    const enabled = state?.settings?.qrInPartEnabled !== false;
    const selected = new Set(state?.settings?.partQrIds || []);
    const hiddenImages = new Set(state?.settings?.partImageHiddenIds || []);
    const studyDetails = new Set(state?.settings?.partStudyDetailsIds || []);
    const hasImage = Boolean(part?.study?.imagePath || part?.imagePath);
    const hasStudy = Boolean(part?.study?.title || part?.study?.book || part?.study?.subject);
    elements.programMediaControls.hidden = !hasImage && !hasStudy && !enabled;
    elements.programImageControl.hidden = false;
    elements.programImageToggle.checked = hasImage && display.image !== false && !hiddenImages.has(part?.id);
    elements.programImageLabel.textContent = elements.programImageToggle.checked ? uiText("officialImageOnAir", "Imagem oficial será exibida") : uiText("showImageInPart", "Mostrar imagem nesta parte");
    elements.programStudyControl.hidden = !hasStudy;
    elements.programStudyToggle.checked = hasStudy && studyDetails.has(part?.id);
    elements.programStudyLabel.textContent = elements.programStudyToggle.checked ? uiText("optionalDataOnAir", "Dados opcionais serão exibidos") : uiText("showStudyDetails", "Mostrar dados opcionais do estudo");
    elements.programQrControl.hidden = !enabled;
    elements.programQrToggle.checked = Boolean(resource && display.qr !== false && selected.has(part?.id));
    elements.programQrLabel.textContent = elements.programQrToggle.checked ? uiText("qrOnAir", "QR será exibido nesta parte") : uiText("qrHidden", "Mostrar QR nesta parte");
}

async function syncProgramDisplay(part, changes) {
    if (!part) return;
    const display = { title: true, duration: true, detail: true, image: true, qr: false, study: true, ...(part.display || {}), ...changes };
    const payload = await request("/api/program", {
        method: "POST",
        body: JSON.stringify({
            action: "update",
            id: part.id,
            section: part.section,
            title: part.title,
            duration: part.duration,
            detail: part.detail,
            display
        })
    });
    const nextState = requireStatePayload(payload);
    renderState(nextState);
    return nextState;
}

async function setProgramQrForSelected() {
    const part = getSelectedPart();
    const resource = resourceForPart(part);
    const checked = elements.programQrToggle.checked;
    if (!part) return;
    if (!resource && checked) {
        openProgramDialog(part);
        elements.programShowQr.value = "true";
        syncProgramEditorSources(part);
        notifyKey("qrLinkRequired", "Informe o link do QR no editor para ativar esta parte", "error");
        return;
    }
    if (!resource) return;
    try {
        const updatedState = await syncProgramDisplay(part, { qr: checked });
        const currentPart = updatedState?.meeting?.program?.find((item) => item.id === part.id) || getSelectedPart();
        const currentResource = resourceForPart(currentPart);
        if (checked) {
            if (!await saveOverlay({ resource: { label: currentResource?.label || resource.label, title: currentResource?.title || resource.title, subtitle: currentResource?.subtitle || resource.subtitle, url: currentResource?.url || resource.url, caption: currentResource?.caption || resource.caption } })) return;
        }
        else if (state?.overlay?.mode === "part" && state.overlay.selectedPartId === part.id) {
            if (!await saveOverlay({ resource: { label: "", title: "", subtitle: "", url: "", caption: "" } })) return;
        }
        renderProgramQrControl(getSelectedPart());
        notifyKey(checked ? "qrActivated" : "qrRemoved", checked ? "QR ativado nesta parte" : "QR removido desta parte");
    }
    catch (error) {
        renderProgramQrControl(getSelectedPart());
        setConnection("error", error.message);
        notify(error, "error");
    }
}

async function setProgramImageForSelected() {
    const part = getSelectedPart();
    const checked = elements.programImageToggle.checked;
    if (!part) return;
    if (!(part.study?.imagePath || part.imagePath) && checked) {
        openProgramDialog(part);
        elements.programShowImage.value = "true";
        syncProgramEditorSources(part);
        notifyKey("imageRequired", "Escolha uma imagem ou informe um link no editor para ativar esta parte", "error");
        return;
    }
    if (!(part.study?.imagePath || part.imagePath)) return;
    try {
        await syncProgramDisplay(part, { image: checked });
        renderProgramQrControl(getSelectedPart());
        notifyKey(checked ? "imageActivated" : "imageRemoved", checked ? "Imagem ativada nesta parte" : "Imagem removida nesta parte");
    }
    catch (error) {
        renderProgramQrControl(getSelectedPart());
        setConnection("error", error.message);
        notify(error, "error");
    }
}

async function setProgramStudyForSelected() {
    const part = getSelectedPart();
    const checked = elements.programStudyToggle.checked;
    if (!part?.study) return;
    try {
        await syncProgramDisplay(part, { study: checked });
        renderProgramQrControl(getSelectedPart());
        notifyKey(checked ? "optionalDataActivated" : "optionalDataRemoved", checked ? "Dados opcionais ativados" : "Dados opcionais removidos");
    }
    catch (error) {
        renderProgramQrControl(getSelectedPart());
        setConnection("error", error.message);
        notify(error, "error");
    }
}

function syncResourceFields() {
    const selected = availableResources().find((resource) => resource.id === elements.resourceSource.value);
    const custom = !selected || String(selected.id).startsWith("custom-");
    elements.resourceTitle.readOnly = !custom;
    elements.resourceUrl.readOnly = !custom;
    if (selected) {
        elements.resourceTitle.value = selected.title;
        elements.resourceUrl.value = selected.url;
    }
    else if (document.activeElement !== elements.resourceTitle && document.activeElement !== elements.resourceUrl) {
        elements.resourceTitle.value = state?.overlay?.resource?.title || "";
        elements.resourceUrl.value = state?.overlay?.resource?.url || "";
    }
    updateResourceControls();
}

function selectedResource() {
    return availableResources().find((resource) => resource.id === elements.resourceSource.value) || null;
}

function updateResourceControls() {
    const selectedId = String(elements.resourceSource.value || "");
    const isCustom = selectedId.startsWith("custom-");
    const hasOptions = elements.resourceSource.options.length > 1;
    elements.resourcePrevious.disabled = !hasOptions;
    elements.resourceNext.disabled = !hasOptions;
    elements.resourceEdit.disabled = !isCustom;
    elements.resourceDelete.disabled = !isCustom;
}

function selectResourceByOffset(offset) {
    const options = [...elements.resourceSource.options];
    if (!options.length) return;
    const current = Math.max(0, options.findIndex((option) => option.value === elements.resourceSource.value));
    const next = (current + offset + options.length) % options.length;
    elements.resourceSource.value = options[next].value;
    syncResourceFields();
    if (state?.overlay?.visible && (state.overlay.mode === "qr" || state.overlay.mode === "part")) toggleResourceContent();
}

async function toggleResourceContent() {
    const resource = selectedResource();
    if (!resource) return;
    const simple = state?.settings?.qrDisplayMode === "simple";
    const materialIndex = resource.partId === state?.overlay?.selectedPartId ? Number(resource.materialIndex) : 0;
    await saveOverlay({ studyMaterialIndex: Number.isInteger(materialIndex) ? materialIndex : 0, resource: {
        label: simple ? "" : resource.label,
        title: resource.title,
        subtitle: simple ? "" : (resource.subtitle || "Aponte a câmera para abrir no site"),
        url: resource.url,
        caption: simple ? "" : resource.caption
    } });
}

function renderResourcePanel() {
    const section = elements.resourceSource.closest(".resource-block");
    section.hidden = state?.settings?.qrPanelEnabled !== true;
    if (section.hidden) return;
    const previous = elements.resourceSource.value;
    elements.resourceSource.replaceChildren();
    for (const resource of availableResources()) {
        const option = document.createElement("option");
        option.value = resource.id;
        option.textContent = resource.title;
        elements.resourceSource.append(option);
    }
    const custom = document.createElement("option");
    custom.value = "custom";
    custom.textContent = uiText("custom", "Personalizado");
    elements.resourceSource.append(custom);
    elements.resourceSource.value = [...elements.resourceSource.options].some((option) => option.value === previous) ? previous : (elements.resourceSource.options[0]?.value || "custom");
    syncResourceFields();
    updateResourceControls();
}

function syncMeetingModeControls(value = "auto") {
    const mode = ["auto", "midweek", "weekend"].includes(value) ? value : "auto";
    if (elements.meetingMode) elements.meetingMode.value = mode;
    elements.meetingModeButtons.forEach((button) => {
        const active = button.dataset.meetingMode === mode;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
    });
}

async function setMeetingMode(mode) {
    const nextMode = ["auto", "midweek", "weekend"].includes(mode) ? mode : "auto";
    const previousMode = ["auto", "midweek", "weekend"].includes(state?.settings?.meetingMode)
        ? state.settings.meetingMode
        : "auto";
    const operation = showLoading(
        "Alterando reunião",
        nextMode === "auto"
            ? "Resolvendo automaticamente o tipo da reunião e preparando os dados."
            : "Preparando o programa para o tipo de reunião escolhido."
    );
    syncMeetingModeControls(nextMode);
    elements.meetingModeButtons.forEach((button) => { button.disabled = true; });
    if (elements.meetingMode) elements.meetingMode.disabled = true;
    let completed = false;
    try {
        const payload = await request("/api/meeting-type", {
            method: "POST",
            body: JSON.stringify({ mode: nextMode })
        });
        if (!isStateObject(payload?.state)) {
            throw new Error(uiText("invalidServerResponse", "O servidor enviou uma resposta inválida. Tente novamente."));
        }
        renderState(requireStatePayload(payload));
        const finalState = await waitForPreparation(operation, payload.state);
        if (!isStateObject(finalState)) {
            throw new Error(uiText("invalidServerResponse", "O servidor enviou uma resposta incompleta. Tente novamente."));
        }
        renderState(finalState);
        completed = true;
        notifyKey("meetingTypeChanged", "Tipo de reunião atualizado");
    }
    catch (error) {
        syncMeetingModeControls(previousMode);
        setConnection("error", friendlyError(error));
        notify(error, "error");
        showLoadingError(operation, error);
    }
    finally {
        elements.meetingModeButtons.forEach((button) => { button.disabled = false; });
        if (elements.meetingMode) elements.meetingMode.disabled = false;
        if (completed) hideLoading(operation);
    }
}

function weekendOpeningSong() {
    const song = state?.meeting?.openingSong;
    return song && Number(song.number) > 0 ? song : null;
}

function songDisplayTitle(song) {
    const number = Number(song?.number) || 0;
    const title = String(song?.title || "").trim();
    if (!number) return title;
    return new RegExp(`^${number}\\.\\s*`).test(title) ? title : `${number}. ${title || uiText("song", "Cântico")}`;
}

function renderWeekendSongControl() {
    const meetingIsWeekend = state?.meeting?.type === "weekend";
    if (!elements.chooseWeekendSong) return;
    elements.chooseWeekendSong.hidden = !meetingIsWeekend;
    if (!meetingIsWeekend) return;
    const current = weekendOpeningSong();
    elements.weekendSongSummary.textContent = current
        ? songDisplayTitle(current)
        : uiText("chooseSong", "Escolher cântico");
    elements.chooseWeekendSong.classList.toggle("has-selection", Boolean(current));
}

function updateWeekendSongPicker() {
    const selected = weekendSongCatalog.find(song => Number(song.number) === Number(weekendSongSelectedNumber)) || null;
    const current = weekendOpeningSong();
    if (elements.weekendSongCurrent) {
        elements.weekendSongCurrent.hidden = !current;
        if (current) elements.weekendSongCurrent.textContent = `Atual: ${songDisplayTitle(current)}`;
    }
    if (elements.weekendSongSelection) {
        elements.weekendSongSelection.textContent = selected
            ? songDisplayTitle(selected)
            : current
                ? "Restaurar programação da semana"
                : "Nenhum cântico selecionado";
    }
    if (elements.weekendSongSave) {
        const changed = Number(weekendSongSelectedNumber) !== Number(current?.number || 0);
        elements.weekendSongSave.disabled = !changed;
        elements.weekendSongClear.disabled = !current;
    }
}

function renderWeekendSongList() {
    const list = elements.weekendSongList;
    if (!list) return;
    const query = String(elements.weekendSongSearch?.value || "").trim().toLocaleLowerCase(interfaceLocale());
    const filtered = weekendSongCatalog.filter(song => {
        const haystack = `${song.number} ${song.title || ""}`.toLocaleLowerCase(interfaceLocale());
        return !query || haystack.includes(query);
    });
    const fragment = document.createDocumentFragment();
    if (!filtered.length) {
        const empty = document.createElement("p");
        empty.className = "song-picker-empty";
        empty.textContent = weekendSongCatalog.length
            ? "Nenhum cântico encontrado para esta busca."
            : weekendSongCatalogStatus === "loading"
                ? "Carregando o catálogo oficial de cânticos…"
                : "Não foi possível carregar o catálogo oficial de cânticos. Verifique a conexão e abra novamente.";
        fragment.append(empty);
    }
    for (const song of filtered) {
        const button = document.createElement("button");
        const selected = Number(song.number) === Number(weekendSongSelectedNumber);
        button.type = "button";
        button.className = "song-picker-row";
        button.dataset.songNumber = String(song.number);
        button.setAttribute("role", "radio");
        button.setAttribute("aria-checked", String(selected));
        const number = document.createElement("span");
        number.className = "song-picker-number";
        number.textContent = String(song.number);
        const title = document.createElement("strong");
        title.textContent = songDisplayTitle({ ...song, number: 0 });
        const duration = document.createElement("small");
        duration.textContent = formatTime(Number(song.duration) || 0);
        button.append(number, title, duration);
        button.addEventListener("click", () => {
            weekendSongSelectedNumber = Number(song.number);
            renderWeekendSongList();
            updateWeekendSongPicker();
        });
        fragment.append(button);
    }
    list.replaceChildren(fragment);
    list.setAttribute("aria-busy", "false");
}

async function openWeekendSongPicker(source = document.activeElement) {
    if (state?.meeting?.type !== "weekend") return;
    weekendSongSelectedNumber = Number(weekendOpeningSong()?.number || 0);
    if (elements.weekendSongSearch) elements.weekendSongSearch.value = "";
    if (elements.weekendSongList) {
        elements.weekendSongList.setAttribute("aria-busy", "true");
        elements.weekendSongList.replaceChildren();
    }
    updateWeekendSongPicker();
    showDialog(elements.weekendSongDialog, source);
    // The server answers at once from its disk cache and refreshes in the background, so an
    // empty list usually means "still downloading": keep asking instead of reporting an error.
    weekendSongCatalogStatus = "loading";
    const loadCatalog = async (attempt) => {
        if (!elements.weekendSongDialog?.open) return;
        try {
            const payload = await request("/api/song-catalog");
            weekendSongCatalog = Array.isArray(payload?.songs)
                ? payload.songs.filter(song => Number(song?.number) > 0 && song?.title).sort((a, b) => Number(a.number) - Number(b.number))
                : [];
            const waiting = !weekendSongCatalog.length && attempt < 20;
            weekendSongCatalogStatus = weekendSongCatalog.length ? "ready" : (waiting ? "loading" : "failed");
            renderWeekendSongList();
            updateWeekendSongPicker();
            if (attempt === 0) elements.weekendSongSearch?.focus();
            if (waiting) window.setTimeout(() => { void loadCatalog(attempt + 1); }, 3000);
        }
        catch (error) {
            weekendSongCatalog = [];
            weekendSongCatalogStatus = "failed";
            renderWeekendSongList();
            notify(error, "error");
        }
    };
    await loadCatalog(0);
}

async function submitWeekendSongPicker(event) {
    event.preventDefault();
    const current = Number(weekendOpeningSong()?.number || 0);
    if (Number(weekendSongSelectedNumber) === current) return;
    elements.weekendSongSave.disabled = true;
    elements.weekendSongSave.setAttribute("aria-busy", "true");
    try {
        const payload = await request("/api/weekend-opening-song", {
            method: "POST",
            body: JSON.stringify({ number: Number(weekendSongSelectedNumber) || 0 })
        });
        if (!isStateObject(payload?.state)) throw new Error(uiText("invalidServerResponse", "O servidor enviou uma resposta incompleta. Tente novamente."));
        renderState(requireStatePayload(payload));
        closeDialog(elements.weekendSongDialog);
        notify(Number(weekendSongSelectedNumber) ? "Cântico de abertura atualizado." : "A programação voltou a ser usada no início.", "success");
    }
    catch (error) {
        notify(error, "error");
        updateWeekendSongPicker();
    }
    finally {
        elements.weekendSongSave.removeAttribute("aria-busy");
    }
}

function renderQrPartSettings() {
    if (!settingsDraft) return;
    const selected = new Set(settingsDraft.settings.qrPartIds || []);
    elements.qrPartList.replaceChildren();
    const resources = recognizedResources();
    if (!resources.length) {
        const empty = document.createElement("p");
        empty.className = "settings-note";
        empty.textContent = uiText("noAutomaticReferences", "Nenhuma referência automática foi reconhecida nesta semana. O modo personalizado continuará disponível.");
        elements.qrPartList.append(empty);
        return;
    }
    resources.forEach((resource) => {
        const label = document.createElement("label");
        label.className = "qr-part-option";
        const input = document.createElement("input");
        input.type = "checkbox";
        input.id = `qr-part-${controlToken(resource.id || resource.partId)}`;
        input.name = "qrPartIds";
        input.checked = selected.has(resource.id) || selected.has(resource.partId);
        input.disabled = settingsDraft.settings.qrSelectionMode !== "selected";
        input.addEventListener("change", () => {
            const ids = new Set(settingsDraft.settings.qrPartIds || []);
            const selectionId = resource.partId || resource.id;
            input.checked ? ids.add(selectionId) : ids.delete(selectionId);
            settingsDraft.settings.qrPartIds = [...ids];
            markSettingsDraft();
        });
        label.append(input, document.createTextNode(resource.title));
        elements.qrPartList.append(label);
    });
}

function renderPartVisualSettings() {
    if (!settingsDraft) return;
    const hiddenImages = new Set(settingsDraft.settings.partImageHiddenIds || []);
    const detailIds = new Set(settingsDraft.settings.partStudyDetailsIds || []);
    const qrIds = new Set(settingsDraft.settings.partQrIds || []);
    const candidates = (state?.meeting?.program || []).filter((part) => part?.imagePath || part?.study?.imagePath || part?.study || resourceForPart(part));
    elements.partVisualList.replaceChildren();
    if (!candidates.length) return;
    const heading = document.createElement("p");
    heading.className = "eyebrow part-visual-heading";
    heading.textContent = uiText("mediaByPart", "Mídia por parte");
    elements.partVisualList.append(heading);
    candidates.forEach((part) => {
        const row = document.createElement("article");
        row.className = "part-visual-option";
        const title = document.createElement("strong");
        title.textContent = part.title;
        row.append(title);
        const controls = document.createElement("div");
        controls.className = "part-visual-selects";
        const addControl = (controlKey, labelText, value, options, onChange) => {
            const label = document.createElement("label");
            label.textContent = labelText;
            const select = document.createElement("select");
            select.id = `part-${controlKey}-${controlToken(part.id)}`;
            select.name = `part-${controlKey}`;
            options.forEach(([optionValue, optionLabel]) => {
                const option = document.createElement("option");
                option.value = optionValue;
                option.textContent = optionLabel;
                option.selected = optionValue === value;
                select.append(option);
            });
            select.addEventListener("change", () => { onChange(select.value); markSettingsDraft(); });
            label.append(select);
            controls.append(label);
        };
        if (part.imagePath || part.study?.imagePath) {
            addControl("image", uiText("image", "Imagem"), hiddenImages.has(part.id) ? "hide" : "show", [["show", uiText("show", "Mostrar")], ["hide", uiText("hide", "Ocultar")]], (value) => {
                value === "hide" ? hiddenImages.add(part.id) : hiddenImages.delete(part.id);
                settingsDraft.settings.partImageHiddenIds = [...hiddenImages];
            });
        }
        if (part.study) {
            addControl("study", uiText("optionalData", "Dados opcionais"), detailIds.has(part.id) ? "show" : "hide", [["hide", uiText("hide", "Ocultar")], ["show", uiText("show", "Mostrar")]], (value) => {
                value === "show" ? detailIds.add(part.id) : detailIds.delete(part.id);
                settingsDraft.settings.partStudyDetailsIds = [...detailIds];
            });
        }
        if (resourceForPart(part)) {
            addControl("qr", uiText("qrCode", "QR"), qrIds.has(part.id) ? "show" : "hide", [["hide", uiText("hide", "Ocultar")], ["show", uiText("show", "Mostrar")]], (value) => {
                value === "show" ? qrIds.add(part.id) : qrIds.delete(part.id);
                settingsDraft.settings.partQrIds = [...qrIds];
            });
        }
        row.append(controls);
        elements.partVisualList.append(row);
    });
}

function renderSpeakerSlots() {
    const speakers = normalizeSpeakers(state?.overlay?.speakers, state?.overlay?.speaker);
    const activeIndices = getActiveSpeakerIndices();
    const slotCount = Number(state?.settings?.speakerSlotCount) === 4 ? 4 : 2;
    if (!speakerBatchSelection.size && activeIndices.length) speakerBatchSelection = new Set(activeIndices);
    speakerBatchSelection = new Set([...speakerBatchSelection].filter((index) => index < slotCount));
    elements.speakerBatchOptions.forEach((button) => {
        const index = Number(button.dataset.batchIndex);
        const selected = speakerBatchSelection.has(index);
        button.hidden = index >= slotCount;
        button.classList.toggle("is-selected", selected);
        button.setAttribute("aria-pressed", String(selected));
    });
    elements.slotCountLabel.textContent = `${slotCount} ${uiText(slotCount === 1 ? "space" : "spaces", slotCount === 1 ? "espaço" : "espaços")}`;
    elements.speakerHeading.textContent = slotCount === 2 ? uiText("twoLowerThirds", "Dois lower thirds") : uiText("upToFourPeople", "Até quatro pessoas");
    elements.speakerSlots.forEach((slot, index) => {
        slot.hidden = index >= slotCount;
        const speaker = speakers[index];
        const nameField = slot.querySelector('[data-speaker-field="name"]');
        const descriptionField = slot.querySelector('[data-speaker-field="description"]');
        const descriptionToggle = slot.querySelector('[data-speaker-field="showDescription"]');
        const hasDraft = speakerDraftDirty.has(index);
        if (!hasDraft && document.activeElement !== nameField) nameField.value = speaker.name;
        if (!hasDraft && document.activeElement !== descriptionField) descriptionField.value = speaker.description;
        if (!hasDraft && document.activeElement !== descriptionToggle) descriptionToggle.checked = speaker.showDescription;
        const active = activeIndices.includes(index);
        slot.classList.toggle("is-active", active);
        slot.classList.toggle("is-dirty", hasDraft);
        const updateButton = slot.querySelector("[data-slot-update]");
        if (updateButton) updateButton.hidden = !active || !hasDraft;
        const position = state?.settings?.speakerPositions?.[index] || "center";
        const positionField = slot.querySelector("[data-speaker-position]");
        if (positionField && document.activeElement !== positionField) positionField.value = position;
    });
}

function formatTimer(seconds) {
    const safeSeconds = Math.max(0, Number(seconds) || 0);
    const minutes = Math.floor(safeSeconds / 60);
    const remainder = safeSeconds % 60;
    return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

function formatClock() {
    return new Intl.DateTimeFormat(interfaceLocale(), { hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(new Date());
}

function renderTimer() {
    const timer = state?.timer || {};
    const mode = timer.displayMode || "timer";
    const savedCoverDelay = Number(state?.settings?.autoCoverDelaySeconds);
    const coverDelay = Math.max(0, Math.min(120, Number.isFinite(savedCoverDelay) ? savedCoverDelay : 5));
    const delayUnit = coverDelay === 1 ? uiText("second", "segundo") : uiText("seconds", "segundos");
    elements.timerDisplayMode.value = mode;
    elements.timerDisplay.textContent = mode === "clock" ? formatClock() : formatTimer(mode === "stopwatch" ? timer.elapsedSeconds : timer.remainingSeconds);
    if (document.activeElement !== elements.timerDuration) elements.timerDuration.value = formatTimer(timer.durationSeconds ?? 300);
    elements.durationField.hidden = mode === "clock";
    elements.timerPresets.hidden = mode === "clock";
    elements.timerAutoOption.hidden = mode !== "timer";
    elements.timerAutoCover.checked = timer.autoCover !== false;
    elements.timerAutoCoverLabel.textContent = `${uiText("afterDelay", "Após")} ${coverDelay} ${delayUnit} ${uiText("atZeroShowCover", "em 0:00, mostrar a capa")}`;
    elements.timerStart.disabled = mode === "clock" || timer.status === "running";
    elements.timerPause.disabled = mode === "clock" || timer.status !== "running";
    elements.timerReset.disabled = mode === "clock" || (timer.status === "idle" && Number(timer.remainingSeconds) === Number(timer.durationSeconds || 300) && Number(timer.elapsedSeconds || 0) === 0);
    elements.timerModeHelp.textContent = mode === "stopwatch"
        ? uiText("stopwatchHelp", "O cronômetro conta para cima. Os atalhos acrescentam ou retiram tempo do visor.")
        : mode === "clock"
            ? uiText("clockHelp", "A hora atual acompanha o relógio deste computador e não precisa ser iniciada.")
            : uiText("timerHelp", "O temporizador conta para trás. Altere a duração ou adicione tempo com os atalhos.");
}

function renderActionState() {
    const visible = Boolean(state?.overlay?.visible);
    const mode = state?.overlay?.mode || "";
    const activeIndices = getActiveSpeakerIndices();
    const timerVisible = visible && mode === "timer";
    const programVisible = visible && mode === "part";
    const resourceVisible = visible && mode === "qr";
    const speakersVisible = activeIndices.length > 0;
    const anythingOnAir = visible || activeIndices.length > 0;
    const mediaVisible = visible && ["video", "image"].includes(mode) && Boolean(state?.overlay?.video?.url);
    elements.mediaVisibilityToggle.checked = mediaVisible;
    elements.mediaVisibilityLabel.textContent = mediaVisible ? uiText("onAir", "No ar") : uiText("hidden", "Oculto");
    elements.visibilityToggle.checked = visible;
    elements.visibilityLabel.textContent = visible ? uiText("onAir", "No ar") : uiText("hidden", "Oculto");
    elements.timerVisibilityToggle.checked = timerVisible;
    elements.timerVisibilityLabel.textContent = timerVisible ? uiText("onAir", "No ar") : uiText("hidden", "Oculto");
    elements.programVisibilityToggle.checked = programVisible;
    elements.programVisibilityLabel.textContent = programVisible ? uiText("onAir", "No ar") : uiText("hidden", "Oculta");
    elements.speakersVisibilityToggle.checked = speakersVisible;
    elements.speakersVisibilityLabel.textContent = speakersVisible ? uiText("onAir", "No ar") : uiText("hidden", "Ocultas");
    elements.resourceVisibilityToggle.checked = resourceVisible;
    elements.resourceVisibilityLabel.textContent = resourceVisible ? uiText("onAir", "No ar") : uiText("hidden", "Oculto");
    elements.liveIndicator.classList.toggle("is-visible", anythingOnAir);
    elements.liveIndicator.setAttribute("aria-label", anythingOnAir ? uiText("contentOnAir", "Há conteúdo no ar") : uiText("nothingOnAir", "Nenhum conteúdo no ar"));
    syncPriorityHud();
    [elements.showCover, elements.showSelectedPart, elements.showTimer, elements.showProgramPart, elements.showResource].forEach((button) => {
        if (!button) return;
        const active = visible && mode === button.dataset.mode;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
        if (button === elements.showTimer || button === elements.showProgramPart || button === elements.showResource) button.textContent = active ? uiText("onAirClickHide", "No ar · clique para ocultar") : button === elements.showResource ? uiText("showQrOnObs", "Exibir QR no OBS") : uiText("showOnObs", "Exibir no OBS");
        if (button === elements.showCover || button === elements.showSelectedPart) {
            const label = button.querySelector(".scene-button-label");
            const hint = button.querySelector(".scene-button-hint");
            if (label) label.textContent = active ? uiText("onAir", "No ar") : button.dataset.mode === "cover" ? uiText("showCover", "Exibir capa") : uiText("showPart", "Exibir parte");
            if (hint) hint.textContent = active ? uiText("clickToHide", "Clique para tirar do ar") : button.dataset.mode === "cover" ? uiText("dateAndReading", "Data e leitura") : uiText("selectedProgram", "Programa selecionado");
        }
    });
    elements.hideOverlay.classList.toggle("is-active", !visible);
    if (elements.showSelectedSpeakers) {
        const selected = [...speakerBatchSelection].sort((a, b) => a - b);
        const sameSelection = activeIndices.length > 0 && activeIndices.length === selected.length && activeIndices.every((index) => selected.includes(index));
        elements.showSelectedSpeakers.textContent = sameSelection ? uiText("onAirClickHide", "No ar · clique para ocultar") : uiText("showSelected", "Exibir selecionadas");
        elements.showSelectedSpeakers.classList.toggle("is-active", sameSelection);
        elements.showSelectedSpeakers.setAttribute("aria-pressed", String(sameSelection));
    }
    elements.slotAirButtons.forEach((button) => {
        const index = Number(button.dataset.slotAction);
        const active = activeIndices.includes(index);
        button.classList.toggle("is-active", active);
        button.textContent = active ? uiText("remove", "Remover") : uiText("show", "Exibir");
        button.setAttribute("aria-pressed", String(active));
    });
    renderOnAirPreview(visible, mode, activeIndices);
    renderOnAirRibbon(visible, mode, activeIndices);
}

function getOnAirDescriptor(visible, mode, activeIndices) {
    const hasSpeakers = activeIndices.length > 0;
    let label = uiText("onAir", "No ar");
    let title = "";
    let meta = "";
    if (hasSpeakers) {
        const names = activeIndices.map((index) => state?.overlay?.speakers?.[index]?.name || `LT ${index + 1}`);
        label = activeIndices.length === 1 ? uiText("lowerThird", "Lower third") : `${activeIndices.length} ${uiText("lowerThirds", "lower thirds")}`;
        title = names.join(" · ");
        meta = uiText("peopleIdentification", "Identificação de pessoas");
    }
    else if (mode === "cover") {
        label = uiText("weekCover", "Capa da semana");
        title = state?.meeting?.dateRange || uiText("currentWeek", "Semana atual");
        meta = state?.meeting?.bibleReading || "";
    }
    else if (mode === "part") {
        const part = getActivePart() || getSelectedPart();
        label = uiText("programPart", "Parte do programa");
        title = part?.title || uiText("selectedPart", "Parte selecionada");
        meta = [part?.duration, part?.section].filter(Boolean).join(" · ");
    }
    else if (mode === "timer") {
        const timer = state?.timer || {};
        label = timer.displayMode === "clock" ? uiText("currentTime", "Hora atual") : timer.displayMode === "stopwatch" ? uiText("stopwatch", "Cronômetro") : uiText("timer", "Temporizador");
        title = timer.displayMode === "clock" ? formatClock() : formatTimer(timer.displayMode === "stopwatch" ? timer.elapsedSeconds : timer.remainingSeconds);
        meta = uiText("meetingClock", "Relógio da reunião");
    }
    else if (mode === "video" || mode === "image") {
        const media = state?.overlay?.video || {};
        const isImage = media.mediaType === "image" || mode === "image";
        label = isImage ? uiText("image", "Imagem") : uiText("media", "Mídia");
        title = media.title || (isImage ? uiText("image", "Imagem") : uiText("video", "Vídeo"));
        meta = isImage
            ? uiText("imageOnAir", "Imagem em exibição")
            : media.playing ? uiText("playing", "Reproduzindo") : uiText("paused", "Pausado");
    }
    else if (mode === "qr") {
        label = uiText("qrCode", "Código QR");
        title = state?.overlay?.resource?.title || uiText("materialForReading", "Material para leitura");
        meta = state?.overlay?.resource?.subtitle || uiText("readOnSite", "Leia no site");
    }
    return { hasOutput: visible || hasSpeakers, hasSpeakers, label, title, meta };
}

function renderOnAirPreview(visible, mode, activeIndices) {
    const output = getOnAirDescriptor(visible, mode, activeIndices);
    elements.onAirPreview.hidden = !output.hasOutput;
    if (elements.onAirPreview.hidden) return;
    const { hasSpeakers, label, title, meta } = output;
    elements.onAirPreviewStage.dataset.mode = hasSpeakers ? "speaker" : mode;
    elements.onAirPreviewLabel.textContent = label;
    elements.onAirPreviewTitle.textContent = title;
    elements.onAirPreviewMeta.textContent = meta;
    elements.onAirPreviewText.textContent = `${label}: ${title}`;
}

function renderOnAirRibbon(visible, mode, activeIndices) {
    if (!elements.onAirRibbon) return;
    const output = getOnAirDescriptor(visible, mode, activeIndices);
    const showRibbon = output.hasOutput && !presentationInViewport;
    elements.onAirRibbon.hidden = !showRibbon;
    elements.onAirRibbon.classList.toggle("is-visible", showRibbon);
    document.body.classList.toggle("has-on-air-ribbon", showRibbon);
    scheduleSectionNavigationUpdate();
    if (!showRibbon) return;
    elements.onAirRibbonLabel.textContent = output.label;
    elements.onAirRibbonTitle.textContent = output.title || uiText("activeContent", "Conteúdo ativo");
}

let mediaDownloadHideTimer = 0;

function formatDownloadEta(seconds) {
    const value = Number(seconds);
    if (!Number.isFinite(value) || value < 0) return "";
    if (value < 60) return uiTextFormat("mediaDownloadEtaSeconds", "{count} s restantes", { count: Math.max(1, Math.round(value)) });
    return uiTextFormat("mediaDownloadEtaMinutes", "cerca de {count} min restantes", { count: Math.max(1, Math.round(value / 60)) });
}

// Background download of the meeting videos: a notification-style card with percentage and
// estimated time, shown only while something is actually being downloaded.
function renderMediaDownload(download) {
    const toast = elements.mediaDownloadToast;
    if (!toast) return;
    const status = download?.status || "idle";
    window.clearTimeout(mediaDownloadHideTimer);
    if (status === "idle") { toast.hidden = true; return; }
    const percent = Math.max(0, Math.min(100, Number(download.percent) || 0));
    toast.hidden = false;
    toast.classList.toggle("is-error", status === "error");
    toast.classList.toggle("is-done", status === "done");
    elements.mediaDownloadPercent.textContent = status === "done" ? "100%" : `${percent}%`;
    elements.mediaDownloadBar.style.setProperty("--download-level", `${status === "done" ? 100 : percent}%`);
    if (status === "running") {
        elements.mediaDownloadTitle.textContent = uiText("mediaDownloadTitle", "Baixando mídias");
        const counter = download.fileCount > 0
            ? uiTextFormat("mediaDownloadCounter", "{index} de {count}", { index: Math.max(1, download.fileIndex || 1), count: download.fileCount })
            : "";
        elements.mediaDownloadMeta.textContent = [counter, download.title, formatDownloadEta(download.etaSeconds)].filter(Boolean).join(" · ");
    }
    else {
        elements.mediaDownloadTitle.textContent = status === "done"
            ? uiText("mediaDownloadDone", "Mídias salvas neste computador")
            : uiText("mediaDownloadFailed", "Download das mídias incompleto");
        elements.mediaDownloadMeta.textContent = status === "error" ? String(download.message || "") : "";
        mediaDownloadHideTimer = window.setTimeout(() => { toast.hidden = true; }, status === "done" ? 6000 : 12000);
    }
}

function renderStartupStatus(startup = {}) {
    const status = startup.status || "idle";
    const visible = status === "preparing" || status === "error";
    elements.startupStatus.hidden = !visible;
    if (!visible) return;
    const progress = Math.max(0, Math.min(100, Number(startup.progress) || 0));
    elements.startupStatusMessage.textContent = localizeLoadingMessage(startup.message || uiText("preparingData", "Preparando dados..."));
    elements.startupStatusPercent.textContent = `${progress}%`;
    elements.startupProgressBar.style.setProperty("--startup-level", `${progress}%`);
    if (!elements.loadingLayer.hidden && status === "preparing") updateLoadingProgress(progress, startup.message);
    elements.startupStatus.classList.toggle("is-error", status === "error");
}

function searchNormalize(value) {
    return String(value || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase(interfaceLocale());
}

function addSearchEntry(entries, entry) {
    const title = String(entry.title || "").trim();
    if (!title) return;
    entries.push({
        ...entry,
        title,
        search: searchNormalize([title, entry.meta, entry.keywords, entry.category].filter(Boolean).join(" "))
    });
}

function buildCommandPaletteIndex() {
    const entries = [];
    const parts = Array.isArray(state?.meeting?.program) ? state.meeting.program : [];
    parts.forEach((part, index) => {
        addSearchEntry(entries, {
            id: `part:${part.id || index}`,
            kind: "program",
            refId: part.id,
            title: part.title || uiText("partTitle", "Título da parte"),
            meta: [part.section, part.detail, part.duration].filter(Boolean).join(" · "),
            keywords: [part.number, part.reference, part.study?.book, part.study?.chapter, part.study?.subject].filter(Boolean).join(" "),
            category: "program"
        });
    });

    const mediaItems = typeof availableMedia === "function"
        ? availableMedia({ includeUnavailable: true })
        : (typeof mediaItemsForActiveWeek === "function" ? mediaItemsForActiveWeek(state?.mediaItems, state?.meeting) : (Array.isArray(state?.mediaItems) ? state.mediaItems : []));
    mediaItems.forEach((item, index) => {
        const context = typeof mediaContext === "function" ? mediaContext(item) : {};
        addSearchEntry(entries, {
            id: `media:${item.id || index}`,
            kind: "media",
            refId: item.id,
            title: item.title || uiText("untitled", "Sem título"),
            meta: [context.section, context.partLabel, item.type === "image" ? uiText("image", "Imagem") : uiText("video", "Vídeo"), item.warning].filter(Boolean).join(" · "),
            keywords: [context.book, context.reference, item.description, item.sourceUrl, item.url].filter(Boolean).join(" "),
            category: "media"
        });
    });

    const resourceEntries = [];
    if (typeof recognizedResources === "function") resourceEntries.push(...recognizedResources());
    const customResources = Array.isArray(state?.settings?.qrCustomItems) ? state.settings.qrCustomItems : [];
    resourceEntries.push(...customResources);
    const resourceIds = new Set();
    resourceEntries.forEach((resource, index) => {
        const id = String(resource?.id || `resource-${index}`);
        if (resourceIds.has(id)) return;
        resourceIds.add(id);
        addSearchEntry(entries, {
            id: `resource:${id}`,
            kind: "resource",
            refId: id,
            title: resource?.title || uiText("qrCode", "Código QR"),
            meta: [resource?.label, resource?.subtitle].filter(Boolean).join(" · "),
            keywords: [resource?.url, resource?.caption].filter(Boolean).join(" "),
            category: "qrCode"
        });
    });

    const speakers = normalizeSpeakers(state?.overlay?.speakers, state?.overlay?.speaker);
    speakers.forEach((speaker, index) => {
        if (!speaker.name && !speaker.description) return;
        addSearchEntry(entries, {
            id: `speaker:${index}`,
            kind: "speaker",
            refId: String(index),
            title: speaker.name || `${uiText("lowerThird", "Lower third")} ${index + 1}`,
            meta: speaker.description || uiText("peopleIdentification", "Identificação de pessoas"),
            keywords: `${index + 1} ${uiText("lowerThird", "Lower third")}`,
            category: "lowerThird"
        });
    });

    const pages = [
        ["general", "Geral"], ["panels", "Painéis"], ["layout", "Grade e painel"],
        ["lower-thirds", "Lower thirds"], ["qr-codes", "Códigos QR"], ["graphs", "Gráficos"],
        ["sources", "Fontes"], ["operation", uiText("operationEyebrow", "Operação")],
        ["shortcuts", "Atalhos"], ["reset", "Restaurar"]
    ];
    pages.forEach(([page, label]) => addSearchEntry(entries, {
        id: `settings:${page}`,
        kind: "settings",
        refId: page,
        title: label,
        meta: uiText("searchSettingsMeta", "Abrir configurações"),
        keywords: uiText("settings", "Configurações"),
        category: "settings"
    }));

    const commands = [
        ["nextCue", uiText("nextCue", "Próxima deixa"), uiText("nextCueSearchMeta", "Preparar a próxima parte")],
        ["openPreflight", uiText("preflight", "Checklist"), uiText("preflightSearchMeta", "Verificar a reunião antes de começar")],
        ["toggleMultiview", uiText("multiview", "Multiview"), uiText("multiviewSearchMeta", "Abrir prévia e programa")],
        ["timelineReset", uiText("timelineReset", "Reiniciar linha do tempo"), uiText("timelineResetSearchMeta", "Limpar o marco de início")],
        ["openSettings", uiText("settings", "Configurações"), uiText("settingsSearchMeta", "Personalizar o painel")]
    ];
    if (state?.overlay?.video?.url) {
        commands.push(
            ["mediaPlayPause", uiText("mediaPlayPauseShortcut", "Reproduzir ou pausar midia"), uiText("mediaShortcutSearchMeta", "Controle da midia ativa")],
            ["mediaRewind10", uiText("mediaRewind10Shortcut", "Voltar 10 segundos"), uiText("mediaShortcutSearchMeta", "Controle da midia ativa")],
            ["mediaForward15", uiText("mediaForward15Shortcut", "Avancar 15 segundos"), uiText("mediaShortcutSearchMeta", "Controle da midia ativa")],
            ["mediaStop", uiText("mediaStopShortcut", "Parar midia"), uiText("mediaShortcutSearchMeta", "Controle da midia ativa")],
            ["mediaTitle", uiText("mediaTitleShortcut", "Alternar titulo da imagem"), uiText("mediaShortcutSearchMeta", "Disponivel para imagem ativa")]
        );
    }
    commands.forEach(([action, title, meta]) => addSearchEntry(entries, {
        id: `command:${action}`,
        kind: "command",
        refId: action,
        title,
        meta,
        keywords: [action, "Ctrl K", "Enter"].join(" "),
        category: "command"
    }));

    const openingSong = state?.meeting?.openingSong;
    if (openingSong?.number || openingSong?.title) addSearchEntry(entries, {
        id: `song:${openingSong.number || "opening"}`,
        kind: "song",
        refId: String(openingSong.number || ""),
        title: songDisplayTitle(openingSong),
        meta: uiText("openingSong", "Cântico de abertura"),
        keywords: uiText("songs", "Cânticos"),
        category: "songs"
    });
    weekendSongCatalog.slice(0, 150).forEach((song) => addSearchEntry(entries, {
        id: `song:${song.number}`,
        kind: "song",
        refId: String(song.number),
        title: songDisplayTitle(song),
        meta: uiText("songs", "Cânticos"),
        keywords: `${song.number} ${song.title || ""}`,
        category: "songs"
    }));
    return entries;
}

function searchCategoryLabel(entry) {
    const labels = {
        program: uiText("program", "Programa"),
        media: uiText("media", "Mídia"),
        qrCode: uiText("qrCode", "Código QR"),
        lowerThird: uiText("lowerThird", "Lower third"),
        settings: uiText("settings", "Configurações"),
        command: uiText("command", "Comando"),
        songs: uiText("songs", "Cânticos")
    };
    return labels[entry.category] || uiText("searchResult", "Resultado");
}

function focusOperationControl(id) {
    closeDialog(elements.commandPaletteDialog);
    window.setTimeout(() => document.getElementById(id)?.focus(), 190);
}

function activateCommandPaletteResult(entry) {
    if (!entry) return;
    const dialog = elements.commandPaletteDialog;
    if (entry.kind === "program") {
        const part = (state?.meeting?.program || []).find((item) => String(item.id) === String(entry.refId));
        closeDialog(dialog);
        if (part) selectProgramPart(part);
        window.setTimeout(() => locateDockSection("program", "center"), 190);
        return;
    }
    if (entry.kind === "media") {
        const mediaSource = document.getElementById("mediaSource");
        if (mediaSource) mediaSource.value = entry.refId;
        if (typeof renderMediaSource === "function") renderMediaSource();
        closeDialog(dialog);
        window.setTimeout(() => locateDockSection("media", "center"), 190);
        return;
    }
    if (entry.kind === "speaker") {
        closeDialog(dialog);
        window.setTimeout(() => {
            locateDockSection("speakers", "center");
            document.querySelector(`[data-speaker-field="name"][data-index="${controlToken(entry.refId, "0")}"]`)?.focus();
        }, 190);
        return;
    }
    if (entry.kind === "resource") {
        closeDialog(dialog);
        window.setTimeout(() => locateDockSection("resource", "center"), 190);
        return;
    }
    if (entry.kind === "song") {
        closeDialog(dialog);
        window.setTimeout(() => openWeekendSongPicker(), 190);
        return;
    }
    if (entry.kind === "settings") {
        closeDialog(dialog);
        window.setTimeout(() => {
            openSettingsDialog();
            setSettingsPage(entry.refId);
        }, 190);
        return;
    }
    if (entry.kind === "command") {
        closeDialog(dialog);
        switch (entry.refId) {
            case "nextCue": focusOperationControl("smartNextCue"); break;
            case "openPreflight": openPreflightDialog(); break;
            case "toggleMultiview": toggleMultiviewPanel(); break;
            case "timelineReset": focusOperationControl("timelineReset"); break;
            case "openSettings": window.setTimeout(() => openSettingsDialog(), 190); break;
            case "mediaPlayPause": runShortcut("mediaPlayPause"); break;
            case "mediaRewind10": runShortcut("mediaRewind10"); break;
            case "mediaForward15": runShortcut("mediaForward15"); break;
            case "mediaStop": runShortcut("mediaStop"); break;
            case "mediaTitle": runShortcut("mediaTitle"); break;
            default: break;
        }
    }
}

function renderCommandPaletteResults(query = "") {
    if (!elements.commandPaletteResults) return;
    const normalizedQuery = searchNormalize(query.trim());
    const cacheKey = [state?.revision || 0, interfaceLocale(), state?.settings?.meetingMode || "auto", state?.overlay?.video?.url ? "media" : "no-media", weekendSongCatalog.length].join("|");
    if (commandPaletteIndexCache.key !== cacheKey) {
        commandPaletteIndexCache = { key: cacheKey, entries: buildCommandPaletteIndex() };
    }
    const entries = commandPaletteIndexCache.entries;
    const matches = normalizedQuery
        ? entries.filter((entry) => entry.search.includes(normalizedQuery)).slice(0, 30)
        : entries.filter((entry) => entry.kind === "command").slice(0, 8);
    commandPaletteResults = matches;
    commandPaletteIndex = matches.length ? Math.min(Math.max(commandPaletteIndex, 0), matches.length - 1) : -1;
    elements.commandPaletteResults.replaceChildren();
    elements.commandPaletteEmpty.hidden = matches.length > 0;
    elements.commandPaletteEmpty.textContent = normalizedQuery
        ? uiText("searchNoResults", "Nenhum resultado encontrado.")
        : uiText("searchEmpty", "Digite uma palavra para começar.");
    const fragment = document.createDocumentFragment();
    matches.forEach((entry, index) => {
        const result = document.createElement("button");
        result.type = "button";
        result.className = "command-palette-result";
        result.id = `command-palette-result-${controlToken(entry.id, String(index))}`;
        result.dataset.commandIndex = String(index);
        result.setAttribute("role", "option");
        result.setAttribute("aria-selected", String(index === commandPaletteIndex));
        const category = document.createElement("span");
        category.className = "command-palette-result-category";
        category.textContent = searchCategoryLabel(entry);
        const copy = document.createElement("span");
        copy.className = "command-palette-result-copy";
        const title = document.createElement("strong");
        title.textContent = entry.title;
        const meta = document.createElement("small");
        meta.textContent = entry.meta || "";
        copy.append(title, meta);
        const arrow = document.createElement("span");
        arrow.className = "command-palette-result-arrow";
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = "›";
        result.append(category, copy, arrow);
        fragment.append(result);
    });
    elements.commandPaletteResults.append(fragment);
}

function updateCommandPaletteActiveResult() {
    elements.commandPaletteResults?.querySelectorAll("[data-command-index]").forEach((result) => {
        const active = Number(result.dataset.commandIndex) === commandPaletteIndex;
        result.setAttribute("aria-selected", String(active));
        if (active) result.scrollIntoView({ block: "nearest" });
    });
}

function openCommandPalette(source = document.activeElement) {
    const dialog = elements.commandPaletteDialog;
    if (!dialog) return;
    commandPaletteIndex = -1;
    if (elements.commandPaletteInput) elements.commandPaletteInput.value = "";
    renderCommandPaletteResults("");
    showDialog(dialog, source);
    window.setTimeout(() => elements.commandPaletteInput?.focus(), 0);
}

function scheduleCommandPaletteSearch() {
    window.clearTimeout(commandPaletteSearchTimer);
    commandPaletteSearchTimer = window.setTimeout(() => {
        commandPaletteIndex = -1;
        renderCommandPaletteResults(elements.commandPaletteInput?.value || "");
    }, 80);
}

function operationSettings(settings = state?.settings || {}) {
    const numberOr = (value, fallback) => {
        if (value === null || value === undefined || value === "") return fallback;
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : fallback;
    };
    return {
        timelineEnabled: settings.timelineEnabled !== false,
        timelineAutomatic: settings.timelineAutomatic !== false,
        timelineOpeningSeconds: Math.max(30, Math.min(3600, numberOr(settings.timelineOpeningSeconds, 300))),
        timelineAutoPrepare: settings.timelineAutoPrepare !== false,
        timelineAutoStartOnHide: settings.timelineAutoStartOnHide !== false,
        mediaDownloadEnabled: settings.mediaDownloadEnabled !== false,
        timelineSongCompletePercent: Math.max(50, Math.min(100, numberOr(settings.timelineSongCompletePercent, 90))),
        timelinePrepareLeadSeconds: Math.max(0, Math.min(300, numberOr(settings.timelinePrepareLeadSeconds, 15))),
        timelinePrepareAfterHideSeconds: Math.max(0, Math.min(3600, numberOr(settings.timelinePrepareAfterHideSeconds, 300))),
        timelineUnknownPolicy: settings.timelineUnknownPolicy === "indeterminate" ? "indeterminate" : "exclude",
        timelinePacingToleranceSeconds: Math.max(5, Math.min(300, numberOr(settings.timelinePacingToleranceSeconds, 30))),
        timelinePacingWarningSeconds: Math.max(30, Math.min(1800, Math.max(numberOr(settings.timelinePacingWarningSeconds, 120), numberOr(settings.timelinePacingToleranceSeconds, 30)))),
        multiviewEnabled: settings.multiviewEnabled !== false,
        preflightEnabled: settings.preflightEnabled !== false,
        touchGestures: settings.touchGestures === true,
        touchLongPressMs: Math.max(500, Math.min(3000, Number(settings.touchLongPressMs) || 1000)),
        touchSwipeThreshold: Math.max(48, Math.min(180, Number(settings.touchSwipeThreshold) || 72)),
        waveformMarkers: settings.waveformMarkers === "off" ? "off" : "auto"
    };
}

function operationPreviewUrl(value) {
    const url = String(value || "").trim();
    if (/^https:\/\//i.test(url)) return url;
    if (/^\/(?:cache|media|assets)\//i.test(url)) return url;
    return "";
}

const failedOperationImages = new Map();
const OPERATION_IMAGE_RETRY_MS = 30000;

function setOperationImage(image, url, alt = "") {
    if (!image) return;
    const safeUrl = operationPreviewUrl(url);
    if (!safeUrl) {
        image.hidden = true;
        image.removeAttribute("src");
        image.alt = "";
        return;
    }
    const failedAt = failedOperationImages.get(safeUrl);
    if (failedAt !== undefined && Date.now() - failedAt < OPERATION_IMAGE_RETRY_MS) {
        image.hidden = true;
        image.removeAttribute("src");
        image.alt = "";
        return;
    }
    image.alt = alt;
    image.hidden = false;
    image.onerror = () => {
        failedOperationImages.set(safeUrl, Date.now());
        image.hidden = true;
        image.removeAttribute("src");
    };
    if (image.getAttribute("src") !== safeUrl) image.setAttribute("src", safeUrl);
}

function timelinePartLabel(part, index) {
    const number = part?.number || part?.partNumber || index + 1;
    const title = String(part?.title || uiText("partTitle", "Título da parte"));
    return title.startsWith(`${number}.`) ? title : `${number}. ${title}`;
}

function timelineSongItems() {
    const meeting = state?.meeting || {};
    const candidates = [];
    const catalogByNumber = new Map((Array.isArray(weekendSongCatalog) ? weekendSongCatalog : [])
        .filter((song) => Number(song?.number) > 0)
        .map((song) => [String(song.number), song]));
    const add = (song, source = "official") => {
        if (!song || (!song.number && !song.title)) return;
        const catalogSong = catalogByNumber.get(String(song.number || ""));
        const duration = Number(song.duration) > 0 ? Number(song.duration) : Number(catalogSong?.duration) || 0;
        candidates.push({
            ...song,
            source,
            duration,
            title: song.title || catalogSong?.title || ""
        });
    };
    add(meeting.openingSong, "opening");
    (Array.isArray(meeting.songs) ? meeting.songs : []).forEach((song) => add(song));
    (Array.isArray(meeting.watchtower?.songs) ? meeting.watchtower.songs : []).forEach((song) => add(song));
    (Array.isArray(meeting.mediaLibrary) ? meeting.mediaLibrary : [])
        .filter((item) => String(item?.role || "").toLowerCase().includes("song"))
        .forEach((song) => add(song));
    const unique = new Map();
    candidates.forEach((song, index) => {
        const number = String(song.number || "").trim();
        const occurrence = String(song.occurrence ?? "").trim();
        const canonicalIdentity = number
            ? `official-song:${/^[0-9]+$/.test(occurrence) ? Number(occurrence) : 0}:${number}`
            : `song:${index}`;
        const identity = String(song.id || song.sourceId || canonicalIdentity);
        const key = number ? `number:${number}:${occurrence}` : identity;
        if (!unique.has(key)) unique.set(key, { ...song, id: identity });
    });
    return [...unique.values()].sort((left, right) => {
        const a = Number(left.sourceOrder ?? left.editorialOrder ?? left.displayOrder ?? 0);
        const b = Number(right.sourceOrder ?? right.editorialOrder ?? right.displayOrder ?? 0);
        return (Number.isFinite(a) ? a : 0) - (Number.isFinite(b) ? b : 0);
    });
}

function timelineItems() {
    const settings = operationSettings();
    const parts = Array.isArray(state?.meeting?.program) ? state.meeting.program : [];
    const songs = timelineSongItems();
    const serverSchedule = Array.isArray(state?.operation?.timeline?.schedule)
        ? state.operation.timeline.schedule.filter((item) => item && item.id)
        : [];
    if (serverSchedule.length) {
        return serverSchedule.map((item, index) => {
            const part = parts.find((candidate) => String(candidate?.id || "") === String(item.partId || item.id)) || null;
            const song = songs.find((candidate) => String(candidate?.id || "") === String(item.id)) || null;
            const duration = Math.max(0, Number(item.durationSeconds) || 0);
            return {
                ...item,
                id: String(item.id),
                kind: String(item.kind || "part"),
                title: String(item.title || part?.title || songDisplayTitle(song) || uiText("partTitle", "Título da parte")),
                duration,
                known: item.durationKnown === true || duration > 0,
                part,
                song,
                index,
                sectionKey: String(item.sectionKey || part?.sectionKey || (song ? "song" : "neutral"))
            };
        });
    }
    const openingSong = songs.find((song) => song.source === "opening" || Number(song.occurrence) === 0 || Number(song.sourceOrder) < 0);
    const items = [];
    if (openingSong) items.push({
        id: String(openingSong.id || "opening-song"),
        kind: "song",
        title: songDisplayTitle(openingSong),
        duration: Number(openingSong.duration) || parseDuration(openingSong.duration),
        known: Boolean(Number(openingSong.duration) || parseDuration(openingSong.duration)),
        song: openingSong
    });
    items.push({
        id: "opening-comments",
        kind: "opening",
        title: uiText("timelineOpeningTitle", "Comentarios iniciais"),
        duration: settings.timelineOpeningSeconds,
        known: true
    });

    const unplacedSongs = songs.filter((song) => song !== openingSong);
    const hasEditorialParts = parts.some((part) => {
        const value = part?.editorialOrder ?? part?.sourceOrder;
        return value !== null && value !== undefined && String(value).trim() !== "" && Number.isFinite(Number(value));
    });
    const hasEditorialSongs = unplacedSongs.some((song) => {
        const value = song?.sourceOrder ?? song?.editorialOrder;
        return value !== null && value !== undefined && String(value).trim() !== "" && Number.isFinite(Number(value));
    });
    if (hasEditorialParts && hasEditorialSongs) {
        const events = [];
        parts.forEach((part, index) => {
            const value = part?.editorialOrder ?? part?.sourceOrder;
            const order = Number(value);
            events.push({ kind: "part", value: Number.isFinite(order) ? order : Number.MAX_SAFE_INTEGER - parts.length + index, index, part });
        });
        unplacedSongs.forEach((song, index) => {
            const value = song?.sourceOrder ?? song?.editorialOrder;
            const order = Number(value);
            events.push({ kind: "song", value: Number.isFinite(order) ? order : Number.MAX_SAFE_INTEGER - unplacedSongs.length + index, index, song });
        });
        events.sort((left, right) => left.value - right.value
            || (left.kind === right.kind ? left.index - right.index : left.kind === "part" ? -1 : 1));
        events.forEach((event) => {
            if (event.kind === "part") {
                const duration = parseDuration(event.part?.duration);
                items.push({
                    id: String(event.part?.id || `part-${event.index}`),
                    kind: "part",
                    title: timelinePartLabel(event.part, event.index),
                    duration,
                    known: duration > 0,
                    part: event.part,
                    index: event.index
                });
                return;
            }
            const duration = Number(event.song?.duration) || parseDuration(event.song?.duration);
            items.push({
                id: String(event.song?.id || event.song?.sourceId || `song-${event.index}`),
                kind: "song",
                title: songDisplayTitle(event.song),
                duration,
                known: Boolean(duration),
                song: event.song
            });
        });
        return items;
    }

    const songsAfterPart = new Map();
    let fallbackPartIndex = 0;
    unplacedSongs.forEach((song) => {
        const explicitPartIndex = parts.findIndex((part) =>
            String(part?.id || "") === String(song?.partId || "")
            || (String(song?.partId || "") === "weekend-study" && /-study$/i.test(String(part?.id || "")))
        );
        const occurrence = Number(song?.occurrence);
        const targetIndex = explicitPartIndex >= 0
            ? explicitPartIndex
            : Number.isInteger(occurrence) && occurrence > 0
                ? Math.min(parts.length - 1, occurrence - 1)
                : Math.min(parts.length - 1, fallbackPartIndex++);
        const bucket = songsAfterPart.get(targetIndex) || [];
        bucket.push(song);
        songsAfterPart.set(targetIndex, bucket);
    });

    parts.forEach((part, index) => {
        const duration = parseDuration(part?.duration);
        items.push({
            id: String(part?.id || `part-${index}`),
            kind: "part",
            title: timelinePartLabel(part, index),
            duration,
            known: duration > 0,
            part,
            index
        });
        (songsAfterPart.get(index) || []).forEach((song, songIndex) => items.push({
            id: String(song.id || song.sourceId || `song-${index}-${songIndex}`),
            kind: "song",
            title: songDisplayTitle(song),
            duration: Number(song.duration) || parseDuration(song.duration),
            known: Boolean(Number(song.duration) || parseDuration(song.duration)),
            song
        }));
    });
    if (!parts.length) unplacedSongs.forEach((song, index) => items.push({
        id: String(song.id || song.sourceId || `song-${index}`),
        kind: "song",
        title: songDisplayTitle(song),
        duration: Number(song.duration) || parseDuration(song.duration),
        known: Boolean(Number(song.duration) || parseDuration(song.duration)),
        song
    }));
    return items;
}

function renderTimelineTrack() {
    const track = elements.timelineTrack;
    if (!track) return;
    const items = timelineItems();
    const selectedId = String(state?.overlay?.selectedPartId || "");
    const activeId = String(state?.operation?.timeline?.activeItemId || "");
    const expectedId = String(state?.operation?.timeline?.expectedItemId || "");
    track.replaceChildren();
    const fragment = document.createDocumentFragment();
    items.forEach((item) => {
        const segment = item.kind === "part" ? document.createElement("button") : document.createElement("div");
        segment.setAttribute("role", "listitem");
        if (item.kind === "part") segment.type = "button";
        segment.className = "timeline-segment";
        segment.dataset.section = String(item.sectionKey || item.part?.sectionKey || (item.kind === "song" ? "song" : "neutral"));
        segment.dataset.kind = String(item.kind || "part");
        segment.dataset.durationKnown = String(Boolean(item.known));
        segment.dataset.timelineId = item.id;
        if (item.kind === "part") segment.dataset.partId = item.id;
        segment.style.setProperty("--timeline-weight", String(Math.max(1, item.duration || 1)));
        if (item.id === activeId) segment.setAttribute("aria-current", "step");
        else if (item.kind === "part" && item.id === selectedId) segment.setAttribute("aria-current", "location");
        if (item.id === expectedId) segment.dataset.expected = "true";
        segment.title = item.title;
        segment.setAttribute("aria-label", `${item.title}${item.known ? `, ${formatTime(item.duration)}` : ""}`);
        const number = document.createElement("span");
        number.className = "timeline-segment-number";
        number.textContent = item.kind === "part"
            ? String(item.part?.number || item.part?.partNumber || item.index + 1)
            : item.kind === "song" ? "S" : "•";
        const title = document.createElement("span");
        title.className = "timeline-segment-title";
        title.textContent = item.title;
        const duration = document.createElement("small");
        duration.textContent = item.known ? formatTime(item.duration) : uiText("timelineUnknownDuration", "-");
        segment.append(number, title, duration);
        if (item.kind === "part") segment.addEventListener("click", () => selectProgramPart(item.part));
        fragment.append(segment);
    });
    track.append(fragment);
    track.hidden = !items.some((item) => item.kind === "part" || item.kind === "song");
}

function renderLegacyTimelineTrack() {
    const track = elements.timelineTrack;
    if (!track) return;
    const parts = Array.isArray(state?.meeting?.program) ? state.meeting.program : [];
    const selectedId = String(state?.overlay?.selectedPartId || "");
    track.replaceChildren();
    const fragment = document.createDocumentFragment();
    parts.forEach((part, index) => {
        const segment = document.createElement("button");
        segment.type = "button";
        segment.className = "timeline-segment";
        segment.dataset.section = String(part?.sectionKey || "neutral");
        segment.dataset.partId = String(part?.id || index);
        segment.style.setProperty("--timeline-weight", String(Math.max(1, parseDuration(part?.duration) || 1)));
        segment.setAttribute("aria-current", String(String(part?.id) === selectedId));
        segment.title = timelinePartLabel(part, index);
        const number = document.createElement("span");
        number.className = "timeline-segment-number";
        number.textContent = String(part?.number || part?.partNumber || index + 1);
        const title = document.createElement("span");
        title.className = "timeline-segment-title";
        title.textContent = String(part?.title || uiText("partTitle", "Título da parte"));
        const duration = document.createElement("small");
        duration.textContent = part?.duration || uiText("notAvailable", "-");
        segment.append(number, title, duration);
        segment.addEventListener("click", () => selectProgramPart(part));
        fragment.append(segment);
    });
    track.append(fragment);
    track.hidden = parts.length === 0;
}

function timelineOffsetLabel(seconds) {
    const amount = Math.abs(Number(seconds) || 0);
    if (amount < 1) return "0";
    const rounded = Math.round(amount);
    const value = rounded >= 60 ? formatTimer(rounded) : `${rounded}s`;
    return seconds >= 0 ? `+${value}` : `-${value}`;
}

function renderLegacyTimelinePacing() {
    const settings = operationSettings();
    if (!elements.timelinePacing || !elements.timelineStatus) return;
    if (!settings.timelineEnabled) {
        elements.timelinePacing.textContent = uiText("disabled", "Desativada");
        elements.timelineStatus.textContent = uiText("timelineDisabled", "A linha do tempo está desativada nas configurações.");
        return;
    }
    const timeline = state?.operation?.timeline || {};
    const startedAt = Date.parse(String(timeline.startedAt || ""));
    const parts = Array.isArray(state?.meeting?.program) ? state.meeting.program : [];
    const anchorIndex = parts.findIndex((part) => String(part?.id) === String(timeline.anchorPartId || ""));
    const selectedIndex = parts.findIndex((part) => String(part?.id) === String(state?.overlay?.selectedPartId || ""));
    if (!Number.isFinite(startedAt) || anchorIndex < 0) {
        elements.timelinePacing.className = "operation-status";
        elements.timelinePacing.textContent = uiText("timelineNotStarted", "Não iniciada");
        elements.timelineStatus.textContent = uiText("timelineStartHint", "Selecione uma parte para acompanhar o ritmo.");
        elements.timelineReset.disabled = true;
        return;
    }
    const targetIndex = selectedIndex >= anchorIndex ? selectedIndex : anchorIndex;
    const knownDurations = parts.slice(anchorIndex, targetIndex).map((part) => parseDuration(part?.duration)).filter((value) => value > 0);
    const expected = knownDurations.reduce((sum, value) => sum + value, 0);
    const elapsed = Math.max(0, (Date.now() - startedAt) / 1000);
    const hasSchedule = knownDurations.length > 0;
    const delta = elapsed - expected;
    elements.timelineReset.disabled = false;
    elements.timelinePacing.className = `operation-status ${hasSchedule ? (delta > 30 ? "is-late" : delta < -30 ? "is-early" : "is-on-time") : "is-unknown"}`;
    elements.timelinePacing.textContent = hasSchedule
        ? delta > 30
            ? uiTextFormat("timelineLate", "Atrasada {offset}", { offset: timelineOffsetLabel(delta) })
            : delta < -30
                ? uiTextFormat("timelineEarly", "Adiantada {offset}", { offset: timelineOffsetLabel(delta) })
                : uiText("timelineOnTime", "No ritmo")
        : uiText("timelineNoDurations", "Sem duração");
    const started = new Date(startedAt).toLocaleTimeString(interfaceLocale(), { hour: "2-digit", minute: "2-digit" });
    const currentPart = parts[targetIndex];
    elements.timelineStatus.textContent = uiTextFormat("timelineStartedStatus", "Iniciada às {time} · {part}", { time: started, part: currentPart ? timelinePartLabel(currentPart, targetIndex) : uiText("selectedPart", "Parte selecionada") });
}

function updateTimelinePacing() {
    const settings = operationSettings();
    if (!elements.timelinePacing || !elements.timelineStatus) return;
    if (!settings.timelineEnabled) {
        elements.timelinePacing.className = "operation-status is-unknown";
        elements.timelinePacing.textContent = uiText("disabled", "Desativada");
        elements.timelineStatus.textContent = uiText("timelineDisabled", "A linha do tempo esta desativada nas configuracoes.");
        elements.timelineReset.disabled = true;
        return;
    }
    const timeline = state?.operation?.timeline || {};
    const phase = String(timeline.phase || "idle");
    const hasSession = Boolean(String(timeline.sessionId || "").trim()) && phase !== "idle";
    if (!settings.timelineAutomatic) {
        elements.timelinePacing.className = "operation-status is-unknown";
        elements.timelinePacing.textContent = uiText("timelineAutomaticDisabled", "Ritmo automatico desativado");
        elements.timelineStatus.textContent = uiText("timelineAutoHint", "O ritmo comeca quando o primeiro temporizador e iniciado.");
        elements.timelineReset.disabled = true;
        return;
    }
    if (!hasSession) {
        elements.timelinePacing.className = "operation-status";
        elements.timelinePacing.textContent = uiText("timelineNotStarted", "Nao iniciada");
        elements.timelineStatus.textContent = uiText("timelineWaitingForTimer", "Aguardando o primeiro temporizador.");
        elements.timelineReset.disabled = true;
        return;
    }
    const items = timelineItems();
    const active = items.find((item) => item.id === String(timeline.activeItemId || ""));
    const expected = items.find((item) => item.id === String(timeline.expectedItemId || ""));
    const baseActual = Math.max(0, Number(timeline.actualCompletedSeconds) || 0);
    const basePlanned = Math.max(0, Number(timeline.completedSeconds) || 0);
    const unknownSegments = Math.max(0, Number(timeline.unknownSegmentCount) || 0);
    let segmentElapsed = Math.max(0, Number(timeline.segmentElapsedSeconds) || 0);
    if (["running", "media"].includes(phase) && timeline.activeStartedAt) {
        const started = Date.parse(String(timeline.activeStartedAt));
        // Ignore sessions left behind from another day instead of counting days of "delay".
        if (Number.isFinite(started) && Date.now() - started < 8 * 3600 * 1000) segmentElapsed += Math.max(0, (Date.now() - started) / 1000);
    }
    segmentElapsed = Math.max(0, Math.floor(segmentElapsed));
    const actualCompleted = baseActual + segmentElapsed;
    const plannedCompleted = basePlanned + (active?.known ? Math.min(segmentElapsed, active.duration) : 0);
    const canPace = Boolean(active?.known) || (phase === "ready" && basePlanned > 0);
    const delta = actualCompleted - plannedCompleted;
    const tolerance = settings.timelinePacingToleranceSeconds;
    const warning = Math.max(tolerance, settings.timelinePacingWarningSeconds);
    const phaseLabels = {
        running: uiText("timelineRunningStatus", "Em andamento"),
        paused: uiText("timelinePausedStatus", "Pausada"),
        ready: uiText("timelineReadyStatus", "Pronta para o proximo bloco"),
        waiting: uiText("timelineWaitingStatus", "Aguardando preparacao"),
        media: uiText("timelineMediaStatus", "Midia em andamento"),
        complete: uiText("timelineCompleteStatus", "Sequencia concluida")
    };
    elements.timelineReset.disabled = false;
    const unknownPolicyAllowsPacing = settings.timelineUnknownPolicy === "exclude" && unknownSegments === 0;
    const canPaceSafely = canPace && unknownPolicyAllowsPacing;
    const paceClass = !canPaceSafely
        ? "is-unknown"
        : delta > warning
            ? "is-late is-critical"
            : delta > tolerance
                ? "is-attention"
                : delta < -tolerance ? "is-early" : "is-on-time";
    elements.timelinePacing.className = `operation-status ${paceClass}`;
    elements.timelinePacing.textContent = canPaceSafely
        ? delta > tolerance
            ? uiTextFormat("timelineLate", "Atrasada {offset}", { offset: timelineOffsetLabel(delta) })
            : delta < -tolerance
                ? uiTextFormat("timelineEarly", "Adiantada {offset}", { offset: timelineOffsetLabel(delta) })
                : uiText("timelineOnTime", "No ritmo")
        : uiText("timelineNoDurations", "Ritmo indeterminado");
    elements.timelinePacing.setAttribute("aria-label", elements.timelinePacing.textContent);
    elements.timelineStatus.textContent = uiTextFormat("timelineActiveExpected", "{phase} - Atual: {active} - Proximo: {expected}", {
        phase: phaseLabels[phase] || uiText("timelineRunningStatus", "Em andamento"),
        active: active?.title || uiText("timelineActiveLabel", "Nenhum bloco ativo"),
        expected: expected?.title || uiText("timelineExpectedLabel", "Fim da sequencia")
    }) + (active?.known ? ` · ${formatTime(segmentElapsed)}/${formatTime(active.duration)}` : "");
    const activeIndex = active ? items.indexOf(active) : -1;
    elements.timelineTrack?.querySelectorAll("[data-timeline-id]").forEach((segment) => {
        const itemIndex = items.findIndex((item) => item.id === String(segment.dataset.timelineId));
        const item = items[itemIndex];
        const progress = itemIndex === activeIndex
            ? (item?.known ? Math.min(100, (segmentElapsed / Math.max(1, item.duration)) * 100) : 0)
            : itemIndex >= 0 && activeIndex >= 0 && itemIndex < activeIndex && item?.known ? 100 : 0;
        segment.style.setProperty("--segment-progress", String(Math.max(0, Math.min(100, progress)) / 100));
        segment.dataset.pace = itemIndex === activeIndex ? paceClass.replace("is-", "") : "";
    });
}

function renderWaveformMarkers() {
    const container = elements.waveformMarkers;
    if (!container) return;
    const settings = operationSettings();
    const markers = state?.overlay?.video?.markers || videoState?.markers;
    const usable = settings.waveformMarkers !== "off" && Array.isArray(markers)
        ? markers.filter((marker) => marker && Number.isFinite(Number(marker.time)) && String(marker.label || "").trim()).slice(0, 32)
        : [];
    container.replaceChildren();
    container.hidden = usable.length === 0;
    usable.forEach((marker) => {
        const item = document.createElement("span");
        item.className = "waveform-marker";
        item.textContent = `${formatTime(Number(marker.time))} · ${String(marker.label).trim()}`;
        container.append(item);
    });
}

function renderMultiview() {
    const settings = operationSettings();
    const panel = elements.multiviewPanel;
    if (!panel) return;
    if (!settings.multiviewEnabled) {
        multiviewOpen = false;
        panel.classList.remove("is-closing");
        panel.hidden = true;
        elements.toggleMultiview.disabled = true;
        elements.toggleMultiview.setAttribute("aria-pressed", "false");
        return;
    }
    elements.toggleMultiview.disabled = false;
    elements.toggleMultiview.setAttribute("aria-pressed", String(multiviewOpen));
    if (multiviewOpen) panel.hidden = false;
    else if (!panel.classList.contains("is-closing")) panel.hidden = true;

    const part = getSelectedPart();
    const selectedItem = typeof selectedMedia === "function" ? selectedMedia() : null;
    const previewImage = selectedItem?.type === "image" ? selectedItem.url : selectedItem?.poster || part?.study?.imagePath || part?.imagePath || state?.meeting?.publication?.coverPath;
    setOperationImage(elements.multiviewPreviewImage, previewImage, selectedItem?.title || part?.title || "");
    elements.multiviewPreviewTitle.textContent = selectedItem?.title || part?.title || uiText("noMedia", "Nenhuma mídia selecionada");
    elements.multiviewPreviewMeta.textContent = [part?.section, part?.duration, selectedItem?.type === "image" ? uiText("image", "Imagem") : selectedItem ? uiText("video", "Vídeo") : ""].filter(Boolean).join(" · ");

    const active = getOnAirDescriptor(Boolean(state?.overlay?.visible), state?.overlay?.mode || "", getActiveSpeakerIndices());
    const overlayVideo = state?.overlay?.video || {};
    const activePart = getActivePart();
    const activeMode = state?.overlay?.mode || (overlayVideo.mediaType === "image" ? "image" : overlayVideo.mediaType === "video" ? "video" : "cover");
    const mediaMode = activeMode === "video" || activeMode === "image";
    const sameSession = !overlayVideo.sessionId || !videoState?.sessionId || String(videoState.sessionId) === String(overlayVideo.sessionId);
    const activeMedia = mediaMode
        ? (videoState?.url && sameSession ? videoState : overlayVideo)
        : {};
    const programImage = activeMode === "cover"
        ? state?.meeting?.publication?.coverPath
        : activeMode === "part"
            ? activePart?.study?.imagePath || activePart?.imagePath
            : activeMedia.mediaType === "image" ? activeMedia.url : activeMedia.poster;
    const programTitle = activeMedia.title || active.title || "";
    const programMeta = [active.label, active.meta, activeMedia.sessionId ? `sessão ${String(activeMedia.sessionId).slice(0, 6)}` : "", activeMedia.mediaType === "video" ? `${formatTime(activeMedia.currentTime)}/${formatTime(activeMedia.duration)}` : ""].filter(Boolean).join(" · ");
    setOperationImage(elements.multiviewProgramImage, programImage, programTitle);
    elements.multiviewProgramTitle.textContent = active.hasOutput ? programTitle : uiText("nothingOnAir", "Nenhum conteúdo no ar");
    elements.multiviewProgramMeta.textContent = active.hasOutput ? programMeta : uiText("offAir", "Fora do ar");
    elements.multiviewStatus.textContent = active.hasOutput
        ? (activeMedia.url ? uiText("programSynchronized", "Programa sincronizado") : uiText("programOnAir", "Programa"))
        : uiText("nothingOnAir", "Nenhum conteúdo no ar");
    const previewCanTakeMedia = Boolean(selectedItem?.url && selectedItem.available !== false);
    elements.multiviewTake.disabled = !part && !previewCanTakeMedia;
    elements.multiviewTake.textContent = previewCanTakeMedia
        ? uiText("takeMedia", "Levar midia ao ar")
        : uiText("take", "Levar parte ao ar");
    elements.multiviewTake.dataset.previewKind = previewCanTakeMedia ? "media" : "part";
}

function timelineCollapseStorageKey() {
    const meeting = state?.meeting || {};
    const type = String(meeting.type || meeting.meetingType || state?.settings?.meetingMode || "auto");
    const year = String(meeting.year || "current");
    const week = String(meeting.week || "current");
    const language = String(state?.settings?.sourceLanguage || interfaceLocale() || "default");
    return `panel.timeline.collapsed.v1:${type}:${year}:${week}:${language}`;
}

function setTimelineCollapsed(collapsed, { persist = true, animate = true } = {}) {
    const panel = elements.meetingTimeline;
    const body = elements.timelinePanelBody;
    const toggle = elements.timelineToggle;
    if (!panel || !body || !toggle) return;
    const token = ++timelineCollapseToken;
    const next = Boolean(collapsed);
    panel.dataset.collapsed = String(next);
    toggle.setAttribute("aria-expanded", String(!next));
    const labelKey = next ? "timelineExpand" : "timelineCollapse";
    const label = uiText(labelKey, next ? "Abrir ritmo da reunião" : "Recolher ritmo da reunião");
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
    if (persist) {
        try { window.localStorage.setItem(timelineCollapseStorageKey(), String(next)); } catch (_) { }
    }
    if (!animate) {
        body.hidden = next;
        body.classList.remove("is-closing");
        return;
    }
    if (next) {
        body.classList.add("is-closing");
        const duration = window.PanelMotion?.collapseCard(body) || 0;
        window.setTimeout(() => {
            if (token === timelineCollapseToken && panel.dataset.collapsed === "true") {
                body.hidden = true;
                body.classList.remove("is-closing");
            }
        }, duration || 0);
    }
    else {
        body.hidden = false;
        body.classList.remove("is-closing");
        window.PanelMotion?.expandCard(body, true);
    }
}

function restoreTimelineCollapse() {
    if (!elements.meetingTimeline) return;
    const key = timelineCollapseStorageKey();
    if (elements.meetingTimeline.dataset.timelineKey === key && timelineCollapseInitialized) return;
    elements.meetingTimeline.dataset.timelineKey = key;
    timelineCollapseInitialized = true;
    let collapsed = window.matchMedia?.("(max-width: 760px)").matches === true;
    try {
        const saved = window.localStorage.getItem(key);
        if (saved === "true" || saved === "false") collapsed = saved === "true";
    } catch (_) { }
    setTimelineCollapsed(collapsed, { persist: false, animate: false });
}

function renderOperationUi() {
    if (!elements.operationStrip) return;
    const meeting = state?.meeting;
    elements.operationStrip.hidden = !meeting;
    if (!meeting) return;
    const settings = operationSettings();
    const parts = Array.isArray(meeting.program) ? meeting.program : [];
    elements.smartNextCue.disabled = parts.length < 2;
    elements.meetingTimeline.hidden = !settings.timelineEnabled;
    elements.timelineReset.hidden = !settings.timelineEnabled;
    renderTimelineNextPart(settings.timelineEnabled);
    elements.openPreflight.hidden = !settings.preflightEnabled;
    restoreTimelineCollapse();
    renderTimelineTrack();
    updateTimelinePacing();
    renderMultiview();
    renderWaveformMarkers();
}

async function sendOperationAction(action, extra = {}) {
    const task = operationActionQueue.then(async () => {
        const payload = await request("/api/action", { method: "POST", body: JSON.stringify({ action, ...extra }) });
        if (!isStateObject(payload?.state)) throw new Error(uiText("invalidServerResponse", "O servidor enviou uma resposta inválida. Tente novamente."));
        const nextState = requireStatePayload(payload);
        renderState(nextState);
        return nextState;
    });
    operationActionQueue = task.catch(() => null);
    try {
        return await task;
    }
    catch (error) {
        setConnection("error", error.message);
        notify(error, "error");
        return null;
    }
}

async function performNextCue() {
    if (!state?.meeting?.program?.length) return;
    const behavior = state.settings?.nextCueBehavior === "air" ? "air" : "preview";
    const nextState = await sendOperationAction("nextCue");
    if (!nextState) return;
    notifyKey(behavior === "air" ? "nextCueOnAir" : "nextCuePrepared", behavior === "air" ? "Próxima parte no ar" : "Próxima parte preparada");
}

function toggleMultiviewPanel() {
    const settings = operationSettings();
    if (!settings.multiviewEnabled || !elements.multiviewPanel) return;
    multiviewOpen = !multiviewOpen;
    if (multiviewOpen) {
        elements.multiviewPanel.classList.remove("is-closing");
        elements.multiviewPanel.hidden = false;
        window.PanelMotion?.expandCard(elements.multiviewPanel, true);
    }
    else {
        elements.multiviewPanel.classList.add("is-closing");
        const duration = window.PanelMotion?.collapseCard(elements.multiviewPanel) || 0;
        window.setTimeout(() => {
            if (!multiviewOpen) {
                elements.multiviewPanel.hidden = true;
                elements.multiviewPanel.classList.remove("is-closing");
            }
        }, duration || 0);
    }
    renderMultiview();
}

function preflightStatusLabel(status) {
    return status === "ok" ? uiText("checkOk", "Pronto") : status === "warning" ? uiText("checkWarning", "Atenção") : status === "error" ? uiText("checkError", "Corrigir") : uiText("checkUnknown", "Não verificável");
}

function renderPreflightReport(report) {
    const list = elements.preflightList;
    if (!list) return;
    list.replaceChildren();
    const checks = Array.isArray(report?.checks) ? report.checks : [];
    const fragment = document.createDocumentFragment();
    checks.forEach((check, index) => {
        const item = document.createElement("article");
        const dot = document.createElement("span");
        dot.className = "preflight-status-dot";
        const copy = document.createElement("div");
        const title = document.createElement("strong");
        title.textContent = check.label || uiText("check", "Verificação");
        const detail = document.createElement("p");
        detail.textContent = check.detail || "";
        copy.append(title, detail);
        const status = document.createElement("span");
        status.className = "preflight-status-label";
        status.textContent = preflightStatusLabel(check.status);
        item.className = `preflight-item is-${["ok", "warning", "error", "unknown"].includes(check.status) ? check.status : "unknown"}`;
        item.id = `preflight-check-${controlToken(check.id, String(index))}`;
        item.append(dot, copy, status);
        fragment.append(item);
    });
    if (!checks.length) {
        const empty = document.createElement("p");
        empty.className = "control-help";
        empty.textContent = uiText("preflightUnavailable", "Nenhuma verificação disponível agora.");
        fragment.append(empty);
    }
    list.append(fragment);
    elements.preflightCheckedAt.textContent = report?.checkedAt ? uiTextFormat("checkedAt", "Verificado às {time}", { time: formatTimestamp(report.checkedAt) }) : "";
}

async function refreshPreflight() {
    if (!elements.preflightList || preflightRequest) return preflightRequest;
    elements.preflightList.setAttribute("aria-busy", "true");
    elements.preflightRefresh.disabled = true;
    preflightRequest = request("/api/preflight")
        .then((report) => renderPreflightReport(report))
        .catch((error) => {
            elements.preflightList.replaceChildren();
            const message = document.createElement("p");
            message.className = "form-feedback";
            message.textContent = friendlyError(error, uiText("preflightFailed", "Não foi possível atualizar o checklist."));
            elements.preflightList.append(message);
        })
        .finally(() => {
            elements.preflightList.setAttribute("aria-busy", "false");
            elements.preflightRefresh.disabled = false;
            preflightRequest = null;
        });
    return preflightRequest;
}

function openPreflightDialog(source = document.activeElement) {
    if (!operationSettings().preflightEnabled || !elements.preflightDialog) return;
    showDialog(elements.preflightDialog, source);
    refreshPreflight();
}

function setupTouchGestures() {
    const targets = [elements.partPreview, document.getElementById("mediaPreview")].filter(Boolean);
    targets.forEach((target) => {
        const gesture = { pointerId: null, startX: 0, startY: 0, longPress: false, timer: 0 };
        const clear = () => {
            window.clearTimeout(gesture.timer);
            gesture.timer = 0;
            gesture.pointerId = null;
        };
        const isInteractive = (event) => Boolean(event.target.closest("button, input, select, textarea, a, [contenteditable='true']"));
        const onDown = (event) => {
            if (!operationSettings().touchGestures || !["touch", "pen"].includes(event.pointerType) || isInteractive(event)) return;
            gesture.pointerId = event.pointerId;
            gesture.startX = event.clientX;
            gesture.startY = event.clientY;
            gesture.longPress = false;
            gesture.timer = window.setTimeout(() => {
                if (gesture.pointerId !== event.pointerId) return;
                gesture.longPress = true;
                timerAction("adjust", 60);
                target.dataset.gestureFeedback = "long";
                window.setTimeout(() => { if (target.dataset.gestureFeedback === "long") delete target.dataset.gestureFeedback; }, 240);
            }, operationSettings().touchLongPressMs);
        };
        const onUp = (event) => {
            if (gesture.pointerId !== event.pointerId) return;
            window.clearTimeout(gesture.timer);
            const dx = event.clientX - gesture.startX;
            const dy = event.clientY - gesture.startY;
            const threshold = operationSettings().touchSwipeThreshold;
            const horizontal = Math.abs(dx) >= threshold && Math.abs(dx) > Math.abs(dy) * 1.2;
            if (!gesture.longPress && horizontal) {
                event.preventDefault();
                target.dataset.gestureFeedback = dx > 0 ? "right" : "left";
                window.setTimeout(() => delete target.dataset.gestureFeedback, 240);
                if (dx > 0) {
                    if (target === elements.partPreview) togglePresentation("part");
                    else if (typeof playSelectedMedia === "function") playSelectedMedia();
                }
                else sendOutputAction("hide");
            }
            clear();
        };
        const onCancel = () => clear();
        target.addEventListener("pointerdown", onDown);
        target.addEventListener("pointerup", onUp);
        target.addEventListener("pointercancel", onCancel);
        target.addEventListener("lostpointercapture", onCancel);
        touchGestureBindings.push({ target, onDown, onUp, onCancel });
    });
}

function jumpToOnAirPanel() {
    if (!state) return;
    const activeIndices = getActiveSpeakerIndices();
    const mode = state.overlay?.mode;
    const sectionId = activeIndices.length > 0 ? "speakers" : mode === "timer" ? "timer" : mode === "video" ? "media" : mode === "qr" ? "resource" : mode === "part" ? "program" : "presentation";
    locateDockSection(sectionId, "center");
}

function setupOnAirRibbon() {
    const presentation = elements.dockSections?.querySelector('[data-section-id="presentation"]');
    if (!presentation || !("IntersectionObserver" in window)) return;
    presentationObserver = new IntersectionObserver((entries) => {
        const entry = entries[0];
        const nextValue = Boolean(entry?.isIntersecting && entry.intersectionRatio > 0.32);
        if (nextValue === presentationInViewport) return;
        presentationInViewport = nextValue;
        renderActionState();
    }, { threshold: [0, 0.32, 0.8] });
    presentationObserver.observe(presentation);
}

const shortcutActions = {
    cover: ["showCover", "Exibir capa"],
    part: ["showSelectedPart", "Exibir parte selecionada"],
    previousPart: ["previousPart", "Parte anterior"],
    nextPart: ["nextPart", "Próxima parte"],
    timer: ["showTimer", "Exibir relógio"],
    timerPlayPause: ["timerPlayPause", "Play ou pausa do relógio"],
    speaker1: ["toggleSpeaker1", "Alternar LT 1"],
    speaker2: ["toggleSpeaker2", "Alternar LT 2"],
    speaker3: ["toggleSpeaker3", "Alternar LT 3"],
    speaker4: ["toggleSpeaker4", "Alternar LT 4"],
    hide: ["hideAll", "Ocultar tudo"],
    nextCue: ["nextCue", "Próxima deixa"],
    openSearch: ["openSearch", "Abrir busca"],
    timelineReset: ["timelineReset", "Reiniciar linha do tempo"],
    openPreflight: ["openPreflight", "Abrir checklist"],
    toggleMultiview: ["toggleMultiview", "Alternar multiview"],
    mediaPlayPause: ["mediaPlayPauseShortcut", "Reproduzir ou pausar midia"],
    mediaRewind10: ["mediaRewind10Shortcut", "Voltar 10 segundos"],
    mediaForward15: ["mediaForward15Shortcut", "Avancar 15 segundos"],
    mediaStop: ["mediaStopShortcut", "Parar midia"],
    mediaTitle: ["mediaTitleShortcut", "Alternar titulo da imagem"]
};

function shortcutActionText(action) {
    const [key, fallback] = shortcutActions[action] || ["shortcutAction", "ação"];
    return uiText(key, fallback);
}

function normalizedShortcutKey(event) {
    if (["Control", "Alt", "Shift", "Meta"].includes(event.key)) return "";
    const base = event.key === " " ? "Space" : event.key.length === 1 ? event.key.toUpperCase() : event.key;
    const modifiers = [];
    if (event.ctrlKey) modifiers.push("Ctrl");
    if (event.altKey) modifiers.push("Alt");
    if (event.shiftKey && event.key.length > 1) modifiers.push("Shift");
    if (event.metaKey) modifiers.push("Meta");
    return [...modifiers, base].join("+");
}

function shortcutKeyForEvent(event) {
    return normalizedShortcutKey(event).toLowerCase();
}

function setSettingsPage(page) {
    const selected = elements.settingsPages.some((panel) => panel.dataset.settingsPanel === page) ? page : "general";
    elements.settingsNavButtons.forEach((button) => {
        const active = button.dataset.settingsPage === selected;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
    });
    elements.settingsPages.forEach((panel) => {
        const active = panel.dataset.settingsPanel === selected;
        panel.hidden = !active;
        panel.classList.toggle("is-active", active);
    });
}

function markSettingsDraft() {
    settingsDraftDirty = true;
    elements.settingsDraftStatus.textContent = uiText("pendingChanges", "Alterações pendentes");
    elements.settingsDraftStatus.classList.add("is-dirty");
}

function updateSectionSizeFields() {
    if (!settingsDraft) return;
    const columns = Math.max(2, Math.min(6, Number(settingsDraft.settings.gridColumns) || 3));
    for (const field of elements.sectionSizeFields) {
        const sectionId = field.dataset.sectionSize;
        let selected = String(settingsDraft.settings.sectionLayout?.[sectionId] || "1");
        if (selected !== "full") selected = String(Math.max(1, Math.min(columns, Number(selected) || 1)));
        field.replaceChildren();
        for (let span = 1; span <= columns; span += 1) {
            const option = document.createElement("option");
            option.value = String(span);
            option.textContent = `${span} ${uiText(span === 1 ? "division" : "divisions", span === 1 ? "divisão" : "divisões")}`;
            field.append(option);
        }
        const full = document.createElement("option");
        full.value = "full";
        full.textContent = uiText("fullWidth", "Largura inteira");
        field.append(full);
        field.value = selected;
        settingsDraft.settings.sectionLayout[sectionId] = selected;
    }
    for (const field of elements.sectionHeightFields) {
        const sectionId = field.dataset.sectionHeight;
        const selected = /^(?:auto|[1-4])$/.test(String(settingsDraft.settings.sectionHeight?.[sectionId]))
            ? String(settingsDraft.settings.sectionHeight[sectionId])
            : "auto";
        field.replaceChildren();
        const automatic = document.createElement("option");
        automatic.value = "auto";
        automatic.textContent = uiText("automaticContent", "Automática: conteúdo");
        field.append(automatic);
        for (let rows = 1; rows <= 4; rows += 1) {
            const option = document.createElement("option");
            option.value = String(rows);
            option.textContent = rows === 1
                ? uiText("minimumBlock", "1 bloco mínimo")
                : uiTextFormat("minimumBlocks", `${rows} blocos mínimos`, { rows });
            field.append(option);
        }
        field.value = selected;
        settingsDraft.settings.sectionHeight[sectionId] = selected;
    }
}

function syncSettingsDraftForm() {
    if (!settingsDraft) return;
    const settings = settingsDraft.settings;
    elements.quickPerformanceMode.value = settingsDraft.performanceMode;
    elements.quickPanelScale.value = settings.panelScale;
    elements.quickOverlayScale.value = settings.overlayScale;
    elements.quickPanelTheme.value = settings.panelTheme;
    elements.quickCacheWeeks.value = String(settings.cacheWeeks);
    elements.videoQuality.value = settings.videoQuality || "1080p";
    elements.outputResolution.value = settings.outputResolution || "auto";
    elements.panelVideoEngine.value = settings.panelVideoEngine || "plyr";
    elements.overlayVideoEngine.value = settings.overlayVideoEngine || "plyr";
    elements.sourceLanguage.value = settings.sourceLanguage || "pt";
    const sourceOptions = settings.sourceOptions || {};
    elements.officialFirst.value = String(sourceOptions.officialFirst !== false);
    elements.allowPlaylist.value = String(sourceOptions.allowPlaylist !== false);
    elements.jwLibraryMode.value = sourceOptions.jwLibraryMode === "fallback" ? "fallback" : "off";
    elements.cacheRevalidateHours.value = String(Math.max(1, Math.min(720, Number(sourceOptions.cacheRevalidateHours) || 72)));
    elements.wolCatalogMode.value = sourceOptions.wolCatalogMode === "off" ? "off" : "suggest";
    elements.wolCatalogRefreshDays.value = String(Math.max(1, Math.min(30, Number(sourceOptions.wolCatalogRefreshDays) || 7)));
    elements.quickAutoCoverDelay.value = String(Math.max(0, Math.min(120, Number(settings.autoCoverDelaySeconds) || 0)));
    const performanceOptions = performanceOptionsFor(settingsDraft.performanceMode, settings);
    elements.performanceAnimations.value = performanceOptions.animations;
    elements.performanceOnlineFonts.value = String(performanceOptions.onlineFonts);
    elements.performanceFastUpdates.value = String(performanceOptions.fastUpdates);
    elements.qrPanelEnabled.value = String(settings.qrPanelEnabled === true);
    elements.qrSelectionMode.value = settings.qrSelectionMode === "selected" ? "selected" : "all";
    elements.qrDisplayMode.value = settings.qrDisplayMode === "simple" ? "simple" : "detailed";
    elements.qrInPartEnabled.value = String(settings.qrInPartEnabled !== false);
    elements.studyMaterialRotationMode.value = settings.studyMaterialRotationMode === "auto" ? "auto" : "manual";
    elements.studyMaterialRotationSeconds.value = String(Math.max(2, Math.min(120, Number(settings.studyMaterialRotationSeconds) || 5)));
    elements.sectionVisibilityFields.forEach((field) => {
        field.value = String(settings.sectionVisibility?.[field.dataset.sectionVisibility] !== false);
    });
    elements.gridColumns.value = String(settings.gridColumns || 3);
    elements.liveIndicatorStyle.value = settings.liveIndicatorStyle || "vivo";
    elements.liveIndicatorPosition.value = settings.liveIndicatorPosition || "top-right";
    elements.quickSpeakerSlotCount.value = String(Number(settings.speakerSlotCount) === 4 ? 4 : 2);
    elements.quickLowerThirdLayout.value = settings.lowerThirdLayout === "manual" ? "manual" : "split";
    elements.quickLowerThirdLongName.value = settings.lowerThirdLongName === "grow" ? "grow" : "shrink";
    elements.quickSpeakerPositionFields.forEach((field, index) => { field.value = settings.speakerPositions?.[index] || "center"; });
    elements.nextCueBehavior.value = settings.nextCueBehavior === "air" ? "air" : "preview";
    elements.timelineEnabled.value = String(settings.timelineEnabled !== false);
    elements.timelineAutomatic.value = String(settings.timelineAutomatic !== false);
    elements.timelineOpeningSeconds.value = String(Math.max(30, Math.min(3600, Number(settings.timelineOpeningSeconds) || 300)));
    elements.timelineAutoPrepare.value = String(settings.timelineAutoPrepare !== false);
    elements.timelineAutoStartOnHide.value = String(settings.timelineAutoStartOnHide !== false);
    elements.mediaDownloadEnabled.value = String(settings.mediaDownloadEnabled !== false);
    elements.timelineSongCompletePercent.value = String(Math.max(50, Math.min(100, Number(settings.timelineSongCompletePercent) || 90)));
    elements.timelinePrepareLeadSeconds.value = String(Math.max(0, Math.min(300, Number(settings.timelinePrepareLeadSeconds) || 15)));
    elements.timelinePrepareAfterHideSeconds.value = String(Math.max(0, Math.min(3600, Number(settings.timelinePrepareAfterHideSeconds) || 300)));
    elements.timelineUnknownPolicy.value = settings.timelineUnknownPolicy === "indeterminate" ? "indeterminate" : "exclude";
    elements.timelinePacingToleranceSeconds.value = String(Math.max(5, Math.min(300, Number(settings.timelinePacingToleranceSeconds) || 30)));
    elements.timelinePacingWarningSeconds.value = String(Math.max(Number(settings.timelinePacingToleranceSeconds) || 30, Math.min(1800, Number(settings.timelinePacingWarningSeconds) || 120)));
    elements.multiviewEnabled.value = String(settings.multiviewEnabled !== false);
    elements.preflightEnabled.value = String(settings.preflightEnabled !== false);
    elements.touchGestures.value = String(settings.touchGestures === true);
    elements.touchLongPressMs.value = String(Math.max(500, Math.min(3000, Number(settings.touchLongPressMs) || 1000)));
    elements.touchSwipeThreshold.value = String(Math.max(48, Math.min(180, Number(settings.touchSwipeThreshold) || 72)));
    elements.waveformMarkersSetting.value = settings.waveformMarkers === "off" ? "off" : "auto";
    elements.quickSpeakerPositions.hidden = elements.quickLowerThirdLayout.value !== "manual";
    updateSectionSizeFields();
    renderQrPartSettings();
    renderPartVisualSettings();
    shortcutSignature = "";
    renderShortcutRows(settings.shortcuts || []);
}

async function loadSourceLanguages() {
    const fallback = window.PanelI18n?.baseLanguages?.() || [
        { code: "pt", name: "Português (Brasil)" },
        { code: "en", name: "English" }
    ];
    const selected = state?.settings?.sourceLanguage || "pt";
    const renderOptions = (languages) => {
        const normalized = languages
            .filter((language) => language?.code)
            .map((language) => ({ ...language, code: String(language.code).toLowerCase(), name: language.name || language.displayName || language.code }));
        if (!normalized.length) return;
        const previous = elements.sourceLanguage.value;
        sourceLanguages = normalized;
        elements.sourceLanguage.replaceChildren(...normalized.map((language) => {
            const option = new Option(language.name, language.code);
            option.dataset.interfaceLocale = language.interfaceLocale || language.locale || "";
            return option;
        }));
        const preferred = normalized.some((language) => language.code === selected) ? selected : previous;
        elements.sourceLanguage.value = normalized.some((language) => language.code === preferred) ? preferred : normalized[0].code;
    };
    try {
        const payload = await request("/api/languages");
        const remote = Array.isArray(payload.languages) ? payload.languages : [];
        renderOptions(remote.length ? remote : (sourceLanguages.length ? sourceLanguages : fallback));
    } catch {
        // A legacy server may not expose /api/languages. Never erase a valid
        // list because a transient request failed.
        renderOptions(sourceLanguages.length ? sourceLanguages : fallback);
    }
}

function openSettingsDialog() {
    const defaults = defaultPanelSettings();
    settingsDraft = {
        settings: { ...defaults, ...cloneValue(state?.settings || {}), performanceOptions: { ...defaults.performanceOptions, ...cloneValue(state?.settings?.performanceOptions || {}) }, sourceOptions: { ...defaults.sourceOptions, ...cloneValue(state?.settings?.sourceOptions || {}) }, sectionLayout: { ...defaults.sectionLayout, ...cloneValue(state?.settings?.sectionLayout || {}) }, sectionHeight: { ...defaults.sectionHeight, ...cloneValue(state?.settings?.sectionHeight || {}) } },
        performanceMode: normalizePerformance(state?.overlay?.performanceMode)
    };
    settingsDraftDirty = false;
    elements.settingsDraftStatus.textContent = uiText("noPendingChanges", "Nenhuma alteração pendente");
    elements.settingsDraftStatus.classList.remove("is-dirty");
    syncSettingsDraftForm();
    setSettingsPage("general");
    showDialog(elements.settingsDialog);
    refreshJwLibraryStatus();
    refreshWolCatalogStatus();
}

async function refreshJwLibraryStatus() {
    try {
        const result = await request("/api/sources/status");
        const local = result.jwLibrary || {};
        const jwLibraryOff = (settingsDraft?.settings?.sourceOptions?.jwLibraryMode ?? "off") === "off";
        // The local JW Library is optional: when it is switched off, its absence is not a problem.
        const localMessage = !local.available && jwLibraryOff
            ? uiText("jwLibraryOptionalOff", "JW Library não é usada (desativada). O painel usa as fontes oficiais online.")
            : localizeSourceDiagnostic(local.message || uiText("jwLibraryNotFound", "JW Library não foi encontrada neste computador."));
        const problems = (result.diagnostics || []).filter((item) => item && item.severity !== "info");
        const diagnostic = problems.at(-1)?.message;
        elements.jwLibraryStatus.textContent = [localMessage, localizeSourceDiagnostic(diagnostic)].filter(Boolean).join(" ");
    } catch {
        elements.jwLibraryStatus.textContent = uiText("jwLibraryCheckFailed", "Não foi possível verificar o cache local agora.");
    }
}

async function refreshWolCatalogStatus() {
    try {
        const result = await request("/api/catalog/status");
        if (result.refreshing) {
            elements.wolCatalogStatus.textContent = uiText("wolCatalogStatusRefreshing", "Atualizando o catálogo WOL em segundo plano...");
        } else if (!result.available) {
            elements.wolCatalogStatus.textContent = uiText("wolCatalogStatusMissing", "O catálogo WOL ainda não foi atualizado.");
        } else if (result.lastError) {
            elements.wolCatalogStatus.textContent = uiTextFormat("wolCatalogStatusError", "Catálogo disponível com aviso: {message}", { message: result.lastError });
        } else {
            elements.wolCatalogStatus.textContent = uiTextFormat("wolCatalogStatusReady", "Catálogo WOL: {count} publicações, atualizado em {date}.", { count: Number(result.publicationCount) || 0, date: formatTimestamp(result.lastSuccess, "-") });
        }
        const refreshUnavailable = result.refreshSupported === false;
        if (refreshUnavailable) {
            elements.wolCatalogStatus.textContent += ` ${uiText("wolCatalogRefreshUnavailable", "A atualização automática ainda não está disponível nesta versão do servidor.")}`;
        }
        elements.refreshWolCatalog.disabled = result.refreshing || refreshUnavailable || (settingsDraft?.settings?.sourceOptions?.wolCatalogMode === "off");
    } catch {
        elements.wolCatalogStatus.textContent = uiText("wolCatalogStatusCheckFailed", "Não foi possível verificar o catálogo WOL agora.");
    }
}

async function refreshWolCatalog() {
    elements.refreshWolCatalog.disabled = true;
    try {
        await request("/api/catalog/refresh", { method: "POST", body: "{}" });
        await refreshWolCatalogStatus();
        window.setTimeout(refreshWolCatalogStatus, 1200);
    } catch (error) {
        notify(error, "error");
    }
}

function discardSettingsDialog() {
    settingsDraft = null;
    settingsDraftDirty = false;
    closeDialog(elements.settingsDialog);
}

async function applySettingsDialog(event) {
    event.preventDefault();
    if (!settingsDraft || !settingsDraftDirty) {
        discardSettingsDialog();
        return;
    }
    elements.finishSettings.disabled = true;
    elements.finishSettings.textContent = uiText("applying", "Aplicando...");
    const loading = showLoading("Aplicando configurações", "Organizando o painel e salvando suas preferências.");
    let completed = false;
    try {
        const settingsPayload = await request("/api/settings", {
            method: "POST",
            body: JSON.stringify({ settings: settingsDraft.settings, performanceMode: settingsDraft.performanceMode })
        });
        const nextState = requireStatePayload(settingsPayload);
        settingsDraft = null;
        settingsDraftDirty = false;
        renderState(nextState);
        if (nextState.overlay?.visible && nextState.overlay.mode === "qr") await toggleResourceContent();
        closeDialog(elements.settingsDialog);
        notifyKey("settingsApplied", "Configurações aplicadas");
        completed = true;
    }
    catch (error) {
        notify(error, "error");
        showLoadingError(loading, error);
    }
    finally {
        if (completed) hideLoading(loading);
        elements.finishSettings.disabled = false;
        elements.finishSettings.textContent = uiText("apply", "Aplicar");
    }
}

function updateShortcut(id, patch) {
    if (!settingsDraft) return;
    settingsDraft.settings.shortcuts = (settingsDraft.settings.shortcuts || []).map((shortcut) => shortcut.id === id ? { ...shortcut, ...patch } : shortcut);
    markSettingsDraft();
    shortcutSignature = "";
    renderShortcutRows(settingsDraft.settings.shortcuts);
}

function renderShortcutRows(shortcuts = []) {
    const normalized = Array.isArray(shortcuts) ? shortcuts : [];
    const mediaActions = new Set(["mediaPlayPause", "mediaRewind10", "mediaForward15", "mediaStop", "mediaTitle"]);
    const visible = normalized.filter((shortcut) => shortcut.action !== "timelineStart" && (!mediaActions.has(shortcut.action) || Boolean(state?.overlay?.video?.url)));
    const signature = JSON.stringify({ shortcuts: visible, media: Boolean(state?.overlay?.video?.url) });
    if (signature === shortcutSignature) return;
    shortcutSignature = signature;
    elements.shortcutList.replaceChildren();
    visible.forEach((shortcut) => {
        const row = document.createElement("div");
        row.className = "shortcut-row";
        row.dataset.shortcutId = shortcut.id;
        const action = document.createElement("select");
        action.id = `shortcut-action-${controlToken(shortcut.id)}`;
        action.name = "shortcutAction";
        action.setAttribute("aria-label", uiText("shortcutAction", "Ação do atalho"));
        Object.entries(shortcutActions).forEach(([value]) => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = shortcutActionText(value);
            option.selected = value === shortcut.action;
            action.append(option);
        });
        const key = document.createElement("input");
        key.className = "shortcut-key";
        key.type = "text";
        key.id = `shortcut-key-${controlToken(shortcut.id)}`;
        key.name = "shortcutKey";
        key.readOnly = true;
        key.value = shortcut.key || "";
        key.placeholder = uiText("pressKey", "Pressione uma tecla");
        key.setAttribute("aria-label", uiTextFormat("shortcutKey", `Tecla para ${shortcutActionText(shortcut.action)}`, { action: shortcutActionText(shortcut.action) }));
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "shortcut-remove";
        remove.textContent = "×";
        remove.setAttribute("aria-label", uiText("removeShortcut", "Remover atalho"));
        action.addEventListener("change", () => updateShortcut(shortcut.id, { action: action.value }));
        key.addEventListener("keydown", (event) => {
            event.preventDefault();
            event.stopPropagation();
            const nextKey = ["Backspace", "Delete"].includes(event.key) ? "" : normalizedShortcutKey(event);
            if (!nextKey && !["Backspace", "Delete"].includes(event.key)) return;
            const duplicate = (settingsDraft?.settings?.shortcuts || []).find((item) => item.id !== shortcut.id && String(item.key).toLowerCase() === nextKey.toLowerCase() && nextKey);
            if (duplicate) {
                notifyKey("keyInUse", `A tecla ${nextKey} já está em uso.`, "error", { key: nextKey });
                return;
            }
            key.value = nextKey;
            updateShortcut(shortcut.id, { key: nextKey });
        });
        remove.addEventListener("click", () => {
            if (!settingsDraft) return;
            settingsDraft.settings.shortcuts = settingsDraft.settings.shortcuts.filter((item) => item.id !== shortcut.id);
            markSettingsDraft();
            shortcutSignature = "";
            renderShortcutRows(settingsDraft.settings.shortcuts);
        });
        row.append(action, key, remove);
        elements.shortcutList.append(row);
    });
}

function runShortcut(action) {
    if (action === "cover" || action === "part" || action === "timer") return togglePresentation(action);
    if (action === "previousPart") return movePart(-1);
    if (action === "nextPart") return movePart(1);
    if (action === "hide") return sendOutputAction("hide");
    if (action === "timerPlayPause") return timerAction(state?.timer?.status === "running" ? "pause" : "start");
    if (action === "nextCue") return performNextCue();
    if (action === "openSearch") return openCommandPalette();
    if (action === "timelineStart") return sendOperationAction("timelineStart");
    if (action === "timelineReset") return sendOperationAction("timelineReset");
    if (action === "openPreflight") return openPreflightDialog();
    if (action === "toggleMultiview") return toggleMultiviewPanel();
    if (action === "mediaPlayPause") return videoAction(videoState.playing ? "pause" : "resume");
    if (action === "mediaRewind10") return videoAction("seek", { position: Math.max(0, (Number(videoState.currentTime) || 0) - 10) });
    if (action === "mediaForward15") {
        const current = Number(videoState.currentTime) || 0;
        const duration = Number(videoState.duration) || 0;
        return videoAction("seek", { position: duration > 0 ? Math.min(duration, current + 15) : current + 15 });
    }
    if (action === "mediaStop") return videoAction("stop");
    if (action === "mediaTitle" && typeof setActiveImageTitle === "function") {
        const item = typeof selectedMedia === "function" ? selectedMedia() : null;
        if (item?.type === "image" && typeof isActiveImage === "function" && isActiveImage(item)) return setActiveImageTitle(state?.overlay?.video?.showTitle !== true, item);
    }
    const speakerMatch = /^speaker([1-4])$/.exec(action);
    if (speakerMatch) return toggleSpeaker(Number(speakerMatch[1]) - 1);
}

function captureDockPositions(sections) {
    return {
        rects: new Map(sections.map((section) => [section.dataset.sectionId, section.getBoundingClientRect()]))
    };
}

function animateDockChange(before, sections, options = {}) {
    const previousRects = before?.rects || before;
    for (const section of sections) {
        const previous = previousRects?.get(section.dataset.sectionId);
        const next = section.getBoundingClientRect();
        if (!previous || (!next.width && !next.height)) continue;
        const dx = previous.left - next.left;
        const dy = previous.top - next.top;
        const scaleX = next.width ? previous.width / next.width : 1;
        const scaleY = next.height ? previous.height / next.height : 1;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(scaleX - 1) < 0.01 && Math.abs(scaleY - 1) < 0.01) continue;
        window.PanelMotion?.layoutShift?.(section, {
            x: dx,
            y: dy,
            scaleX,
            scaleY
        }, {
            duration: options.duration || 0.24,
            scale: options.scale !== false
        });
    }
}

function measureSectionContentHeight(section) {
    const sectionRect = section.getBoundingClientRect();
    const paddingBottom = Number.parseFloat(getComputedStyle(section).paddingBottom) || 0;
    let contentBottom = sectionRect.top;
    for (const child of section.children) {
        if (child.classList.contains("section-resize-handle")) continue;
        const position = getComputedStyle(child).position;
        if (position === "absolute" || position === "fixed") continue;
        contentBottom = Math.max(contentBottom, child.getBoundingClientRect().bottom);
    }
    return Math.ceil(contentBottom - sectionRect.top + paddingBottom);
}

function applyDockRowSpan(section, span) {
    const safeSpan = Math.max(1, Math.ceil(Number(span) || 1));
    section.dataset.heightRows = String(safeSpan);
    section.style.setProperty("--section-height-rows", String(safeSpan));
    section.style.gridRowEnd = `span ${safeSpan}`;
}

function equalizeDockRows(sections) {
    // Cards that begin on the same visual row share its tallest grid area.
    // A few bounded passes are enough when dense placement moves a later row.
    for (let pass = 0; pass < 3; pass += 1) {
        const rows = new Map();
        sections.forEach((section) => {
            const top = Math.round(section.offsetTop);
            const row = rows.get(top) || [];
            row.push(section);
            rows.set(top, row);
        });
        let changed = false;
        for (const row of rows.values()) {
            if (row.length < 2) continue;
            const tallest = Math.max(...row.map(section => Number(section.dataset.heightRows) || 1));
            row.forEach((section) => {
                if ((Number(section.dataset.heightRows) || 1) === tallest) return;
                applyDockRowSpan(section, tallest);
                changed = true;
            });
        }
        if (!changed) break;
        void elements.dockSections.offsetHeight;
    }
}

function layoutDockMasonry(before = null) {
    window.cancelAnimationFrame(dockLayoutFrame);
    dockLayoutFrame = window.requestAnimationFrame(() => {
        if (reorderState?.active) return;
        const sections = [...elements.dockSections.querySelectorAll(":scope > .dock-section:not([hidden])")];
        if (window.matchMedia("(max-width: 760px)").matches) {
            sections.forEach((section) => {
                section.style.gridRowEnd = "";
                section.style.minHeight = "";
                section.style.height = "";
                section.style.removeProperty("--section-height-rows");
                delete section.dataset.heightRows;
            });
            if (before) animateDockChange(before, sections);
            scheduleSectionNavigationUpdate();
            return;
        }
        const style = getComputedStyle(elements.dockSections);
        const row = Number.parseFloat(style.gridAutoRows) || 8;
        const gap = Number.parseFloat(style.rowGap) || 18;
        // Measure every card from natural content, never from a previous grid span.
        // This stops whitespace from being interpreted as content after a resize.
        sections.forEach((section) => {
            section.style.minHeight = "0px";
            section.style.height = "auto";
            section.style.gridRowEnd = "auto";
        });
        void elements.dockSections.offsetHeight;
        sections.forEach((section) => {
            const naturalHeight = Math.max(section.scrollHeight, measureSectionContentHeight(section));
            const minimumHeight = section.dataset.heightSize === "auto"
                ? 0
                : (Number(section.dataset.heightSize) || 1) * 180;
            const span = Math.max(1, Math.ceil((Math.max(naturalHeight, minimumHeight) + gap) / (row + gap)));
            applyDockRowSpan(section, span);
            section.style.height = "";
        });
        void elements.dockSections.offsetHeight;
        equalizeDockRows(sections);
        if (before) window.requestAnimationFrame(() => animateDockChange(before, sections));
        scheduleSectionNavigationUpdate();
    });
}

function setupDockHeightTracking() {
    const sections = [...elements.dockSections.querySelectorAll(":scope > .dock-section")];
    if (typeof ResizeObserver === "function") {
        dockResizeObserver = new ResizeObserver(() => layoutDockMasonry());
        sections.forEach((section) => dockResizeObserver.observe(section));
    }
    window.addEventListener("resize", () => layoutDockMasonry());
    layoutDockMasonry();
}

function visibleDockSections() {
    return [...elements.dockSections.querySelectorAll(":scope > .dock-section:not([hidden])")];
}

function setSectionNavigationActive(sectionId) {
    const activeButton = elements.sectionRailButtons.find(button => !button.hidden && button.dataset.sectionTarget === sectionId)
        || elements.sectionRailButtons.find(button => !button.hidden);
    elements.sectionRailButtons.forEach((button) => {
        const active = button === activeButton;
        button.classList.toggle("is-active", active);
        if (active) button.setAttribute("aria-current", "location");
        else button.removeAttribute("aria-current");
    });
    if (!elements.sectionRailMarker) return;
    elements.sectionRailMarker.hidden = !activeButton;
    if (activeButton) {
        const activeColor = getComputedStyle(activeButton).getPropertyValue("--rail-accent").trim();
        elements.sectionRailMarker.style.setProperty("--section-rail-active-color", activeColor || "var(--month-line)");
        elements.sectionRailMarker.style.setProperty("--section-rail-marker-y", `${activeButton.offsetTop}px`);
    }
}

function updateSectionNavigationActive(preferredSectionId = "") {
    const sections = visibleDockSections();
    if (!sections.length) {
        setSectionNavigationActive("");
        return;
    }
    if (preferredSectionId && sections.some(section => section.dataset.sectionId === preferredSectionId)) {
        setSectionNavigationActive(preferredSectionId);
        return;
    }
    const anchor = Math.min(190, Math.max(86, window.innerHeight * 0.28));
    const candidates = sections
        .map(section => ({ section, rect: section.getBoundingClientRect() }))
        .filter(item => item.rect.bottom > 64 && item.rect.top < window.innerHeight);
    const pool = candidates.length ? candidates : sections.map(section => ({ section, rect: section.getBoundingClientRect() }));
    pool.sort((a, b) => {
        const aContains = a.rect.top <= anchor && a.rect.bottom >= anchor;
        const bContains = b.rect.top <= anchor && b.rect.bottom >= anchor;
        if (aContains !== bContains) return aContains ? -1 : 1;
        return Math.abs(a.rect.top - anchor) - Math.abs(b.rect.top - anchor);
    });
    let activeItem = pool[0];
    const currentId = elements.sectionRailButtons.find(button => button.getAttribute("aria-current") === "location")?.dataset.sectionTarget;
    const currentItem = currentId ? pool.find(item => item.section.dataset.sectionId === currentId) : null;
    // Cards in the same visual row are equally current. Preserve an explicit
    // shortcut choice instead of snapping the marker back to the first card.
    if (currentItem && activeItem && Math.abs(currentItem.rect.top - activeItem.rect.top) <= 4) activeItem = currentItem;
    setSectionNavigationActive(activeItem?.section.dataset.sectionId || sections[0].dataset.sectionId);
}

function scheduleSectionNavigationUpdate(preferredSectionId = "") {
    window.cancelAnimationFrame(sectionNavigationFrame);
    sectionNavigationFrame = window.requestAnimationFrame(() => updateSectionNavigationActive(preferredSectionId));
}

function syncSectionNavigation() {
    if (!elements.sectionRailList) return;
    const sections = [...elements.dockSections.querySelectorAll(":scope > .dock-section")];
    sections.forEach((section) => {
        const handle = section.querySelector(":scope .section-drag-handle");
        if (!handle) return;
        handle.setAttribute("aria-label", uiText("reorderSection", "Reorganizar seção"));
        handle.title = uiText("reorderSectionHint", "Arraste ou use as setas para reorganizar");
    });
    const buttons = new Map(elements.sectionRailButtons.map(button => [button.dataset.sectionTarget, button]));
    const orderedButtons = sections.map(section => buttons.get(section.dataset.sectionId)).filter(Boolean);
    const currentOrder = [...elements.sectionRailList.querySelectorAll(":scope > [data-section-target]")]
        .map(button => button.dataset.sectionTarget);
    const nextOrder = orderedButtons.map(button => button.dataset.sectionTarget);
    if (currentOrder.join("|") !== nextOrder.join("|")) orderedButtons.forEach(button => elements.sectionRailList.append(button));
    sections.forEach((section) => {
        const button = buttons.get(section.dataset.sectionId);
        if (button) button.hidden = section.hidden;
    });
    elements.sectionRail.hidden = orderedButtons.every(button => button.hidden);
    const halfHeight = Math.ceil((elements.sectionRailList.getBoundingClientRect().height || 0) / 2);
    elements.sectionRail.style.setProperty("--section-rail-half-height", `${halfHeight}px`);
    scheduleSectionNavigationUpdate();
}

function locateDockSection(sectionId, block = "start") {
    const target = elements.dockSections.querySelector(`[data-section-id="${sectionId}"]`);
    if (!target || target.hidden) return;
    const reduced = document.body.dataset.motion !== "full"
        || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    setSectionNavigationActive(sectionId);
    target.classList.remove("is-located");
    void target.offsetWidth;
    target.classList.add("is-located");
    target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block, inline: "nearest" });
    window.setTimeout(() => target.classList.remove("is-located"), 650);
}

function setupSectionNavigation() {
    elements.sectionRailButtons.forEach((button) => {
        button.addEventListener("click", () => locateDockSection(button.dataset.sectionTarget));
    });
    window.addEventListener("scroll", () => scheduleSectionNavigationUpdate(), { passive: true });
    document.addEventListener("focusin", (event) => {
        const section = event.target.closest?.(".dock-section");
        if (section && !section.hidden) setSectionNavigationActive(section.dataset.sectionId);
    });
    if (typeof ResizeObserver === "function" && elements.sectionRailList) {
        sectionRailResizeObserver = new ResizeObserver(() => {
            const halfHeight = Math.ceil((elements.sectionRailList.getBoundingClientRect().height || 0) / 2);
            elements.sectionRail?.style.setProperty("--section-rail-half-height", `${halfHeight}px`);
        });
        sectionRailResizeObserver.observe(elements.sectionRailList);
    }
    syncSectionNavigation();
}

function applySettings(settings = {}) {
    const resourceSection = elements.dockSections.querySelector('[data-section-id="resource"]');
    if (resourceSection) resourceSection.hidden = settings.qrPanelEnabled !== true || settings.sectionVisibility?.resource === false;
    const panelScale = ["small", "normal", "large"].includes(settings.panelScale) ? settings.panelScale : "normal";
    const overlayScale = ["small", "normal", "large"].includes(settings.overlayScale) ? settings.overlayScale : "normal";
    document.body.dataset.panelScale = panelScale;
    const panelTheme = settings.panelTheme === "light" ? "light" : "dark";
    document.body.dataset.panelTheme = panelTheme;
    elements.settingsThemeSummary.textContent = panelTheme === "dark" ? uiText("dark", "Escuro") : uiText("light", "Claro");
    elements.themeToggle.dataset.nextTheme = panelTheme === "dark" ? "light" : "dark";
    elements.themeToggle.setAttribute("aria-label", panelTheme === "dark" ? uiText("enableLight", "Ativar modo claro") : uiText("enableDark", "Ativar modo escuro"));
    elements.themeToggle.title = panelTheme === "dark" ? uiText("enableLight", "Ativar modo claro") : uiText("enableDark", "Ativar modo escuro");
    const indicatorStyle = ["dot", "vivo", "live"].includes(settings.liveIndicatorStyle) ? settings.liveIndicatorStyle : "dot";
    const indicatorPosition = ["top-right", "top-left", "bottom-right", "bottom-left"].includes(settings.liveIndicatorPosition) ? settings.liveIndicatorPosition : "top-right";
    document.body.dataset.liveIndicatorStyle = indicatorStyle;
    document.body.dataset.liveIndicatorPosition = indicatorPosition;
    elements.liveIndicatorLabel.textContent = indicatorStyle === "live" ? "LIVE" : uiText("live", "VIVO");
    elements.liveIndicatorLabel.hidden = indicatorStyle === "dot";

    const requestedColumns = Math.max(2, Math.min(6, Number(settings.gridColumns) || 3));
    const gridWidth = Math.max(320, elements.dockSections.clientWidth || window.innerWidth);
    const scaleFactor = panelScale === "large" ? 1.12 : panelScale === "small" ? 0.9 : 1;
    const minimumCardWidth = 165 * scaleFactor;
    const columnsThatFit = Math.max(1, Math.floor((gridWidth + 18) / (minimumCardWidth + 18)));
    const viewportWidth = window.innerWidth;
    const responsiveLimit = viewportWidth <= 760 ? 1 : viewportWidth <= 980 ? 2 : requestedColumns;
    const effectiveColumns = Math.max(1, Math.min(requestedColumns, columnsThatFit, responsiveLimit));
    const gridChanged = elements.dockSections.dataset.effectiveColumns !== String(effectiveColumns);
    elements.dockSections.style.setProperty("--grid-columns", String(effectiveColumns));
    elements.dockSections.dataset.requestedColumns = String(requestedColumns);
    elements.dockSections.dataset.effectiveColumns = String(effectiveColumns);
    elements.settingsGridSummary.textContent = `${requestedColumns} ${uiText(requestedColumns === 1 ? "division" : "divisions", requestedColumns === 1 ? "divisão" : "divisões")}`;

    if (!elements.settingsDialog.open) {
        elements.quickPanelScale.value = panelScale;
        elements.quickOverlayScale.value = overlayScale;
        elements.quickPanelTheme.value = panelTheme;
        elements.quickCacheWeeks.value = String([3, 5, 8, 12, 26, 52].includes(Number(settings.cacheWeeks)) ? Number(settings.cacheWeeks) : 3);
        elements.gridColumns.value = String(requestedColumns);
        elements.liveIndicatorStyle.value = indicatorStyle;
        elements.liveIndicatorPosition.value = indicatorPosition;
    }
    const lowerThirdLayout = settings.lowerThirdLayout === "manual" ? "manual" : "split";
    document.body.dataset.lowerThirdLayout = lowerThirdLayout;
    elements.lowerThirdLayout.value = lowerThirdLayout;
    elements.applySpeakerPositionField.hidden = lowerThirdLayout !== "manual";
    const slotCount = Number(settings.speakerSlotCount) === 4 ? 4 : 2;
    elements.speakerSlotCount.value = String(slotCount);
    elements.lowerThirdLongName.value = settings.lowerThirdLongName === "grow" ? "grow" : "shrink";
    const order = Array.isArray(settings.sectionOrder) ? settings.sectionOrder : [];
    const sections = [...elements.dockSections.querySelectorAll(":scope > .dock-section")];
    const visibility = settings.sectionVisibility || {};
    sections.forEach((section) => {
        if (section.dataset.sectionId === "resource") return;
        section.hidden = visibility[section.dataset.sectionId] === false;
    });
    const desired = [...sections].sort((a, b) => {
        const aPosition = order.indexOf(a.dataset.sectionId);
        const bPosition = order.indexOf(b.dataset.sectionId);
        return (aPosition < 0 ? 99 : aPosition) - (bPosition < 0 ? 99 : bPosition);
    });
    const sectionLayout = settings.sectionLayout && typeof settings.sectionLayout === "object" ? settings.sectionLayout : {};
    const sectionHeight = settings.sectionHeight && typeof settings.sectionHeight === "object" ? settings.sectionHeight : {};
    const layoutChanged = sections.some((section) => {
        const fallback = section.dataset.sectionId === "speakers" ? "2" : "1";
        const size = /^(?:[1-6]|full)$/.test(String(sectionLayout[section.dataset.sectionId])) ? String(sectionLayout[section.dataset.sectionId]) : fallback;
        const span = size === "full" ? effectiveColumns : Math.min(effectiveColumns, Number(size));
        const height = /^(?:auto|[1-4])$/.test(String(sectionHeight[section.dataset.sectionId])) ? String(sectionHeight[section.dataset.sectionId]) : "auto";
        return section.dataset.size !== size || section.dataset.heightSize !== height || section.style.getPropertyValue("--section-span") !== String(span);
    });
    const orderChanged = sections.some((section, index) => section !== desired[index]);
    if (!layoutChanged && !orderChanged && !gridChanged) {
        syncSectionNavigation();
        if (!dockLayoutInitialized) {
            dockLayoutInitialized = true;
            layoutDockMasonry();
        }
        return;
    }
    const before = captureDockPositions(sections);
    for (const section of sections) {
        const fallback = section.dataset.sectionId === "speakers" ? "2" : "1";
        const size = /^(?:[1-6]|full)$/.test(String(sectionLayout[section.dataset.sectionId])) ? String(sectionLayout[section.dataset.sectionId]) : fallback;
        const span = size === "full" ? effectiveColumns : Math.min(effectiveColumns, Number(size));
        section.dataset.size = size;
        section.dataset.heightSize = /^(?:auto|[1-4])$/.test(String(sectionHeight[section.dataset.sectionId])) ? String(sectionHeight[section.dataset.sectionId]) : "auto";
        section.style.setProperty("--section-span", String(span));
    }
    if (orderChanged) desired.forEach((section) => elements.dockSections.append(section));
    syncSectionNavigation();
    dockLayoutInitialized = true;
    layoutDockMasonry(before);
}

function renderSettingsGraphs() {
    if (!elements.settingsMetrics || !state) return;
    const options = performanceOptionsFor(normalizePerformance(state.overlay?.performanceMode), state.settings || {});
    const online = state.activity?.onlineStatus === "online";
    const metricItems = [
        [uiText("source", "Fonte"), online ? uiText("online", "Online") : uiText("local", "Local")],
        [uiText("onAirScenes", "Cenas no ar"), state.overlay?.visible ? uiText("oneActive", "1 ativa") : uiText("none", "Nenhuma")],
        [uiText("lowerThirds", "Lower thirds"), uiTextFormat("activeCount", "{count} ativos", { count: (state.overlay?.activeSpeakerIndices || []).length })],
        [uiText("profile", "Perfil"), ({ low: uiText("lightPerformance", "Leve"), normal: uiText("normal", "Normal"), full: uiText("full", "Completo"), custom: uiText("custom", "Personalizado") })[normalizePerformance(state.overlay?.performanceMode)] || uiText("full", "Completo")]
    ];
    elements.settingsMetrics.replaceChildren(...metricItems.map(([label, value]) => {
        const item = document.createElement("div");
        const labelElement = document.createElement("span");
        const valueElement = document.createElement("strong");
        labelElement.textContent = label;
        valueElement.textContent = value;
        item.append(labelElement, valueElement);
        return item;
    }));
    const levels = {
        animations: options.animations === "full" ? 100 : options.animations === "reduced" ? 58 : 12,
        fonts: options.onlineFonts ? 82 : 22,
        updates: options.fastUpdates ? 92 : 44
    };
    elements.graphAnimations.style.setProperty("--graph-level", `${levels.animations}%`);
    elements.graphFonts.style.setProperty("--graph-level", `${levels.fonts}%`);
    elements.graphUpdates.style.setProperty("--graph-level", `${levels.updates}%`);
}

function renderState(nextState) {
    if (!isStateObject(nextState) || !nextState.overlay || typeof nextState.overlay !== "object") return state;
    state = nextState;
    const settings = state.settings && typeof state.settings === "object" ? state.settings : {};
    lastKnownRevision = Number(state.revision || 0);
    window.PanelI18n?.sync(state.settings?.sourceLanguage || "pt");
    const meeting = state.meeting;
    applyMeetingTheme(meeting);
    if (meeting) {
        elements.meetingTitle.textContent = meeting.dateRange;
        elements.meetingScripture.textContent = meeting.bibleReading;
        elements.meetingPublication.textContent = `${meeting.publication?.symbol || ""} · ${meeting.publication?.period || ""}`;
        elements.sourceLink.href = meeting.sourceUrl || "#";
        elements.sourceLink.hidden = !meeting.sourceUrl;
        elements.weekYear.value = meeting.year;
        elements.weekNumber.value = meeting.week;
    }
    else {
        elements.meetingTitle.textContent = state.lastError || uiText("noWeek", "Não há uma semana disponível.");
        elements.meetingScripture.textContent = "";
        elements.meetingPublication.textContent = "";
    }
    renderPerformanceProfile(normalizePerformance(state.overlay?.performanceMode));
    applySettings(settings);
    renderProgramOptions();
    renderPartPreview();
    renderResourcePanel();
    renderSpeakerSlots();
    renderActionState();
    renderOperationUi();
    renderTimer();
    renderNotificationHistory(state.notifications || []);
    renderSettingsGraphs();
    ensurePanelPlayerEngine(state.settings || {});
    // Video state sync
    if (state?.overlay?.video) {
        videoState = adoptVideoState(state.overlay.video);
        renderVideoPlayer();
    }
    renderMediaSource();
    const overviewActive = JSON.stringify([state?.overlay?.video?.sourceId, state?.overlay?.video?.url,
        state?.overlay?.video?.showTitle, mediaListSignature, state?.settings?.sourceLanguage]);
    if (document.getElementById("mediaOverviewDialog")?.open && typeof renderMediaOverview === "function" && overviewActive !== overviewActiveIdentity) {
        overviewActiveIdentity = overviewActive;
        renderMediaOverview();
    }
    syncMeetingModeControls(settings.meetingMode || "auto");
    document.getElementById("meetingModeStatus").textContent = meeting?.type === "weekend" && meeting.program?.some(p => p.id.startsWith("weekend-")) ? uiText("weekend", "Fim de semana") : uiText("midweek", "Meio de semana");
    renderWeekendSongControl();
    if (elements.meetingCoverPreview) {
        elements.meetingCoverPreview.hidden = !meeting;
        if (meeting) {
            const labels = {
                midweekLabel: uiText("midweekMeeting", "Reunião do meio de semana"),
                weekendLabel: uiText("weekendMeeting", "Reunião do fim de semana"),
                bibleReading: uiText("bibleReading", "Leitura bíblica"),
                studyText: uiText("studyText", "Texto de estudo"),
                meetingWorkbook: uiText("meetingWorkbook", "Apostila da Reunião")
            };
            if (window.MeetingCoverRenderer) window.MeetingCoverRenderer.render(elements.meetingCoverPreview, meeting, labels);
            else {
                const root = elements.meetingCoverPreview;
                root.querySelector("[data-cover-label]").textContent = meeting.type === "weekend" ? labels.weekendLabel : labels.midweekLabel;
                root.querySelector("[data-cover-reading-label]").textContent = meeting.type === "weekend" ? labels.studyText : labels.bibleReading;
                root.querySelector("[data-cover-date]").textContent = meeting.dateRange || "";
                root.querySelector("[data-cover-scripture]").textContent = meeting.bibleReading || "";
                root.querySelector("[data-cover-publication]").textContent = meeting.publication?.period || labels.meetingWorkbook;
                const image = root.querySelector("[data-cover-image]");
                const source = String(meeting.publication?.coverPath || "").trim();
                image.hidden = !source;
                if (source) image.src = source;
                else image.removeAttribute("src");
            }
        }
    }
    renderStartupStatus(state.startup);
    renderMediaDownload(state.mediaDownload);
    elements.lastUpdated.textContent = formatUpdatedAt(state.lastUpdated);
    const activity = state.activity || {};
    const onlineStatus = activity.onlineStatus || "unknown";
    const sourceLabels = {
        online: uiText("officialOnline", "Dados oficiais online"),
        cached: uiText("localCopy", "Cópia local em uso"),
        offline: uiText("noOnlineSource", "Sem fonte online")
    };
    elements.onlineStatusText.textContent = sourceLabels[onlineStatus] || uiText("statusUnknown", "Estado ainda não verificado");
    elements.lastOnlineUpdate.textContent = formatTimestamp(activity.lastOnlineSuccess, uiText("neverOnline", "Ainda não houve sincronização online"));
    elements.lastOperatorChange.textContent = activity.lastOperatorAction
        ? `${formatTimestamp(activity.lastOperatorChange)} · ${window.PanelI18n?.translateValue(activity.lastOperatorAction) || activity.lastOperatorAction}`
        : uiText("noOperatorChange", "Nenhuma alteração do operador");
    elements.lastLocalUpdate.textContent = formatTimestamp(activity.lastLocalSave);
    const connectionLabel = onlineStatus === "online"
        ? uiText("panelOnline", "Painel local · fonte online")
        : onlineStatus === "cached"
            ? uiText("panelCached", "Painel local · cópia salva")
            : uiText("panelOffline", "Painel local · sem fonte online");
    setConnection(onlineStatus === "offline" ? "error" : "online", connectionLabel);
    window.PanelI18n?.apply(document);
}

async function request(url, options = {}) {
    const controller = new AbortController();
    const timeoutMs = url === "/api/refresh" ? 60000 : url === "/api/catalog/refresh" ? 240000 : ["/api/program", "/api/video", "/api/import-playlist"].includes(url) ? 90000 : 12000;
    const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
        const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
        if (url === "/api/state" && (!options.method || options.method === "GET") && lastKnownRevision >= 0 && options.cache !== "reload") {
            headers["If-None-Match"] = `"state-${lastKnownRevision}"`;
        }
        if (url === "/api/video/state" && (!options.method || options.method === "GET") && videoStateEtag && options.cache !== "reload") {
            headers["If-None-Match"] = videoStateEtag;
        }
        const response = await fetch(url, {
            cache: "no-store",
            ...options,
            signal: controller.signal,
            headers
        });
        if (response.status === 304) return null;
        if (url === "/api/video/state" && response.headers.get("ETag")) {
            videoStateEtag = response.headers.get("ETag");
        }
        const raw = await response.text();
        let payload = null;
        if (raw.trim()) {
            try { payload = JSON.parse(raw); }
            catch (_) { throw new Error(uiText("invalidServerResponse", "O servidor enviou uma resposta inválida. Tente novamente.")); }
        }
        if (!payload) throw new Error(uiText("emptyServerResponse", "O servidor encerrou a conexão antes de concluir a ação. Tente novamente."));
        if (!response.ok || payload.ok === false) {
            const error = new Error(payload.error || uiText("unableAction", "Não foi possível concluir a ação."));
            error.code = payload.errorCode || payload.code || "";
            error.params = payload.params || {};
            throw error;
        }
        return payload;
    }
    catch (error) {
        if (error?.name === "AbortError") throw new Error(uiText("serverTimeout", "O servidor demorou para responder. Tente novamente."));
        throw error;
    }
    finally {
        window.clearTimeout(timeoutId);
    }
}

function requireStatePayload(payload) {
    if (!isStateObject(payload?.state)) {
        throw new Error(uiText("invalidServerResponse", "O servidor enviou uma resposta incompleta. Tente novamente."));
    }
    return payload.state;
}

async function loadProjectNotice() {
    try {
        const response = await fetch("/project-notice.txt", { cache: "no-store" });
        if (!response.ok) return;
        const notice = (await response.text()).trim();
        if (notice) elements.projectNotice.textContent = notice;
    }
    catch (_) {
        // The HTML fallback remains visible if the shared notice is unavailable.
    }
}

async function loadVideoState() {
    if (!state?.overlay?.video?.url) return state;
    const payload = await request("/api/video/state");
    if (payload?.video) {
        videoState = adoptVideoState(payload.video, payload.serverNow);
        if (state?.overlay) {
            state = {
                ...state,
                overlay: {
                    ...state.overlay,
                    video: { ...payload.video },
                    visible: Boolean(payload.visible),
                    mode: payload.mode || state.overlay.mode
                }
            };
        }
        renderVideoHud();
        if (typeof renderMediaTitleToggle === "function") renderMediaTitleToggle();
        renderMultiview();
    }
    return state;
}

// Name and version come from the server (config/app.json), never from this file.
async function loadAppInfo() {
    try {
        const health = await request("/api/health", { cache: "no-store" });
        if (health?.releaseVersion) {
            const label = document.getElementById("appVersion");
            if (label) label.textContent = `v${health.releaseVersion}`;
        }
        if (health?.appName) document.querySelector('meta[name="application-name"]')?.setAttribute("content", health.appName);
    }
    catch { /* the static fallback in panel.html stays */ }
}

async function loadState({ force = false } = {}) {
    try {
        const nextState = await request("/api/state", { cache: force ? "reload" : "no-store" });
        if (!nextState) {
            await loadVideoState();
            return state;
        }
        const nextRevision = Number(nextState.revision || 0);
        // A GET started before a local POST may finish afterwards. Never let
        // that stale response roll the controls back to an older revision.
        if (force || nextRevision > lastKnownRevision) {
            const previousVideo = state?.overlay?.video;
            const nextVideo = nextState?.overlay?.video;
            if (previousVideo?.sessionId !== nextVideo?.sessionId || previousVideo?.sourceId !== nextVideo?.sourceId) {
                videoStateEtag = "";
            }
            if (overlayWritesPending > 0 && state?.overlay) {
                nextState.overlay = { ...nextState.overlay, ...state.overlay };
            }
            renderState(nextState);
        } else if (nextRevision === lastKnownRevision && nextState?.overlay?.video) {
            videoState = adoptVideoState(nextState.overlay.video);
            renderVideoHud();
            renderMultiview();
        }
        return nextState;
    }
    catch (error) {
        setConnection("error", uiText("serverUnavailable", "Servidor indisponível"));
        return null;
    }
}

function makeOverlayPatch(patch) {
    const overlay = { ...state.overlay, ...patch };
    delete overlay.speaker;
    return { overlay };
}

async function saveOverlay(patch) {
    if (!state) return null;
    overlayWritesPending += 1;
    const optimisticOverlay = { ...state.overlay, ...patch };
    delete optimisticOverlay.speaker;
    state = { ...state, overlay: optimisticOverlay };
    renderSpeakerSlots();
    renderActionState();
    const body = JSON.stringify({ overlay: optimisticOverlay });
    const task = overlaySaveQueue.then(async () => {
        try {
            const responseState = await request("/api/state", { method: "POST", body });
            const nextState = requireStatePayload({ state: responseState });
            if (overlayWritesPending > 1 && state?.overlay) {
                nextState.overlay = { ...nextState.overlay, ...state.overlay };
            }
            renderState(nextState);
            return nextState;
        }
        catch (error) {
            setConnection("error", error.message);
            notify(error, "error");
            return null;
        }
        finally {
            overlayWritesPending = Math.max(0, overlayWritesPending - 1);
        }
    });
    overlaySaveQueue = task.catch(() => null);
    return task;
}

async function sendOutputAction(action, extra = {}) {
    if (state?.overlay?.video?.url) {
        await videoAction("stop");
    }
    const task = outputActionQueue.then(async () => {
        try {
            const endpoint = action === "speaker-set" ? "/api/speaker" : "/api/action";
            const requestAction = action === "speaker-set" ? "set" : action;
            const payload = await request(endpoint, { method: "POST", body: JSON.stringify({ action: requestAction, ...extra }) });
            const nextState = requireStatePayload(payload);
            renderState(nextState);
            return nextState;
        }
        catch (error) {
            setConnection("error", error.message);
            notify(error, "error");
            return null;
        }
    });
    outputActionQueue = task.catch(() => null);
    return task;
}

// Shortcut to the "Parte selecionada" scene, placed on the timeline: show the prepared part,
// and hide it again when the speaker starts (which is what starts that part's clock).
function renderTimelineNextPart(timelineEnabled) {
    const button = elements.timelineNextPart;
    if (!button) return;
    const part = getSelectedPart();
    const onAir = Boolean(state?.overlay?.visible && state.overlay.mode === "part");
    button.hidden = !timelineEnabled;
    button.disabled = !part;
    button.setAttribute("aria-pressed", String(onAir));
    button.classList.toggle("is-active", onAir);
    button.textContent = onAir
        ? uiText("timelineHidePart", "Ocultar parte")
        : uiText("timelineShowNextPart", "Mostrar próxima parte");
    button.title = part ? String(part.title || "") : "";
}

async function togglePresentation(mode) {
    if (state?.overlay?.video?.url) {
        await videoAction("stop");
    }
    if (state?.overlay?.visible && state.overlay.mode === mode) {
        await sendOutputAction("hide");
        notifyKey("presentationHidden", "Apresentação ocultada");
        return;
    }
    let outputExtra = {};
    if (mode === "part") {
        const part = getSelectedPart();
        const materialResources = resourcesForPart(part);
        const requestedMaterialIndex = Number(state?.overlay?.studyMaterialIndex) || 0;
        const resource = materialResources.find((item) => item.materialIndex === requestedMaterialIndex) || resourceForPart(part);
        const showQr = state?.settings?.qrInPartEnabled !== false && (state?.settings?.partQrIds || []).includes(part?.id);
        outputExtra = {
            partId: part?.id || "",
            studyMaterialIndex: resource?.materialIndex || 0,
            resource: resource && showQr
                ? { label: resource.label, title: resource.title, subtitle: resource.subtitle, url: resource.url, caption: resource.caption }
                : { label: "", title: "", subtitle: "", url: "", caption: "" }
        };
    }
    await sendOutputAction(mode, outputExtra);
    const outputNotice = mode === "cover"
        ? ["coverOnAir", "Capa no ar"]
        : mode === "part"
            ? ["partOnAir", "Parte no ar"]
            : mode === "qr"
                ? ["qrOnAirToast", "Código QR no ar"]
                : ["timerOnAir", "Relógio no ar"];
    notifyKey(outputNotice[0], outputNotice[1]);
}

async function toggleResource() {
    if (state?.overlay?.visible && state.overlay.mode === "qr") return togglePresentation("qr");
    const selected = availableResources().find((resource) => resource.id === elements.resourceSource.value);
    const title = elements.resourceTitle.value.trim();
    const url = elements.resourceUrl.value.trim();
    if (!title) { notifyKey("titleRequired", "Informe o título do material.", "error"); return; }
    if (!/^https?:\/\//i.test(url)) { notifyKey("validLinkRequired", "Informe um link válido começando com https://.", "error"); return; }
    const simple = state?.settings?.qrDisplayMode === "simple";
    await saveOverlay({ resource: {
        label: simple ? "" : (selected?.label || "Material para leitura"),
        title,
        subtitle: simple ? "" : (selected?.subtitle || "Aponte a câmera para abrir no site"),
        url,
        caption: simple ? "" : (selected?.caption || "Leia no site")
    } });
    await togglePresentation("qr");
}

async function toggleSpeaker(index) {
    const wasActive = getActiveSpeakerIndices().includes(index);
    if (!wasActive && speakerDraftDirty.has(index)) await saveSpeakerNow(index);
    const task = outputActionQueue.then(async () => {
        try {
            const payload = await request("/api/speaker", { method: "POST", body: JSON.stringify({ action: "toggle", index }) });
            renderState(requireStatePayload(payload));
            const active = getActiveSpeakerIndices();
            if (active.includes(index)) notifyKey("lowerThirdOnAir", `Lower third ${index + 1} no ar`, "info", { index: index + 1 });
            else notifyKey("lowerThirdRemoved", "Lower third removida");
        }
        catch (error) {
            setConnection("error", error.message);
            notify(error, "error");
        }
    });
    outputActionQueue = task.catch(() => null);
    return task;
}

async function showSelectedSpeakers() {
    const indices = [...speakerBatchSelection].sort((a, b) => a - b);
    if (!indices.length) {
        notifyKey("selectLowerThird", "Selecione pelo menos uma lower third.", "error");
        return;
    }
    const active = getActiveSpeakerIndices();
    const sameSelection = active.length === indices.length && active.every((index) => indices.includes(index));
    await sendOutputAction("speaker-set", { indices: sameSelection ? [] : indices });
    if (sameSelection) notifyKey("lowerThirdsRemoved", "Lower thirds removidas");
    else notifyKey("lowerThirdsOnAir", `${indices.length} lower third${indices.length === 1 ? "" : "s"} no ar`, "info", { count: indices.length, suffix: indices.length === 1 ? "" : "s" });
}

function selectProgramPart(part) {
    if (!part) return;
    const patch = { selectedPartId: part.id, studyMaterialIndex: 0 };
    // Reflect the operator's selection before the server round trip completes.
    // This prevents a following QR/image click from acting on the previous part.
    state.overlay.selectedPartId = part.id;
    state.overlay.studyMaterialIndex = 0;
    renderPartPreview();
    renderMultiview();
    const resource = resourceForPart(part);
    const showQr = state?.settings?.qrInPartEnabled !== false && (state?.settings?.partQrIds || []).includes(part.id);
    patch.resource = resource && showQr
        ? { label: resource.label, title: resource.title, subtitle: resource.subtitle, url: resource.url, caption: resource.caption }
        : { label: "", title: "", subtitle: "", url: "", caption: "" };
    saveOverlay(patch);
}

function movePart(direction) {
    const parts = state?.meeting?.program || [];
    if (!parts.length) return;
    const currentIndex = Math.max(0, parts.findIndex((part) => part.id === state.overlay.selectedPartId));
    const nextIndex = Math.min(parts.length - 1, Math.max(0, currentIndex + direction));
    selectProgramPart(parts[nextIndex]);
}

function markSpeakerDraft(index) {
    speakerDraftDirty.add(index);
    renderSpeakerSlots();
}

async function saveSpeakerNow(index) {
    const speakers = normalizeSpeakers(state.overlay.speakers, state.overlay.speaker);
    const slot = elements.speakerSlots[index];
    speakers[index] = {
        name: slot.querySelector('[data-speaker-field="name"]').value,
        description: slot.querySelector('[data-speaker-field="description"]').value,
        showDescription: slot.querySelector('[data-speaker-field="showDescription"]').checked
    };
    const saved = await saveOverlay({ speakers });
    if (saved) {
        speakerDraftDirty.delete(index);
        renderSpeakerSlots();
    }
    return saved;
}

function parseDuration(value) {
    const normalized = String(value || "").trim().replace(",", ".");
    if (/^\d+(?::\d{1,2}){0,2}$/.test(normalized)) {
        const pieces = normalized.split(":").map(Number);
        if (pieces.length === 1) return pieces[0] * 60;
        if (pieces.length === 2) return pieces[0] * 60 + pieces[1];
        return pieces[0] * 3600 + pieces[1] * 60 + pieces[2];
    }
    return 0;
}

async function timerAction(action, value) {
    const task = timerActionQueue.then(async () => {
        try {
            const body = value === undefined ? { action } : { action, value };
            const payload = await request("/api/timer", { method: "POST", body: JSON.stringify(body) });
            renderState(requireStatePayload(payload));
            if (action === "start") notifyKey("clockStarted", "Relógio iniciado");
            if (action === "pause") notifyKey("clockPaused", "Relógio pausado");
            if (action === "reset") notifyKey("clockReset", "Relógio zerado");
        }
        catch (error) {
            setConnection("error", error.message);
            notify(error, "error");
        }
    });
    timerActionQueue = task.catch(() => null);
    return task;
}

async function refreshWeek(payload = {}) {
    const button = payload.week ? elements.loadWeek : elements.refreshCurrent;
    const previousLabel = button.textContent;
    button.disabled = true;
    button.textContent = uiText("refreshing", "Atualizando...");
    const loading = showLoading("Carregando semana", "Consultando os dados e preparando as imagens para o painel.");
    let completed = false;
    try {
        const result = await request("/api/refresh", { method: "POST", body: JSON.stringify(payload) });
        renderState(result.state);
        const finalState = await waitForPreparation(loading, result.state);
        renderState(finalState);
        notifyKey("programUpdated", "Programa atualizado");
        completed = true;
    }
    catch (error) {
        setConnection("error", error.message);
        notify(error, "error");
        showLoadingError(loading, error);
    }
    finally {
        if (completed) hideLoading(loading);
        button.disabled = false;
        button.textContent = previousLabel;
    }
}

async function waitForPreparation(loading, initialState) {
    let currentState = initialState;
    const deadline = Date.now() + 180000;
    while (Date.now() < deadline) {
        const startup = currentState?.startup || {};
        updateLoadingProgress(startup.progress, startup.message);
        if (startup.status === "ready") return currentState;
        if (startup.status === "error") throw new Error(startup.message || uiText("weekLoadFailed", "Não foi possível carregar a semana."));
        await new Promise((resolve) => window.setTimeout(resolve, 260));
        const nextState = await request("/api/state", { cache: "reload" });
        if (isStateObject(nextState)) {
            currentState = nextState;
            renderState(currentState);
        }
    }
    throw new Error(uiText("refreshTimeout", "A atualização demorou mais que o esperado. Tente novamente."));
}

async function saveSettings(patch, { propagateError = false } = {}) {
    state = { ...state, settings: { ...(state.settings || {}), ...patch } };
    applySettings(state.settings);
    const task = settingsSaveQueue.then(async () => {
        try {
            const settings = { ...(state.settings || {}) };
            const payload = await request("/api/settings", { method: "POST", body: JSON.stringify({ settings }) });
            if (!isStateObject(payload?.state)) throw new Error(uiText("invalidServerResponse", "Resposta inválida do servidor."));
            renderState(requireStatePayload(payload));
        }
        catch (error) {
            setConnection("error", error.message);
            notify(error, "error");
            if (propagateError) throw error;
        }
    });
    settingsSaveQueue = task.catch(() => null);
    return task;
}

function openProgramDialog(part = null, source = document.activeElement) {
    resetEditorForm(elements.programDialog.querySelector("form"));
    elements.programDialogTitle.textContent = part ? uiText("editPart", "Editar parte") : uiText("addPart", "Adicionar parte");
    elements.programEditId.value = part?.id || "";
    elements.programSection.value = part?.section || "TESOUROS DA PALAVRA DE DEUS";
    elements.programTitle.value = part?.title || "";
    elements.programTime.value = part?.duration || "";
    elements.programDetail.value = part?.detail || "";
    const display = part?.display || {};
    elements.programShowTitle.value = String(display.title !== false);
    elements.programShowDuration.value = String(display.duration !== false);
    elements.programShowDetail.value = String(display.detail !== false);
    elements.programShowImage.value = String(part ? display.image !== false : false);
    elements.programShowQr.value = String(display.qr === true);
    elements.programShowStudy.value = String(part ? display.study !== false : false);
    elements.programStudyBook.value = part?.study?.book || "";
    const studyChapter = part?.study?.chapter || "";
    elements.programStudyContext.value = [studyChapter, cleanStudyContext(part?.study?.subject, studyChapter)].filter(Boolean).join(" ");
    elements.programStudyTitle.value = part?.study?.title || "";
    elements.programImageFile.value = "";
    elements.programImageUrl.value = part?.imageSourceUrl || "";
    elements.programQrTitle.value = part?.resourceTitle || "";
    elements.programQrUrl.value = part?.resourceUrl || "";
    syncProgramEditorSources(part);
    updateProgramDialogPreview();
    showDialog(elements.programDialog, source);
    window.setTimeout(() => elements.programTitle.focus(), 0);
}

function updateProgramDialogPreview() {
    window.clearTimeout(programPreviewTimer);
    programPreviewTimer = window.setTimeout(() => {
        elements.programPreviewTitle.textContent = elements.programShowTitle.value === "false" ? uiText("titleHidden", "Título oculto") : (elements.programTitle.value.trim() || uiText("partTitle", "Título da parte"));
        elements.programPreviewStudy.textContent = elements.programShowStudy.value === "false" ? "" : [elements.programStudyBook.value.trim(), elements.programStudyContext.value.trim(), elements.programStudyTitle.value.trim()].filter(Boolean).join(" · ");
        elements.programPreviewMeta.textContent = elements.programShowDuration.value === "false" ? "" : (elements.programTime.value.trim() ? `(${elements.programTime.value.trim()})` : "");
        elements.programPreviewDetail.textContent = elements.programShowDetail.value === "false" ? uiText("descriptionHidden", "Descrição oculta") : (elements.programDetail.value.trim() || uiText("descriptionPlaceholder", "A descrição aparecerá aqui."));
        renderProgramDialogPreviewMedia();
    }, 650);
}

function currentEditorPart() {
    const id = elements.programEditId.value;
    return id ? (state?.meeting?.program || []).find((part) => part.id === id) || null : null;
}

function syncProgramEditorSources(part = currentEditorPart()) {
    const resource = resourceForPart(part);
    const showImage = elements.programShowImage.value === "true";
    const showQr = elements.programShowQr.value === "true";
    elements.editorStudyFields.hidden = elements.programShowStudy.value !== "true";
    const hasImage = Boolean(part?.study?.imagePath || part?.imagePath);
    elements.programImageField.hidden = !showImage;
    elements.programImageUrlField.hidden = false;
    elements.programQrSource.hidden = !showQr;
    if (resource?.url && !elements.programQrUrl.value) {
        elements.programQrTitle.value = resource.title || "";
        elements.programQrUrl.value = resource.url || "";
    }
    renderProgramDialogPreviewMedia();
}

let programPreviewObjectUrl = "";
elements.programPreviewImage?.addEventListener("error", () => {
    // A missing or unreadable file must not leave a broken-image icon in the editor preview.
    elements.programPreviewImage.hidden = true;
    elements.programPreviewImage.removeAttribute("src");
    if (elements.programPreviewMedia) elements.programPreviewMedia.hidden = elements.programPreviewQrCard.hidden;
});
function renderProgramDialogPreviewMedia() {
    const showImage = elements.programShowImage.value === "true";
    const showQr = elements.programShowQr.value === "true";
    const file = elements.programImageFile.files?.[0];
    const editorPart = currentEditorPart();
    const qrUrl = elements.programQrUrl.value.trim() || resourceForPart(editorPart)?.url || "";
    const imageUrl = file ? URL.createObjectURL(file) : elements.programImageUrl.value.trim() || editorPart?.study?.imagePath || editorPart?.imagePath || "";
    if (programPreviewObjectUrl) URL.revokeObjectURL(programPreviewObjectUrl);
    programPreviewObjectUrl = file ? imageUrl : "";
    elements.programPreviewImage.hidden = !showImage || !imageUrl;
    if (elements.programPreviewImage.hidden) elements.programPreviewImage.removeAttribute("src");
    else elements.programPreviewImage.src = imageUrl;
    elements.programPreviewQr.replaceChildren();
    elements.programPreviewQrCard.hidden = true;
    elements.programPreviewQrTitle.textContent = elements.programQrTitle.value.trim() || uiText("materialForReading", "Material para leitura");
    elements.programPreviewQrUrl.textContent = qrUrl.length > 76 ? `${qrUrl.slice(0, 73)}...` : qrUrl;
    if (showQr && qrUrl && typeof window.qrcode === "function") {
        try {
            const code = window.qrcode(0, "M");
            code.addData(qrUrl);
            code.make();
            elements.programPreviewQr.innerHTML = code.createSvgTag(3, 0);
            elements.programPreviewQrCard.hidden = false;
        }
        catch (_) { /* The final overlay validates and renders the same URL. */ }
    }
    elements.programPreviewMedia.hidden = elements.programPreviewImage.hidden && elements.programPreviewQrCard.hidden;
}

function cleanStudyContext(value, chapter = "") {
    let context = String(value || "").trim().replace(/^(?:\d+\s*)+/, "").trim();
    const chapterValue = String(chapter || "").trim();
    if (chapterValue && context === chapterValue) context = "";
    return context;
}

function readImageForUpload(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            const source = String(reader.result || "");
            const image = new Image();
            image.onload = () => {
                const limit = 2400;
                const ratio = Math.min(1, limit / Math.max(image.naturalWidth || limit, image.naturalHeight || limit));
                const canvas = document.createElement("canvas");
                canvas.width = Math.max(1, Math.round((image.naturalWidth || limit) * ratio));
                canvas.height = Math.max(1, Math.round((image.naturalHeight || limit) * ratio));
                canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL("image/jpeg", 0.88));
            };
            image.onerror = () => reject(new Error("Não foi possível ler a imagem selecionada."));
            image.src = source;
        };
        reader.onerror = () => reject(new Error("Não foi possível ler a imagem selecionada."));
        reader.readAsDataURL(file);
    });
}

function openResourceDialog(resource = null, source = document.activeElement) {
    resetEditorForm(elements.resourceDialog.querySelector("form"));
    const isEdit = resource && String(resource.id).startsWith("custom-");
    elements.resourceDialogTitle.textContent = isEdit ? uiText("editResource", "Editar material") : uiText("addResource", "Adicionar material");
    elements.resourceEditId.value = isEdit ? resource.id : "";
    elements.resourceDialogLabel.value = isEdit ? resource.label : "Material para leitura";
    elements.resourceDialogName.value = isEdit ? resource.title : "";
    elements.resourceDialogSubtitle.value = isEdit ? resource.subtitle : "";
    elements.resourceDialogUrl.value = isEdit ? resource.url : "";
    elements.resourceDialogCaption.value = isEdit ? resource.caption : "Leia no site";
    showDialog(elements.resourceDialog, source);
    window.setTimeout(() => elements.resourceDialogName.focus(), 0);
}

async function submitResourceDialog(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (form.getAttribute("aria-busy") === "true") return;
    const session = editorFormSessions.get(form);
    setFormFeedback(form);
    const title = elements.resourceDialogName.value.trim();
    const url = elements.resourceDialogUrl.value.trim();
    if (!title || !/^https?:\/\//i.test(url)) {
        setFormFeedback(form, uiText("resourceFieldsRequired", "Informe um título e um link válido começando com https://."));
        notifyKey("resourceFieldsRequired", "Informe um título e um link válido começando com https://.", "error");
        return;
    }
    const id = elements.resourceEditId.value || `custom-${Date.now().toString(36)}`;
    const item = { id, label: elements.resourceDialogLabel.value.trim() || "Material para leitura", title, subtitle: elements.resourceDialogSubtitle.value.trim(), url, caption: elements.resourceDialogCaption.value.trim() || "Leia no site" };
    const items = [...(state?.settings?.qrCustomItems || [])].filter((entry) => entry.id !== id);
    items.push(item);
    setFormBusy(form, true);
    try {
        await saveSettings({ qrCustomItems: items }, { propagateError: true });
        if (editorFormSessions.get(form) !== session || !elements.resourceDialog.open) return;
        closeDialog(elements.resourceDialog);
        window.setTimeout(() => {
            elements.resourceSource.value = id;
            syncResourceFields();
        }, 0);
        notifyKey(elements.resourceEditId.value ? "resourceEdited" : "resourceAdded", elements.resourceEditId.value ? "Material editado" : "Material adicionado");
    }
    catch (error) {
        if (editorFormSessions.get(form) !== session) return;
        setFormFeedback(form, friendlyError(error));
        notify(error, "error");
    }
    finally { if (editorFormSessions.get(form) === session) setFormBusy(form, false); }
}

function openResourceDeleteDialog() {
    const resource = selectedResource();
    if (!resource || !String(resource.id).startsWith("custom-")) return;
    pendingResourceDeleteId = resource.id;
    elements.confirmTitle.textContent = uiText("deleteResourceConfirm", "Excluir este material?");
    elements.confirmMessage.textContent = uiTextFormat("deleteResourceMessage", `“${resource.title}” será removido dos materiais QR personalizados.`, { title: resource.title });
    showDialog(elements.confirmDialog);
}

async function submitProgramDialog(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (form.getAttribute("aria-busy") === "true") return;
    const session = editorFormSessions.get(form);
    setFormBusy(form, true);
    setFormFeedback(form);
    const id = elements.programEditId.value;
    const action = id ? "update" : "add";
    try {
        const currentPart = action === "update" ? currentEditorPart() : null;
        const recognizedResource = resourceForPart(currentPart);
        const imageFile = elements.programImageFile.files?.[0];
        const imageUrl = elements.programImageUrl.value.trim();
        const qrTitle = elements.programQrTitle.value.trim();
        const qrUrl = elements.programQrUrl.value.trim() || recognizedResource?.url || "";
        const studyContext = cleanStudyContext(elements.programStudyContext.value, currentPart?.study?.chapter);
        if (elements.programShowQr.value === "true" && !qrUrl) throw new Error(uiText("qrMaterialRequired", "Para mostrar o QR, informe o link do material."));
        if (elements.programShowImage.value === "true" && !currentPart?.imagePath && !currentPart?.study?.imagePath && !imageFile && !imageUrl) throw new Error(uiText("imageMaterialRequired", "Para mostrar a imagem, escolha um arquivo ou informe o link da imagem."));
        if (imageUrl && !/^https?:\/\//i.test(imageUrl)) throw new Error(uiText("imageUrlInvalid", "O link da imagem deve começar com https://."));
        let imageData = "";
        if (imageFile) {
            if (!/^image\/(?:jpeg|png|webp)$/i.test(imageFile.type)) throw new Error(uiText("imageTypeInvalid", "Escolha uma imagem JPG, PNG ou WebP."));
            if (imageFile.size > 24 * 1024 * 1024) throw new Error(uiText("imageTooLarge", "A imagem deve ter no máximo 24 MB antes da otimização."));
            imageData = await readImageForUpload(imageFile);
        }
        if (editorFormSessions.get(form) !== session || !elements.programDialog.open) return;
        const payload = await request("/api/program", {
            method: "POST",
            body: JSON.stringify({
                action,
                id,
                section: elements.programSection.value,
                title: elements.programTitle.value,
                duration: elements.programTime.value,
                detail: elements.programDetail.value,
                display: {
                    title: elements.programShowTitle.value === "true",
                    duration: elements.programShowDuration.value === "true",
                    detail: elements.programShowDetail.value === "true",
                    image: elements.programShowImage.value === "true",
                    qr: elements.programShowQr.value === "true",
                    study: elements.programShowStudy.value === "true"
                },
                qr: {
                    title: qrTitle || recognizedResource?.title || "Material para leitura",
                    url: qrUrl,
                    custom: Boolean(qrUrl && (!recognizedResource || qrUrl !== recognizedResource.url || (qrTitle && qrTitle !== recognizedResource.title))),
                    subtitle: recognizedResource?.subtitle || "",
                    caption: recognizedResource?.caption || "Leia no site"
                },
                study: {
                    book: elements.programStudyBook.value,
                    context: studyContext,
                    title: elements.programStudyTitle.value
                },
                imageData,
                imageName: imageFile?.name || "",
                imageUrl: imageFile ? "" : imageUrl
            })
        });
        if (editorFormSessions.get(form) !== session || !elements.programDialog.open) return;
        if (!isStateObject(payload?.state)) throw new Error(uiText("invalidServerResponse", "Resposta inválida do servidor."));
        closeDialog(elements.programDialog);
        renderState(requireStatePayload(payload));
        const updatedPart = payload.state.meeting?.program?.find((part) => part.id === (id || payload.state.overlay?.selectedPartId));
        if (updatedPart && payload.state.overlay?.visible && updatedPart.id === payload.state.overlay.selectedPartId) {
            const updatedResource = resourceForPart(updatedPart);
            const qrEnabled = payload.state.settings?.qrInPartEnabled !== false && payload.state.settings?.partQrIds?.includes(updatedPart.id);
            await saveOverlay({ resource: qrEnabled && updatedResource?.url ? { label: updatedResource.label, title: updatedResource.title, subtitle: updatedResource.subtitle, url: updatedResource.url, caption: updatedResource.caption } : { label: "", title: "", subtitle: "", url: "", caption: "" } });
        }
        notifyKey(id ? "partEdited" : "partAdded", id ? "Parte editada" : "Parte adicionada");
    }
    catch (error) {
        if (editorFormSessions.get(form) !== session) return;
        setFormFeedback(form, friendlyError(error));
        notify(error, "error");
    }
    finally { if (editorFormSessions.get(form) === session) setFormBusy(form, false); }
}

function openDeleteDialog() {
    const part = getSelectedPart();
    if (!part) return;
    pendingDeleteId = part.id;
    elements.confirmTitle.textContent = uiText("deletePartConfirm", "Apagar esta parte?");
    elements.confirmMessage.textContent = uiTextFormat("deletePartMessage", `“${part.title}” será removida do programa local desta semana.`, { title: part.title });
    showDialog(elements.confirmDialog);
}

function openSettingsResetDialog(target) {
    const labels = {
        shortcuts: uiText("resetShortcutsLabel", "os atalhos"),
        layout: uiText("resetLayoutLabel", "a ordem e o tamanho do painel"),
        all: uiText("resetAllLabel", "todas as configurações")
    };
    if (!labels[target]) return;
    pendingSettingsReset = target;
    elements.confirmTitle.textContent = uiTextFormat("resetConfirm", `Redefinir ${labels[target]}?`, { label: labels[target] });
    elements.confirmMessage.textContent = uiText("resetPending", "A mudança ficará pendente até você clicar em Aplicar. O programa, a semana e os nomes serão preservados.");
    showDialog(elements.confirmDialog);
}

function applySettingsResetToDraft(target) {
    if (!settingsDraft) return;
    const defaults = defaultPanelSettings();
    if (target === "shortcuts") settingsDraft.settings.shortcuts = defaults.shortcuts;
    if (target === "layout") {
        settingsDraft.settings.sectionOrder = defaults.sectionOrder;
        settingsDraft.settings.sectionLayout = defaults.sectionLayout;
        settingsDraft.settings.gridColumns = defaults.gridColumns;
    }
    if (target === "all") {
        settingsDraft.settings = defaults;
        settingsDraft.performanceMode = "full";
    }
    markSettingsDraft();
    syncSettingsDraftForm();
}

async function confirmDelete(event) {
    event.preventDefault();
    if (pendingSettingsReset) {
        const target = pendingSettingsReset;
        pendingSettingsReset = "";
        applySettingsResetToDraft(target);
        closeDialog(elements.confirmDialog);
        notifyKey("defaultsLoaded", "Padrões carregados; clique em Aplicar para confirmar");
        return;
    }
    if (pendingResourceDeleteId) {
        const id = pendingResourceDeleteId;
        pendingResourceDeleteId = "";
        try {
            await saveSettings({ qrCustomItems: (state?.settings?.qrCustomItems || []).filter((item) => item.id !== id) });
            closeDialog(elements.confirmDialog);
            notifyKey("resourceRemoved", "Material excluído");
        }
        catch (error) {
            notify(error, "error");
        }
        return;
    }
    try {
        const payload = await request("/api/program", { method: "POST", body: JSON.stringify({ action: "delete", id: pendingDeleteId }) });
        closeDialog(elements.confirmDialog);
        renderState(requireStatePayload(payload));
        notifyKey("partRemoved", "Parte apagada");
    }
    catch (error) {
        notify(error, "error");
    }
}

function isoWeekForDate(value) {
    const date = new Date(`${value}T12:00:00`);
    if (Number.isNaN(date.getTime())) return null;
    const weekday = date.getDay() || 7;
    date.setDate(date.getDate() + 4 - weekday);
    const year = date.getFullYear();
    const start = new Date(year, 0, 1);
    const week = Math.ceil((((date - start) / 86400000) + 1) / 7);
    return { year, week };
}

function setWeekPickerMode(mode) {
    weekPickerMode = mode === "date" ? "date" : "number";
    elements.weekModeButtons.forEach((button) => {
        const active = button.dataset.weekMode === weekPickerMode;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
    });
    elements.weekPanes.forEach((pane) => { pane.hidden = pane.dataset.weekPane !== weekPickerMode; });
    if (weekPickerMode === "date") updateWeekDateResult();
}

function positionWeekPicker() {
    const picker = document.querySelector(".week-picker");
    if (!picker?.open) return;
    const summary = picker.querySelector(":scope > summary");
    const viewportHeight = Math.floor(window.visualViewport?.height || window.innerHeight || 844);
    const bottom = Math.ceil(summary?.getBoundingClientRect().bottom || 142);
    const top = Math.max(12, Math.min(bottom + 8, viewportHeight - 172));
    picker.style.setProperty("--week-picker-top", `${top}px`);
    picker.style.setProperty("--week-picker-max-height", `${Math.max(160, viewportHeight - top - 12)}px`);
}

function updateWeekDateResult() {
    const identity = isoWeekForDate(elements.weekDate.value);
    elements.weekDateResult.textContent = identity
        ? uiTextFormat("dateWeekResult", `A data escolhida pertence à semana ${identity.week} de ${identity.year}. A troca automática ocorre na segunda-feira.`, { week: identity.week, year: identity.year })
        : uiText("chooseDate", "Escolha uma data para identificar automaticamente a semana.");
}

function setupDragOrdering() {
    const orderedSections = () => [...elements.dockSections.querySelectorAll(":scope > .dock-section")];
    const visibleSections = () => orderedSections().filter(section => !section.hidden);

    const stopAutoScroll = () => {
        window.cancelAnimationFrame(reorderAutoScrollFrame);
        reorderAutoScrollFrame = null;
    };

    const animatePlaceholderChange = (before) => {
        window.requestAnimationFrame(() => animateDockChange(before, visibleSections(), { duration: 0.18, scale: false }));
    };

    const updatePlaceholder = (current, clientX, clientY) => {
        const candidates = visibleSections().filter(section => section !== current.section);
        if (!candidates.length || !current.placeholder?.isConnected) return;
        const scored = candidates.map((section) => {
            const rect = section.getBoundingClientRect();
            const dx = clientX < rect.left ? rect.left - clientX : clientX > rect.right ? clientX - rect.right : 0;
            const dy = clientY < rect.top ? rect.top - clientY : clientY > rect.bottom ? clientY - rect.bottom : 0;
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;
            const centerBias = Math.hypot((clientX - centerX) / Math.max(rect.width, 1), (clientY - centerY) / Math.max(rect.height, 1));
            return { section, rect, score: (dx * dx) + (dy * dy) + centerBias };
        }).sort((a, b) => a.score - b.score);
        const target = scored[0];
        if (!target) return;
        const dockRect = elements.dockSections.getBoundingClientRect();
        const columns = Math.max(1, Number(elements.dockSections.dataset.effectiveColumns) || 1);
        const inTargetBand = clientY >= target.rect.top - 12 && clientY <= target.rect.bottom + 12;
        const useHorizontalAxis = columns > 1 && inTargetBand && target.rect.width < dockRect.width * 0.86;
        const after = useHorizontalAxis
            ? clientX >= target.rect.left + target.rect.width / 2
            : clientY >= target.rect.top + target.rect.height / 2;
        const targetIndex = candidates.indexOf(target.section);
        const anchor = after ? candidates[targetIndex + 1] || null : target.section;
        const dropKey = `${target.section.dataset.sectionId}:${after ? "after" : "before"}`;
        if (dropKey === current.dropKey) return;
        const before = captureDockPositions(candidates);
        current.dropKey = dropKey;
        elements.dockSections.insertBefore(current.placeholder, anchor);
        animatePlaceholderChange(before);
    };

    const runAutoScroll = () => {
        reorderAutoScrollFrame = null;
        const current = reorderState;
        if (!current?.active) return;
        const edge = Math.min(96, Math.max(64, window.innerHeight * 0.14));
        let velocity = 0;
        if (current.clientY < edge) velocity = -Math.ceil((edge - current.clientY) / 7);
        else if (current.clientY > window.innerHeight - edge) velocity = Math.ceil((current.clientY - (window.innerHeight - edge)) / 7);
        velocity = Math.max(-18, Math.min(18, velocity));
        if (!velocity) return;
        window.scrollBy(0, velocity);
        updatePlaceholder(current, current.clientX, current.clientY);
        reorderAutoScrollFrame = window.requestAnimationFrame(runAutoScroll);
    };

    const scheduleAutoScroll = () => {
        if (!reorderAutoScrollFrame) reorderAutoScrollFrame = window.requestAnimationFrame(runAutoScroll);
    };

    const finishReorder = (commit = true) => {
        const current = reorderState;
        if (!current) return;
        stopAutoScroll();
        const beforeSections = current.active ? [...visibleSections(), current.section] : [];
        const before = current.active ? captureDockPositions(beforeSections) : null;
        if (!commit && current.active) {
            current.placeholder?.remove();
            const nextId = current.originalOrder[current.originalIndex + 1];
            const originalAnchor = nextId
                ? elements.dockSections.querySelector(`:scope > .dock-section[data-section-id="${nextId}"]`)
                : null;
            elements.dockSections.insertBefore(current.section, originalAnchor);
        }
        else if (current.placeholder?.isConnected) {
            elements.dockSections.insertBefore(current.section, current.placeholder);
            current.placeholder.remove();
        }
        for (const property of ["position", "left", "top", "width", "height", "margin", "pointerEvents", "zIndex", "willChange", "transform"]) {
            current.section.style[property] = "";
        }
        current.section.classList.remove("is-dragging");
        document.body.classList.remove("is-reordering");
        current.handle.releasePointerCapture?.(current.pointerId);
        const sectionOrder = orderedSections().map(item => item.dataset.sectionId);
        const changed = commit && current.active && sectionOrder.join("|") !== current.originalOrder.join("|");
        reorderState = null;
        if (current.active) {
            syncSectionNavigation();
            layoutDockMasonry(before);
        }
        if (changed) {
            saveSettings({ sectionOrder });
            notifyKey("sectionOrderSaved", "Ordem das seções salva");
        }
    };

    elements.dockSections.addEventListener("pointerdown", (event) => {
        const handle = event.target.closest(".section-drag-handle");
        if (!handle || event.button !== 0 || reorderState) return;
        const section = handle.closest(".dock-section");
        if (!section) return;
        event.preventDefault();
        const originalOrder = orderedSections().map(item => item.dataset.sectionId);
        reorderState = {
            section,
            handle,
            startX: event.clientX,
            startY: event.clientY,
            clientX: event.clientX,
            clientY: event.clientY,
            active: false,
            pointerId: event.pointerId,
            placeholder: null,
            originalOrder,
            originalIndex: originalOrder.indexOf(section.dataset.sectionId),
            dropKey: ""
        };
        handle.setPointerCapture?.(event.pointerId);
    });

    elements.dockSections.addEventListener("keydown", (event) => {
        const handle = event.target.closest(".section-drag-handle");
        if (!handle || !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
        const section = handle.closest(".dock-section");
        const sections = visibleSections();
        const index = sections.indexOf(section);
        const direction = ["ArrowUp", "ArrowLeft"].includes(event.key) ? -1 : 1;
        const target = sections[index + direction];
        if (!section || !target) return;
        event.preventDefault();
        const before = captureDockPositions(sections);
        if (direction < 0) elements.dockSections.insertBefore(section, target);
        else elements.dockSections.insertBefore(section, target.nextElementSibling);
        const sectionOrder = orderedSections().map(item => item.dataset.sectionId);
        syncSectionNavigation();
        layoutDockMasonry(before);
        saveSettings({ sectionOrder });
        notifyKey("sectionOrderSaved", "Ordem das seções salva");
        handle.focus({ preventScroll: true });
    });

    window.addEventListener("pointermove", (event) => {
        const current = reorderState;
        if (!current || event.pointerId !== current.pointerId) return;
        current.clientX = event.clientX;
        current.clientY = event.clientY;
        const distance = Math.hypot(event.clientX - current.startX, event.clientY - current.startY);
        if (!current.active && distance < 8) return;
        if (!current.active) {
            current.active = true;
            const sectionBox = current.section.getBoundingClientRect();
            current.pointerOffsetX = event.clientX - sectionBox.left;
            current.pointerOffsetY = event.clientY - sectionBox.top;
            current.fixedLeft = sectionBox.left;
            current.fixedTop = sectionBox.top;
            const placeholder = document.createElement("div");
            placeholder.className = "dock-placeholder";
            placeholder.dataset.size = current.section.dataset.size || "1";
            placeholder.style.setProperty("--section-span", current.section.style.getPropertyValue("--section-span") || "1");
            placeholder.style.gridRowEnd = current.section.style.gridRowEnd;
            placeholder.style.minHeight = `${sectionBox.height}px`;
            current.placeholder = placeholder;
            elements.dockSections.insertBefore(placeholder, current.section);
            current.section.classList.add("is-dragging");
            document.body.classList.add("is-reordering");
            Object.assign(current.section.style, {
                position: "fixed",
                left: `${sectionBox.left}px`,
                top: `${sectionBox.top}px`,
                width: `${sectionBox.width}px`,
                height: `${sectionBox.height}px`,
                margin: "0",
                pointerEvents: "none",
                zIndex: "100",
                willChange: "transform"
            });
            document.body.append(current.section);
        }
        const dragX = event.clientX - current.pointerOffsetX - current.fixedLeft;
        const dragY = event.clientY - current.pointerOffsetY - current.fixedTop;
        current.section.style.transform = `translate3d(${dragX}px, ${dragY}px, 0) scale(1.012)`;
        updatePlaceholder(current, event.clientX, event.clientY);
        scheduleAutoScroll();
    });

    window.addEventListener("pointerup", () => finishReorder(true));
    window.addEventListener("pointercancel", () => finishReorder(false));
}

function setupSectionResizing() {
    const applyPreviewSize = (section, size) => {
        const columns = Math.max(1, Number(elements.dockSections.dataset.effectiveColumns) || 1);
        const span = size === "full" ? columns : Math.max(1, Math.min(columns, Number(size) || 1));
        section.dataset.size = size;
        section.style.setProperty("--section-span", String(span));
    };

    const finishResize = () => {
        const current = sectionResizeState;
        if (!current) return;
        const sections = [...elements.dockSections.querySelectorAll(":scope > .dock-section")];
        const before = captureDockPositions(sections);
        current.handle.classList.remove("is-resizing");
        const requestedColumns = Math.max(2, Number(state?.settings?.gridColumns) || 3);
        let finalSize = current.section.dataset.size;
        if (!current.didDrag) {
            const currentSpan = current.initial === "full" ? requestedColumns : Number(current.initial) || 1;
            finalSize = currentSpan >= requestedColumns ? "1" : String(currentSpan + 1);
            applyPreviewSize(current.section, finalSize);
        }
        sectionResizeState = null;
        if (finalSize !== current.initial) {
            layoutDockMasonry(before);
            const sectionLayout = { ...(state?.settings?.sectionLayout || {}), [current.section.dataset.sectionId]: finalSize };
            saveSettings({ sectionLayout });
            notify(`${uiText("sectionWith", "Seção com")} ${finalSize} ${uiText(finalSize === "1" ? "division" : "divisions", finalSize === "1" ? "divisão" : "divisões")}`);
        }
    };

    elements.dockSections.querySelectorAll(":scope > .dock-section").forEach((section) => {
        const handle = document.createElement("button");
        handle.type = "button";
        handle.className = "section-resize-handle";
        handle.title = uiText("resizeHint", "Arraste ou clique para alternar o tamanho");
        handle.setAttribute("aria-label", uiText("resizeSection", "Redimensionar seção"));
        handle.textContent = "↔";
        section.append(handle);
        handle.addEventListener("pointerdown", (event) => {
            event.preventDefault();
            event.stopPropagation();
            const initial = section.dataset.size || "1";
            const columns = Math.max(1, Number(elements.dockSections.dataset.effectiveColumns) || 1);
            const gridStyle = getComputedStyle(elements.dockSections);
            const gap = Number.parseFloat(gridStyle.columnGap) || 18;
            const columnWidth = Math.max(48, (elements.dockSections.clientWidth - (gap * (columns - 1))) / columns);
            sectionResizeState = {
                section,
                handle,
                pointerId: event.pointerId,
                startX: event.clientX,
                initial,
                didDrag: false,
                columnStep: columnWidth + gap
            };
            handle.classList.add("is-resizing");
            handle.setPointerCapture?.(event.pointerId);
        });
    });

    window.addEventListener("pointermove", (event) => {
        const current = sectionResizeState;
        if (!current || event.pointerId !== current.pointerId) return;
        const delta = event.clientX - current.startX;
        current.didDrag = current.didDrag || Math.abs(delta) > 8;
        const requestedColumns = Math.max(2, Number(state?.settings?.gridColumns) || 3);
        const initialSpan = current.initial === "full" ? requestedColumns : Number(current.initial) || 1;
        const columnDelta = current.didDrag ? Math.round(delta / Math.max(60, current.columnStep)) : 0;
        const nextSpan = Math.max(1, Math.min(requestedColumns, initialSpan + columnDelta));
        const nextSize = current.didDrag && current.initial === "full" && nextSpan === requestedColumns
            ? "full"
            : String(nextSpan);
        if (current.section.dataset.size !== nextSize) {
            const before = captureDockPositions([...elements.dockSections.querySelectorAll(":scope > .dock-section")]);
            applyPreviewSize(current.section, nextSize);
            layoutDockMasonry(before);
        }
    });
    window.addEventListener("pointerup", finishResize);
    window.addEventListener("pointercancel", () => {
        const current = sectionResizeState;
        if (!current) return;
        applyPreviewSize(current.section, current.initial);
        current.handle.classList.remove("is-resizing");
        sectionResizeState = null;
    });
}

elements.refreshCurrent.addEventListener("click", () => refreshWeek());
elements.openSearch?.addEventListener("click", (event) => openCommandPalette(event.currentTarget));
elements.openSearchRail?.addEventListener("click", (event) => openCommandPalette(event.currentTarget));
elements.commandPaletteInput?.addEventListener("input", scheduleCommandPaletteSearch);
elements.commandPaletteResults?.addEventListener("click", (event) => {
    const result = event.target.closest?.("[data-command-index]");
    if (!result || !elements.commandPaletteResults.contains(result)) return;
    activateCommandPaletteResult(commandPaletteResults[Number(result.dataset.commandIndex)]);
});
elements.commandPaletteForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const entry = commandPaletteResults[commandPaletteIndex >= 0 ? commandPaletteIndex : 0];
    if (entry) activateCommandPaletteResult(entry);
});
elements.commandPaletteClose?.addEventListener("click", () => closeDialog(elements.commandPaletteDialog));
elements.commandPaletteCancel?.addEventListener("click", () => closeDialog(elements.commandPaletteDialog));
elements.commandPaletteDialog?.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        event.preventDefault();
        closeDialog(elements.commandPaletteDialog);
        return;
    }
    if (!commandPaletteResults.length || !["ArrowDown", "ArrowUp"].includes(event.key)) return;
    event.preventDefault();
    const step = event.key === "ArrowDown" ? 1 : -1;
    commandPaletteIndex = (commandPaletteIndex + step + commandPaletteResults.length) % commandPaletteResults.length;
    updateCommandPaletteActiveResult();
});
elements.smartNextCue?.addEventListener("click", performNextCue);
elements.toggleMultiview?.addEventListener("click", toggleMultiviewPanel);
elements.openPreflight?.addEventListener("click", (event) => openPreflightDialog(event.currentTarget));
elements.timelineReset?.addEventListener("click", () => sendOperationAction("timelineReset"));
elements.timelineNextPart?.addEventListener("click", () => togglePresentation("part"));
elements.multiviewTake?.addEventListener("click", () => {
    if (elements.multiviewTake.dataset.previewKind === "media" && typeof playSelectedMedia === "function") void playSelectedMedia();
    else togglePresentation("part");
});
elements.preflightRefresh?.addEventListener("click", refreshPreflight);
elements.preflightClose?.addEventListener("click", () => closeDialog(elements.preflightDialog));
elements.preflightCancel?.addEventListener("click", () => closeDialog(elements.preflightDialog));
elements.preflightForm?.addEventListener("submit", (event) => event.preventDefault());
elements.meetingModeButtons.forEach((button) => button.addEventListener("click", () => setMeetingMode(button.dataset.meetingMode)));
elements.meetingMode.addEventListener("change", () => setMeetingMode(elements.meetingMode.value));
elements.chooseWeekendSong?.addEventListener("click", event => void openWeekendSongPicker(event.currentTarget));
elements.weekendSongSearch?.addEventListener("input", () => renderWeekendSongList());
elements.weekendSongClear?.addEventListener("click", () => {
    weekendSongSelectedNumber = 0;
    renderWeekendSongList();
    updateWeekendSongPicker();
});
elements.weekendSongClose?.addEventListener("click", () => closeDialog(elements.weekendSongDialog));
elements.weekendSongCancel?.addEventListener("click", () => closeDialog(elements.weekendSongDialog));
elements.weekendSongForm?.addEventListener("submit", submitWeekendSongPicker);
elements.loadWeek.addEventListener("click", () => {
    const identity = weekPickerMode === "date" ? isoWeekForDate(elements.weekDate.value) : { year: Number(elements.weekYear.value), week: Number(elements.weekNumber.value) };
    if (!identity?.year || !identity?.week) { notifyKey("validWeekRequired", "Informe uma data ou uma semana válida.", "error"); return; }
    refreshWeek(identity);
});
elements.weekModeButtons.forEach((button) => button.addEventListener("click", () => setWeekPickerMode(button.dataset.weekMode)));
elements.weekDate.addEventListener("change", updateWeekDateResult);
document.querySelector(".week-picker")?.addEventListener("toggle", () => window.requestAnimationFrame(positionWeekPicker));
window.visualViewport?.addEventListener("resize", positionWeekPicker);
window.visualViewport?.addEventListener("scroll", positionWeekPicker);
elements.visibilityToggle.addEventListener("change", () => {
    if (elements.visibilityToggle.checked) sendOutputAction(state?.overlay?.mode || "cover");
    else sendOutputAction("hide");
});
elements.timerVisibilityToggle.addEventListener("change", () => {
    const timerIsVisible = Boolean(state?.overlay?.visible) && state.overlay.mode === "timer";
    if (elements.timerVisibilityToggle.checked && !timerIsVisible) togglePresentation("timer");
    else if (!elements.timerVisibilityToggle.checked && timerIsVisible) sendOutputAction("hide");
});
elements.programVisibilityToggle.addEventListener("change", () => {
    const programIsVisible = Boolean(state?.overlay?.visible) && state.overlay.mode === "part";
    if (elements.programVisibilityToggle.checked && !programIsVisible) togglePresentation("part");
    else if (!elements.programVisibilityToggle.checked && programIsVisible) sendOutputAction("hide");
});
elements.speakersVisibilityToggle.addEventListener("change", async () => {
    const hasActiveSpeakers = getActiveSpeakerIndices().length > 0;
    if (elements.speakersVisibilityToggle.checked && !hasActiveSpeakers) await showSelectedSpeakers();
    else if (!elements.speakersVisibilityToggle.checked && hasActiveSpeakers) await sendOutputAction("speaker-set", { indices: [] });
    renderActionState();
});
elements.resourceVisibilityToggle.addEventListener("change", () => {
    const resourceIsVisible = Boolean(state?.overlay?.visible) && state.overlay.mode === "qr";
    if (elements.resourceVisibilityToggle.checked && !resourceIsVisible) toggleResource();
    else if (!elements.resourceVisibilityToggle.checked && resourceIsVisible) sendOutputAction("hide");
});
elements.showCover.addEventListener("click", () => togglePresentation("cover"));
elements.showSelectedPart.addEventListener("click", () => togglePresentation("part"));
elements.showProgramPart.addEventListener("click", () => togglePresentation("part"));
elements.showTimer.addEventListener("click", () => togglePresentation("timer"));
elements.showResource.addEventListener("click", toggleResource);
elements.onAirPreviewJump.addEventListener("click", jumpToOnAirPanel);
elements.onAirRibbon.addEventListener("click", jumpToOnAirPanel);
elements.hideOverlay.addEventListener("click", () => { sendOutputAction("hide"); notifyKey("hideScreen", "Tela ocultada"); });
elements.previousPart.addEventListener("click", () => movePart(-1));
elements.nextPart.addEventListener("click", () => movePart(1));
elements.programSelect.addEventListener("change", () => selectProgramPart((state?.meeting?.program || []).find((part) => part.id === elements.programSelect.value)));
elements.programQrToggle.addEventListener("change", setProgramQrForSelected);
elements.programImageToggle.addEventListener("change", setProgramImageForSelected);
elements.programStudyToggle.addEventListener("change", setProgramStudyForSelected);
elements.resourceSource.addEventListener("change", () => { syncResourceFields(); toggleResourceContent(); });
elements.resourcePrevious.addEventListener("click", () => selectResourceByOffset(-1));
elements.resourceNext.addEventListener("click", () => selectResourceByOffset(1));
elements.resourceAdd.addEventListener("click", event => openResourceDialog(null, event.currentTarget));
elements.resourceEdit.addEventListener("click", event => openResourceDialog(selectedResource(), event.currentTarget));
elements.resourceDelete.addEventListener("click", openResourceDeleteDialog);
elements.addProgramPart.addEventListener("click", event => openProgramDialog(null, event.currentTarget));
elements.editProgramPart.addEventListener("click", event => openProgramDialog(getSelectedPart(), event.currentTarget));
elements.deleteProgramPart.addEventListener("click", openDeleteDialog);
[
    elements.programTitle, elements.programTime, elements.programDetail,
    elements.programShowTitle, elements.programShowDuration, elements.programShowDetail,
    elements.programStudyBook, elements.programStudyContext, elements.programStudyTitle
].forEach((field) => field.addEventListener("input", updateProgramDialogPreview));
[
    elements.programShowTitle, elements.programShowDuration, elements.programShowDetail,
    elements.programShowStudy
].forEach((field) => field.addEventListener("change", updateProgramDialogPreview));
elements.programShowImage.addEventListener("change", () => syncProgramEditorSources());
elements.programShowQr.addEventListener("change", () => syncProgramEditorSources());
elements.programShowStudy.addEventListener("change", () => syncProgramEditorSources());
elements.programImageFile.addEventListener("change", () => { syncProgramEditorSources(); updateProgramDialogPreview(); });
elements.programImageUrl.addEventListener("input", updateProgramDialogPreview);
elements.programQrUrl.addEventListener("input", updateProgramDialogPreview);
elements.programQrTitle.addEventListener("input", updateProgramDialogPreview);
elements.lowerThirdLayout.addEventListener("change", () => saveSettings({ lowerThirdLayout: elements.lowerThirdLayout.value }));
elements.speakerSlotCount.addEventListener("change", () => saveSettings({ speakerSlotCount: Number(elements.speakerSlotCount.value) }));
elements.lowerThirdLongName.addEventListener("change", () => saveSettings({ lowerThirdLongName: elements.lowerThirdLongName.value }));
elements.themeToggle.addEventListener("click", () => saveSettings({ panelTheme: elements.themeToggle.dataset.nextTheme || "dark" }));
elements.openSettings.addEventListener("click", openSettingsDialog);
elements.openSettingsPanel.addEventListener("click", openSettingsDialog);
elements.closeSettings.addEventListener("click", discardSettingsDialog);
elements.cancelSettings.addEventListener("click", discardSettingsDialog);
elements.settingsForm.addEventListener("submit", applySettingsDialog);
elements.settingsNavButtons.forEach((button) => button.addEventListener("click", () => setSettingsPage(button.dataset.settingsPage)));
elements.quickPerformanceMode.addEventListener("change", () => {
    if (!settingsDraft) return;
    settingsDraft.performanceMode = elements.quickPerformanceMode.value;
    settingsDraft.settings.performanceOptions = { ...performanceOptionsFor(settingsDraft.performanceMode, settingsDraft.settings) };
    syncSettingsDraftForm();
    markSettingsDraft();
});
function customizePerformance() {
    if (!settingsDraft) return;
    settingsDraft.performanceMode = "custom";
    settingsDraft.settings.performanceOptions = {
        animations: elements.performanceAnimations.value,
        onlineFonts: elements.performanceOnlineFonts.value === "true",
        fastUpdates: elements.performanceFastUpdates.value === "true"
    };
    elements.quickPerformanceMode.value = "custom";
    markSettingsDraft();
}
elements.performanceAnimations.addEventListener("change", customizePerformance);
elements.performanceOnlineFonts.addEventListener("change", customizePerformance);
elements.performanceFastUpdates.addEventListener("change", customizePerformance);
elements.nextCueBehavior?.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.nextCueBehavior = elements.nextCueBehavior.value === "air" ? "air" : "preview"; markSettingsDraft(); } });
elements.timelineEnabled?.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.timelineEnabled = elements.timelineEnabled.value === "true"; markSettingsDraft(); } });
elements.timelineAutomatic?.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.timelineAutomatic = elements.timelineAutomatic.value === "true"; markSettingsDraft(); } });
elements.timelineOpeningSeconds?.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.timelineOpeningSeconds = Math.max(30, Math.min(3600, Number(elements.timelineOpeningSeconds.value) || 300)); elements.timelineOpeningSeconds.value = String(settingsDraft.settings.timelineOpeningSeconds); markSettingsDraft(); } });
elements.timelineAutoPrepare?.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.timelineAutoPrepare = elements.timelineAutoPrepare.value === "true"; markSettingsDraft(); } });
elements.timelineAutoStartOnHide?.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.timelineAutoStartOnHide = elements.timelineAutoStartOnHide.value === "true"; markSettingsDraft(); } });
elements.mediaDownloadEnabled?.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.mediaDownloadEnabled = elements.mediaDownloadEnabled.value === "true"; markSettingsDraft(); } });
elements.timelineSongCompletePercent?.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.timelineSongCompletePercent = Math.max(50, Math.min(100, Number(elements.timelineSongCompletePercent.value) || 90)); elements.timelineSongCompletePercent.value = String(settingsDraft.settings.timelineSongCompletePercent); markSettingsDraft(); } });
elements.timelinePrepareLeadSeconds?.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.timelinePrepareLeadSeconds = Math.max(0, Math.min(300, Number(elements.timelinePrepareLeadSeconds.value) || 15)); elements.timelinePrepareLeadSeconds.value = String(settingsDraft.settings.timelinePrepareLeadSeconds); markSettingsDraft(); } });
elements.timelinePrepareAfterHideSeconds?.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.timelinePrepareAfterHideSeconds = Math.max(0, Math.min(3600, Number(elements.timelinePrepareAfterHideSeconds.value) || 300)); elements.timelinePrepareAfterHideSeconds.value = String(settingsDraft.settings.timelinePrepareAfterHideSeconds); markSettingsDraft(); } });
elements.timelineUnknownPolicy?.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.timelineUnknownPolicy = elements.timelineUnknownPolicy.value === "indeterminate" ? "indeterminate" : "exclude"; markSettingsDraft(); } });
elements.timelinePacingToleranceSeconds?.addEventListener("change", () => {
    if (!settingsDraft) return;
    const value = Math.max(5, Math.min(300, Number(elements.timelinePacingToleranceSeconds.value) || 30));
    settingsDraft.settings.timelinePacingToleranceSeconds = value;
    elements.timelinePacingToleranceSeconds.value = String(value);
    if (Number(settingsDraft.settings.timelinePacingWarningSeconds) < value) {
        settingsDraft.settings.timelinePacingWarningSeconds = value;
        elements.timelinePacingWarningSeconds.value = String(value);
    }
    markSettingsDraft();
});
elements.timelinePacingWarningSeconds?.addEventListener("change", () => {
    if (!settingsDraft) return;
    const minimum = Math.max(30, Number(settingsDraft.settings.timelinePacingToleranceSeconds) || 30);
    const value = Math.max(minimum, Math.min(1800, Number(elements.timelinePacingWarningSeconds.value) || 120));
    settingsDraft.settings.timelinePacingWarningSeconds = value;
    elements.timelinePacingWarningSeconds.value = String(value);
    markSettingsDraft();
});
elements.multiviewEnabled?.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.multiviewEnabled = elements.multiviewEnabled.value === "true"; markSettingsDraft(); } });
elements.preflightEnabled?.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.preflightEnabled = elements.preflightEnabled.value === "true"; markSettingsDraft(); } });
elements.touchGestures?.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.touchGestures = elements.touchGestures.value === "true"; markSettingsDraft(); } });
elements.touchLongPressMs?.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.touchLongPressMs = Math.max(500, Math.min(3000, Number(elements.touchLongPressMs.value) || 1000)); elements.touchLongPressMs.value = String(settingsDraft.settings.touchLongPressMs); markSettingsDraft(); } });
elements.touchSwipeThreshold?.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.touchSwipeThreshold = Math.max(48, Math.min(180, Number(elements.touchSwipeThreshold.value) || 72)); elements.touchSwipeThreshold.value = String(settingsDraft.settings.touchSwipeThreshold); markSettingsDraft(); } });
elements.waveformMarkersSetting?.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.waveformMarkers = elements.waveformMarkersSetting.value === "off" ? "off" : "auto"; markSettingsDraft(); } });
elements.quickPanelScale.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.panelScale = elements.quickPanelScale.value; markSettingsDraft(); } });
elements.quickOverlayScale.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.overlayScale = elements.quickOverlayScale.value; markSettingsDraft(); } });
elements.quickPanelTheme.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.panelTheme = elements.quickPanelTheme.value; markSettingsDraft(); } });
elements.quickCacheWeeks.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.cacheWeeks = Number(elements.quickCacheWeeks.value); markSettingsDraft(); } });
elements.videoQuality.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.videoQuality = elements.videoQuality.value; markSettingsDraft(); } });
elements.outputResolution.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.outputResolution = elements.outputResolution.value; markSettingsDraft(); } });
elements.panelVideoEngine.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.panelVideoEngine = elements.panelVideoEngine.value; markSettingsDraft(); } });
elements.overlayVideoEngine.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.overlayVideoEngine = elements.overlayVideoEngine.value; markSettingsDraft(); } });
elements.sourceLanguage.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.sourceLanguage = elements.sourceLanguage.value; markSettingsDraft(); } });
elements.officialFirst.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.sourceOptions.officialFirst = elements.officialFirst.value === "true"; markSettingsDraft(); } });
elements.allowPlaylist.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.sourceOptions.allowPlaylist = elements.allowPlaylist.value === "true"; markSettingsDraft(); } });
elements.jwLibraryMode.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.sourceOptions.jwLibraryMode = elements.jwLibraryMode.value; markSettingsDraft(); } });
elements.cacheRevalidateHours.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.sourceOptions.cacheRevalidateHours = Math.max(1, Math.min(720, Number(elements.cacheRevalidateHours.value) || 72)); markSettingsDraft(); } });
elements.wolCatalogMode.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.sourceOptions.wolCatalogMode = elements.wolCatalogMode.value === "off" ? "off" : "suggest"; markSettingsDraft(); refreshWolCatalogStatus(); } });
elements.wolCatalogRefreshDays.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.sourceOptions.wolCatalogRefreshDays = Math.max(1, Math.min(30, Number(elements.wolCatalogRefreshDays.value) || 7)); markSettingsDraft(); } });
elements.refreshWolCatalog.addEventListener("click", refreshWolCatalog);
elements.quickAutoCoverDelay.addEventListener("input", () => {
    if (!settingsDraft) return;
    settingsDraft.settings.autoCoverDelaySeconds = Math.max(0, Math.min(120, Number(elements.quickAutoCoverDelay.value) || 0));
    markSettingsDraft();
});
elements.qrPanelEnabled.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.qrPanelEnabled = elements.qrPanelEnabled.value === "true"; markSettingsDraft(); } });
elements.qrSelectionMode.addEventListener("change", () => {
    if (!settingsDraft) return;
    settingsDraft.settings.qrSelectionMode = elements.qrSelectionMode.value;
    renderQrPartSettings();
    markSettingsDraft();
});
elements.qrDisplayMode.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.qrDisplayMode = elements.qrDisplayMode.value; markSettingsDraft(); } });
elements.qrInPartEnabled.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.qrInPartEnabled = elements.qrInPartEnabled.value === "true"; markSettingsDraft(); } });
elements.studyMaterialRotationMode.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.studyMaterialRotationMode = elements.studyMaterialRotationMode.value; markSettingsDraft(); } });
elements.studyMaterialRotationSeconds.addEventListener("change", () => {
    if (!settingsDraft) return;
    settingsDraft.settings.studyMaterialRotationSeconds = Math.max(2, Math.min(120, Number(elements.studyMaterialRotationSeconds.value) || 5));
    elements.studyMaterialRotationSeconds.value = String(settingsDraft.settings.studyMaterialRotationSeconds);
    markSettingsDraft();
});
elements.sectionVisibilityFields.forEach((field) => field.addEventListener("change", () => {
    if (!settingsDraft) return;
    settingsDraft.settings.sectionVisibility = { ...(settingsDraft.settings.sectionVisibility || {}), [field.dataset.sectionVisibility]: field.value === "true" };
    markSettingsDraft();
}));
elements.quickSpeakerSlotCount.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.speakerSlotCount = Number(elements.quickSpeakerSlotCount.value); markSettingsDraft(); } });
elements.quickLowerThirdLayout.addEventListener("change", () => {
    if (!settingsDraft) return;
    settingsDraft.settings.lowerThirdLayout = elements.quickLowerThirdLayout.value;
    elements.quickSpeakerPositions.hidden = elements.quickLowerThirdLayout.value !== "manual";
    markSettingsDraft();
});
elements.quickLowerThirdLongName.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.lowerThirdLongName = elements.quickLowerThirdLongName.value; markSettingsDraft(); } });
elements.quickSpeakerPositionFields.forEach((field) => field.addEventListener("change", () => {
    if (!settingsDraft) return;
    const positions = [...(settingsDraft.settings.speakerPositions || ["center", "center", "center", "center"] )];
    positions[Number(field.dataset.quickSpeakerPosition)] = field.value;
    settingsDraft.settings.speakerPositions = positions;
    markSettingsDraft();
}));
elements.gridColumns.addEventListener("change", () => {
    if (!settingsDraft) return;
    settingsDraft.settings.gridColumns = Number(elements.gridColumns.value);
    updateSectionSizeFields();
    markSettingsDraft();
});
elements.liveIndicatorStyle.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.liveIndicatorStyle = elements.liveIndicatorStyle.value; markSettingsDraft(); } });
elements.liveIndicatorPosition.addEventListener("change", () => { if (settingsDraft) { settingsDraft.settings.liveIndicatorPosition = elements.liveIndicatorPosition.value; markSettingsDraft(); } });
elements.sectionSizeFields.forEach((field) => field.addEventListener("change", () => {
    if (!settingsDraft) return;
    settingsDraft.settings.sectionLayout[field.dataset.sectionSize] = field.value;
    markSettingsDraft();
}));
elements.sectionHeightFields.forEach((field) => field.addEventListener("change", () => {
    if (!settingsDraft) return;
    settingsDraft.settings.sectionHeight = { ...(settingsDraft.settings.sectionHeight || {}), [field.dataset.sectionHeight]: field.value };
    markSettingsDraft();
}));
elements.addShortcut.addEventListener("click", () => {
    if (!settingsDraft) return;
    settingsDraft.settings.shortcuts = [...(settingsDraft.settings.shortcuts || []), { id: `custom-${Date.now().toString(36)}`, action: "cover", key: "" }];
    markSettingsDraft();
    shortcutSignature = "";
    renderShortcutRows(settingsDraft.settings.shortcuts);
});
elements.resetShortcuts.addEventListener("click", () => openSettingsResetDialog("shortcuts"));
elements.resetLayout.addEventListener("click", () => openSettingsResetDialog("layout"));
elements.resetAllSettings.addEventListener("click", () => openSettingsResetDialog("all"));
elements.speakerPositionFields.forEach((field) => field.addEventListener("change", () => {
    const positions = [...elements.speakerPositionFields].map((item) => item.value);
    saveSettings({ speakerPositions: positions });
}));
elements.applySpeakerPositionToAll.addEventListener("click", () => {
    const positions = Array.from({ length: 4 }, () => elements.applySpeakerPosition.value);
    saveSettings({ speakerPositions: positions });
    notifyKey("positionApplied", "Posição aplicada a todos os lower thirds");
});
elements.slotAirButtons.forEach((button) => button.addEventListener("click", () => toggleSpeaker(Number(button.dataset.slotAction))));
elements.speakerBatchOptions.forEach((button) => button.addEventListener("click", () => {
    const index = Number(button.dataset.batchIndex);
    speakerBatchSelection.has(index) ? speakerBatchSelection.delete(index) : speakerBatchSelection.add(index);
    renderSpeakerSlots();
}));
elements.showSelectedSpeakers.addEventListener("click", showSelectedSpeakers);
elements.slotUpdateButtons.forEach((button) => button.addEventListener("click", async () => {
    const index = Number(button.dataset.slotUpdate);
    if (await saveSpeakerNow(index)) notifyKey("lowerThirdUpdated", `Lower third ${index + 1} atualizada`, "info", { index: index + 1 });
}));
elements.speakerFields.forEach((field) => field.addEventListener("input", () => markSpeakerDraft(Number(field.dataset.index))));
elements.speakerFields.forEach((field) => field.addEventListener("change", () => {
    const index = Number(field.dataset.index);
    if (!getActiveSpeakerIndices().includes(index)) saveSpeakerNow(index);
}));
elements.timerDisplayMode.addEventListener("change", () => timerAction("displayMode", elements.timerDisplayMode.value));
elements.timerApplyDuration.addEventListener("click", () => {
    const seconds = parseDuration(elements.timerDuration.value);
    if (seconds < 1 || seconds > 86400) { notifyKey("invalidDuration", "Digite uma duração entre 00:01 e 24:00:00.", "error"); return; }
    timerAction("setDuration", seconds);
});
elements.timerDuration.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    elements.timerApplyDuration.click();
});
elements.timerStart.addEventListener("click", () => timerAction("start"));
elements.timerPause.addEventListener("click", () => timerAction("pause"));
elements.timerReset.addEventListener("click", () => timerAction("reset"));
elements.timerPresets.querySelectorAll(".timer-adjust").forEach((button) => button.addEventListener("click", () => timerAction("adjust", Number(button.dataset.seconds))));
elements.timerAutoCover.addEventListener("change", () => timerAction("autoCover", elements.timerAutoCover.checked));
elements.programForm.addEventListener("submit", submitProgramDialog);
elements.resourceForm.addEventListener("submit", submitResourceDialog);
elements.confirmDialog.querySelector("form").addEventListener("submit", confirmDelete);
elements.programDialog.querySelectorAll('button[value="cancel"]').forEach((button) => button.addEventListener("click", () => closeDialog(elements.programDialog)));
elements.resourceDialog.querySelectorAll('button[value="cancel"]').forEach((button) => button.addEventListener("click", () => closeDialog(elements.resourceDialog)));
elements.confirmDialog.querySelectorAll('button[value="cancel"]').forEach((button) => button.addEventListener("click", () => { pendingSettingsReset = ""; pendingResourceDeleteId = ""; closeDialog(elements.confirmDialog); }));
elements.sourceLink.addEventListener("click", (event) => {
    if (!elements.sourceLink.href || elements.sourceLink.getAttribute("href") === "#") event.preventDefault();
});

elements.partPreviewToggle?.addEventListener("click", togglePartPreviewDetails);
document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k" && !event.altKey) {
        event.preventDefault();
        if (!elements.commandPaletteDialog?.open) openCommandPalette(event.target);
        return;
    }
    if (document.querySelector("dialog[open]") || event.target.closest("input, select, textarea, [contenteditable]")) return;
    const pressed = shortcutKeyForEvent(event);
    const shortcut = (state?.settings?.shortcuts || []).find((item) => item.key && String(item.key).toLowerCase() === pressed);
    if (!shortcut) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    runShortcut(shortcut.action);
});

document.addEventListener("pointerup", (event) => {
    event.target.closest("button")?.blur();
});

const panelDialogs = [...new Set([
    elements.programDialog,
    elements.resourceDialog,
    elements.confirmDialog,
    elements.settingsDialog,
    ...document.querySelectorAll("dialog.modal")
].filter(Boolean))];
panelDialogs.forEach((dialog) => {
    dialog.addEventListener("close", () => {
        const pendingClose = dialogCloseTimers.get(dialog);
        if (pendingClose) window.clearTimeout(pendingClose);
        dialogCloseTimers.delete(dialog);
        dialogTransitionTokens.set(dialog, (dialogTransitionTokens.get(dialog) || 0) + 1);
        window.PanelMotion?.cancel(dialog);
        dialog.classList.remove("is-open", "is-closing");
        const index = openDialogStack.indexOf(dialog);
        if (index >= 0) openDialogStack.splice(index, 1);
        bringPriorityHudToFront();
    });
    dialog.addEventListener("pointerdown", (event) => {
        if (event.target !== dialog) return;
        if (dialog === elements.settingsDialog) discardSettingsDialog();
        else closeDialog(dialog);
    });
    dialog.addEventListener("cancel", (event) => {
        event.preventDefault();
        if (dialog === elements.settingsDialog) discardSettingsDialog();
        else closeDialog(dialog);
    });
});

async function start() {
    setupPriorityHud();
    loadProjectNotice();
    void loadAppInfo();
    const initialState = await loadState({ force: true });
    await window.PanelI18n?.sync(initialState?.settings?.sourceLanguage || "pt");
    await loadSourceLanguages();
    if (initialState?.startup?.status === "preparing") {
        const loading = showLoading("Preparando o painel", initialState.startup.message || "Preparando os dados oficiais.");
        let completed = false;
        try {
            const finalState = await waitForPreparation(loading, initialState);
            renderState(finalState);
            completed = true;
        }
        catch (error) {
            notify(error, "error");
            showLoadingError(loading, error);
        }
        finally {
            if (completed) hideLoading(loading);
        }
    }
    clockTimer = window.setInterval(() => {
        if (state?.timer?.displayMode === "clock") elements.timerDisplay.textContent = formatClock();
    }, 1000);
    timelineClockTimer = window.setInterval(() => updateTimelinePacing(), 1000);
    const poll = async () => {
        await loadState();
        const features = performanceOptionsFor(normalizePerformance(state?.overlay?.performanceMode), state?.settings);
        pollTimer = window.setTimeout(poll, features.fastUpdates ? 260 : 650);
    };
    pollTimer = window.setTimeout(poll, 550);
}

window.addEventListener("beforeunload", () => {
    window.clearTimeout(pollTimer);
    window.clearInterval(clockTimer);
    window.clearInterval(timelineClockTimer);
    window.clearTimeout(commandPaletteSearchTimer);
    textSaveTimers.forEach((timer) => window.clearTimeout(timer));
    window.cancelAnimationFrame(dockLayoutFrame);
    window.cancelAnimationFrame(sectionNavigationFrame);
    window.cancelAnimationFrame(reorderAutoScrollFrame);
    presentationObserver?.disconnect();
    priorityResizeObserver?.disconnect();
    sectionRailResizeObserver?.disconnect();
    touchGestureBindings.forEach(({ target, onDown, onUp, onCancel }) => {
        target.removeEventListener("pointerdown", onDown);
        target.removeEventListener("pointerup", onUp);
        target.removeEventListener("pointercancel", onCancel);
        target.removeEventListener("lostpointercapture", onCancel);
    });
    touchGestureBindings = [];
});

window.addEventListener("resize", () => {
    if (state?.settings) applySettings(state.settings);
    positionWeekPicker();
    layoutDockMasonry();
});

setupDragOrdering();
setupSectionResizing();
setupDockHeightTracking();
setupSectionNavigation();
setupOnAirRibbon();
setupTouchGestures();
ensureFormControlMetadata();
start();

// === VIDEO / MEDIA SYSTEM ===
// The overlay reports its position a little before the panel hears about it. Remember when
// each report arrived (and how old it already was) so the preview can catch up.
function adoptVideoState(video, serverNow = 0) {
    const next = { ...video };
    const reportedAt = Number(next.telemetryAt) || 0;
    next.receivedAt = performance.now();
    next.ageSeconds = reportedAt && serverNow ? Math.max(0, Math.min(2, (serverNow - reportedAt) / 1000)) : 0;
    return next;
}

let videoState = { url: "", poster: "", duration: 0, playing: false, title: "", currentTime: 0, volume: 100 };
let panelVideoSyncLock = false;
let panelPlyr = null;
let panelPlayerEngine = "";

function getPanelVideo() { return document.getElementById("panelVideo"); }

function ensurePanelPlayerEngine(settings = {}) {
    const nextEngine = settings.panelVideoEngine === "native" ? "native" : "plyr";
    const video = getPanelVideo();
    if (!video) return;
    if (nextEngine === panelPlayerEngine && video.dataset.engine === nextEngine) return;
    const wasPlaying = !video.paused;
    const position = Number(video.currentTime) || 0;
    panelPlyr?.destroy();
    panelPlyr = null;
    panelPlayerEngine = nextEngine;
    video.dataset.engine = nextEngine;
    if (nextEngine === "plyr" && typeof window.Plyr === "function") {
        panelPlyr = new window.Plyr(video, {
            controls: [], autoplay: false, clickToPlay: false,
            fullscreen: { enabled: false }, keyboard: { focused: false, global: false },
            storage: { enabled: false }, loadSprite: false, iconUrl: "/vendor/plyr/plyr.svg", blankVideo: ""
        });
    }
    if (position > 0) { try { video.currentTime = position; } catch (_) {} }
    if (wasPlaying && videoState.playing) video.play().catch(() => {});
}



function formatTime(seconds) {
    const safe = Math.max(0, Number(seconds) || 0);
    const m = Math.floor(safe / 60);
    const s = Math.floor(safe % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
}

function clearPanelPreview() {
    const panelVideo = getPanelVideo();
    const image = document.getElementById("panelImage");
    const controls = document.querySelector(".fullscreen-controls-bar");
    const playerContainer = panelPlyr?.elements?.container;
    if (playerContainer) playerContainer.hidden = true;
    if (panelVideo) {
        panelVideo.pause();
        const hadSource = panelVideo.hasAttribute("src");
        panelVideo.removeAttribute("src");
        panelVideo.removeAttribute("poster");
        panelVideo.dataset.mediaType = "";
        if (hadSource) panelVideo.load();
        panelVideo.hidden = true;
    }
    if (image) {
        image.hidden = true;
        image.removeAttribute("src");
    }
    if (controls) controls.hidden = true;
}

function syncPanelPreview() {
    const panelVideo = getPanelVideo();
    const modal = document.getElementById("videoFullscreenModal");
    if (!panelVideo || !modal || !videoState.url) return;

    const image = document.getElementById("panelImage");
    const controls = document.querySelector(".fullscreen-controls-bar");
    const isImage = videoState.mediaType === "image";
    if (isImage) {
        panelVideo.pause();
        const hadSource = panelVideo.hasAttribute("src");
        panelVideo.removeAttribute("src");
        panelVideo.removeAttribute("poster");
        if (hadSource) panelVideo.load();
        panelVideo.hidden = true;
        const playerContainer = panelPlyr?.elements?.container;
        if (playerContainer) playerContainer.hidden = true;
        if (image) {
            image.hidden = false;
            if (image.src !== new URL(videoState.url, window.location.href).href) image.src = videoState.url;
        }
        if (controls) controls.hidden = true;
        return;
    }
    const playerContainer = panelPlyr?.elements?.container;
    if (playerContainer) playerContainer.hidden = false;
    if (image) {
        image.hidden = true;
        image.removeAttribute("src");
    }
    panelVideo.hidden = false;
    if (controls) controls.hidden = false;

    panelVideoSyncLock = true;
    try {
        panelVideo.muted = true;
        panelVideo.defaultMuted = true;
        panelVideo.volume = 0;
        if (panelVideo.src !== new URL(videoState.url, window.location.href).href) {
            panelVideo.src = videoState.url;
            if (videoState.poster) panelVideo.poster = videoState.poster;
            else panelVideo.removeAttribute("poster");
        }
        if (videoState.poster && panelVideo.getAttribute("poster") !== videoState.poster) panelVideo.poster = videoState.poster;
        const advancing = videoState.playing && videoState.status === "playing";
        const sinceReport = advancing
            ? Math.min(3, (videoState.ageSeconds || 0) + Math.max(0, (performance.now() - (videoState.receivedAt || performance.now())) / 1000))
            : 0;
        const target = (Number(videoState.currentTime) || 0) + sinceReport;
        if (Number.isFinite(panelVideo.duration) && Math.abs((panelVideo.currentTime || 0) - target) > 0.75) {
            try { panelVideo.currentTime = Math.min(target, panelVideo.duration || target); } catch (_) {}
        } else if (!Number.isFinite(panelVideo.duration) && Math.abs((panelVideo.currentTime || 0) - target) > 0.75) {
            try { panelVideo.currentTime = target; } catch (_) {}
        }
        if (modal.hidden) {
            panelVideo.pause();
        }
        else if (videoState.playing) {
            const promise = panelVideo.play();
            if (promise?.catch) promise.catch(() => {});
        } else if (!panelVideo.paused) {
            panelVideo.pause();
        }
    } finally {
        window.setTimeout(() => { panelVideoSyncLock = false; }, 0);
    }
}

function setProgressVisual(input, fill, percent, force = false) {
    if (!force && ["miniProgressInput", "fsProgressInput"].some(id => document.getElementById(id)?.dataset.dragging === "true")) return;
    const pct = Math.max(0, Math.min(100, Number(percent) || 0));
    const wrapper = fill?.parentElement || input?.parentElement;
    if (input) {
        input.dataset.progress = String(pct);
        if (input.dataset.dragging !== "true") input.value = String(pct);
        input.style.setProperty("--progress", `${pct}%`);
    }
    // Fill and thumb are laid out by CSS from this single ratio, so the mini player and the
    // fullscreen player always agree, even while one of them is hidden and has no width.
    if (wrapper) {
        wrapper.style.setProperty("--progress", `${pct}%`);
        wrapper.style.setProperty("--progress-ratio", String(pct / 100));
    }
}

function renderVideoHud() {
    const mini = document.getElementById("videoMiniPlayer");
    if (!mini) return;
    if (!videoState.url) {
        mini.hidden = true;
        const modal = document.getElementById("videoFullscreenModal");
        if (modal && !modal.hidden) deactivateFullscreenShell(false);
        clearPanelPreview();
        return;
    }

    const fullscreenOpen = !document.getElementById("videoFullscreenModal")?.hidden;
    mini.hidden = fullscreenOpen;
    const isImage = videoState.mediaType === "image";
    mini.dataset.mediaType = isImage ? "image" : "video";
    document.querySelectorAll("[data-video-control]").forEach(control => { control.hidden = isImage; });
    const current = Math.max(0, Number(videoState.currentTime) || 0);
    const total = Math.max(0, Number(videoState.duration) || 0);
    const pct = total > 0 ? (current / total) * 100 : 0;
    const volume = Math.max(0, Math.min(100, Number(videoState.volume ?? 100)));

    const title = document.getElementById("miniPlayerTitle");
    const status = document.getElementById("miniPlayerStatus");
    const miniTime = document.getElementById("miniPlayerTime");
    const miniPlay = document.getElementById("miniPlayPause");
    if (title) title.textContent = videoState.title || uiText("playingTitle", "Reproduzindo...");
    if (status) status.textContent = isImage
        ? uiText("imageOnAir", "Imagem em exibição")
        : videoState.error || (videoState.status === "awaiting-autoplay" ? uiText("autoplayWaiting", "Aguardando reprodução automática") : videoState.status === "loading"
            ? uiText("loadingVideo", "Carregando vídeo...")
            : videoState.playing ? uiText("onAirStatus", "Em exibição") : uiText("paused", "Pausado"));
    if (miniTime) miniTime.textContent = `${formatTime(current)}/${formatTime(total)}`;
    if (miniPlay) {
        miniPlay.dataset.playbackState = videoState.playing ? "playing" : "paused";
        miniPlay.title = videoState.playing ? uiText("pause", "Pausar") : uiText("play", "Reproduzir");
        miniPlay.setAttribute("aria-label", miniPlay.title);
    }
    setProgressVisual(document.getElementById("miniProgressInput"), document.getElementById("miniProgressBar"), pct);
    const miniVol = document.getElementById("miniVolume");
    if (miniVol && document.activeElement !== miniVol) miniVol.value = volume;

    const modal = document.getElementById("videoFullscreenModal");
    if (modal && !modal.hidden) {
        const fsTitle = document.getElementById("fullscreenTitle");
        const fsTime = document.getElementById("fullscreenTime");
        const fsPlay = document.getElementById("fsPlayPause");
        if (fsTitle) fsTitle.textContent = videoState.title || uiText("video", "Vídeo");
        if (fsTime) fsTime.textContent = `${formatTime(current)}/${formatTime(total)}`;
        if (fsPlay) {
            fsPlay.dataset.playbackState = videoState.playing ? "playing" : "paused";
            fsPlay.title = videoState.playing ? uiText("pause", "Pausar") : uiText("play", "Reproduzir");
            fsPlay.setAttribute("aria-label", fsPlay.title);
        }
        setProgressVisual(document.getElementById("fsProgressInput"), document.getElementById("fsProgressBar"), pct);
        const fsVol = document.getElementById("fsVolume");
        if (fsVol && document.activeElement !== fsVol) fsVol.value = volume;
    }
}

function renderVideoPlayer() {
    ensurePanelPlayerEngine(state?.settings || {});
    renderVideoHud();
    syncPanelPreview();
}

let videoCommandQueue = Promise.resolve();
function videoAction(action, params = {}) {
    const sessionId = state?.overlay?.video?.sessionId;
    const payload = { action, ...params };
    if (sessionId && action !== "play" && !payload.sessionId) payload.sessionId = sessionId;
    const task = videoCommandQueue.then(async () => {
        try {
            const next = await request("/api/video", {method:"POST", body:JSON.stringify(payload)});
            renderState(next);
            return next;
        } catch (error) {
            notify(error, "error");
            await loadState({force:true});
            return null;
        }
    });
    videoCommandQueue = task.catch(() => null);
    return task;
}

function flushPendingVolume() {
    window.clearTimeout(pendingVolumeTimer);
    pendingVolumeTimer = 0;
    if (pendingVolumeValue === null || pendingVolumeValue === undefined) return;
    const volume = pendingVolumeValue;
    pendingVolumeValue = null;
    void videoAction("volume", { volume });
}

function queueVolumeChange(value) {
    pendingVolumeValue = Math.max(0, Math.min(100, Number(value) || 0));
    window.clearTimeout(pendingVolumeTimer);
    pendingVolumeTimer = window.setTimeout(flushPendingVolume, 120);
}

function seekFromRange(input) {
    const total = Math.max(0, Number(videoState.duration) || 0);
    if (!total) {
        delete input.dataset.dragging;
        renderVideoPlayer();
        return Promise.resolve(null);
    }
    const target = total * (Math.max(0, Math.min(100, Number(input.value) || 0)) / 100);
    input.dataset.seeking = "true";
    return videoAction("seek", { position: target }).finally(() => {
        delete input.dataset.seeking;
        delete input.dataset.dragging;
        renderVideoPlayer();
    });
}

function markProgressDragging(event) {
    event.currentTarget.dataset.dragging = "true";
}

function updateProgressFromInput(event) {
    const input = event.currentTarget;
    input.dataset.dragging = "true";
    const pct = Math.max(0, Math.min(100, Number(input.value) || 0));
    for (const [inputId, fillId] of [["miniProgressInput", "miniProgressBar"], ["fsProgressInput", "fsProgressBar"]]) {
        const range = document.getElementById(inputId);
        if (range) setProgressVisual(range, document.getElementById(fillId), pct, true);
    }
}

function finishProgressInput(event) {
    if (event.currentTarget.dataset.seeking === "true") return;
    delete event.currentTarget.dataset.dragging;
    renderVideoPlayer();
}

for (const id of ["miniProgressInput", "fsProgressInput"]) {
    const input = document.getElementById(id);
    if (!input) continue;
    input.addEventListener("pointerdown", markProgressDragging);
    input.addEventListener("keydown", event => {
        if (["ArrowLeft", "ArrowRight", "Home", "End", "PageUp", "PageDown"].includes(event.key)) markProgressDragging(event);
    });
    input.addEventListener("input", updateProgressFromInput);
    input.addEventListener("change", event => { void seekFromRange(event.currentTarget); });
    input.addEventListener("blur", finishProgressInput);
    input.addEventListener("pointercancel", finishProgressInput);
}

// Mini-player controls
document.getElementById("miniPlayPause")?.addEventListener("click", () => videoAction(videoState.playing ? "pause" : "resume"));
document.getElementById("miniRewind10")?.addEventListener("click", () => videoAction("seek", { position: Math.max(0, (Number(videoState.currentTime) || 0) - 10) }));
document.getElementById("miniForward15")?.addEventListener("click", () => videoAction("seek", { position: Math.min(Number(videoState.duration) || Infinity, (Number(videoState.currentTime) || 0) + 15) }));
document.getElementById("miniExpand")?.addEventListener("click", openFullscreenModal);
document.getElementById("miniClose")?.addEventListener("click", () => videoAction("stop"));
document.getElementById("miniVolume")?.addEventListener("input", (e) => queueVolumeChange(e.target.value));
document.getElementById("miniVolume")?.addEventListener("change", flushPendingVolume);
document.getElementById("miniVolume")?.addEventListener("blur", flushPendingVolume);

// Maximized panel controls follow the configured panel engine and stay muted locally.
document.getElementById("fullscreenBack")?.addEventListener("click", closeFullscreenModal);
document.getElementById("fsPlayPause")?.addEventListener("click", () => videoAction(videoState.playing ? "pause" : "resume"));
document.getElementById("fsRewind10")?.addEventListener("click", () => videoAction("seek", { position: Math.max(0, (Number(videoState.currentTime) || 0) - 10) }));
document.getElementById("fsForward15")?.addEventListener("click", () => videoAction("seek", { position: Math.min(Number(videoState.duration) || Infinity, (Number(videoState.currentTime) || 0) + 15) }));
document.getElementById("fsVolume")?.addEventListener("input", (e) => queueVolumeChange(e.target.value));
document.getElementById("fsVolume")?.addEventListener("change", flushPendingVolume);
document.getElementById("fsVolume")?.addEventListener("blur", flushPendingVolume);

document.addEventListener("keydown", (e) => {
    const modal = document.getElementById("videoFullscreenModal");
    if (e.key === "Escape" && modal && !modal.hidden) closeFullscreenModal();
});

const panelVideoElement = getPanelVideo();
if (panelVideoElement) {
    panelVideoElement.muted = true;
    panelVideoElement.defaultMuted = true;
    panelVideoElement.volume = 0;
    // Clicking the preview controls the OBS output; native browser controls are intentionally disabled.
    panelVideoElement.addEventListener("click", () => {
        if (!panelVideoSyncLock) videoAction(videoState.playing ? "pause" : "resume");
    });
    // Never allow the local preview to produce audio, even after browser/media state changes.
    panelVideoElement.addEventListener("volumechange", () => {
        if (!panelVideoElement.muted || panelVideoElement.volume !== 0) {
            panelVideoSyncLock = true;
            panelVideoElement.muted = true;
            panelVideoElement.volume = 0;
            window.setTimeout(() => { panelVideoSyncLock = false; }, 0);
        }
    });
}

let fullscreenPreviousFocus = null;
function deactivateFullscreenShell(restoreFocus = true) {
    const modal = document.getElementById("videoFullscreenModal");
    if (modal) modal.hidden = true;
    document.querySelector(".app-shell")?.removeAttribute("inert");
    delete document.body.dataset.mediaFullscreen;
    syncPriorityHud();
    const restore = fullscreenPreviousFocus;
    fullscreenPreviousFocus = null;
    if (restoreFocus && restore?.isConnected) window.requestAnimationFrame(() => restore.focus());
}
function openFullscreenModal() {
    const modal = document.getElementById("videoFullscreenModal");
    if (!modal || !videoState.url) return;
    fullscreenPreviousFocus = document.activeElement;
    closeDialogsForFullscreen();
    document.querySelector(".app-shell")?.setAttribute("inert", "");
    document.body.dataset.mediaFullscreen = "true";
    modal.hidden = false;
    bringPriorityHudToFront();
    renderVideoPlayer();
    syncPanelPreview();
    window.requestAnimationFrame(() => document.getElementById("fullscreenBack")?.focus());
}

function closeFullscreenModal() {
    const modal = document.getElementById("videoFullscreenModal");
    deactivateFullscreenShell();
    const panelVideo = getPanelVideo();
    if (panelVideo) panelVideo.pause();
    const image = document.getElementById("panelImage");
    if (image) { image.hidden = true; image.removeAttribute("src"); }
    renderVideoHud();
}
