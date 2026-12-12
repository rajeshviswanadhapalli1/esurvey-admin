"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { TrashIcon } from "@/components/icons";
import { usePolls } from "@/components/poll-provider";
import { usePollClock } from "@/components/use-now";
import { CategoryThumb, chipFor, StatusPill, When } from "@/components/ui";
import { ApiClientError } from "@/lib/browser-api";
import { languageOf } from "@/lib/language";
import {
  formatWhen,
  grouped,
  isoToLocalInput,
  leadingOption,
  pollStatus,
  pollVotes,
  shares,
  validateWindow,
  windowProgress,
  windowSummary,
} from "@/lib/format";

const COLORS = ["#3b82f6", "#8b5cf6", "#f59e0b", "#22c55e", "#ec4899", "#06b6d4"];

export function PollDetail() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { polls, clientReady, updateWindow, deletePoll, fetchPoll } = usePolls();
  const clock = usePollClock();
  const poll = polls.find((item) => item.id === params.id);
  const [saving, setSaving] = useState(false);
  const [lookupDone, setLookupDone] = useState(false);
  const [draft, setDraft] = useState<{ id: string; startsAt: string; endsAt: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const fetchRef = useRef(fetchPoll);
  const requested = useRef("");

  useEffect(() => {
    fetchRef.current = fetchPoll;
  }, [fetchPoll]);

  useEffect(() => {
    if (poll) {
      document.title = `${poll.title} · E-Survey`;
      return;
    }
    if (!clientReady || requested.current === params.id) return;
    requested.current = params.id;
    void fetchRef.current(params.id).finally(() => setLookupDone(true));
  }, [poll, clientReady, params.id]);

  if (!poll && (!clientReady || !lookupDone)) {
    return <div className="h-64 animate-pulse rounded-[24px] bg-white ring-1 ring-slate-100" />;
  }

  if (!poll) {
    return (
      <div className="rounded-[24px] bg-white px-6 py-16 text-center ring-1 ring-slate-100">
        <h1 className="text-2xl font-extrabold text-slate-900">This poll is not in the workspace.</h1>
        <Link href="/polls" className="mt-4 inline-block text-sm font-semibold text-blue-600">
          Back to polls
        </Link>
      </div>
    );
  }

  const savedStart = clock ? isoToLocalInput(poll.startsAt) : "";
  const savedEnd = clock ? isoToLocalInput(poll.endsAt) : "";
  const startsAt = draft?.id === poll.id ? draft.startsAt : savedStart;
  const endsAt = draft?.id === poll.id ? draft.endsAt : savedEnd;
  const tone = pollStatus(poll);
  const summary = clock === null ? null : windowSummary(poll.startsAt, poll.endsAt, clock);
  const progress = clock === null ? 0 : windowProgress(poll.startsAt, poll.endsAt, clock);
  const rows = shares(poll);
  const total = pollVotes(poll);
  const leader = leadingOption(poll);
  const unchanged = !clock || (startsAt === savedStart && endsAt === savedEnd);

  return (
    <div className="space-y-5">
      <Link href="/polls" className="text-sm font-semibold text-blue-600">
        ← All polls
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <CategoryThumb category={poll.category} className="h-14 w-14" />
          <div>
            <div className="flex flex-wrap gap-2">
              <p className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${chipFor(poll.category)}`}>
                {poll.category}
              </p>
              <p className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                {languageOf(poll.language).native} · {languageOf(poll.language).script}
              </p>
            </div>
            <h1 lang={poll.language} className="mt-2 max-w-3xl text-[26px] font-extrabold tracking-tight text-slate-900">
              {poll.title}
            </h1>
            {poll.description && <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">{poll.description}</p>}
          </div>
        </div>
        <StatusPill status={tone} pulse={tone === "active"} />
      </div>

      <section className="rounded-[24px] bg-[#f5f8ff] p-5 ring-1 ring-blue-100">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">Active time</p>
            <p className="mt-1 text-lg font-bold text-slate-900">{summary ? summary.detail : "Checking the window…"}</p>
          </div>
          <p className="text-sm font-semibold text-slate-600">{summary ? `Open for ${summary.length}` : ""}</p>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-white px-4 py-3">
            <p className="text-xs text-slate-400">Active from</p>
            <p className="font-semibold text-slate-800">
              <When iso={poll.startsAt} clock={clock} />
            </p>
          </div>
          <div className="rounded-2xl bg-white px-4 py-3">
            <p className="text-xs text-slate-400">Active until</p>
            <p className="font-semibold text-slate-800">
              <When iso={poll.endsAt} clock={clock} />
            </p>
          </div>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-blue-100">
          <div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500" style={{ width: `${Math.max(progress, tone === "scheduled" ? 0 : 4)}%` }} />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <section className="rounded-[24px] bg-white p-5 ring-1 ring-slate-100">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Choices</h2>
            <p className="text-sm text-slate-400">{grouped(total)} votes</p>
          </div>
          <ul className="space-y-4">
            {rows.map((option, index) => (
              <li key={option.id}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-800">{option.label}</span>
                  <span className="text-slate-500">
                    {option.pct}% · {grouped(option.votes)}
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full" style={{ width: `${option.pct}%`, background: COLORS[index % COLORS.length] }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-[24px] bg-white p-5 text-center ring-1 ring-slate-100">
          <h2 className="text-base font-bold text-slate-900">Leading choice</h2>
          <Donut rows={rows.map((row) => row.pct)} label={total === 0 ? "0%" : `${rows.find((row) => row.id === leader.id)?.pct ?? 0}%`} />
          <p className="font-semibold text-slate-800">{total === 0 ? "No votes yet" : leader.label}</p>
          <p className="mt-1 text-xs text-slate-400">Share of {grouped(total)} votes</p>
        </section>
      </div>

      <section className="rounded-[24px] bg-white p-5 ring-1 ring-slate-100">
        <h2 className="text-base font-bold text-slate-900">Change active time</h2>
        <p className="mt-1 text-sm text-slate-500">Update the window if this poll should open or close at a different time.</p>
        <form
          className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            const message = validateWindow(startsAt, endsAt);
            setError(message);
            if (message || saving) return;
            setSaving(true);
            void updateWindow(poll.id, startsAt, endsAt)
              .then(() => setDraft(null))
              .catch((error: unknown) => setError(error instanceof ApiClientError ? error.message : "The active time could not be saved."))
              .finally(() => setSaving(false));
          }}
        >
          <label className="text-sm font-semibold text-slate-700">
            Active from
            <input
              type="datetime-local"
              value={startsAt}
              onChange={(event) => setDraft({ id: poll.id, startsAt: event.target.value, endsAt })}
              className="mt-2 h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 text-sm"
            />
          </label>
          <label className="text-sm font-semibold text-slate-700">
            Active until
            <input
              type="datetime-local"
              value={endsAt}
              onChange={(event) => setDraft({ id: poll.id, startsAt, endsAt: event.target.value })}
              className="mt-2 h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 text-sm"
            />
          </label>
          <button
            type="submit"
            disabled={unchanged || !startsAt || !endsAt || saving}
            className="h-12 self-end rounded-2xl bg-[#2f6bff] px-5 text-sm font-semibold text-white disabled:opacity-40"
          >
            Save time
          </button>
        </form>
        {error && <p className="mt-3 text-sm font-medium text-rose-600">{error}</p>}
        {clock !== null && startsAt && endsAt && !validateWindow(startsAt, endsAt) && (
          <p className="mt-3 text-sm text-slate-500">
            Preview: {formatWhen(new Date(startsAt).toISOString())} – {formatWhen(new Date(endsAt).toISOString())}
          </p>
        )}
      </section>

      <section className="rounded-[24px] bg-white p-5 ring-1 ring-slate-100">
        {!confirming ? (
          <button type="button" onClick={() => setConfirming(true)} className="inline-flex items-center gap-2 text-sm font-semibold text-rose-600">
            <TrashIcon className="h-4 w-4" /> Remove this poll
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-slate-600">Remove this poll from the workspace?</p>
            <button
              type="button"
              onClick={() => {
                void deletePoll(poll.id).then(() => router.push("/polls"));
              }}
              className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Remove
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="text-sm font-semibold text-slate-500">
              Keep it
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

function Donut({ rows, label }: { rows: number[]; label: string }) {
  const slices = rows.reduce<Array<{ pct: number; color: string; offset: number }>>((items, pct, index) => {
    const offset = items.length === 0 ? 0 : items[items.length - 1].offset + items[items.length - 1].pct;
    return [...items, { pct, color: COLORS[index % COLORS.length], offset }];
  }, []);
  return (
    <div className="relative mx-auto my-4 h-40 w-40">
      <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
        <circle cx="18" cy="18" r="14" fill="none" stroke="#eef2ff" strokeWidth="4" />
        {slices.map((slice) => (
          <circle
            key={`${slice.color}-${slice.offset}`}
            cx="18"
            cy="18"
            r="14"
            fill="none"
            stroke={slice.color}
            strokeWidth="4"
            strokeDasharray={`${slice.pct} ${100 - slice.pct}`}
            strokeDashoffset={-slice.offset}
            pathLength={100}
          />
        ))}
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <span className="text-2xl font-extrabold text-slate-900">{label}</span>
      </div>
    </div>
  );
}
