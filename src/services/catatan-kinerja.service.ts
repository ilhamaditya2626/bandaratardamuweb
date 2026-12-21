import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { catatanKinerja, user } from "@/db/schema";
import { decodeText } from "@/lib/sanitize";

export async function listCatatanKinerja(limit = 50) {
  const rows = await db
    .select({
      id: catatanKinerja.id,
      jenis_laporan: catatanKinerja.jenis_laporan,
      periode: catatanKinerja.periode,
      isi: catatanKinerja.isi,
      created_at: catatanKinerja.created_at,
      penulis: user.name,
    })
    .from(catatanKinerja)
    .leftJoin(user, eq(catatanKinerja.user_id, user.id))
    .orderBy(desc(catatanKinerja.created_at))
    .limit(limit);
  return rows.map((r) => ({ ...r, isi: decodeText(r.isi) }));
}

export async function createCatatanKinerja(data: { user_id: string; jenis_laporan: string; periode: string; isi: string }) {
  await db.insert(catatanKinerja).values(data);
}
