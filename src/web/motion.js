(function installPanelMotion(window, document) {
    "use strict";

    const motion = window.Motion;
    const tracked = new WeakMap();
    const cleanupTimers = new WeakMap();
    const targetTokens = new WeakMap();
    const dialogOrigins = new WeakMap();
    const POLICY = Object.freeze({
        easing: "cubic-bezier(0.22, 0.72, 0.28, 1)",
        exitEasing: "cubic-bezier(0.55, 0, 0.75, 0.25)",
        quick: 0.15,
        standard: 0.24,
        scene: 0.46,
        exit: 0.30,
        dialogExit: 0.18,
        lowerThirdExit: 0.22,
        mobileScale: 0.8,
        reducedScale: 0.55,
        maxStagger: 16
    });
    const ALLOWED_PROPERTIES = new Set(["opacity", "transform"]);

    if (document.body) {
        document.body.dataset.motionEngine = motion?.animate ? "motion" : "css";
    }

    function reducedPreference() {
        // The overlay is broadcast output rendered by OBS, which inherits the Windows
        // "animation effects" setting. The operator's explicit animation level
        // (data-motion) is the source of truth there; only the control panel honors the OS flag.
        if (document.body?.dataset.surface === "overlay") return false;
        return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    }

    function motionDisabled() {
        return document.body?.dataset.motion === "off" || reducedPreference();
    }

    function compactMotion() {
        return document.body?.dataset.motion === "reduced";
    }

    function mobileViewport() {
        return window.matchMedia?.("(max-width: 760px)").matches;
    }

    function canAnimate() {
        return Boolean(motion?.animate && !motionDisabled());
    }

    function scaledDuration(value) {
        const scale = compactMotion()
            ? POLICY.reducedScale
            : mobileViewport()
                ? POLICY.mobileScale
                : 1;
        return value * scale;
    }

    function activeTargets(target) {
        return target
            ? [target, ...(target.querySelectorAll?.('[data-motion-active="true"]') || [])]
            : [];
    }

    function invalidate(target) {
        if (!target) return 0;
        const timer = cleanupTimers.get(target);
        if (timer) window.clearTimeout(timer);
        cleanupTimers.delete(target);
        const token = (targetTokens.get(target) || 0) + 1;
        targetTokens.set(target, token);
        return token;
    }

    function clearVisualState(target) {
        if (!target?.style) return;
        target.style.removeProperty("opacity");
        target.style.removeProperty("transform");
    }

    function release(target, animation) {
        const animations = tracked.get(target);
        if (!animations) return;
        animations.delete(animation);
        if (!animations.size) {
            tracked.delete(target);
            delete target.dataset.motionActive;
        }
    }

    function track(target, animation) {
        const animations = tracked.get(target) || new Set();
        animations.add(animation);
        tracked.set(target, animations);
        target.dataset.motionActive = "true";
        animation.finished?.then?.(() => release(target, animation), () => release(target, animation));
    }

    function cancel(target) {
        for (const element of activeTargets(target)) {
            invalidate(element);
            const rendered = isRenderable(element);
            for (const animation of tracked.get(element) || []) {
                try {
                    // Motion.stop() commits the current frame. A closed dialog
                    // is no longer rendered, so cancel it without committing.
                    if (rendered) animation.stop?.();
                    else animation.cancel?.();
                }
                catch (_) {
                    animation.cancel?.();
                }
            }
            tracked.delete(element);
            delete element.dataset.motionActive;
            element.getAnimations?.().forEach((animation) => animation.cancel());
            clearVisualState(element);
        }
    }

    function motionKeyframes(keyframes) {
        const result = { ...keyframes };
        if (compactMotion() || reducedPreference()) delete result.transform;
        return result;
    }

    function validKeyframes(keyframes) {
        return Boolean(keyframes && typeof keyframes === "object"
            && Object.keys(keyframes).every((property) => ALLOWED_PROPERTIES.has(property)));
    }

    function isRenderable(target) {
        if (!target || target.hidden) return false;
        const style = window.getComputedStyle?.(target);
        return style?.display !== "none" && style?.visibility !== "hidden";
    }

    function animate(target, keyframes, options = {}) {
        const nativeFallback = options.fallback && !motionDisabled() && typeof target?.animate === "function";
        if (!validKeyframes(keyframes) || !isRenderable(target) || (!canAnimate() && !nativeFallback)) return false;
        cancel(target);
        try {
            const timing = {
                duration: scaledDuration(options.duration ?? POLICY.standard),
                delay: scaledDuration(options.delay ?? 0),
                easing: options.easing || POLICY.easing
            };
            const animation = canAnimate()
                ? motion.animate(target, motionKeyframes(keyframes), timing)
                : target.animate(motionKeyframes(keyframes), { ...timing, duration: timing.duration * 1000, delay: timing.delay * 1000 });
            track(target, animation);
            return true;
        }
        catch (_) {
            return false;
        }
    }

    function animateExit(target, keyframes, duration, options = {}) {
        if (!target || !canAnimate()) return 0;
        const animated = animate(target, keyframes, {
            duration,
            easing: options.easing || POLICY.exitEasing
        });
        if (!animated) return 0;
        const durationMs = Math.round(scaledDuration(duration) * 1000);
        const token = targetTokens.get(target) || 0;
        const timer = window.setTimeout(() => {
            if (targetTokens.get(target) !== token) return;
            cleanupTimers.delete(target);
            clearVisualState(target);
            options.cleanup?.();
        }, durationMs + 24);
        cleanupTimers.set(target, timer);
        return durationMs;
    }

    function dialogContent(dialog) {
        return dialog?.querySelector(":scope > form") || dialog?.firstElementChild || dialog;
    }

    function openDialog(dialog, source) {
        const content = dialogContent(dialog);
        cancel(content);
        clearVisualState(content);
        const start = source?.isConnected && !dialog.contains(source) ? source.getBoundingClientRect() : null;
        const end = content?.getBoundingClientRect();
        const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));
        const origin = start?.width && end?.width
            ? `translate(${clamp(start.x + start.width / 2 - end.x - end.width / 2, Math.min(72, end.width * 0.04))}px, ${clamp(start.y + start.height / 2 - end.y - end.height / 2, Math.min(52, end.height * 0.04))}px) scale(.92)`
            : "translateY(6px) scale(.98)";
        dialogOrigins.set(dialog, origin);
        return animate(content, {
            opacity: [0, 1],
            transform: [origin, "translate(0, 0) scale(1)"]
        }, { duration: POLICY.standard });
    }

    function closeDialog(dialog) {
        return animateExit(dialogContent(dialog), {
            opacity: [1, 0],
            transform: ["translate(0, 0) scale(1)", dialogOrigins.get(dialog) || "translateY(3px)"]
        }, POLICY.dialogExit);
    }

    function revealList(container) {
        if (!container || !canAnimate()) return false;
        const elements = Array.from(container.children)
            .filter((element) => !element.hidden)
            .slice(0, POLICY.maxStagger);
        if (!elements.length) return false;
        const animated = elements.map((element, index) => animate(element, {
            opacity: [0, 1],
            transform: ["translateY(4px)", "translateY(0)"]
        }, { duration: POLICY.standard, delay: Math.min(index * 0.02, 0.30) })).filter(Boolean);
        return animated.length > 0;
    }

    function mediaSelection(preview) {
        return animate(preview, {
            opacity: [0.72, 1],
            transform: ["translateY(5px)", "translateY(0)"]
        }, { duration: POLICY.standard });
    }

    function expandCard(target, expanded = true) {
        if (!target) return 0;
        if (!expanded) return collapseCard(target);
        cancel(target);
        return animate(target, {
            opacity: [0, 1],
            transform: ["translateY(-12px) scale(.97)", "translateY(0) scale(1)"]
        }, { duration: POLICY.standard, fallback: true });
    }

    function collapseCard(target) {
        if (!target) return 0;
        const duration = animateExit(target, {
            opacity: [1, 0],
            transform: ["translateY(0) scale(1)", "translateY(-3px) scale(.99)"]
        }, POLICY.exit, { cleanup: () => { target.hidden = true; } });
        if (!duration) {
            cancel(target);
            target.hidden = true;
        }
        return duration;
    }

    function layoutShift(target, delta = {}, options = {}) {
        if (!target) return false;
        const dx = Number.isFinite(Number(delta.x)) ? Number(delta.x) : 0;
        const dy = Number.isFinite(Number(delta.y)) ? Number(delta.y) : 0;
        const scaleX = options.scale === false || !Number.isFinite(Number(delta.scaleX)) ? 1 : Number(delta.scaleX);
        const scaleY = options.scale === false || !Number.isFinite(Number(delta.scaleY)) ? 1 : Number(delta.scaleY);
        const from = `translate3d(${dx}px, ${dy}px, 0) scale(${scaleX}, ${scaleY})`;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(scaleX - 1) < 0.01 && Math.abs(scaleY - 1) < 0.01) return false;
        return animate(target, {
            transform: [from, "translate3d(0, 0, 0) scale(1, 1)"]
        }, {
            duration: Number.isFinite(Number(options.duration)) ? Number(options.duration) : POLICY.standard,
            easing: options.easing || POLICY.easing,
            fallback: true
        });
    }

    function sceneTargets(scene, mode) {
        const selectors = {
            cover: [".cover-copy", ".cover-art-wrap"],
            part: [".section-heading", ".part-copy", ".part-image-wrap"],
            timer: [".timer-layout"],
            qr: [".qr-layout"],
            image: ["#mediaImage"],
            video: []
        }[mode] || [];
        const elements = selectors.flatMap((selector) => Array.from(scene?.querySelectorAll(selector) || []));
        return elements.length ? elements : (scene ? [scene] : []);
    }

    function sceneEnter(scene, mode) {
        // Video must become visible immediately; Motion never gates playback.
        if (!scene || mode === "video" || !canAnimate()) return false;
        cancel(scene);
        const targets = sceneTargets(scene, mode);
        const animated = targets.map((target, index) => animate(target, {
            opacity: [0, 1],
            transform: ["translateY(10px)", "translateY(0)"]
        }, { duration: POLICY.scene, delay: Math.min(index * 0.05, 0.15) })).filter(Boolean);
        return animated.length > 0;
    }

    function sceneExit(scene) {
        return animateExit(scene, {
            opacity: [1, 0],
            transform: ["translateY(0)", "translateY(-4px)"]
        }, POLICY.exit);
    }

    function partChange(scene) {
        if (!scene || !canAnimate()) return false;
        cancel(scene);
        const targets = [scene.querySelector(".part-copy"), scene.querySelector(".part-image-wrap")].filter(Boolean);
        const animated = targets.map((target, index) => animate(target, {
            opacity: [0.35, 1],
            transform: [index ? "scale(.985)" : "translateY(5px)", "none"]
        }, { duration: POLICY.scene, delay: index * 0.04 })).filter(Boolean);
        return animated.length > 0;
    }

    function lowerThirdEnter(target) {
        return animate(target, {
            opacity: [0, 1],
            transform: ["translate3d(-10px, 14px, 0)", "translate3d(0, 0, 0)"]
        }, { duration: POLICY.scene });
    }

    function lowerThirdExit(target) {
        return animateExit(target, {
            opacity: [1, 0],
            transform: ["translate3d(0, 0, 0)", "translate3d(-10px, 14px, 0)"]
        }, POLICY.lowerThirdExit);
    }

    function speakerEnter(card) {
        cancel(card);
        return animate(card, {
            opacity: [0, 1],
            transform: ["translateY(10px)", "translateY(0)"]
        }, { duration: POLICY.scene });
    }

    function speakerUpdate(card) {
        cancel(card);
        return animate(card.querySelector(".speaker-copy") || card, {
            opacity: [0.35, 1],
            transform: ["translateY(5px)", "translateY(0)"]
        }, { duration: POLICY.standard });
    }

    window.PanelMotion = Object.freeze({
        available: Boolean(motion?.animate),
        cancel,
        openDialog,
        closeDialog,
        revealList,
        mediaSelection,
        expandCard,
        collapseCard,
        layoutShift,
        sceneEnter,
        sceneExit,
        partChange,
        lowerThirdEnter,
        lowerThirdExit,
        speakerEnter,
        speakerUpdate,
        policy: POLICY
    });
}(window, document));
