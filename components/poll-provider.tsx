"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, ApiClientError, login, logout, onSessionEnd, restoreSession } from "@/lib/browser-api";
import { isPollLanguage } from "@/lib/language";
import type { AdminUser, AppSettings, NoticeItem, Poll, PollCategory, PollStatus } from "@/lib/types";

const PREFS_KEY = "esurvey-ui-v1";

export type UiPrefs = {
  defaultDurationDays: number;
  closingSoonAlerts: boolean;
};

type Gate = "checking" | "anonymous" | "disabled" | "unavailable" | "ready";

type Workspace = {
  gate: Gate;
  gateMessage: string;
  user: AdminUser | null;
  polls: Poll[];
  categories: PollCategory[];
  appSettings: AppSettings;
  prefs: UiPrefs;
  notices: NoticeItem[];
  unread: number;
  clientReady: boolean;
  toast: string | null;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  retrySession: () => void;
  createPoll: (draft: {
    title: string;
    description: string;
    language: "en" | "hi" | "te";
    categoryId: string;
    options: string[];
    startsAt: string;
    endsAt: string;
  }) => Promise<Poll>;
  updateWindow: (id: string, startsAt: string, endsAt: string) => Promise<void>;
  deletePoll: (id: string) => Promise<void>;
  fetchPoll: (id: string) => Promise<void>;
  updateProfile: (name: string) => Promise<void>;
  updateAppSettings: (patch: Partial<AppSettings>) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  updatePrefs: (patch: Partial<UiPrefs>) => void;
  dismissToast: () => void;
  markNoticeRead: (id: string) => Promise<void>;
  markAllNotices: () => Promise<void>;
};

const EMPTY_SETTINGS: AppSettings = {
  appName: "E-Survey",
  tagline: "Survey · Decide · Be Heard",
  supportEmail: "",
  allowRegistration: true,
  maintenanceMode: false,
};

const DEFAULT_PREFS: UiPrefs = { defaultDurationDays: 7, closingSoonAlerts: true };

const PollContext = createContext<Workspace | null>(null);

