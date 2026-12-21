"use client";

import { FormEvent, Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, Printer } from "lucide-react";

const JENIS = [
  { key: "permohonan", judul: "Laporan Permohonan Informasi" },
  { key: "keberatan", judul: "Laporan Keberatan Informasi" },
  { key: "kritik-saran", judul: "Laporan Kritik dan Saran" },
  { key: "penerbangan-penumpang", judul: "Laporan Penerbangan dan Penumpang" },
  { key: "kinerja", judul: "Laporan Kinerja Pengelola" },
  { key: "rekapitulasi", judul: "Laporan Rekapitulasi Layanan Informasi Publik" },
  { key: "publikasi", judul: "Laporan Publikasi Informasi" },
  { key: "kepegawaian", judul: "Laporan Kepegawaian" },
];

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const tahunIni = new Date().getFullYear();

type Laporan = {
  judul: string;
  periode: string;
  ringkasan: { label: string; nilai: string | number }[];
  kolom: string[];
  baris: (string | number)[][];
};

function LaporanContent() {
  const params = useSearchParams();
  const [jenis, setJenis] = useState(params.get("jenis") || "permohonan");
  const [tahun, setTahun] = useState(tahunIni);
  const [bulan, setBulan] = useState("");
  const [laporan, setLaporan] = useState<Laporan | null>(null);
  const [memuat, setMemuat] = useState(false);
  const [error, setError] = useState("");
  const [catatan, setCatatan] = useState("");
  const [pesanCatatan, setPesanCatatan] = useState("");

  const muat = useCallback(() => {
    setMemuat(true);
    setError("");
    fetch(`/api/admin/laporan?jenis=${jenis}&tahun=${tahun}${bulan ? `&bulan=${bulan}` : ""}`)
      .then((r) => r.json())
      .then((j) => (j?.success ? setLaporan(j.data) : setError(j?.error || "Gagal memuat laporan.")))
      .catch(() => setError("Gagal memuat laporan."))
      .finally(() => setMemuat(false));
  }, [jenis, tahun, bulan]);

  useEffect(() => {
    muat();
  }, [muat]);

  async function kirimCatatan(e: FormEvent) {
    e.preventDefault();
    setPesanCatatan("");
    const res = await fetch("/api/admin/catatan-kinerja", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jenis_laporan: jenis, periode: laporan?.periode || String(tahun), isi: catatan }),
    }).catch(() => null);
    const j = await res?.json().catch(() => null);
    if (res?.ok && j?.success) {
      setCatatan("");
      setPesanCatatan("Catatan terkirim dan tampil di dashboard admin.");
    } else setPesanCatatan(j?.error || "Catatan gagal dikirim.");
  }

  return (
    <div className="space-y-6">
      <style>{`@media print { aside, header, .no-print { display: none !important; } main { padding: 0 !important; background: #fff !important; } }`}</style>

      <div className="no-print flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm md:flex-row md:items-end">
        <label className="flex-1 text-sm font-semibold text-gray-700">
          Jenis Laporan
          <select value={jenis} onChange={(e) => setJenis(e.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
            {JENIS.map((j) => (
              <option key={j.key} value={j.key}>
                {j.judul}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold text-gray-700">
          Bulan
          <select value={bulan} onChange={(e) => setBulan(e.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
            <option value="">Semua Bulan</option>
            {BULAN.map((b, i) => (
              <option key={b} value={i + 1}>
                {b}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold text-gray-700">
          Tahun
          <select value={tahun} onChange={(e) => setTahun(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
            {Array.from({ length: 5 }, (_, i) => tahunIni - i).map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Printer className="h-4 w-4" />
          Cetak / Simpan PDF
        </button>
      </div>

      {error && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {memuat && (
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Memuat laporan...
        </div>
      )}

      {laporan && !memuat && (
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">UPBU Kelas III Tardamu Sabu</p>
            <h2 className="mt-1 text-xl font-bold text-gray-900">{laporan.judul}</h2>
            <p className="text-sm text-gray-600">Periode: {laporan.periode}</p>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            {laporan.ringkasan.map((r) => (
              <div key={r.label} className="rounded-xl border border-sky-100 bg-sky-50 p-3">
                <div className="text-xs text-gray-500">{r.label}</div>
                <div className="mt-1 text-lg font-bold text-sky-900">{r.nilai}</div>
              </div>
            ))}
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="bg-sky-100 text-sky-900">
                  <th className="border border-sky-200 p-2">No</th>
                  {laporan.kolom.map((k) => (
                    <th key={k} className="border border-sky-200 p-2">
                      {k}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {laporan.baris.length === 0 ? (
                  <tr>
                    <td colSpan={laporan.kolom.length + 1} className="border border-gray-200 p-4 text-center text-gray-500">
                      Tidak ada data pada periode ini.
                    </td>
                  </tr>
                ) : (
                  laporan.baris.map((b, i) => (
                    <tr key={i} className={b.includes("Terlambat") ? "bg-red-50" : ""}>
                      <td className="border border-gray-200 p-2">{i + 1}</td>
                      {b.map((sel, j) => (
                        <td key={j} className="border border-gray-200 p-2 align-top">
                          {sel}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-right text-xs text-gray-500">
            Dicetak: {new Date().toLocaleString("id-ID", { timeZone: "Asia/Makassar" })} WITA
          </p>
        </section>
      )}

      {laporan && (
        <form onSubmit={kirimCatatan} className="no-print rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <h3 className="text-sm font-bold text-amber-900">Catatan Kinerja untuk Pengelola</h3>
          <p className="mt-1 text-xs text-amber-800">
            Catatan tampil di dashboard admin dan tidak ditampilkan di halaman publik.
          </p>
          <textarea
            required
            maxLength={2000}
            rows={3}
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            placeholder="Contoh: masih ada 3 permohonan yang lewat 10 hari kerja, mohon segera ditindaklanjuti."
            className="mt-3 w-full rounded-lg border border-amber-300 bg-white p-3 text-sm outline-none focus:border-amber-500"
          />
          <div className="mt-3 flex items-center gap-3">
            <button type="submit" className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700">
              Kirim Catatan
            </button>
            {pesanCatatan && <span className="text-sm text-amber-900">{pesanCatatan}</span>}
          </div>
        </form>
      )}
    </div>
  );
}

export default function LaporanPimpinanPage() {
  return (
    <Suspense fallback={null}>
      <LaporanContent />
    </Suspense>
  );
}
