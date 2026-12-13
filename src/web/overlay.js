const overlay = document.querySelector("#overlay");
const nodes = {
    coverScene: document.querySelector("#coverScene"),
    partScene: document.querySelector("#partScene"),
    timerScene: document.querySelector("#timerScene"),
    qrScene: document.querySelector("#qrScene"),
    speakerScene: document.querySelector("#speakerScene"),
    coverDate: document.querySelector("#coverDate"),
    coverScripture: document.querySelector("#coverScripture"),
    coverPublication: document.querySelector("#coverPublication"),
    coverImage: document.querySelector("#coverImage"),
    partLayout: document.querySelector("#partLayout"),
    partCopy: document.querySelector("#partCopy"),
    sectionIcon: document.querySelector("#sectionIcon"),
    iconFallback: document.querySelector("#iconFallback"),
    partSection: document.querySelector("#partSection"),
    partTitle: document.querySelector("#partTitle"),
    studyCopy: document.querySelector("#studyCopy"),
    studyBook: document.querySelector("#studyBook"),
    studyContext: document.querySelector("#studyContext"),
    studyTitle: document.querySelector("#studyTitle"),
    partDuration: document.querySelector("#partDuration"),
    partDetail: document.querySelector("#partDetail"),
    partImage: document.querySelector("#partImage"),
    partInlineQr: document.querySelector("#partInlineQr"),
    partInlineQrCode: document.querySelector("#partInlineQrCode"),
    partInlineQrCaption: document.querySelector("#partInlineQrCaption"),
    timerSceneLabel: document.querySelector("#timerSceneLabel"),
    timerSceneDisplay: document.querySelector("#timerSceneDisplay"),
    timerSceneCaption: document.querySelector("#timerSceneCaption"),
    qrTitle: document.querySelector("#qrTitle"),
    qrLabel: document.querySelector("#qrLabel"),
    qrRule: document.querySelector("#qrRule"),
    qrSubtitle: document.querySelector("#qrSubtitle"),
    qrCode: document.querySelector("#qrCode"),
    qrCaption: document.querySelector("#qrCaption"),
    speakerCards: [...document.querySelectorAll(".speaker-card")],
    speakerLanes: [...document.querySelectorAll(".speaker-lane")]
    ,imageScene: document.querySelector("#imageScene")
    ,mediaImage: document.querySelector("#mediaImage")
    ,mediaImageTitle: document.querySelector("#mediaImageTitle")
    ,mediaTitleLowerThird: document.querySelector("#mediaTitleLowerThird")
    ,mediaTitleSection: document.querySelector("#mediaTitleSection")
};

function uiText(key, fallback = "") {
    return window.PanelI18n?.t(key, fallback) || fallback;
}

function interfaceLocale() {
    return window.PanelI18n?.locale() || document.documentElement.lang || "pt-BR";
}

let stateRevision = -1;
let currentState = null;
let pollTimer = null;
let stateSocket = null;
let reconnectTimer = null;
let reconnectDelay = 1000;
let socketConnected = false;
let clockTimer = null;
let hideTimer = null;
let layoutFrame = null;
let isDisplayVisible = false;
let activeMode = "";
let activeSignature = "";
let sceneTransitionToken = 0;
const speakerExitTimers = new WeakMap();
let mediaTitleExitTimer = null;
let mediaTitleTransitionToken = 0;

window.PanelI18n?.onChange(() => {
    if (currentState) render(currentState);
});

const fallbackIcons = {
    treasures: '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 8 91 50 50 92 9 50 50 8Z"/><path d="m50 8 14 42-14 42L36 50 50 8ZM9 50h82"/></svg>',
    ministry: '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 88V17"/><path d="M50 40C28 36 25 21 29 12c15 2 22 12 21 28ZM50 55c22-4 25-19 21-28-15 2-22 12-21 28ZM50 70c-19-3-23-16-20-25 14 2 21 11 20 25ZM50 84c18-3 22-14 19-23-14 2-20 10-19 23Z"/></svg>',
    life: '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M21 64c0-18 15-31 33-31 17 0 29 11 29 25 0 14-12 25-31 25H33c-7 0-12-8-12-19Z"/><path d="M29 55c-11-8-17 0-17 10 0 8 8 13 17 8M72 44c10-13 21-4 16 7"/><circle cx="63" cy="53" r="2"/><path d="M66 65c-7 5-13 5-20 0M39 82v8M66 82v8"/></svg>',
    neutral: '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="34"/><path d="M50 29v42M29 50h42"/></svg>'
};

function selectedPart(meeting, selectedId) {
    const parts = meeting?.program || [];
    return parts.find((part) => part.id === selectedId) || parts[0] || null;
}

function normalizePerformance(value) {
    return ["low", "normal", "full", "custom"].includes(value) ? value : "full";
}

function performanceOptionsFor(mode, settings = {}) {
    if (mode === "low") return { animations: "off", onlineFonts: false, fastUpdates: false };
    if (mode === "normal") return { animations: "reduced", onlineFonts: true, fastUpdates: false };
    if (mode === "full") return { animations: "full", onlineFonts: true, fastUpdates: true };
    const options = settings.performanceOptions || {};
    return {
        animations: ["off", "reduced", "full"].includes(options.animations) ? options.animations : "full",
        onlineFonts: options.onlineFonts !== false,
        fastUpdates: options.fastUpdates !== false
    };
}

const failedImageSources = new Map();
const IMAGE_FAILURE_TTL_MS = 30000;

function setImage(image, source) {
    const failedAt = failedImageSources.get(source);
    if (!source || (failedAt !== undefined && Date.now() - failedAt < IMAGE_FAILURE_TTL_MS)) {
        image.removeAttribute("src");
        return false;
    }
    if (image.getAttribute("src") !== source) image.setAttribute("src", source);
    return true;
}

function ensureExternalFonts(enabled) {
    const existing = document.querySelector("#jwRemoteFonts");
    if (enabled && !existing) {
        const stylesheet = document.createElement("link");
        stylesheet.id = "jwRemoteFonts";
        stylesheet.rel = "stylesheet";
        stylesheet.href = "/jw-remote.css";
        stylesheet.addEventListener("load", requestLayoutFit, { once: true });
        document.head.append(stylesheet);
    }
    else if (!enabled && existing) {
        existing.remove();
    }
}

function setSectionIcon(section) {
    const key = fallbackIcons[section] ? section : "neutral";
    nodes.sectionIcon.dataset.section = key;
    nodes.iconFallback.innerHTML = fallbackIcons[key];
}

function loadOfficialIcons() {
    if (!document.fonts?.load) return;
    document.fonts.load('44px "JW Icons"', "\ue720")
        .then(() => document.body.classList.add("has-jw-icons"))
        .catch(() => {});
}

