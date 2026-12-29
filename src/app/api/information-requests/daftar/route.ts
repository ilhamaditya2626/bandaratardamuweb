import { NextResponse } from "next/server";
import { listPublicRequests } from "@/services/information.service";

// Daftar permohonan dan keberatan informasi untuk halaman publik (nama disamarkan, tanpa kode dan kontak).
export async function GET() {
  try {
    return NextResponse.json({ success: true, data: await listPublicRequests() });
  } catch (error) {
    console.error("GET /api/information-requests/daftar error:", error);
    return NextResponse.json({ success: false, data: [] }, { status: 500 });
  }
}
