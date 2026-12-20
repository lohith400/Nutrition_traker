"use client";

import Link from "next/link";
import { ReactNode, useEffect, useRef, useState } from "react";
import {
  Activity,
  AlarmClock,
  Bell,
  ChefHat,
  ChevronRight,
  Compass,
  Dumbbell,
  HeartPulse,
  Home,
  Leaf,
  Menu,
  MessageCircle,
  Plus,
  ShoppingCart,
  Sparkles,
  Utensils,
  X,
} from "lucide-react";

export const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");

export type NavKey = "overview" | "log" | "custom" | "plans" | "grocery" | "reminders" | "progress" | "chat" | "profile" | "health";

type NavItem = { key: NavKey | "workout"; label: string; href: string; Icon: typeof Home };
const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  { title: "Today", items: [
    { key: "overview", label: "Today", href: "/", Icon: Home },
    { key: "chat", label: "Coach", href: "/chat", Icon: MessageCircle },
  ] },
  { title: "Eat", items: [
    { key: "log", label: "Food log", href: "/log", Icon: Utensils },
    { key: "plans", label: "Meal plans", href: "/meal-plans", Icon: Leaf },
    { key: "grocery", label: "Grocery list", href: "/grocery", Icon: ShoppingCart },
    { key: "custom", label: "My foods", href: "/custom-foods", Icon: ChefHat },
  ] },
  { title: "Move", items: [
    { key: "workout", label: "Workout studio", href: "/workout", Icon: Dumbbell },
  ] },
  { title: "Track", items: [
    { key: "progress", label: "Progress", href: "/progress", Icon: Activity },
    { key: "health", label: "Health", href: "/health", Icon: HeartPulse },
    { key: "reminders", label: "Reminders", href: "/reminders", Icon: AlarmClock },
  ] },
];

type Pattern = { pattern_type: string; description: string; detected_on: string };
type ReminderEvent = { id: number; title: string; message: string; fired_at: string };

type ShellProps = {
  active: NavKey;
  crumb: string;
  /** Extra buttons shown in the top bar, left of the bell. */
  actions?: ReactNode;
  /** Adds the flex-column layout the chat page needs. */
  className?: string;
  children: ReactNode;
};

