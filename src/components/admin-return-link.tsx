"use client";

import Link from "next/link";
import { authClient } from "@/lib/auth-client";

// Tombol "Dashboard Admin" di website publik. Hanya muncul bila sesi login
// Unit Kerja UPBU masih aktif, sehingga admin dapat kembali ke halaman admin
// tanpa mengetik /admin di alamat browser. Pengunjung biasa tidak melihatnya.
// Tombol dibuat melayang di pojok kiri bawah agar tidak menggeser menu header.
export function AdminReturnLink({ variant = "floating" }: { variant?: "header" | "floating" }) {
  const { data: session, isPending } = authClient.useSession();
  if (variant !== "floating" || isPending || !session) return null;

  return (
    <Link
      href="/admin"
      title="Kembali ke Dashboard Admin"
      className="fixed bottom-24 left-4 z-[90] inline-flex items-center gap-2 rounded-full bg-[#facc15] px-4 py-2.5 text-sm font-semibold text-[#111827] shadow-lg transition hover:bg-[#eab308] lg:bottom-6 lg:left-6"
    >
      <i className="fa-solid fa-gauge"></i>
      Dashboard Admin
    </Link>
  );
}
