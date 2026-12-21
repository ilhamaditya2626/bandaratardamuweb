"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { PILIHAN_INFORMASI, PILIHAN_PEKERJAAN } from "@/lib/ppid-options";

// Keterangan di bawah setiap kolom memberi tahu isian yang diterima sebelum pengguna mengisi.
const base = [
  { name: "email", label: "Email", type: "email", hint: "Gunakan email aktif. Kode permohonan dikirim ke email ini." },
  { name: "name", label: "Nama Lengkap", digits: "name" as const, hint: "Hanya huruf, sesuai nama pada kartu identitas." },
  { name: "phone", label: "No. Telepon / WhatsApp", type: "tel", digits: "phone" as const, hint: "Hanya angka, 10–15 digit." },
  { name: "address", label: "Alamat Lengkap", area: true, hint: "Tulis alamat lengkap sesuai kartu identitas." },
];

const PETUNJUK_IDENTITAS: Record<string, string> = {
  KTP: "Hanya angka, 16 digit NIK.",
  NPWP: "Hanya angka, 15 atau 16 digit.",
  SIM: "Hanya angka, 12–14 digit.",
  Paspor: "Huruf dan angka, maksimal 9 karakter.",
};

const selectCls =
  "mt-2 w-full rounded-xl border border-white/10 bg-[#111928] px-4 py-3 text-sm text-white focus:border-[#facc15] outline-none";
const inputCls =
  "mt-2 w-full rounded-xl border border-white/10 bg-white/[.04] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-[#facc15] transition";

function Hint({ text }: { text: string }) {
  return <span className="mt-1.5 block text-xs font-normal leading-relaxed text-gray-400">{text}</span>;
}

// Combo: pilihan tetap, dan kolom ketik muncul bila memilih "Lainnya".
function ComboField({
  name,
  label,
  options,
  otherName,
  otherLabel,
  hint,
}: {
  name: string;
  label: string;
  options: readonly string[];
  otherName?: string;
  otherLabel?: string;
  hint?: string;
}) {
  const [value, setValue] = useState("");
  return (
    <label className="block text-sm font-semibold text-gray-200">
      {label}
      <span className="text-red-400"> *</span>
      <select name={name} required value={value} onChange={(e) => setValue(e.target.value)} className={selectCls}>
        <option value="" disabled>
          Pilih salah satu
        </option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      {hint && <Hint text={hint} />}
      {otherName && value === "Lainnya" && (
        <input name={otherName} required maxLength={150} placeholder={otherLabel} className={inputCls} />
      )}
    </label>
  );
}

const reasons = [
  "Permohonan informasi ditolak",
  "Informasi berkala tidak disediakan",
  "Permintaan informasi tidak ditanggapi",
  "Permintaan informasi ditanggapi tidak sebagaimana diminta",
  "Permintaan informasi tidak dipenuhi",
  "Biaya yang dikenakan tidak wajar",
  "Informasi disampaikan melebihi jangka waktu ditentukan",
  "Yang lain",
];

// Menghapus karakter yang tidak diizinkan saat pengguna mengetik.
function filterInput(value: string, digits?: "phone" | "number" | "alnum" | "name") {
  if (digits === "name") return value.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ\s.,'-]/g, "");
  if (digits === "phone") return value.replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "");
  if (digits === "number") return value.replace(/\D/g, "");
  if (digits === "alnum") return value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  return value;
}

// Pesan peringatan yang muncul di bawah kolom saat pengguna mengetik karakter yang tidak diizinkan.
const FILTER_WARNING: Record<"phone" | "number" | "alnum" | "name", string> = {
  phone: "Nomor telepon hanya boleh diisi angka.",
  number: "Nomor identitas hanya boleh diisi angka.",
  alnum: "Nomor paspor hanya boleh diisi huruf dan angka.",
  name: "Nama hanya boleh diisi huruf.",
};

