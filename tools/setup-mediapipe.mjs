import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const wasmSrcDir = path.join(
  rootDir,
  "node_modules",
  "@mediapipe",
  "tasks-vision",
  "wasm",
);
const publicMediapDir = path.join(rootDir, "public", "mediapipe");
const wasmDestDir = path.join(publicMediapDir, "wasm");
const modelDestPath = path.join(publicMediapDir, "face_landmarker.task");

const WASM_FILES = [
  "vision_wasm_internal.js",
  "vision_wasm_internal.wasm",
  "vision_wasm_module_internal.js",
  "vision_wasm_module_internal.wasm",
];

const MODEL_URLS = [
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task",
];

const MIN_MODEL_BYTES = 3_000_000;

function isValidTaskBundle(buf) {
  return (
    buf.length >= MIN_MODEL_BYTES &&
    buf.subarray(0, 16).includes(Buffer.from([0x50, 0x4b, 0x03, 0x04]))
  );
}

function copyWasmFiles() {
  if (!fs.existsSync(wasmSrcDir)) {
    throw new Error(
      `Direktori sumber WASM tidak ditemukan: ${wasmSrcDir}. Jalankan npm install terlebih dahulu.`,
    );
  }
  fs.mkdirSync(wasmDestDir, { recursive: true });
  for (const file of WASM_FILES) {
    const src = path.join(wasmSrcDir, file);
    const dest = path.join(wasmDestDir, file);
    if (!fs.existsSync(src)) {
      throw new Error(`Berkas WASM tidak ditemukan: ${src}`);
    }
    fs.copyFileSync(src, dest);
  }
  console.log(`Disalin ${WASM_FILES.length} berkas WASM ke ${wasmDestDir}`);
}

async function ensureModelFile() {
  fs.mkdirSync(publicMediapDir, { recursive: true });

  if (fs.existsSync(modelDestPath)) {
    const existing = fs.readFileSync(modelDestPath);
    if (isValidTaskBundle(existing)) {
      console.log(
        `Model sudah ada dan valid (${existing.length} byte): ${modelDestPath}`,
      );
      return;
    }
    console.warn("Model lokal tidak valid, mengunduh ulang...");
  }

  let lastError = null;
  for (const url of MODEL_URLS) {
    try {
      console.log(`Mengunduh face_landmarker.task dari ${url} ...`);
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }
      const ab = await res.arrayBuffer();
      const buf = Buffer.from(ab);
      if (!isValidTaskBundle(buf)) {
        throw new Error(
          `Berkas unduhan tidak valid (${buf.length} byte, header bukan PK)`,
        );
      }
      fs.writeFileSync(modelDestPath, buf);
      console.log(
        `Model tersimpan (${buf.length} byte): ${modelDestPath}`,
      );
      return;
    } catch (err) {
      lastError = err;
      console.warn(`Gagal dari ${url}:`, err instanceof Error ? err.message : err);
    }
  }

  throw new Error(
    `Gagal mengunduh face_landmarker.task dari semua URL: ${lastError instanceof Error ? lastError.message : String(lastError)}`,
  );
}

async function main() {
  copyWasmFiles();
  await ensureModelFile();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
