"use client";
import { useEffect } from "react";

/** Count the first number in an element's text up from zero, then put the original text back exactly. */
function countUp(el: HTMLElement) {
  const node = el.childNodes.length === 1 && el.firstChild?.nodeType === 3 ? el.firstChild : null;
  const text = node?.nodeValue ?? "";
  const m = /(\d[\d,]*)(\.\d+)?/.exec(text);
  if (!node || !m) return;
  const target = parseFloat(m[1].replace(/,/g, "") + (m[2] ?? ""));
  if (!Number.isFinite(target) || target === 0) return;
  const dec = m[2] ? m[2].length - 1 : 0;
  const grouped = m[1].includes(",");
  const show = (n: number) => (grouped ? n.toLocaleString("en-IN", { minimumFractionDigits: dec, maximumFractionDigits: dec }) : n.toFixed(dec));
  const t0 = performance.now(), ms = 1100;
  const tick = (now: number) => {
    const t = Math.min((now - t0) / ms, 1);
    const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
    node.nodeValue = t === 1 ? text : text.replace(m[0], show(target * eased));
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/**
 * The one place that drives scroll-triggered motion: it watches every [data-reveal] element, now and as pages mount,
 * and adds .is-in as each enters the viewport (once). Plain IntersectionObserver, no scroll hijacking.
 * It does nothing when <html> has no "js" class (reduced motion), so the page just shows.
 */
export function MotionRoot() {
  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains("js") || !("IntersectionObserver" in window)) { root.classList.add("js-ready"); return; }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target as HTMLElement;
        el.classList.add("is-in");
        io.unobserve(el);
        if (el.dataset.reveal === "count") countUp(el);
      }
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.01 });
    const seen = new WeakSet<Element>();
    const watch = (n: Element) => {
      if (n.matches("[data-reveal]") && !seen.has(n)) { seen.add(n); io.observe(n); }
      n.querySelectorAll("[data-reveal]").forEach((c) => { if (!seen.has(c)) { seen.add(c); io.observe(c); } });
    };
    watch(document.body);
    const mo = new MutationObserver((list) => { for (const r of list) r.addedNodes.forEach((n) => { if (n.nodeType === 1) watch(n as Element); }); });
    mo.observe(document.body, { childList: true, subtree: true });
    root.classList.add("js-ready");
    return () => { io.disconnect(); mo.disconnect(); };
  }, []);
  return null;
}
