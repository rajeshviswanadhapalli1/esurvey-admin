import type { Poll, PollStatus } from "@/lib/types";

export function pollVotes(poll: Poll) {
  return poll.totalVotes;
}

export function voteTotal(polls: Poll[]) {
  return polls.reduce((sum, poll) => sum + pollVotes(poll), 0);
}

export function compact(value: number) {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000) return `${sign}${trim(abs / 1_000_000)}M`;
  if (abs >= 1_000) return `${sign}${trim(abs / 1_000)}K`;
  return String(value);
}

function trim(value: number) {
  const fixed = value >= 100 ? value.toFixed(0) : value.toFixed(1);
  return fixed.replace(/\.0$/, "");
}

export function grouped(value: number) {
  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function pollStatus(poll: Poll, now?: number): PollStatus {
  if (poll.phase === "draft" || poll.phase === "scheduled" || poll.phase === "active" || poll.phase === "ended") {
    return poll.phase;
  }
  const clock = now ?? Date.now();
  const start = new Date(poll.startsAt).getTime();
  const end = new Date(poll.endsAt).getTime();
  if (clock < start) return "scheduled";
  if (clock > end) return "ended";
  return "active";
}

export function formatDuration(ms: number) {
  const minutes = Math.max(1, Math.floor(Math.abs(ms) / 60000));
  const days = Math.floor(minutes / (60 * 24));
  const hours = Math.floor((minutes % (60 * 24)) / 60);
  const mins = minutes % 60;
  if (days > 0 && hours > 0) return `${days}d ${hours}h`;
  if (days > 0) return `${days} day${days === 1 ? "" : "s"}`;
  if (hours > 0 && mins > 0) return `${hours}h ${mins}m`;
  if (hours > 0) return `${hours} hour${hours === 1 ? "" : "s"}`;
  return `${mins} min`;
}

export function formatWhen(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function windowProgress(startsAt: string, endsAt: string, now: number) {
  const start = new Date(startsAt).getTime();
  const end = new Date(endsAt).getTime();
  if (now <= start) return 0;
  if (now >= end) return 100;
  return ((now - start) / (end - start)) * 100;
}

export function windowSummary(startsAt: string, endsAt: string, now: number) {
  const start = new Date(startsAt).getTime();
  const end = new Date(endsAt).getTime();
  const length = formatDuration(end - start);
  if (now < start) {
    return {
      tone: "scheduled" as const,
      label: "Scheduled",
      detail: `Opens in ${formatDuration(start - now)}`,
      length,
    };
  }
  if (now > end) {
    return {
      tone: "ended" as const,
      label: "Ended",
      detail: `Closed ${formatDuration(now - end)} ago`,
      length,
    };
  }
  return {
    tone: "active" as const,
    label: "Active",
    detail: `${formatDuration(end - now)} left`,
    length,
  };
}

export function validateWindow(startsAt: string, endsAt: string) {
  if (!startsAt || !endsAt) {
    return "Active time is required. Choose when the poll opens and when it closes.";
  }
  const start = new Date(startsAt).getTime();
  const end = new Date(endsAt).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) {
    return "Enter a valid start and end time.";
  }
  if (end <= start) return "The end time has to be later than the start time.";
  if (end - start < 5 * 60 * 1000) return "Keep the poll active for at least 5 minutes.";
  if (end - start > 366 * 24 * 60 * 60 * 1000) {
    return "Active time cannot be longer than 366 days.";
  }
  return null;
}

export function isoToLocalInput(iso: string) {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function localDayStart(date = new Date()) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy.getTime();
}

export function defaultWindow(days: number) {
  const start = new Date();
  start.setSeconds(0, 0);
  const end = new Date(start.getTime() + Math.max(1, days) * 86_400_000);
  return {
    startsAt: isoToLocalInput(start.toISOString()),
    endsAt: isoToLocalInput(end.toISOString()),
  };
}

export function shares(poll: Poll) {
  return poll.options.map((option) => ({ ...option, pct: option.percentage }));
}

export function leadingOption(poll: Poll) {
  return [...poll.options].sort((a, b) => b.votes - a.votes)[0];
}

export function uid(prefix = "id") {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}`;
}
