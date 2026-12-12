"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ActivityChart } from "@/components/activity-chart";
import { usePolls } from "@/components/poll-provider";
import { usePollClock } from "@/components/use-now";
import { PageIntro, StatusPill } from "@/components/ui";
import { api } from "@/lib/browser-api";
import { grouped, pollStatus, windowSummary } from "@/lib/format";
import { RANGES, type Range } from "@/lib/types";

const MONTHS: Record<Range, 3 | 6 | 12> = {
  "Last 7 days": 3,
  "Last 30 days": 6,
  "This year": 12,
};

type Analytics = {
  chart: { labels: string[]; series: { key: string; label: string; color: string; data: number[] }[] };
  categoryBreakdown: { id: string; name: string; color: string; votes: number }[];
  topPolls: { id: string; title: string; votes: number; phase: string }[];
};

export function AnalyticsView() {
  const { polls } = usePolls();
  const clock = usePollClock();
  const [range, setRange] = useState<Range>("Last 30 days");
  const [report, setReport] = useState<Analytics | null>(null);

  useEffect(() => {
    let cancel = false;
    void api<Analytics>(`admin/analytics?months=${MONTHS[range]}`).then((result) => {
      if (!cancel && result.data) setReport(result.data);
    });
    return () => {
      cancel = true;
    };
  }, [range]);

  const politics = report?.chart.series.find((item) => item.key === "politics")?.data ?? [];
  const movies = report?.chart.series.find((item) => item.key === "movies")?.data ?? [];
  const maxVotes = Math.max(1, ...(report?.categoryBreakdown.map((item) => item.votes) ?? [1]));
  const closing = polls.filter((poll) => pollStatus(poll) === "active").sort((a, b) => new Date(a.endsAt).getTime() - new Date(b.endsAt).getTime());
  const upcoming = polls.filter((poll) => pollStatus(poll) === "scheduled").sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());

  return (
    <div className="space-y-5">
      <PageIntro eyebrow="Analytics" title="How polls are moving" text="Vote activity from the survey API, plus which live polls close next." />
      <div className="flex flex-wrap gap-2">
        {RANGES.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setRange(item)}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${range === item ? "bg-slate-900 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}
          >
            {item}
          </button>
        ))}
      </div>
      <section className="rounded-[24px] bg-white p-5 ring-1 ring-slate-100">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Poll Activity Overview</h2>
          <div className="flex gap-4 text-xs font-semibold text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <i className="h-2.5 w-2.5 rounded-full bg-[#3b82f6]" /> Politics
            </span>
            <span className="inline-flex items-center gap-1.5">
              <i className="h-2.5 w-2.5 rounded-full bg-[#8b5cf6]" /> Movies
            </span>
          </div>
        </div>
        <ActivityChart labels={report?.chart.labels ?? []} politics={politics} movies={movies} height={280} />
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-[24px] bg-white p-5 ring-1 ring-slate-100">
          <h2 className="text-base font-bold text-slate-900">Votes by category</h2>
          <ul className="mt-4 space-y-4">
            {(report?.categoryBreakdown ?? []).map((category) => (
              <li key={category.id}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-700">{category.name}</span>
                  <span className="text-slate-400">{grouped(category.votes)}</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full" style={{ width: `${(category.votes / maxVotes) * 100}%`, background: category.color }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section className="space-y-4">
          <article className="rounded-[24px] bg-white p-5 ring-1 ring-slate-100">
            <h2 className="text-base font-bold text-slate-900">Closing soon</h2>
            <ul className="mt-3 divide-y divide-slate-100">
              {closing.length === 0 && <li className="py-3 text-sm text-slate-500">No poll is active right now.</li>}
              {closing.map((poll) => (
                <li key={poll.id} className="flex items-center justify-between gap-3 py-3">
                  <Link href={`/polls/${poll.id}`} className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">{poll.title}</p>
                    <p className="text-xs text-emerald-600">{clock ? windowSummary(poll.startsAt, poll.endsAt, clock).detail : ""}</p>
                  </Link>
                  <StatusPill status="active" />
                </li>
              ))}
            </ul>
          </article>
          <article className="rounded-[24px] bg-white p-5 ring-1 ring-slate-100">
            <h2 className="text-base font-bold text-slate-900">Opens later</h2>
            <ul className="mt-3 divide-y divide-slate-100">
              {upcoming.length === 0 && <li className="py-3 text-sm text-slate-500">Nothing is scheduled.</li>}
              {upcoming.map((poll) => (
                <li key={poll.id} className="flex items-center justify-between gap-3 py-3">
                  <Link href={`/polls/${poll.id}`} className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">{poll.title}</p>
                    <p className="text-xs text-amber-600">{clock ? windowSummary(poll.startsAt, poll.endsAt, clock).detail : ""}</p>
                  </Link>
                  <StatusPill status="scheduled" />
                </li>
              ))}
            </ul>
          </article>
        </section>
      </div>
    </div>
  );
}
