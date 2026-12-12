"use client";

import { useEffect, useState } from "react";
import { DownloadIcon } from "@/components/icons";
import { PageIntro, StatusPill } from "@/components/ui";
import { api } from "@/lib/browser-api";
import { formatWhen, grouped, pollVotes } from "@/lib/format";
import type { Poll } from "@/lib/types";

type Report = {
  summary: { totalPolls: number; activePolls: number; totalVotes: number; averageVotes: number };
  items: unknown[];
};

export function ReportsView() {
  const [summary, setSummary] = useState<Report["summary"] | null>(null);
  const [polls, setPolls] = useState<Poll[]>([]);

  useEffect(() => {
    let cancel = false;
    void api<Report>("admin/reports/polls?phase=all&limit=50&page=1&sort=popular").then((result) => {
      if (cancel || !result.data) return;
      setSummary(result.data.summary);
      const rows = Array.isArray(result.data.items) ? result.data.items : [];
      setPolls(
        rows.flatMap((item) => {
          if (!item || typeof item !== "object") return [];
          const poll = item as Poll & { category?: { name?: string } | string };
          const categoryField = poll.category;
          const category =
            categoryField && typeof categoryField === "object"
              ? (categoryField as { name?: string }).name || "General"
              : String(categoryField || "General");
          return [{ ...poll, category, id: String(poll.id), totalVotes: poll.totalVotes ?? 0, options: poll.options ?? [] }];
        }),
      );
    });
    return () => {
      cancel = true;
    };
  }, []);

  function download() {
    const header = ["Title", "Category", "Status", "Active from", "Active until", "Votes"];
    const lines = polls.map((poll) => [poll.title, poll.category, poll.phase, formatWhen(poll.startsAt), formatWhen(poll.endsAt), String(pollVotes(poll))]);
    const csv = [header, ...lines].map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "e-survey-polls.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  const top = [...polls].sort((a, b) => pollVotes(b) - pollVotes(a)).slice(0, 5);

  return (
    <div className="space-y-5">
      <PageIntro
        eyebrow="Reports"
        title="Poll reports"
        text="Totals come from the survey API, including the active window on every poll."
        action={
          <button type="button" onClick={download} className="inline-flex h-12 items-center gap-2 rounded-2xl bg-[#2f6bff] px-5 text-sm font-semibold text-white shadow-lg shadow-blue-500/25">
            <DownloadIcon className="h-4 w-4" /> Download CSV
          </button>
        }
      />
      <div className="grid gap-4 md:grid-cols-3">
        <article className="rounded-[24px] bg-white p-5 ring-1 ring-slate-100">
          <p className="text-sm text-slate-500">Polls</p>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{summary ? grouped(summary.totalPolls) : "—"}</p>
        </article>
        <article className="rounded-[24px] bg-white p-5 ring-1 ring-slate-100">
          <p className="text-sm text-slate-500">Votes counted</p>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{summary ? grouped(summary.totalVotes) : "—"}</p>
        </article>
        <article className="rounded-[24px] bg-white p-5 ring-1 ring-slate-100">
          <p className="text-sm text-slate-500">Active now</p>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{summary ? grouped(summary.activePolls) : "—"}</p>
        </article>
      </div>
      <section className="rounded-[24px] bg-white p-5 ring-1 ring-slate-100">
        <h2 className="text-base font-bold text-slate-900">Top polls by votes</h2>
        <ul className="mt-3 divide-y divide-slate-100">
          {top.map((poll, index) => (
            <li key={poll.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-800">
                  {index + 1}. {poll.title}
                </p>
                <p className="text-xs text-slate-400">{poll.category}</p>
              </div>
              <p className="shrink-0 text-sm font-bold text-slate-700">{grouped(pollVotes(poll))}</p>
            </li>
          ))}
        </ul>
      </section>
      <div className="overflow-x-auto rounded-[24px] bg-white ring-1 ring-slate-100">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-400">
            <tr>
              <th className="px-5 py-3 font-semibold">Poll</th>
              <th className="px-5 py-3 font-semibold">Active from</th>
              <th className="px-5 py-3 font-semibold">Active until</th>
              <th className="px-5 py-3 font-semibold">Votes</th>
              <th className="px-5 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {polls.map((poll) => (
              <tr key={poll.id} className="border-t border-slate-100">
                <td className="px-5 py-4">
                  <p className="font-semibold text-slate-800">{poll.title}</p>
                  <p className="text-xs text-slate-400">{poll.category}</p>
                </td>
                <td className="px-5 py-4 text-slate-600">{formatWhen(poll.startsAt)}</td>
                <td className="px-5 py-4 text-slate-600">{formatWhen(poll.endsAt)}</td>
                <td className="px-5 py-4 font-semibold text-slate-700">{grouped(pollVotes(poll))}</td>
                <td className="px-5 py-4">
                  <StatusPill status={poll.phase} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
