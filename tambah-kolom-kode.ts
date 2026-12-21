import { loadEnvConfig } from "@next/env";
import mysql from "mysql2/promise";

loadEnvConfig(process.cwd());

// Menambahkan kolom `kode` pada tabel information_requests, lalu mengisi kode
// untuk permohonan/keberatan lama sesuai urutan tanggal masuk (PI-2026-0001, KB-2026-0001, ...).
// Aman dijalankan lebih dari sekali: kolom yang sudah ada tidak dibuat ulang,
// dan data yang sudah punya kode tidak diubah.
//
// Cara pakai (backup database dulu):
//   npx tsx backup-db.ts
//   npx tsx tambah-kolom-kode.ts

async function main() {
  // dateStrings: tanggal dibaca sebagai teks "2026-12-20", bukan objek Date.
  const db = await mysql.createConnection({ uri: process.env.DATABASE_URL!, dateStrings: true });

  const [kolom] = (await db.query("SHOW COLUMNS FROM information_requests LIKE 'kode'")) as any[];
  if (kolom.length === 0) {
    await db.query("ALTER TABLE information_requests ADD COLUMN kode VARCHAR(20) NULL AFTER id");
    console.log("Kolom kode ditambahkan.");
  } else {
    console.log("Kolom kode sudah ada, lanjut mengisi kode yang kosong.");
  }

  const [rows] = (await db.query(
    "SELECT id, request_type, kode, submitted_on, created_at FROM information_requests ORDER BY created_at ASC"
  )) as any[];

  // Nomor terakhir yang sudah terpakai per awalan dan tahun, misalnya "PI-2026" -> 3.
  const terakhir = new Map<string, number>();
  for (const r of rows) {
    if (!r.kode) continue;
    const [awalan, tahun, nomor] = String(r.kode).split("-");
    const kunci = `${awalan}-${tahun}`;
    terakhir.set(kunci, Math.max(terakhir.get(kunci) || 0, Number(nomor) || 0));
  }

  let diisi = 0;
  for (const r of rows) {
    if (r.kode) continue;
    const awalan = r.request_type === "objection" ? "KB" : "PI";
    const tahun = String(r.submitted_on || r.created_at).slice(0, 4);
    const kunci = `${awalan}-${tahun}`;
    const nomor = (terakhir.get(kunci) || 0) + 1;
    terakhir.set(kunci, nomor);
    const kode = `${kunci}-${String(nomor).padStart(4, "0")}`;
    await db.query("UPDATE information_requests SET kode = ? WHERE id = ?", [kode, r.id]);
    diisi++;
  }
  console.log(`${diisi} data lama diberi kode.`);

  const [indeks] = (await db.query("SHOW INDEX FROM information_requests WHERE Column_name = 'kode'")) as any[];
  if (indeks.length === 0) {
    await db.query("ALTER TABLE information_requests ADD UNIQUE INDEX information_requests_kode_unique (kode)");
    console.log("Kode dibuat unik (tidak boleh kembar).");
  }

  await db.end();
  console.log("Selesai.");
}

main().catch((e) => {
  console.error("Gagal:", e);
  process.exit(1);
});
