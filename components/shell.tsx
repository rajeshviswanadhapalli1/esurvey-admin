"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, type ComponentType, type Dispatch, type ReactNode, type SetStateAction } from "react";
import {
  AnalyticsIcon,
  BellIcon,
  CloseIcon,
  DashboardIcon,
  EyeIcon,
  LogoMark,
  LogoutIcon,
  MegaphoneArt,
  MenuIcon,
  PollsIcon,
  ReportsIcon,
  SearchIcon,
  SettingsIcon,
  UsersIcon,
} from "@/components/icons";
import { usePolls } from "@/components/poll-provider";
import { api } from "@/lib/browser-api";

const NAV: { href: string; label: string; icon: ComponentType<{ className?: string }> }[] = [
  { href: "/", label: "Dashboard", icon: DashboardIcon },
  { href: "/polls", label: "Manage Polls", icon: PollsIcon },
  { href: "/users", label: "Manage Users", icon: UsersIcon },
  { href: "/reports", label: "Reports", icon: ReportsIcon },
  { href: "/analytics", label: "Analytics", icon: AnalyticsIcon },
  { href: "/settings", label: "Settings", icon: SettingsIcon },
];

function activeItem(href: string, pathname: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function initials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "A"
  );
}

function Toast() {
  const { toast, dismissToast } = usePolls();
  if (!toast) return null;
  return (
    <div className="fixed right-5 top-5 z-[70] flex items-center gap-3 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-2xl">
      <span className="h-2 w-2 rounded-full bg-emerald-400" />
      {toast}
      <button type="button" onClick={dismissToast} className="text-white/70" aria-label="Dismiss notice">
        <CloseIcon className="h-4 w-4" />
      </button>
    </div>
  );
}

