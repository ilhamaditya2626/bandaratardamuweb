// Pembatas sederhana per alamat IP di memori server, untuk mencegah orang menebak-nebak kode.
const catatan = new Map<string, number[]>();

export function batasiPercobaan(kunci: string, maks: number, jendelaMs: number): boolean {
  const sekarang = Date.now();
  const daftar = (catatan.get(kunci) || []).filter((t) => sekarang - t < jendelaMs);
  if (daftar.length >= maks) {
    catatan.set(kunci, daftar);
    return false;
  }
  daftar.push(sekarang);
  catatan.set(kunci, daftar);
  return true;
}
