// Membuat ikon PNG tanpa dependensi: label harga kuning di atas nila.
// Jalankan: npm run icons
import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'icons');
mkdirSync(outDir, { recursive: true });

const NILA = [36, 40, 110];
const KUNING = [255, 210, 63];

function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body) >>> 0);
  return Buffer.concat([len, body, crc]);
}

// Warna satu titik (koordinat 0..1): label runcing ke kiri, berlubang, dengan dua garis angka.
function warna(x, y) {
  const dalamLabel = x >= 0.18 && x <= 0.82 && y >= 0.28 && y <= 0.72 && (x >= 0.38 || Math.abs(y - 0.5) <= (x - 0.18) * 1.1);
  if (!dalamLabel) return NILA;
  if ((x - 0.34) ** 2 + (y - 0.5) ** 2 <= 0.045 ** 2) return NILA;
  if (x >= 0.46 && x <= 0.74 && y >= 0.39 && y <= 0.46) return NILA;
  if (x >= 0.46 && x <= 0.66 && y >= 0.54 && y <= 0.61) return NILA;
  return KUNING;
}

function png(size) {
  const lebar = size * 3 + 1; // satu byte filter per baris
  const raw = Buffer.alloc(lebar * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) raw.set(warna((x + 0.5) / size, (y + 0.5) / size), y * lebar + 1 + x * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const [name, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180], ['favicon-32.png', 32]]) {
  writeFileSync(join(outDir, name), png(size));
  console.log('tulis', name);
}
