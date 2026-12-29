"use client";

import { useEffect, useState } from "react";

type Pengajuan = {
  jenis: "Permohonan" | "Keberatan";
  nama: string;
  informasi: string;
  tanggal: string;
  status: "pending" | "processing" | "accepted" | "rejected";
};

const STATUS: Record<string, { teks: string; warna: string }> = {
  pending: { teks: "Menunggu", warna: "bg-amber-400/15 text-amber-300" },
  processing: { teks: "Sedang Diproses", warna: "bg-sky-400/15 text-sky-300" },
  accepted: { teks: "Diterima", warna: "bg-emerald-400/15 text-emerald-300" },
  rejected: { teks: "Ditolak", warna: "bg-rose-400/15 text-rose-300" },
};

function formatTanggal(tanggal: string) {
  const d = new Date(`${tanggal}T00:00:00`);
  return isNaN(d.getTime()) ? tanggal : d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

// Permohonan dan keberatan informasi yang masuk ditampilkan terbuka seperti kritik dan saran.
// Nama pemohon disamarkan; untuk memastikan pengajuan sendiri, pemohon memakai Cek Status dengan kode dan email.
export function PublicRequestList() {
  const [data, setData] = useState<Pengajuan[] | null>(null);
  const [filter, setFilter] = useState<"Semua" | "Permohonan" | "Keberatan">("Semua");

  useEffect(() => {
    fetch("/api/information-requests/daftar")
      .then((r) => r.json())
      .then((j) => setData(j?.success ? j.data : []))
      .catch(() => setData([]));
  }, []);

  const tampil = (data || []).filter((d) => filter === "Semua" || d.jenis === filter);

  return (
    <div className="mx-auto mt-8 max-w-5xl rounded-[30px] border border-white/10 bg-[#1f2937]/70 p-6 md:p-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h3 className="text-lg font-bold text-white md:text-xl">Daftar Permohonan dan Keberatan Informasi Masuk</h3>
          <p className="mt-1 text-sm text-gray-400">
            Nama pemohon disamarkan untuk menjaga privasi. Untuk memastikan pengajuan Anda, gunakan{" "}
            <a href="/cek-status" className="font-semibold text-[#facc15] hover:underline">
              Cek Status
            </a>{" "}
            dengan kode dan email.
          </p>
        </div>
        <div className="flex gap-2">
          {(["Semua", "Permohonan", "Keberatan"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                filter === f ? "bg-[#facc15] text-[#0f172a]" : "border border-white/10 bg-[#111928] text-gray-300 hover:border-white/20"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {data === null ? (
        <p className="mt-6 text-sm text-gray-500">Memuat daftar...</p>
      ) : tampil.length === 0 ? (
        <p className="mt-6 text-sm text-gray-500">Belum ada {filter === "Semua" ? "permohonan atau keberatan" : filter.toLowerCase()} yang masuk.</p>
      ) : (
        <div className="mt-6 grid gap-3 md:grid-cols-2">
          {tampil.map((d, i) => {
            const st = STATUS[d.status] || STATUS.pending;
            return (
              <article key={i} className="rounded-2xl border border-white/10 bg-[#0f172a]/50 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#facc15]/15 font-bold text-[#facc15]">
                      {d.nama.charAt(0)}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-white">{d.nama}</div>
                      <div className="text-xs text-gray-500">
                        {d.jenis} · {formatTanggal(d.tanggal)}
                      </div>
                    </div>
                  </div>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${st.warna}`}>{st.teks}</span>
                </div>
                <p className="mt-3 text-sm leading-6 text-gray-300">
                  <span className="text-gray-500">{d.jenis === "Keberatan" ? "Alasan keberatan: " : "Informasi yang diminta: "}</span>
                  {d.informasi}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
