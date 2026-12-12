"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { PlusIcon } from "@/components/icons";
import { usePolls } from "@/components/poll-provider";
import { usePollClock } from "@/components/use-now";
import { CategoryThumb, PageIntro, StatusPill, When } from "@/components/ui";
import { compact, pollStatus, pollVotes, windowProgress, windowSummary } from "@/lib/format";
import type { PollStatus, StatusFilter } from "@/lib/types";

const FILTERS: { id: StatusFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "scheduled", label: "Scheduled" },
  { id: "ended", label: "Ended" },
  { id: "draft", label: "Draft" },
];

const PAGE_SIZE = 8;

function readStatus(value: string | null): StatusFilter {
  if (value === "active" || value === "scheduled" || value === "ended" || value === "draft") return value;
  return "all";
}

export function PollsView() {
  const router = useRouter();
  const search = useSearchParams();
  const { polls, categories, clientReady } = usePolls();
  const clock = usePollClock();
  const status = readStatus(search.get("status"));
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"newest" | "votes" | "ending">("newest");
  const [page, setPage] = useState(0);
  const filterKey = `${status}|${category}|${query}|${sort}`;
  const [seenFilter, setSeenFilter] = useState(filterKey);
  if (seenFilter !== filterKey) {
    setSeenFilter(filterKey);
    setPage(0);
  }

  const counts = useMemo(() => {
    return {
      all: polls.length,
      active: polls.filter((poll) => pollStatus(poll) === "active").length,
      scheduled: polls.filter((poll) => pollStatus(poll) === "scheduled").length,
      ended: polls.filter((poll) => pollStatus(poll) === "ended").length,
      draft: polls.filter((poll) => pollStatus(poll) === "draft").length,
    };
  }, [polls]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const rows = polls.filter((poll) => {
      if (category !== "all" && poll.category !== category) return false;
      if (needle && !poll.title.toLowerCase().includes(needle)) return false;
      if (status !== "all" && pollStatus(poll) !== status) return false;
      return true;
    });
    return rows.sort((a, b) => {
      if (sort === "votes") return pollVotes(b) - pollVotes(a);
      if (sort === "ending") return new Date(a.endsAt).getTime() - new Date(b.endsAt).getTime();
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [polls, category, query, status, sort]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const visible = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  function chooseStatus(next: StatusFilter) {
    const params = new URLSearchParams(search.toString());
    if (next === "all") params.delete("status");
    else params.set("status", next);
    const queryString = params.toString();
    router.replace(queryString ? `/polls?${queryString}` : "/polls", { scroll: false });
  }

  return (
    <div className="space-y-5">
      <PageIntro
        eyebrow="Polls"
        title="Manage Polls"
        text="Every poll has an active window. It opens at the start time you set and closes when that time ends."
        action={
          <Link
            href="/polls/new"
            className="inline-flex h-12 items-center gap-2 rounded-2xl bg-[#2f6bff] px-5 text-sm font-semibold text-white shadow-lg shadow-blue-500/25"
          >
            <PlusIcon className="h-4 w-4" /> Create New Poll
          </Link>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((filter) => (
          <button
            key={filter.id}
            type="button"
            onClick={() => chooseStatus(filter.id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${
              status === filter.id ? "bg-slate-900 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"
            }`}
          >
            {filter.label}
            {counts ? ` (${counts[filter.id]})` : ""}
          </button>
        ))}
      </div>

      <div className="grid gap-3 rounded-[24px] bg-white p-4 ring-1 ring-slate-100 md:grid-cols-[1fr_180px_180px]">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search poll questions"
          className="h-11 rounded-2xl bg-slate-50 px-4 text-sm outline-none ring-1 ring-transparent focus:bg-white focus:ring-blue-500/20"
        />
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="h-11 rounded-2xl bg-slate-50 px-3 text-sm"
          aria-label="Filter by category"
        >
          <option value="all">All categories</option>
          {categories.map((item) => (
            <option key={item.id} value={item.name}>
              {item.name}
            </option>
          ))}
        </select>
        <select
          value={sort}
          onChange={(event) => setSort(event.target.value as "newest" | "votes" | "ending")}
          className="h-11 rounded-2xl bg-slate-50 px-3 text-sm"
          aria-label="Sort polls"
        >
          <option value="newest">Newest</option>
          <option value="votes">Most votes</option>
          <option value="ending">Ending soon</option>
        </select>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-[24px] bg-white px-6 py-16 text-center ring-1 ring-slate-100">
          <p className="text-lg font-bold text-slate-800">No polls match these filters.</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategory("all");
              chooseStatus("all");
            }}
            className="mt-3 text-sm font-semibold text-blue-600"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid gap-3">
          {visible.map((poll) => {
            const tone: PollStatus | null = clientReady ? pollStatus(poll) : null;
            const summary = clock === null ? null : windowSummary(poll.startsAt, poll.endsAt, clock);
            const progress = clock === null ? 0 : windowProgress(poll.startsAt, poll.endsAt, clock);
            return (
              <Link
                key={poll.id}
                href={`/polls/${poll.id}`}
                className="rounded-[24px] bg-white p-4 ring-1 ring-slate-100 transition hover:-translate-y-0.5 hover:shadow-lg"
              >
                <div className="flex items-start gap-3">
                  <CategoryThumb category={poll.category} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-blue-600">{poll.category}</p>
                        <h2 className="text-base font-bold text-slate-900">{poll.title}</h2>
                      </div>
                      <StatusPill status={tone} pulse={tone === "active"} />
                    </div>
                    <div className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
                      <div>
                        <p className="text-xs text-slate-400">Active from</p>
                        <p className="font-semibold text-slate-700">
                          <When iso={poll.startsAt} clock={clock} />
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">Active until</p>
                        <p className="font-semibold text-slate-700">
                          <When iso={poll.endsAt} clock={clock} />
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">Window</p>
                        <p className="font-semibold text-slate-700">{summary ? summary.detail : "Checking time…"}</p>
                      </div>
                    </div>
                    {tone === "active" && (
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-emerald-100">
                        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${progress}%` }} />
                      </div>
                    )}
                    <p className="mt-3 text-xs font-medium text-slate-400">{compact(pollVotes(poll))} votes</p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <div className="flex items-center justify-between text-sm text-slate-500">
        <p>
          Showing {filtered.length === 0 ? 0 : safePage * PAGE_SIZE + 1}–{Math.min(filtered.length, safePage * PAGE_SIZE + PAGE_SIZE)} of {filtered.length}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={safePage === 0}
            onClick={() => setPage((current) => Math.max(0, current - 1))}
            className="rounded-xl bg-white px-3 py-2 font-semibold ring-1 ring-slate-200 disabled:opacity-40"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={safePage >= pages - 1}
            onClick={() => setPage((current) => current + 1)}
            className="rounded-xl bg-white px-3 py-2 font-semibold ring-1 ring-slate-200 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