function activeSpeakerIndices(display) {
    const rawIndices = display?.activeSpeakerIndices;
    const indices = rawIndices == null
        ? []
        : Array.isArray(rawIndices)
            ? rawIndices
            : rawIndices && typeof rawIndices === "object"
                ? Object.values(rawIndices)
                : [rawIndices];
    return [...new Set(indices.map(Number).filter((index) => index >= 0 && index < nodes.speakerCards.length))];
}

function modeSignature(display, meeting, part) {
    const videoUrl = display?.video?.url || "";
    if (display.mode === "part") return ["part", part?.id || "", part?.title || "", part?.detail || "", part?.study?.title || "", part?.study?.imagePath || "", display.inlineQr ? display.resource?.url || "" : "", display.visualKey || "", videoUrl].join(":");
    if (display.mode === "timer") return ["timer", display.timer?.displayMode || "timer", videoUrl].join(":");
    if (display.mode === "qr") return ["qr", display.resource?.label || "", display.resource?.title || "", display.resource?.subtitle || "", display.resource?.url || "", display.resource?.caption || "", videoUrl].join(":");
    return ["cover", meeting?.dateRange || "", meeting?.bibleReading || "", meeting?.publication?.coverPath || "", videoUrl].join(":");
}

function allScenes() {
    return [nodes.coverScene, nodes.partScene, nodes.timerScene, nodes.qrScene, nodes.speakerScene, nodes.imageScene, document.querySelector("#videoScene")].filter(Boolean);
}

function clearSceneEntryClasses(includeExit = false) {
    for (const scene of allScenes()) {
        scene.classList.remove("is-entering");
        if (includeExit) {
            window.PanelMotion?.cancel(scene);
            scene.classList.remove("is-exiting");
        }
    }
}

function sceneForMode(mode) {
    return mode === "part" ? nodes.partScene : mode === "timer" ? nodes.timerScene : mode === "qr" ? nodes.qrScene : mode === "image" ? nodes.imageScene : mode === "video" ? document.querySelector("#videoScene") : nodes.coverScene;
}

function animateScene(mode) {
    const scene = sceneForMode(mode);
    clearSceneEntryClasses();
    if (!scene) return;
    scene.classList.remove("is-exiting");
    if (window.PanelMotion?.sceneEnter(scene, mode)) return;
    void scene.offsetWidth;
    scene.classList.add("is-entering");
    // Keep CSS fallback cleanup just beyond the shared scene duration.
    window.setTimeout(() => scene.classList.remove("is-entering"), 520);
}

function animatePartChange() {
    const scene = nodes.partScene;
    if (window.PanelMotion?.partChange(scene)) return;
    scene.classList.remove("is-changing");
    void scene.offsetWidth;
    scene.classList.add("is-changing");
    window.setTimeout(() => scene.classList.remove("is-changing"), 520);
}

function hideNow() {
    sceneTransitionToken += 1;
    window.clearTimeout(hideTimer);
    clearSceneEntryClasses(true);
    nodes.speakerCards.forEach((card) => {
        const timer = speakerExitTimers.get(card);
        if (timer) window.clearTimeout(timer);
        speakerExitTimers.delete(card);
        window.PanelMotion?.cancel(card);
        card.classList.remove("is-exiting", "is-entering", "is-updating");
        if (card.dataset.active !== "true") card.classList.remove("is-visible");
    });
    overlay.classList.remove("is-exiting");
    overlay.classList.add("is-hidden");
    isDisplayVisible = false;
}

function cancelSceneExitsExcept(activeScene) {
    for (const scene of allScenes()) {
        if (scene === activeScene) continue;
        window.PanelMotion?.cancel(scene);
        scene.classList.remove("is-exiting");
    }
}

function setPresentationVisibility(visible, mode, signature, animationLevel, hasSpeakers) {
    const transitionToken = ++sceneTransitionToken;
    if (!visible) {
        const outgoingScene = sceneForMode(activeMode || mode);
        overlay.dataset.contentVisible = "false";
        if (!isDisplayVisible) {
            if (hasSpeakers) overlay.classList.remove("is-hidden", "is-exiting");
            else hideNow();
            return;
        }
        const immediateMediaExit = activeMode === "image" || activeMode === "video" || mode === "image" || mode === "video";
        if (animationLevel !== "off" && !immediateMediaExit) {
            overlay.classList.remove("is-hidden");
            const motionDuration = window.PanelMotion?.sceneExit(outgoingScene);
            if (!motionDuration) outgoingScene.classList.add("is-exiting");
            window.clearTimeout(hideTimer);
            hideTimer = window.setTimeout(() => {
                if (sceneTransitionToken !== transitionToken) return;
                outgoingScene.classList.remove("is-exiting");
                if (!hasSpeakers) hideNow();
            }, motionDuration || 520);
        }
        else if (!hasSpeakers) hideNow();
        else overlay.classList.remove("is-hidden", "is-exiting");
        isDisplayVisible = false;
        return;
    }

    const wasExiting = overlay.classList.contains("is-exiting");
    window.clearTimeout(hideTimer);
    overlay.dataset.mode = mode;
    overlay.dataset.contentVisible = "true";
    overlay.classList.remove("is-hidden", "is-exiting");
    const hasChanged = !isDisplayVisible || wasExiting || activeMode !== mode || activeSignature !== signature;
    isDisplayVisible = true;
    activeMode = mode;
    activeSignature = signature;
    cancelSceneExitsExcept(sceneForMode(mode));
    if (hasChanged && animationLevel !== "off") animateScene(mode);
}

function overflows(element) {
    return element.scrollHeight > element.clientHeight + 2;
}

function getOverlayScale() {
    const scale = Number.parseFloat(getComputedStyle(document.body).getPropertyValue("--type-scale"));
    return Number.isFinite(scale) ? scale : 1;
}

function fitPartText() {
    if (overlay.classList.contains("is-hidden") || overlay.dataset.mode !== "part") return;
    const hasImage = nodes.partLayout.dataset.hasImage === "true";
    const isStudy = nodes.partLayout.dataset.study === "true";
    const scale = getOverlayScale();
    const sizes = isStudy
        ? [
            [nodes.partTitle, (hasImage ? 64 : 72) * scale, 38 * scale],
            [nodes.studyBook, 30 * scale, 21 * scale],
            [nodes.studyContext, 34 * scale, 23 * scale],
            [nodes.studyTitle, (hasImage ? 49 : 56) * scale, 30 * scale],
            [nodes.partDuration, 31 * scale, 23 * scale],
            [nodes.partDetail, 30 * scale, 21 * scale]
        ]
        : [
            [nodes.partTitle, (hasImage ? 80 : 86) * scale, 34 * scale],
            [nodes.partDetail, (hasImage ? 34 : 38) * scale, 15 * scale]
        ];
    sizes.forEach(([element, value]) => {
        element.style.fontSize = value + "px";
    });
    let guard = 0;
    while (overflows(nodes.partCopy) && guard < 160) {
        const adjustable = sizes
            .filter(([element, value, minimum]) => element.textContent.trim() && value > minimum)
            .sort((a, b) => b[1] - b[2] - (a[1] - a[2]));
        if (!adjustable.length) break;
        const target = adjustable[0];
        target[1] -= scale;
        target[0].style.fontSize = target[1] + "px";
        guard += 1;
    }
}

