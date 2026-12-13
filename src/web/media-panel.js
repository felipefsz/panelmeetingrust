const mediaElements = Object.fromEntries([
    "mediaSource","mediaTitle","mediaUrl","mediaPoster","mediaDialog","mediaForm","mediaSave",
    "mediaPrevious","mediaNext","mediaEdit","mediaDelete","mediaOverview","mediaPlayBtn","mediaTitleToggle","mediaTitleLabel","mediaPreview","mediaPreviewTitle","mediaPreviewSource","mediaPreviewToggle","mediaPreviewDetails",
    "mediaEditorPreview","mediaEditorImagePreview","mediaType","mediaCommonFields","mediaPlaylistFields","mediaRestoreFields","mediaRestoreList","playlistFileInput","mediaImportFileBtn","mediaImportPath","mediaImportBtn","mediaUploadProgress","mediaUploadStatus","mediaOverviewDialog","mediaOverviewForm","mediaOverviewList","mediaOverviewSummary","mediaOverviewView","mediaOverviewListView","mediaOverviewGridView","mediaOverviewPagination","mediaOverviewPrevious","mediaOverviewNext","mediaOverviewPageLabel","mediaOverviewRefresh","mediaOverviewSelectDelete","mediaOverviewDeleteCancel","mediaOverviewDelete","mediaOverviewCancel","mediaDeleteConfirm","mediaDeleteConfirmForm","mediaDeleteConfirmSummary","mediaDeleteConfirmCancel","mediaDeleteConfirmClose"
].map(id => [id, document.getElementById(id)]));
let editingMedia = null;
let mediaPreviewTimer;
let mediaEditorSession = 0;
let mediaUploadRequest = null;
let mediaListSignature = "";
let mediaPreviewSelectionId = null;
let playlistReviewItems = [];
let playlistReviewToken = "";
let mediaSelectionNeedsPlay = false;
let mediaOverviewDeleteMode = false;
let pendingMediaDeleteIds = [];
let mediaOverviewPage = 0;
const mediaOverviewPageSize = 24;
let mediaOverviewSelectedIds = new Set();
let mediaOverviewViewMode = "list";
let mediaOverviewViewBeforeDelete = "list";
let mediaOverviewExpandedId = null;
let mediaOverviewRenderSignature = "";

function mediaPart(item) {
    const program = state?.meeting?.program || [];
    return program.find(part => part?.id === item?.partId)
        || (item?.partId === "weekend-study" ? program.find(part => /-study$/.test(part?.id || "")) : null)
        || null;
}

function mediaContext(item) {
    const part = mediaPart(item);
    const study = part?.study || null;
    const section = item?.sectionTitle || part?.section || "";
    const partTitle = item?.partTitle || part?.title || "";
    const partNumber = item?.partNumber || part?.number || "";
    const partLabel = partNumber && !String(partTitle).trim().startsWith(`${partNumber}.`)
        ? `${partNumber}. ${partTitle}`
        : partTitle;
    const book = item?.bookTitle || study?.book || item?.publicationTitle || "";
    const context = [section, partLabel, book].filter(Boolean);
    const reference = item?.referenceText || item?.description || "";
    return {
        section,
        part: partTitle,
        partNumber,
        partLabel,
        book,
        reference,
        label: context.join(" · "),
        sectionKey: mediaSectionKey(item),
        group: (item?.role === "song" ? uiText("songs", "Cânticos") : section || item?.groupTitle || book || partTitle || "").trim()
    };
}

function mediaSectionKey(item) {
    if (item?.role === "song") return "songs";
    const part = mediaPart(item);
    const key = String(item?.sectionKey || part?.sectionKey || "neutral").trim().toLowerCase();
    return ["treasures", "ministry", "life", "neutral", "songs"].includes(key) ? key : "neutral";
}

function mediaGroupKey(item) {
    const sectionKey = mediaSectionKey(item);
    if (sectionKey === "songs") return "songs";
    return `section:${sectionKey}`;
}

function mediaGroupStorageKey() {
    const meeting = state?.meeting || {};
    const language = meeting.language || state?.settings?.sourceLanguage || "pt";
    return `panel.media-overview.groups.${language}.${meeting.year || "unknown"}-${meeting.week || "unknown"}-${meeting.type || "unknown"}`;
}

function readCollapsedMediaGroups() {
    try {
        const value = JSON.parse(window.localStorage.getItem(mediaGroupStorageKey()) || "{}");
        return value && typeof value === "object" ? value : {};
    }
    catch (_) { return {}; }
}

function writeCollapsedMediaGroups(groups) {
    try { window.localStorage.setItem(mediaGroupStorageKey(), JSON.stringify(groups)); }
    catch (_) {}
}

function mediaViewStorageKey() {
    return `${mediaGroupStorageKey()}.view.v1`;
}

function readMediaViewMode() {
    try {
        const value = window.localStorage.getItem(mediaViewStorageKey());
        return value === "grid" ? "grid" : "list";
    }
    catch (_) { return "list"; }
}

function writeMediaViewMode(mode) {
    try { window.localStorage.setItem(mediaViewStorageKey(), mode === "grid" ? "grid" : "list"); }
    catch (_) {}
}

function syncMediaViewControls() {
    const forcedList = mediaOverviewDeleteMode;
    const mode = forcedList ? "list" : mediaOverviewViewMode;
    if (mediaElements.mediaOverviewView) mediaElements.mediaOverviewView.hidden = forcedList;
    if (mediaElements.mediaOverviewList) mediaElements.mediaOverviewList.dataset.viewMode = mode;
    for (const button of [mediaElements.mediaOverviewListView, mediaElements.mediaOverviewGridView]) {
        if (!button) continue;
        const active = button.dataset.mediaView === mode;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
    }
}

function overviewCardById(id) {
    return [...(mediaElements.mediaOverviewList?.querySelectorAll("[data-media-card]") || [])]
        .find(card => card.dataset.mediaId === String(id)) || null;
}

function setOverviewCardExpanded(card, expanded) {
    if (!card) return;
    const trigger = card.querySelector("[data-media-card-trigger]");
    const details = card.querySelector(".media-overview-details");
    if (!trigger || !details) return;
    trigger.setAttribute("aria-expanded", String(expanded));
    card.classList.toggle("is-expanded", expanded);
    if (!expanded) {
        if (!window.PanelMotion?.collapseCard(details)) details.hidden = true;
        return;
    }
    details.hidden = false;
    details.classList.remove("is-expanded");
    if (!window.PanelMotion?.expandCard(details, true)) details.classList.add("is-expanded");
}

function toggleOverviewCard(itemId) {
    if (mediaOverviewDeleteMode) return;
    const card = overviewCardById(itemId);
    if (!card || card.hidden || card.closest("[hidden]")) return;
    if (mediaOverviewExpandedId === String(itemId)) {
        setOverviewCardExpanded(card, false);
        mediaOverviewExpandedId = null;
        return;
    }
    if (mediaOverviewExpandedId) setOverviewCardExpanded(overviewCardById(mediaOverviewExpandedId), false);
    mediaOverviewExpandedId = String(itemId);
    setOverviewCardExpanded(card, true);
}

function appendOverviewDetail(container, label, value) {
    const text = String(value || "").trim();
    if (!container || !text) return;
    const row = document.createElement("div");
    row.className = "media-overview-detail-row";
    const name = document.createElement("span");
    name.className = "media-overview-detail-label";
    name.textContent = label;
    const content = document.createElement("span");
    content.className = "media-overview-detail-value";
    content.textContent = text;
    row.append(name, content);
    container.append(row);
}

