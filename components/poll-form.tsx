"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ClockIcon, PlusIcon } from "@/components/icons";
import { usePolls } from "@/components/poll-provider";
import { usePollClock } from "@/components/use-now";
import { chipFor, StatusPill } from "@/components/ui";
import { ApiClientError } from "@/lib/browser-api";
import { keepScript, languageHint, languageOf, matchesLanguage, POLL_LANGUAGES, type PollLanguage } from "@/lib/language";
import {
  defaultWindow,
  formatDuration,
  formatWhen,
  uid,
  validateWindow,
  windowProgress,
  windowSummary,
} from "@/lib/format";

const PRESETS = [1, 3, 7, 14, 30];

type DraftOption = { key: string; label: string };

export function PollForm() {
  const router = useRouter();
  const { createPoll, prefs, categories } = usePolls();
  const clock = usePollClock();
  const [language, setLanguage] = useState<PollLanguage>("en");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [pending, setPending] = useState(false);
  const [options, setOptions] = useState<DraftOption[]>([
    { key: "choice-1", label: "" },
    { key: "choice-2", label: "" },
  ]);
  const [locked, setLocked] = useState<{ startsAt: string; endsAt: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (clock !== null && locked === null) {
    setLocked(defaultWindow(prefs.defaultDurationDays));
  }
  if (!categoryId && categories[0]) setCategoryId(categories[0].id);
  const categoryName = categories.find((item) => item.id === categoryId)?.name ?? "Poll";
  const selectedLanguage = languageOf(language);

  const startsAt = locked?.startsAt ?? "";
  const endsAt = locked?.endsAt ?? "";

  const windowError = startsAt && endsAt ? validateWindow(startsAt, endsAt) : null;
  const startMs = startsAt ? new Date(startsAt).getTime() : NaN;
  const endMs = endsAt ? new Date(endsAt).getTime() : NaN;
  const length = !Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs > startMs ? formatDuration(endMs - startMs) : null;
  const summary = clock !== null && !windowError && startsAt && endsAt ? windowSummary(new Date(startsAt).toISOString(), new Date(endsAt).toISOString(), clock) : null;
  const progress = clock !== null && summary ? windowProgress(new Date(startsAt).toISOString(), new Date(endsAt).toISOString(), clock) : 0;

  function chooseLanguage(next: PollLanguage) {
    setLanguage(next);
    setTitle((value) => keepScript(value, next));
    setDescription((value) => keepScript(value, next));
    setOptions((current) => current.map((option) => ({ ...option, label: keepScript(option.label, next) })));
    setError(null);
  }

  function writeTitle(value: string) {
    const next = keepScript(value, language);
    setTitle(next);
    if (next !== value) setError(languageHint(language));
  }

  function writeDescription(value: string) {
    const next = keepScript(value, language);
    setDescription(next);
    if (next !== value) setError(languageHint(language));
  }

  function writeChoice(key: string, value: string) {
    const next = keepScript(value, language);
    setOptions((current) => current.map((item) => (item.key === key ? { ...item, label: next } : item)));
    if (next !== value) setError(languageHint(language));
  }

  function applyPreset(days: number) {
    const start = startsAt ? new Date(startsAt) : new Date();
    if (Number.isNaN(start.getTime())) return;
    const end = new Date(start.getTime() + days * 86_400_000);
    const pad = (value: number) => String(value).padStart(2, "0");
    setLocked({
      startsAt,
      endsAt: `${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}T${pad(end.getHours())}:${pad(end.getMinutes())}`,
    });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const labels = options.map((option) => option.label.trim()).filter(Boolean);
    if (title.trim().length < 5) {
      setError("Write a poll question of at least 5 characters.");
      return;
    }
    const texts = [title, description, ...labels];
    if (texts.some((value) => value.trim() && !matchesLanguage(value, language))) {
      setError(languageHint(language));
      return;
    }
    if (!categoryId) {
      setError("Choose a category.");
      return;
    }
    if (labels.length < 2) {
      setError("Add at least two choices.");
      return;
    }
    const unique = new Set(labels.map((label) => label.toLowerCase()));
    if (unique.size !== labels.length) {
      setError("Each choice needs its own wording.");
      return;
    }
    const timeError = validateWindow(startsAt, endsAt);
    if (timeError) {
      setError(timeError);
      document.getElementById("active-time")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setPending(true);
    try {
      const poll = await createPoll({
        title,
        description,
        language,
        categoryId,
        options: labels,
        startsAt,
        endsAt,
      });
      router.push(`/polls/${poll.id}`);
    } catch (error) {
      setError(error instanceof ApiClientError ? error.message : "The poll could not be created.");
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="@container grid items-start gap-6 @4xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">New poll</p>
          <h1 className="text-[26px] font-extrabold tracking-tight text-slate-900">Create New Poll</h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
            Write the question, add the choices, and set the active time. Voters can respond only while the poll is open.
          </p>
        </div>

        {error && (
          <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
            {error}
          </p>
        )}

        <section className="rounded-[24px] bg-white p-5 ring-1 ring-slate-100">
          <p className="text-sm font-semibold text-slate-800">Language</p>
          <p className="mt-1 text-sm text-slate-500">{languageHint(language)}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {POLL_LANGUAGES.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => chooseLanguage(item.code)}
                className={`rounded-2xl px-4 py-2 text-left ${
                  language === item.code ? "bg-[#16357a] text-white" : "bg-slate-50 text-slate-700 ring-1 ring-slate-200"
                }`}
              >
                <span className="block text-sm font-semibold">{item.native}</span>
                <span className={`block text-xs ${language === item.code ? "text-blue-100" : "text-slate-400"}`}>
                  {item.name} · {item.script}
                </span>
              </button>
            ))}
          </div>
          <label className="mt-5 block text-sm font-semibold text-slate-800">
            Poll question
            <input
              lang={language}
              value={title}
              onChange={(event) => writeTitle(event.target.value)}
              placeholder={language === "te" ? "ప్రశ్నను తెలుగులో రాయండి" : language === "hi" ? "सवाल हिन्दी में लिखें" : "What should people decide?"}
              className="mt-2 h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-medium outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/15"
            />
          </label>
          <label className="mt-4 block text-sm font-semibold text-slate-800">
            Description
            <textarea
              lang={language}
              value={description}
              onChange={(event) => writeDescription(event.target.value)}
              rows={3}
              placeholder={language === "te" ? "ఓటర్లకు తెలుగులో వివరణ" : language === "hi" ? "वोटरों के लिए हिन्दी में विवरण" : "Optional context for voters"}
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/15"
            />
          </label>
          <p className="mt-4 text-sm font-semibold text-slate-800">Category</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {categories.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setCategoryId(item.id)}
                className={`rounded-full px-4 py-2 text-sm font-semibold ${
                  categoryId === item.id ? "bg-[#2f6bff] text-white" : chipFor(item.name)
                }`}
              >
                {item.name}
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-[24px] bg-white p-5 ring-1 ring-slate-100">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800">Choices</h2>
            <button
              type="button"
              disabled={options.length >= 10}
              onClick={() => setOptions((current) => [...current, { key: uid("choice"), label: "" }])}
              className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 disabled:text-slate-300"
            >
              <PlusIcon className="h-4 w-4" /> Add choice
            </button>
          </div>
          <div className="mt-3 space-y-2">
            {options.map((option, index) => (
              <div key={option.key} className="flex gap-2">
                <input
                  lang={language}
                  value={option.label}
                  onChange={(event) => writeChoice(option.key, event.target.value)}
                  placeholder={language === "te" ? `ఎంపిక ${index + 1}` : language === "hi" ? `विकल्प ${index + 1}` : `Choice ${index + 1}`}
                  className="h-12 flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/15"
                />
                <button
                  type="button"
                  disabled={options.length <= 2}
                  onClick={() => setOptions((current) => current.filter((item) => item.key !== option.key))}
                  className="rounded-2xl px-3 text-sm font-semibold text-slate-400 hover:text-rose-500 disabled:opacity-40"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </section>

        <section id="active-time" className="rounded-[24px] bg-[#f5f8ff] p-5 ring-1 ring-blue-100">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#2f6bff] text-white">
              <ClockIcon className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Active time <span className="text-rose-500">*</span>
              </h2>
              <p className="mt-1 text-sm leading-6 text-slate-500">
                Required for every poll. It stays active only between these times, then closes automatically.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {PRESETS.map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => applyPreset(days)}
                className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 ring-1 ring-blue-100 hover:text-blue-600"
              >
                {days} {days === 1 ? "day" : "days"}
              </button>
            ))}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-slate-700">
              Active from
              <input
                type="datetime-local"
                required
                value={startsAt}
                onChange={(event) => setLocked({ startsAt: event.target.value, endsAt })}
                className="mt-2 h-12 w-full rounded-2xl border border-blue-100 bg-white px-4 text-sm font-medium outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15"
              />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Active until
              <input
                type="datetime-local"
                required
                value={endsAt}
                onChange={(event) => setLocked({ startsAt, endsAt: event.target.value })}
                className="mt-2 h-12 w-full rounded-2xl border border-blue-100 bg-white px-4 text-sm font-medium outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15"
              />
            </label>
          </div>

          {windowError && startsAt && endsAt && (
            <p className="mt-3 text-sm font-medium text-rose-600">{windowError}</p>
          )}

          {summary && (
            <div className="mt-4 rounded-2xl bg-white p-4 ring-1 ring-blue-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusPill status={summary.tone} pulse />
                <p className="text-sm font-semibold text-slate-700">Open for {length}</p>
              </div>
              <p className="mt-2 text-sm text-slate-500">{summary.detail}</p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-blue-100">
                <div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500" style={{ width: `${progress}%` }} />
              </div>
              <p className="mt-2 text-xs text-slate-400">
                {formatWhen(new Date(startsAt).toISOString())} – {formatWhen(new Date(endsAt).toISOString())}
              </p>
            </div>
          )}
        </section>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={pending}
            className="h-12 rounded-2xl bg-[#2f6bff] px-6 text-sm font-semibold text-white shadow-lg shadow-blue-500/25 hover:bg-[#2457d6] disabled:opacity-60"
          >
            {pending ? "Saving…" : "Create poll"}
          </button>
          <Link href="/polls" className="grid h-12 place-items-center rounded-2xl px-5 text-sm font-semibold text-slate-500 hover:bg-slate-50">
            Cancel
          </Link>
        </div>
      </div>

      <aside className="@4xl:sticky @4xl:top-0">
        <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Voter preview</p>
        <div className="mx-auto w-full max-w-[340px] rounded-[40px] bg-slate-950 p-3 shadow-2xl">
          <div className="overflow-hidden rounded-[30px] bg-[#f3f6ff]">
            <div className="bg-gradient-to-br from-[#3b82f6] to-[#4f46e5] px-5 pb-12 pt-6 text-white">
              <p className="text-xs font-semibold text-white/80">
                {categoryName} · {selectedLanguage.native}
              </p>
              <p className="mt-4 text-lg font-extrabold leading-6">{title.trim() || "Your question appears here"}</p>
            </div>
            <div className="-mt-6 space-y-2 px-4 pb-5">
              <div className="rounded-3xl bg-white p-4 shadow-lg">
                {(options.some((option) => option.label.trim()) ? options : [{ key: "empty", label: "Choice" }]).map(
                  (option, index) => (
                    <div key={option.key} className="mb-2 flex items-center gap-3 rounded-2xl bg-slate-50 px-3 py-3 last:mb-0">
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                        {index + 1}
                      </span>
                      <span className="text-sm font-semibold text-slate-700">{option.label.trim() || `Choice ${index + 1}`}</span>
                    </div>
                  ),
                )}
                <div className="mt-4 rounded-2xl bg-blue-50 px-3 py-3 text-xs leading-5 text-blue-700">
                  {summary
                    ? `${summary.label} · ${formatWhen(new Date(startsAt).toISOString())} to ${formatWhen(new Date(endsAt).toISOString())}`
                    : "Set an active time to show voters when this poll is open."}
                </div>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </form>
  );
}
