"use client";
import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { Icon, Logo } from "@/components/ui/icons";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * The fixed top bar of the website: transparent at the top, solid with a hairline once the page has moved,
 * slides away going down and back coming up. `flow` keeps it in the page (sticky) for pages that are not laid out under it.
 * `pinned` keeps it in view (the guided tour points at things on it).
 */
export function Bar({ flow, pinned, children }: { flow?: boolean; pinned?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let last = window.scrollY;
    const on = () => {
      const y = window.scrollY;
      el.classList.toggle("is-solid", y > 8);
      if (pinned) { el.classList.remove("is-hidden"); return; }
      if (Math.abs(y - last) < 4) return;
      el.classList.toggle("is-hidden", y > last && y > 140);
      last = y;
    };
    const show = () => el.classList.remove("is-hidden");
    on();
    window.addEventListener("scroll", on, { passive: true });
    el.addEventListener("focusin", show);
    return () => { window.removeEventListener("scroll", on); el.removeEventListener("focusin", show); };
  }, [pinned]);
  return <header ref={ref} className={`tb ${flow ? "tb--flow" : ""}`}>{children}</header>;
}

/** The "Menu" pill. */
export function MenuButton({ open, onClick, controls }: { open: boolean; onClick: () => void; controls: string }) {
  return <button type="button" className="m-btn-3" aria-expanded={open} aria-controls={controls} aria-haspopup="dialog" data-tour="menu" onClick={onClick}><span>Menu</span></button>;
}

/**
 * The full-screen menu: a black sheet that wipes down, a white rule, big links. It traps focus, closes on Escape, locks the page
 * behind it and stops its own scrolling from reaching the page (the website's data-lenis-prevent). Closed, it is inert and invisible.
 */
export function Overlay({ id, open, onClose, label, home = "/", children }: { id: string; open: boolean; onClose: () => void; label: string; home?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const el = ref.current;
    if (!el) return;
    const prev = document.activeElement as HTMLElement | null;
    const html = document.documentElement, was = html.style.overflow;
    html.style.overflow = "hidden";
    const t = setTimeout(() => el.querySelector<HTMLElement>("[data-autofocus]")?.focus(), 60);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onClose(); return; }
      if (e.key !== "Tab") return;
      const f = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.offsetParent !== null || x === document.activeElement);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1], at = document.activeElement;
      if (e.shiftKey && (at === first || !el.contains(at))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (at === last || !el.contains(at))) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", key);
    return () => { clearTimeout(t); document.removeEventListener("keydown", key); html.style.overflow = was; prev?.focus?.(); };
  }, [open, onClose]);
  return (
    <div id={id} ref={ref} className="mn" data-open={open} role="dialog" aria-modal="true" aria-label={label} inert={!open} data-lenis-prevent>
      <span aria-hidden className="mn__rule" />
      <div className="mn__top">
        <Link href={home} onClick={onClose} aria-label="MarichiInvoice home" className="block h-[38px] w-[38px]"><Logo onDark className="h-full w-full" /></Link>
        <button type="button" data-autofocus className="m-icon m-icon--sm" aria-label="Close menu" onClick={onClose}><Icon name="close" className="h-4 w-4" /></button>
      </div>
      {children}
    </div>
  );
}
