// Pilihan combo pada formulir permohonan dan keberatan informasi.
// Dipakai bersama oleh formulir (tampilan) dan server (pemeriksaan isian).

export const PILIHAN_PEKERJAAN = [
  "Pelajar/Mahasiswa",
  "PNS/ASN",
  "TNI/Polri",
  "Pegawai Swasta",
  "Wiraswasta",
  "Dosen/Peneliti",
  "Jurnalis/Media",
  "Lainnya",
] as const;

export const PILIHAN_INFORMASI = [
  "Jadwal Penerbangan",
  "Tarif Tiket Pesawat",
  "Data Penumpang (kedatangan dan keberangkatan)",
  "Data Maskapai dan Rute Penerbangan",
  "Fasilitas Bandara",
  "Profil dan Struktur Organisasi UPBU",
  "Data Kepegawaian",
  "Dokumen Informasi Berkala",
  "Dokumen Informasi Serta Merta",
  "Dokumen Informasi Setiap Saat",
  "Lainnya",
] as const;

// Kode permohonan: PI (permohonan) atau KB (keberatan), tahun, lalu 6 karakter acak, misalnya PI-2026-K7M4QX.
// Huruf dan angka yang mirip (O, 0, I, 1) tidak dipakai agar tidak salah ketik.
export const KARAKTER_KODE = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const FORMAT_KODE = /^(PI|KB)-\d{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/;
export const CONTOH_KODE = "PI-2026-K7M4QX";
