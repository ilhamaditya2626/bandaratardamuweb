import { NextRequest, NextResponse } from "next/server";
import { createFeedback, listPublicFeedback } from "@/services/feedback.service";
import { InputValidationError, cleanField, cleanName } from "@/lib/sanitize";
import { RateLimitError, checkFeedbackLimit, clientIp, recordFeedback } from "@/lib/rate-limit";

// Daftar kritik dan saran untuk halaman publik, supaya transparan seperti ulasan.
export async function GET() {
  try {
    return NextResponse.json({ success: true, data: await listPublicFeedback() });
  } catch (error) {
    console.error("GET /api/feedback error:", error);
    return NextResponse.json({ success: false, data: [] }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Honeypot: jika kolom tersembunyi terisi, kiriman berasal dari bot dan tidak disimpan.
    if (typeof body.website === "string" && body.website.trim()) {
      return NextResponse.json({ success: true }, { status: 201 });
    }

    // Isian dibersihkan di backend: karakter khusus (< > ; " ' & `) dinetralkan
    // dan alamat web dijinakkan, sehingga skrip yang dikirim hanya tersimpan sebagai teks biasa.
    const name = cleanName(body.name, "Nama", 120);
    const message = cleanField(body.message, "Kritik dan saran", { required: true });

    if (!name || !message) {
      return NextResponse.json(
        { success: false, error: "Nama serta kritik dan saran wajib diisi" },
        { status: 400 },
      );
    }

    if (message.length > 2000) {
      return NextResponse.json(
        { success: false, error: "Kritik dan saran maksimal 2000 karakter" },
        { status: 400 },
      );
    }

    // Batas 3 kritik dan saran per jam dari alamat IP yang sama.
    const ip = clientIp(request);
    checkFeedbackLimit(ip);

    const feedback = await createFeedback({ name, message });
    recordFeedback(ip);

    return NextResponse.json({ success: true, data: feedback }, { status: 201 });
  } catch (error) {
    if (error instanceof InputValidationError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    if (error instanceof RateLimitError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 429 });
    }
    console.error("POST /api/feedback error:", error);
    return NextResponse.json(
      { success: false, error: "Gagal mengirim aspirasi" },
      { status: 500 },
    );
  }
}
