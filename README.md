# Hitung Untung

Lima kalkulator kecil untuk warung makan, penjual online, penyedia jasa, dan toko atau apotek kecil di Indonesia. Pertanyaannya satu: harga, lapak, anggaran iklan, atau paket ini benar-benar ada untungnya atau tidak? Semua jalan di browser, tanpa akun.

**Coba langsung:** https://hitung-untung.pages.dev

## Yang bisa dilakukan

- **Sisa per porsi** (sampai 5 menu): harga jual dikurangi bahan, kemasan, potongan aplikasi (Rp atau persen), dan promo yang kamu tanggung. Hasilnya sisa sebelum sewa dan gaji, diurutkan, menu rugi ditandai.
- **Diskon maksimal pesanan borongan** untuk 25, 50, dan 100 kotak, setelah ongkos kirim, cadangan rusak, upah tenaga, dan target margin.
- **Batas iklan COD**: biaya iklan paling besar per paket dikirim dan per pesanan lunas, sudah menghitung rugi paket gagal.
- **Hitung bazar**: bandingkan sampai 3 lokasi, porsi minimal supaya sewa dan transport tertutup, termasuk skenario porsi tak laku.
- **Banding paket**: sampai 3 paket jasa berdasarkan harga ditambah biaya wajib. Bisa diunduh sebagai gambar PNG atau disalin sebagai teks untuk WhatsApp.
- **Titik impas toko atau apotek**: omzet impas per bulan dan per hari serta jumlah transaksi per hari, bisa dengan kelompok produk.

Tiap kalkulator punya tombol **Coba contoh** dan tiap hasil punya **Cara hitungnya** dengan angkamu sendiri. Angka contoh itu karangan, bukan rata-rata pasar.

## Cara membulatkan

- Semua uang rupiah bulat.
- Biaya (misalnya potongan persen) dan jumlah minimum (porsi, omzet impas, transaksi) dibulatkan ke atas.
- Sisa uang dan batas (batas iklan, diskon maksimal, persen dari harga) dibulatkan ke bawah.
- Kosong tidak dianggap nol. Kalau tidak ada biayanya, tulis 0.

## Privasi

- Isian tersimpan di `localStorage` browser perangkatmu. Tidak ada server, database cloud, akun, iklan, atau pelacak.
- Aplikasi tidak melakukan permintaan jaringan selain memuat berkasnya sendiri. Tidak ada font atau skrip dari luar.
- **Kalau data browser dihapus, atau kamu ganti perangkat atau browser, isianmu hilang.**

## Jalankan di komputer sendiri

Butuh Node.js 22 atau lebih baru. Kalkulatornya (`js/`) tanpa dependensi. Halamannya dirakit dengan Astro jadi HTML biasa di `dist/`.

```
git clone https://github.com/alfindigital/hitung-untung.git
cd hitung-untung
npm ci
npm start        # rakit, lalu buka http://localhost:8080
npm run build    # rakit ke dist/ dan periksa hasilnya
npm test         # tes unit (node:test)
```

Service worker hanya aktif lewat `http://localhost` atau HTTPS.

## Tes

Tes unit ada di `tests/lib.test.js`: contoh acuan tiap kalkulator, pembulatan, isian kosong, nol, minus, dan tidak valid, potongan persen dibanding Rp, titik impas yang mustahil, porsi kelompok yang tidak 100%, dan cara membaca angka. Logika murni ada di `js/lib.js`; antarmuka di `js/app.js`.

## Mengubah isi

- Judul, rumus, contoh, dan tanya jawab tiap halaman ada di `src/data/halaman.mjs`. Angka contohnya dihitung `js/lib.js` saat dirakit.
- Kalau berkas aplikasi atau daftar halaman berubah, naikkan `VERSI` di `sw.js`.
- `tools/check-dist.mjs` menggagalkan `npm run build` kalau ada tautan putus, halaman tanpa isi, atau daftar offline yang basi.
- Yang dipasang ke Cloudflare Pages adalah `dist/`, bukan folder utama.

## Batasan yang perlu kamu tahu

- Hasilnya sebagus angka yang kamu isi. Aplikasi ini tidak tahu tarif aplikasi, ongkir, atau harga pasar.
- Sisa per porsi belum dikurangi sewa, gaji, pajak, dan biaya tetap lain.
- Diskon borongan menganggap satu menu per pesanan. Potongan aplikasi hanya dihitung kalau kamu centang.
- Batas iklan COD adalah titik impas, bukan anggaran yang disarankan.
- Skenario porsi tak laku di bazar menganggap sisa masakan dibuang dan tidak bisa dijual lagi.
- Titik impas memakai margin kotor rata-rata; musim ramai dan sepi tidak dibedakan.
- Batas isian: Rp 100.000.000.000 per angka dan 50.000 untuk jumlah porsi atau paket.
- Data terikat satu browser di satu perangkat, tanpa cadangan atau sinkron.
- Diuji di browser berbasis Chromium. Safari, Firefox, dan HP asli belum diuji.

## Lisensi

MIT. Lihat berkas `LICENSE`.
