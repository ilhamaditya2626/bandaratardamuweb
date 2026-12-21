// Pengirim email otomatis untuk kode permohonan dan keberatan informasi.
// Memakai Gmail dengan App Password. Nilai dibaca dari .env:
// EMAIL_PENGIRIM, EMAIL_APP_PASSWORD, EMAIL_NAMA_PENGIRIM.
import nodemailer, { type Transporter } from "nodemailer";

function escapeHtml(text: string) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function alamatCekStatus() {
  const site = (process.env.SITE_URL || process.env.BETTER_AUTH_URL || "https://tardamuairport.id").replace(/\/$/, "");
  return `${site}/cek-status`;
}

let transporter: Transporter | null = null;

function getTransporter() {
  const user = process.env.EMAIL_PENGIRIM;
  const pass = (process.env.EMAIL_APP_PASSWORD || "").replace(/\s+/g, "");
  if (!user || !pass) return null; // Email pengirim belum disetel di .env
  if (!transporter) {
    transporter = nodemailer.createTransport({ service: "gmail", auth: { user, pass } });
  }
  return transporter;
}

export async function sendRequestCodeEmail(input: {
  to: string;
  name: string;
  kode: string;
  request_type: string;
}): Promise<boolean> {
  const mailer = getTransporter();
  if (!mailer) return false;

  const jenis = input.request_type === "objection" ? "keberatan informasi" : "permohonan informasi";
  const namaPengirim = process.env.EMAIL_NAMA_PENGIRIM || "UPBU Tardamu";
  const nama = escapeHtml(input.name || "Bapak/Ibu");
  const kode = escapeHtml(input.kode);

  await mailer.sendMail({
    from: `"${namaPengirim}" <${process.env.EMAIL_PENGIRIM}>`,
    to: input.to,
    subject: `Kode ${jenis} Anda: ${input.kode}`,
    text:
      `Yth. ${input.name || "Bapak/Ibu"},\n\n` +
      `Terima kasih, ${jenis} Anda telah diterima oleh PPID UPBU Kelas III Tardamu.\n\n` +
      `Kode ${jenis}: ${input.kode}\n\n` +
      `Simpan kode ini untuk mengecek status ${jenis} Anda di ${alamatCekStatus()} . ` +
      `${jenis.charAt(0).toUpperCase() + jenis.slice(1)} diproses paling lambat 10 hari kerja sejak diterima.\n\n` +
      `Email ini dikirim otomatis, mohon tidak membalas email ini.\n\n${namaPengirim}`,
    html: `
      <div style="font-family:Arial,sans-serif;font-size:14px;color:#222;line-height:1.6">
        <p>Yth. ${nama},</p>
        <p>Terima kasih, ${jenis} Anda telah diterima oleh PPID UPBU Kelas III Tardamu.</p>
        <p style="margin:20px 0;padding:16px;border:1px solid #1f4e79;border-radius:8px;text-align:center;background:#deeaf6">
          Kode ${jenis}:<br/>
          <span style="font-size:24px;font-weight:bold;letter-spacing:2px;color:#1f4e79">${kode}</span>
        </p>
        <p>Simpan kode ini untuk mengecek status ${jenis} Anda melalui
           <a href="${alamatCekStatus()}">${alamatCekStatus()}</a>.
           ${jenis.charAt(0).toUpperCase() + jenis.slice(1)} diproses paling lambat 10 hari kerja sejak diterima.</p>
        <p style="font-size:12px;color:#666">Email ini dikirim otomatis, mohon tidak membalas email ini.</p>
        <p>${escapeHtml(namaPengirim)}</p>
      </div>`,
  });
  return true;
}

// Lupa Kode: mengirim ulang daftar kode milik email pemohon.
export async function sendLupaKodeEmail(
  to: string,
  daftar: { kode: string; request_type: string; submitted_on: string }[]
): Promise<boolean> {
  const mailer = getTransporter();
  if (!mailer) return false;
  const namaPengirim = process.env.EMAIL_NAMA_PENGIRIM || "UPBU Tardamu";
  const jenis = (t: string) => (t === "objection" ? "Keberatan" : "Permohonan");
  const barisTeks = daftar.map((d) => `- ${d.kode} (${jenis(d.request_type)}, ${d.submitted_on})`).join("\n");
  const barisHtml = daftar
    .map(
      (d) =>
        `<tr><td style="padding:6px 12px;border:1px solid #1f4e79;font-weight:bold;color:#1f4e79">${escapeHtml(d.kode)}</td>` +
        `<td style="padding:6px 12px;border:1px solid #1f4e79">${jenis(d.request_type)}</td>` +
        `<td style="padding:6px 12px;border:1px solid #1f4e79">${escapeHtml(d.submitted_on)}</td></tr>`
    )
    .join("");

  await mailer.sendMail({
    from: `"${namaPengirim}" <${process.env.EMAIL_PENGIRIM}>`,
    to,
    subject: "Daftar kode permohonan dan keberatan informasi Anda",
    text:
      `Berikut daftar kode yang terdaftar dengan email ini:\n\n${barisTeks}\n\n` +
      `Cek status di ${alamatCekStatus()}\n\nEmail ini dikirim otomatis, mohon tidak membalas email ini.\n\n${namaPengirim}`,
    html: `
      <div style="font-family:Arial,sans-serif;font-size:14px;color:#222;line-height:1.6">
        <p>Berikut daftar kode yang terdaftar dengan email ini:</p>
        <table style="border-collapse:collapse;margin:12px 0">
          <tr style="background:#deeaf6"><th style="padding:6px 12px;border:1px solid #1f4e79">Kode</th><th style="padding:6px 12px;border:1px solid #1f4e79">Jenis</th><th style="padding:6px 12px;border:1px solid #1f4e79">Tanggal</th></tr>
          ${barisHtml}
        </table>
        <p>Cek status melalui <a href="${alamatCekStatus()}">${alamatCekStatus()}</a>.</p>
        <p style="font-size:12px;color:#666">Email ini dikirim otomatis, mohon tidak membalas email ini.</p>
        <p>${escapeHtml(namaPengirim)}</p>
      </div>`,
  });
  return true;
}
