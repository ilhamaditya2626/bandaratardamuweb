import { loadEnvConfig } from "@next/env";
import fs from "fs";
import path from "path";
import mysql from "mysql2/promise";

loadEnvConfig(process.cwd());

// Membuat cadangan (backup) seluruh database ke satu file .sql di folder db-backups.
// File ini bisa dijalankan kembali di DBeaver untuk memulihkan database.
//
// Cara pakai:
//   npx tsx backup-db.ts

async function main() {
  const url = new URL(process.env.DATABASE_URL!);
  const namaDb = decodeURIComponent(url.pathname.replace(/^\//, ""));
  const db = await mysql.createConnection({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: namaDb,
    dateStrings: true,
  });

  const [tabel] = (await db.query("SHOW FULL TABLES WHERE Table_type = 'BASE TABLE'")) as any[];
  const daftar: string[] = tabel.map((r: any) => Object.values(r)[0] as string);

  const isi: string[] = [
    `-- Backup database ${namaDb}, dibuat ${new Date().toISOString()}`,
    "SET FOREIGN_KEY_CHECKS = 0;",
  ];
  let totalBaris = 0;

  for (const t of daftar) {
    const [[buat]] = (await db.query(`SHOW CREATE TABLE \`${t}\``)) as any[];
    isi.push("", `DROP TABLE IF EXISTS \`${t}\`;`, `${buat["Create Table"]};`);
    const [baris] = (await db.query(`SELECT * FROM \`${t}\``)) as any[];
    for (const b of baris) {
      const kolom = Object.keys(b).map((k) => `\`${k}\``).join(", ");
      const nilai = Object.values(b)
        .map((v) => (v !== null && typeof v === "object" && !Buffer.isBuffer(v) ? JSON.stringify(v) : v))
        .map((v) => db.escape(v))
        .join(", ");
      isi.push(`INSERT INTO \`${t}\` (${kolom}) VALUES (${nilai});`);
    }
    totalBaris += baris.length;
    console.log(`- ${t}: ${baris.length} baris`);
  }
  isi.push("", "SET FOREIGN_KEY_CHECKS = 1;", "");
  await db.end();

  const folder = path.join(process.cwd(), "db-backups");
  fs.mkdirSync(folder, { recursive: true });
  const waktu = new Date().toISOString().replace(/[:.]/g, "-");
  const file = path.join(folder, `backup_${namaDb}_${waktu}.sql`);
  fs.writeFileSync(file, isi.join("\n"), "utf8");
  console.log(`Backup selesai: ${daftar.length} tabel, ${totalBaris} baris.`);
  console.log(`File: ${file}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Backup gagal:", error instanceof Error ? error.message : error);
    process.exit(1);
  });
