"use client";

import { FormEvent, useState } from "react";

type HasilStatus = {
  kode: string;
  jenis: string;
  tanggal: string;
  status: "pending" | "processing" | "accepted" | "rejected";
  rincian: string | null;
  kode_permohonan: string | null;
  balasan: string | null;
  ada_berkas_jawaban: boolean;
  hari_kerja_berjalan: number | null;
  batas_hari_kerja: number;
};

const LABEL_STATUS: Record<string, { teks: string; warna: string }> = {
  pending: { teks: "Menunggu", warna: "bg-amber-400/15 text-amber-300 border-amber-400/30" },
  processing: { teks: "Sedang Diproses", warna: "bg-sky-400/15 text-sky-300 border-sky-400/30" },
  accepted: { teks: "Diterima", warna: "bg-emerald-400/15 text-emerald-300 border-emerald-400/30" },
  rejected: { teks: "Ditolak", warna: "bg-rose-400/15 text-rose-300 border-rose-400/30" },
};

const inputCls =
  "mt-2 w-full rounded-xl border border-white/10 bg-white/[.04] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-[#facc15] transition";

export default function CekStatusPage() {
  const [kode, setKode] = useState("");
  const [email, setEmail] = useState("");
  const [hasil, setHasil] = useState<HasilStatus | null>(null);
  const [pesan, setPesan] = useState("");
  const [memuat, setMemuat] = useState(false);
  const [modeLupa, setModeLupa] = useState(false);
  const [emailLupa, setEmailLupa] = useState("");
  const [pesanLupa, setPesanLupa] = useState("");

  async function cekStatus(e: FormEvent) {
    e.preventDefault();
    setMemuat(true);
    setPesan("");
    setHasil(null);
    try {
      const res = await fetch("/api/information-requests/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kode, email }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) setPesan(json?.error || "Status belum dapat dicek. Coba lagi.");
      else setHasil(json.data);
    } catch {
      setPesan("Terjadi kesalahan jaringan. Coba lagi.");
    } finally {
      setMemuat(false);
    }
  }

  async function lupaKode(e: FormEvent) {
    e.preventDefault();
    setPesanLupa("");
    try {
      const res = await fetch("/api/information-requests/lupa-kode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailLupa }),
      });
      const json = await res.json().catch(() => null);
      setPesanLupa(json?.message || json?.error || "Permintaan belum dapat diproses.");
    } catch {
      setPesanLupa("Terjadi kesalahan jaringan. Coba lagi.");
    }
  }

  const query = hasil ? `kode=${encodeURIComponent(hasil.kode)}&email=${encodeURIComponent(email)}` : "";

  return (
    <main className="mx-auto max-w-3xl px-5 py-16 md:py-24">
      <span className="rounded-full border border-[#facc15]/25 bg-[#facc15]/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-[#facc15]">
        Layanan Informasi
      </span>
      <h1 className="mt-5 text-3xl font-bold text-white md:text-5xl" style={{ fontFamily: "'Playfair Display', serif" }}>
        Cek Status Permohonan
      </h1>
      <p className="mt-4 text-sm leading-7 text-gray-400 md:text-base">
        Masukkan kode permohonan atau keberatan beserta email yang Anda isi saat mengirim formulir untuk melihat status
        dan balasan dari petugas PPID.
      </p>

      <form onSubmit={cekStatus} className="mt-8 grid gap-5 rounded-[30px] border border-white/10 bg-[#1f2937]/80 p-6 md:p-8">
        <label className="block text-sm font-semibold text-gray-200">
          Kode Permohonan / Keberatan <span className="text-red-400">*</span>
          <input
            required
            value={kode}
            maxLength={14}
            onChange={(e) => setKode(e.target.value.toUpperCase())}
            placeholder="Contoh: PI-2026-K7M4QX"
            className={inputCls}
          />
          <span className="mt-1.5 block text-xs font-normal text-gray-400">Kode ada di halaman sukses, bukti permohonan, dan email Anda.</span>
        </label>
        <label className="block text-sm font-semibold text-gray-200">
          Email <span className="text-red-400">*</span>
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
          <span className="mt-1.5 block text-xs font-normal text-gray-400">Email yang sama dengan email saat mengirim formulir.</span>
        </label>
        <button
          type="submit"
          disabled={memuat}
          className="rounded-2xl bg-[#facc15] px-6 py-3 text-sm font-black uppercase tracking-[0.15em] text-[#111928] transition hover:bg-white disabled:opacity-70"
        >
          {memuat ? "Mengecek..." : "Cek Status"}
        </button>
        {pesan && <p className="rounded-2xl border border-rose-400/30 bg-rose-400/10 p-4 text-sm text-rose-200">{pesan}</p>}
      </form>

      {hasil && (
        <section className="mt-8 rounded-[30px] border border-[#facc15]/30 bg-[#1f2937]/80 p-6 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-wider text-gray-400">{hasil.jenis}</p>
              <p className="text-2xl font-bold tracking-widest text-[#facc15]">{hasil.kode}</p>
            </div>
            <span className={`rounded-full border px-4 py-1.5 text-sm font-bold ${LABEL_STATUS[hasil.status]?.warna || ""}`}>
              {LABEL_STATUS[hasil.status]?.teks || hasil.status}
            </span>
          </div>
          <dl className="mt-6 grid gap-4 text-sm">
            <div>
              <dt className="text-gray-400">Tanggal Pengajuan</dt>
              <dd className="text-white">{hasil.tanggal}</dd>
            </div>
            {hasil.kode_permohonan && (
              <div>
                <dt className="text-gray-400">Kode Permohonan yang Diajukan Keberatan</dt>
                <dd className="text-white">{hasil.kode_permohonan}</dd>
              </div>
            )}
            <div>
              <dt className="text-gray-400">Rincian</dt>
              <dd className="whitespace-pre-wrap text-white">{hasil.rincian || "-"}</dd>
            </div>
            {hasil.hari_kerja_berjalan !== null && (
              <div>
                <dt className="text-gray-400">Lama Proses</dt>
                <dd className="text-white">
                  {hasil.hari_kerja_berjalan} dari {hasil.batas_hari_kerja} hari kerja
                </dd>
              </div>
            )}
            <div>
              <dt className="text-gray-400">Balasan Petugas</dt>
              <dd className="whitespace-pre-wrap rounded-xl bg-white/[.04] p-3 text-white">
                {hasil.balasan || "Belum ada balasan dari petugas."}
              </dd>
            </div>
          </dl>
          <div className="mt-6 flex flex-wrap gap-3">
            {hasil.ada_berkas_jawaban && (
              <a
                href={`/api/information-requests/jawaban?${query}`}
                className="rounded-xl bg-[#facc15] px-4 py-2 text-sm font-bold text-[#111928] hover:bg-white"
              >
                <i className="fa-solid fa-download mr-2" />
                Unduh Berkas Jawaban
              </a>
            )}
            <a
              href={`/api/information-requests/bukti?${query}`}
              className="rounded-xl border border-[#facc15]/50 px-4 py-2 text-sm font-semibold text-[#facc15] hover:bg-[#facc15]/10"
            >
              <i className="fa-solid fa-file-arrow-down mr-2" />
              Unduh Bukti
            </a>
          </div>
        </section>
      )}

      <div className="mt-8 rounded-[30px] border border-white/10 bg-[#1f2937]/50 p-6 md:p-8">
        <button type="button" onClick={() => setModeLupa(!modeLupa)} className="text-sm font-semibold text-[#facc15] underline">
          Lupa kode?
        </button>
        {modeLupa && (
          <form onSubmit={lupaKode} className="mt-4 grid gap-4">
            <p className="text-sm text-gray-400">
              Masukkan email yang dipakai saat mengirim formulir. Daftar kode akan dikirim ke email tersebut.
            </p>
            <input
              required
              type="email"
              value={emailLupa}
              onChange={(e) => setEmailLupa(e.target.value)}
              placeholder="email@contoh.com"
              className={inputCls}
            />
            <button type="submit" className="justify-self-start rounded-xl border border-[#facc15]/50 px-5 py-2 text-sm font-semibold text-[#facc15] hover:bg-[#facc15]/10">
              Kirim Kode ke Email
            </button>
            {pesanLupa && <p className="text-sm text-gray-300">{pesanLupa}</p>}
          </form>
        )}
      </div>
    </main>
  );
}
