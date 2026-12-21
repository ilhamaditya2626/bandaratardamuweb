import { and, eq, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import {
  divisi,
  feedbackSubmissions,
  flights,
  informationRequests,
  news,
  passengerStats,
  pegawai,
  publicDocuments,
  urgentInformation,
} from "@/db/schema";
import { decodeText } from "@/lib/sanitize";
import { BATAS_HARI_KERJA, hariKerjaSejak, sudahSelesai } from "@/lib/hari-kerja";

// Laporan untuk role Pimpinan. Output utama sistem informasi berupa laporan yang dapat difilter,
// dicetak, dan disimpan sebagai PDF untuk pelaporan ke pusat dan penilaian tahunan bandara.

export const JENIS_LAPORAN = [
  { key: "permohonan", judul: "Laporan Permohonan Informasi" },
  { key: "keberatan", judul: "Laporan Keberatan Informasi" },
  { key: "kritik-saran", judul: "Laporan Kritik dan Saran" },
  { key: "penerbangan-penumpang", judul: "Laporan Penerbangan dan Penumpang" },
  { key: "kinerja", judul: "Laporan Kinerja Pengelola" },
  { key: "rekapitulasi", judul: "Laporan Rekapitulasi Layanan Informasi Publik" },
  { key: "publikasi", judul: "Laporan Publikasi Informasi" },
  { key: "kepegawaian", judul: "Laporan Kepegawaian" },
] as const;

export type JenisLaporan = (typeof JENIS_LAPORAN)[number]["key"];

export type Laporan = {
  jenis: JenisLaporan;
  judul: string;
  periode: string;
  ringkasan: { label: string; nilai: string | number }[];
  kolom: string[];
  baris: (string | number)[][];
};

const NAMA_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

const LABEL_STATUS: Record<string, string> = {
  pending: "Menunggu",
  processing: "Sedang Diproses",
  accepted: "Diterima",
  rejected: "Ditolak",
};

function periodeTeks(tahun: number, bulan?: number) {
  return bulan ? `${NAMA_BULAN[bulan - 1]} ${tahun}` : `Tahun ${tahun}`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function filterPeriode(kolom: any, tahun: number, bulan?: number): SQL {
  const syarat = [sql`YEAR(${kolom}) = ${tahun}`];
  if (bulan) syarat.push(sql`MONTH(${kolom}) = ${bulan}`);
  return and(...syarat)!;
}

function tanggalWita(d: Date | string | null | undefined): string {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  return new Date(date.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

function potong(teks: string | null | undefined, maks = 90) {
  const t = decodeText(teks || "") || "";
  return t.length > maks ? `${t.slice(0, maks)}…` : t || "-";
}

// Lama proses dalam hari kerja: sampai tanggal selesai (bila sudah selesai) atau sampai hari ini.
function lamaProses(r: { submitted_on: string; status: string; updated_at: Date }) {
  return sudahSelesai(r.status) ? hariKerjaSejak(r.submitted_on, tanggalWita(r.updated_at)) : hariKerjaSejak(r.submitted_on);
}

function keteranganWaktu(r: { submitted_on: string; status: string; updated_at: Date }) {
  const lama = lamaProses(r);
  if (lama > BATAS_HARI_KERJA) return "Terlambat";
  return sudahSelesai(r.status) ? "Tepat Waktu" : "Dalam Proses";
}

async function ambilPermohonan(jenis: "information" | "objection" | null, tahun: number, bulan?: number) {
  const syarat = [filterPeriode(informationRequests.submitted_on, tahun, bulan)];
  if (jenis) syarat.push(eq(informationRequests.request_type, jenis));
  return db
    .select({
      kode: informationRequests.kode,
      request_type: informationRequests.request_type,
      submitted_on: informationRequests.submitted_on,
      name: informationRequests.name,
      information_detail: informationRequests.information_detail,
      objection_reason: informationRequests.objection_reason,
      kode_permohonan: informationRequests.kode_permohonan,
      status: informationRequests.status,
      updated_at: informationRequests.updated_at,
      ditangani_oleh: informationRequests.ditangani_oleh,
      petugas: pegawai.nama,
    })
    .from(informationRequests)
    .leftJoin(pegawai, eq(informationRequests.ditangani_oleh, pegawai.id))
    .where(and(...syarat))
    .orderBy(informationRequests.submitted_on);
}

async function laporanPermohonan(jenis: "permohonan" | "keberatan", tahun: number, bulan?: number): Promise<Laporan> {
  const rows = await ambilPermohonan(jenis === "permohonan" ? "information" : "objection", tahun, bulan);
  const hitung = (s: string) => rows.filter((r) => r.status === s).length;
  const selesai = rows.filter((r) => sudahSelesai(r.status));
  const rata = selesai.length ? (selesai.reduce((a, r) => a + lamaProses(r), 0) / selesai.length).toFixed(1) : "-";
  return {
    jenis,
    judul: jenis === "permohonan" ? "Laporan Permohonan Informasi" : "Laporan Keberatan Informasi",
    periode: periodeTeks(tahun, bulan),
    ringkasan: [
      { label: "Total Masuk", nilai: rows.length },
      { label: "Menunggu", nilai: hitung("pending") },
      { label: "Sedang Diproses", nilai: hitung("processing") },
      { label: "Diterima", nilai: hitung("accepted") },
      { label: "Ditolak", nilai: hitung("rejected") },
      { label: "Tepat Waktu", nilai: rows.filter((r) => keteranganWaktu(r) === "Tepat Waktu").length },
      { label: "Terlambat (> 10 hari kerja)", nilai: rows.filter((r) => keteranganWaktu(r) === "Terlambat").length },
      { label: "Rata-rata Lama Selesai (hari kerja)", nilai: rata },
    ],
    kolom:
      jenis === "permohonan"
        ? ["Kode", "Tanggal", "Nama Pemohon", "Rincian Informasi", "Status", "Petugas", "Lama (hari kerja)", "Keterangan"]
        : ["Kode", "Tanggal", "Nama Pemohon", "Kode Permohonan", "Alasan Keberatan", "Status", "Petugas", "Lama (hari kerja)", "Keterangan"],
    baris: rows.map((r) =>
      jenis === "permohonan"
        ? [r.kode || "-", r.submitted_on, potong(r.name, 40), potong(r.information_detail), LABEL_STATUS[r.status] || r.status, r.petugas || "-", lamaProses(r), keteranganWaktu(r)]
        : [r.kode || "-", r.submitted_on, potong(r.name, 40), r.kode_permohonan || "-", potong(r.objection_reason), LABEL_STATUS[r.status] || r.status, r.petugas || "-", lamaProses(r), keteranganWaktu(r)]
    ),
  };
}

async function laporanKritikSaran(tahun: number, bulan?: number): Promise<Laporan> {
  const rows = await db
    .select({
      created_at: feedbackSubmissions.created_at,
      name: feedbackSubmissions.name,
      message: feedbackSubmissions.message,
      status: feedbackSubmissions.status,
      petugas: pegawai.nama,
    })
    .from(feedbackSubmissions)
    .leftJoin(pegawai, eq(feedbackSubmissions.ditangani_oleh, pegawai.id))
    .where(filterPeriode(feedbackSubmissions.created_at, tahun, bulan))
    .orderBy(feedbackSubmissions.created_at);
  const label = (s: string) => (s === "ditangani" ? "Ditangani" : s === "disembunyikan" ? "Disembunyikan" : "Baru");
  return {
    jenis: "kritik-saran",
    judul: "Laporan Kritik dan Saran",
    periode: periodeTeks(tahun, bulan),
    ringkasan: [
      { label: "Total Masuk", nilai: rows.length },
      { label: "Sudah Ditangani", nilai: rows.filter((r) => r.status === "ditangani").length },
      { label: "Belum Ditangani", nilai: rows.filter((r) => r.status === "new").length },
      { label: "Disembunyikan dari Publik", nilai: rows.filter((r) => r.status === "disembunyikan").length },
    ],
    kolom: ["Tanggal", "Nama", "Kritik dan Saran", "Status", "Petugas"],
    baris: rows.map((r) => [tanggalWita(r.created_at), potong(r.name, 40), potong(r.message, 120), label(r.status), r.petugas || "-"]),
  };
}

async function laporanPenerbangan(tahun: number, bulan?: number): Promise<Laporan> {
  const kunci = (tanggal: string) => (bulan ? tanggal.slice(0, 10) : tanggal.slice(0, 7));
  const tampil = (k: string) => (bulan ? k : `${NAMA_BULAN[Number(k.slice(5, 7)) - 1]} ${k.slice(0, 4)}`);
  const data = new Map<string, { pd: number; pb: number; npd: number; npb: number }>();
  const ambil = (k: string) => {
    if (!data.has(k)) data.set(k, { pd: 0, pb: 0, npd: 0, npb: 0 });
    return data.get(k)!;
  };

  const penerbangan = await db
    .select({ tanggal: flights.flight_date, type: flights.type })
    .from(flights)
    .where(filterPeriode(flights.flight_date, tahun, bulan));
  for (const f of penerbangan) {
    const d = ambil(kunci(f.tanggal));
    if (f.type === "arrival") d.pd++;
    if (f.type === "departure") d.pb++;
  }

  const penumpang = await db
    .select({
      tanggal: passengerStats.date,
      flight_type: passengerStats.flight_type,
      pax_adult: passengerStats.pax_adult,
      pax_child: passengerStats.pax_child,
      passenger_count: passengerStats.passenger_count,
    })
    .from(passengerStats)
    .where(filterPeriode(passengerStats.date, tahun, bulan));
  for (const p of penumpang) {
    // Penumpang dihitung = dewasa + anak (bayi tidak dihitung), sama seperti halaman statistik penumpang.
    const rincian = Number(p.pax_adult ?? 0) + Number(p.pax_child ?? 0);
    const jumlah = rincian > 0 ? rincian : Math.max(0, Number(p.passenger_count ?? 0));
    const d = ambil(kunci(p.tanggal));
    if (p.flight_type === "arrival") d.npd += jumlah;
    if (p.flight_type === "departure") d.npb += jumlah;
  }

  const urut = [...data.entries()].sort(([a], [b]) => a.localeCompare(b));
  const total = urut.reduce((a, [, v]) => ({ pd: a.pd + v.pd, pb: a.pb + v.pb, npd: a.npd + v.npd, npb: a.npb + v.npb }), { pd: 0, pb: 0, npd: 0, npb: 0 });
  return {
    jenis: "penerbangan-penumpang",
    judul: "Laporan Penerbangan dan Penumpang",
    periode: periodeTeks(tahun, bulan),
    ringkasan: [
      { label: "Penerbangan Datang", nilai: total.pd },
      { label: "Penerbangan Berangkat", nilai: total.pb },
      { label: "Penumpang Datang", nilai: total.npd },
      { label: "Penumpang Berangkat", nilai: total.npb },
    ],
    kolom: [bulan ? "Tanggal" : "Bulan", "Penerbangan Datang", "Penerbangan Berangkat", "Penumpang Datang", "Penumpang Berangkat"],
    baris: urut.map(([k, v]) => [tampil(k), v.pd, v.pb, v.npd, v.npb]),
  };
}

async function laporanKinerja(tahun: number, bulan?: number): Promise<Laporan> {
  const permohonan = await ambilPermohonan(null, tahun, bulan);
  const kritik = await db
    .select({ status: feedbackSubmissions.status, petugas: pegawai.nama })
    .from(feedbackSubmissions)
    .leftJoin(pegawai, eq(feedbackSubmissions.ditangani_oleh, pegawai.id))
    .where(filterPeriode(feedbackSubmissions.created_at, tahun, bulan));

  const perPetugas = new Map<string, { ditangani: number; tepat: number; terlambat: number; proses: number; kritik: number }>();
  const ambil = (nama: string) => {
    if (!perPetugas.has(nama)) perPetugas.set(nama, { ditangani: 0, tepat: 0, terlambat: 0, proses: 0, kritik: 0 });
    return perPetugas.get(nama)!;
  };
  for (const r of permohonan) {
    const d = ambil(r.petugas || "Belum ditangani petugas");
    d.ditangani++;
    const ket = keteranganWaktu(r);
    if (ket === "Tepat Waktu") d.tepat++;
    else if (ket === "Terlambat") d.terlambat++;
    else d.proses++;
  }
  for (const k of kritik) {
    if (k.status === "ditangani") ambil(k.petugas || "Tanpa nama petugas").kritik++;
  }

  const tepat = permohonan.filter((r) => keteranganWaktu(r) === "Tepat Waktu").length;
  const terlambat = permohonan.filter((r) => keteranganWaktu(r) === "Terlambat").length;
  const selesai = permohonan.filter((r) => sudahSelesai(r.status)).length;
  return {
    jenis: "kinerja",
    judul: "Laporan Kinerja Pengelola",
    periode: periodeTeks(tahun, bulan),
    ringkasan: [
      { label: "Permohonan & Keberatan Masuk", nilai: permohonan.length },
      { label: "Sudah Selesai", nilai: selesai },
      { label: "Selesai Tepat Waktu", nilai: tepat },
      { label: "Terlambat (> 10 hari kerja)", nilai: terlambat },
      { label: "Persentase Tepat Waktu", nilai: selesai ? `${Math.round((tepat / selesai) * 100)}%` : "-" },
      { label: "Kritik & Saran Ditangani", nilai: kritik.filter((k) => k.status === "ditangani").length },
    ],
    kolom: ["Petugas", "Permohonan & Keberatan", "Tepat Waktu", "Terlambat", "Dalam Proses", "Kritik & Saran Ditangani"],
    baris: [...perPetugas.entries()].map(([nama, v]) => [nama, v.ditangani, v.tepat, v.terlambat, v.proses, v.kritik]),
  };
}

async function laporanRekapitulasi(tahun: number, bulan?: number): Promise<Laporan> {
  const rows = await ambilPermohonan(null, tahun, bulan);
  const bulanList = bulan ? [bulan] : Array.from({ length: 12 }, (_, i) => i + 1);
  const baris = bulanList.map((b) => {
    const isi = rows.filter((r) => Number(r.submitted_on.slice(5, 7)) === b);
    const pi = isi.filter((r) => r.request_type === "information");
    const selesai = pi.filter((r) => sudahSelesai(r.status));
    const rata = selesai.length ? (selesai.reduce((a, r) => a + lamaProses(r), 0) / selesai.length).toFixed(1) : "-";
    return [
      NAMA_BULAN[b - 1],
      pi.length,
      pi.filter((r) => r.status === "accepted").length,
      pi.filter((r) => r.status === "rejected").length,
      pi.filter((r) => !sudahSelesai(r.status)).length,
      isi.filter((r) => r.request_type === "objection").length,
      rata,
    ];
  });
  const pi = rows.filter((r) => r.request_type === "information");
  const selesai = pi.filter((r) => sudahSelesai(r.status));
  return {
    jenis: "rekapitulasi",
    judul: "Laporan Rekapitulasi Layanan Informasi Publik",
    periode: periodeTeks(tahun, bulan),
    ringkasan: [
      { label: "Permohonan Masuk", nilai: pi.length },
      { label: "Dikabulkan (Diterima)", nilai: pi.filter((r) => r.status === "accepted").length },
      { label: "Ditolak", nilai: pi.filter((r) => r.status === "rejected").length },
      { label: "Dalam Proses", nilai: pi.length - selesai.length },
      { label: "Keberatan Masuk", nilai: rows.filter((r) => r.request_type === "objection").length },
      {
        label: "Rata-rata Lama Penyelesaian (hari kerja)",
        nilai: selesai.length ? (selesai.reduce((a, r) => a + lamaProses(r), 0) / selesai.length).toFixed(1) : "-",
      },
    ],
    kolom: ["Bulan", "Permohonan Masuk", "Diterima", "Ditolak", "Dalam Proses", "Keberatan Masuk", "Rata-rata Lama (hari kerja)"],
    baris,
  };
}

async function laporanPublikasi(tahun: number, bulan?: number): Promise<Laporan> {
  const dokumen = await db
    .select({ category: publicDocuments.category })
    .from(publicDocuments)
    .where(filterPeriode(publicDocuments.created_at, tahun, bulan));
  const [berita] = await db.select({ n: sql<number>`COUNT(*)` }).from(news).where(filterPeriode(news.created_at, tahun, bulan));
  const [sertaMerta] = await db
    .select({ n: sql<number>`COUNT(*)` })
    .from(urgentInformation)
    .where(filterPeriode(urgentInformation.published_at, tahun, bulan));

  const perKategori = new Map<string, number>();
  for (const d of dokumen) perKategori.set(d.category, (perKategori.get(d.category) || 0) + 1);
  const baris: (string | number)[][] = [...perKategori.entries()].map(([k, n]) => ["Dokumen Publik", k, n]);
  baris.push(["Berita", "Berita dan Pengumuman", Number(berita?.n || 0)]);
  baris.push(["Informasi Serta Merta", "Pengumuman Serta Merta", Number(sertaMerta?.n || 0)]);
  return {
    jenis: "publikasi",
    judul: "Laporan Publikasi Informasi",
    periode: periodeTeks(tahun, bulan),
    ringkasan: [
      { label: "Dokumen Publik Diunggah", nilai: dokumen.length },
      { label: "Berita Dipublikasikan", nilai: Number(berita?.n || 0) },
      { label: "Informasi Serta Merta", nilai: Number(sertaMerta?.n || 0) },
    ],
    kolom: ["Jenis", "Kategori", "Jumlah"],
    baris,
  };
}

async function laporanKepegawaian(): Promise<Laporan> {
  const rows = await db
    .select({ divisi: divisi.nama, jabatan: pegawai.jabatan })
    .from(pegawai)
    .leftJoin(divisi, eq(pegawai.divisi_id, divisi.id));
  const kelompok = new Map<string, number>();
  for (const r of rows) {
    const k = `${r.divisi || "Tanpa Divisi"}|${r.jabatan || "-"}`;
    kelompok.set(k, (kelompok.get(k) || 0) + 1);
  }
  const daftarDivisi = new Set(rows.map((r) => r.divisi || "Tanpa Divisi"));
  return {
    jenis: "kepegawaian",
    judul: "Laporan Kepegawaian",
    periode: "Data saat ini",
    ringkasan: [
      { label: "Jumlah Pegawai Tercatat", nilai: rows.length },
      { label: "Jumlah Divisi", nilai: daftarDivisi.size },
    ],
    kolom: ["Divisi", "Jabatan", "Jumlah Pegawai"],
    baris: [...kelompok.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, n]) => [...k.split("|"), n]),
  };
}

export async function buatLaporan(jenis: JenisLaporan, tahun: number, bulan?: number): Promise<Laporan> {
  switch (jenis) {
    case "permohonan":
    case "keberatan":
      return laporanPermohonan(jenis, tahun, bulan);
    case "kritik-saran":
      return laporanKritikSaran(tahun, bulan);
    case "penerbangan-penumpang":
      return laporanPenerbangan(tahun, bulan);
    case "kinerja":
      return laporanKinerja(tahun, bulan);
    case "rekapitulasi":
      return laporanRekapitulasi(tahun, bulan);
    case "publikasi":
      return laporanPublikasi(tahun, bulan);
    case "kepegawaian":
      return laporanKepegawaian();
  }
}

// Ringkasan untuk dashboard pimpinan.
export async function ringkasanDashboard(tahun: number) {
  const [permohonan, keberatan, kinerja, kritik, penerbangan] = await Promise.all([
    laporanPermohonan("permohonan", tahun),
    laporanPermohonan("keberatan", tahun),
    laporanKinerja(tahun),
    laporanKritikSaran(tahun),
    laporanPenerbangan(tahun),
  ]);
  return { permohonan, keberatan, kinerja, kritik, penerbangan };
}
