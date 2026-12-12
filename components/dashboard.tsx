"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ActivityChart } from "@/components/activity-chart";
import {
  AnalyticsIcon,
  ArrowUpIcon,
  ChartIcon,
  CheckIcon,
  ChevronIcon,
  PlayIcon,
  PlusIcon,
  PollsIcon,
  UsersIcon,
} from "@/components/icons";
import { usePollClock } from "@/components/use-now";
import { CategoryThumb, StatusPill } from "@/components/ui";
import { api } from "@/lib/browser-api";
import { compact, windowSummary } from "@/lib/format";
import type { ActivitySeries, DashboardSnapshot, PollStatus, Range } from "@/lib/types";
import { RANGES } from "@/lib/types";

const RANGE_QUERY: Record<Range, { days: 7 | 30 | 90; months: 3 | 6 | 12 }> = {
  "Last 7 days": { days: 7, months: 3 },
  "Last 30 days": { days: 30, months: 6 },
  "This year": { days: 90, months: 12 },
};

export function Dashboard() {
  const clock = usePollClock();
  const [range, setRange] = useState<Range>("Last 30 days");
  const [menuOpen, setMenuOpen] = useState(false);
  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(null);
  const [series, setSeries] = useState<ActivitySeries>({ labels: [], politics: [], movies: [] });
  const query = RANGE_QUERY[range];

  useEffect(() => {
    let cancel = false;
    Promise.all([
      api<DashboardSnapshot>(`admin/dashboard?days=${query.days}`),
      api<{ chart: { labels: string[]; series: { key: string; data: number[] }[] } }>(`admin/analytics?months=${query.months}`),
    ])
      .then(([dashboard, analytics]) => {
        if (cancel) return;
        if (dashboard.data) setSnapshot(dashboard.data);
        const chart = analytics.data?.chart;
        const politics = chart?.series.find((item) => item.key === "politics")?.data ?? [];
        const movies = chart?.series.find((item) => item.key === "movies")?.data ?? [];
        setSeries({ labels: chart?.labels ?? [], politics, movies });
      })
      .catch(() => {
        if (!cancel) setSnapshot(null);
      });
    return () => {
      cancel = true;
    };
  }, [query.days, query.months]);

  const cards = [
    card("Total Polls", snapshot?.totalPolls, "/polls", <ChartIcon className="h-6 w-6" />, "bg-[#3b82f6] shadow-blue-500/30", "from-white to-[#eef4ff]"),
    card("Total Users", snapshot?.totalUsers, "/users", <UsersIcon className="h-6 w-6" />, "bg-[#8b5cf6] shadow-violet-500/30", "from-white to-[#f4f0ff]"),
    card("Total Votes", snapshot?.totalVotes, "/reports", <CheckIcon className="h-6 w-6" />, "bg-[#22c55e] shadow-emerald-500/30", "from-white to-[#ecfdf3]"),
    card("Active Polls", snapshot?.activePolls, "/polls?status=active", <PlayIcon className="h-6 w-6" />, "bg-[#f97316] shadow-orange-500/30", "from-white to-[#fff4eb]"),
  ];

  return (
    <div className="@container space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[22px] font-extrabold tracking-tight text-slate-900">Dashboard Overview</h1>
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-slate-500 hover:bg-slate-50"
            aria-expanded={menuOpen}
          >
            {range}
            <ChevronIcon className="h-4 w-4" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-2xl border border-slate-100 bg-white py-1 shadow-xl">
              {RANGES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setRange(item);
                    setMenuOpen(false);
                  }}
                  className={`block w-full px-4 py-2.5 text-left text-sm hover:bg-slate-50 ${item === range ? "font-semibold text-blue-600" : "text-slate-600"}`}
                >
                  {item}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-4 @md:grid-cols-2 @4xl:grid-cols-4">
        {cards.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className={`rounded-[24px] bg-gradient-to-br ${item.wash} p-5 shadow-[0_16px_40px_-28px_rgba(15,23,42,0.45)] ring-1 ring-slate-100 transition hover:-translate-y-0.5`}
          >
            <span className={`grid h-12 w-12 place-items-center rounded-2xl text-white shadow-lg ${item.iconClass}`}>{item.icon}</span>
            <p className="mt-4 text-sm font-medium text-slate-500">{item.label}</p>
            <div className="mt-1 flex items-end justify-between gap-2">
              {item.value === null ? (
                <span className="inline-block h-9 w-12 animate-pulse rounded-lg bg-slate-200/70" />
              ) : (
                <p className="text-[32px] font-extrabold leading-none tracking-tight text-slate-900">{item.value}</p>
              )}
              {item.trend !== null && (
                <span className={`inline-flex items-center gap-0.5 text-sm font-semibold ${item.trend < 0 ? "text-rose-500" : "text-emerald-500"}`}>
                  <ArrowUpIcon className={`h-3.5 w-3.5 ${item.trend < 0 ? "rotate-180" : ""}`} />
                  {item.trend > 0 ? "+" : ""}
                  {item.trend}%
                </span>
              )}
            </div>
          </Link>
        ))}
      </div>

      <div className="grid items-stretch gap-4 @4xl:grid-cols-12">
        <section className="rounded-[24px] bg-white p-5 shadow-[0_16px_40px_-28px_rgba(15,23,42,0.35)] ring-1 ring-slate-100 @4xl:col-span-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900">Poll Activity Overview</h2>
            <div className="flex items-center gap-4 text-xs font-semibold text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <i className="h-2.5 w-2.5 rounded-full bg-[#3b82f6]" /> Politics
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="h-2.5 w-2.5 rounded-full bg-[#8b5cf6]" /> Movies
              </span>
            </div>
          </div>
          <ActivityChart labels={series.labels} politics={series.politics} movies={series.movies} />
        </section>

        <section className="rounded-[24px] bg-white p-5 shadow-[0_16px_40px_-28px_rgba(15,23,42,0.35)] ring-1 ring-slate-100 @4xl:col-span-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Recent Polls</h2>
            <Link href="/polls" className="text-sm font-semibold text-[#3b82f6]">
              See All →
            </Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {(snapshot?.recentPolls ?? []).map((poll) => {
              const summary = clock === null ? null : windowSummary(poll.startsAt, poll.endsAt, clock);
              return (
                <li key={poll.id}>
                  <Link href={`/polls/${poll.id}`} className="flex items-center gap-3 py-3">
                    <CategoryThumb category={poll.category || "General"} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-slate-800">{poll.title}</span>
                      <span className="mt-0.5 block text-xs text-slate-400">
                        {poll.category || "Poll"}
                        {summary ? ` · ${summary.detail}` : ""}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-xs font-medium text-slate-400">{compact(poll.votes)} Votes</span>
                      <span className="mt-1 block">
                        <StatusPill status={poll.phase as PollStatus} pulse={poll.phase === "active"} />
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
            {snapshot && snapshot.recentPolls.length === 0 && <li className="py-6 text-sm text-slate-500">No polls yet.</li>}
          </ul>
        </section>

        <section className="flex flex-col rounded-[24px] bg-white p-5 shadow-[0_16px_40px_-28px_rgba(15,23,42,0.35)] ring-1 ring-slate-100 @4xl:col-span-3">
          <h2 className="text-base font-bold text-slate-900">Quick Actions</h2>
          <div className="mt-4 flex flex-col gap-3">
            <Action href="/polls/new" className="bg-gradient-to-r from-[#3b82f6] to-[#2563eb] text-white shadow-lg shadow-blue-500/25" icon={<PlusIcon className="h-4 w-4" />}>
              Create New Poll
            </Action>
            <Action href="/polls" className="bg-gradient-to-r from-[#8b5cf6] to-[#7c3aed] text-white shadow-lg shadow-violet-500/25" icon={<PollsIcon className="h-4 w-4" />}>
              Manage Polls
            </Action>
            <Action href="/reports" className="bg-gradient-to-r from-[#38bdf8] to-[#0ea5e9] text-white shadow-lg shadow-sky-500/25" icon={<AnalyticsIcon className="h-4 w-4" />}>
              View Reports
            </Action>
            <Action href="/users" className="bg-gradient-to-r from-[#bfdbfe] to-[#93c5fd] text-[#0f2744]" icon={<UsersIcon className="h-4 w-4" />}>
              Manage Users
            </Action>
          </div>
          <p className="mt-auto pt-4 text-xs leading-5 text-slate-400">
            A poll is live only between the start and end you set. It opens and closes on its own.
          </p>
        </section>
      </div>
    </div>
  );
}

function card(label: string, metric: { value: number; changePercent: number } | undefined, href: string, icon: ReactNode, iconClass: string, wash: string) {
  return {
    label,
    value: metric ? compact(metric.value) : null,
    trend: metric ? metric.changePercent : null,
    href,
    icon,
    iconClass,
    wash,
  };
}

function Action({ href, className, icon, children }: { href: string; className: string; icon: ReactNode; children: ReactNode }) {
  return (
    <Link href={href} className={`flex h-12 items-center justify-center gap-2 rounded-2xl text-sm font-semibold ${className}`}>
      {icon}
      {children}
    </Link>
  );
}
