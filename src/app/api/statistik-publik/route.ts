import { NextResponse } from "next/server";
import { buatLaporan } from "@/services/laporan.service";

// Statistik ringkas untuk halaman publik (hanya angka, tanpa data pribadi), dihitung otomatis dari data sistem.
export async function GET() {
  try {
    const tahun = new Date(Date.now() + 8 * 3600 * 1000).getUTCFullYear();
    const [permohonan, keberatan, kritik, penerbangan, publikasi] = await Promise.all([
      buatLaporan("permohonan", tahun),
      buatLaporan("keberatan", tahun),
      buatLaporan("kritik-saran", tahun),
      buatLaporan("penerbangan-penumpang", tahun),
      buatLaporan("publikasi", tahun),
    ]);
    const nilai = (lap: { ringkasan: { label: string; nilai: string | number }[] }, label: string) =>
      Number(lap.ringkasan.find((r) => r.label === label)?.nilai || 0);
    return NextResponse.json({
      success: true,
      data: {
        tahun,
        permohonan_masuk: nilai(permohonan, "Total Masuk"),
        permohonan_diproses: nilai(permohonan, "Sedang Diproses"),
        permohonan_menunggu: nilai(permohonan, "Menunggu"),
        permohonan_selesai: nilai(permohonan, "Diterima") + nilai(permohonan, "Ditolak"),
        keberatan_masuk: nilai(keberatan, "Total Masuk"),
        kritik_saran_masuk: nilai(kritik, "Total Masuk"),
        berita: nilai(publikasi, "Berita Dipublikasikan"),
        penumpang_datang: nilai(penerbangan, "Penumpang Datang"),
        penumpang_berangkat: nilai(penerbangan, "Penumpang Berangkat"),
      },
    });
  } catch (error) {
    console.error("GET /api/statistik-publik error:", error);
    return NextResponse.json({ success: false, error: "Statistik belum dapat dimuat." }, { status: 500 });
  }
}