function fitSpeakerText() {
    if (overlay.classList.contains("is-hidden") || overlay.dataset.hasSpeakers !== "true") return;
    for (const card of nodes.speakerCards.filter((item) => item.classList.contains("is-visible"))) {
        const name = card.querySelector(".speaker-name");
        name.style.removeProperty("font-size");
        if (nodes.speakerScene.dataset.longName === "grow") continue;
        const scale = getOverlayScale();
        let size = 48 * scale;
        name.style.fontSize = size + "px";
        while (name.scrollWidth > name.clientWidth + 1 && size > 27 * scale) {
            size -= scale;
            name.style.fontSize = size + "px";
        }
        const rule = card.querySelector(".speaker-rule");
        const textNode = name.firstChild;
        if (rule && textNode && name.textContent) {
            const range = document.createRange();
            range.selectNodeContents(name);
            const lines = [...range.getClientRects()];
            const finalLine = lines.at(-1);
            // The printed apostila uses a short editorial divider, not an underline.
            rule.style.width = finalLine ? `${Math.min(finalLine.width * 0.58, name.clientWidth)}px` : "";
        }
    }
}

function fitCoverText() {
    if (overlay.classList.contains("is-hidden") || overlay.dataset.mode !== "cover") return;
    const copy = document.querySelector(".cover-copy");
    const scale = getOverlayScale();
    const targets = [
        [nodes.coverDate, 100 * scale, 42 * scale],
        [nodes.coverScripture, 64 * scale, 28 * scale],
        [nodes.coverPublication, 27 * scale, 17 * scale]
    ];
    targets.forEach(([element, size]) => { element.style.fontSize = `${size}px`; });
    let guard = 0;
    while (overflows(copy) && guard++ < 180) {
        const target = targets.filter(([element, size, min]) => element.textContent.trim() && size > min).sort((a, b) => (b[1] - b[2]) - (a[1] - a[2]))[0];
        if (!target) break;
        target[1] -= scale;
        target[0].style.fontSize = `${target[1]}px`;
    }
}

function requestLayoutFit() {
    window.cancelAnimationFrame(layoutFrame);
    layoutFrame = window.requestAnimationFrame(() => {
        fitCoverText();
        fitPartText();
        fitSpeakerText();
    });
}

