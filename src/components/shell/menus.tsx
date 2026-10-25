"use client";
import Link from "next/link";
import { useSyncExternalStore, type ReactNode } from "react";
import { Icon } from "@/components/ui/icons";
import { useDropdown } from "./use-dropdown";

export type InboxItem = { id: string; subject: string; body: string; at: string };

const ago = (iso: string) => {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : `${Math.floor(m / 1440)} d ago`;
};

// When this browser last opened the bell. Kept in localStorage; a small store so React reads it without an effect.
const SEEN_EVENT = "marichi:inbox-seen";
let seenInMemory = 0; // used when storage is blocked
const readSeen = () => { try { return Number(localStorage.getItem("marichi:inbox-seen") ?? 0); } catch { return seenInMemory; } };
const subscribeSeen = (cb: () => void) => { window.addEventListener(SEEN_EVENT, cb); return () => window.removeEventListener(SEEN_EVENT, cb); };
const writeSeen = () => { seenInMemory = Date.now(); try { localStorage.setItem("marichi:inbox-seen", String(seenInMemory)); } catch {} window.dispatchEvent(new Event(SEEN_EVENT)); };

/** Round icon button in the top bar + an outlined panel hanging under it. */
function Menu({ trigger, label, tour, width = "w-72", children, dot }: { trigger: ReactNode; label: string; tour?: string; width?: string; children: (close: () => void) => ReactNode; dot?: number }) {
  const { open, setOpen, ref } = useDropdown();
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} aria-label={label} aria-expanded={open} aria-haspopup="menu" data-tour={tour} className="m-icon m-icon--sm">
        {trigger}
      </button>
      {dot ? <span className="tb__count" aria-hidden>{dot > 9 ? "9+" : dot}</span> : null}
      {open && <div role="menu" className={`anim-pop absolute right-0 z-50 mt-3 ${width} max-w-[calc(100vw-2rem)] bg-page text-ink shadow-pop`}>{children(() => setOpen(false))}</div>}
    </div>
  );
}

/** The bell: unread count in a red badge, the latest messages in a panel. */
export function NotificationMenu({ items }: { items: InboxItem[] }) {
  // "Unread" = newer than the last time this browser opened the bell. Delivery receipts are tracked separately.
  const seen = useSyncExternalStore(subscribeSeen, readSeen, () => null);
  const unread = seen === null ? 0 : items.filter((i) => new Date(i.at).getTime() > seen).length;
  const markSeen = writeSeen;
  return (
    <Menu trigger={<Icon name="bell" className="h-4 w-4" />} label={unread ? `Notifications, ${unread} new` : "Notifications"} tour="notifications" width="w-[22rem]" dot={unread}>
      {(close) => (
        <div onClickCapture={() => markSeen()}>
          <div className="flex items-center justify-between px-4 py-3"><b className="t-title">Notifications</b>{unread > 0 && <span className="t-label text-muted">{unread} new</span>}</div>
          <ul className="scroll-thin max-h-80 overflow-y-auto overscroll-contain border-y border-ink">
            {items.length === 0 && <li className="px-4 py-8 text-center text-sm text-muted">You&apos;re all caught up.</li>}
            {items.map((n) => (
              <li key={n.id} className="border-t border-hair px-4 py-3 first:border-t-0">
                <div className="flex items-start justify-between gap-3"><span className="text-sm font-semibold">{n.subject}</span><span className="t-label shrink-0 font-normal text-faint">{ago(n.at)}</span></div>
                <p className="mt-0.5 line-clamp-2 text-[13px] text-muted">{n.body}</p>
              </li>
            ))}
          </ul>
          <div className="flex justify-between gap-4 px-4 py-3">
            <Link href="/notifications" onClick={close} className="m-link text-sm">View all</Link>
            <Link href="/settings/notifications" onClick={close} className="m-link text-sm font-medium">Preferences</Link>
          </div>
        </div>
      )}
    </Menu>
  );
}
