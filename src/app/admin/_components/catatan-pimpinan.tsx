"use client";

import { useEffect, useState } from "react";
import { MessageSquareWarning } from "lucide-react";

type Catatan = { id: string; jenis_laporan: string; periode: string; isi: string; created_at: string; penulis: string | null };

// Catatan kinerja dari pimpinan, tampil di dashboard admin (tidak tampil di halaman publik).
export function CatatanPimpinanPanel() {
  const [catatan, setCatatan] = useState<Catatan[]>([]);

  useEffect(() => {
    fetch("/api/admin/catatan-kinerja")
      .then((r) => r.json())
      .then((j) => setCatatan(j?.success ? j.data.slice(0, 5) : []))
      .catch(() => setCatatan([]));
  }, []);

  if (!catatan.length) return null;
  return (
    <section className="mb-8 rounded-2xl border border-amber-200 bg-amber-50 p-5">
      <h2 className="flex items-center gap-2 text-base font-bold text-amber-900">
        <MessageSquareWarning className="h-5 w-5" />
        Catatan Kinerja dari Pimpinan
      </h2>
      <ul className="mt-3 space-y-3">
        {catatan.map((c) => (
          <li key={c.id} className="rounded-xl bg-white p-3 text-sm text-slate-700 shadow-sm">
            <div className="text-xs font-semibold text-amber-800">
              {c.jenis_laporan} • {c.periode} • {new Date(c.created_at).toLocaleDateString("id-ID")} • {c.penulis || "Pimpinan"}
            </div>
            <p className="mt-1 whitespace-pre-wrap">{c.isi}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
