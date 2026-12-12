"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PageIntro } from "@/components/ui";
import { api, ApiClientError } from "@/lib/browser-api";
import { formatWhen, grouped } from "@/lib/format";
import { usePolls } from "@/components/poll-provider";

type Account = {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  votesCast?: number;
  createdAt?: string;
};

export function UsersView() {
  const search = useSearchParams();
  const { user } = usePolls();
  const urlQuery = search.get("q") ?? "";
  const [query, setQuery] = useState(urlQuery);
  const [seenQuery, setSeenQuery] = useState(urlQuery);
  const [rows, setRows] = useState<Account[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);

  if (seenQuery !== urlQuery) {
    setSeenQuery(urlQuery);
    setQuery(urlQuery);
    setPage(1);
  }

  useEffect(() => {
    const handle = window.setTimeout(() => {
      const params = new URLSearchParams({ page: String(page), limit: "10" });
      if (query.trim()) params.set("q", query.trim().slice(0, 80));
      void api<Account[]>(`admin/users?${params.toString()}`)
        .then((result) => {
          setRows(Array.isArray(result.data) ? result.data : []);
          setTotal(result.meta?.total ?? 0);
          setError(null);
        })
        .catch((reason: unknown) => setError(reason instanceof ApiClientError ? reason.message : "Users could not be loaded."));
    }, 200);
    return () => window.clearTimeout(handle);
  }, [query, page]);

  async function setStatus(account: Account, status: "active" | "blocked") {
    try {
      await api(`admin/users/${account.id}`, { method: "PATCH", body: JSON.stringify({ status }) });
      setRows((current) => current.map((item) => (item.id === account.id ? { ...item, status } : item)));
      setError(null);
    } catch (reason) {
      setError(reason instanceof ApiClientError ? reason.message : "The account could not be updated.");
    }
  }

  return (
    <div className="space-y-5">
      <PageIntro
        eyebrow="Directory"
        title="Manage Users"
        text={`${grouped(total)} accounts match this view. Blocking someone ends their sessions immediately.`}
      />
      {error && <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-600">{error}</p>}
      <input
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setPage(1);
        }}
        placeholder="Search by name or email"
        className="h-12 w-full max-w-md rounded-2xl bg-white px-4 text-sm outline-none ring-1 ring-slate-200 focus:ring-blue-500/30"
      />
      <div className="overflow-hidden rounded-[24px] bg-white ring-1 ring-slate-100">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-400">
            <tr>
              <th className="px-5 py-3 font-semibold">Name</th>
              <th className="px-5 py-3 font-semibold">Role</th>
              <th className="px-5 py-3 font-semibold">Votes</th>
              <th className="px-5 py-3 font-semibold">Joined</th>
              <th className="px-5 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((account) => (
              <tr key={account.id} className="border-t border-slate-100">
                <td className="px-5 py-4">
                  <p className="font-semibold text-slate-800">{account.name}</p>
                  <p className="text-xs text-slate-400">{account.email}</p>
                </td>
                <td className="px-5 py-4 capitalize text-slate-600">{account.role}</td>
                <td className="px-5 py-4 font-semibold text-slate-700">{account.votesCast ?? 0}</td>
                <td className="px-5 py-4 text-slate-500">{account.createdAt ? formatWhen(account.createdAt) : "—"}</td>
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        account.status === "active" ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
                      }`}
                    >
                      {account.status === "active" ? "Active" : "Blocked"}
                    </span>
                    {account.id !== user?.id && (
                      <button
                        type="button"
                        onClick={() => void setStatus(account, account.status === "active" ? "blocked" : "active")}
                        className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                      >
                        {account.status === "active" ? "Block" : "Unblock"}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                  No accounts match that search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="flex justify-end gap-2 text-sm">
        <button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} className="rounded-xl bg-white px-3 py-2 font-semibold ring-1 ring-slate-200 disabled:opacity-40">
          Previous
        </button>
        <button type="button" disabled={page * 10 >= total} onClick={() => setPage((current) => current + 1)} className="rounded-xl bg-white px-3 py-2 font-semibold ring-1 ring-slate-200 disabled:opacity-40">
          Next
        </button>
      </div>
    </div>
  );
}
