/*
 * UI kit: popover and menu primitives adapted from the Astryx design system (Meta, MIT license).
 * Astryx is a React library; this is a small vanilla port of the behavior and the motion values:
 *   - the menu opens with a spring (response .32s, damping ratio .8) and closes faster;
 *   - the panel grows from the point of its trigger;
 *   - keyboard: arrows, Home/End, typeahead, Escape, Tab; focus returns to the trigger.
 */
(function () {
    "use strict";

    // ---- springs -> CSS linear() ------------------------------------------------------------
    // SwiftUI-style (response, dampingRatio) spring, sampled into a `linear()` easing so the
    // browser runs it on the compositor, exactly like the Astryx animator does.
    const SPRINGS = {
        menuOpen: { response: 0.32, damping: 0.8 },
        menuClose: { response: 0.35, damping: 0.85 },
        alert: { response: 0.28, damping: 1 },
        settle: { response: 0.4, damping: 1 }
    };
    const supportsLinear = (() => {
        try { return window.CSS?.supports?.("animation-timing-function", "linear(0, 1)") === true; } catch { return false; }
    })();
    const cache = new Map();

    function spring(name) {
        if (cache.has(name)) return cache.get(name);
        const { response, damping } = SPRINGS[name];
        const w0 = (2 * Math.PI) / response;
        const duration = Math.min(900, Math.max(160, (Math.log(1000) / (damping * w0)) * 1000));
        let easing = "cubic-bezier(.2, .9, .3, 1)";
        if (supportsLinear) {
            const wd = w0 * Math.sqrt(Math.max(0, 1 - damping * damping));
            const points = [];
            const samples = 36;
            for (let i = 0; i <= samples; i++) {
                const t = (i / samples) * (duration / 1000);
                const decay = Math.exp(-damping * w0 * t);
                const value = damping < 1
                    ? 1 - decay * (Math.cos(wd * t) + ((damping * w0) / wd) * Math.sin(wd * t))
                    : 1 - decay * (1 + w0 * t);
                points.push(i === samples ? 1 : Math.round(value * 1000) / 1000);
            }
            easing = `linear(${points.join(", ")})`;
        }
        const result = { easing, duration: Math.round(duration) };
        cache.set(name, result);
        return result;
    }

    function motionAllowed() {
        const body = document.body;
        if (body?.dataset.motion === "off") return false;
        if (body?.dataset.surface === "overlay") return true;
        return !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    }

    // ---- popover ----------------------------------------------------------------------------
    let openInstance = null;
    let uid = 0;

    class Popover {
        constructor(root, { menu = false } = {}) {
            this.root = root;
            this.menu = menu;
            this.trigger = root.querySelector("[data-ui-trigger]");
            this.panel = root.querySelector("[data-ui-panel]");
            if (!this.trigger || !this.panel) throw new Error("UIKit: popover needs [data-ui-trigger] and [data-ui-panel]");
            this.position = this.panel.dataset.uiPosition || "auto";
            this.panel.dataset.uiPosition = this.position;
            this.panel.classList.add("ui-popover-panel");
            this.panel.hidden = true;
            this.animation = null;
            this.typeahead = { text: "", timer: 0 };
            this.isOpen = false;
            if (!this.panel.id) this.panel.id = `ui-panel-${++uid}`;
            this.trigger.setAttribute("aria-haspopup", menu ? "menu" : "dialog");
            this.trigger.setAttribute("aria-expanded", "false");
            this.trigger.setAttribute("aria-controls", this.panel.id);
            if (menu) {
                this.panel.setAttribute("role", "menu");
                this.panel.classList.add("ui-menu");
                if (this.trigger.id) this.panel.setAttribute("aria-labelledby", this.trigger.id);
            }
            else {
                this.panel.setAttribute("role", "dialog");
                if (!this.panel.hasAttribute("aria-label") && !this.panel.hasAttribute("aria-labelledby")) {
                    this.panel.setAttribute("aria-label", this.trigger.getAttribute("aria-label") || this.trigger.textContent.trim());
                }
            }
            this.trigger.addEventListener("click", (event) => { event.preventDefault(); this.toggle({ viaKeyboard: event.detail === 0 }); });
            this.trigger.addEventListener("keydown", (event) => {
                if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); this.open({ focus: event.key === "ArrowUp" ? "last" : "first" }); }
            });
            this.panel.addEventListener("keydown", (event) => this.onPanelKey(event));
            if (menu) {
                this.panel.addEventListener("click", (event) => {
                    const item = event.target.closest?.('[role^="menuitem"]');
                    if (!item || item.getAttribute("aria-disabled") === "true") return;
                    if (item.getAttribute("role") === "menuitemcheckbox") item.setAttribute("aria-checked", String(item.getAttribute("aria-checked") !== "true"));
                    if (item.dataset.uiKeepOpen === undefined) this.close();
                });
            }
        }

        items() {
            return [...this.panel.querySelectorAll('[role^="menuitem"]:not([aria-disabled="true"])')];
        }

        toggle(options) { this.isOpen ? this.close() : this.open(options); }

        open({ focus, viaKeyboard = false } = {}) {
            if (this.isOpen) return;
            if (openInstance && openInstance !== this) openInstance.close({ restoreFocus: false });
            openInstance = this;
            this.isOpen = true;
            this.animation?.cancel();
            this.panel.hidden = false;
            this.root.toggleAttribute("open", true);
            this.trigger.setAttribute("aria-expanded", "true");
            this.place();
            this.animate(true);
            document.addEventListener("pointerdown", this.onOutside = (event) => { if (!this.root.contains(event.target)) this.close({ restoreFocus: false }); }, true);
            document.addEventListener("keydown", this.onEscape = (event) => {
                if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); this.close(); }
            }, true);
            window.addEventListener("resize", this.onResize = () => this.place());
            window.addEventListener("blur", this.onBlur = () => this.close({ restoreFocus: false }));
            const target = focus || (viaKeyboard ? "first" : "panel");
            if (this.menu) {
                const items = this.items();
                if (target === "last") items.at(-1)?.focus();
                else if (target === "first") items[0]?.focus();
                else { this.panel.tabIndex = -1; this.panel.focus({ preventScroll: true }); }
            }
            this.root.dispatchEvent(new CustomEvent("ui-popover-open", { bubbles: true }));
        }

        close({ restoreFocus = true } = {}) {
            if (!this.isOpen) return;
            this.isOpen = false;
            if (openInstance === this) openInstance = null;
            this.trigger.setAttribute("aria-expanded", "false");
            this.root.removeAttribute("open");
            document.removeEventListener("pointerdown", this.onOutside, true);
            document.removeEventListener("keydown", this.onEscape, true);
            window.removeEventListener("resize", this.onResize);
            window.removeEventListener("blur", this.onBlur);
            const hide = () => { if (!this.isOpen) this.panel.hidden = true; };
            const closing = this.animate(false);
            if (closing) closing.finished.then(hide, hide); else hide();
            if (restoreFocus) this.trigger.focus({ preventScroll: true });
            this.root.dispatchEvent(new CustomEvent("ui-popover-close", { bubbles: true }));
        }

        // Position fixed below/above the trigger, flipped and clamped to the viewport.
        place() {
            const trigger = this.trigger.getBoundingClientRect();
            if (this.position === "auto") {
                const panel = this.panel;
                panel.style.left = "0px"; panel.style.top = "0px";
                const size = panel.getBoundingClientRect();
                const gap = 6;
                const below = window.innerHeight - trigger.bottom - gap;
                const above = trigger.top - gap;
                const placeAbove = size.height > below && above > below;
                let left = this.panel.dataset.uiAlign === "end" ? trigger.right - size.width : trigger.left;
                left = Math.max(8, Math.min(left, window.innerWidth - size.width - 8));
                const top = placeAbove ? Math.max(8, trigger.top - size.height - gap) : trigger.bottom + gap;
                panel.style.left = `${Math.round(left)}px`;
                panel.style.top = `${Math.round(top)}px`;
                panel.style.maxHeight = `${Math.max(120, Math.min(520, placeAbove ? above : below) - 8)}px`;
                this.originFrom(trigger, left, top, size, placeAbove);
            }
            else {
                this.originFrom(trigger, this.panel.getBoundingClientRect().left, this.panel.getBoundingClientRect().top, this.panel.getBoundingClientRect(), false);
            }
        }

        // The panel grows out of the point of the trigger (Astryx "menu grow").
        originFrom(trigger, left, top, size, placeAbove) {
            const x = Math.max(0, Math.min(size.width, trigger.left + trigger.width / 2 - left));
            const y = placeAbove ? size.height : 0;
            this.panel.style.setProperty("--ui-origin-x", `${Math.round(x)}px`);
            this.panel.style.setProperty("--ui-origin-y", `${Math.round(this.position === "css" ? 0 : y)}px`);
        }

        animate(opening) {
            if (!motionAllowed() || !this.panel.animate) return null;
            const { easing, duration } = spring(opening ? "menuOpen" : "menuClose");
            this.animation?.cancel();
            this.animation = this.panel.animate(
                opening
                    ? [{ opacity: 0, transform: "scale(.4)" }, { opacity: 1, offset: .3 }, { opacity: 1, transform: "scale(1)" }]
                    : [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(.92)" }],
                opening ? { duration, easing } : { duration: Math.min(duration, 160), easing: "cubic-bezier(.4, 0, .2, 1)" }
            );
            return this.animation;
        }

        onPanelKey(event) {
            if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); this.close(); return; }
            if (event.key === "Tab") { this.close({ restoreFocus: false }); return; }
            if (!this.menu) return;
            const items = this.items();
            if (!items.length) return;
            const index = items.indexOf(document.activeElement);
            const move = (next) => { event.preventDefault(); items[(next + items.length) % items.length].focus(); };
            if (event.key === "ArrowDown") move(index + 1);
            else if (event.key === "ArrowUp") move(index < 0 ? items.length - 1 : index - 1);
            else if (event.key === "Home") move(0);
            else if (event.key === "End") move(items.length - 1);
            else if ((event.key === "Enter" || event.key === " ") && document.activeElement?.matches?.('[role^="menuitem"]')) {
                event.preventDefault(); document.activeElement.click();
            }
            else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
                window.clearTimeout(this.typeahead.timer);
                this.typeahead.text += event.key.toLowerCase();
                this.typeahead.timer = window.setTimeout(() => { this.typeahead.text = ""; }, 600);
                const start = index + (this.typeahead.text.length === 1 ? 1 : 0);
                const ordered = [...items.slice(start), ...items.slice(0, start)];
                ordered.find((item) => item.textContent.trim().toLowerCase().startsWith(this.typeahead.text))?.focus();
            }
        }
    }

    function init(root = document) {
        for (const element of root.querySelectorAll("[data-ui-popover], [data-ui-menu]")) {
            if (element._uiPopover) continue;
            element._uiPopover = new Popover(element, { menu: element.hasAttribute("data-ui-menu") });
        }
    }

    window.UIKit = { spring, motionAllowed, Popover, init };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => init());
    else init();
})();
