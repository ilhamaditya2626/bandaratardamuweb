import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getPeranAkun } from "@/lib/role-access";
import { JENIS_LAPORAN, buatLaporan, ringkasanDashboard, type JenisLaporan } from "@/services/laporan.service";

// Laporan hanya dapat dibuka oleh akun dengan role Pimpinan.
export async function GET(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers }).catch(() => null);
  if (!session) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  if ((await getPeranAkun(session.user.id)) !== "pimpinan") {
    return NextResponse.json({ success: false, error: "Menu laporan khusus untuk pimpinan." }, { status: 403 });
  }
  try {
    const { searchParams } = new URL(request.url);
    const tahun = Number(searchParams.get("tahun")) || new Date().getFullYear();
    const bulanRaw = Number(searchParams.get("bulan"));
    const bulan = bulanRaw >= 1 && bulanRaw <= 12 ? bulanRaw : undefined;
    const jenis = searchParams.get("jenis") || "";

    if (jenis === "dashboard") {
      return NextResponse.json({ success: true, data: await ringkasanDashboard(tahun) });
    }
    if (!JENIS_LAPORAN.some((j) => j.key === jenis)) {
      return NextResponse.json({ success: false, error: "Jenis laporan tidak dikenal." }, { status: 400 });
    }
    return NextResponse.json({ success: true, data: await buatLaporan(jenis as JenisLaporan, tahun, bulan) });
  } catch (error) {
    console.error("GET /api/admin/laporan error:", error);
    return NextResponse.json({ success: false, error: "Gagal memuat laporan." }, { status: 500 });
  }
}