function formatTimer(seconds) {
    const safe = Math.max(0, Math.floor(Number(seconds) || 0));
    const hours = Math.floor(safe / 3600);
    const minutes = Math.floor((safe % 3600) / 60);
    const remainder = safe % 60;
    if (hours) return `${hours}:${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
    return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

function currentTimerValue(timer) {
    if (!timer || timer.displayMode === "clock") {
        return new Intl.DateTimeFormat(interfaceLocale(), { hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(new Date());
    }
    if (timer.status === "running" && timer.startedAt) {
        const started = new Date(timer.startedAt).getTime();
        const elapsed = Math.max(0, Math.floor((Date.now() - started) / 1000));
        if (timer.displayMode === "stopwatch") return formatTimer(elapsed);
        return formatTimer(Math.max(0, Number(timer.durationSeconds || 0) - elapsed));
    }
    return formatTimer(timer.displayMode === "stopwatch" ? timer.elapsedSeconds : timer.remainingSeconds);
}

function renderTimerScene(timer, meetingType = currentState?.meeting?.type) {
    const mode = timer?.displayMode || "timer";
    nodes.timerSceneLabel.textContent = mode === "stopwatch" ? uiText("stopwatch", "STOPWATCH") : mode === "clock" ? uiText("currentTime", "CURRENT TIME") : uiText("timer", "TIMER");
    nodes.timerSceneDisplay.textContent = currentTimerValue(timer);
    nodes.timerSceneCaption.textContent = mode === "clock"
        ? uiText("localTime", "Local time")
        : meetingType === "weekend" ? uiText("weekendMeeting", "Weekend Meeting") : uiText("midweekMeeting", "Midweek Meeting");
}

function renderQrScene(resource = {}) {
    nodes.qrLabel.textContent = resource.label || uiText("materialForReading", "Material for reading");
    nodes.qrTitle.textContent = resource.title || uiText("materialForReading", "Material for reading");
    nodes.qrSubtitle.textContent = resource.subtitle || "";
    nodes.qrCaption.textContent = resource.caption || uiText("readOnSite", "Read on site");
    nodes.qrRule.hidden = !nodes.qrSubtitle.textContent;
    nodes.qrCode.replaceChildren();
    if (!resource.url || typeof window.qrcode !== "function") return;
    const code = window.qrcode(0, "M");
    code.addData(resource.url);
    code.make();
    nodes.qrCode.innerHTML = code.createSvgTag(9, 0);
    nodes.qrCode.querySelector("svg")?.setAttribute("aria-label", `${uiText("qrCodeFor", "QR code for")} ${resource.title || uiText("openMaterial", "open the material")}`);
    requestAnimationFrame(() => {
        if (!nodes.qrRule.hidden) {
            const range = document.createRange();
            range.selectNodeContents(nodes.qrSubtitle);
            const firstLine = range.getClientRects()[0];
            // Keep the short apostila divider independent from the subtitle length.
            nodes.qrRule.style.width = firstLine ? `${Math.min(240, Math.max(100, firstLine.width * 0.46))}px` : "";
        } else {
            nodes.qrRule.style.width = "";
        }
    });
}

function renderPartInlineQr(resource = {}, visible = false, hasImage = false) {
    nodes.partInlineQr.hidden = !visible;
    nodes.partImage.hidden = !hasImage;
    nodes.partInlineQrCode.replaceChildren();
    if (!visible || !resource.url || typeof window.qrcode !== "function") return;
    const code = window.qrcode(0, "M");
    code.addData(resource.url);
    code.make();
    nodes.partInlineQrCode.innerHTML = code.createSvgTag(8, 0);
    nodes.partInlineQrCode.querySelector("svg")?.setAttribute("aria-label", `${uiText("qrCodeFor", "QR code for")} ${resource.title || uiText("openMaterial", "open the material")}`);
    nodes.partInlineQrCaption.textContent = resource.caption || uiText("readOnSite", "Read on site");
}

function syncSpeakerSceneVisibility() {
    const visibleCards = nodes.speakerCards.filter((card) => card.classList.contains("is-visible") || card.classList.contains("is-exiting"));
    overlay.dataset.hasSpeakers = String(visibleCards.length > 0);
    nodes.speakerScene.dataset.count = String(visibleCards.length);
    if (!visibleCards.length && !isDisplayVisible && overlay.dataset.contentVisible === "false") hideNow();
}

function finishSpeakerExit(card, token) {
    if (card.dataset.exitToken !== String(token) || card.dataset.active === "true") return;
    speakerExitTimers.delete(card);
    card.classList.remove("is-exiting", "is-visible", "is-entering", "is-updating");
    window.PanelMotion?.cancel(card);
    syncSpeakerSceneVisibility();
}

function exitSpeakerCard(card, animationLevel) {
    const token = Number(card.dataset.exitToken || 0) + 1;
    card.dataset.exitToken = String(token);
    const timer = speakerExitTimers.get(card);
    if (timer) window.clearTimeout(timer);
    card.classList.remove("is-entering", "is-updating");
    card.classList.add("is-visible", "is-exiting");
    const disabled = animationLevel === "off"
        || document.body?.dataset.motion === "off";
    const motionDuration = !disabled
        ? window.PanelMotion?.lowerThirdExit(card) || 0
        : 0;
    const motionPolicy = window.PanelMotion?.policy || {};
    const fallbackSeconds = document.body?.dataset.motion === "reduced"
        ? (motionPolicy.quick || 0.15)
        : (motionPolicy.lowerThirdExit || 0.22);
    const fallbackDuration = disabled ? 0 : Math.round(fallbackSeconds * 1000);
    const duration = motionDuration || fallbackDuration;
    if (!duration) {
        finishSpeakerExit(card, token);
        return;
    }
    speakerExitTimers.set(card, window.setTimeout(() => finishSpeakerExit(card, token), duration + 24));
}

function renderSpeakers(display, settings, animationLevel) {
    const speakers = display.speakers || [];
    const active = activeSpeakerIndices(display);
    const layout = settings?.lowerThirdLayout === "manual" ? "manual" : "split";
    nodes.speakerScene.dataset.layout = layout;
    nodes.speakerScene.dataset.longName = settings?.lowerThirdLongName === "grow" ? "grow" : "shrink";
    nodes.speakerCards.forEach((card, index) => {
        const speaker = speakers[index] || (index === 0 ? display.speaker : {}) || {};
        const isActive = active.includes(index);
        const wasActive = card.dataset.active === "true";
        const wasExiting = card.classList.contains("is-exiting");
        if (isActive) {
            const timer = speakerExitTimers.get(card);
            if (timer) window.clearTimeout(timer);
            speakerExitTimers.delete(card);
            window.PanelMotion?.cancel(card);
            card.classList.remove("is-exiting");
            card.classList.add("is-visible");
        }
        else if (wasActive && !wasExiting) exitSpeakerCard(card, animationLevel);
        else if (!wasExiting) card.classList.remove("is-visible", "is-exiting");
        card.dataset.active = String(isActive);
        card.dataset.position = settings?.speakerPositions?.[index] || "center";
        card.style.order = String(index);
        if (layout === "manual") {
            const lane = nodes.speakerLanes.find((item) => item.dataset.position === card.dataset.position);
            if (lane && card.parentElement !== lane) lane.append(card);
        }
        const signature = JSON.stringify([speaker.name || "", speaker.description || "", speaker.showDescription !== false]);
        const contentChanged = card.dataset.signature && card.dataset.signature !== signature;
        if (isActive || !wasActive) {
            card.dataset.signature = signature;
            card.querySelector(".speaker-name").textContent = speaker.name || "";
            const description = speaker.showDescription === false ? "" : (speaker.description || "");
            card.dataset.hasDescription = String(Boolean(description));
            card.querySelector(".speaker-description").textContent = description;
        }
        if (isActive && !wasActive && animationLevel !== "off") {
            if (!window.PanelMotion?.speakerEnter(card)) {
                card.classList.remove("is-entering");
                void card.offsetWidth;
                card.classList.add("is-entering");
                window.setTimeout(() => card.classList.remove("is-entering"), 520);
            }
        }
        else if (isActive && wasActive && contentChanged && animationLevel !== "off") {
            if (!window.PanelMotion?.speakerUpdate(card)) {
                card.classList.remove("is-updating");
                void card.offsetWidth;
                card.classList.add("is-updating");
                window.setTimeout(() => card.classList.remove("is-updating"), 300);
            }
        }
    });
    syncSpeakerSceneVisibility();
    return nodes.speakerCards.some((card) => card.classList.contains("is-visible") || card.classList.contains("is-exiting"));
}

function render(nextState) {
    const meeting = nextState.meeting;
    const display = nextState.overlay || {};
    const performance = normalizePerformance(display.performanceMode);
    const features = performanceOptionsFor(performance, nextState.settings || {});
    const requestedMode = ["cover", "part", "timer", "qr", "video", "image"].includes(display.mode) ? display.mode : "cover";
    // A media command and the presentation mode can arrive in different
    // revisions. The active media type is the authoritative scene choice.
    const hasActiveMedia = Boolean(display.visible && display.video?.url);
    const mode = hasActiveMedia
        ? (display.video.mediaType === "image" ? "image" : "video")
        : requestedMode;
    currentState = nextState;
    window.PanelI18n?.sync(nextState.settings?.sourceLanguage || "pt");
    stateRevision = Number(nextState.revision || 0);
    document.body.dataset.performance = performance;
    document.body.dataset.motion = features.animations;
    document.body.dataset.onlineFonts = String(features.onlineFonts);
    document.body.dataset.overlayScale = ["small", "normal", "large"].includes(nextState.settings?.overlayScale) ? nextState.settings.overlayScale : "normal";
    document.body.dataset.outputResolution = ["720p", "1080p", "4k"].includes(nextState.settings?.outputResolution) ? nextState.settings.outputResolution : "auto";
    const theme = meeting?.publication?.theme || {};
    const title = theme.title || theme.primary;
    if (/^#[0-9a-f]{6}$/i.test(title || "")) {
        document.documentElement.style.setProperty("--month-title", title);
        document.documentElement.style.setProperty("--month-primary", title);
    }
    if (/^#[0-9a-f]{6}$/i.test(theme.line || "")) document.documentElement.style.setProperty("--month-line", theme.line);
    if (/^#[0-9a-f]{6}$/i.test(theme.lineSoft || "")) document.documentElement.style.setProperty("--month-line-soft", theme.lineSoft);
    if (/^#[0-9a-f]{6}$/i.test(theme.accent || "")) document.documentElement.style.setProperty("--month-accent", theme.accent);
    if (/^#[0-9a-f]{6}$/i.test(theme.accentSoft || "")) document.documentElement.style.setProperty("--month-accent-soft", theme.accentSoft);
    if (/^#[0-9a-f]{6}$/i.test(theme.meta || "")) document.documentElement.style.setProperty("--month-meta", theme.meta);
    if (/^#[0-9a-f]{6}$/i.test(theme.soft || "")) document.documentElement.style.setProperty("--month-soft", theme.soft);
    if (/^#[0-9a-f]{6}$/i.test(theme.ink || "")) document.documentElement.style.setProperty("--month-ink", theme.ink || title);
    ensureExternalFonts(features.onlineFonts);
    if (!meeting) {
        setPresentationVisibility(false, mode, "", features.animations);
        return;
    }

    const coverLabels = {
        midweekLabel: uiText("midweekMeeting", "Midweek Meeting"),
        weekendLabel: uiText("weekendMeeting", "Weekend Meeting"),
        bibleReading: uiText("bibleReading", "Bible reading"),
        studyText: uiText("studyText", "Study text"),
        meetingWorkbook: uiText("meetingWorkbook", "Meeting workbook")
    };
    if (window.MeetingCoverRenderer) window.MeetingCoverRenderer.render(nodes.coverScene, meeting, coverLabels);
    else {
        document.querySelector(".cover-label").textContent = meeting.type === "weekend" ? coverLabels.weekendLabel : coverLabels.midweekLabel;
        document.querySelector(".cover-reading > p").textContent = meeting.type === "weekend" ? coverLabels.studyText : coverLabels.bibleReading;
        nodes.coverDate.textContent = meeting.dateRange || "";
        nodes.coverScripture.textContent = meeting.bibleReading || "";
        nodes.coverPublication.textContent = meeting.publication?.period || coverLabels.meetingWorkbook;
        setImage(nodes.coverImage, meeting.publication?.coverPath);
    }
    const activePartId = display.activePartId || display.selectedPartId;
    const part = selectedPart(meeting, activePartId);
    let showPartQr = false;
    let showPartImage = false;
    let showStudyDetails = false;
    if (part) {
        const section = part.sectionKey || "neutral";
        const displayOptions = part.display || {};
        showPartQr = displayOptions.qr !== false && nextState.settings?.qrInPartEnabled !== false && (nextState.settings?.partQrIds || []).includes(part.id) && Boolean(display.resource?.url);
        const study = part.study && typeof part.study === "object" ? part.study : null;
        const hasStudy = Boolean(study?.title || study?.book || study?.subject);
        showStudyDetails = displayOptions.study !== false && hasStudy && (nextState.settings?.partStudyDetailsIds || []).includes(part.id);
        const savedImagePath = typeof (study?.imagePath || part.imagePath) === "string" ? String(study?.imagePath || part.imagePath).trim() : "";
        showPartImage = displayOptions.image !== false && Boolean(savedImagePath) && !(nextState.settings?.partImageHiddenIds || []).includes(part.id);
        const hasPartImage = showPartImage;
        const hasMedia = showPartQr || hasPartImage;
        const mediaMode = showPartQr && hasPartImage ? "image-qr" : showPartQr ? "qr" : hasPartImage ? "image" : "none";
        nodes.partLayout.dataset.section = section;
        nodes.partLayout.dataset.hasImage = hasMedia ? "true" : "false";
        nodes.partLayout.dataset.media = mediaMode;
        setSectionIcon(section);
        nodes.partSection.textContent = part.section || "";
        nodes.partTitle.textContent = part.title || "";
        nodes.partTitle.hidden = displayOptions.title === false;
        nodes.studyCopy.hidden = !showStudyDetails;
        nodes.partLayout.dataset.study = showStudyDetails ? "true" : "false";
        nodes.studyBook.textContent = study?.book || "";
        const studyContext = [study?.chapter, study?.subject]
            .map((value) => String(value || "").trim())
            .filter((value, index, values) => value && values.indexOf(value) === index);
        nodes.studyContext.textContent = studyContext.join(" ");
        nodes.studyTitle.textContent = study?.title || "";
        nodes.partDuration.textContent = part.duration || "";
        nodes.partDuration.hidden = displayOptions.duration === false;
        nodes.partDetail.textContent = part.detail || "";
        nodes.partDetail.hidden = displayOptions.detail === false;
        setImage(nodes.partImage, hasPartImage ? savedImagePath : "");
        renderPartInlineQr(display.resource || {}, showPartQr, hasPartImage);
    }
    renderTimerScene(nextState.timer || {}, meeting.type);
    renderQrScene(display.resource || {});
    const hasSpeakers = renderSpeakers(display, nextState.settings || {}, features.animations);
    setPresentationVisibility(Boolean(display.visible), mode, modeSignature({ ...display, mode, timer: nextState.timer, inlineQr: showPartQr, visualKey: `${showPartImage}:${showStudyDetails}` }, meeting, part), features.animations, hasSpeakers);
    renderVideoState(display.video, Boolean(display.visible && ["video", "image"].includes(mode)));
    window.PanelI18n?.apply(document);
    requestLayoutFit();
}

async function poll() {
    try {
        const headers = stateRevision >= 0 ? { "If-None-Match": `"state-${stateRevision}"` } : {};
        const response = await fetch("/api/state", { cache: "no-store", headers });
        if (response.status === 304) {
            await refreshOverlayVideoState();
            return;
        }
        const nextState = await response.json();
        if (!response.ok) throw new Error("State unavailable");
        if (Number(nextState.revision || 0) !== stateRevision) render(nextState);
    }
    catch (_) {
        hideNow();
    }
    finally {
        if (!socketConnected) {
            const mode = normalizePerformance(currentState?.overlay?.performanceMode);
            const delay = performanceOptionsFor(mode, currentState?.settings || {}).fastUpdates ? 220 : 620;
            pollTimer = window.setTimeout(poll, delay);
        }
    }
}

function connectStateSocket() {
    if (!("WebSocket" in window)) {
        poll();
        return;
    }
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const url = `${protocol}//${window.location.host}/api/ws`;
    try {
        stateSocket = new WebSocket(url);
    } catch (_) {
        poll();
        scheduleSocketReconnect();
        return;
    }
    stateSocket.addEventListener("open", () => {
        socketConnected = true;
        reconnectDelay = 1000;
        window.clearTimeout(pollTimer);
    });
    stateSocket.addEventListener("message", (event) => {
        try {
            const message = JSON.parse(event.data);
            if (message.type !== "state" || !message.state) return;
            const revision = Number(message.revision ?? message.state.revision ?? 0);
            if (revision !== stateRevision || message.resync) render(message.state);
        } catch (_) {
            // Ignore malformed events; the HTTP fallback remains available.
        }
    });
    stateSocket.addEventListener("close", () => {
        socketConnected = false;
        poll();
        scheduleSocketReconnect();
    });
    stateSocket.addEventListener("error", () => {
        try { stateSocket.close(); } catch (_) {}
    });
}

