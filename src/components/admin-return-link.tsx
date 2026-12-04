"use client";

import Link from "next/link";
import { authClient } from "@/lib/auth-client";

// Menu "Dashboard Admin" di website publik. Hanya muncul bila sesi login
// Unit Kerja UPBU masih aktif, sehingga admin dapat kembali ke halaman admin
// tanpa mengetik /admin di alamat browser. Pengunjung biasa tidak melihatnya.
export function AdminReturnLink({ variant = "header" }: { variant?: "header" | "floating" }) {
  const { data: session, isPending } = authClient.useSession();
  if (isPending || !session) return null;

  if (variant === "floating") {
    return (
      <Link
        href="/admin"
        className="fixed bottom-24 right-4 z-[90] inline-flex items-center gap-2 rounded-full bg-[#facc15] px-4 py-2.5 text-sm font-semibold text-[#111827] shadow-lg lg:hidden"
      >
        <i className="fa-solid fa-gauge"></i>
        Dashboard Admin
      </Link>
    );
  }

  return (
    <Link
      href="/admin"
      title="Kembali ke Dashboard Admin"
      className="hidden items-center gap-2 rounded-full border border-[#facc15]/60 px-4 py-1.5 text-sm font-semibold text-[#facc15] transition hover:bg-[#facc15] hover:text-[#111827] lg:inline-flex"
    >
      <i className="fa-solid fa-gauge text-[12px]"></i>
      Dashboard Admin
    </Link>
  );
}
