import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

// Membuat akun Pimpinan (Kepala UPBU). Pegawai yang dipilih diberi role "Pimpinan",
// lalu akun login dibuat dan dihubungkan dengan pegawai tersebut.
// Setelah login, akun ini otomatis masuk ke Dashboard Pimpinan dan hanya dapat melihat laporan.
//
// Cara pakai (jalankan revisi-seminar-hasil.ts dulu):
//   npx tsx seed-pimpinan.ts "email@contoh.com" "PasswordMinimal8" "Nama Lengkap Pegawai"

async function seedPimpinan() {
  const [email, password, namaPegawai] = process.argv.slice(2).map((v) => v?.trim());
  if (!email || !password || !namaPegawai) {
    throw new Error('Format: npx tsx seed-pimpinan.ts "email" "password" "Nama Lengkap Pegawai"');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Email tidak valid.");
  if (password.length < 8) throw new Error("Password minimal 8 karakter.");

  const [{ auth }, { db }, { pegawai, role, user }, { eq, sql }] = await Promise.all([
    import("./src/lib/auth"),
    import("./src/db"),
    import("./src/db/schema"),
    import("drizzle-orm"),
  ]);

  const [rolePimpinan] = await db.select({ id: role.id }).from(role).where(sql`LOWER(TRIM(${role.nama_role})) = 'pimpinan'`).limit(1);
  if (!rolePimpinan) throw new Error('Role "Pimpinan" belum ada. Jalankan dulu: npx tsx revisi-seminar-hasil.ts');

  const daftar = await db.select({ id: pegawai.id, nama: pegawai.nama }).from(pegawai).where(eq(pegawai.nama, namaPegawai));
  if (daftar.length !== 1) {
    throw new Error(`Pegawai "${namaPegawai}" ditemukan ${daftar.length} kali di menu Pegawai, harus tepat 1. Akun tidak dibuat.`);
  }

  // Pegawai yang sudah punya akun admin tidak dipakai, agar akun admin tersebut tidak berubah menjadi pimpinan.
  const [akunPegawai] = await db.select({ email: user.email }).from(user).where(eq(user.pegawai_id, daftar[0].id)).limit(1);
  if (akunPegawai) throw new Error(`Pegawai "${namaPegawai}" sudah terhubung dengan akun ${akunPegawai.email}. Akun tidak dibuat.`);

  const [akunLama] = await db.select({ id: user.id }).from(user).where(eq(user.email, email.toLowerCase()));
  if (akunLama) throw new Error(`Email ${email} sudah dipakai akun lain. Akun tidak dibuat.`);

  await db.update(pegawai).set({ role_id: rolePimpinan.id, updated_at: new Date() }).where(eq(pegawai.id, daftar[0].id));

  const ctx = await auth.$context;
  const akunBaru = await ctx.internalAdapter.createUser({ email: email.toLowerCase(), name: daftar[0].nama, emailVerified: false });
  await ctx.internalAdapter.linkAccount({
    userId: akunBaru.id,
    providerId: "credential",
    accountId: akunBaru.id,
    password: await ctx.password.hash(password),
  });
  await db.update(user).set({ pegawai_id: daftar[0].id }).where(eq(user.id, akunBaru.id));

  console.log(`Akun pimpinan ${email} berhasil dibuat untuk pegawai "${daftar[0].nama}".`);
}

seedPimpinan()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Gagal membuat akun pimpinan:", error instanceof Error ? error.message : error);
    process.exit(1);
  });
