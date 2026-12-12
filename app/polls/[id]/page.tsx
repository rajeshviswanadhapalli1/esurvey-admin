import type { Metadata } from "next";
import { PollDetail } from "@/components/poll-detail";

export const instant = false;
export const metadata: Metadata = { title: "Poll" };

export default function PollPage() {
  return <PollDetail />;
}
