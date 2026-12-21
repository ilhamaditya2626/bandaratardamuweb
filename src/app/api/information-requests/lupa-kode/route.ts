import { NextRequest, NextResponse } from "next/server";
import { listKodeByEmail } from "@/services/information.service";
import { sendLupaKodeEmail } from "@/lib/email";
import { cleanEmail } from "@/lib/sanitize";
import { clientIp } from "@/lib/rate-limit";
import { batasiPercobaan } from "@/lib/simple-limit";

// Lupa Kode: daftar kode dikirim ke email pemohon, tidak ditampilkan di layar.
// Jawaban selalu sama, sehingga orang lain tidak dapat menebak email mana yang pernah mengajukan permohonan.
const PESAN = "Jika email tersebut pernah dipakai untuk mengajukan permohonan, daftar kode sudah dikirim ke email tersebut.";

export async function POST(request: NextRequest) {
  const ip = clientIp(request) || "tanpa-ip";
  if (!batasiPercobaan(`lupa:${ip}`, 5, 60 * 60 * 1000)) {
    return NextResponse.json({ success: false, error: "Terlalu banyak permintaan. Coba lagi satu jam lagi." }, { status: 429 });
  }
  try {
    const body = await request.json().catch(() => ({}));
    let email: string;
    try {
      email = cleanEmail(body.email);
    } catch {
      return NextResponse.json({ success: false, error: "Email tidak valid." }, { status: 400 });
    }
    const daftar = (await listKodeByEmail(email)).filter((r) => r.kode);
    if (daftar.length) {
      sendLupaKodeEmail(
        email,
        daftar.map((r) => ({ kode: r.kode!, request_type: r.request_type, submitted_on: r.submitted_on }))
      ).catch((err) => console.error("Gagal mengirim email lupa kode:", err));
    }
    return NextResponse.json({ success: true, message: PESAN });
  } catch (error) {
    console.error("POST /api/information-requests/lupa-kode error:", error);
    return NextResponse.json({ success: false, error: "Permintaan belum dapat diproses. Coba lagi." }, { status: 500 });
  }
}