function LoginScreen() {
  const { signIn } = usePolls();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-[32px] bg-white shadow-[0_30px_80px_-40px_rgba(15,23,42,0.55)] lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative hidden flex-col justify-between bg-gradient-to-b from-[#16357a] via-[#0e245c] to-[#091633] p-10 text-white lg:flex">
          <div className="flex items-center gap-3">
            <LogoMark className="h-12 w-12" />
            <div>
              <p className="text-xl font-extrabold tracking-tight">E-Survey</p>
              <p className="text-sm text-blue-100/80">Survey · Decide · Be Heard</p>
            </div>
          </div>
          <div>
            <p className="text-3xl font-extrabold leading-tight">Empower people with your voice.</p>
            <p className="mt-3 max-w-sm text-sm leading-6 text-blue-100/80">
              Create a poll, set the hours it stays active, and watch the results come in.
            </p>
          </div>
          <MegaphoneArt className="h-16 w-20" />
        </section>
        <section className="px-6 py-10 sm:px-10">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <LogoMark className="h-11 w-11" />
            <p className="text-lg font-extrabold">E-Survey</p>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Welcome back</h1>
          <p className="mt-1 text-sm text-slate-500">Sign in to the admin. You stay signed in on this browser until you log out.</p>
          <form
            className="mt-8 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (pending) return;
              setPending(true);
              setError(null);
              void signIn(email, password).then((message) => {
                setError(message);
                setPending(false);
                if (!message) setPassword("");
              });
            }}
          >
            <label className="block text-sm font-semibold text-slate-700">
              Email address
              <input
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-2 h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/15"
              />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Password
              <span className="relative mt-2 block">
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 pr-12 outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/15"
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  <EyeIcon className="h-5 w-5" />
                </button>
              </span>
            </label>
            {error && (
              <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-600">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={pending}
              className="h-12 w-full rounded-2xl bg-[#2f6bff] text-sm font-semibold text-white shadow-lg shadow-blue-500/30 hover:bg-[#2457d6] disabled:opacity-60"
            >
              {pending ? "Signing in…" : "Login"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { gate, gateMessage, retrySession } = usePolls();
  const [desktopOpen, setDesktopOpen] = useState(true);

  if (gate !== "ready") {
    return (
      <>
        <Toast />
        {gate === "checking" ? (
          <StatusScreen title="Restoring your session" text="Checking the secure sign-in before the admin opens." />
        ) : gate === "disabled" ? (
          <StatusScreen title="Account disabled" text={gateMessage} />
        ) : gate === "unavailable" ? (
          <StatusScreen title="API unavailable" text={gateMessage} action={<button type="button" onClick={retrySession} className="mt-4 h-11 rounded-2xl bg-[#2f6bff] px-5 text-sm font-semibold text-white">Try again</button>} />
        ) : (
          <LoginScreen />
        )}
      </>
    );
  }

  return (
    <>
      <Toast />
      <Workspace key={pathname} desktopOpen={desktopOpen} setDesktopOpen={setDesktopOpen}>
        {children}
      </Workspace>
    </>
  );
}

function StatusScreen({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="grid min-h-dvh place-items-center p-6">
      <div className="w-full max-w-md rounded-[28px] bg-white p-8 text-center shadow-xl">
        <LogoMark className="mx-auto h-14 w-14" />
        <h1 className="mt-4 text-2xl font-extrabold text-slate-900">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">{text}</p>
        {action}
      </div>
    </div>
  );
}

type SearchHits = {
  polls: { id: string; title: string; category: string | null }[];
  users: { id: string; name: string; email: string }[];
};

function Workspace({
  children,
  desktopOpen,
  setDesktopOpen,
}: {
  children: ReactNode;
  desktopOpen: boolean;
  setDesktopOpen: Dispatch<SetStateAction<boolean>>;
}) {
  const { signOut, user, prefs, notices, unread, markNoticeRead, markAllNotices } = usePolls();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [hits, setHits] = useState<SearchHits | null>(null);
  const [noticesOpen, setNoticesOpen] = useState(false);
  const searchTimer = useRef<number | null>(null);
  const pathname = usePathname();
  const needle = query.trim();

  return (
    <div className="flex h-dvh gap-3 p-3 sm:p-4">
        {mobileOpen && (
          <button
            type="button"
            className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
          />
        )}
        <aside
          className={`${mobileOpen ? "flex" : "max-lg:hidden"} ${desktopOpen ? "lg:flex" : "lg:hidden"} fixed inset-y-3 left-3 z-40 w-[248px] flex-col rounded-[28px] bg-gradient-to-b from-[#16357a] via-[#0e245c] to-[#091633] p-4 text-white shadow-[0_24px_60px_-32px_rgba(8,20,60,0.8)] sm:inset-y-4 sm:left-4 lg:static lg:z-auto`}
        >
          <Link href="/" className="flex items-center gap-3 rounded-2xl px-2 py-1">
            <LogoMark className="h-11 w-11" />
            <span className="text-lg font-extrabold tracking-tight">E-Survey</span>
          </Link>
          <nav className="mt-7 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
            {NAV.map((item) => {
              const active = activeItem(item.href, pathname);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-semibold transition ${
                    active ? "bg-[#2f6bff] text-white shadow-lg shadow-blue-950/30" : "text-white/75 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {item.label}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={signOut}
              className="mt-2 flex items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm font-semibold text-white/75 hover:bg-white/10 hover:text-white"
            >
              <LogoutIcon className="h-5 w-5" />
              Logout
            </button>
          </nav>
          <div className="relative mt-4 overflow-hidden rounded-3xl bg-gradient-to-br from-[#2563eb] to-[#1d4ed8] p-4">
            <p className="relative z-10 max-w-[140px] text-sm font-extrabold leading-5">
              Empower People with Your Voice!
            </p>
            <MegaphoneArt className="absolute -bottom-2 -right-1 h-16 w-20 opacity-90" />
          </div>
        </aside>

        <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-[28px] bg-white shadow-[0_24px_70px_-36px_rgba(30,58,138,0.45)]">
          <header className="flex items-center gap-3 border-b border-slate-100 px-4 py-3 sm:px-6">
            <button
              type="button"
              onClick={() => {
                if (window.innerWidth < 1024) setMobileOpen((open) => !open);
                else setDesktopOpen((open) => !open);
              }}
              className="grid h-11 w-11 place-items-center rounded-2xl text-slate-500 hover:bg-slate-50"
              aria-label={desktopOpen ? "Hide sidebar" : "Show sidebar"}
            >
              <MenuIcon className="h-5 w-5" />
            </button>
            <div className="relative min-w-0 flex-1 max-w-xl">
              <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(event) => {
                  const value = event.target.value;
                  setQuery(value);
                  setSearchOpen(true);
                  if (searchTimer.current) window.clearTimeout(searchTimer.current);
                  const term = value.trim();
                  if (term.length < 2) {
                    setHits(null);
                    return;
                  }
                  searchTimer.current = window.setTimeout(() => {
                    void api<SearchHits>(`admin/search?q=${encodeURIComponent(term.slice(0, 80))}`)
                      .then((result) => setHits(result.data ?? { polls: [], users: [] }))
                      .catch(() => setHits({ polls: [], users: [] }));
                  }, 250);
                }}
                onFocus={() => setSearchOpen(true)}
                placeholder="Search polls, users..."
                aria-label="Search polls and users"
                className="h-11 w-full rounded-2xl bg-[#f4f7fb] pl-11 pr-4 text-sm outline-none ring-1 ring-transparent focus:bg-white focus:ring-blue-500/20"
              />
              {searchOpen && needle.length >= 2 && (
                <div className="absolute left-0 right-0 top-14 z-30 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl">
                  {!hits && <p className="px-4 py-3 text-sm text-slate-500">Searching…</p>}
                  {hits && hits.polls.length === 0 && hits.users.length === 0 && (
                    <p className="px-4 py-3 text-sm text-slate-500">No matches for “{needle}”.</p>
                  )}
                  {hits?.polls.map((poll) => (
                    <Link
                      key={poll.id}
                      href={`/polls/${poll.id}`}
                      className="block px-4 py-3 text-sm hover:bg-slate-50"
                      onMouseDown={(event) => event.preventDefault()}
                    >
                      <span className="font-semibold text-slate-800">{poll.title}</span>
                      <span className="mt-0.5 block text-xs text-slate-400">{poll.category || "Poll"}</span>
                    </Link>
                  ))}
                  {hits?.users.map((account) => (
                    <Link
                      key={account.id}
                      href={`/users?q=${encodeURIComponent(account.name)}`}
                      className="block px-4 py-3 text-sm hover:bg-slate-50"
                      onMouseDown={(event) => event.preventDefault()}
                    >
                      <span className="font-semibold text-slate-800">{account.name}</span>
                      <span className="mt-0.5 block text-xs text-slate-400">{account.email}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              <div className="relative">
                <button
                  type="button"
                  className="relative grid h-11 w-11 place-items-center rounded-2xl text-slate-500 hover:bg-slate-50"
                  aria-label="Open notices"
                  onClick={() => setNoticesOpen((open) => !open)}
                >
                  <BellIcon className="h-5 w-5" />
                  {prefs.closingSoonAlerts && unread > 0 && (
                    <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
                  )}
                </button>
                {noticesOpen && (
                  <NoticePanel
                    notices={prefs.closingSoonAlerts ? notices : []}
                    alertsOn={prefs.closingSoonAlerts}
                    onRead={markNoticeRead}
                    onReadAll={markAllNotices}
                  />
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-blue-500 to-violet-500 text-sm font-bold text-white">
                  {initials(user?.name || "Admin")}
                </span>
                <span className="hidden max-w-[8rem] truncate text-sm font-semibold text-slate-700 sm:block">
                  {user?.name || "Admin"}
                </span>
              </div>
            </div>
          </header>
          <div id="admin-scroll" className="scroll-area min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6">
            {children}
          </div>
        </section>
    </div>
  );
}

function NoticePanel({
  notices,
  alertsOn,
  onRead,
  onReadAll,
}: {
  notices: { id: string; title: string; body: string; isRead: boolean }[];
  alertsOn: boolean;
  onRead: (id: string) => Promise<void>;
  onReadAll: () => Promise<void>;
}) {
  return (
    <div className="absolute right-0 top-14 z-30 w-80 overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-2xl">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div>
          <p className="text-sm font-bold text-slate-900">Notices</p>
          <p className="text-xs text-slate-500">From the survey API</p>
        </div>
        {alertsOn && notices.some((notice) => !notice.isRead) && (
          <button type="button" onClick={() => void onReadAll()} className="text-xs font-semibold text-blue-600">
            Mark all read
          </button>
        )}
      </div>
      {!alertsOn && <p className="px-4 py-4 text-sm text-slate-500">Notices are off. Turn them on in Settings.</p>}
      {alertsOn && notices.length === 0 && <p className="px-4 py-4 text-sm text-slate-500">No notices yet.</p>}
      {alertsOn &&
        notices.map((notice) => (
          <button
            key={notice.id}
            type="button"
            onClick={() => void onRead(notice.id)}
            className="block w-full px-4 py-3 text-left hover:bg-slate-50"
          >
            <span className="block text-sm font-semibold text-slate-800">{notice.title}</span>
            <span className={`mt-0.5 block text-xs ${notice.isRead ? "text-slate-400" : "text-blue-600"}`}>{notice.body}</span>
          </button>
        ))}
    </div>
  );
}