function Field({
  name,
  label,
  type = "text",
  area = false,
  required = true,
  digits,
  maxLength,
  placeholder,
  hint,
}: {
  name: string;
  label: string;
  type?: string;
  area?: boolean;
  required?: boolean;
  digits?: "phone" | "number" | "alnum" | "name";
  maxLength?: number;
  placeholder?: string;
  hint?: string;
}) {
  const [warning, setWarning] = useState(false);
  const cls =
    "mt-2 w-full rounded-xl border border-white/10 bg-white/[.04] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-[#facc15] transition";
  return (
    <label className="block text-sm font-semibold text-gray-200">
      {label}
      {required && <span className="text-red-400"> *</span>}
      {area ? (
        <textarea name={name} required={required} rows={4} className={cls} placeholder={placeholder} />
      ) : (
        <input
          name={name}
          type={type}
          required={required}
          className={cls}
          maxLength={maxLength ?? (digits === "phone" ? 15 : undefined)}
          placeholder={placeholder ?? (digits === "phone" ? "Contoh: 081234567890" : undefined)}
          inputMode={digits === "phone" || digits === "number" ? "numeric" : undefined}
          onInput={
            digits
              ? (e) => {
                  const raw = e.currentTarget.value;
                  const filtered = filterInput(raw, digits);
                  e.currentTarget.value = filtered;
                  // Peringatan muncul saat ada karakter yang ditolak dan hilang
                  // setelah pengguna mengetik karakter yang benar.
                  if (filtered !== raw) setWarning(true);
                  else if ((e.nativeEvent as InputEvent).data) setWarning(false);
                }
              : undefined
          }
        />
      )}
      {hint && <Hint text={hint} />}
      {digits && warning && (
        <span role="alert" className="mt-1 block text-xs font-medium text-red-400">
          {FILTER_WARNING[digits]}
        </span>
      )}
    </label>
  );
}

type PpidFormsProps = {
  /** Pre-select the form type. When set, the tab switcher is completely hidden. */
  defaultKind?: "information" | "objection";
  /** Called when user clicks close or wants to hide the form */
  onClose?: () => void;
};

