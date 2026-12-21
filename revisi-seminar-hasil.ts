import { loadEnvConfig } from "@next/env";
import { randomUUID } from "crypto";
import mysql from "mysql2/promise";

loadEnvConfig(process.cwd());

// Perubahan database untuk revisi seminar hasil. Aman dijalankan lebih dari sekali.
// 1. Kolom kode_permohonan (keberatan merujuk permohonan) dan response_file_url (berkas jawaban petugas).
// 2. Tabel catatan_kinerja (catatan pimpinan untuk pengelola).
// 3. Role "Pimpinan".
//
// Cara pakai (backup database dulu):
//   npx tsx backup-db.ts
//   npx tsx revisi-seminar-hasil.ts

async function main() {
  const db = await mysql.createConnection({ uri: process.env.DATABASE_URL!, dateStrings: true });

  async function tambahKolom(kolom: string, definisi: string) {
    const [ada] = (await db.query(`SHOW COLUMNS FROM information_requests LIKE '${kolom}'`)) as any[];
    if (ada.length) return console.log(`Kolom ${kolom} sudah ada.`);
    await db.query(`ALTER TABLE information_requests ADD COLUMN ${kolom} ${definisi}`);
    console.log(`Kolom ${kolom} ditambahkan.`);
  }
  await tambahKolom("kode_permohonan", "VARCHAR(20) NULL AFTER supporting_file_url");
  await tambahKolom("response_file_url", "TEXT NULL AFTER kode_permohonan");

  const [tabel] = (await db.query("SHOW TABLES LIKE 'catatan_kinerja'")) as any[];
  if (tabel.length) {
    console.log("Tabel catatan_kinerja sudah ada.");
  } else {
    const kolom = `
      id VARCHAR(36) NOT NULL PRIMARY KEY,
      user_id VARCHAR(36) NOT NULL,
      jenis_laporan VARCHAR(50) NOT NULL,
      periode VARCHAR(20) NOT NULL,
      isi TEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP`;
    try {
      await db.query(`CREATE TABLE catatan_kinerja (${kolom},
        CONSTRAINT catatan_kinerja_user_id_user_id_fk FOREIGN KEY (user_id) REFERENCES \`user\`(id))`);
      console.log("Tabel catatan_kinerja dibuat (terhubung ke tabel user).");
    } catch (e) {
      console.warn("Relasi ke tabel user gagal dibuat, tabel dibuat tanpa relasi:", (e as Error).message);
      await db.query(`CREATE TABLE catatan_kinerja (${kolom})`);
      console.log("Tabel catatan_kinerja dibuat.");
    }
  }

  const [role] = (await db.query("SELECT id FROM role WHERE LOWER(TRIM(nama_role)) = 'pimpinan' LIMIT 1")) as any[];
  if (role.length) {
    console.log("Role Pimpinan sudah ada.");
  } else {
    await db.query("INSERT INTO role (id, nama_role, deskripsi, created_at, updated_at) VALUES (?, 'Pimpinan', ?, NOW(), NOW())", [
      randomUUID(),
      "Kepala UPBU: melihat dashboard kinerja dan laporan, serta memberi catatan kinerja kepada pengelola.",
    ]);
    console.log("Role Pimpinan ditambahkan.");
  }

  await db.end();
  console.log("Selesai.");
}

main().catch((e) => {
  console.error("Gagal:", e);
  process.exit(1);
});
