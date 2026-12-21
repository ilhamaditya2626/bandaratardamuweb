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

export const FORMAT_KODE = /^(PI|KB)-\d{4}-\d{4}$/;
