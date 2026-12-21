// Pembersihan isian dari formulir publik sebelum disimpan ke basis data.
// 1) Alamat web (http://, https://, www., atau nama domain) "dijinakkan" sehingga tidak dapat diklik,
//    misalnya www.situs.com menjadi www[.]situs[.]com dan http:// menjadi hxxp[://].
// 2) Karakter khusus HTML dan query (& < > " ' ; `) diubah menjadi kode entitas HTML,
//    sehingga kode yang diketik (script, tag HTML, potongan query) hanya tersimpan sebagai teks biasa.

const URL_PATTERN =
  /\b(?:(?:https?|ftp):\/\/|www\.)[^\s<>"'`]+|\b(?:[a-z0-9-]+\.)+(?:com|net|org|id|co|io|info|xyz|me|ly|biz|site|online|app|link|top|tk|ru|cn|gov|edu|ac|go|or|my|sch|web)\b(?:\/[^\s<>"'`]*)?/gi;

const ENCODE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
  ";": "&#59;",
  "`": "&#96;",
};

const DECODE_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(ENCODE_MAP).map(([char, entity]) => [entity, char])
);

// Karakter kontrol tak terlihat (kecuali baris baru dan tab) dibuang.
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function defangUrls(text: string): string {
  return text.replace(URL_PATTERN, (match) =>
    match
      .replace(/^(h)tt(ps?)/i, "$1xx$2")
      .replace(/:\/\//, "[://]")
      .replace(/\./g, "[.]")
  );
}

export function neutralizeText(value: string): string {
  return defangUrls(value.replace(CONTROL_CHARS, "").trim()).replace(
    /[&<>"';`]/g,
    (char) => ENCODE_MAP[char]
  );
}

// Mengubah kode entitas kembali menjadi karakter agar tampil rapi di dashboard.
// Aman karena React selalu menampilkan teks sebagai teks, bukan sebagai kode HTML.
export function decodeText<T extends string | null | undefined>(value: T): T {
  if (typeof value !== "string") return value;
  return value.replace(/&(?:amp|lt|gt|quot|#39|#59|#96);/g, (entity) => DECODE_MAP[entity] ?? entity) as T;
}

export class InputValidationError extends Error {}

// Membersihkan satu isian. maxLength mengikuti panjang kolom pada basis data (dihitung setelah dibersihkan).
export function cleanField(
  raw: unknown,
  label: string,
  options: { maxLength?: number; required?: boolean } = {}
): string | null {
  const text = typeof raw === "string" ? raw : raw == null ? "" : String(raw);
  const cleaned = neutralizeText(text);
  if (!cleaned) {
    if (options.required) throw new InputValidationError(`${label} wajib diisi.`);
    return null;
  }
  if (options.maxLength && cleaned.length > options.maxLength) {
    throw new InputValidationError(`${label} terlalu panjang.`);
  }
  return cleaned;
}

const EMAIL_PATTERN = /^[^\s@<>"'`;]+@[^\s@<>"'`;]+\.[^\s@<>"'`;]+$/;

export function cleanEmail(raw: unknown, label = "Email"): string {
  const email = (typeof raw === "string" ? raw : "").trim();
  if (!email) throw new InputValidationError(`${label} wajib diisi.`);
  if (email.length > 255 || !EMAIL_PATTERN.test(email)) {
    throw new InputValidationError(`${label} tidak valid.`);
  }
  return email;
}

export function cleanDate(raw: unknown, label = "Tanggal"): string {
  const value = (typeof
    
    
    raw === "string" ? raw : "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(new Date(`${value}T00:00:00Z`).getTime())) {
    throw new InputValidationError(`${label} tidak valid.`);
  }
  return value;
}

// Nama: hanya huruf (termasuk huruf beraksen), spasi, titik, koma, tanda petik, dan strip,
// agar nama bergelar atau bersingkatan (misalnya "Mei Yanda M., S.Kom.") tetap dapat ditulis.
const NAME_PATTERN = /^[A-Za-zÀ-ÖØ-öø-ÿ\s.,'-]+$/;
export function cleanName(raw: unknown, label = "Nama", maxLength = 150): string {
  const value = (typeof raw === "string" ? raw : "").trim();
  if (!value) throw new InputValidationError(`${label} wajib diisi.`);
  if (!NAME_PATTERN.test(value) || !/[A-Za-zÀ-ÖØ-öø-ÿ]/.test(value)) {
    throw new InputValidationError(`${label} hanya boleh berisi huruf.`);
  }
  return cleanField(value, label, { required: true, maxLength })!;
}

// Nomor telepon: hanya angka (boleh diawali +62), diawali 08 / 62 / +62, total 10–13 digit untuk format 08.
export function cleanPhone(raw: unknown, label = "Nomor telepon"): string {
  const value = (typeof raw === "string" ? raw : "").replace(/[\s-]/g, "");
  if (!value) throw new InputValidationError(`${label} wajib diisi.`);
  if (!/^(\+62|62|0)8\d{8,11}$/.test(value)) {
    throw new InputValidationError(`${label} hanya boleh berisi angka, diawali 08 atau +62, dan terdiri atas 10–13 digit.`);
  }
  return value;
}

// Nomor identitas diperiksa sesuai jenis identitas yang dipilih.
const IDENTITY_RULES: Record<string, { pattern: RegExp; message: string }> = {
  KTP: { pattern: /^\d{16}$/, message: "NIK pada KTP harus terdiri atas 16 digit angka." },
  NPWP: { pattern: /^(\d{15}|\d{16})$/, message: "NPWP harus terdiri atas 15 atau 16 digit angka." },
  SIM: { pattern: /^\d{12,14}$/, message: "Nomor SIM harus terdiri atas 12–14 digit angka." },
  Paspor: { pattern: /^[A-Z]{1,2}\d{6,7}$/, message: "Nomor paspor harus diawali huruf lalu angka (contoh: A1234567)." },
};

export function cleanIdentity(rawType: unknown, rawNumber: unknown): { identity_type: string; identity_number: string } {
  const identity_type = typeof rawType === "string" ? rawType.trim() : "";
  const rule = IDENTITY_RULES[identity_type];
  if (!rule) throw new InputValidationError("Jenis identitas tidak valid.");
  // Titik, strip, dan spasi pada penulisan nomor (misalnya NPWP 12.345.678.9-012.000) diabaikan.
  const identity_number = (typeof rawNumber === "string" ? rawNumber : "").replace(/[\s.\-]/g, "").toUpperCase();
  if (!identity_number) throw new InputValidationError("Nomor identitas wajib diisi.");
  if (!rule.pattern.test(identity_number)) throw new InputValidationError(rule.message);
  return { identity_type, identity_number };
}

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuidV4(value: unknown): value is string {
  return typeof value === "string" && UUID_V4.test(value);
}
