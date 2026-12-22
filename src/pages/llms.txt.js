import { HALAMAN, SITUS } from '../data/halaman.mjs';

export const GET = () => new Response(`# Hitung Untung

> Lima kalkulator gratis untuk warung, penjual online, dan usaha kecil di Indonesia. Jalan di browser, tanpa akun. Isian tetap di perangkat pemakai.

${HALAMAN.map((h) => `- [${h.h1}](${SITUS}${h.jalur}): ${h.tanya} Rumus: ${h.rumus}.`).join('\n')}
`);
