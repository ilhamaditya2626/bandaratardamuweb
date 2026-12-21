import { NextRequest, NextResponse } from "next/server";
import { findEmailByKode, findRequestByKodeEmail } from "@/services/information.service";
import { CONTOH_KODE, FORMAT_KODE } from "@/lib/ppid-options";
import { clientIp } from "@/lib/rate-limit";
import { batasiPercobaan } from "@/lib/simple-limit";
import { BATAS_HARI_KERJA, hariKerjaSejak, sudahSelesai } from "@/lib/hari-kerja";

// Cek Status: pemohon memasukkan kode dan email untuk melihat status serta balasan petugas.
// Kode dan email harus cocok, sehingga orang lain tidak dapat melihat permohonan milik pemohon lain.
export async function POST(request: NextRequest) {
  const ip = clientIp(request) || "tanpa-ip";
  if (!batasiPercobaan(`status:${ip}`, 20, 15 * 60 * 1000)) {
    return NextResponse.json({ success: false, error: "Terlalu banyak percobaan. Coba lagi 15 menit lagi." }, { status: 429 });
  }
  try {
    const body = await request.json().catch(() => ({}));
    const kode = String(body.kode || "").trim().toUpperCase();
    const email = String(body.email || "").trim();
    if (!email) {
      return NextResponse.json({ success: false, error: "Email wajib diisi." }, { status: 400 });
    }
    if (!FORMAT_KODE.test(kode)) {
      return NextResponse.json({ success: false, error: `Format kode salah. Contoh: ${CONTOH_KODE}.` }, { status: 400 });
    }
    const pemilik = await findEmailByKode(kode);
    if (!pemilik) {
      return NextResponse.json({ success: false, error: "Kode tidak ditemukan." }, { status: 404 });
    }
    const row = await findRequestByKodeEmail(kode, email);
    if (!row) {
      return NextResponse.json({ success: false, error: "Email tidak sesuai dengan email saat mengajukan." }, { status: 404 });
    }
    const hariBerjalan = hariKerjaSejak(row.submitted_on);
    return NextResponse.json({
      success: true,
      data: {
        kode: row.kode,
        jenis: row.request_type === "objection" ? "Keberatan Informasi" : "Permohonan Informasi",
        tanggal: row.submitted_on,
        status: row.status,
        rincian: row.request_type === "objection" ? row.case_position || row.objection_reason : row.information_detail,
        kode_permohonan: row.kode_permohonan,
        balasan: row.admin_note || null,
        ada_berkas_jawaban: Boolean(row.response_file_url),
        hari_kerja_berjalan: sudahSelesai(row.status) ? null : hariBerjalan,
        batas_hari_kerja: BATAS_HARI_KERJA,
      },
    });
  } catch (error) {
    console.error("POST /api/information-requests/status error:", error);
    return NextResponse.json({ success: false, error: "Status belum dapat dicek. Coba lagi." }, { status: 500 });
  }
}
