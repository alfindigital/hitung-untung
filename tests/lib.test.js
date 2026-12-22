import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as L from '../js/lib.js';

const menu = (x = {}) => ({ ...L.menuKosong(), harga: '20000', bahan: '9000', kemasan: '1000', app: '4000', promo: '2000', ...x });
const lokasi = (x = {}) => ({ ...L.lokasiKosong(), sewa: '200000', transport: '100000', sisa: '6000', ...x });
const impas = (x = {}) => ({ biaya: '15000000', transaksi: '35000', hari: '30', margin: '25', grup: [], ...x });
const semuaAngka = (o) => Object.values(o).every((v) => (typeof v === 'number' ? Number.isSafeInteger(v) : true));

// ---------- contoh acuan (acceptance) ----------

test('ACUAN porsi: 20.000 - 9.000 - 1.000 - 4.000 - 2.000 = 4.000', () => {
  const r = L.hitungMenu(menu());
  assert.equal(r.sisa, 4000);
  assert.equal(r.persen, '20%');
});

test('ACUAN COD: batas 140.000, 14.000 per kirim, 17.500 per lunas', () => {
  const r = L.hitungCod({ lunas: '8', sisa: '20.000', gagal: '2', rugi: '10.000' });
  assert.equal(r.total, 140000);
  assert.equal(r.perKirim, 14000);
  assert.equal(r.perLunas, 17500);
});

test('ACUAN bazar: 300.000 dengan sisa 6.000 butuh 50 porsi', () => {
  assert.equal(L.hitungBazar(lokasi()).minimal, 50);
});

test('ACUAN paket: 300.000 + wajib 75.000 lebih mahal dari 350.000 lengkap', () => {
  const r = L.bandingPaket([
    { nama: 'Murah di depan', harga: '300.000', wajib: '75.000' },
    { nama: 'Lengkap', harga: '350.000', wajib: '0' },
  ]);
  assert.deepEqual(r.lengkap.map((p) => [p.nama, p.total, p.selisih]), [['Lengkap', 350000, 0], ['Murah di depan', 375000, 25000]]);
  assert.equal(L.labelSelisih(r.lengkap[1], r.lengkap), 'Lebih mahal Rp 25.000');
});

test('ACUAN titik impas (angka contoh buatan sendiri): 15 juta, margin 25%, 30 hari', () => {
  const r = L.hitungImpas(impas());
  assert.equal(r.bulanan, 60000000);
  assert.equal(r.harian, 2000000);
  assert.equal(r.trx, 58); // 57,14 dibulatkan ke atas
});

test('tiap "coba contoh" menghasilkan angka, termasuk angka acuan', () => {
  assert.equal(L.hitungMenu(L.CONTOH.porsi().menus[0]).sisa, 4000);
  assert.equal(L.hitungCod(L.CONTOH.cod()).total, 140000);
  assert.equal(L.hitungBazar(L.CONTOH.bazar().lokasi[0]).minimal, 50);
  assert.equal(L.bandingPaket(L.CONTOH.paket().paket).lengkap[1].total, 375000);
  assert.equal(L.hitungImpas(L.CONTOH.impas()).bulanan, 57692308); // margin gabungan 26%
});

// ---------- membaca angka ----------

test('angka rupiah: dengan dan tanpa titik', () => {
  for (const s of ['20000', '20.000', 'Rp 20.000', 'rp20000', ' 20.000,00 ', '20.000,-']) assert.equal(L.bacaRupiah(s).nilai, 20000, s);
  assert.equal(L.bacaRupiah('0').nilai, 0);
});

test('angka rupiah: kosong bukan nol, salah dan minus ditolak', () => {
  for (const s of ['', '   ', undefined, null]) assert.deepEqual(L.bacaRupiah(s), { kosong: true });
  for (const s of ['abc', '20,000', '2.5', '20.00', '1e5', 'Infinity', 'NaN', '12.5000', '20000,50']) assert.ok(L.bacaRupiah(s).salah, s);
  assert.match(L.bacaRupiah('-500').salah, /minus/);
  assert.ok(L.bacaRupiah('9'.repeat(30)).salah);
  assert.ok(L.bacaRupiah('0', { wajibLebihNol: true }).salah);
});

