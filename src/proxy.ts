import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getPeranAkun } from "@/lib/role-access";

// Pembatas akses berdasarkan role, dijalankan sebelum halaman atau API admin dibuka.
// - Pimpinan hanya boleh membuka dashboard dan laporan pimpinan; halaman kelola data ditolak.
// - Admin pengelola tidak membuka halaman laporan pimpinan.
// Login tetap satu halaman; setelah login, pimpinan otomatis diarahkan ke dashboard pimpinan.

const AREA_PIMPINAN = ["/admin/pimpinan", "/api/admin/laporan", "/api/admin/catatan-kinerja"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  let session = null;
  try {
    session = await auth.api.getSession({ headers: request.headers });
  } catch {
    session = null;
  }
  // Belum login: halaman dan API admin sendiri yang mengarahkan ke login atau menolak.
  if (!session) return NextResponse.next();

  const peran = await getPeranAkun(session.user.id).catch(() => "admin" as const);
  const isApi = pathname.startsWith("/api/");
  const diAreaPimpinan = AREA_PIMPINAN.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (peran === "pimpinan" && !diAreaPimpinan) {
    if (isApi) return NextResponse.json({ success: false, error: "Akun pimpinan hanya dapat melihat laporan." }, { status: 403 });
    return NextResponse.redirect(new URL("/admin/pimpinan", request.url));
  }

  // Admin pengelola boleh membaca catatan kinerja, tetapi tidak membuka laporan pimpinan.
  const khususPimpinan = pathname.startsWith("/admin/pimpinan") || pathname.startsWith("/api/admin/laporan");
  if (peran === "admin" && khususPimpinan) {
    if (isApi) return NextResponse.json({ success: false, error: "Menu laporan khusus untuk pimpinan." }, { status: 403 });
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/api/admin/:path*"],
};