export function PpidForms({ defaultKind, onClose }: PpidFormsProps = {}) {
  const [kind, setKind] = useState<"information" | "objection">(
    defaultKind || "information"
  );
  const [message, setMessage] = useState("");
  const [kode, setKode] = useState("");
  const [emailPemohon, setEmailPemohon] = useState("");
  const [copied, setCopied] = useState(false);
  const [identityType, setIdentityType] = useState("KTP");
  const [sending, setSending] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (defaultKind) {
      setKind(defaultKind);
    }
  }, [defaultKind]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const emailDiisi = String(new FormData(form).get("email") || "");
    setSending(true);
    setMessage("");
    setKode("");
    setCopied(false);
    try {
      const res = await fetch("/api/information-requests", {
        method: "POST",
        body: new FormData(form),
      });

      // Saat server/proxy sementara tidak tersedia, responsnya bisa berupa HTML
      // (mis. 503), bukan JSON. Jangan biarkan `res.json()` menyamarkan pesan
      // sebenarnya sebagai "Unexpected token <".
      const responseText = await res.text();
      let json: { message?: string; error?: string; kode?: string } | null = null;
      try {
        json = responseText ? JSON.parse(responseText) : null;
      } catch {
        // Respons non-JSON ditangani melalui status HTTP di bawah.
      }
      setSending(false);
      if (!res.ok) {
        setMessage(
          json?.error ||
            (res.status === 503
              ? "Layanan sedang tidak tersedia. Silakan coba beberapa saat lagi."
              : "Permohonan belum dapat dikirim. Silakan coba lagi.")
        );
        return;
      }

      setMessage(json?.message || "Permohonan berhasil dikirim ke PPID.");
      setKode(json?.kode || "");
      setEmailPemohon(emailDiisi);
      if (res.ok) {
        form.reset();
        setIdentityType("KTP");
      }
    } catch (err) {
      console.error("Form submit error:", err);
      setSending(false);
      setMessage("Terjadi kesalahan jaringan saat mengirim formulir.");
    }
  }

  const showTabs = !defaultKind;

  return (
    <div className="mx-auto max-w-5xl" ref={formRef}>
      {/* Top Bar when opened with a specific form type */}
      {defaultKind ? (
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#facc15]/30 bg-[#facc15]/10 p-5 shadow-lg">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#facc15] text-xl text-[#111928] shadow-md">
              <i
                className={`fa-solid ${
                  defaultKind === "information"
                    ? "fa-file-invoice"
                    : "fa-file-shield"
                }`}
              />
            </div>
            <div>
              <span className="rounded bg-[#facc15]/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#facc15]">
                {defaultKind === "information"
                  ? "Formulir Permohonan Informasi"
                  : "Formulir Pengajuan Keberatan"}
              </span>
              <h3 className="text-lg font-bold text-white mt-0.5">
                {defaultKind === "information"
                  ? "Pengajuan Permintaan Informasi Publik"
                  : "Pernyataan Keberatan Pelayanan Informasi"}
              </h3>
            </div>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 self-start sm:self-center rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs font-bold text-gray-300 transition hover:border-red-400 hover:bg-red-500/10 hover:text-red-300"
            >
              <i className="fa-solid fa-xmark text-xs" /> Tutup Formulir
            </button>
          )}
        </div>
      ) : (
        /* Standalone tab buttons only shown if no specific defaultKind */
        showTabs && (
          <div className="mb-8 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => setKind("information")}
              className={`rounded-full px-6 py-3 text-sm font-bold transition ${
                kind === "information"
                  ? "bg-[#facc15] text-[#111928] shadow-lg"
                  : "border border-white/10 text-white hover:border-[#facc15]/50"
              }`}
            >
              Permohonan Informasi
            </button>
            <button
              type="button"
              onClick={() => setKind("objection")}
              className={`rounded-full px-6 py-3 text-sm font-bold transition ${
                kind === "objection"
                  ? "bg-[#facc15] text-[#111928] shadow-lg"
                  : "border border-white/10 text-white hover:border-[#facc15]/50"
              }`}
            >
              Pengajuan Keberatan
            </button>
          </div>
        )
      )}

      {/* Main Form Container */}
      <form
        onSubmit={submit}
        className="rounded-[30px] border border-white/10 bg-[#1f2937]/80 p-6 shadow-2xl md:p-10"
      >
        <input type="hidden" name="request_type" value={kind} />
        {/* Honeypot anti-spam: tidak terlihat oleh pengguna, hanya diisi oleh bot. */}
        <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
          <label>
            Website
            <input name="website" type="text" tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#facc15]/30 bg-[#facc15]/10 p-4 text-sm text-gray-200">
          <i className="fa-solid fa-clock mt-0.5 text-[#facc15]" />
          <span>
            {kind === "information" ? "Permohonan" : "Keberatan"} diproses{" "}
            <strong className="text-[#facc15]">paling lambat 10 hari kerja</strong> sejak diterima. Setelah formulir
            dikirim, Anda mendapat kode untuk mengecek status melalui menu{" "}
            <a href="/cek-status" className="font-semibold text-[#facc15] underline">
              Cek Status
            </a>
            .
          </span>
        </div>

        {kind === "objection" && (
          <div className="mb-5">
            <Field
              name="kode_permohonan"
              label="Kode Permohonan yang Diajukan Keberatan"
              maxLength={14}
              placeholder="Contoh: PI-2026-K7M4QX"
              hint="Keberatan hanya dapat diajukan atas permohonan yang pernah Anda kirim. Lihat kode di email permohonan Anda, dan isi email yang sama dengan email saat permohonan."
            />
          </div>
        )}

        <div className="grid gap-5 md:grid-cols-2">
          {base.map((x) => (
            <Field key={x.name} {...x} />
          ))}
          <ComboField
            name="occupation"
            label="Pekerjaan"
            options={PILIHAN_PEKERJAAN}
            otherName="occupation_other"
            otherLabel="Tulis pekerjaan Anda"
            hint="Pilih dari daftar. Jika tidak ada, pilih Lainnya lalu tulis pekerjaan Anda."
          />
          <label className="block text-sm font-semibold text-gray-200">
            Jenis Identitas <span className="text-red-400">*</span>
            <select
              name="identity_type"
              required
              value={identityType}
              onChange={(e) => setIdentityType(e.target.value)}
              className="mt-2 w-full rounded-xl border border-white/10 bg-[#111928] px-4 py-3 text-sm text-white focus:border-[#facc15] outline-none"
            >
              <option value="KTP">KTP</option>
              <option value="NPWP">NPWP</option>
              <option value="SIM">SIM</option>
              <option value="Paspor">Paspor</option>
            </select>
          </label>
          <Field
            key={identityType}
            name="identity_number"
            label="Nomor Identitas (NPWP/KTP/SIM/Paspor)"
            digits={identityType === "Paspor" ? "alnum" : "number"}
            maxLength={({ KTP: 16, NPWP: 16, SIM: 14, Paspor: 9 } as Record<string, number>)[identityType]}
            hint={PETUNJUK_IDENTITAS[identityType]}
            placeholder={({ KTP: "16 digit NIK", NPWP: "15 atau 16 digit angka", SIM: "12–14 digit angka", Paspor: "Contoh: A1234567" } as Record<string, string>)[identityType]}
          />
          <label className="block text-sm font-semibold text-gray-200">
            Unggah Foto Identitas <span className="text-red-400">*</span>
            <input
              name="identity_file"
              type="file"
              required
              accept="image/*,.pdf"
              className="mt-2 block w-full text-sm text-gray-400 file:mr-4 file:rounded-lg file:border-0 file:bg-[#facc15] file:px-4 file:py-2 file:font-bold file:text-[#111928]"
            />
            <Hint text="Format PDF, JPG, PNG, atau WebP, maksimal 20 MB. Berkas otomatis diberi tanda air dan dienkripsi." />
          </label>
          <Field
            name="institution"
            label="Asal Instansi / Lembaga (isi '-' jika pribadi)"
            required={false}
            hint="Boleh dikosongkan atau isi '-' jika mengajukan secara pribadi."
          />
        </div>

        {kind === "information" ? (
          <div className="mt-5 grid gap-5 border-t border-white/10 pt-5">
            <ComboField
              name="information_category"
              label="Rincian Informasi yang Dibutuhkan"
              options={PILIHAN_INFORMASI}
              hint="Pilih jenis informasi yang tersedia di sistem. Jika tidak ada, pilih Lainnya."
            />
            <Field
              name="information_detail"
              label="Keterangan Rincian Informasi"
              area
              placeholder="Contoh: jadwal penerbangan bulan Juni 2026"
              hint="Jelaskan data yang diminta secara singkat, misalnya periode atau bagian data yang dibutuhkan."
            />
            <Field
              name="purpose"
              label="Tujuan Penggunaan Informasi"
              area
              hint="Contoh: bahan penelitian skripsi, bahan pemberitaan, atau keperluan pribadi."
            />
            <label className="text-sm font-semibold text-gray-200">
              Dokumen Pendukung Tambahan (Opsional)
              <input
                name="supporting_file"
                type="file"
                accept="image/*,.pdf"
                className="mt-2 block w-full text-sm text-gray-400 file:mr-4 file:rounded-lg file:border-0 file:bg-white/10 file:px-4 file:py-2 file:font-semibold file:text-white"
              />
              <Hint text="Opsional. Format PDF, JPG, PNG, atau WebP, maksimal 20 MB." />
            </label>
          </div>
        ) : (
          <div className="mt-5 grid gap-5 border-t border-white/10 pt-5">
            <label className="text-sm font-semibold text-gray-200">
              Alasan Pengajuan Keberatan <span className="text-red-400">*</span>
              <select
                name="objection_reason"
                required
                className="mt-2 w-full rounded-xl border border-white/10 bg-[#111928] px-4 py-3 text-sm text-white focus:border-[#facc15] outline-none"
              >
                {reasons.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
            <Field
              name="objection_reason_other"
              label="Keterangan Alasan Lain (jika memilih 'Yang lain')"
              required={false}
              hint="Diisi hanya jika memilih alasan 'Yang lain'."
            />
            <Field
              name="case_position"
              label="Kasus Posisi (Ringkasan persoalan / kronologi)"
              area
              hint="Ceritakan singkat persoalannya dan kronologinya."
            />
          </div>
        )}

        <div className="mt-6 max-w-sm">
          <Field
            name="submitted_on"
            label={
              kind === "information"
                ? "Tanggal Permohonan"
                : "Tanggal Keberatan"
            }
            type="date"
            hint="Pilih tanggal hari ini."
          />
        </div>

        <label className="mt-6 flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[.03] p-4 text-sm text-gray-300">
          <input name="consent" type="checkbox" required className="mt-1 h-4 w-4 shrink-0 accent-[#facc15]" />
          <span>
            Saya menyetujui bahwa data pribadi dan berkas identitas yang saya kirim hanya digunakan untuk memproses{" "}
            {kind === "information" ? "permohonan" : "keberatan"} informasi ini. Berkas identitas diberi tanda air,
            disimpan dalam bentuk terenkripsi, dan hanya dapat dibuka oleh petugas PPID UPBU Tardamu.
            <span className="text-red-400"> *</span>
          </span>
        </label>

        {message && (
          <div
            className={`mt-6 rounded-2xl p-4 text-sm font-medium ${
              message.includes("berhasil") || message.includes("sukses")
                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                : "bg-rose-500/15 text-rose-300 border border-rose-500/30"
            }`}
          >
            {message}
          </div>
        )}

        {kode && (
          <div className="mt-4 rounded-2xl border border-[#facc15]/40 bg-[#facc15]/10 p-5 text-center">
            <p className="text-sm text-gray-200">
              Kode {kind === "information" ? "permohonan" : "keberatan"} Anda:
            </p>
            <p className="mt-2 text-3xl font-bold tracking-widest text-[#facc15]">{kode}</p>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(kode).then(() => setCopied(true)).catch(() => setCopied(false));
              }}
              className="mt-3 rounded-xl border border-[#facc15]/50 px-4 py-2 text-sm font-semibold text-[#facc15] hover:bg-[#facc15]/10 transition"
            >
              <i className="fa-solid fa-copy mr-2" />
              {copied ? "Kode disalin" : "Salin Kode"}
            </button>
            {emailPemohon && (
              <a
                href={`/api/information-requests/bukti?kode=${encodeURIComponent(kode)}&email=${encodeURIComponent(emailPemohon)}`}
                className="mt-3 ml-2 inline-block rounded-xl border border-[#facc15]/50 px-4 py-2 text-sm font-semibold text-[#facc15] hover:bg-[#facc15]/10 transition"
              >
                <i className="fa-solid fa-file-arrow-down mr-2" />
                Unduh Bukti
              </a>
            )}
            <p className="mt-3 text-xs leading-relaxed text-gray-300">
              Simpan kode ini untuk mengecek status di menu{" "}
              <a href="/cek-status" className="font-semibold text-[#facc15] underline">
                Cek Status
              </a>
              . Kode juga dikirim ke email yang Anda isi pada formulir.
            </p>
          </div>
        )}

        <div className="mt-8 border-t border-white/10 pt-6">
          <p className="flex items-start gap-2 text-xs leading-relaxed text-gray-400">
            <i className="fa-solid fa-shield-halved mt-0.5 shrink-0 text-[#facc15]" />
            <span>
              Data pribadi Anda akan dijaga dengan aman dan tidak disebarluaskan
              kepada pihak lain tanpa persetujuan atau dasar hukum yang sah.
            </span>
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center gap-2 rounded-full bg-[#facc15] px-8 py-3.5 text-sm font-bold text-[#111928] shadow-[0_4px_20px_rgba(250,204,21,0.25)] transition hover:scale-105 disabled:opacity-60"
          >
            {sending ? (
              <>
                <i className="fa-solid fa-circle-notch fa-spin" />
                Mengirim Formulir...
              </>
            ) : (
              <>
                <i className="fa-solid fa-paper-plane" />
                Kirim Formulir Sekarang
              </>
            )}
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-white/15 px-6 py-3.5 text-sm font-semibold text-gray-300 transition hover:border-white/30 hover:text-white"
            >
              Batal & Tutup
            </button>
          )}
          </div>
        </div>
      </form>
    </div>
  );
}

