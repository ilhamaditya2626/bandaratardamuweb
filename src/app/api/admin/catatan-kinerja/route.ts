import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getPeranAkun } from "@/lib/role-access";
import { InputValidationError, cleanField } from "@/lib/sanitize";
import { createCatatanKinerja, listCatatanKinerja } from "@/services/catatan-kinerja.service";
import { JENIS_LAPORAN } from "@/services/laporan.service";

// Catatan kinerja: ditulis oleh pimpinan, dibaca oleh admin di halaman admin. Tidak tampil di halaman publik.
export async function GET(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers }).catch(() => null);
  if (!session) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  try {
    return NextResponse.json({ success: true, data: await listCatatanKinerja() });
  } catch (error) {
    console.error("GET /api/admin/catatan-kinerja error:", error);
    return NextResponse.json({ success: false, error: "Gagal memuat catatan kinerja." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers }).catch(() => null);
  if (!session) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  if ((await getPeranAkun(session.user.id)) !== "pimpinan") {
    return NextResponse.json({ success: false, error: "Catatan kinerja hanya dapat ditulis oleh pimpinan." }, { status: 403 });
  }
  try {
    const body = await request.json().catch(() => ({}));
    const jenis = String(body.jenis_laporan || "");
    const judul = JENIS_LAPORAN.find((j) => j.key === jenis)?.judul;
    if (!judul) return NextResponse.json({ success: false, error: "Jenis laporan tidak dikenal." }, { status: 400 });
    const periode = cleanField(body.periode, "Periode", { required: true, maxLength: 20 })!;
    const isi = cleanField(body.isi, "Isi catatan", { required: true, maxLength: 2000 })!;
    await createCatatanKinerja({ user_id: session.user.id, jenis_laporan: judul, periode, isi });
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    if (error instanceof InputValidationError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    console.error("POST /api/admin/catatan-kinerja error:", error);
    return NextResponse.json({ success: false, error: "Gagal menyimpan catatan kinerja." }, { status: 500 });
  }
}
