import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer";
import { buildReportHtml } from "./build-report-html.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HOST = process.env.HOST || "0.0.0.0";
const PORT = Number(process.env.PORT || 3100);
const MAX_BODY_BYTES = 10 * 1024 * 1024; // 10 MB

let browserPromise = null;

function loadImageDataUri(baseName) {
  const candidates = [
    { file: `${baseName}.png`, mime: "image/png" },
    { file: `${baseName}.jpg`, mime: "image/jpeg" },
    { file: `${baseName}.jpeg`, mime: "image/jpeg" },
    { file: `${baseName}.webp`, mime: "image/webp" },
    { file: `${baseName}.svg`, mime: "image/svg+xml" },
  ];

  for (const item of candidates) {
    const fullPath = path.join(__dirname, item.file);
    if (fs.existsSync(fullPath)) {
      const b64 = fs.readFileSync(fullPath).toString("base64");
      return `data:${item.mime};base64,${b64}`;
    }
  }
  return "";
}

async function getBrowser() {
  if (!browserPromise) {
    const launchOptions = {
      headless: true,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-gpu",
      ],
    };

    if (process.env.PUPPETEER_EXECUTABLE_PATH) {
      launchOptions.executablePath = process.env.PUPPETEER_EXECUTABLE_PATH;
    }

    browserPromise = puppeteer.launch(launchOptions).then((browser) => {
      browser.on("disconnected", () => {
        browserPromise = null;
      });
      return browser;
    }).catch((err) => {
      browserPromise = null;
      throw err;
    });
  }
  return browserPromise;
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error("Payload melebihi batas 10 MB"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

async function renderHtmlToPng(html, options = {}) {
  const width = Math.min(Math.max(Number(options.width || 900), 400), 2400);
  const scale = Math.min(Math.max(Number(options.deviceScaleFactor || 2), 1), 3);

  const kemenhubUri = loadImageDataUri("logo-kemenhub");
  const sauUri = loadImageDataUri("logo-sau");

  const finalHtml = html
    .replaceAll("{{KEMENHUB_LOGO_DATA_URI}}", kemenhubUri)
    .replaceAll("{{SAU_LOGO_DATA_URI}}", sauUri);

  const browser = await getBrowser();
  const page = await browser.newPage();

  try {
    await page.setViewport({
      width,
      height: 1500,
      deviceScaleFactor: scale,
    });

    await page.setContent(finalHtml, {
      waitUntil: "domcontentloaded",
      timeout: 15000,
    });

    await page.evaluate(() => document.fonts?.ready);

    const target = await page.$(".report-page");
    if (target) {
      return await target.screenshot({ type: "png" });
    }
    return await page.screenshot({ type: "png", fullPage: true });
  } finally {
    await page.close().catch(() => {});
  }
}

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  if (req.method === "POST" && req.url === "/render") {
    try {
      const raw = await readRequestBody(req);
      const contentType = req.headers["content-type"] || "";

      let html = raw;
      let options = {};
      if (contentType.includes("application/json")) {
        const parsed = JSON.parse(raw);
        options = parsed;
        if (parsed.html && typeof parsed.html === "string") {
          html = parsed.html;
        } else if (parsed.reportDate) {
          html = buildReportHtml(parsed);
        } else {
          html = "";
        }
      }

      if (!html || typeof html !== "string") {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, error: "Field html atau reportDate wajib diisi" }));
        return;
      }

      const pngBuffer = await renderHtmlToPng(html, options);
      res.writeHead(200, {
        "Content-Type": "image/png",
        "Content-Length": pngBuffer.length,
        "Cache-Control": "no-store",
      });
      res.end(pngBuffer);
    } catch (err) {
      console.error("Render error:", err);
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: false, error: err.message || "Render gagal" }));
    }
    return;
  }

  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ ok: false, error: "Not found" }));
});

server.listen(PORT, HOST, () => {
  console.log(`Tardamu report renderer listening on http://${HOST}:${PORT}`);
});
