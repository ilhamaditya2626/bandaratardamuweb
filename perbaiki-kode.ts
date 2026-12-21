import { loadEnvConfig } from "@next/env";
import mysql from "mysql2/promise";

loadEnvConfig(process.cwd());

// Menyusun ulang seluruh kode permohonan/keberatan sesuai urutan tanggal masuk,
// dengan format PI-TAHUN-0001 (permohonan) dan KB-TAHUN-0001 (keberatan).
// Dipakai untuk memperbaiki kode lama yang tahunnya terbaca salah.
//
// Cara pakai (backup database dulu):
//   npx tsx backup-db.ts
//   npx tsx perbaiki-kode.ts

async function main() {
  const db = await mysql.createConnection({ uri: process.env.DATABASE_URL!, dateStrings: true });

  const [rows] = (await db.query(
    "SELECT id, request_type, kode, submitted_on, created_at FROM information_requests ORDER BY created_at ASC"
  )) as any[];

  // Kosongkan dulu semua kode agar penomoran ulang tidak bentrok dengan kode lama.
  await db.query("UPDATE information_requests SET kode = NULL");

  const nomorTerakhir = new Map<string, number>();
  for (const r of rows) {
    const awalan = r.request_type === "objection" ? "KB" : "PI";
    const tahun = String(r.submitted_on || r.created_at).slice(0, 4);
    const kunci = `${awalan}-${tahun}`;
    const nomor = (nomorTerakhir.get(kunci) || 0) + 1;
    nomorTerakhir.set(kunci, nomor);
    const kode = `${kunci}-${String(nomor).padStart(4, "0")}`;
    await db.query("UPDATE information_requests SET kode = ? WHERE id = ?", [kode, r.id]);
    console.log(`${String(r.kode).padEnd(14)} -> ${kode}`);
  }

  await db.end();
  console.log(`Selesai. ${rows.length} kode disusun ulang.`);
}

main().catch((e) => {
  console.error("Gagal:", e);
  process.exit(1);
});