function scheduleSocketReconnect() {
    if (reconnectTimer) return;
    reconnectTimer = window.setTimeout(() => {
        reconnectTimer = null;
        connectStateSocket();
    }, reconnectDelay);
    reconnectDelay = Math.min(reconnectDelay * 2, 15000);
}

nodes.partImage.addEventListener("error", () => {
    const failedSource = nodes.partImage.getAttribute("src");
    if (failedSource) failedImageSources.set(failedSource, Date.now());
    nodes.partImage.removeAttribute("src");
    nodes.partImage.hidden = true;
    const hasQr = !nodes.partInlineQr.hidden;
    nodes.partLayout.dataset.hasImage = hasQr ? "true" : "false";
    nodes.partLayout.dataset.media = hasQr ? "qr" : "none";
    requestLayoutFit();
});
nodes.partImage.addEventListener("load", requestLayoutFit);
nodes.mediaImage.addEventListener("load", () => {
    const video = currentState?.overlay?.video;
    if (video?.mediaType !== "image" || video.sessionId !== activeVideoSession || !video.url) return;
    nodes.mediaImage.hidden = false;
    nodes.imageScene.hidden = false;
    window.PanelMotion?.sceneEnter(nodes.imageScene, "image");
    if (video.showTitle === true && Boolean(video.title || video.description)) revealMediaTitleLowerThird(video.sessionId);
    else hideMediaTitleLowerThird(true);
});
nodes.mediaImage.addEventListener("error", () => {
    const video = currentState?.overlay?.video;
    if (video?.mediaType !== "image" || video.sessionId !== activeVideoSession) return;
    nodes.mediaImage.hidden = true;
    nodes.imageScene.hidden = true;
    nodes.mediaImage.removeAttribute("src");
    nodes.mediaImageTitle.textContent = "";
});
window.addEventListener("resize", requestLayoutFit);
clockTimer = window.setInterval(() => {
    if (currentState?.overlay?.visible && currentState.overlay.mode === "timer") renderTimerScene(currentState.timer || {});
}, 1000);
window.addEventListener("beforeunload", () => {
    window.clearTimeout(pollTimer);
    window.clearTimeout(reconnectTimer);
    if (stateSocket) stateSocket.close();
    window.clearInterval(clockTimer);
    window.clearTimeout(hideTimer);
    window.cancelAnimationFrame(layoutFrame);
    nodes.speakerCards.forEach((card) => {
        const timer = speakerExitTimers.get(card);
        if (timer) window.clearTimeout(timer);
        window.PanelMotion?.cancel(card);
    });
    allScenes().forEach((scene) => window.PanelMotion?.cancel(scene));
});

