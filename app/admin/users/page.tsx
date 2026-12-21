import { Suspense } from "react";
import type { Metadata } from "next";
import { UsersClient } from "./UsersClient";

export const metadata: Metadata = {
  title: "Users Management — Admin Portal",
};

export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-[#E2E8E2] bg-white p-10 text-center text-sm text-ink-muted">
          Memuat daftar pengguna...
        </div>
      }
    >
      <UsersClient />
    </Suspense>
  );
}
