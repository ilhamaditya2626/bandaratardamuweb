import { loadEnvConfig } from "@next/env";
import mysql from "mysql2/promise";
import { randomInt } from "crypto";

loadEnvConfig(process.cwd());

// 1. Menghapus data latihan UAT (rincian informasi "Uji coba UAT").
// 2. Mengganti semua kode permohonan/keberatan lama menjadi kode acak, misalnya PI-2026-K7M4QX.
//    Kode permohonan yang dirujuk oleh keberatan ikut diganti agar tetap tersambung.
//
// Cara pakai (backup database dulu):
//   npx tsx backup-db.ts
//   npx tsx ganti-kode-acak.ts

const KARAKTER = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function kodeAcak(awalan: string, tahun: string, terpakai: Set<string>) {
  for (;;) {
    let acak = "";
    for (let i = 0; i < 6; i++) acak += KARAKTER[randomInt(KARAKTER.length)];
    const kode = `${awalan}-${tahun}-${acak}`;
    if (!terpakai.has(kode)) {
      terpakai.add(kode);
      return kode;
    }
  }
}

async function main() {
  const db = await mysql.createConnection({ uri: process.env.DATABASE_URL!, dateStrings: true });

  const [latihan] = (await db.query(
    "SELECT id, name, submitted_on FROM information_requests WHERE TRIM(information_detail) = 'Uji coba UAT'"
  )) as any[];
  for (const r of latihan) console.log(`Dihapus: ${r.name} (${r.submitted_on})`);
  if (latihan.length) {
    await db.query("DELETE FROM information_requests WHERE TRIM(information_detail) = 'Uji coba UAT'");
  }
  console.log(`${latihan.length} data latihan UAT dihapus.\n`);

  const [rows] = (await db.query(
    "SELECT id, request_type, kode, kode_permohonan, submitted_on, created_at, name FROM information_requests ORDER BY created_at ASC"
  )) as any[];

  // Kosongkan dulu semua kode agar kode baru tidak bentrok dengan kode lama.
  await db.query("UPDATE information_requests SET kode = NULL");

  const terpakai = new Set<string>();
  const peta = new Map<string, string>();
  for (const r of rows) {
    const awalan = r.request_type === "objection" ? "KB" : "PI";
    const tahun = String(r.submitted_on || r.created_at).slice(0, 4);
    const kode = kodeAcak(awalan, tahun, terpakai);
    if (r.kode) peta.set(String(r.kode).toUpperCase(), kode);
    await db.query("UPDATE information_requests SET kode = ? WHERE id = ?", [kode, r.id]);
    console.log(`${String(r.kode).padEnd(14)} -> ${kode}  (${r.name})`);
  }

  for (const r of rows) {
    if (!r.kode_permohonan) continue;
    const baru = peta.get(String(r.kode_permohonan).toUpperCase());
    if (baru) await db.query("UPDATE information_requests SET kode_permohonan = ? WHERE id = ?", [baru, r.id]);
  }

  await db.end();
  console.log(`\nSelesai. ${rows.length} kode diganti menjadi kode acak.`);
}

main().catch((e) => {
  console.error("Gagal:", e);
  process.exit(1);
});
