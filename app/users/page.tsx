import type { Metadata } from "next";
import { Suspense } from "react";
import { UsersView } from "@/components/users-view";

export const instant = false;
export const metadata: Metadata = { title: "Manage Users" };

export default function UsersPage() {
  return (
    <Suspense fallback={<div className="h-48 animate-pulse rounded-[24px] bg-white" />}>
      <UsersView />
    </Suspense>
  );
}
