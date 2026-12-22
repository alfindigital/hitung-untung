// Isi tiap halaman kalkulator. Contoh angkanya dihitung js/lib.js saat build,
// jadi penjelasan di halaman tidak bisa berbeda dari hasil di aplikasi.
import * as L from '../../js/lib.js';

export const SITUS = 'https://hitung-untung.pages.dev';
const rp = L.formatRupiah;

const porsi = L.CONTOH.porsi();
const menu = L.urutkanMenu(porsi.menus);
const cod = L.CONTOH.cod();
const bazar = L.CONTOH.bazar().lokasi[0];
const paket = L.bandingPaket(L.CONTOH.paket().paket).lengkap;
const impas = L.CONTOH.impas();

export const HALAMAN = [
  {
    kalk: 'porsi',
    jalur: '/',
    tab: 'Porsi',
    h1: 'Sisa untung per porsi',
    tanya: 'Harga segini, tiap porsi masih sisa berapa?',
    judul: 'Kalkulator Untung per Porsi Makanan | Hitung Untung',
    deskripsi: 'Hitung sisa untung tiap porsi setelah bahan, kemasan, potongan aplikasi, dan promo. Ada juga diskon maksimal untuk pesanan 25, 50, dan 100 kotak.',
    rumusJudul: 'Rumus sisa per porsi',
    rumus: 'Sisa per porsi = harga jual - bahan - kemasan - potongan aplikasi - promo yang kamu tanggung',
    jelas: [
      'Yang dihitung hanya biaya yang ikut keluar setiap kali satu porsi terjual. Sewa, gaji, dan listrik belum masuk, karena jumlahnya tetap walau warung sepi.',
      'Menu diurutkan dari sisa rupiah terbesar. Menu yang sisanya di bawah nol ditandai rugi, jadi makin laku makin besar ruginya.',
    ],
    contoh: menu.map((m) => ({ nama: m.nama, hasil: `${m.sisa < 0 ? 'rugi' : 'sisa'} ${rp(Math.abs(m.sisa))} per porsi`, cara: m.cara })),
    tambahan: {
      judul: 'Diskon maksimal pesanan borongan',
      isi: 'Untuk pesanan nasi kotak, kalkulator menghitung uang masuk paling kecil yang masih memenuhi target marginmu. Selisihnya dengan harga normal adalah diskon maksimal. Contoh untuk ayam geprek di atas yang dipesan langsung, tanpa potongan aplikasi. Target marginnya 20% dan cadangan rusaknya 4%:',
      daftar: L.UKURAN_BORONGAN.map((n) => {
        const d = L.hitungDiskon(porsi.menus[0], porsi.borongan, n);
        return `${n} kotak, ongkir Rp ${porsi.borongan[`ongkir${n}`]}, upah tenaga Rp ${porsi.borongan[`tenaga${n}`]}: diskon paling besar ${rp(d.diskon)}, atau ${rp(d.perKotak)} per kotak.`;
      }),
    },
    tanyaJawab: [
      ['Potongan aplikasi dalam persen dihitung dari harga yang mana?', 'Di sisa per porsi, dari harga jual sebelum dikurangi promo. Di pesanan borongan lewat aplikasi, dari harga setelah diskon. Keduanya dibulatkan ke atas ke rupiah penuh. Kalau aplikasimu menghitung dari harga setelah promo, isi potongan menunya dalam rupiah.'],
      ['Kenapa sisanya ditulis sebelum sewa dan gaji?', 'Sewa dan gaji tidak bertambah saat satu porsi terjual. Untuk tahu omzet yang menutup biaya itu, pakai kalkulator titik impas.'],
      ['Kenapa promo menu tidak ikut di hitungan borongan?', 'Karena promo diganti dengan diskon borongan. Kalau dua-duanya dihitung, potongannya jadi dobel.'],
      ['Angka yang aku ketik dikirim ke mana?', 'Tidak dikirim. Isian disimpan di browser perangkatmu. Kalau data browser dihapus atau kamu ganti HP, isiannya hilang.'],
    ],
  },
  {
    kalk: 'cod',
    jalur: '/iklan-cod/',
    tab: 'Iklan COD',
    h1: 'Batas biaya iklan COD',
    tanya: 'Iklan paling mahal berapa sebelum jualan COD kamu rugi?',
    judul: 'Kalkulator Batas Biaya Iklan COD | Hitung Untung',
    deskripsi: 'Hitung biaya iklan paling besar per paket COD, sudah termasuk rugi dari paket yang ditolak atau retur. Gratis, tanpa akun.',
    rumusJudul: 'Rumus batas iklan COD',
    rumus: 'Batas total iklan = (paket lunas x sisa per paket) - (paket gagal x rugi per paket)',
    jelas: [
      'Di jualan COD, paket yang ditolak tetap memakan biaya. Ongkir pergi pulang dan barang rusak harus ditutup oleh paket yang lunas, baru sisanya bisa dipakai untuk iklan.',
      'Batas total dibagi jumlah paket dikirim memberi batas iklan per paket. Dibagi jumlah paket lunas memberi batas per pesanan yang benar-benar dibayar.',
    ],
    contoh: [{ nama: `${cod.lunas} paket lunas, ${cod.gagal} paket gagal`, hasil: `batas iklan ${rp(L.hitungCod(cod).perKirim)} per paket dikirim`, cara: L.hitungCod(cod).cara }],
    tanyaJawab: [
      ['Apakah batas ini anggaran iklan yang disarankan?', 'Bukan. Itu titik impas. Kalau biaya iklanmu tepat di angka itu, untungmu nol. Pasang anggaran di bawahnya.'],
      ['Pakai batas per paket dikirim atau per pesanan lunas?', 'Cocokkan dengan laporan iklanmu. Kalau yang dihitung semua pesanan masuk yang dikirim, pakai batas per paket dikirim. Kalau hanya pesanan yang sudah dibayar, pakai batas per pesanan lunas.'],
      ['Apa yang masuk ke rugi per paket gagal?', 'Semua uang yang hangus saat paket kembali: ongkir pergi, ongkir pulang, kemasan, dan barang yang tidak bisa dijual lagi.'],
    ],
  },
  {
    kalk: 'bazar',
    jalur: '/bazar/',
    tab: 'Bazar',
    h1: 'Hitung balik modal bazar',
    tanya: 'Harus laku berapa porsi supaya sewa lapak tertutup?',
    judul: 'Kalkulator Balik Modal Bazar | Hitung Untung',
    deskripsi: 'Hitung porsi minimal yang harus laku supaya sewa lapak dan transport bazar tertutup. Bisa membandingkan 3 lokasi dan menghitung porsi tak laku.',
    rumusJudul: 'Rumus porsi minimal',
    rumus: 'Porsi minimal = (sewa tempat + transport) dibagi sisa per porsi laku',
    jelas: [
      'Hasilnya dibulatkan ke atas, karena setengah porsi tidak bisa dijual. Kamu bisa mengisi sampai 3 lokasi dan melihat porsi minimalnya berdampingan.',
      'Kalau kamu isi rencana masak dan rugi per porsi tak laku, kalkulator juga menghitung berapa yang harus laku dari jumlah yang dimasak. Makin banyak masakan yang berisiko tersisa, makin banyak yang harus laku.',
    ],
    contoh: [{ nama: `${bazar.nama}, masak ${bazar.rencana} porsi`, hasil: `minimal ${L.hitungBazar(bazar).minLaku} porsi harus laku`, cara: L.hitungBazar(bazar).cara }],
    tanyaJawab: [
      ['Kenapa ada dua angka porsi minimal?', 'Angka pertama menganggap semua yang dimasak laku. Angka kedua menghitung modal masakan yang tersisa, jadi lebih dekat dengan kondisi bazar yang sepi.'],
      ['Sisa per porsi laku diisi apa?', 'Harga jual dikurangi bahan dan kemasan. Kalau belum tahu, hitung dulu di kalkulator sisa per porsi.'],
      ['Bagaimana kalau sisa masakan masih bisa dijual besok?', 'Kalkulator menganggap porsi tak laku dibuang. Kalau sebagian masih bisa dijual, isi rugi per porsi tak laku dengan angka yang lebih kecil.'],
    ],
  },
  {
    kalk: 'paket',
    jalur: '/banding-paket/',
    tab: 'Paket',
    h1: 'Banding harga paket',
    tanya: 'Paket mana yang sebenarnya lebih murah setelah biaya wajib?',
    judul: 'Banding Harga Paket Jasa | Hitung Untung',
    deskripsi: 'Bandingkan 2 sampai 3 paket jasa dari harga ditambah biaya wajib. Hasilnya bisa diunduh sebagai gambar atau disalin untuk WhatsApp.',
    rumusJudul: 'Cara membandingkan paket',
    rumus: 'Total yang dibayar = harga paket + biaya wajib tambahan',
    jelas: [
      'Harga di brosur sering belum memuat transport, administrasi, atau biaya lain yang pasti ditagih. Kalkulator menjumlahkannya dulu, baru mengurutkan paket dari total termurah.',
      'Tambahan opsional ditampilkan terpisah dan tidak masuk total. Pembeli bisa melihat apa yang termasuk dan apa yang dibayar lagi.',
    ],
    contoh: paket.map((p) => ({ nama: p.nama, hasil: `${rp(p.total)}, ${L.labelSelisih(p, paket).toLowerCase().replace('rp', 'Rp')}`, cara: [L.caraPaket(p)] })),
    tanyaJawab: [
      ['Biaya apa yang masuk biaya wajib?', 'Biaya yang pasti dibayar pembeli di luar harga paket. Kalau pembeli boleh menolaknya, tulis di tambahan opsional.'],
      ['Bagaimana cara mengirim hasilnya ke pelanggan?', 'Isi minimal dua paket, lalu unduh gambar PNG atau salin teksnya dan tempel di chat WhatsApp.'],
      ['Apakah paket termurah selalu paling cocok?', 'Belum tentu. Kalkulator hanya membandingkan harga. Bandingkan juga daftar yang termasuk di tiap paket.'],
    ],
  },
  {
    kalk: 'impas',
    jalur: '/titik-impas/',
    tab: 'Titik impas',
    h1: 'Titik impas toko dan apotek',
    tanya: 'Omzet berapa supaya toko atau apotek tidak nombok?',
    judul: 'Kalkulator Titik Impas Toko dan Apotek | Hitung Untung',
    deskripsi: 'Hitung omzet impas per bulan, per hari, dan jumlah transaksi per hari dari biaya tetap dan margin kotor toko atau apotekmu.',
    rumusJudul: 'Rumus titik impas toko',
    rumus: 'Omzet impas per bulan = biaya tetap per bulan dibagi margin kotor',
    jelas: [
      'Biaya tetap adalah sewa, gaji, listrik, dan biaya lain yang tetap ada walau toko sepi. Margin kotor adalah bagian dari penjualan yang tersisa setelah modal barang.',
      'Omzet per bulan lalu dibagi hari buka dan rata-rata nilai belanja. Hasilnya jumlah transaksi per hari, angka yang paling mudah dicek dari kasir.',
    ],
    contoh: [{ nama: `Biaya tetap Rp ${impas.biaya}, ${impas.grup.map((g) => g.nama.toLowerCase()).join(' dan ')}`, hasil: `impas di ${L.hitungImpas(impas).trx} transaksi per hari`, cara: L.hitungImpas(impas).cara }],
    tanyaJawab: [
      ['Bagaimana kalau margin tiap jenis barang beda jauh?', 'Pakai kelompok produk. Isi porsi jualan dan margin tiap kelompok, lalu kalkulator menghitung margin gabungannya. Total porsinya harus 100%.'],
      ['Apa bedanya margin kotor dan kenaikan harga dari modal?', 'Margin kotor dihitung dari harga jual. Barang modal Rp 8.000 yang dijual Rp 10.000 punya margin kotor 20%, walau harganya naik 25% dari modal.'],
      ['Apakah titik impas sudah termasuk gaji pemilik?', 'Hanya kalau kamu memasukkannya ke biaya tetap. Kalau kamu ingin digaji dari toko, tambahkan angkanya di sana.'],
    ],
  },
];