const months = [
  { value: "1", label: "Januari" },
  { value: "2", label: "Februari" },
  { value: "3", label: "Maret" },
  { value: "4", label: "April" },
  { value: "5", label: "Mei" },
  { value: "6", label: "Juni" },
  { value: "7", label: "Juli" },
  { value: "8", label: "Agustus" },
  { value: "9", label: "September" },
  { value: "10", label: "Oktober" },
  { value: "11", label: "November" },
  { value: "12", label: "Desember" },
];

export function RequestStatistics() {
  const now = new Date();
  const currentMonthStr = String(now.getMonth() + 1);
  const currentYearStr = String(now.getFullYear());
  const years = Array.from({ length: 6 }, (_, i) => String(now.getFullYear() - i));

  // Default otomatis bulan dan tahun berjalan
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthStr);
  const [selectedYear, setSelectedYear] = useState<string>(currentYearStr);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [data, setData] = useState<{
    total: number;
    accepted: number;
    rejected: number;
    rows: any[];
  } | null>(null);

  useEffect(() => {
    setIsLoading(true);
    const params = new URLSearchParams();
    if (selectedYear) params.set("year", selectedYear);
    if (selectedMonth) params.set("month", selectedMonth);
    const query = params.toString() ? `?${params.toString()}` : "";

    fetch(`/api/information-requests${query}`)
      .then((r) => r.json())
      .then((x) => setData(x.data))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [selectedMonth, selectedYear]);

  const handleResetToCurrent = () => {
    setSelectedMonth(currentMonthStr);
    setSelectedYear(currentYearStr);
  };

  const handleShowAll = () => {
    setSelectedMonth("");
    setSelectedYear("");
  };

  const getPeriodLabel = () => {
    if (!selectedMonth && !selectedYear) return "Semua Periode";
    if (selectedMonth && selectedYear) {
      const m = months.find((x) => x.value === selectedMonth)?.label;
      return `${m} ${selectedYear}`;
    }
    if (selectedMonth) {
      const m = months.find((x) => x.value === selectedMonth)?.label;
      return `Bulan ${m}`;
    }
    return `Tahun ${selectedYear}`;
  };

  const isCurrentMonth = selectedMonth === currentMonthStr && selectedYear === currentYearStr;
  const isAll = !selectedMonth && !selectedYear;
  const isFiltered = Boolean(selectedMonth || selectedYear);

  const total = data?.total || 0;
  const accepted = data?.accepted || 0;
  const rate = total ? Math.round((accepted / total) * 100) : 0;

  return (
    <section className="mx-auto mt-12 max-w-5xl rounded-[30px] border border-white/10 bg-[#1f2937]/70 p-6 md:p-8">
      {/* Header & Filter Controls */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between border-b border-white/10 pb-6">
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-400">
            <i className="fa-solid fa-chart-column" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-2xl text-white font-bold">
                Statistik Permohonan Informasi
              </h3>
              <span className="rounded-full bg-[#facc15]/15 border border-[#facc15]/30 px-3 py-0.5 text-xs font-semibold text-[#facc15]">
                {getPeriodLabel()}
              </span>
            </div>
            <p className="text-sm text-gray-400 mt-0.5">
              Rekapitulasi permohonan informasi publik secara transparan
            </p>
          </div>
        </div>

        {/* Filter Dropdowns */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Month Dropdown */}
          <div className="relative">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="appearance-none rounded-xl border border-white/10 bg-[#111928] pl-3.5 pr-8 py-2.5 text-xs font-semibold text-white focus:border-[#facc15] outline-none transition cursor-pointer hover:border-white/20"
            >
              <option value="">Semua Bulan</option>
              {months.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
            <i className="fa-solid fa-chevron-down pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-gray-400" />
          </div>

          {/* Year Dropdown */}
          <div className="relative">
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="appearance-none rounded-xl border border-white/10 bg-[#111928] pl-3.5 pr-8 py-2.5 text-xs font-semibold text-white focus:border-[#facc15] outline-none transition cursor-pointer hover:border-white/20"
            >
              <option value="">Semua Tahun</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <i className="fa-solid fa-chevron-down pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-gray-400" />
          </div>

          {/* Reset / Shortcut Buttons */}
          {!isCurrentMonth && (
            <button
              type="button"
              onClick={handleResetToCurrent}
              title="Kembali ke bulan berjalan saat ini"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#facc15]/30 bg-[#facc15]/10 px-3.5 py-2.5 text-xs font-bold text-[#facc15] transition hover:bg-[#facc15]/20"
            >
              <i className="fa-solid fa-calendar-day text-[10px]" />
              <span>Bulan Sekarang</span>
            </button>
          )}

          {!isAll && (
            <button
              type="button"
              onClick={handleShowAll}
              title="Tampilkan semua data tanpa filter"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs font-bold text-gray-300 transition hover:border-white/25 hover:text-white"
            >
              <i className="fa-solid fa-list text-[10px]" />
              <span>Semua Periode</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className={`mt-6 grid gap-6 lg:grid-cols-[.7fr_1.3fr] transition-opacity duration-200 ${isLoading ? "opacity-60" : "opacity-100"}`}>
        <div className="rounded-2xl border border-white/10 bg-[#111928]/50 p-6 text-center">
          <p className="text-5xl font-bold text-white">{total}</p>
          <p className="mt-1 text-sm text-gray-400">
            Total permohonan {isFiltered ? `(${getPeriodLabel()})` : ""}
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <span className="rounded-xl bg-emerald-500/10 p-3 text-emerald-400 border border-emerald-500/20">
              Diterima
              <br />
              <b className="text-lg">{accepted}</b>
            </span>
            <span className="rounded-xl bg-red-500/10 p-3 text-red-400 border border-red-500/20">
              Ditolak
              <br />
              <b className="text-lg">{data?.rejected || 0}</b>
            </span>
          </div>
          <p className="mt-4 text-sm text-blue-300">
            Tingkat penerimaan: <b>{rate}%</b>
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-gray-400 border-b border-white/10">
              <tr>
                <th className="p-3">Tanggal</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {/* Nama pemohon dan rincian permohonan tidak ditampilkan kepada publik. */}
              {data?.rows.map((r: any, index: number) => (
                <tr key={`${r.submitted_on}-${index}`} className="text-gray-200 hover:bg-white/[0.02] transition align-top">
                  <td className="p-3 whitespace-nowrap text-xs text-gray-400">
                    {r.submitted_on}
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${
                        r.status === "accepted"
                          ? "bg-emerald-500/15 text-emerald-400"
                          : r.status === "rejected"
                          ? "bg-red-500/15 text-red-400"
                          : "bg-yellow-500/15 text-yellow-400"
                      }`}
                    >
                      {r.status === "accepted"
                        ? "Diterima"
                        : r.status === "rejected"
                        ? "Ditolak"
                        : r.status === "processing"
                        ? "Diproses"
                        : "Menunggu"}
                    </span>
                  </td>
                </tr>
              ))}
              {!data?.rows.length && (
                <tr>
                  <td
                    colSpan={2}
                    className="p-8 text-center text-sm text-gray-500"
                  >
                    {isFiltered
                      ? `Belum ada data permohonan untuk ${getPeriodLabel()}.`
                      : "Belum ada data permohonan yang tercatat."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