function mediaIdentity(item) {
    const type = item?.type === "image" ? "image" : "video";
    const url = item?.canonicalUrl || item?.url || item?.sourceId || item?.id || "";
    // A repeated song is a real occurrence, not a duplicate. Other official
    // records can safely collapse when they point to the same media in a part.
    if (item?.role === "song") return `${type}|song|${item.sourceId || item.id || url}`;
    return `${type}|${url}`;
}

function mediaControlToken(value, fallback = "item") {
    const token = String(value || "").trim().replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "");
    return token || fallback;
}

function sortMediaItems(items) {
    return [...items].sort((a, b) => {
        const orderA = Number.isFinite(Number(a?.sortOrder)) ? Number(a.sortOrder) : Number.MAX_SAFE_INTEGER;
        const orderB = Number.isFinite(Number(b?.sortOrder)) ? Number(b.sortOrder) : Number.MAX_SAFE_INTEGER;
        if (orderA !== orderB) return orderA - orderB;
        const sourceA = Number.isFinite(Number(a?.sourceOrder)) ? Number(a.sourceOrder) : Number.MAX_SAFE_INTEGER;
        const sourceB = Number.isFinite(Number(b?.sourceOrder)) ? Number(b.sourceOrder) : Number.MAX_SAFE_INTEGER;
        return sourceA - sourceB;
    });
}

// Playlists and manual media belong to the week (and meeting type) where they were added.
function mediaItemsForActiveWeek(items, meeting) {
    const scope = meeting ? `${String(meeting.year).padStart(4, "0")}-${String(meeting.week).padStart(2, "0")}` : "";
    const type = meeting ? (meeting.type || "midweek") : "";
    return (Array.isArray(items) ? items : []).filter(item => item
        && (!item.scope || !scope || item.scope === scope)
        && (!item.meetingType || !type || item.meetingType === type));
}

function availableMedia({ includeUnavailable = false } = {}) {
    const custom = sortMediaItems(mediaItemsForActiveWeek(state?.mediaItems, state?.meeting));
    const overridden = new Set(custom.map(item => item.sourceId).filter(Boolean));
    const derived = Array.isArray(state?.meeting?.mediaLibrary) ? state.meeting.mediaLibrary : [];
    const fallback = (state?.meeting?.program || []).flatMap((part, index) => {
        // Parser versions may populate `media`, `images` and `videoUrl`
        // independently. Never choose one representation exclusively: that
        // used to hide a part's video whenever its `media` array contained
        // only images (and vice versa).
        const records = [
            ...(Array.isArray(part.media) ? part.media : []),
            ...(Array.isArray(part.images) ? part.images.map(image => ({ ...image, type: "image" })) : []),
            ...(part.videoUrl ? [{ type: "video", url: part.videoUrl, poster: part.videoPoster || "", title: part.title }] : [])
        ];
        const seenPartMedia = new Set();
        const uniqueRecords = records.filter(media => {
            if (!media) return false;
            const type = media.type === "image" ? "image" : "video";
            const url = media.url || media.path || media.imagePath || media.src || media.videoUrl || "";
            if (!url) return false;
            const key = `${type}|${url}`;
            if (seenPartMedia.has(key)) return false;
            seenPartMedia.add(key);
            return true;
        });
        const mapped = uniqueRecords.map((media, mediaIndex) => {
            const url = media.url || media.path || media.imagePath || "";
            return {
                ...media,
                id: `official-${part.id}:fallback:${mediaIndex}`,
                sourceId: media.sourceId || `${part.id}:fallback:${mediaIndex}`,
                title: media.title || media.description || part.title,
                url,
                poster: media.poster || (media.type === "image" ? url : ""),
                type: media.type === "image" ? "image" : "video",
                source: "official",
                partId: media.partId || part.id,
                sectionKey: media.sectionKey || part.sectionKey || "neutral",
                sortOrder: Number.isFinite(Number(media.sortOrder)) ? Number(media.sortOrder) : index * 100 + mediaIndex,
                available: media.available !== false && Boolean(url),
                warning: media.warning || ""
            };
        });
        if (mapped.length) return mapped;
        const image = part.study?.imagePath || part.imagePath || "";
        return image ? [{ id: `official-${part.id}:image`, sourceId: `${part.id}:image`, title: part.title, url: image, poster: image, type: "image", source: "official", partId: part.id, sortOrder: index * 100, available: true }] : [];
    });
    const official = [];
    const known = new Set();
    for (const item of [...derived, ...fallback]) {
        if (!item || (!item.id && !item.url) || overridden.has(item.sourceId)) continue;
        const key = mediaIdentity(item);
        if (known.has(key)) continue;
        known.add(key);
        official.push({ ...item, official: true, available: item.available !== false && Boolean(item.url) });
    }
    const officialFirst = state?.settings?.sourceOptions?.officialFirst !== false;
    const visibleOfficial = includeUnavailable ? official : official.filter(item => item.available !== false);
    return officialFirst ? [...sortMediaItems(visibleOfficial), ...custom] : [...custom, ...sortMediaItems(visibleOfficial)];
}

function selectedMedia() {
    return availableMedia().find(item => item.id === mediaElements.mediaSource.value);
}

function isSelectedMediaActive() {
    const item = selectedMedia();
    const active = state?.overlay?.video;
    if (!item || !active?.url) return false;
    return active.sourceId ? active.sourceId === item.id : active.url === item.url;
}

function isMediaItemActive(item) {
    const active = state?.overlay?.video;
    if (!item || !active?.url) return false;
    return active.sourceId ? active.sourceId === item.id : active.url === item.url;
}

function isActiveImage(item) {
    return Boolean(item && item.type === "image" && isMediaItemActive(item));
}

function renderMediaTitleToggle() {
    const toggle = mediaElements.mediaTitleToggle;
    const label = mediaElements.mediaTitleLabel;
    if (!toggle) return;
    const item = selectedMedia();
    const activeImage = isActiveImage(item);
    const visible = activeImage && state?.overlay?.video?.showTitle === true;
    toggle.disabled = !activeImage;
    toggle.checked = visible;
    toggle.setAttribute("aria-checked", String(visible));
    toggle.title = activeImage
        ? uiText("toggleImageTitle", "Mostrar ou ocultar o título da imagem")
        : uiText("imageTitleOnlyActive", "Anuncie uma imagem para ativar o título");
    if (label) label.textContent = visible ? uiText("imageTitleOn", "Título visível") : uiText("imageTitleOff", "Título oculto");
}

async function setActiveImageTitle(visible, item = selectedMedia()) {
    if (!item || item.type !== "image" || item.available === false || !item.url) return null;
    if (!isMediaItemActive(item)) {
        const next = await videoAction("play", item);
        if (!next?.overlay?.video?.sessionId) return null;
    }
    const sessionId = state?.overlay?.video?.sessionId;
    if (!sessionId || state?.overlay?.video?.mediaType !== "image") return null;
    return videoAction("setTitle", { visible: Boolean(visible), sessionId });
}

