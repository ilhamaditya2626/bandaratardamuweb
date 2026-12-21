"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";

type Ringkasan = { label: string; nilai: string | number }[];
type DataDashboard = Record<"permohonan" | "keberatan" | "kinerja" | "kritik" | "penerbangan", { judul: string; ringkasan: Ringkasan; jenis: string }>;

const tahunIni = new Date().getFullYear();

// Dashboard pimpinan: ringkasan kinerja pengelolaan layanan dalam satu tahun.
export default function DashboardPimpinanPage() {
  const [tahun, setTahun] = useState(tahunIni);
  const [data, setData] = useState<DataDashboard | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setData(null);
    setError("");
    fetch(`/api/admin/laporan?jenis=dashboard&tahun=${tahun}`)
      .then((r) => r.json())
      .then((j) => (j?.success ? setData(j.data) : setError(j?.error || "Gagal memuat dashboard.")))
      .catch(() => setError("Gagal memuat dashboard."));
  }, [tahun]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">Dashboard Kinerja</h2>
          <p className="mt-1 text-sm text-gray-500">Ringkasan pengelolaan layanan informasi dan operasional bandara.</p>
        </div>
        <label className="text-sm font-semibold text-gray-700">
          Tahun{" "}
          <select value={tahun} onChange={(e) => setTahun(Number(e.target.value))} className="ml-2 rounded-lg border border-gray-300 px-3 py-2 text-sm">
            {Array.from({ length: 5 }, (_, i) => tahunIni - i).map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {!data && !error && (
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Memuat ringkasan...
        </div>
      )}

      {data &&
        (["kinerja", "permohonan", "keberatan", "kritik", "penerbangan"] as const).map((k) => (
          <section key={k} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-bold text-gray-900">{data[k].judul}</h3>
              <Link href={`/admin/pimpinan/laporan?jenis=${data[k].jenis}`} className="text-sm font-semibold text-blue-600 hover:underline">
                Lihat laporan
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
              {data[k].ringkasan.map((r) => (
                <div key={r.label} className="rounded-xl bg-sky-50 p-3">
                  <div className="text-xs text-gray-500">{r.label}</div>
                  <div className="mt-1 text-xl font-bold text-sky-900">{r.nilai}</div>
                </div>
              ))}
            </div>
          </section>
        ))}
    </div>
  );
}