let plyrOverlay = null;
let overlayVideoElement = null;
let overlayVideoEngine = "";
let activeVideoSession = "";
let appliedVideoCommand = -1;
let appliedSeekRevision = -1;
let videoSyncTimer = null;
let videoTelemetryPending = false;
let videoPlayRetryTimer = null;
let videoPlayRetries = 0;
let videoGestureBound = false;
let activeVideoRemoteUrl = "";
let activeVideoLocalUrl = "";

function bindOverlayVideoEvents() {
    const element = overlayVideoElement;
    const isCurrent = () => element === overlayVideoElement
        && element.dataset.session === activeVideoSession
        && currentState?.overlay?.video?.sessionId === activeVideoSession
        && currentState?.overlay?.video?.mediaType !== "image";
    element.addEventListener("ended", () => { if (isCurrent()) void sendVideoTelemetry("ended"); });
    element.addEventListener("error", () => {
        if (!isCurrent() || !element.error) return;
        // Se o arquivo local falhar (cache removido, arquivo incompleto ou
        // indisponível), tenta uma única vez a URL oficial preservada no estado.
        const remote = activeVideoRemoteUrl;
        const local = activeVideoLocalUrl;
        if (local && remote && element.dataset.usingLocal === "true") {
            element.dataset.usingLocal = "false";
            element.dataset.localFailed = "true";
            element.dataset.sourceUrl = remote;
            element.src = remote;
            element.load();
            applyVideoCommand(currentState?.overlay?.video, true);
            requestVideoPlayback(currentState?.overlay?.video);
            return;
        }
        void sendVideoTelemetry("error");
    });
    for (const eventName of ["loadstart", "loadedmetadata", "loadeddata", "canplay", "canplaythrough", "playing"]) {
        element.addEventListener(eventName, () => {
            if (!isCurrent()) return;
            applyVideoCommand(currentState?.overlay?.video, eventName === "loadedmetadata");
            if (eventName !== "playing") requestVideoPlayback(currentState?.overlay?.video);
            sendVideoTelemetry();
        });
    }
}

function mountOverlayPlayer(engine, sessionId) {
    const nextEngine = engine === "native" ? "native" : "plyr";
    if (overlayVideoElement && overlayVideoEngine === nextEngine && overlayVideoElement.dataset.session === sessionId) return false;
    const container = document.getElementById("plyrOverlay");
    const previous = overlayVideoElement;
    overlayVideoElement = null;
    if (previous) {
        previous.pause();
        previous.removeAttribute("src");
        previous.load();
    }
    plyrOverlay?.destroy();
    plyrOverlay = null;
    overlayVideoElement = document.createElement("video");
    overlayVideoElement.id = "videoPlayer";
    overlayVideoElement.autoplay = true;
    overlayVideoElement.playsInline = true;
    overlayVideoElement.preload = "auto";
    overlayVideoElement.dataset.mediaType = "video";
    overlayVideoElement.dataset.engine = nextEngine;
    overlayVideoElement.dataset.session = sessionId;
    container.replaceChildren(overlayVideoElement);
    if (nextEngine === "plyr" && typeof window.Plyr === "function") {
        plyrOverlay = new window.Plyr(overlayVideoElement, {
            controls: [], autoplay: true, clickToPlay: false, fullscreen: { enabled: false },
            keyboard: { focused: false, global: false }, storage: { enabled: false }, loadSprite: false,
            iconUrl: "/vendor/plyr/plyr.svg", blankVideo: ""
        });
    }
    overlayVideoEngine = nextEngine;
    bindOverlayVideoEvents();
    if (!videoGestureBound) {
        document.addEventListener("pointerdown", () => requestVideoPlayback(currentState?.overlay?.video), {passive:true});
        videoGestureBound = true;
    }
    if (!videoSyncTimer) videoSyncTimer = setInterval(() => sendVideoTelemetry(), 700);
    return true;
}

