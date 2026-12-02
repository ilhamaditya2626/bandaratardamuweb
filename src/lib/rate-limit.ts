import { and, eq, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { informationRequests } from "@/db/schema";

export class RateLimitError extends Error {}

/** Alamat IP pengirim dari header proxy (Nginx). Null jika tidak tersedia. */
export function clientIp(request: Request): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim() || null;
  return request.headers.get("x-real-ip")?.trim() || null;
}

/**
 * Batas permohonan informasi: maksimal `max` permohonan dalam 24 jam untuk email yang sama
 * atau nomor identitas yang sama. Dihitung langsung dari tabel information_requests.
 * created_at mengikuti tanggal pengajuan yang dipilih pemohon, sehingga permohonan yang masih
 * berstatus pending juga dihitung dari updated_at (waktu asli data masuk).
 */
export async function checkRequestLimit(email: string, identityNumber: string, max = 3): Promise<void> {
  try {
    const [row] = await db
      .select({ total: sql<number>`count(*)` })
      .from(informationRequests)
      .where(
        and(
          or(sql`LOWER(${informationRequests.email}) = ${email.toLowerCase()}`, eq(informationRequests.identity_number, identityNumber)),
          or(
            sql`${informationRequests.created_at} >= NOW() - INTERVAL 1 DAY`,
            and(eq(informationRequests.status, "pending"), sql`${informationRequests.updated_at} >= NOW() - INTERVAL 1 DAY`)
          )
        )
      );
    if (Number(row?.total ?? 0) >= max) {
      throw new RateLimitError("Batas pengajuan permohonan hari ini sudah tercapai (3 kali). Silakan coba lagi besok.");
    }
  } catch (error) {
    if (error instanceof RateLimitError) throw error;
    // Jika pemeriksaan gagal karena gangguan basis data, permohonan tetap diproses dan kesalahan dicatat.
    console.error("Pemeriksaan batas permohonan gagal:", error);
  }
}

/*
 * Batas kritik dan saran: maksimal 3 kiriman per jam dari alamat IP yang sama.
 * Dicatat di memori server (tanpa tabel basis data); catatan ter-reset ketika server dimulai ulang.
 */
const FEEDBACK_MAX = 3;
const FEEDBACK_WINDOW_MS = 60 * 60 * 1000;
const globalStore = globalThis as unknown as { __feedbackHits?: Map<string, number[]> };
const feedbackHits = globalStore.__feedbackHits ?? (globalStore.__feedbackHits = new Map<string, number[]>());

export function checkFeedbackLimit(ip: string | null): void {
  if (!ip) return;
  const now = Date.now();
  const recent = (feedbackHits.get(ip) ?? []).filter((time) => now - time < FEEDBACK_WINDOW_MS);
  feedbackHits.set(ip, recent);
  if (recent.length >= FEEDBACK_MAX) {
    throw new RateLimitError("Batas pengiriman kritik dan saran sudah tercapai (3 kali dalam 1 jam). Silakan coba lagi nanti.");
  }
}

export function recordFeedback(ip: string | null): void {
  if (!ip) return;
  const list = feedbackHits.get(ip) ?? [];
  list.push(Date.now());
  feedbackHits.set(ip, list);
  // Bersihkan IP yang sudah tidak aktif agar memori tidak terus bertambah.
  if (feedbackHits.size > 5000) {
    const now = Date.now();
    for (const [key, times] of feedbackHits) {
      if (!times.some((time) => now - time < FEEDBACK_WINDOW_MS)) feedbackHits.delete(key);
    }
  }
}
