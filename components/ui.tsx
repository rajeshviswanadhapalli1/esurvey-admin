import type { ComponentType, ReactNode } from "react";
import type { PollStatus } from "@/lib/types";
import { formatWhen } from "@/lib/format";
import { BookIcon, ChatIcon, ClapperIcon, LandmarkIcon, UsersIcon } from "@/components/icons";

const CATEGORY_LOOK: Record<string, { from: string; to: string; chip: string; icon: ComponentType<{ className?: string }> }> = {
  Politics: { from: "#3b82f6", to: "#1d4ed8", chip: "bg-blue-50 text-blue-700", icon: LandmarkIcon },
  Movies: { from: "#8b5cf6", to: "#6d28d9", chip: "bg-violet-50 text-violet-700", icon: ClapperIcon },
  Entertainment: { from: "#8b5cf6", to: "#6d28d9", chip: "bg-violet-50 text-violet-700", icon: ClapperIcon },
  Community: { from: "#14b8a6", to: "#0f766e", chip: "bg-teal-50 text-teal-700", icon: UsersIcon },
  General: { from: "#f59e0b", to: "#ea580c", chip: "bg-amber-50 text-amber-800", icon: ChatIcon },
  Trending: { from: "#f97316", to: "#c2410c", chip: "bg-orange-50 text-orange-700", icon: ClapperIcon },
  Education: { from: "#6366f1", to: "#4338ca", chip: "bg-indigo-50 text-indigo-700", icon: BookIcon },
};

function look(category: string) {
  return (
    CATEGORY_LOOK[category] ?? {
      from: "#3b82f6",
      to: "#1d4ed8",
      chip: "bg-blue-50 text-blue-700",
      icon: ChatIcon,
    }
  );
}

export function chipFor(category: string) {
  return look(category).chip;
}

export function CategoryThumb({ category, className = "h-12 w-12" }: { category: string; className?: string }) {
  const style = look(category);
  const Icon = style.icon;
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-2xl text-white shadow-sm ${className}`}
      style={{ background: `linear-gradient(145deg, ${style.from}, ${style.to})` }}
    >
      <Icon className="h-5 w-5" />
    </span>
  );
}

export function StatusPill({ status, pulse = false }: { status: PollStatus | null; pulse?: boolean }) {
  if (!status) {
    return <span className="inline-block h-7 w-16 animate-pulse rounded-full bg-slate-100" />;
  }
  const styles =
    status === "active"
      ? "bg-emerald-50 text-emerald-600"
      : status === "scheduled"
        ? "bg-amber-50 text-amber-700"
        : status === "draft"
          ? "bg-slate-100 text-slate-600"
          : "bg-violet-50 text-violet-600";
  const label = status === "active" ? "Active" : status === "scheduled" ? "Scheduled" : status === "draft" ? "Draft" : "Ended";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${styles}`}>
      {status === "active" && (
        <span className="relative flex h-1.5 w-1.5">
          {pulse && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />}
          <span className="relative h-1.5 w-1.5 rounded-full bg-emerald-500" />
        </span>
      )}
      {label}
    </span>
  );
}

export function When({ iso, clock }: { iso: string; clock: number | null }) {
  if (clock === null) return <span className="inline-block h-4 w-36 animate-pulse rounded bg-slate-100" />;
  return <>{formatWhen(iso)}</>;
}

export function PageIntro({
  eyebrow,
  title,
  text,
  action,
}: {
  eyebrow?: string;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">{eyebrow}</p>}
        <h1 className="text-[26px] font-extrabold tracking-tight text-slate-900">{title}</h1>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">{text}</p>
      </div>
      {action}
    </div>
  );
}
