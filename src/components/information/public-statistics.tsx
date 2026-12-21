"use client";

import { useEffect, useState } from "react";

type Statistik = {
  tahun: number;
  permohonan_masuk: number;
  permohonan_diproses: number;
  permohonan_menunggu: number;
  permohonan_selesai: number;
  keberatan_masuk: number;
  kritik_saran_masuk: number;
  berita: number;
  penumpang_datang: number;
  penumpang_berangkat: number;
};

// Statistik otomatis di halaman publik sebagai bentuk keterbukaan pengelolaan data.
export function PublicStatistics() {
  const [data, setData] = useState<Statistik | null>(null);

  useEffect(() => {
    fetch("/api/statistik-publik")
      .then((r) => r.json())
      .then((j) => j?.success && setData(j.data))
      .catch(() => null);
  }, []);

  if (!data) return null;
  const kartu = [
    { label: "Permohonan Masuk", nilai: data.permohonan_masuk, ikon: "fa-inbox" },
    { label: "Sedang Diproses", nilai: data.permohonan_diproses, ikon: "fa-gears" },
    { label: "Menunggu", nilai: data.permohonan_menunggu, ikon: "fa-hourglass-half" },
    { label: "Selesai", nilai: data.permohonan_selesai, ikon: "fa-circle-check" },
    { label: "Keberatan Masuk", nilai: data.keberatan_masuk, ikon: "fa-scale-balanced" },
    { label: "Kritik & Saran Masuk", nilai: data.kritik_saran_masuk, ikon: "fa-comments" },
    { label: "Berita Dipublikasikan", nilai: data.berita, ikon: "fa-newspaper" },
    { label: "Penumpang Datang", nilai: data.penumpang_datang.toLocaleString("id-ID"), ikon: "fa-plane-arrival" },
    { label: "Penumpang Berangkat", nilai: data.penumpang_berangkat.toLocaleString("id-ID"), ikon: "fa-plane-departure" },
  ];

  return (
    <div className="mx-auto mt-8 max-w-5xl rounded-[30px] border border-white/10 bg-[#1f2937]/70 p-6 md:p-8">
      <h3 className="text-lg font-bold text-white md:text-xl">Statistik Pengelolaan Tahun {data.tahun}</h3>
      <p className="mt-1 text-sm text-gray-400">Dihitung otomatis dari data yang dikelola sistem.</p>
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">
        {kartu.map((k) => (
          <div key={k.label} className="rounded-2xl border border-white/10 bg-[#0f172a]/50 p-4">
            <i className={`fa-solid ${k.ikon} text-[#facc15]`} />
            <div className="mt-2 text-2xl font-bold text-white">{k.nilai}</div>
            <div className="text-xs text-gray-400">{k.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
