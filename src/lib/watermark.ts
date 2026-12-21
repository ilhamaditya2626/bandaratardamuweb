import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";

// Watermark pada berkas identitas pemohon, agar salinan KTP/SIM tidak dapat dipakai untuk keperluan lain.
export function teksWatermark() {
  const tanggal = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10).split("-").reverse().join("/");
  return `HANYA UNTUK PERMOHONAN INFORMASI PPID UPBU TARDAMU - ${tanggal}`;
}

function escapeXml(text: string) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export async function watermarkImage(buffer: Buffer): Promise<Buffer> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sharpModule: any = await import("sharp");
  const sharp = sharpModule.default || sharpModule;
  const meta = await sharp(buffer).metadata();
  const width = meta.width || 1000;
  const height = meta.height || 700;
  const fontSize = Math.max(14, Math.round(Math.min(width, height) / 22));
  const teks = escapeXml(teksWatermark());
  const baris = [0.25, 0.5, 0.75]
    .map(
      (y) =>
        `<text x="50%" y="${Math.round(height * y)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${fontSize}" font-weight="bold" fill="rgba(220,0,0,0.45)" transform="rotate(-20 ${Math.round(width / 2)} ${Math.round(height * y)})">${teks}</text>`
    )
    .join("");
  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${baris}</svg>`);
  return sharp(buffer).composite([{ input: svg, top: 0, left: 0 }]).webp({ quality: 85 }).toBuffer();
}

export async function watermarkPdf(buffer: Buffer): Promise<Buffer> {
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const teks = teksWatermark();
  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    const size = Math.max(10, Math.min(width, height) / 30);
    for (const y of [0.25, 0.5, 0.75]) {
      page.drawText(teks, {
        x: width * 0.08,
        y: height * y,
        size,
        font,
        color: rgb(0.85, 0, 0),
        opacity: 0.35,
        rotate: degrees(20),
      });
    }
  }
  return Buffer.from(await doc.save());
}
