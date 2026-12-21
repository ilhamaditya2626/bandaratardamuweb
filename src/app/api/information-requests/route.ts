import { NextRequest, NextResponse } from "next/server";
import { createInformationRequest, findEmailByKode, requestStats } from "@/services/information.service";
import { CONTOH_KODE, FORMAT_KODE, PILIHAN_INFORMASI, PILIHAN_PEKERJAAN } from "@/lib/ppid-options";
import { saveUploadedDocument, DocumentUploadError } from "@/lib/document-upload";
import { notifyNewInformationRequest } from "@/lib/telegram";
import { sendRequestCodeEmail } from "@/lib/email";
import { InputValidationError, cleanDate, cleanEmail, cleanField, cleanIdentity, cleanName, cleanPhone, decodeText } from "@/lib/sanitize";
import { RateLimitError, checkRequestLimit } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const year = searchParams.get("year") || undefined;
  const month = searchParams.get("month") || undefined;
  return NextResponse.json({ success: true, data: await requestStats(year, month) });
}

export async function POST(request: NextRequest) {
  try {
    const form = await request.formData();

    // Honeypot: kolom tersembunyi yang tidak terlihat oleh manusia. Jika terisi, kiriman berasal dari bot.
    if (String(form.get("website") || "").trim()) {
      return NextResponse.json({ success: true, message: "Permohonan berhasil dikirim ke PPID." }, { status: 201 });
    }

    const request_type = String(form.get("request_type") || "");
    if (!["information", "objection"].includes(request_type)) {
      return NextResponse.json({ success: false, error: "Jenis pengajuan tidak valid." }, { status: 400 });
    }

    // Semua isian dibersihkan di backend: karakter khusus dinetralkan dan alamat web dijinakkan.
    // Panjang maksimal mengikuti panjang kolom pada tabel information_requests.
    const name = cleanName(form.get("name"), "Nama", 150);
    const email = cleanEmail(form.get("email"));
    const phone = cleanPhone(form.get("phone"));
    const address = cleanField(form.get("address"), "Alamat", { required: true })!;
    // Pekerjaan dipilih dari daftar; jika memilih "Lainnya", pekerjaan diketik sendiri.
    const occupationChoice = String(form.get("occupation") || "");
    if (!(PILIHAN_PEKERJAAN as readonly string[]).includes(occupationChoice)) {
      throw new InputValidationError("Pilih pekerjaan dari daftar yang tersedia.");
    }
    const occupation =
      occupationChoice === "Lainnya"
        ? cleanField(form.get("occupation_other"), "Pekerjaan lainnya", { required: true, maxLength: 150 })!
        : occupationChoice;
    const { identity_type, identity_number } = cleanIdentity(form.get("identity_type"), form.get("identity_number"));
    const institution = cleanField(form.get("institution"), "Instansi", { maxLength: 255 });
    // Rincian informasi: jenis informasi dipilih dari daftar, lalu dilengkapi keterangan (misalnya periode data).
    let information_detail: string | null = null;
    if (request_type === "information") {
      const category = String(form.get("information_category") || "");
      if (!(PILIHAN_INFORMASI as readonly string[]).includes(category)) {
        throw new InputValidationError("Pilih rincian informasi dari daftar yang tersedia.");
      }
      const keterangan = cleanField(form.get("information_detail"), "Keterangan rincian informasi", { required: true });
      information_detail = `${category}: ${keterangan}`;
    }
    const purpose = cleanField(form.get("purpose"), "Tujuan penggunaan");
    const objection_reason = cleanField(form.get("objection_reason"), "Alasan keberatan", { maxLength: 255 });
    const objection_reason_other = cleanField(form.get("objection_reason_other"), "Alasan lain");
    const case_position = cleanField(form.get("case_position"), "Kasus posisi");
    const submitted_on = cleanDate(form.get("submitted_on"), "Tanggal pengajuan");

    // Pemohon wajib menyetujui pernyataan penggunaan data pribadi.
    if (form.get("consent") !== "on") {
      throw new InputValidationError("Centang pernyataan persetujuan penggunaan data terlebih dahulu.");
    }

    // Keberatan hanya dapat diajukan atas permohonan yang pernah diajukan dengan email yang sama.
    let kode_permohonan: string | null = null;
    if (request_type === "objection") {
      const kode = String(form.get("kode_permohonan") || "").trim().toUpperCase();
      if (!FORMAT_KODE.test(kode) || !kode.startsWith("PI-")) {
        throw new InputValidationError(`Format kode permohonan salah. Contoh: ${CONTOH_KODE}.`);
      }
      const permohonan = await findEmailByKode(kode);
      if (!permohonan || permohonan.request_type !== "information") {
        throw new InputValidationError("Kode permohonan tidak ditemukan.");
      }
      if (String(permohonan.email || "").toLowerCase() !== email.toLowerCase()) {
        throw new InputValidationError("Email tidak sesuai dengan email saat mengajukan permohonan.");
      }
      kode_permohonan = kode;
    }

    // Batas 3 permohonan per 24 jam untuk email yang sama atau nomor identitas yang sama.
    await checkRequestLimit(email, identity_number, 3);

    const identity = form.get("identity_file");
    if (!(identity instanceof File) || !identity.size) {
      return NextResponse.json({ success: false, error: "Foto identitas wajib diunggah." }, { status: 400 });
    }

    // Berkas diperiksa isinya (magic bytes), bukan hanya nama atau jenis yang dikirim peramban.
    const identity_file_url = await saveUploadedDocument(identity, "ppid", "umum", { watermark: true });
    const support = form.get("supporting_file");
    const supporting_file_url = support instanceof File && support.size ? await saveUploadedDocument(support, "ppid") : null;

    const created = await createInformationRequest({
      request_type,
      email,
      name,
      phone,
      address,
      occupation,
      identity_type,
      identity_number,
      identity_file_url,
      institution,
      information_detail,
      purpose,
      supporting_file_url,
      kode_permohonan,
      objection_reason,
      objection_reason_other,
      case_position,
      submitted_on,
    });

    // Kirim notifikasi Telegram ke grup admin secara asinkron tanpa memblokir respon.
    // Teks dikembalikan ke bentuk biasa (alamat web tetap dijinakkan); Telegram meng-escape HTML sendiri.
    notifyNewInformationRequest({
      request_type,
      name: decodeText(name),
      phone: decodeText(phone),
      email,
      occupation: decodeText(occupation),
      institution: decodeText(institution),
      information_detail: decodeText(information_detail),
      purpose: decodeText(purpose),
      objection_reason: decodeText(objection_reason),
      objection_reason_other: decodeText(objection_reason_other),
      case_position: decodeText(case_position),
      submitted_on,
    }).catch((err) => console.error("Gagal mengirim notifikasi Telegram:", err));

    // Kirim kode ke email pemohon secara asinkron agar formulir tidak menunggu proses email.
    sendRequestCodeEmail({
      to: email,
      name: decodeText(name),
      kode: created.kode,
      request_type,
    }).catch((err) => console.error("Gagal mengirim email kode permohonan:", err));

    return NextResponse.json(
      { success: true, message: "Permohonan berhasil dikirim ke PPID.", kode: created.kode },
      { status: 201 }
    );
  } catch (e) {
    if (e instanceof InputValidationError) {
      return NextResponse.json({ success: false, error: e.message }, { status: 400 });
    }
    if (e instanceof RateLimitError) {
      return NextResponse.json({ success: false, error: e.message }, { status: 429 });
    }
    // Catat penyebab di log server tanpa memasukkan data pribadi pemohon ke log.
    console.error("POST /api/information-requests error:", e);
    return NextResponse.json(
      { success: false, error: e instanceof DocumentUploadError ? e.message : "Permohonan gagal dikirim." },
      { status: e instanceof DocumentUploadError ? 400 : 500 }
    );
  }
}
