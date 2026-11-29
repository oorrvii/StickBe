// Gentle scroll reveals and small "bump" effects. Everything here is optional:
// with reduced motion, no IntersectionObserver, or any error, the page simply shows as normal.
import { useEffect, useRef } from "react";

export const REVEAL_SELECTOR = [
  ".sb-section-head", ".sb-feat__head", ".sb-journal__head", ".sb-trust__item", ".sb-cat",
  ".sb-salebanner__card", ".sb-feat .sb-tile", ".sb-journal__item", ".sb-story__inner", ".sb-contact__panel",
].join(",");

/** Delay in ms for the nth sibling, so groups appear one after another (max about half a second). */
export const staggerDelay = (index) => Math.max(0, Math.min(Math.floor(index), 6)) * 70;

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Starts the reveal-on-scroll behaviour. Returns a function that stops it. */
export function initReveal(root = document) {
  if (typeof window === "undefined" || !("IntersectionObserver" in window) || prefersReducedMotion()) return () => {};
  const html = document.documentElement;
  const seen = new WeakSet();
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add("is-in");
      io.unobserve(e.target);
    }
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

  const scan = () => {
    const found = root.querySelectorAll(REVEAL_SELECTOR);
    const groups = new Map();
    found.forEach((el) => {
      if (seen.has(el)) return;
      seen.add(el);
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) return; // already on screen: leave as is, no flash
      const parent = el.parentElement;
      const idx = groups.get(parent) || 0;
      groups.set(parent, idx + 1);
      el.style.setProperty("--rv-delay", `${staggerDelay(idx)}ms`);
      el.classList.add("sb-rv");
      io.observe(el);
    });
  };

  html.classList.add("sb-motion");
  scan();
  let frame = 0;
  const mo = new MutationObserver(() => {
    if (frame) return;
    frame = requestAnimationFrame(() => { frame = 0; scan(); });
  });
  mo.observe(root.body || root, { childList: true, subtree: true });
  return () => {
    mo.disconnect();
    io.disconnect();
    if (frame) cancelAnimationFrame(frame);
    html.classList.remove("sb-motion");
    root.querySelectorAll(".sb-rv").forEach((el) => el.classList.remove("sb-rv", "is-in"));
  };
}

/** Runs initReveal while the component is mounted. */
export function useReveal() {
  useEffect(() => initReveal(), []);
}

/**
 * Plays a short CSS animation (class `className`) on the element in `ref` whenever `value` changes
 * and `when(next, previous)` is true. It works on the DOM directly, so it causes no extra renders.
 */
export function useBump(ref, value, when = () => true, className = "is-bump", ms = 520) {
  const prev = useRef(value);
  useEffect(() => {
    const before = prev.current;
    prev.current = value;
    const el = ref.current;
    if (!el || before === value || !when(value, before) || prefersReducedMotion()) return undefined;
    el.classList.remove(className);
    void el.offsetWidth; // restart the animation
    el.classList.add(className);
    const t = setTimeout(() => el.classList.remove(className), ms);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
}
