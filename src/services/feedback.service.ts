import { db } from "@/db";
import { feedbackSubmissions, pegawai } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { decodeText } from "@/lib/sanitize";

export async function createFeedback(data: { name: string; message: string }) {
  const [inserted] = await db
    .insert(feedbackSubmissions)
    .values({
      name: data.name,
      message: data.message,
    })
    .$returningId();

  const [result] = await db
    .select()
    .from(feedbackSubmissions)
    .where(sql`${feedbackSubmissions.id} = ${inserted.id}`)
    .limit(1);

  return result;
}

export async function getAllFeedback(page: number = 1, limit: number = 50) {
  const offset = (page - 1) * limit;

  const data = await db
    .select({
      id: feedbackSubmissions.id,
      name: feedbackSubmissions.name,
      message: feedbackSubmissions.message,
      status: feedbackSubmissions.status,
      ditangani_oleh_nama: pegawai.nama,
      created_at: sql<string>`DATE_FORMAT(${feedbackSubmissions.created_at}, '%Y-%m-%dT%H:%i:%s.%f')`,
    })
    .from(feedbackSubmissions)
    .leftJoin(pegawai, eq(feedbackSubmissions.ditangani_oleh, pegawai.id))
    .orderBy(desc(feedbackSubmissions.created_at))
    .limit(limit)
    .offset(offset);

  // Isian disimpan dalam bentuk yang sudah dinetralkan; untuk dashboard dikembalikan menjadi teks biasa.
  const decodedData = data.map((row) => ({ ...row, name: decodeText(row.name), message: decodeText(row.message) }));

  const [countResult] = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(feedbackSubmissions);

  const total = Number(countResult.count);

  return {
    data: decodedData,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

// Menandai kritik dan saran sudah ditangani, beserta pegawai yang menanganinya.
export async function markFeedbackHandled(id: string, pegawaiId: string | null) {
  await db
    .update(feedbackSubmissions)
    .set({ status: "ditangani", ditangani_oleh: pegawaiId })
    .where(eq(feedbackSubmissions.id, id));

  const [result] = await db
    .select()
    .from(feedbackSubmissions)
    .where(eq(feedbackSubmissions.id, id))
    .limit(1);

  return result;
}

// Admin dapat menyembunyikan kiriman yang tidak pantas dari halaman publik, atau menampilkannya kembali.
export async function setFeedbackVisibility(id: string, sembunyikan: boolean) {
  const [row] = await db.select().from(feedbackSubmissions).where(eq(feedbackSubmissions.id, id)).limit(1);
  if (!row) return null;
  const status = sembunyikan ? "disembunyikan" : row.ditangani_oleh ? "ditangani" : "new";
  await db.update(feedbackSubmissions).set({ status }).where(eq(feedbackSubmissions.id, id));
  return { ...row, status };
}

// Kritik dan saran untuk halaman publik (seperti ulasan): nama disamarkan, kiriman yang disembunyikan tidak tampil.
export function samarkanNama(nama: string) {
  return nama
    .trim()
    .split(/\s+/)
    .map((kata) => (kata ? `${kata[0].toUpperCase()}${"*".repeat(Math.min(Math.max(kata.length - 1, 2), 5))}` : ""))
    .join(" ");
}

export async function listPublicFeedback(limit = 30) {
  const rows = await db
    .select({
      id: feedbackSubmissions.id,
      name: feedbackSubmissions.name,
      message: feedbackSubmissions.message,
      status: feedbackSubmissions.status,
      created_at: sql<string>`DATE_FORMAT(${feedbackSubmissions.created_at}, '%Y-%m-%d')`,
    })
    .from(feedbackSubmissions)
    .where(sql`${feedbackSubmissions.status} <> 'disembunyikan'`)
    .orderBy(desc(feedbackSubmissions.created_at))
    .limit(limit);
  return rows.map((r) => ({
    id: r.id,
    nama: samarkanNama(decodeText(r.name) || "Anonim"),
    pesan: decodeText(r.message),
    ditangani: r.status === "ditangani",
    tanggal: r.created_at,
  }));
}

export async function deleteFeedback(id: string) {
  await db.delete(feedbackSubmissions).where(eq(feedbackSubmissions.id, id));

  return { id };
}