function renderMediaSource() {
    // Called during initial polling after this script has initialized.
    const items = availableMedia();
    const signature = JSON.stringify(items);
    if (signature !== mediaListSignature) {
        const previous = mediaElements.mediaSource.value;
        const options = items.map(item => {
            const context = mediaContext(item);
            const label = [context.label, item.title || uiText("untitled", "Sem título")].filter(Boolean).join(" · ");
            const option = new Option(`${item.type === "image" ? uiText("image", "Imagem") : uiText("video", "Vídeo")} · ${label}`, item.id);
            option.disabled = item.official && item.available === false;
            if (item.warning) option.textContent += ` · ${item.warning}`;
            return option;
        });
        mediaElements.mediaSource.replaceChildren(...options);
        if (items.some(item => item.id === previous)) mediaElements.mediaSource.value = previous;
        mediaListSignature = signature;
    }
    const item = selectedMedia();
    const selectionChanged = mediaPreviewSelectionId !== null && mediaPreviewSelectionId !== (item?.id || "");
    mediaPreviewSelectionId = item?.id || "";
    const itemUrl = String(item?.url || "");
    const context = item ? mediaContext(item) : null;
    mediaElements.mediaPreview.dataset.section = context?.sectionKey || "neutral";
    mediaElements.mediaPreviewTitle.textContent = item?.title || uiText("noMedia", "Nenhuma mídia selecionada");
    mediaElements.mediaPreviewSource.textContent = item ? (item.warning || [context.label, itemUrl.startsWith("/cache/") ? uiText("localFileReady", "Arquivo local · pronto para uso") : item.official ? uiText("officialMaterial", "Material oficial") : item.type === "image" ? uiText("imageLink", "Link de imagem") : uiText("videoLink", "Link de vídeo")].filter(Boolean).join(" · ")) : uiText("addMediaHelp", "Adicione uma mídia ou escolha um material oficial.");
    mediaElements.mediaEdit.disabled = !item;
    mediaElements.mediaDelete.disabled = !item;
    mediaElements.mediaPlayBtn.disabled = !item || item.available === false || !item.url;
    mediaElements.mediaPrevious.disabled = items.length < 2;
    mediaElements.mediaNext.disabled = items.length < 2;
    const active = isSelectedMediaActive();
    mediaElements.mediaPlayBtn.textContent = active ? uiText("onAirClickHide", "No ar · clique para ocultar") : uiText("showOnObs", "Exibir no OBS");
    mediaElements.mediaPlayBtn.classList.toggle("is-active", active);
    renderMediaTitleToggle();
    renderMediaPreviewDetails(item, context, selectionChanged);
    if (selectionChanged && mediaElements.mediaPreview) {
        if (!window.PanelMotion?.mediaSelection(mediaElements.mediaPreview)) {
            mediaElements.mediaPreview.classList.remove("is-changing");
            void mediaElements.mediaPreview.offsetWidth;
            mediaElements.mediaPreview.classList.add("is-changing");
            window.setTimeout(() => mediaElements.mediaPreview.classList.remove("is-changing"), 240);
        }
    }
}

function renderMediaPreviewDetails(item, context, selectionChanged) {
    const details = mediaElements.mediaPreviewDetails;
    const toggle = mediaElements.mediaPreviewToggle;
    if (!details || !toggle) return;
    details.replaceChildren();
    if (!item) {
        details.hidden = true;
        toggle.setAttribute("aria-expanded", "false");
        toggle.textContent = uiText("expandPreview", "Details");
        return;
    }
    appendOverviewDetail(details, uiText("mediaDetails", "Media details"), item.description || item.title);
    appendOverviewDetail(details, uiText("mediaTypeLabel", "Type"), item.type === "image" ? uiText("image", "Image") : uiText("video", "Video"));
    appendOverviewDetail(details, uiText("mediaPublication", "Publication"), context?.book || item.publicationTitle);
    appendOverviewDetail(details, uiText("mediaReference", "Reference"), context?.reference);
    appendOverviewDetail(details, uiText("mediaAvailability", "Availability"), item.available === false ? uiText("unavailable", "Unavailable") : item.warning || uiText("available", "Available"));
    appendOverviewDetail(details, uiText("mediaOrigin", "Origin"), item.sourceUrl || item.canonicalUrl || item.url);
    if (selectionChanged) {
        window.PanelMotion?.cancel(details);
        details.hidden = true;
        toggle.setAttribute("aria-expanded", "false");
    }
    toggle.textContent = toggle.getAttribute("aria-expanded") === "true"
        ? uiText("collapsePreview", "Hide details")
        : uiText("expandPreview", "Details");
}

