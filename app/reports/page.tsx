import type { Metadata } from "next";
import { ReportsView } from "@/components/reports-view";

export const instant = false;
export const metadata: Metadata = { title: "Reports" };

export default function ReportsPage() {
  return <ReportsView />;
}
