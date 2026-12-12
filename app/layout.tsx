import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Suspense } from "react";
import { PollProvider } from "@/components/poll-provider";
import { AdminShell } from "@/components/shell";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const instant = false;

export const metadata: Metadata = {
  title: {
    default: "Dashboard · E-Survey",
    template: "%s · E-Survey",
  },
  description: "E-Survey admin. Create polls and set the time they stay active.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.className} h-full`}>
      <body className="min-h-full antialiased">
        <PollProvider>
          <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading workspace…</div>}>
            <AdminShell>{children}</AdminShell>
          </Suspense>
        </PollProvider>
      </body>
    </html>
  );
}
