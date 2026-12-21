"use client";

import { useEffect, useState } from "react";

type Ulasan = { id: string; nama: string; pesan: string; ditangani: boolean; tanggal: string };

// Kritik dan saran yang masuk ditampilkan di halaman publik seperti ulasan, supaya transparan.
// Nama pengirim disamarkan dan email/nomor HP tidak pernah ditampilkan.
export function PublicFeedbackList() {
  const [ulasan, setUlasan] = useState<Ulasan[] | null>(null);

  useEffect(() => {
    fetch("/api/feedback")
      .then((r) => r.json())
      .then((j) => setUlasan(j?.success ? j.data : []))
      .catch(() => setUlasan([]));
  }, []);

  return (
    <div className="mt-10 rounded-[40px] border border-white/10 bg-[#1f2937]/60 p-8 md:p-12">
      <h3 className="text-2xl font-bold text-white md:text-3xl" style={{ fontFamily: "'Playfair Display', serif" }}>
        Kritik & Saran dari Masyarakat
      </h3>
      <p className="mt-2 text-sm text-gray-400">
        Aspirasi yang masuk ditampilkan secara terbuka. Nama pengirim disamarkan untuk menjaga privasi.
      </p>
      {ulasan === null ? (
        <p className="mt-6 text-sm text-gray-500">Memuat kritik dan saran...</p>
      ) : ulasan.length === 0 ? (
        <p className="mt-6 text-sm text-gray-500">Belum ada kritik dan saran.</p>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {ulasan.map((u) => (
            <article key={u.id} className="rounded-2xl border border-white/10 bg-[#0f172a]/50 p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#facc15]/15 font-bold text-[#facc15]">
                    {u.nama.charAt(0)}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">{u.nama}</div>
                    <div className="text-xs text-gray-500">{u.tanggal}</div>
                  </div>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                    u.ditangani ? "bg-emerald-400/15 text-emerald-300" : "bg-amber-400/15 text-amber-300"
                  }`}
                >
                  {u.ditangani ? "Sudah ditangani" : "Belum ditangani"}
                </span>
              </div>
              <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-gray-300">{u.pesan}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