function requestVideoPlayback(video) {
    if (!video?.playing || !overlayVideoElement || video.sessionId !== activeVideoSession) return;
    const element = overlayVideoElement;
    const isCurrent = () => element === overlayVideoElement && video.sessionId === activeVideoSession
        && currentState?.overlay?.video?.playing && currentState.overlay.video.commandRevision === video.commandRevision;
    window.clearTimeout(videoPlayRetryTimer);
    const attempt = () => {
        if (!isCurrent() || !element.paused || element.dataset.playPending === "true") return;
        element.dataset.playPending = "true";
        const playback = element.play();
        if (playback?.then) playback.then(() => {
            if (!isCurrent()) return;
            element.dataset.autoplay = "allowed";
            if (element.paused && ++videoPlayRetries < 12) {
                videoPlayRetryTimer = window.setTimeout(attempt, 350);
            }
        }).catch(error => {
            if (!isCurrent()) return;
            if (error.name === "AbortError") return;
            if (error.name === "NotAllowedError") {
                element.dataset.autoplay = "blocked";
                // Keep the OBS command active. Chromium may grant audible
                // autoplay only after the Browser Source becomes visible.
                if (++videoPlayRetries < 120) videoPlayRetryTimer = window.setTimeout(attempt, 500);
                return;
            }
            // Network/decoder readiness may lag behind the first state update.
            // Keep retrying briefly without changing the operator's requested state.
            if (++videoPlayRetries < 12) videoPlayRetryTimer = window.setTimeout(attempt, 350);
        }).finally(() => { delete element.dataset.playPending; });
    };
    attempt();
}

function clearOverlayVideoElement() {
    window.clearTimeout(videoPlayRetryTimer);
    if (!overlayVideoElement) return;
    overlayVideoElement.pause();
    const hadSource = overlayVideoElement.hasAttribute("src");
    overlayVideoElement.removeAttribute("src");
    overlayVideoElement.removeAttribute("poster");
    if (hadSource) overlayVideoElement.load();
    overlayVideoElement.dataset.autoplay = "idle";
}

function hideOverlayImageScene() {
    if (nodes.imageScene) {
        window.PanelMotion?.cancel(nodes.imageScene);
        nodes.imageScene.hidden = true;
        nodes.imageScene.classList.remove("is-entering", "is-exiting");
    }
    if (nodes.mediaImage) {
        nodes.mediaImage.hidden = true;
        nodes.mediaImage.removeAttribute("src");
    }
    if (nodes.mediaImageTitle) nodes.mediaImageTitle.textContent = "";
    if (nodes.mediaTitleSection) nodes.mediaTitleSection.textContent = "";
    if (nodes.mediaTitleLowerThird) {
        hideMediaTitleLowerThird(true);
    }
}

function revealMediaTitleLowerThird(sessionId) {
    const title = nodes.mediaTitleLowerThird;
    if (!title || !sessionId) return;
    const wasHidden = title.hidden;
    const wasExiting = title.classList.contains("is-exiting");
    window.clearTimeout(mediaTitleExitTimer);
    mediaTitleExitTimer = null;
    mediaTitleTransitionToken += 1;
    window.PanelMotion?.cancel(title);
    title.hidden = false;
    title.classList.remove("is-exiting");
    title.setAttribute("aria-hidden", "false");
    if (!wasHidden && !wasExiting && title.dataset.motionSession === sessionId) return;
    title.dataset.motionSession = sessionId;
    window.PanelMotion?.lowerThirdEnter(title);
}

function hideMediaTitleLowerThird(immediate = false) {
    const title = nodes.mediaTitleLowerThird;
    if (!title) return;
    if (!immediate && title.classList.contains("is-exiting") && mediaTitleExitTimer !== null) return;
    const token = ++mediaTitleTransitionToken;
    window.clearTimeout(mediaTitleExitTimer);
    mediaTitleExitTimer = null;
    title.setAttribute("aria-hidden", "true");
    const finish = () => {
        if (token !== mediaTitleTransitionToken) return;
        mediaTitleExitTimer = null;
        window.PanelMotion?.cancel(title);
        title.hidden = true;
        title.classList.remove("is-exiting");
        title.dataset.section = "neutral";
        delete title.dataset.motionSession;
    };
    if (immediate || title.hidden) {
        finish();
        return;
    }
    title.classList.add("is-exiting");
    const motionDuration = window.PanelMotion?.lowerThirdExit(title) || 0;
    const cssFallback = !motionDuration
        && document.body.dataset.motionEngine === "css"
        && document.body.dataset.motion !== "off"
        && document.body.dataset.motion !== "reduced";
    const duration = motionDuration || (cssFallback ? 220 : 0);
    if (!duration) finish();
    else mediaTitleExitTimer = window.setTimeout(finish, duration + 24);
}

function resolveMediaUrl(value) {
    try {
        const url = new URL(String(value || "").trim(), window.location.href);
        return ["http:", "https:"].includes(url.protocol) ? url.href : "";
    }
    catch (_) {
        return "";
    }
}

function applyVideoCommand(video, force = false) {
    if (!video || !overlayVideoElement || video.sessionId !== activeVideoSession) return;
    if (force || appliedVideoCommand !== video.commandRevision) {
        appliedVideoCommand = video.commandRevision;
        overlayVideoElement.volume = Math.max(0,Math.min(100, Number(video.volume ?? 100))) / 100;
        // A volume/pause command must not rewind to a stale telemetry sample.
        if (force || video.seekRevision !== appliedSeekRevision) {
            if (overlayVideoElement.readyState >= 1) {
                const target = Math.min(Number(force ? video.currentTime : video.seekPosition) || 0, overlayVideoElement.duration || Infinity);
                overlayVideoElement.currentTime = target;
            }
            appliedSeekRevision = video.seekRevision;
        }
    }
    overlayVideoElement.autoplay = Boolean(video.playing);
    if (video.playing) requestVideoPlayback(video);
    else { window.clearTimeout(videoPlayRetryTimer); overlayVideoElement.pause(); }
}
function findCachedMeetingMedia(video) {
    const library = currentState?.meeting?.mediaLibrary;
    if (!Array.isArray(library)) return null;
    const candidates = [video?.url, video?.sourceUrl, video?.canonicalUrl].filter(value => typeof value === "string" && value.trim());
    return library.find(item => {
        if (!item || item.type !== "video") return false;
        if (video?.sourceId && item.sourceId && String(video.sourceId) === String(item.sourceId)) return true;
        const urls = [item.url, item.sourceUrl, item.canonicalUrl].filter(value => typeof value === "string" && value.trim());
        return candidates.some(candidate => urls.includes(candidate));
    }) || null;
}