test('persen dan jumlah', () => {
  assert.equal(L.bacaPersen('20').nilai, 2000);
  assert.equal(L.bacaPersen('12,5').nilai, 1250);
  assert.equal(L.bacaPersen('12.5%').nilai, 1250);
  for (const s of ['101', '-1', 'x', '1,234']) assert.ok(L.bacaPersen(s).salah, s);
  assert.equal(L.bacaJumlah('1.000').nilai, 1000);
  for (const s of ['2,5', '-3', '50001']) assert.ok(L.bacaJumlah(s).salah, s);
  assert.equal(L.formatRupiah(20000), 'Rp 20.000');
  assert.equal(L.formatRupiah(-1500), '-Rp 1.500');
  assert.equal(L.formatBp(1250), '12,5%');
});

// ---------- porsi ----------

test('potongan persen dibulatkan ke atas, sisa dan persen ke bawah', () => {
  const r = L.hitungMenu(menu({ harga: '9999', bahan: '0', kemasan: '0', promo: '0', app: '20', appMode: 'persen' }));
  assert.equal(r.potongan, 2000); // 1999,8
  assert.equal(r.sisa, 7999);
  assert.equal(r.persen, '79,9%');
});

test('potongan Rp dan persen memberi hasil sama untuk nilai setara', () => {
  assert.equal(L.hitungMenu(menu({ app: '20', appMode: 'persen' })).sisa, L.hitungMenu(menu({ app: '4000' })).sisa);
});

test('menu rugi bernilai minus dan persennya dibulatkan ke bawah', () => {
  const r = L.hitungMenu(menu({ harga: '15000', bahan: '12000', kemasan: '1000', app: '3000', promo: '0' }));
  assert.equal(r.sisa, -1000);
  assert.equal(r.persen, '-6,7%');
});

test('isian kosong atau salah tidak memberi hasil', () => {
  const k = L.hitungMenu(menu({ kemasan: '' }));
  assert.equal(k.lengkap, false);
  assert.equal(k.sisa, undefined);
  assert.deepEqual(k.kosong, ['kemasan']);
  const s = L.hitungMenu(menu({ harga: '0', bahan: '-1' }));
  assert.equal(s.sisa, undefined);
  assert.deepEqual(Object.keys(s.salah), ['harga', 'bahan']);
});

test('menu diurutkan dari sisa terbesar, belum lengkap di belakang', () => {
  const r = L.urutkanMenu([menu({ promo: '9000' }), L.menuKosong(), menu()]);
  assert.deepEqual(r.map((m) => m.i), [2, 0, 1]);
});

// ---------- borongan ----------

test('diskon borongan 25, 50, 100 kotak pada contoh', () => {
  const c = L.CONTOH.porsi();
  const r = L.UKURAN_BORONGAN.map((n) => L.hitungDiskon(c.menus[0], c.borongan, n));
  assert.deepEqual(r.map((x) => [x.diskon, x.perKotak]), [[87500, 3500], [200000, 4000], [425000, 4250]]);
});

test('diskon borongan lewat aplikasi: margin tetap terpenuhi dan diskon paling besar', () => {
  const c = L.CONTOH.porsi();
  const g = { ...c.borongan, lewatApp: true };
  const m = { ...c.menus[0], app: '7', appMode: 'persen' };
  const r = L.hitungDiskon(m, g, 25);
  const cek = (masuk) => (masuk - Math.ceil(masuk * 0.07) - 330000) >= masuk * 0.2;
  assert.ok(cek(500000 - r.diskon));
  assert.ok(!cek(500000 - r.diskon - 1));
});

