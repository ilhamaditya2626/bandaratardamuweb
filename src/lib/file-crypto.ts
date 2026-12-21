import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";

// Enkripsi berkas identitas pemohon (AES-256-GCM) sebelum disimpan di Google Drive.
// Berkas di Drive tidak dapat dibaca tanpa kunci dari server; berkas hanya dibuka kembali
// saat admin yang sudah login melihatnya di halaman admin.
// Kunci diambil dari FILE_ENCRYPTION_KEY, atau diturunkan dari BETTER_AUTH_SECRET bila belum diisi.
// PENTING: kunci tidak boleh diganti setelah ada berkas terenkripsi, karena berkas lama tidak bisa dibuka.

const PENANDA = Buffer.from("TDENC1"); // penanda berkas terenkripsi

function kunci(): Buffer {
  const sumber = process.env.FILE_ENCRYPTION_KEY || process.env.BETTER_AUTH_SECRET || "my-super-secret-key-at-least-32-characters-long";
  return createHash("sha256").update(sumber).digest();
}

export function encryptFile(data: Buffer): Buffer {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", kunci(), iv);
  const isi = Buffer.concat([cipher.update(data), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([PENANDA, iv, tag, isi]);
}

export function isEncryptedFile(data: Buffer): boolean {
  return data.length > PENANDA.length + 28 && data.subarray(0, PENANDA.length).equals(PENANDA);
}

export function decryptFile(data: Buffer): Buffer {
  if (!isEncryptedFile(data)) return data; // berkas lama yang belum dienkripsi
  const awal = PENANDA.length;
  const iv = data.subarray(awal, awal + 12);
  const tag = data.subarray(awal + 12, awal + 28);
  const isi = data.subarray(awal + 28);
  const decipher = createDecipheriv("aes-256-gcm", kunci(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(isi), decipher.final()]);
}

// Jenis berkas asli dikenali dari isinya setelah didekripsi.
export function detectTypeFromBytes(data: Buffer): string {
  if (data.subarray(0, 4).toString("latin1") === "%PDF") return "application/pdf";
  if (data[0] === 0xff && data[1] === 0xd8) return "image/jpeg";
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (data.subarray(0, 4).toString("latin1") === "RIFF" && data.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  return "application/octet-stream";
}