function renderVideoState(video, visible) {
    if (!video?.url || !visible) { stopVideo(); return; }
    const remoteUrl = resolveMediaUrl(video.url);
    if (!remoteUrl) { stopVideo(); return; }
    const cachedMedia = video.mediaType === "image" ? null : findCachedMeetingMedia(video);
    const localCandidate = cachedMedia?.playbackUrl || cachedMedia?.localUrl || "";
    const localAlreadyFailed = overlayVideoElement?.dataset.session === video.sessionId
        && overlayVideoElement?.dataset.localFailed === "true";
    const localUrl = localCandidate && !localAlreadyFailed ? resolveMediaUrl(localCandidate) : "";
    const mediaUrl = localUrl || remoteUrl;
    if (video.mediaType === "image") {
        const scene = nodes.imageScene;
        const videoScene = document.getElementById("videoScene");
        if (videoScene) videoScene.hidden = true;
        if (videoScene) videoScene.classList.remove("is-entering", "is-exiting");
        clearOverlayVideoElement();
        const imageUrl = mediaUrl;
        const sameImage = activeVideoSession === video.sessionId
            && nodes.mediaImage.src === imageUrl;
        activeVideoSession = video.sessionId;
        if (!sameImage) {
            scene.hidden = true;
            nodes.mediaImage.hidden = true;
            nodes.mediaImage.removeAttribute("src");
            nodes.mediaImage.src = mediaUrl;
        }
        nodes.mediaImageTitle.textContent = video.title || video.description || "";
        if (nodes.mediaTitleSection) nodes.mediaTitleSection.textContent = uiText("imageOnAir", "Imagem em exibição");
        const titleVisible = video.showTitle === true && Boolean(video.title || video.description);
        if (nodes.mediaTitleLowerThird) {
            nodes.mediaTitleLowerThird.dataset.section = ["treasures", "ministry", "life", "neutral"].includes(video.sectionKey) ? video.sectionKey : "neutral";
            if (titleVisible) {
                nodes.mediaTitleLowerThird.hidden = false;
                nodes.mediaTitleLowerThird.setAttribute("aria-hidden", "false");
            }
            else hideMediaTitleLowerThird();
        }
        if (nodes.mediaImage.complete && nodes.mediaImage.naturalWidth > 0) {
            nodes.mediaImage.hidden = false;
            scene.hidden = false;
            if (titleVisible) revealMediaTitleLowerThird(video.sessionId);
        }
        return;
    }
    hideOverlayImageScene();
    const mounted = mountOverlayPlayer(currentState?.settings?.overlayVideoEngine, video.sessionId);
    const scene = document.getElementById("videoScene");
    scene.hidden = false;
    scene.classList.remove("is-entering", "is-exiting");
    const newSession = mounted || activeVideoSession !== video.sessionId;
    const sourceChanged = !newSession && overlayVideoElement.dataset.sourceUrl !== mediaUrl;
    const posterUrl = resolveMediaUrl(video.poster);
    if (posterUrl) {
        if (overlayVideoElement.poster !== posterUrl) overlayVideoElement.poster = posterUrl;
    } else if (overlayVideoElement.hasAttribute("poster")) {
        overlayVideoElement.removeAttribute("poster");
    }
    activeVideoRemoteUrl = remoteUrl;
    activeVideoLocalUrl = localUrl;
    if (newSession || sourceChanged) {
        const previousTime = newSession ? 0 : (Number(overlayVideoElement.currentTime) || 0);
        activeVideoSession = video.sessionId;
        appliedVideoCommand = -1;
        appliedSeekRevision = -1;
        videoPlayRetries = 0;
        // Prioriza o cache local. Se ele ainda não estava pronto quando a
        // reprodução começou, a atualização do estado troca a fonte sem
        // perder a posição aproximada; o endereço oficial segue como fallback.
        overlayVideoElement.dataset.sourceUrl = mediaUrl;
        overlayVideoElement.dataset.session = video.sessionId;
        overlayVideoElement.dataset.localFailed = "false";
        overlayVideoElement.dataset.usingLocal = String(Boolean(localUrl && mediaUrl === localUrl));
        overlayVideoElement.src = mediaUrl;
        overlayVideoElement.load();
        if (previousTime > 0) {
            const restorePosition = () => {
                if (activeVideoSession !== video.sessionId || !overlayVideoElement) return;
                try { overlayVideoElement.currentTime = Math.min(previousTime, overlayVideoElement.duration || previousTime); } catch (_) {}
                applyVideoCommand(video, true);
                if (video.playing) requestVideoPlayback(video);
            };
            overlayVideoElement.addEventListener("loadedmetadata", restorePosition, { once: true });
        }
    }
    applyVideoCommand(video);
}
async function sendVideoTelemetry(action = "sync") {
    const video = currentState?.overlay?.video;
    if (!activeVideoSession || !video || !overlayVideoElement || video.mediaType === "image" || video.sessionId !== activeVideoSession || (videoTelemetryPending && action === "sync")) return;
    videoTelemetryPending = true;
    try {
        await fetch("/api/video", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({
            action, sessionId:activeVideoSession, commandRevision:appliedVideoCommand,
            currentTime: overlayVideoElement.currentTime || 0,
            duration: Number.isFinite(overlayVideoElement.duration) ? overlayVideoElement.duration : 0,
            status: video.playing && overlayVideoElement.dataset.autoplay === "blocked" ? "awaiting-autoplay"
                : overlayVideoElement.readyState < 3 ? "loading" : overlayVideoElement.paused ? "paused" : "playing"
        })});
    } catch (_) {
        // The next telemetry tick retries after a disconnect; desired state stays intact.
    } finally {videoTelemetryPending = false;}
}
function stopVideo() {
    const scene = document.getElementById("videoScene");
    if (scene) {
        scene.hidden = true;
        scene.classList.remove("is-entering", "is-exiting");
    }
    hideOverlayImageScene();
    activeVideoSession = "";
    activeVideoRemoteUrl = "";
    activeVideoLocalUrl = "";
    window.clearTimeout(videoPlayRetryTimer);
    appliedVideoCommand = -1;
    clearOverlayVideoElement();
}

async function refreshOverlayVideoState() {
    if (!currentState?.overlay?.video?.url) return;
    try {
        const response = await fetch("/api/video/state", { cache: "no-store" });
        if (response.status === 304 || !response.ok) return;
        const payload = await response.json();
        if (!payload?.video || Number(payload.revision) !== stateRevision) return;
        currentState = {
            ...currentState,
            overlay: { ...currentState.overlay, video: payload.video, visible: payload.visible, mode: payload.mode }
        };
        renderVideoState(payload.video, Boolean(payload.visible && ["video", "image"].includes(payload.mode)));
    }
    catch (_) {
        // The full state poll remains the recovery path after a transient error.
    }
}

document.addEventListener("visibilitychange", () => {
    if (!document.hidden) requestVideoPlayback(currentState?.overlay?.video);
});
window.addEventListener("pageshow", () => requestVideoPlayback(currentState?.overlay?.video));
window.addEventListener("load", () => requestVideoPlayback(currentState?.overlay?.video));

loadOfficialIcons();
connectStateSocket();
