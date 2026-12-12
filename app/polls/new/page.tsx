import type { Metadata } from "next";
import { PollForm } from "@/components/poll-form";

export const instant = false;
export const metadata: Metadata = { title: "Create Poll" };

export default function NewPollPage() {
  return <PollForm />;
}
