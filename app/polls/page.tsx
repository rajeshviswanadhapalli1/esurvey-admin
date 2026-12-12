import type { Metadata } from "next";
import { Suspense } from "react";
import { PollsView } from "@/components/polls-view";

export const instant = false;
export const metadata: Metadata = { title: "Manage Polls" };

export default function PollsPage() {
  return (
    <Suspense fallback={<div className="h-48 animate-pulse rounded-[24px] bg-white" />}>
      <PollsView />
    </Suspense>
  );
}
