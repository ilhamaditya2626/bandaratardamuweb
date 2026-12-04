import { loadEnvConfig } from "@next/env";
import { randomUUID } from "crypto";
import mysql from "mysql2/promise";

loadEnvConfig(process.cwd());

// Mengubah ID seluruh tabel dari angka auto increment menjadi UUID v4 (varchar 36),
// lalu menyesuaikan semua kolom foreign key yang merujuk ke tabel tersebut.
// Data dan relasi antartabel tetap utuh.
//
// WAJIB backup database dulu sebelum menjalankan script ini.
//
// Cara pakai:
//   npx tsx migrasi-uuid.ts --yakin

// Tabel yang ID-nya masih angka auto increment.
const TABEL_ANGKA = [
  "news", "urgent_information", "flights", "ticket_prices", "passenger_stats",
  "feedback_submissions", "penginapan", "maskapai", "pilot", "divisi", "pegawai",
  "destinasi", "penumpang", "role", "penerbangan", "public_documents",
];

// Kolom foreign key: [tabel anak, kolom, tabel induk].
const RELASI: [string, string, string][] = [
  ["news", "pegawai_id", "pegawai"],
  ["urgent_information", "pegawai_id", "pegawai"],
  ["flights", "maskapai_id", "maskapai"],
  ["ticket_prices", "maskapai_id", "maskapai"],
  ["passenger_stats", "maskapai_id", "maskapai"],
  ["feedback_submissions", "ditangani_oleh", "pegawai"],
  ["penginapan", "dikelola_oleh", "pegawai"],
  ["user", "pegawai_id", "pegawai"],
  ["pilot", "maskapai_id", "maskapai"],
  ["pegawai", "divisi_id", "divisi"],
  ["pegawai", "role_id", "role"],
  ["penerbangan", "maskapai_id", "maskapai"],
  ["penerbangan", "pilot_id", "pilot"],
  ["penerbangan", "destinasi_id", "destinasi"],
  ["penerbangan", "penumpang_id", "penumpang"],
  ["public_documents", "pegawai_id", "pegawai"],
  ["information_requests", "ditangani_oleh", "pegawai"],
  ["session", "user_id", "user"],
  ["account", "user_id", "user"],
  ["verification", "user_id", "user"],
];

const TIPE = "VARCHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci";