export default function Shell({ active, crumb, actions, className = "", children }: ShellProps) {
  const [name, setName] = useState("");
  const [photoData, setPhotoData] = useState<string | null>(null);
  const [patterns, setPatterns] = useState<Pattern[]>([]);
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);
  const [events, setEvents] = useState<ReminderEvent[]>([]);
  const [toasts, setToasts] = useState<ReminderEvent[]>([]);
  const lastEventId = useRef<number | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Prevent background scroll when mobile sidebar drawer is open
  useEffect(() => {
    if (sidebarOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [sidebarOpen]);

  // Close drawer on Escape key press
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSidebarOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Reminders that fire while a tab is open: show a toast (and a browser alert if allowed).
  useEffect(() => {
    let stopped = false;
    const poll = () => {
      const since = lastEventId.current ?? 0;
      fetch(`${API}/api/reminders/events?since_id=${since}&limit=20`, { cache: "no-store" })
        .then(r => r.json())
        .then(d => {
          if (stopped) return;
          const list: ReminderEvent[] = d.events || [];
          const newest = list.reduce((m, e) => Math.max(m, e.id), since);
          if (lastEventId.current === null) {
            // First load: remember what already fired so old reminders don't pop up.
            lastEventId.current = newest;
            setEvents(list.slice(0, 5));
            return;
          }
          lastEventId.current = newest;
          if (list.length === 0) return;
          setEvents(cur => [...list, ...cur].slice(0, 8));
          setToasts(cur => [...cur, ...list]);
          list.forEach(async (e) => {
            window.setTimeout(() => setToasts((cur) => cur.filter((t) => t.id !== e.id)), 9000);
            if (typeof Notification !== "undefined" && Notification.permission === "granted") {
              try {
                if ("serviceWorker" in navigator) {
                  const reg = await navigator.serviceWorker.getRegistration();
                  const sub = await reg?.pushManager.getSubscription();
                  if (sub) return;
                }
                new Notification(e.title, { body: e.message });
              } catch {
                /* ignore */
              }
            }
          });
        })
        .catch(() => {});
    };
    poll();
    const timer = window.setInterval(poll, 20000);
    return () => { stopped = true; window.clearInterval(timer); };
  }, []);

  useEffect(() => {
    const loadProfile = () => {
      fetch(`${API}/api/profile?_t=${Date.now()}`)
        .then(r => r.json())
        .then(p => {
          setName(p.name || "");
          setPhotoData(p.photo_data || null);
        })
        .catch(() => {});
    };
    loadProfile();
    window.addEventListener("profile-updated", loadProfile);
    fetch(`${API}/api/patterns`).then(r => r.json()).then(d => setPatterns(d.patterns || [])).catch(() => {});
    return () => window.removeEventListener("profile-updated", loadProfile);
  }, []);

  useEffect(() => {
    if (!bellOpen) return;
    const close = (event: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(event.target as Node)) setBellOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [bellOpen]);

  const display = name || "there";
  const initial = name ? name[0].toUpperCase() : "N";

  return (
    <main className="app-shell">
      {/* Backdrop overlay for mobile navigation drawer */}
      <div
        className={`mobile-drawer-overlay ${sidebarOpen ? "mobile-open" : ""}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      {/* Main navigation sidebar / mobile slide-out drawer */}
      <aside className={`sidebar ${sidebarOpen ? "mobile-open" : ""}`} aria-label="Main Navigation">
        <div className="brand">
          <img src="/logo-icon.png" alt="NutriSync" className="brand-logo-img" />
          <span className="brand-word">Nutri<em>Sync</em></span>
          <button
            type="button"
            className="mobile-drawer-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={20} />
          </button>
        </div>

        <Link
          className="workspace-card"
          href="/profile"
          aria-label="Open your profile"
          onClick={() => setSidebarOpen(false)}
        >
          {photoData ? (
            <img src={photoData} alt={display} className="avatar-img avatar-sm" />
          ) : (
            <div className="avatar avatar-sm">{initial}</div>
          )}
          <div><b>{display}&apos;s space</b><small>Personal plan</small></div>
        </Link>

        <nav className="nav nav-grouped">
          {NAV_GROUPS.map(group => (
            <div className="nav-group" key={group.title}>
              <div className="nav-group-title">{group.title}</div>
              {group.items.map(({ key, label, href, Icon }) => (
                <Link
                  className={key === active ? "nav-item active" : "nav-item"}
                  href={href}
                  key={key}
                  aria-current={key === active ? "page" : undefined}
                  onClick={() => setSidebarOpen(false)}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                </Link>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <Link className="nav-item nav-quiet" href="/story" onClick={() => setSidebarOpen(false)}>
            <Compass size={18} />
            <span>How it works</span>
          </Link>
          <Link
            className={active === "profile" ? "profile-mini active" : "profile-mini"}
            href="/profile"
            onClick={() => setSidebarOpen(false)}
          >
            {photoData ? (
              <img src={photoData} alt={display} className="avatar-img avatar" />
            ) : (
              <div className="avatar">{initial}</div>
            )}
            <div><b>{display}</b><small>View profile</small></div>
          </Link>
        </div>
      </aside>

      <section className={`main-panel ${className}`.trim()}>
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-nav-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={sidebarOpen}
            >
              <Menu size={20} />
            </button>
            <div className="crumbs"><b>{crumb}</b></div>
          </div>

          <div className="top-actions">
            {actions}
            <button
              type="button"
              className="qa-trigger"
              onClick={() => window.dispatchEvent(new Event("nutrisync-quickadd"))}
              aria-label="Quick add a food (Ctrl+K)"
            >
              <Plus size={15} aria-hidden="true" />
              <span>Quick add</span>
              <kbd>Ctrl K</kbd>
            </button>
            <div className="notif-wrap" ref={bellRef}>
              <button className="icon-btn" onClick={() => setBellOpen(open => !open)} aria-label="Notifications" aria-expanded={bellOpen}>
                <Bell size={18} />
                {(patterns.length > 0 || toasts.length > 0) && <span className="badge-dot" />}
              </button>
              {bellOpen && (
                <div className="notif-dropdown" role="dialog" aria-label="Notifications">
                  {events.length > 0 && (
                    <>
                      <b>Recent reminders</b>
                      {events.slice(0, 4).map(e => <p key={e.id}>{e.message}</p>)}
                    </>
                  )}
                  <b>What I&apos;ve noticed</b>
                  {patterns.length === 0
                    ? <p>You&apos;re all caught up. Log a few more days and I&apos;ll start spotting patterns.</p>
                    : patterns.map(p => <p key={p.pattern_type}>{p.description}</p>)}
                </div>
              )}
            </div>
            <Link className="avatar-link" href="/profile" aria-label="Open your profile" title="Your profile">
              {photoData ? (
                <img src={photoData} alt={display} className="avatar-img avatar" />
              ) : (
                <div className="avatar">{initial}</div>
              )}
            </Link>
          </div>
        </header>
        {children}
      </section>
      {toasts.length > 0 && (
        <div className="reminder-toasts" role="status" aria-live="polite">
          {toasts.map(t => (
            <div className="reminder-toast" key={t.id}>
              <AlarmClock size={16} />
              <div><b>{t.title}</b><p>{t.message}</p></div>
              <button onClick={() => setToasts(cur => cur.filter(x => x.id !== t.id))} aria-label="Dismiss">×</button>
            </div>
          ))}
        </div>
      )}

      {/* Mobile bottom tabs: 4 destinations + a centre Quick add button */}
      <nav className="mobile-bottom-tabs" aria-label="Mobile Navigation">
        <Link className={`mobile-bottom-tab ${active === "overview" ? "active" : ""}`} href="/" aria-label="Today">
          <Home size={21} />
          <span>Today</span>
        </Link>
        <Link className={`mobile-bottom-tab ${active === "log" ? "active" : ""}`} href="/log" aria-label="Food log">
          <Utensils size={21} />
          <span>Log</span>
        </Link>
        <button
          type="button"
          className="mobile-fab"
          onClick={() => window.dispatchEvent(new Event("nutrisync-quickadd"))}
          aria-label="Quick add a food"
        >
          <Plus size={26} />
        </button>
        <Link className={`mobile-bottom-tab ${active === "chat" ? "active" : ""}`} href="/chat" aria-label="Coach">
          <MessageCircle size={21} />
          <span>Coach</span>
        </Link>
        <Link className="mobile-bottom-tab" href="/workout" aria-label="Workout studio">
          <Dumbbell size={21} />
          <span>Train</span>
        </Link>
      </nav>
    </main>
  );
}