function readPrefs(): UiPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<UiPrefs>;
    const days = parsed.defaultDurationDays;
    return {
      defaultDurationDays: typeof days === "number" && days >= 1 && days <= 90 ? days : 7,
      closingSoonAlerts: parsed.closingSoonAlerts !== false,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function asPoll(raw: unknown): Poll | null {
  if (!raw || typeof raw !== "object") return null;
  const poll = raw as Partial<Poll> & { category?: { id?: string; name?: string } | string | null; options?: unknown[] };
  if (typeof poll.id !== "string" || typeof poll.title !== "string") return null;
  const categoryField = poll.category;
  const named = categoryField && typeof categoryField === "object" ? (categoryField as { id?: string; name?: string }) : null;
  const category = named?.name || "General";
  const categoryId = named?.id ? String(named.id) : "";
  const phase: PollStatus =
    poll.phase === "draft" || poll.phase === "scheduled" || poll.phase === "active" || poll.phase === "ended"
      ? poll.phase
      : "ended";
  const options = Array.isArray(poll.options)
    ? poll.options.flatMap((item) => {
        if (!item || typeof item !== "object") return [];
        const option = item as { id?: string; label?: string; votes?: number | null; percentage?: number | null };
        if (!option.id || !option.label) return [];
        return [{ id: String(option.id), label: option.label, votes: option.votes ?? 0, percentage: option.percentage ?? 0 }];
      })
    : [];
  return {
    id: String(poll.id),
    title: poll.title,
    description: typeof poll.description === "string" ? poll.description : "",
    language: isPollLanguage(poll.language) ? poll.language : "en",
    category,
    categoryId,
    options,
    startsAt: typeof poll.startsAt === "string" ? poll.startsAt : new Date().toISOString(),
    endsAt: typeof poll.endsAt === "string" ? poll.endsAt : new Date().toISOString(),
    createdAt: typeof poll.createdAt === "string" ? poll.createdAt : new Date().toISOString(),
    phase,
    totalVotes: typeof poll.totalVotes === "number" ? poll.totalVotes : 0,
    published: poll.published !== false,
  };
}

function asUser(value: unknown): AdminUser | null {
  if (!value || typeof value !== "object") return null;
  const user = value as Partial<AdminUser>;
  if (!user.id || !user.email || !user.name) return null;
  return {
    id: String(user.id),
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    role: user.role || "admin",
    status: user.status || "active",
  };
}

async function loadPolls() {
  const collected: Poll[] = [];
  let page = 1;
  let pages = 1;
  do {
    const result = await api<unknown[]>(`admin/polls?phase=all&limit=50&page=${page}&sort=newest`);
    const rows = Array.isArray(result.data) ? result.data : [];
    rows.forEach((row) => {
      const poll = asPoll(row);
      if (poll) collected.push(poll);
    });
    pages = result.meta?.pages ?? 1;
    page += 1;
  } while (page <= pages && page <= 20);
  return collected;
}

export function PollProvider({ children }: { children: ReactNode }) {
  const [gate, setGate] = useState<Gate>("checking");
  const [gateMessage, setGateMessage] = useState("");
  const [user, setUser] = useState<AdminUser | null>(null);
  const [polls, setPolls] = useState<Poll[]>([]);
  const [categories, setCategories] = useState<PollCategory[]>([]);
  const [appSettings, setAppSettings] = useState<AppSettings>(EMPTY_SETTINGS);
  const [prefs, setPrefs] = useState<UiPrefs>(DEFAULT_PREFS);
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [clientReady, setClientReady] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    return onSessionEnd(() => {
      setUser(null);
      setPolls([]);
      setClientReady(false);
      setGate("anonymous");
      setGateMessage("");
    });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3400);
    return () => window.clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    let cancel = false;
    restoreSession().then(async (restored) => {
      if (cancel) return;
      if (restored.kind === "anonymous") {
        setGate("anonymous");
        return;
      }
      if (restored.kind === "disabled") {
        setGate("disabled");
        setGateMessage(restored.message);
        return;
      }
      if (restored.kind === "unavailable") {
        setGate("unavailable");
        setGateMessage(restored.message);
        return;
      }
      const nextUser = asUser(restored.user);
      if (!nextUser) {
        setGate("anonymous");
        return;
      }
      setUser(nextUser);
      setPrefs(readPrefs());
      setGate("ready");
      try {
        const [pollRows, categoryResult, settingsResult, noticeResult] = await Promise.all([
          loadPolls(),
          api<PollCategory[]>("admin/categories"),
          api<AppSettings>("admin/settings"),
          api<{ unreadCount: number; items: NoticeItem[] }>("admin/notifications"),
        ]);
        if (cancel) return;
        setPolls(pollRows);
        setCategories(Array.isArray(categoryResult.data) ? categoryResult.data : []);
        if (settingsResult.data) setAppSettings({ ...EMPTY_SETTINGS, ...settingsResult.data });
        if (noticeResult.data) {
          setNotices(noticeResult.data.items ?? []);
          setUnread(noticeResult.data.unreadCount ?? 0);
        }
      } catch (error) {
        if (!cancel) setToast(error instanceof ApiClientError ? error.message : "Could not load the workspace.");
      } finally {
        if (!cancel) setClientReady(true);
      }
    });
    return () => {
      cancel = true;
    };
  }, [attempt]);

  const value = useMemo<Workspace>(() => {
    return {
      gate,
      gateMessage,
      user,
      polls,
      categories,
      appSettings,
      prefs,
      notices,
      unread,
      clientReady,
      toast,
      async signIn(email, password) {
        try {
          const signedIn = asUser(await login(email, password));
          if (!signedIn) return "Sign in failed.";
          setUser(signedIn);
          setPrefs(readPrefs());
          setGate("ready");
          setClientReady(false);
          const pollRows = await loadPolls();
          setPolls(pollRows);
          const [categoryResult, settingsResult, noticeResult] = await Promise.all([
            api<PollCategory[]>("admin/categories"),
            api<AppSettings>("admin/settings"),
            api<{ unreadCount: number; items: NoticeItem[] }>("admin/notifications"),
          ]);
          setCategories(Array.isArray(categoryResult.data) ? categoryResult.data : []);
          if (settingsResult.data) setAppSettings({ ...EMPTY_SETTINGS, ...settingsResult.data });
          if (noticeResult.data) {
            setNotices(noticeResult.data.items ?? []);
            setUnread(noticeResult.data.unreadCount ?? 0);
          }
          setClientReady(true);
          setToast("Welcome back.");
          return null;
        } catch (error) {
          return error instanceof ApiClientError ? error.message : "Sign in failed.";
        }
      },
      async signOut() {
        await logout();
        setUser(null);
        setPolls([]);
        setClientReady(false);
        setGate("anonymous");
        setToast("Signed out.");
      },
      retrySession() {
        setGate("checking");
        setAttempt((current) => current + 1);
      },
      async createPoll(draft) {
        const result = await api<unknown>("admin/polls", {
          method: "POST",
          body: JSON.stringify({
            title: draft.title.trim(),
            description: draft.description.trim(),
            language: draft.language,
            categoryId: draft.categoryId,
            startsAt: new Date(draft.startsAt).toISOString(),
            endsAt: new Date(draft.endsAt).toISOString(),
            published: true,
            showLiveResults: true,
            allowVoteChange: false,
            options: draft.options.map((label) => ({ label: label.trim() })),
          }),
        });
        const poll = asPoll(result.data);
        if (!poll) throw new ApiClientError(500, "UPSTREAM", "The poll was saved, but the response could not be read.");
        setPolls((current) => [poll, ...current.filter((item) => item.id !== poll.id)]);
        setToast("Poll created. Active time saved.");
        return poll;
      },
      async updateWindow(id, startsAt, endsAt) {
        const result = await api<unknown>(`admin/polls/${id}`, {
          method: "PATCH",
          body: JSON.stringify({
            startsAt: new Date(startsAt).toISOString(),
            endsAt: new Date(endsAt).toISOString(),
          }),
        });
        const poll = asPoll(result.data);
        if (poll) setPolls((current) => current.map((item) => (item.id === id ? poll : item)));
        setToast("Active time updated.");
      },
      async deletePoll(id) {
        await api(`admin/polls/${id}`, { method: "DELETE" });
        setPolls((current) => current.filter((item) => item.id !== id));
        setToast("Poll removed.");
      },
      async fetchPoll(id) {
        const result = await api<unknown>(`admin/polls/${id}`);
        const poll = asPoll(result.data);
        if (!poll) return;
        setPolls((current) => {
          const exists = current.some((item) => item.id === poll.id);
          return exists ? current.map((item) => (item.id === poll.id ? poll : item)) : [poll, ...current];
        });
      },
      async updateProfile(name) {
        const result = await api<AdminUser>("auth/profile", {
          method: "PATCH",
          body: JSON.stringify({ name }),
        });
        const next = asUser(result.data);
        if (next) setUser(next);
        setToast("Profile saved.");
      },
      async updateAppSettings(patch) {
        const result = await api<AppSettings>("admin/settings", {
          method: "PATCH",
          body: JSON.stringify(patch),
        });
        if (result.data) setAppSettings({ ...EMPTY_SETTINGS, ...result.data });
        setToast("Settings saved.");
      },
      async changePassword(currentPassword, newPassword) {
        await api("auth/change-password", {
          method: "POST",
          body: JSON.stringify({ currentPassword, newPassword }),
        });
        setToast("Password changed. Other devices were signed out.");
      },
      updatePrefs(patch) {
        setPrefs((current) => {
          const next = { ...current, ...patch };
          localStorage.setItem(PREFS_KEY, JSON.stringify(next));
          return next;
        });
      },
      dismissToast() {
        setToast(null);
      },
      async markNoticeRead(id) {
        await api(`admin/notifications/${id}/read`, { method: "POST" });
        setNotices((current) => current.map((item) => (item.id === id ? { ...item, isRead: true } : item)));
        setUnread((current) => Math.max(0, current - 1));
      },
      async markAllNotices() {
        await api("admin/notifications/read-all", { method: "POST" });
        setNotices((current) => current.map((item) => ({ ...item, isRead: true })));
        setUnread(0);
      },
    };
  }, [appSettings, categories, clientReady, gate, gateMessage, notices, polls, prefs, toast, unread, user]);

  return <PollContext.Provider value={value}>{children}</PollContext.Provider>;
}

export function usePolls() {
  const context = useContext(PollContext);
  if (!context) throw new Error("usePolls must be used inside PollProvider");
  return context;
}
