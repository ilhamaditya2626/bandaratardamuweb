import { NextRequest, NextResponse } from "next/server";
import { findRequestByKodeEmail } from "@/services/information.service";
import { FORMAT_KODE } from "@/lib/ppid-options";
import { clientIp } from "@/lib/rate-limit";
import { batasiPercobaan } from "@/lib/simple-limit";
import { downloadFromDrive } from "@/lib/google-drive";
import { decryptFile, detectTypeFromBytes } from "@/lib/file-crypto";

export const runtime = "nodejs";

// Berkas jawaban dari petugas PPID, diunduh pemohon melalui Cek Status dengan kode dan email yang cocok.
export async function GET(request: NextRequest) {
  const ip = clientIp(request) || "tanpa-ip";
  if (!batasiPercobaan(`jawaban:${ip}`, 20, 15 * 60 * 1000)) {
    return new NextResponse("Terlalu banyak percobaan. Coba lagi nanti.", { status: 429 });
  }
  const { searchParams } = new URL(request.url);
  const kode = String(searchParams.get("kode") || "").trim().toUpperCase();
  const email = String(searchParams.get("email") || "").trim();
  if (!FORMAT_KODE.test(kode) || !email) return new NextResponse("Kode atau email tidak valid.", { status: 400 });

  const row = await findRequestByKodeEmail(kode, email);
  const url = row?.response_file_url || "";
  const match = url.match(/^\/api\/admin\/drive-file\/([a-zA-Z0-9_-]+)$/);
  if (!row || !match) return new NextResponse("Berkas jawaban belum tersedia.", { status: 404 });

  try {
    const file = await downloadFromDrive(match[1]);
    if (!file) return new NextResponse("Berkas jawaban tidak ditemukan.", { status: 404 });
    const buffer = decryptFile(file.buffer);
    const type = detectTypeFromBytes(buffer);
    const ext = type === "application/pdf" ? "pdf" : type.split("/")[1] || "bin";
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": type,
        "Content-Disposition": `attachment; filename="Jawaban-${row.kode}.${ext}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Gagal mengunduh berkas jawaban:", error);
    return new NextResponse("Berkas jawaban tidak dapat diunduh.", { status: 502 });
  }
}