function toggleMediaPreviewDetails() {
    const details = mediaElements.mediaPreviewDetails;
    const toggle = mediaElements.mediaPreviewToggle;
    const item = selectedMedia();
    if (!details || !toggle || !item) return;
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

function renderMediaOverview() {
    const list = mediaElements.mediaOverviewList;
    if (!list) return;
    const selectedIds = mediaOverviewSelectedIds;
    mediaElements.mediaOverviewDialog.dataset.mode = mediaOverviewDeleteMode ? "delete" : "browse";
    if (!mediaOverviewDeleteMode && mediaOverviewViewMode !== "grid") mediaOverviewViewMode = "list";
    syncMediaViewControls();
    const items = availableMedia();
    const removableIds = new Set(items.filter(item => !item.official && item.available !== false && item.url).map(item => item.id));
    const selectedRemovableCount = [...selectedIds].filter(id => removableIds.has(id)).length;
    const summaryKey = mediaOverviewDeleteMode ? "mediaOverviewDeleteMode" : "mediaOverviewSummary";
    const summaryFallback = mediaOverviewDeleteMode ? "Selecione somente mídias externas para excluir." : "{count} mídia(s) disponível(is). Abra a exclusão para selecionar itens externos.";
    mediaElements.mediaOverviewSummary.textContent = uiTextFormat(summaryKey, summaryFallback, { count: items.length });
    mediaElements.mediaOverviewSelectDelete.hidden = mediaOverviewDeleteMode;
    mediaElements.mediaOverviewDeleteCancel.hidden = !mediaOverviewDeleteMode;
    mediaElements.mediaOverviewDelete.hidden = !mediaOverviewDeleteMode;
    mediaElements.mediaOverviewDelete.disabled = !mediaOverviewDeleteMode || selectedRemovableCount === 0;
    const pageCount = Math.max(1, Math.ceil(items.length / mediaOverviewPageSize));
    mediaOverviewPage = Math.max(0, Math.min(mediaOverviewPage, pageCount - 1));
    const pageStart = mediaOverviewPage * mediaOverviewPageSize;
    const pageItems = items.slice(pageStart, pageStart + mediaOverviewPageSize);
    if (mediaElements.mediaOverviewPagination) {
        mediaElements.mediaOverviewPagination.hidden = pageCount <= 1;
        mediaElements.mediaOverviewPrevious.disabled = mediaOverviewPage <= 0;
        mediaElements.mediaOverviewNext.disabled = mediaOverviewPage >= pageCount - 1;
        mediaElements.mediaOverviewPageLabel.textContent = uiTextFormat("pageOf", `Página ${mediaOverviewPage + 1} de ${pageCount}`, { page: mediaOverviewPage + 1, pages: pageCount });
    }
    const collapsedGroups = readCollapsedMediaGroups();
    if (mediaOverviewExpandedId) {
        const expandedItem = pageItems.find(item => String(item.id) === String(mediaOverviewExpandedId));
        if (!expandedItem || collapsedGroups[mediaGroupKey(expandedItem)] === true || mediaOverviewDeleteMode) mediaOverviewExpandedId = null;
    }
    const renderSignature = JSON.stringify({
        mode: mediaOverviewDeleteMode ? "delete" : "browse",
        view: mediaOverviewDeleteMode ? "list" : mediaOverviewViewMode,
        page: mediaOverviewPage,
        expanded: mediaOverviewExpandedId,
        selected: [...selectedIds].sort(),
        collapsed: collapsedGroups,
        items: pageItems.map(item => [
            item.id,
            item.type,
            item.url,
            item.poster,
            item.title,
            item.available,
            isMediaItemActive(item),
            item.type === "image" && isMediaItemActive(item) ? state?.overlay?.video?.showTitle === true : false
        ])
    });
    if (renderSignature === mediaOverviewRenderSignature) return;
    const fragment = document.createDocumentFragment();
    const renderedGroupHeadings = new Set();
    const groupsBeforePage = new Set(items.slice(0, pageStart).map(mediaGroupKey));
    let currentGroupBlock = null;
    let groupRun = 0;
    for (const item of pageItems) {
        const context = mediaContext(item);
        const sectionKey = context.sectionKey;
        const groupKey = mediaGroupKey(item);
        const isSong = item?.role === "song";
        if (!currentGroupBlock || currentGroupBlock.dataset.mediaGroup !== groupKey) {
            const groupBlock = document.createElement("section");
            groupBlock.className = "media-overview-group-block";
            groupBlock.dataset.section = sectionKey;
            groupBlock.dataset.mediaGroup = groupKey;
            groupBlock.dataset.mediaGroupRun = String(groupRun++);
            groupBlock.setAttribute("aria-label", context.section || context.group || uiText("section", "Seção"));
            const groupItems = document.createElement("div");
            groupItems.className = "media-overview-group-items";
            groupItems.id = `media-overview-group-items-${mediaControlToken(groupKey)}-${groupRun}`;
            const continuation = groupsBeforePage.has(groupKey) && !renderedGroupHeadings.has(groupKey);
            if (isSong) {
                const heading = document.createElement("div");
                heading.className = "media-overview-group";
                heading.dataset.section = sectionKey;
                heading.dataset.mediaGroup = groupKey;
                heading.textContent = [context.group || uiText("songs", "Cânticos"), continuation ? uiText("continued", "continuação") : ""].filter(Boolean).join(" · ");
                if (continuation) heading.classList.add("is-continuation");
                groupBlock.append(heading);
            }
            else if (!renderedGroupHeadings.has(groupKey)) {
                const heading = document.createElement("button");
                heading.className = "media-overview-group";
                heading.dataset.section = sectionKey;
                heading.dataset.mediaGroup = groupKey;
                const collapsed = collapsedGroups[groupKey] === true;
                heading.type = "button";
                heading.setAttribute("aria-expanded", String(!collapsed));
                heading.setAttribute("aria-controls", groupItems.id);
                heading.title = uiText("toggleMediaGroup", "Expandir ou recolher seção");
                if (continuation) heading.classList.add("is-continuation");
                heading.textContent = [context.section || context.group || uiText("section", "Seção"), continuation ? uiText("continued", "continuação") : ""].filter(Boolean).join(" · ");
                renderedGroupHeadings.add(groupKey);
                heading.addEventListener("click", event => {
                    event.stopPropagation();
                    const nextGroups = readCollapsedMediaGroups();
                    nextGroups[groupKey] = nextGroups[groupKey] !== true;
                    writeCollapsedMediaGroups(nextGroups);
                    renderMediaOverview();
                });
                groupBlock.append(heading);
            }
            groupItems.hidden = !isSong && collapsedGroups[groupKey] === true;
            groupBlock.append(groupItems);
            fragment.append(groupBlock);
            currentGroupBlock = groupBlock;
        }
        const groupItems = currentGroupBlock.querySelector(".media-overview-group-items");
        const row = document.createElement("article");
        row.className = "media-overview-item";
        row.dataset.mediaCard = "true";
        row.dataset.mediaId = String(item.id);
        row.dataset.section = sectionKey;
        row.dataset.mediaGroup = groupKey;
        const collapsed = !isSong && collapsedGroups[groupKey] === true;
        row.hidden = collapsed;
        row.classList.toggle("is-collapsed", collapsed);
        row.classList.toggle("is-active", isMediaItemActive(item));
        const check = document.createElement("input");
        check.type = "checkbox";
        check.id = `media-overview-item-${mediaControlToken(item.id)}`;
        check.name = "mediaOverviewSelection";
        check.value = item.id;
        check.hidden = !mediaOverviewDeleteMode;
        check.disabled = !mediaOverviewDeleteMode || Boolean(item.official || item.available === false || !item.url);
        check.checked = mediaOverviewDeleteMode && !check.disabled && selectedIds.has(item.id);
        check.setAttribute("aria-label", item.title || uiText("untitled", "Sem título"));
        check.addEventListener("click", event => event.stopPropagation());
        check.addEventListener("change", event => {
            if (event.currentTarget.checked) selectedIds.add(item.id);
            else selectedIds.delete(item.id);
            mediaElements.mediaOverviewDelete.disabled = !mediaOverviewDeleteMode || [...selectedIds].some(id => removableIds.has(id)) === false;
        });
        const preview = item.url && (item.type === "image" || item.poster) ? document.createElement("img") : document.createElement("span");
        preview.className = "media-overview-preview";
        if (preview instanceof HTMLImageElement) {
            preview.src = item.type === "image" ? item.url : item.poster;
            preview.alt = item.title || context.reference || "";
            preview.loading = "lazy";
            preview.decoding = "async";
            preview.addEventListener("error", () => {
                const fallback = document.createElement("span");
                fallback.className = "media-overview-preview";
                fallback.textContent = item.type === "video" ? uiText("videoNoPoster", "Vídeo sem miniatura") : uiText("unavailable", "Indisponível");
                preview.replaceWith(fallback);
            }, { once: true });
        }
        else preview.textContent = item.type === "video" ? uiText("videoNoPoster", "Vídeo sem miniatura") : uiText("unavailable", "Indisponível");
        const copy = document.createElement("span");
        copy.className = "media-overview-copy";
        if (context.section || context.partLabel || context.book) {
            const contextLine = document.createElement("small");
            contextLine.className = "media-overview-context";
            contextLine.dataset.section = sectionKey;
            const contextValues = new Set();
            for (const [className, value] of [["media-overview-section", context.section], ["media-overview-part", context.partLabel], ["media-overview-book", context.book]]) {
                const text = String(value || "").trim();
                if (!text || contextValues.has(text)) continue;
                contextValues.add(text);
                const piece = document.createElement("span");
                piece.className = className;
                piece.textContent = text;
                contextLine.append(piece);
            }
            copy.append(contextLine);
        }
        const title = document.createElement("strong");
        title.className = "media-overview-title";
        title.textContent = item.title || uiText("untitled", "Sem título");
        const detail = document.createElement("small");
        detail.className = "media-overview-detail";
        detail.textContent = item.warning || `${item.type === "image" ? uiText("image", "Imagem") : uiText("video", "Vídeo")} · ${item.source || uiText("official", "Oficial")}`;
        copy.append(title);
        if (context.reference && context.reference !== item.title) {
            const reference = document.createElement("small");
            reference.className = "media-overview-reference";
            reference.textContent = `(${context.reference})`;
            copy.append(reference);
        }
        copy.append(detail);
        const expanded = !mediaOverviewDeleteMode && String(mediaOverviewExpandedId) === String(item.id) && !collapsed;
        const detailsId = `media-overview-details-${mediaControlToken(item.id)}`;
        const trigger = document.createElement("button");
        trigger.type = "button";
        trigger.className = "media-overview-card-trigger";
        trigger.id = `media-overview-trigger-${mediaControlToken(item.id)}`;
        trigger.dataset.mediaCardTrigger = "true";
        trigger.setAttribute("aria-expanded", String(expanded));
        trigger.setAttribute("aria-controls", detailsId);
        trigger.setAttribute("aria-label", `${uiText("expandMediaDetails", "View details")}: ${item.title || uiText("untitled", "Untitled")}`);
        if (mediaOverviewDeleteMode) trigger.tabIndex = -1;
        trigger.append(preview, copy);
        trigger.addEventListener("click", event => {
            event.stopPropagation();
            toggleOverviewCard(item.id);
        });
        trigger.addEventListener("dblclick", event => {
            event.stopPropagation();
            if (!mediaOverviewDeleteMode && item.available !== false && item.url) void videoAction("play", item);
        });
        const details = document.createElement("div");
        details.className = "media-overview-details";
        details.id = detailsId;
        details.hidden = !expanded;
        details.setAttribute("role", "region");
        details.setAttribute("aria-labelledby", trigger.id);
        appendOverviewDetail(details, uiText("mediaDetails", "Media details"), item.description || item.title);
        appendOverviewDetail(details, uiText("mediaAvailability", "Availability"), item.available === false
            ? uiText("unavailable", "Unavailable")
            : item.warning || uiText("available", "Available"));
        appendOverviewDetail(details, uiText("mediaTypeLabel", "Type"), item.type === "image" ? uiText("image", "Image") : uiText("video", "Video"));
        appendOverviewDetail(details, uiText("mediaPublication", "Publication"), context.book || item.publicationTitle);
        appendOverviewDetail(details, uiText("mediaReference", "Reference"), context.reference);
        appendOverviewDetail(details, uiText("mediaOrigin", "Origin"), item.sourceUrl || item.canonicalUrl || item.url);
        row.classList.toggle("is-expanded", expanded);
        const active = isMediaItemActive(item);
        const actions = document.createElement("span");
        actions.className = "media-overview-actions";
        if (!mediaOverviewDeleteMode) {
            const show = document.createElement("button");
            show.type = "button";
            show.className = "button button-modal-save media-overview-show";
            show.classList.toggle("is-active", active);
            show.setAttribute("aria-pressed", String(active));
            show.textContent = active ? uiText("onAirClickHide", "No ar · clique para ocultar") : uiText("showOnObs", "Exibir no OBS");
            show.disabled = item.available === false || !item.url;
            show.addEventListener("click", async event => {
                event.stopPropagation();
                await videoAction(active ? "stop" : "play", item);
                renderMediaOverview();
            });
            actions.append(show);
            if (item.type === "image") {
                const titleToggle = document.createElement("button");
                titleToggle.type = "button";
                titleToggle.className = "button button-secondary media-overview-title-toggle";
                const titleActive = isActiveImage(item) && state?.overlay?.video?.showTitle === true;
                titleToggle.setAttribute("aria-pressed", String(titleActive));
                titleToggle.textContent = titleActive ? uiText("imageTitleOn", "Título visível") : uiText("imageTitleOff", "Título oculto");
                titleToggle.title = uiText("toggleImageTitle", "Mostrar ou ocultar o título da imagem");
                titleToggle.disabled = !isActiveImage(item);
                titleToggle.addEventListener("click", async event => {
                    event.stopPropagation();
                    titleToggle.disabled = true;
                    titleToggle.setAttribute("aria-busy", "true");
                    try {
                        await setActiveImageTitle(!titleActive, item);
                    }
                    finally {
                        titleToggle.removeAttribute("aria-busy");
                        renderMediaOverview();
                    }
                });
                actions.append(titleToggle);
            }
        }
        row.append(check, trigger, details);
        if (actions.childElementCount) row.append(actions);
        groupItems.append(row);
    }
    list.replaceChildren(fragment);
    mediaOverviewRenderSignature = renderSignature;
    window.PanelMotion?.revealList(list);
}

async function openMediaOverview(deleteMode = false, source = document.activeElement) {
    if (deleteMode) {
        mediaOverviewViewBeforeDelete = mediaOverviewViewMode;
        mediaOverviewViewMode = "list";
    }
    else mediaOverviewViewMode = readMediaViewMode();
    mediaOverviewDeleteMode = deleteMode;
    mediaOverviewPage = 0;
    mediaOverviewSelectedIds = new Set();
    mediaOverviewExpandedId = null;
    mediaOverviewRenderSignature = "";
    try {
        const result = await request("/api/media", { method: "POST", body: JSON.stringify({ action: "reconcile" }) });
        renderState(result.state);
    } catch (error) { notify(error, "error"); }
    if (!deleteMode) {
        const activeId = String(state?.overlay?.video?.sourceId || "");
        const activeIndex = activeId ? availableMedia().findIndex(item => String(item?.id || "") === activeId) : -1;
        mediaOverviewPage = activeIndex >= 0 ? Math.floor(activeIndex / mediaOverviewPageSize) : 0;
    }
    renderMediaOverview();
    showDialog(mediaElements.mediaOverviewDialog, source);
}

function openMediaEditor(item = null, source = document.activeElement) {
    resetMediaEditorSession();
    editingMedia = item;
    document.getElementById("mediaDialogTitle").textContent = item ? uiText("mediaEditor", "Editar mídia") : uiText("addMedia", "Adicionar mídia");
    for (const [field, key] of [["mediaTitle","title"],["mediaUrl","url"],["mediaPoster","poster"]]) mediaElements[field].value = item?.[key] || "";
    mediaElements.mediaType.value = item?.type || "video";
    mediaElements.playlistFileInput.value = "";
    mediaElements.mediaImportPath.value = "";
    document.getElementById("videoFileInput").value = "";
    mediaElements.mediaUploadProgress.hidden = true;
    mediaElements.mediaUploadStatus.textContent = "";
    updateMediaEntryMode();
    updateMediaEditorPreview();
    showDialog(mediaElements.mediaDialog, source);
}
function updateMediaEntryMode() {
    const playlist = mediaElements.mediaType.value === "playlist";
    const restore = mediaElements.mediaType.value === "restore";
    document.getElementById("mediaTitleField").hidden = playlist || restore;
    mediaElements.mediaCommonFields.hidden = playlist || restore;
    mediaElements.mediaPlaylistFields.hidden = !playlist;
    mediaElements.mediaRestoreFields.hidden = !restore;
    mediaElements.mediaSave.hidden = playlist || restore;
    mediaElements.mediaTitle.required = !playlist && !restore;
    if (restore) renderMediaRestoreList();
    if (playlist || restore) {
        mediaElements.mediaEditorPreview.pause();
        mediaElements.mediaEditorPreview.hidden = true;
        mediaElements.mediaEditorImagePreview.hidden = true;
    }
}
function renderMediaRestoreList() {
    const unavailable = availableMedia({ includeUnavailable: true }).filter(item => item.official && item.available === false);
    mediaElements.mediaRestoreList.replaceChildren(...(unavailable.length ? unavailable : [{ empty: true }]).map(item => {
        if (item.empty) { const empty = document.createElement("p"); empty.className = "control-help"; empty.textContent = uiText("noOfficialMediaToRestore", "Não há mídia oficial indisponível para recuperar."); return empty; }
        const row = document.createElement("div"); row.className = "media-restore-item";
        const copy = document.createElement("span"); copy.textContent = item.title || uiText("untitled", "Sem título");
        const button = document.createElement("button"); button.type = "button"; button.className = "button button-modal-save"; button.textContent = uiText("restore", "Recuperar");
        button.addEventListener("click", async () => {
            button.disabled = true;
            try { const result = await request("/api/media", { method: "POST", body: JSON.stringify({ action: "restoreOfficial", sourceId: item.sourceId }) }); renderState(result.state); renderMediaRestoreList(); notifyKey("mediaRestored", "Mídia oficial recuperada."); }
            catch (error) { notify(error, "error"); }
            finally { button.disabled = false; }
        });
        row.append(copy, button); return row;
    }));
}
function updateMediaEditorPreview() {
    const video = mediaElements.mediaEditorPreview;
    const image = mediaElements.mediaEditorImagePreview;
    if (mediaElements.mediaType.value === "playlist" || mediaElements.mediaType.value === "restore") return;
    const url = mediaElements.mediaUrl.value.trim();
    const isImage = mediaElements.mediaType.value === "image";
    const direct = !isImage && /^\/cache\/|^https?:\/\/.+\.(mp4|m4v|webm|ogv|ogg)(\?|$)/i.test(url);
    video.muted = true;
    video.hidden = isImage || !direct;
    image.hidden = !isImage || !url;
    if (isImage && url && image.getAttribute("src") !== url) image.src = url;
    if (!url) image.removeAttribute("src");
    if (!isImage) image.removeAttribute("src");
    if (direct && video.getAttribute("src") !== url) video.src = url;
    if (!direct) { video.pause(); video.removeAttribute("src"); video.load(); }
    video.poster = mediaElements.mediaPoster.value.trim();
}
function resetMediaEditorSession() {
    mediaEditorSession += 1;
    clearTimeout(mediaPreviewTimer);
    const upload = mediaUploadRequest;
    mediaUploadRequest = null;
    upload?.abort();
    setFormBusy(mediaElements.mediaForm, false);
    setFormFeedback(mediaElements.mediaForm);
    mediaElements.mediaEditorPreview.pause();
    mediaElements.mediaEditorPreview.removeAttribute("src");
    mediaElements.mediaEditorPreview.removeAttribute("poster");
    mediaElements.mediaEditorPreview.load();
    mediaElements.mediaEditorImagePreview.removeAttribute("src");
}
function closeMediaEditor() {
    resetMediaEditorSession();
    closeDialog(mediaElements.mediaDialog);
}
async function playSelectedMedia() {
    const item = selectedMedia();
    if (!item) { notifyKey("selectMedia", "Selecione uma mídia.", "error"); renderActionState(); return; }
    await videoAction("play", item);
}
async function changeMedia(offset) {
    const items = availableMedia();
    if (!items.length) return;
    const index = items.findIndex(item => item.id === mediaElements.mediaSource.value);
    mediaElements.mediaSource.value = items[(index + offset + items.length) % items.length].id;
    renderMediaSource();
    if (state?.overlay?.video?.url) await playSelectedMedia();
}

document.getElementById("mediaAdd").addEventListener("click", event => openMediaEditor(null, event.currentTarget));
mediaElements.mediaEdit.addEventListener("click", event => openMediaEditor(selectedMedia(), event.currentTarget));
document.getElementById("mediaDialogClose").addEventListener("click", closeMediaEditor);
document.getElementById("mediaDialogCancel").addEventListener("click", closeMediaEditor);
mediaElements.mediaDialog.addEventListener("click", event => {
    if (event.target !== mediaElements.mediaDialog) return;
    const r = mediaElements.mediaDialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) closeMediaEditor();
});
mediaElements.mediaDialog.addEventListener("close", () => {
    if (!mediaElements.mediaDialog.open) resetMediaEditorSession();
});
mediaElements.mediaForm.addEventListener("input", () => {
    clearTimeout(mediaPreviewTimer); mediaPreviewTimer = setTimeout(updateMediaEditorPreview, 500);
});
mediaElements.mediaType.addEventListener("change", () => {
    resetMediaEditorSession();
    mediaElements.mediaUploadProgress.hidden = true;
    mediaElements.mediaUploadStatus.textContent = "";
    updateMediaEntryMode(); updateMediaEditorPreview();
});
mediaElements.mediaForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (!["image", "video"].includes(mediaElements.mediaType.value) || mediaElements.mediaForm.getAttribute("aria-busy") === "true") return;
    if (!mediaElements.mediaUrl.value.trim()) {
        setFormFeedback(mediaElements.mediaForm, uiText("mediaSourceRequired", "Escolha um arquivo ou informe o link da mídia."));
        mediaElements.mediaUrl.focus();
        return;
    }
    const session = mediaEditorSession;
    const edited = editingMedia;
    const wasActive = edited && isSelectedMediaActive() && selectedMedia()?.id === edited.id;
    setFormFeedback(mediaElements.mediaForm);
    setFormBusy(mediaElements.mediaForm, true);
    try {
        const payload = await request("/api/media", {method:"POST", body:JSON.stringify({
            action:"save", id: edited?.official ? "" : edited?.id,
            sourceId: edited?.sourceId || "", source: edited?.source || "manual", type: mediaElements.mediaType.value,
            sortOrder: edited?.sortOrder, title:mediaElements.mediaTitle.value.trim(),
            url:mediaElements.mediaUrl.value.trim(), poster:mediaElements.mediaPoster.value.trim()
        })});
        if (session !== mediaEditorSession || !mediaElements.mediaDialog.open) return;
        if (!isStateObject(payload?.state) || !Array.isArray(payload.state.mediaItems)) throw new Error(uiText("invalidServerResponse", "Resposta inválida do servidor."));
        const items = payload.state.mediaItems;
        const saved = items.find(item => item.id === edited?.id) || items[items.length - 1];
        if (!saved?.id) throw new Error(uiText("invalidServerResponse", "Resposta inválida do servidor."));
        renderState(payload.state);
        mediaElements.mediaSource.value = saved.id;
        renderMediaSource();
        if (wasActive) await playSelectedMedia();
        if (session !== mediaEditorSession) return;
        closeMediaEditor();
    notifyKey("mediaSaved", "Mídia salva.");
    } catch(error) {
        if (session === mediaEditorSession) { setFormFeedback(mediaElements.mediaForm, friendlyError(error)); notify(error,"error"); }
    }
    finally { if (session === mediaEditorSession) setFormBusy(mediaElements.mediaForm, false); }
});
mediaElements.mediaDelete.addEventListener("click", event => openMediaOverview(true, event.currentTarget));
mediaElements.mediaOverview.addEventListener("click", event => openMediaOverview(false, event.currentTarget));
mediaElements.mediaOverviewListView?.addEventListener("click", () => {
    if (mediaOverviewDeleteMode || mediaOverviewViewMode === "list") return;
    mediaOverviewViewMode = "list";
    writeMediaViewMode(mediaOverviewViewMode);
    mediaOverviewExpandedId = null;
    mediaOverviewRenderSignature = "";
    renderMediaOverview();
});
mediaElements.mediaOverviewGridView?.addEventListener("click", () => {
    if (mediaOverviewDeleteMode || mediaOverviewViewMode === "grid") return;
    mediaOverviewViewMode = "grid";
    writeMediaViewMode(mediaOverviewViewMode);
    mediaOverviewExpandedId = null;
    mediaOverviewRenderSignature = "";
    renderMediaOverview();
});
document.getElementById("mediaOverviewClose").addEventListener("click", () => closeDialog(mediaElements.mediaOverviewDialog));
mediaElements.mediaOverviewCancel.addEventListener("click", () => {
    mediaOverviewDeleteMode = false;
    mediaOverviewViewMode = mediaOverviewViewBeforeDelete;
    mediaOverviewSelectedIds.clear();
    mediaOverviewExpandedId = null;
    mediaOverviewRenderSignature = "";
    closeDialog(mediaElements.mediaOverviewDialog);
});
mediaElements.mediaOverviewDialog.addEventListener("click", event => {
    if (event.target === mediaElements.mediaOverviewDialog) closeDialog(mediaElements.mediaOverviewDialog);
});
mediaElements.mediaOverviewDialog.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !mediaOverviewExpandedId) return;
    event.preventDefault();
    setOverviewCardExpanded(overviewCardById(mediaOverviewExpandedId), false);
    mediaOverviewExpandedId = null;
});
mediaElements.mediaOverviewDialog.addEventListener("cancel", event => {
    if (!mediaOverviewExpandedId) return;
    event.preventDefault();
    setOverviewCardExpanded(overviewCardById(mediaOverviewExpandedId), false);
    mediaOverviewExpandedId = null;
});
mediaElements.mediaOverviewRefresh.addEventListener("click", async () => {
    try {
        const result = await request("/api/media", { method: "POST", body: JSON.stringify({ action: "reconcile" }) });
        renderState(result.state); renderMediaOverview();
    } catch (error) { notify(error, "error"); }
});
mediaElements.mediaOverviewSelectDelete.addEventListener("click", () => {
    mediaOverviewViewBeforeDelete = mediaOverviewViewMode;
    mediaOverviewViewMode = "list";
    mediaOverviewDeleteMode = true;
    mediaOverviewExpandedId = null;
    mediaOverviewSelectedIds.clear();
    mediaOverviewRenderSignature = "";
    renderMediaOverview();
});
mediaElements.mediaOverviewDeleteCancel.addEventListener("click", () => {
    mediaOverviewDeleteMode = false;
    mediaOverviewViewMode = mediaOverviewViewBeforeDelete;
    mediaOverviewSelectedIds.clear();
    mediaOverviewExpandedId = null;
    mediaOverviewRenderSignature = "";
    renderMediaOverview();
});
mediaElements.mediaOverviewPrevious.addEventListener("click", () => { mediaOverviewPage = Math.max(0, mediaOverviewPage - 1); mediaOverviewExpandedId = null; mediaOverviewRenderSignature = ""; renderMediaOverview(); });
mediaElements.mediaOverviewNext.addEventListener("click", () => { mediaOverviewPage += 1; mediaOverviewExpandedId = null; mediaOverviewRenderSignature = ""; renderMediaOverview(); });
mediaElements.mediaOverviewForm.addEventListener("submit", async event => {
    event.preventDefault();
    const removableIds = new Set(availableMedia().filter(item => !item.official && item.available !== false && item.url).map(item => item.id));
    const ids = [...mediaOverviewSelectedIds].filter(id => removableIds.has(id));
    if (!ids.length) return notifyKey("selectMediaToDelete", "Selecione pelo menos uma mídia externa.", "error");
    pendingMediaDeleteIds = ids;
    mediaElements.mediaDeleteConfirmSummary.textContent = uiTextFormat("mediaDeleteConfirmSummary", `Excluir ${ids.length} mídia(s) externa(s)?`, { count: ids.length });
    showDialog(mediaElements.mediaDeleteConfirm);
});
mediaElements.mediaDeleteConfirmCancel.addEventListener("click", () => { pendingMediaDeleteIds = []; closeDialog(mediaElements.mediaDeleteConfirm); });
mediaElements.mediaDeleteConfirmClose.addEventListener("click", () => { pendingMediaDeleteIds = []; closeDialog(mediaElements.mediaDeleteConfirm); });
mediaElements.mediaDeleteConfirm.addEventListener("click", event => { if (event.target === mediaElements.mediaDeleteConfirm) closeDialog(mediaElements.mediaDeleteConfirm); });
mediaElements.mediaDeleteConfirmForm.addEventListener("submit", async event => {
    event.preventDefault();
    const ids = pendingMediaDeleteIds;
    if (!ids.length) return closeDialog(mediaElements.mediaDeleteConfirm);
    mediaElements.mediaOverviewDelete.disabled = true;
    try {
        const result = await request("/api/media", { method: "POST", body: JSON.stringify({ action: "deleteMany", ids }) });
        renderState(result.state); renderMediaOverview();
        notifyKey("mediaRemovedMany", `${ids.length} mídia(s) removida(s).`, "info", { count: ids.length });
        pendingMediaDeleteIds = [];
        mediaOverviewSelectedIds.clear();
        mediaOverviewPage = 0;
        closeDialog(mediaElements.mediaDeleteConfirm);
    } catch (error) { notify(error, "error"); }
    finally { mediaElements.mediaOverviewDelete.disabled = false; }
});
mediaElements.mediaPrevious.addEventListener("click", () => changeMedia(-1));
mediaElements.mediaNext.addEventListener("click", () => changeMedia(1));
mediaElements.mediaSource.addEventListener("change", () => {
    mediaSelectionNeedsPlay = true;
    renderMediaSource();
    if (state?.overlay?.video?.url) {
        // Selection changes already replace the active output. Do not leave
        // the click guard armed after that automatic replacement.
        mediaSelectionNeedsPlay = false;
        void playSelectedMedia();
    }
});
mediaElements.mediaPlayBtn.addEventListener("click", () => {
    // A selection change may already be replacing the active item. Do not let
    // the click that follows it cancel that replacement with an old stop.
    if (mediaSelectionNeedsPlay) {
        mediaSelectionNeedsPlay = false;
        if (!isSelectedMediaActive()) void playSelectedMedia();
        return;
    }
    void (isSelectedMediaActive() ? videoAction("stop") : playSelectedMedia());
});
mediaElements.mediaTitleToggle?.addEventListener("change", event => {
    const toggle = event.currentTarget;
    const visible = toggle.checked;
    toggle.disabled = true;
    toggle.setAttribute("aria-busy", "true");
    void setActiveImageTitle(visible).finally(() => {
        toggle.removeAttribute("aria-busy");
        renderMediaSource();
    });
});
mediaElements.mediaPreviewToggle?.addEventListener("click", toggleMediaPreviewDetails);
elements.mediaVisibilityToggle.addEventListener("change", () => elements.mediaVisibilityToggle.checked ? playSelectedMedia() : videoAction("stop"));