test('diskon borongan: tanpa ruang, mustahil, dan isian kosong', () => {
  const c = L.CONTOH.porsi();
  assert.equal(L.hitungDiskon(c.menus[0], { ...c.borongan, margin: '60' }, 25).tanpaRuang, true);
  assert.equal(L.hitungDiskon(c.menus[0], { ...c.borongan, margin: '100' }, 25).mustahil, true);
  const k = L.hitungDiskon(c.menus[0], { ...c.borongan, tenaga25: '' }, 25);
  assert.equal(k.diskon, undefined);
  assert.deepEqual(k.kosong, ['upah tenaga 25 kotak']);
  assert.equal(L.hitungDiskon(c.menus[0], { ...c.borongan, tenaga25: '' }, 50).diskon, 200000);
});

// ---------- COD ----------

test('COD: total nol atau minus berarti tidak ada ruang iklan', () => {
  for (const lunas of ['1', '0']) {
    const r = L.hitungCod({ lunas, sisa: '20000', gagal: '2', rugi: '10000' });
    assert.equal(r.tanpaRuang, true);
    assert.equal(r.perKirim, undefined);
  }
  assert.equal(L.hitungCod({ lunas: '0', sisa: '0', gagal: '0', rugi: '0' }).tanpaPaket, true);
  assert.equal(L.hitungCod({ lunas: '8', sisa: '', gagal: '2', rugi: '1' }).total, undefined);
});

test('COD: batas dibulatkan ke bawah', () => {
  const r = L.hitungCod({ lunas: '3', sisa: '10000', gagal: '4', rugi: '1' });
  assert.equal(r.perKirim, 4285);
  assert.equal(r.perLunas, 9998);
});

// ---------- bazar ----------

test('bazar: porsi minimum dibulatkan ke atas', () => {
  assert.equal(L.hitungBazar(lokasi({ transport: '100001' })).minimal, 51);
});

test('bazar: porsi tak laku ikut dihitung', () => {
  const r = L.hitungBazar(lokasi({ rencana: '80', takLaku: '5000' }));
  assert.equal(r.minLaku, 64); // (300.000 + 400.000) / 11.000 = 63,6
  assert.equal(r.kalauHabis, 180000);
  assert.equal(r.rencanaKurang, false);
  assert.ok(64 * 6000 - 16 * 5000 - 300000 >= 0);
  assert.ok(63 * 6000 - 17 * 5000 - 300000 < 0);
  assert.equal(L.hitungBazar(lokasi({ rencana: '40', takLaku: '5000' })).rencanaKurang, true);
});

test('bazar: sisa nol tidak bisa balik modal; minus ditolak; tambahan boleh kosong', () => {
  const nol = L.hitungBazar(lokasi({ sisa: '0' }));
  assert.equal(nol.mustahil, true);
  assert.equal(nol.minimal, undefined);
  assert.ok(L.hitungBazar(lokasi({ sisa: '-100' })).salah.sisa);
  assert.equal(L.hitungBazar(lokasi()).minLaku, undefined);
  assert.ok(L.hitungBazar(lokasi({ rencana: '0' })).salah.rencana);
});

// ---------- paket ----------

test('paket: biaya wajib kosong bukan nol, paket tak tersentuh diabaikan', () => {
  const r = L.bandingPaket([{ harga: '300000', wajib: '' }, { harga: '350000', wajib: '0' }, L.paketKosong()]);
  assert.equal(r.lengkap.length, 1);
  assert.equal(r.belum.length, 1);
  assert.equal(r.bisaBanding, false);
});

test('paket: teks WhatsApp memuat total, selisih, isi, dan opsional', () => {
  const t = L.teksPaket(L.bandingPaket(L.CONTOH.paket().paket));
  for (const s of ['*Paket B: Rp 350.000*', '*Paket A: Rp 375.000*', 'Lebih mahal Rp 25.000', '- Transport', 'Opsional (belum masuk total):', '- Cetak album']) {
    assert.ok(t.includes(s), s);
  }
});

// ---------- titik impas ----------

test('titik impas: margin nol tidak bisa impas, minus ditolak', () => {
  const r = L.hitungImpas(impas({ margin: '0' }));
  assert.equal(r.mustahil, true);
  assert.equal(r.bulanan, undefined);
  assert.ok(L.hitungImpas(impas({ margin: '-5' })).salah.margin);
  assert.ok(L.hitungImpas(impas({ hari: '0' })).salah.hari);
  assert.ok(L.hitungImpas(impas({ transaksi: '0' })).salah.transaksi);
  assert.deepEqual(L.hitungImpas(impas({ biaya: '' })).kosong, ['biaya tetap per bulan']);
});

