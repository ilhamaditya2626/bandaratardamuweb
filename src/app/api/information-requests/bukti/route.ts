import { NextRequest, NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { findRequestByKodeEmail } from "@/services/information.service";
import { FORMAT_KODE } from "@/lib/ppid-options";
import { clientIp } from "@/lib/rate-limit";
import { batasiPercobaan } from "@/lib/simple-limit";

export const runtime = "nodejs";

const STATUS: Record<string, string> = {
  pending: "Menunggu",
  processing: "Sedang Diproses",
  accepted: "Diterima",
  rejected: "Ditolak",
};

// Bukti Permohonan (PDF) berisi kode dan ringkasan permohonan. Hanya untuk pemilik kode dan email.
export async function GET(request: NextRequest) {
  const ip = clientIp(request) || "tanpa-ip";
  if (!batasiPercobaan(`bukti:${ip}`, 20, 15 * 60 * 1000)) {
    return new NextResponse("Terlalu banyak percobaan. Coba lagi nanti.", { status: 429 });
  }
  const { searchParams } = new URL(request.url);
  const kode = String(searchParams.get("kode") || "").trim().toUpperCase();
  const email = String(searchParams.get("email") || "").trim();
  if (!FORMAT_KODE.test(kode) || !email) return new NextResponse("Kode atau email tidak valid.", { status: 400 });

  const row = await findRequestByKodeEmail(kode, email);
  if (!row) return new NextResponse("Kode tidak ditemukan atau email tidak sesuai.", { status: 404 });

  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]); // A4
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const biru = rgb(0.12, 0.31, 0.47);
  let y = 780;
  const tulis = (teks: string, opsi: { size?: number; tebal?: boolean; warna?: ReturnType<typeof rgb> } = {}) => {
    const size = opsi.size ?? 11;
    // Teks panjang dipotong per baris agar tidak keluar halaman.
    const kata = teks.replace(/[^\x20-\x7E]/g, " ").split(" ");
    let baris = "";
    for (const k of kata) {
      const coba = baris ? `${baris} ${k}` : k;
      if ((opsi.tebal ? bold : font).widthOfTextAtSize(coba, size) > 480) {
        page.drawText(baris, { x: 57, y, size, font: opsi.tebal ? bold : font, color: opsi.warna });
        y -= size + 6;
        baris = k;
      } else baris = coba;
    }
    if (baris) page.drawText(baris, { x: 57, y, size, font: opsi.tebal ? bold : font, color: opsi.warna });
    y -= size + 8;
  };

  const jenis = row.request_type === "objection" ? "KEBERATAN INFORMASI" : "PERMOHONAN INFORMASI";
  tulis(`BUKTI ${jenis}`, { size: 16, tebal: true, warna: biru });
  tulis("PPID Unit Penyelenggara Bandar Udara Kelas III Tardamu Sabu", { size: 11 });
  y -= 10;
  tulis(`Kode: ${row.kode}`, { size: 18, tebal: true, warna: biru });
  y -= 6;
  tulis(`Nama Pemohon: ${row.name}`);
  tulis(`Email: ${row.email}`);
  tulis(`Tanggal Pengajuan: ${row.submitted_on}`);
  tulis(`Status Saat Ini: ${STATUS[row.status] || row.status}`);
  if (row.request_type === "objection") {
    tulis(`Kode Permohonan yang Diajukan Keberatan: ${row.kode_permohonan || "-"}`);
    tulis(`Alasan Keberatan: ${row.objection_reason || "-"}`);
  } else {
    tulis(`Rincian Informasi: ${row.information_detail || "-"}`);
  }
  y -= 10;
  tulis("Permohonan diproses paling lambat 10 hari kerja sejak diterima.", { size: 10 });
  tulis("Status dapat dicek melalui menu Cek Status pada website dengan memasukkan kode dan email di atas.", { size: 10 });
  tulis(`Dicetak: ${new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 16).replace("T", " ")} WITA`, { size: 9 });

  const bytes = await doc.save();
  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="Bukti-${row.kode}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
