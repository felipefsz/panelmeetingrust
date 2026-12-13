(function (window, document) {
    "use strict";

    const observers = new WeakMap();

    function fit(root) {
        const frame = root?.querySelector("[data-cover-frame]");
        const layout = frame?.querySelector(":scope > .cover-layout");
        if (!frame || !layout) return;
        const width = frame.clientWidth;
        const height = frame.clientHeight;
        if (!width || !height) return;
        const scale = Math.min(width / 1920, height / 1080);
        layout.style.setProperty("--cover-scale", String(Math.max(0.01, scale)));
    }

    function observe(root) {
        if (!root || observers.has(root)) return;
        const frame = root.querySelector("[data-cover-frame]");
        if (!frame || typeof ResizeObserver !== "function") return;
        const observer = new ResizeObserver(() => fit(root));
        observer.observe(frame);
        observers.set(root, observer);
    }

    function setText(root, selector, value) {
        const element = root?.querySelector(selector);
        if (element) element.textContent = String(value || "");
    }

    const FAILURE_TTL_MS = 30000;
    const failures = new Map();
    const bindings = new WeakMap();

    function recentlyFailed(source) {
        const failedAt = failures.get(source);
        if (failedAt === undefined) return false;
        if (Date.now() - failedAt < FAILURE_TTL_MS) return true;
        failures.delete(source);
        return false;
    }

    // Ordered, de-duplicated list of images that can stand in for the cover:
    // the publication cover first, then the Watchtower article images.
    function coverCandidates(meeting) {
        const watchtower = meeting?.watchtower || {};
        const raw = [
            meeting?.publication?.coverPath,
            watchtower.imagePath,
            ...(Array.isArray(watchtower.images) ? watchtower.images.map((item) => item?.path) : [])
        ];
        return [...new Set(raw.map((value) => String(value || "").trim()).filter(Boolean))];
    }

    function showFirstUsable(image) {
        const binding = bindings.get(image);
        const next = binding?.candidates.find((candidate) => !recentlyFailed(candidate));
        if (!next) {
            image.removeAttribute("src");
            image.hidden = true;
            return;
        }
        image.hidden = false;
        if (image.getAttribute("src") !== next) image.setAttribute("src", next);
    }

    function bindImage(image) {
        if (bindings.has(image)) return bindings.get(image);
        const binding = { candidates: [] };
        bindings.set(image, binding);
        image.addEventListener("error", () => {
            const failed = image.getAttribute("src");
            if (failed) failures.set(failed, Date.now());
            showFirstUsable(image);
        });
        return binding;
    }

    function render(root, meeting, labels = {}) {
        if (!root || !meeting) return;
        observe(root);
        const weekend = meeting.type === "weekend";
        setText(root, "[data-cover-label]", weekend ? labels.weekendLabel : labels.midweekLabel);
        setText(root, "[data-cover-reading-label]", weekend ? labels.studyText : labels.bibleReading);
        setText(root, "[data-cover-date]", meeting.dateRange);
        setText(root, "[data-cover-scripture]", meeting.bibleReading);
        setText(root, "[data-cover-publication]", meeting.publication?.period || labels.meetingWorkbook);

        const image = root.querySelector("[data-cover-image]");
        if (image) {
            const binding = bindImage(image);
            binding.candidates = coverCandidates(meeting);
            image.alt = weekend ? "Capa da reunião do fim de semana" : "Capa da apostila da reunião";
            showFirstUsable(image);
        }
        fit(root);
        window.requestAnimationFrame?.(() => fit(root));
    }

    window.MeetingCoverRenderer = Object.freeze({ render });
}(window, document));
