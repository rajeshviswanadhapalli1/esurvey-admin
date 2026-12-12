"use client";

import { useEffect, useState, type FormEvent } from "react";
import { usePolls } from "@/components/poll-provider";
import { PageIntro } from "@/components/ui";
import { api, ApiClientError } from "@/lib/browser-api";
import type { AppSettings } from "@/lib/types";

type SessionRow = { id: string; userAgent: string; createdAt: string; current: boolean };

export function SettingsView() {
  const { user, appSettings, prefs, updateProfile, updateAppSettings, changePassword, updatePrefs, signOut } = usePolls();
  const [name, setName] = useState(user?.name ?? "");
  const [app, setApp] = useState<AppSettings>(appSettings);
  const [days, setDays] = useState(String(prefs.defaultDurationDays));
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    void api<SessionRow[]>("auth/sessions").then((result) => {
      if (Array.isArray(result.data)) setSessions(result.data);
    });
  }, []);

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const duration = Number(days);
    if (name.trim().length < 2) {
      setError("Enter the name that should appear in the header.");
      return;
    }
    if (!Number.isInteger(duration) || duration < 1 || duration > 90) {
      setError("Default active length must be a whole number of days from 1 to 90.");
      return;
    }
    try {
      if (name.trim() !== user?.name) await updateProfile(name.trim());
      updatePrefs({ defaultDurationDays: duration });
      await updateAppSettings({
        appName: app.appName.trim(),
        tagline: app.tagline.trim(),
        supportEmail: app.supportEmail.trim(),
        allowRegistration: app.allowRegistration,
        maintenanceMode: app.maintenanceMode,
      });
      setMessage("Settings saved.");
    } catch (reason) {
      setError(reason instanceof ApiClientError ? reason.message : "Settings could not be saved.");
    }
  }

  async function savePassword(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const strong = newPassword.length >= 8 && newPassword.length <= 72 && /[a-z]/.test(newPassword) && /[A-Z]/.test(newPassword) && /[0-9]/.test(newPassword) && /[^A-Za-z0-9]/.test(newPassword);
    if (!strong) {
      setError("New password needs 8–72 characters with uppercase, lowercase, a number, and a symbol.");
      return;
    }
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setMessage("Password changed. Other devices were signed out.");
    } catch (reason) {
      setError(reason instanceof ApiClientError ? reason.message : "Password could not be changed.");
    }
  }

  async function revoke(session: SessionRow) {
    try {
      const result = await api<{ loggedOut?: boolean }>(`auth/sessions/${session.id}`, { method: "DELETE" });
      if (result.data?.loggedOut) {
        await signOut();
        return;
      }
      setSessions((current) => current.filter((item) => item.id !== session.id));
    } catch (reason) {
      setError(reason instanceof ApiClientError ? reason.message : "That session could not be closed.");
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <PageIntro
        eyebrow="Workspace"
        title="Settings"
        text="Your admin session stays on this browser until you log out. Passwords and the refresh token are not stored in the page."
      />
      {error && <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-600">{error}</p>}
      {message && <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p>}
      <form onSubmit={(event) => void saveProfile(event)} className="space-y-4 rounded-[24px] bg-white p-5 ring-1 ring-slate-100">
        <label className="block text-sm font-semibold text-slate-700">
          Display name
          <input value={name} onChange={(event) => setName(event.target.value)} className="mt-2 h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none focus:border-blue-500 focus:bg-white" />
        </label>
        <label className="block text-sm font-semibold text-slate-700">
          Email
          <input value={user?.email ?? ""} readOnly className="mt-2 h-12 w-full rounded-2xl border border-slate-200 bg-slate-100 px-4 text-sm text-slate-500" />
        </label>
        <label className="block text-sm font-semibold text-slate-700">
          App name
          <input value={app.appName} onChange={(event) => setApp({ ...app, appName: event.target.value })} className="mt-2 h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none focus:border-blue-500 focus:bg-white" />
        </label>
        <label className="block text-sm font-semibold text-slate-700">
          Tagline
          <input value={app.tagline} onChange={(event) => setApp({ ...app, tagline: event.target.value })} className="mt-2 h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none focus:border-blue-500 focus:bg-white" />
        </label>
        <label className="block text-sm font-semibold text-slate-700">
          Support email
          <input value={app.supportEmail} onChange={(event) => setApp({ ...app, supportEmail: event.target.value })} className="mt-2 h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none focus:border-blue-500 focus:bg-white" />
        </label>
        <label className="block text-sm font-semibold text-slate-700">
          Default active length (days)
          <input type="number" min={1} max={90} value={days} onChange={(event) => setDays(event.target.value)} className="mt-2 h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none focus:border-blue-500 focus:bg-white" />
        </label>
        <Switch label="Allow registration" checked={app.allowRegistration} onClick={() => setApp({ ...app, allowRegistration: !app.allowRegistration })} />
        <Switch label="Maintenance mode" checked={app.maintenanceMode} onClick={() => setApp({ ...app, maintenanceMode: !app.maintenanceMode })} />
        <Switch label="Show notices" checked={prefs.closingSoonAlerts} onClick={() => updatePrefs({ closingSoonAlerts: !prefs.closingSoonAlerts })} />
        <button type="submit" className="h-12 rounded-2xl bg-[#2f6bff] px-6 text-sm font-semibold text-white">
          Save settings
        </button>
      </form>

      <form onSubmit={(event) => void savePassword(event)} className="space-y-4 rounded-[24px] bg-white p-5 ring-1 ring-slate-100">
        <h2 className="text-base font-bold text-slate-900">Change password</h2>
        <p className="text-sm text-slate-500">This keeps the current browser signed in and signs out every other device.</p>
        <input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} placeholder="Current password" className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm" />
        <input type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="New password" className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm" />
        <button type="submit" className="h-12 rounded-2xl bg-slate-900 px-6 text-sm font-semibold text-white">
          Update password
        </button>
      </form>

      <section className="rounded-[24px] bg-white p-5 ring-1 ring-slate-100">
        <h2 className="text-base font-bold text-slate-900">Signed-in devices</h2>
        <ul className="mt-3 divide-y divide-slate-100">
          {sessions.map((session) => (
            <li key={session.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-800">{session.current ? "This browser" : session.userAgent}</p>
                <p className="text-xs text-slate-400">{session.current ? "Stays signed in until you log out" : session.userAgent}</p>
              </div>
              <button type="button" onClick={() => void revoke(session)} className="text-xs font-semibold text-rose-600">
                {session.current ? "Log out" : "Revoke"}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Switch({ label, checked, onClick }: { label: string; checked: boolean; onClick: () => void }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl bg-slate-50 px-4 py-3">
      <p className="text-sm font-semibold text-slate-800">{label}</p>
      <button type="button" role="switch" aria-checked={checked} onClick={onClick} className={`relative h-7 w-12 rounded-full transition ${checked ? "bg-[#2f6bff]" : "bg-slate-300"}`}>
        <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition ${checked ? "left-5" : "left-0.5"}`} />
      </button>
    </div>
  );
}
