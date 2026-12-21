import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isUuidV4 } from "@/lib/sanitize";
import { DocumentUploadError, saveUploadedDocument } from "@/lib/document-upload";
import { setResponseFile } from "@/services/information.service";

// Petugas mengunggah berkas jawaban atas permohonan/keberatan. Berkas disimpan terenkripsi di Google Drive.
export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers }).catch(() => null);
  if (!session) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  try {
    const form = await request.formData();
    const id = String(form.get("id") || "");
    const file = form.get("file");
    if (!isUuidV4(id)) return NextResponse.json({ success: false, error: "ID tidak valid" }, { status: 400 });
    if (!(file instanceof File) || !file.size) {
      return NextResponse.json({ success: false, error: "Pilih berkas jawaban terlebih dahulu." }, { status: 400 });
    }
    const url = await saveUploadedDocument(file, "ppid");
    await setResponseFile(id, url);
    return NextResponse.json({ success: true, url });
  } catch (error) {
    if (error instanceof DocumentUploadError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    console.error("POST /api/admin/information-requests/jawaban error:", error);
    return NextResponse.json({ success: false, error: "Berkas jawaban gagal diunggah." }, { status: 500 });
  }
}