test('titik impas: porsi kelompok bukan 100% tidak dihitung', () => {
  const grup = [{ nama: 'A', bagian: '60', margin: '20' }, { nama: 'B', bagian: '30', margin: '35' }];
  const r = L.hitungImpas(impas({ grup }));
  assert.equal(r.bagianSalah, '90%');
  assert.equal(r.bulanan, undefined);
});

test('titik impas: kelompok memakai margin gabungan, kolom margin tunggal diabaikan', () => {
  const grup = [{ bagian: '33,33', margin: '20' }, { bagian: '66,67', margin: '30' }];
  const r = L.hitungImpas(impas({ grup, margin: '' }));
  assert.equal(r.marginTeks, '26,667%');
  assert.equal(r.bulanan, Math.ceil(15000000 / 0.26667));
  assert.equal(L.hitungImpas(impas({ grup: [{ bagian: '100', margin: '0' }] })).mustahil, true);
});

test('nilai terbesar yang diizinkan tetap bilangan bulat aman', () => {
  const besar = String(L.MAX_RUPIAH);
  assert.ok(semuaAngka(L.hitungCod({ lunas: '50000', sisa: besar, gagal: '0', rugi: '0' })));
  assert.ok(semuaAngka(L.hitungImpas(impas({ biaya: '900000000', margin: '0,01' }))));
  assert.ok(semuaAngka(L.hitungBazar(lokasi({ sewa: besar, sisa: '1', rencana: '50000', takLaku: besar }))));
});

test('data tersimpan yang rusak dirapikan', () => {
  assert.deepEqual(L.rapikan('porsi', null), L.KOSONG_AWAL.porsi());
  assert.equal(L.rapikan('porsi', { menus: Array(9).fill({ harga: 5 }) }).menus.length, L.MAKS_MENU);
  assert.equal(L.rapikan('porsi', { menus: [{ harga: 5 }] }).menus[0].harga, '');
  assert.deepEqual(L.rapikan('paket', 'x'), L.KOSONG_AWAL.paket());
  assert.deepEqual(L.rapikan('impas', L.CONTOH.impas()), L.CONTOH.impas());
  assert.deepEqual(L.rapikan('cod', { lunas: '3', asing: '1' }), { lunas: '3', sisa: '', gagal: '', rugi: '' });
});

// ---------- aturan keras ----------

const akar = fileURLToPath(new URL('..', import.meta.url));
const berkas = readdirSync(akar, { recursive: true })
  .map((f) => String(f).replace(/\\/g, '/'))
  .filter((f) => /\.(m?js|css|astro|html|md|json|webmanifest)$|_headers$/.test(f) && !/^(\.git|\.astro|node_modules|dist)(\/|$)/.test(f));
const isi = (f) => readFileSync(akar + '/' + f, 'utf8');

test('tidak ada em dash di berkas mana pun', () => {
  for (const f of berkas) assert.ok(!isi(f).includes('\u2014'), f);
});

test('tidak ada innerHTML, permintaan ke luar, atau gaya inline', () => {
  for (const f of berkas.filter((x) => /^(js\/|css\/)/.test(x))) {
    const t = isi(f);
    assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(t), f);
    assert.ok(!/https?:\/\/|XMLHttpRequest|sendBeacon|WebSocket|\bfetch\(/.test(t), f);
  }
  for (const f of berkas.filter((x) => x.endsWith('.astro'))) assert.ok(!/\sstyle=|<style|src="https?:/.test(isi(f)), f);
});

test('service worker menyimpan semua berkas aplikasi', () => {
  const sw = /const BERKAS = \[([\s\S]*?)\]/.exec(isi('sw.js'))[1];
  for (const f of ['/', '/css/style.css', '/js/app.js', '/js/lib.js', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png']) {
    assert.ok(sw.includes(`'${f}'`), f);
  }
});
