import { loadEnvConfig } from "@next/env";
import mysql from "mysql2/promise";

loadEnvConfig(process.cwd());

// Mengecek hubungan akun admin (tabel user) dengan data login (tabel account)
// setelah migrasi UUID. Tidak menampilkan password.
//
// Cara pakai:
//   npx tsx cek-login.ts

async function main() {
  const url = new URL(process.env.DATABASE_URL!);
  const db = await mysql.createConnection({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.replace(/^\//, "")),
  });
  const [users] = (await db.query("SELECT id, email, CHAR_LENGTH(id) AS panjang FROM `user`")) as any[];
  for (const u of users) {
    console.log(`Akun: ${u.email} | id: ${u.id} (${u.panjang} karakter)`);
    const [acc] = (await db.query(
      "SELECT id, provider_id, account_id, password IS NOT NULL AS ada_password FROM `account` WHERE user_id = ?",
      [u.id]
    )) as any[];
    if (!acc.length) console.log("  ! Tidak ada data login (account) yang terhubung ke akun ini");
    for (const a of acc) {
      console.log(
        `  account: provider=${a.provider_id} | account_id sama dengan user id: ${a.account_id === u.id ? "ya" : "tidak"} | password tersimpan: ${a.ada_password ? "ya" : "tidak"}`
      );
    }
  }
  const [yatim] = (await db.query(
    "SELECT COUNT(*) AS n FROM `account` a LEFT JOIN `user` u ON a.user_id = u.id WHERE u.id IS NULL"
  )) as any[];
  console.log(`Data login yang tidak punya akun: ${yatim[0].n}`);
  const [kolom] = (await db.query(
    "SELECT TABLE_NAME AS t, COLUMN_NAME AS c, COLUMN_TYPE AS tipe FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN ('user','session','account') AND (COLUMN_NAME = 'id' OR COLUMN_NAME = 'user_id')"
  )) as any[];
  for (const k of kolom) console.log(`Kolom ${k.t}.${k.c}: ${k.tipe}`);
  await db.end();
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Pengecekan gagal:", error instanceof Error ? error.message : error);
    process.exit(1);
  });