window.PanelI18n?.onChange(() => {
    renderMediaSource();
    if (mediaElements.mediaOverviewDialog?.open) renderMediaOverview();
});

document.getElementById("videoFileInput").addEventListener("change", event => {
    const file = event.target.files?.[0];
    if (!file) return;
    resetMediaEditorSession();
    const session = mediaEditorSession;
    setFormBusy(mediaElements.mediaForm, true);
    mediaElements.mediaSave.textContent = uiText("uploadingFile", "Enviando arquivo...");
    mediaElements.mediaUploadProgress.hidden = false;
    mediaElements.mediaUploadProgress.value = 0;
    const xhr = new XMLHttpRequest();
    mediaUploadRequest = xhr;
    const isCurrent = () => session === mediaEditorSession && mediaUploadRequest === xhr;
    const fail = message => {
        if (!isCurrent()) return;
        mediaElements.mediaUploadStatus.textContent = message;
        setFormFeedback(mediaElements.mediaForm, message);
    };
    xhr.open("POST","/api/media/upload");
    xhr.timeout = 120000;
    xhr.setRequestHeader("Content-Type","application/octet-stream");
    xhr.setRequestHeader("X-Filename",encodeURIComponent(file.name));
    xhr.upload.onprogress = progress => {
        if (!isCurrent()) return;
        if (progress.lengthComputable) {
            const percent = Math.round(progress.loaded / progress.total * 100);
            mediaElements.mediaUploadProgress.value = percent;
            mediaElements.mediaUploadStatus.textContent = percent < 100
                ? uiTextFormat("uploadFile", `Enviando arquivo: ${percent}%`, { percent })
                : uiText("finishingUpload", "Concluindo gravação...");
        }
    };
    xhr.onload = () => {
        if (!isCurrent()) return;
        try {
            const result = JSON.parse(xhr.responseText);
            if(xhr.status < 200 || xhr.status >= 300 || !result.ok || !/^\/cache\//.test(result.url || "") || !["image", "video"].includes(result.type)) throw Error(result.error || uiText("uploadFailed", "Falha no envio."));
            mediaElements.mediaUrl.value = result.url;
            mediaElements.mediaType.value = result.type || mediaElements.mediaType.value;
            if(!mediaElements.mediaTitle.value) mediaElements.mediaTitle.value = file.name.replace(/\.[^.]+$/,"");
            mediaElements.mediaUploadStatus.textContent = uiText("fileReady", "Arquivo pronto. Salve a mídia para incluí-la no painel.");
            updateMediaEditorPreview();
        } catch(error) { fail(friendlyError(error)); }
    };
    xhr.onerror = () => fail(uiText("connectionInterrupted", "Conexão interrompida. Tente novamente."));
    xhr.ontimeout = () => fail(uiText("uploadTimedOut", "O envio demorou demais. Tente novamente ou escolha um arquivo menor."));
    xhr.onabort = () => fail(uiText("uploadCancelled", "Envio cancelado. Você pode tentar novamente."));
    xhr.onloadend = () => {
        if (!isCurrent()) return;
        mediaUploadRequest = null;
        mediaElements.mediaUploadProgress.hidden = true;
        setFormBusy(mediaElements.mediaForm, false);
    };
    try { xhr.send(file); }
    catch (error) { fail(friendlyError(error)); xhr.onloadend(); }
});

function showPlaylistReview(result) {
    closeMediaEditor();
    playlistReviewItems = result.items || [];
    playlistReviewToken = result.token || "";
    const list = document.getElementById("playlistReviewList");
    const usable = playlistReviewItems.filter(item => item.available);
    const schemaNote = result.schemaWarning ? ` ${result.schemaWarning}` : "";
    document.getElementById("playlistReviewSummary").textContent = `${uiTextFormat("playlistSummary", "{count} mídia(s) disponível(is). Itens sem arquivo reproduzível ficam visíveis para conferência e não serão adicionados.", { count: usable.length })}${schemaNote}`;
    list.replaceChildren(...playlistReviewItems.map((item, index) => {
        const row = document.createElement("label");
        row.className = "playlist-review-item";
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.id = `playlist-review-item-${index}`;
        checkbox.name = "playlistItems";
        checkbox.value = String(index);
        checkbox.checked = Boolean(item.available);
        checkbox.disabled = !item.available;
        const previewSource = item.type === "image" ? item.url : item.poster;
        const preview = previewSource ? document.createElement("img") : document.createElement("span");
        preview.className = "playlist-review-preview";
        if (preview instanceof HTMLImageElement) { preview.src = previewSource; preview.alt = item.type === "video" ? uiText("videoPoster", "Poster do vídeo") : ""; preview.loading = "lazy"; }
        else preview.textContent = item.type === "video" ? uiText("playlistVideo", "VÍDEO") : uiText("warning", "AVISO");
        const copy = document.createElement("span");
        copy.className = "playlist-review-copy";
        const title = document.createElement("strong"); title.textContent = item.title || uiText("untitled", "Sem título");
        const detail = document.createElement("small");
        detail.textContent = item.available
            ? `${item.type === "image" ? uiText("image", "Imagem") : uiText("video", "Vídeo")} · ${item.source}${item.type === "video" && !item.poster ? ` · ${uiText("posterUnavailable", "sem poster")}` : ""}`
            : item.warning || uiText("unavailable", "Indisponível");
        copy.append(title, detail);
        row.append(checkbox, preview, copy);
        return row;
    }));
    showDialog(document.getElementById("playlistReviewDialog"));
}

async function importPlaylistFile(file) {
    if (!file) return notifyKey("choosePlaylistFile", "Escolha um arquivo .jwlplaylist.", "error");
    const button = document.getElementById("mediaImportFileBtn");
    button.disabled = true;
    try {
        const response = await fetch("/api/import-playlist/upload", { method: "POST", headers: { "Content-Type": "application/octet-stream", "X-Filename": encodeURIComponent(file.name) }, body: file });
        const result = await response.json();
        if (!response.ok || !result.ok) throw Error(result.error || "Não foi possível ler a playlist.");
        showPlaylistReview(result);
    } catch (error) { notify(error, "error"); }
    finally { button.disabled = false; }
}

document.getElementById("mediaImportFileBtn").addEventListener("click", () => importPlaylistFile(document.getElementById("playlistFileInput").files?.[0]));
document.getElementById("playlistReviewClose").addEventListener("click", () => closeDialog(document.getElementById("playlistReviewDialog")));
document.getElementById("playlistReviewCancel").addEventListener("click", () => closeDialog(document.getElementById("playlistReviewDialog")));
document.getElementById("playlistReviewDialog").addEventListener("click", event => {
    if (event.target === document.getElementById("playlistReviewDialog")) closeDialog(event.target);
});
document.getElementById("playlistReviewForm").addEventListener("submit", async event => {
    event.preventDefault();
    const selected = [...document.querySelectorAll("#playlistReviewList input:checked")].map(input => playlistReviewItems[Number(input.value)]).filter(Boolean);
    if (!selected.length) return notifyKey("selectAvailableMedia", "Selecione pelo menos uma mídia disponível.", "error");
    const save = document.getElementById("playlistReviewSave"); save.disabled = true;
    try {
        if (!playlistReviewToken) throw Error(uiText("playlistExpired", "A revisão da playlist expirou. Importe o arquivo novamente."));
        const payload = await request("/api/import-playlist/commit", { method: "POST", body: JSON.stringify({ token: playlistReviewToken, itemIds: selected.map(item => item.id) }) });
        renderState(payload.state);
        playlistReviewToken = "";
        closeDialog(document.getElementById("playlistReviewDialog"));
        notifyKey("mediaAdded", `${selected.length} mídia(s) adicionada(s) à biblioteca.`, "info", { count: selected.length });
    } catch (error) { notify(error, "error"); }
    finally { save.disabled = false; }
});

document.getElementById("mediaImportBtn").addEventListener("click", () => {
    notifyKey("usePlaylistFileUpload", "No servidor Rust, selecione o arquivo .jwlplaylist pelo botão de envio. Caminhos locais digitados não são enviados ao servidor.", "info");
});
