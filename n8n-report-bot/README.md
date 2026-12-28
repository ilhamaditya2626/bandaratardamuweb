# Generator Gambar Laporan Telegram (n8n + Node.js)

Folder ini berisi komponen untuk menghasilkan gambar laporan lalu lintas angkutan udara (format PNG) langsung dari workflow n8n dan mengirimkannya ke Telegram:

- `render-server.mjs` — Server lokal Node.js (`http://127.0.0.1:3100/render`) yang mengubah HTML + SVG dari n8n menjadi gambar PNG resolusi tinggi menggunakan Puppeteer.
- `n8n-workflow-laporan-telegram.json` — File workflow n8n siap import.
- `build-report-html.js` — Salinan kode template HTML/SVG (identik dengan isi Code node **Build Report HTML** di workflow n8n) untuk memudahkan modifikasi atau pratinjau lokal.

---

## 1. Jalankan PNG Renderer di VPS (Node.js + PM2)

Salin folder `n8n-report-bot` ke VPS Anda (atau pull repo ini di VPS), lalu jalankan:

```bash
cd n8n-report-bot
npm install
```

> **Jika VPS Linux kekurangan library Chromium** (Ubuntu/Debian), jalankan sekali:
> ```bash
> npx puppeteer browsers install chrome
> # atau jika memakai Chromium sistem:
> # export PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser
> ```

### Tambahkan Logo Kemenhub (Opsional tapi Disarankan)
Letakkan file logo resmi Kemenhub dengan nama `logo-kemenhub.png` di dalam folder `n8n-report-bot/` (sejajar dengan `render-server.mjs`). Server akan otomatis menyisipkannya ke kop surat. Jika file tidak ada, template akan otomatis memakai logo SVG bawaan.

### Jalankan via PM2
```bash
pm2 start render-server.mjs --name tardamu-report-renderer
pm2 save
```

Uji apakah renderer sudah hidup:
```bash
curl http://127.0.0.1:3100/health
# Harus membalas: {"ok":true}
```

*(Jika n8n Anda berjalan di dalam Docker sementara `render-server.mjs` berjalan di host Node.js, ubah `HOST=0.0.0.0` atau arahkan URL di node `Render PNG via Node.js` dari `127.0.0.1:3100` ke `http://host.docker.internal:3100/render` / IP gateway Docker.)*

---

## 2. Import Workflow ke n8n

1. Buka n8n di VPS → **Workflows** → **Import from File** → pilih `n8n-workflow-laporan-telegram.json`.
2. Hubungkan **Credentials** pada node-node berikut:
   - `Telegram Trigger`, `Telegram Send Prompt`, `Telegram Send Photo`, `Telegram Send Error` → pilih credential **Telegram API** Anda.
   - `Query Flights` & `Query Passenger Stats` → pilih credential **MySQL** yang terhubung ke database website (`flights` dan `passenger_stats`).
3. **Penting jika memakai 1 Bot Telegram yang sama dengan workflow input penumpang:**
   - Telegram Bot API hanya mengizinkan **1 webhook (`Telegram Trigger`)** per bot token.
   - Jika bot input penumpang Anda sudah aktif memakai `Telegram Trigger` pada token yang sama, jangan aktifkan `Telegram Trigger` kedua pada token yang sama. Sebagai gantinya, salin node setelah `Telegram Trigger` (`Handle Command & Title State` hingga `Telegram Send Photo`) dan sambungkan ke router/trigger workflow bot Telegram Anda yang sudah ada (pesan selain `/laporan`, `/batal`, atau balasan judul akan otomatis keluar ke jalur `Ignore`).
   - Jika Anda memakai token bot khusus untuk laporan, workflow ini bisa langsung di-**Publish / Active** apa adanya.

---

## 3. Cara Pakai di Telegram

- Ketik `/laporan` (otomatis memakai tanggal hari ini zona WITA) atau `/laporan 2026-12-18` (atau `/laporan 18-12-2026`).
- Bot akan membalas dan meminta Anda mengirimkan **judul laporan**.
- Kirim judul laporan, misalnya:
  `PERIODE NATAL 2026 DAN TAHUN BARU 2027`
- Bot akan mengambil data tanggal tersebut dan tanggal pembanding tahun sebelumnya dari tabel `flights` dan `passenger_stats`, menghitung total `ARR + DEP` serta persentase pertumbuhan, lalu mengirimkan gambar laporan ke chat Telegram Anda.
- Ketik `/batal` jika ingin membatalkan saat bot sedang menunggu judul.
