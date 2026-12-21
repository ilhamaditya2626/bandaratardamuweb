import { eq } from "drizzle-orm";
import { db } from "@/db";
import { pegawai, role, user } from "@/db/schema";

export type PeranAkun = "admin" | "pimpinan";

// Peran akun dibaca dari data pegawai yang terhubung dengan akun (user → pegawai → role).
// Akun dengan role "Pimpinan" hanya dapat melihat dashboard dan laporan; akun lain adalah admin pengelola.
export async function getPeranAkun(userId: string): Promise<PeranAkun> {
  const [row] = await db
    .select({ nama_role: role.nama_role })
    .from(user)
    .leftJoin(pegawai, eq(user.pegawai_id, pegawai.id))
    .leftJoin(role, eq(pegawai.role_id, role.id))
    .where(eq(user.id, userId))
    .limit(1);
  return row?.nama_role?.trim().toLowerCase() === "pimpinan" ? "pimpinan" : "admin";
}