async function main() {
  if (!process.argv.includes("--yakin")) {
    throw new Error("Backup database dulu, lalu jalankan: npx tsx migrasi-uuid.ts --yakin");
  }

  const url = new URL(process.env.DATABASE_URL!);
  const namaDb = decodeURIComponent(url.pathname.replace(/^\//, ""));
  const db = await mysql.createConnection({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: namaDb,
  });
  const q = async (sql: string, args: unknown[] = []) => (await db.query(sql, args))[0] as any[];

  // Tabel yang benar-benar ada di database ini.
  const ada = new Set(
    (await q("SELECT TABLE_NAME AS t FROM information_schema.TABLES WHERE TABLE_SCHEMA = ?", [namaDb])).map((r) => r.t)
  );
  const tabelAngka = TABEL_ANGKA.filter((t) => ada.has(t));
  const kolomAda = new Set(
    (await q("SELECT CONCAT(TABLE_NAME, '.', COLUMN_NAME) AS k FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ?", [namaDb])).map((r) => r.k)
  );
  const relasi = RELASI.filter(([anak, kolom, induk]) => ada.has(induk) && kolomAda.has(`${anak}.${kolom}`));

  // Cegah script berjalan dua kali.
  const [cekNews] = await q(
    "SELECT DATA_TYPE AS tipe FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'news' AND COLUMN_NAME = 'id'",
    [namaDb]
  );
  if (cekNews && cekNews.tipe !== "int") {
    throw new Error("ID tabel news sudah bukan angka. Migrasi sepertinya sudah pernah dijalankan, script dihentikan.");
  }

  // Jumlah baris sebelum migrasi, untuk dicocokkan di akhir.
  const jumlahAwal: Record<string, number> = {};
  for (const t of [...tabelAngka, "user", "account", "information_requests"].filter((t) => ada.has(t))) {
    jumlahAwal[t] = (await q(`SELECT COUNT(*) AS n FROM \`${t}\``))[0].n;
  }

  // 1. Catat lalu lepas semua foreign key yang terlibat.
  const fk = await q(
    `SELECT k.CONSTRAINT_NAME AS nama, k.TABLE_NAME AS anak, k.COLUMN_NAME AS kolom,
            k.REFERENCED_TABLE_NAME AS induk, r.UPDATE_RULE AS onUpdate, r.DELETE_RULE AS onDelete
       FROM information_schema.KEY_COLUMN_USAGE k
       JOIN information_schema.REFERENTIAL_CONSTRAINTS r
         ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME
      WHERE k.TABLE_SCHEMA = ? AND k.REFERENCED_TABLE_NAME IS NOT NULL`,
    [namaDb]
  );
  for (const f of fk) {
    await q(`ALTER TABLE \`${f.anak}\` DROP FOREIGN KEY \`${f.nama}\``);
  }
  console.log(`1. ${fk.length} foreign key dilepas sementara.`);

  // 2. Ubah tipe kolom ID dan foreign key menjadi varchar(36).
  for (const t of tabelAngka) {
    await q(`ALTER TABLE \`${t}\` MODIFY \`id\` ${TIPE} NOT NULL`);
  }
  for (const [anak, kolom] of relasi) {
    const [info] = await q(
      "SELECT IS_NULLABLE AS boleh FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?",
      [namaDb, anak, kolom]
    );
    if (!info) continue;
    // Kolom akun login diubah ke 36 setelah isinya diganti UUID (langkah 4).
    if (["session", "account", "verification"].includes(anak)) continue;
    await q(`ALTER TABLE \`${anak}\` MODIFY \`${kolom}\` ${TIPE} ${info.boleh === "YES" ? "NULL" : "NOT NULL"}`);
  }
  console.log("2. Kolom ID dan foreign key diubah menjadi varchar(36).");

  // 3. Ganti setiap ID angka dengan UUID v4, lalu ikut ganti semua rujukannya.
  for (const t of tabelAngka) {
    const baris = await q(`SELECT \`id\` FROM \`${t}\``);
    const anakAnak = relasi.filter(([, , induk]) => induk === t);
    for (const { id } of baris) {
      const baru = randomUUID();
      await q(`UPDATE \`${t}\` SET \`id\` = ? WHERE \`id\` = ?`, [baru, id]);
      for (const [anak, kolom] of anakAnak) {
        await q(`UPDATE \`${anak}\` SET \`${kolom}\` = ? WHERE \`${kolom}\` = ?`, [baru, id]);
      }
    }
    console.log(`   - ${t}: ${baris.length} baris`);
  }
  console.log("3. Semua ID angka sudah diganti UUID.");

  // 4. Akun login: ID akun diganti UUID, semua sesi diakhiri (wajib login ulang).
  if (ada.has("user")) {
    await q("DELETE FROM `session`");
    if (ada.has("verification")) await q("DELETE FROM `verification`");
    for (const { id } of await q("SELECT `id` FROM `user`")) {
      const baru = randomUUID();
      await q("UPDATE `user` SET `id` = ? WHERE `id` = ?", [baru, id]);
      await q("UPDATE `account` SET `user_id` = ? WHERE `user_id` = ?", [baru, id]);
      await q("UPDATE `account` SET `account_id` = ? WHERE `account_id` = ? AND `provider_id` = 'credential'", [baru, id]);
    }
    for (const { id } of await q("SELECT `id` FROM `account`")) {
      await q("UPDATE `account` SET `id` = ? WHERE `id` = ?", [randomUUID(), id]);
    }
    await q(`ALTER TABLE \`user\` MODIFY \`id\` ${TIPE} NOT NULL`);
    await q(`ALTER TABLE \`session\` MODIFY \`id\` ${TIPE} NOT NULL, MODIFY \`user_id\` ${TIPE} NOT NULL`);
    await q(`ALTER TABLE \`account\` MODIFY \`id\` ${TIPE} NOT NULL, MODIFY \`user_id\` ${TIPE} NOT NULL`);
    if (ada.has("verification")) {
      const [kolomUser] = await q(
        "SELECT 1 AS ada FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'verification' AND COLUMN_NAME = 'user_id'",
        [namaDb]
      );
      await q(
        `ALTER TABLE \`verification\` MODIFY \`id\` ${TIPE} NOT NULL${kolomUser ? `, MODIFY \`user_id\` ${TIPE} NULL` : ""}`
      );
    }
    console.log("4. Akun login diseragamkan ke UUID varchar(36). Semua admin perlu login ulang.");
  }
  if (ada.has("information_requests")) {
    await q(`ALTER TABLE \`information_requests\` MODIFY \`id\` ${TIPE} NOT NULL`);
  }

  // 5. Pasang kembali foreign key dengan nama dan aturan yang sama.
  for (const f of fk) {
    await q(
      `ALTER TABLE \`${f.anak}\` ADD CONSTRAINT \`${f.nama}\` FOREIGN KEY (\`${f.kolom}\`)
       REFERENCES \`${f.induk}\`(\`id\`) ON UPDATE ${f.onUpdate} ON DELETE ${f.onDelete}`
    );
  }
  console.log(`5. ${fk.length} foreign key dipasang kembali.`);

  // 6. Pemeriksaan akhir: jumlah baris sama dan tidak ada rujukan yang putus.
  let aman = true;
  for (const [t, n] of Object.entries(jumlahAwal)) {
    const sekarang = (await q(`SELECT COUNT(*) AS n FROM \`${t}\``))[0].n;
    if (sekarang !== n) {
      aman = false;
      console.error(`   ! Jumlah baris ${t} berubah: ${n} menjadi ${sekarang}`);
    }
  }
  for (const [anak, kolom, induk] of relasi) {
    const [{ n }] = await q(
      `SELECT COUNT(*) AS n FROM \`${anak}\` a LEFT JOIN \`${induk}\` b ON a.\`${kolom}\` = b.\`id\`
        WHERE a.\`${kolom}\` IS NOT NULL AND b.\`id\` IS NULL`
    );
    if (n > 0) {
      aman = false;
      console.error(`   ! ${n} baris ${anak}.${kolom} tidak menemukan data induk di ${induk}`);
    }
  }
  await db.end();
  console.log(aman ? "6. Pemeriksaan selesai: semua data dan relasi utuh. Migrasi berhasil." : "6. Ada masalah, lihat pesan di atas.");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Migrasi gagal:", error instanceof Error ? error.message : error);
    process.exit(1);
  });
