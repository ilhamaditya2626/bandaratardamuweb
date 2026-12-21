import mysql from "mysql2/promise";

// Mengembalikan kolom id pada tabel information_requests menjadi angka berurutan (auto increment).
// Dipakai sementara selama kode baru belum di-push, supaya formulir permohonan di server tetap berfungsi.
// Skrip hanya berjalan jika tabel KOSONG, sehingga tidak ada data yang hilang atau rusak.
// Jalankan dengan: npx tsx --env-file=.env scripts/rollback-information-requests-uuid.ts

function requireDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL belum diatur. Jalankan dengan: npx tsx --env-file=.env scripts/rollback-information-requests-uuid.ts"
    );
  }
  return url;
}

async function main() {
  const connection = await mysql.createConnection(requireDatabaseUrl());
  try {
    const [columns] = await connection.query("SHOW COLUMNS FROM information_requests WHERE Field = 'id'");
    const idColumn = (columns as any[])[0];
    if (!idColumn) throw new Error("Kolom id pada tabel information_requests tidak ditemukan.");
    console.log(`Tipe kolom id sekarang: ${idColumn.Type} ${idColumn.Extra || ""}`);

    if (String(idColumn.Type).toLowerCase().startsWith("int")) {
      console.log("Kolom id sudah berupa angka. Tidak ada yang diubah.");
      return;
    }

    const [countRows] = await connection.query("SELECT COUNT(*) AS total FROM information_requests");
    const total = Number((countRows as any[])[0]?.total || 0);
    if (total > 0) {
      console.log(`Dibatalkan: tabel masih berisi ${total} permohonan. Hapus dulu lewat menu Formulir PPID, lalu jalankan lagi.`);
      return;
    }

    await connection.query("ALTER TABLE information_requests MODIFY id INT NOT NULL AUTO_INCREMENT");
    console.log("Selesai. Kolom id dikembalikan menjadi INT AUTO_INCREMENT.");
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error("Pengembalian gagal:", error);
  process.exit(1);
});
