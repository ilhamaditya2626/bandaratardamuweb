// Perhitungan hari kerja (Senin–Jumat) dalam zona waktu WITA untuk batas 10 hari kerja PPID.

export const BATAS_HARI_KERJA = 10;

function hariIniWita(): string {
  return new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

// Jumlah hari kerja yang sudah lewat sejak tanggal masuk (hari masuk tidak dihitung).
export function hariKerjaSejak(tanggalMasuk: string, sampai: string = hariIniWita()): number {
  if (!/^\d{4}-\d{2}-\d{2}/.test(tanggalMasuk || "")) return 0;
  const mulai = new Date(`${tanggalMasuk.slice(0, 10)}T00:00:00Z`);
  const akhir = new Date(`${sampai.slice(0, 10)}T00:00:00Z`);
  let jumlah = 0;
  for (let d = new Date(mulai); d < akhir; ) {
    d.setUTCDate(d.getUTCDate() + 1);
    const hari = d.getUTCDay();
    if (hari !== 0 && hari !== 6) jumlah++;
  }
  return jumlah;
}

export function sudahSelesai(status: string) {
  return status === "accepted" || status === "rejected";
}

// Permohonan/keberatan yang belum selesai dan sudah lewat 10 hari kerja.
export function lewatBatas(tanggalMasuk: string, status: string): boolean {
  return !sudahSelesai(status) && hariKerjaSejak(tanggalMasuk) > BATAS_HARI_KERJA;
}
