// Logika murni Hitung Untung: tanpa DOM, tanpa penyimpanan. Dites dengan node:test.
// Uang selalu bilangan bulat rupiah, persen disimpan sebagai basis poin (12,5% = 1250).
// Aturan bulat: biaya dan jumlah minimum ke atas; sisa uang dan batas ke bawah.

export const MAX_RUPIAH = 100_000_000_000; // 100 miliar per isian
export const MAX_JUMLAH = 50_000;          // porsi atau paket
// Dengan dua batas itu, semua hasil kali masih di bawah Number.MAX_SAFE_INTEGER.

// ---------- membaca isian ----------
// Semua pembaca mengembalikan { kosong } atau { salah: pesan } atau { nilai }.

const KOSONG = Object.freeze({ kosong: true });
const teks = (v) => String(v ?? '').trim();

export function bacaRupiah(v, { wajibLebihNol = false } = {}) {
  let s = teks(v).replace(/^rp\.?\s*/i, '');
  if (s === '') return KOSONG;
  if (s.startsWith('-')) return { salah: 'Tidak boleh minus.' };
  s = s.replace(/,(-|0{1,2})$/, ''); // "20.000,00" dan "20.000,-"
  if (!/^(\d+|\d{1,3}(\.\d{3})+)$/.test(s)) return { salah: 'Tulis angka rupiah bulat, contoh 20000 atau 20.000.' };
  const n = Number(s.replace(/\./g, ''));
  if (n > MAX_RUPIAH) return { salah: 'Terlalu besar. Maksimal Rp 100.000.000.000.' };
  if (wajibLebihNol && n === 0) return { salah: 'Harus lebih dari 0.' };
  return { nilai: n };
}

export function bacaPersen(v, { max = 100 } = {}) {
  const s = teks(v).replace(/\s*%$/, '');
  if (s === '') return KOSONG;
  if (s.startsWith('-')) return { salah: 'Tidak boleh minus.' };
  const m = /^(\d{1,3})([.,](\d{1,2}))?$/.exec(s);
  if (!m) return { salah: 'Tulis persen, contoh 20 atau 12,5.' };
  const bp = Number(m[1]) * 100 + Number((m[3] || '').padEnd(2, '0'));
  if (bp > max * 100) return { salah: `Maksimal ${max}%.` };
  return { nilai: bp };
}

export function bacaJumlah(v, { min = 0, max = MAX_JUMLAH } = {}) {
  const s = teks(v);
  if (s === '') return KOSONG;
  if (s.startsWith('-')) return { salah: 'Tidak boleh minus.' };
  if (!/^(\d+|\d{1,3}(\.\d{3})+)$/.test(s)) return { salah: 'Tulis angka bulat, tanpa koma.' };
  const n = Number(s.replace(/\./g, ''));
  if (n < min) return { salah: `Minimal ${min}.` };
  if (n > max) return { salah: `Maksimal ${ribuan(max)}.` };
  return { nilai: n };
}

// Membaca sekumpulan isian. spek: { kunci: [label, pembaca] }.
function baca(data, spek) {
  const n = {}, salah = {}, kosong = [];
  for (const [kunci, [label, pembaca]] of Object.entries(spek)) {
    const r = pembaca(data?.[kunci]);
    if (r.kosong) kosong.push(label);
    else if (r.salah) salah[kunci] = r.salah;
    else n[kunci] = r.nilai;
  }
  return { n, salah, kosong, lengkap: kosong.length === 0 && Object.keys(salah).length === 0 };
}

const rupiah = (v) => bacaRupiah(v);
const rupiahPositif = (v) => bacaRupiah(v, { wajibLebihNol: true });

// ---------- tulisan angka ----------

export function ribuan(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatRupiah(n) {
  return (n < 0 ? '-Rp ' : 'Rp ') + ribuan(Math.abs(n));
}

// Persen dari basis poin: 1250 -> "12,5%"
export function formatBp(bp) {
  const sisa = String(bp % 100).padStart(2, '0').replace(/0+$/, '');
  return `${Math.floor(bp / 100)}${sisa ? ',' + sisa : ''}%`;
}

// bagian/total sebagai persen satu desimal, dibulatkan ke bawah.
export function persenDari(bagian, total) {
  const x = bagiBawah(BigInt(bagian) * 1000n, BigInt(total));
  return `${String(x / 10).replace('.', ',')}%`;
}

// Pembagian bulat tanpa float. Pembagi harus positif.
function bagiBawah(a, b) {
  let q = a / b;
  if (a % b !== 0n && a < 0n) q -= 1n;
  return Number(q);
}
const bagiAtas = (a, b) => -bagiBawah(-BigInt(a), BigInt(b));
const persenAtas = (uang, bp) => bagiAtas(BigInt(uang) * BigInt(bp), 10000n);

// ---------- 1. sisa per porsi ----------

export const MAKS_MENU = 5;

export function hitungMenu(m) {
  const persen = m?.appMode === 'persen';
  const r = baca(m, {
    harga: ['harga jual', rupiahPositif],
    bahan: ['bahan', rupiah],
    kemasan: ['kemasan', rupiah],
    app: ['potongan aplikasi', persen ? (v) => bacaPersen(v) : rupiah],
    promo: ['promo yang kamu tanggung', rupiah],
  });
  if (!r.lengkap) return r;
  const { harga, bahan, kemasan, app, promo } = r.n;
  const potongan = persen ? persenAtas(harga, app) : app;
  const sisa = harga - bahan - kemasan - potongan - promo;
  const cara = [
    ...(persen ? [`Potongan aplikasi: ${formatBp(app)} x ${formatRupiah(harga)} = ${formatRupiah(potongan)} (dibulatkan ke atas)`] : []),
    `${formatRupiah(harga)} harga - ${formatRupiah(bahan)} bahan - ${formatRupiah(kemasan)} kemasan - ${formatRupiah(potongan)} aplikasi - ${formatRupiah(promo)} promo = ${formatRupiah(sisa)}`,
    `${formatRupiah(sisa)} dibagi ${formatRupiah(harga)} = ${persenDari(sisa, harga)} dari harga`,
  ];
  return { ...r, potongan, sisa, persen: persenDari(sisa, harga), cara };
}

export const namaMenu = (m, i) => teks(m?.nama) || `Menu ${i + 1}`;

// Menu lengkap diurutkan dari sisa terbesar; yang belum lengkap di belakang.
export function urutkanMenu(menus) {
  return menus.map((m, i) => ({ i, nama: namaMenu(m, i), ...hitungMenu(m) }))
    .sort((a, b) => (a.lengkap && b.lengkap ? b.sisa - a.sisa || a.i - b.i : Number(b.lengkap) - Number(a.lengkap) || a.i - b.i));
}

// ---------- diskon pesanan borongan ----------

export const UKURAN_BORONGAN = [25, 50, 100];

// Diskon maksimal (total) supaya sisa masih >= target margin dari uang yang dibayar pembeli.
export function hitungDiskon(menu, grup, jumlah) {
  const lewatApp = !!grup?.lewatApp;
  const persen = menu?.appMode === 'persen';
  const m = baca(menu, {
    harga: ['harga jual menu', rupiahPositif],
    bahan: ['bahan menu', rupiah],
    kemasan: ['kemasan menu', rupiah],
    ...(lewatApp ? { app: ['potongan aplikasi menu', persen ? (v) => bacaPersen(v) : rupiah] } : {}),
  });
  const g = baca(grup, {
    [`ongkir${jumlah}`]: [`ongkos kirim ${jumlah} kotak`, rupiah],
    [`tenaga${jumlah}`]: [`upah tenaga ${jumlah} kotak`, rupiah],
    susut: ['cadangan rusak', (v) => bacaPersen(v)],
    margin: ['target margin', (v) => bacaPersen(v)],
  });
  const r = { jumlah, lengkap: m.lengkap && g.lengkap, kosong: [...m.kosong, ...g.kosong], salah: { ...m.salah, ...g.salah } };
  if (!r.lengkap) return r;

  const { harga, bahan, kemasan } = m.n;
  const { susut, margin } = g.n;
  const ongkir = g.n[`ongkir${jumlah}`];
  const tenaga = g.n[`tenaga${jumlah}`];
  const cadangan = bagiAtas(BigInt(jumlah) * BigInt(susut), 10000n);
  const produksi = (jumlah + cadangan) * (bahan + kemasan);
  const appBp = lewatApp && persen ? m.n.app : 0;
  const appRp = lewatApp && !persen ? m.n.app * jumlah : 0;
  const biaya = produksi + ongkir + tenaga + appRp;
  const kotor = jumlah * harga;
  const sisaBp = 10000 - margin - appBp;
  const cara = [
    `Dibuat ${jumlah} + ${cadangan} cadangan = ${jumlah + cadangan} kotak x ${formatRupiah(bahan + kemasan)} = ${formatRupiah(produksi)}`,
    `Biaya: ${formatRupiah(produksi)} + ongkir ${formatRupiah(ongkir)} + tenaga ${formatRupiah(tenaga)}${appRp ? ` + aplikasi ${formatRupiah(appRp)}` : ''} = ${formatRupiah(biaya)}`,
  ];
  if (sisaBp < 0 || (sisaBp === 0 && biaya > 0)) return { ...r, mustahil: true, cara };

  // Uang masuk terkecil (u) yang masih memenuhi: u - potongan% - biaya >= margin% x u
  const cukup = (u) => BigInt(u - persenAtas(u, appBp) - biaya) * 10000n >= BigInt(u) * BigInt(margin);
  let minimal = biaya === 0 ? 0 : bagiAtas(BigInt(biaya) * 10000n, BigInt(sisaBp));
  // Potongan persen dibulatkan ke atas, jadi bisa perlu beberapa rupiah tambahan.
  while (!cukup(minimal) && minimal <= kotor) minimal += 1;
  cara.push(
    `Uang masuk minimal supaya margin ${formatBp(margin)}${appBp ? ` setelah potongan aplikasi ${formatBp(appBp)}` : ''}: ${formatRupiah(minimal)}`,
    `Harga normal ${jumlah} x ${formatRupiah(harga)} = ${formatRupiah(kotor)}`,
  );
  if (minimal > kotor) return { ...r, tanpaRuang: true, kurang: minimal - kotor, cara };
  const diskon = kotor - minimal;
  const perKotak = Math.floor(diskon / jumlah);
  cara.push(`Diskon maksimal ${formatRupiah(kotor)} - ${formatRupiah(minimal)} = ${formatRupiah(diskon)}`);
  return { ...r, diskon, perKotak, persen: persenDari(diskon, kotor), cara };
}

// ---------- 2. batas iklan COD ----------

export function hitungCod(d) {
  const r = baca(d, {
    lunas: ['jumlah paket lunas', (v) => bacaJumlah(v)],
    sisa: ['sisa per paket lunas', rupiah],
    gagal: ['jumlah paket gagal', (v) => bacaJumlah(v)],
    rugi: ['rugi per paket gagal', rupiah],
  });
  if (!r.lengkap) return r;
  const { lunas, sisa, gagal, rugi } = r.n;
  const dikirim = lunas + gagal;
  if (dikirim === 0) return { ...r, tanpaPaket: true };
  const total = lunas * sisa - gagal * rugi;
  const cara = [`${lunas} lunas x ${formatRupiah(sisa)} - ${gagal} gagal x ${formatRupiah(rugi)} = ${formatRupiah(total)}`];
  if (total <= 0) return { ...r, total, dikirim, tanpaRuang: true, cara };
  const perKirim = Math.floor(total / dikirim);
  const perLunas = lunas > 0 ? Math.floor(total / lunas) : null;
  cara.push(
    `Per paket dikirim: ${formatRupiah(total)} dibagi ${dikirim} = ${formatRupiah(perKirim)} (dibulatkan ke bawah)`,
    `Per pesanan lunas: ${formatRupiah(total)} dibagi ${lunas} = ${formatRupiah(perLunas)} (dibulatkan ke bawah)`,
  );
  return { ...r, total, dikirim, perKirim, perLunas, cara };
}

// ---------- 3. bazar ----------

export const MAKS_LOKASI = 3;
export const namaLokasi = (l, i) => teks(l?.nama) || `Lokasi ${i + 1}`;

export function hitungBazar(l) {
  const r = baca(l, {
    sewa: ['sewa tempat', rupiah],
    transport: ['transport', rupiah],
    sisa: ['sisa per porsi', rupiah],
  });
  // Dua isian ini tambahan: boleh kosong, tapi kalau diisi harus benar.
  const rencana = bacaJumlah(l?.rencana, { min: 1 });
  const takLaku = bacaRupiah(l?.takLaku);
  if (rencana.salah) r.salah.rencana = rencana.salah;
  if (takLaku.salah) r.salah.takLaku = takLaku.salah;
  r.lengkap = r.kosong.length === 0 && Object.keys(r.salah).length === 0;
  if (!r.lengkap) return r;

  const { sewa, transport, sisa } = r.n;
  const tetap = sewa + transport;
  if (sisa === 0) return { ...r, tetap, mustahil: true, cara: [] };
  const minimal = bagiAtas(tetap, sisa);
  const hasil = {
    ...r, tetap, minimal,
    cara: [`(${formatRupiah(sewa)} sewa + ${formatRupiah(transport)} transport) dibagi ${formatRupiah(sisa)} = ${ribuan(minimal)} porsi (dibulatkan ke atas)`],
  };
  if (rencana.nilai === undefined) return hasil;

  const n = rencana.nilai;
  hasil.rencana = n;
  hasil.kalauHabis = n * sisa - tetap;
  hasil.cara.push(`Kalau ${ribuan(n)} porsi habis: ${ribuan(n)} x ${formatRupiah(sisa)} - ${formatRupiah(tetap)} = ${formatRupiah(hasil.kalauHabis)}`);
  if (takLaku.nilai === undefined) return hasil;

  // s porsi laku dari n: s x sisa - (n - s) x takLaku - tetap >= 0
  const c = takLaku.nilai;
  const minLaku = bagiAtas(tetap + n * c, sisa + c);
  hasil.takLaku = c;
  hasil.minLaku = minLaku;
  hasil.rencanaKurang = minLaku > n;
  hasil.cara.push(`Masak ${ribuan(n)} porsi: (${formatRupiah(tetap)} + ${ribuan(n)} x ${formatRupiah(c)}) dibagi (${formatRupiah(sisa)} + ${formatRupiah(c)}) = ${ribuan(minLaku)} porsi harus laku (dibulatkan ke atas)`);
  return hasil;
}

// ---------- 4. banding paket ----------

export const MAKS_PAKET = 3;
export const namaPaket = (p, i) => teks(p?.nama) || `Paket ${String.fromCharCode(65 + i)}`;
export const daftarBaris = (v) => teks(v).split('\n').map((x) => x.trim()).filter(Boolean);

const paketTersentuh = (p) => ['nama', 'harga', 'wajib', 'isi', 'opsi'].some((k) => teks(p?.[k]) !== '');

export function bandingPaket(paket) {
  const semua = paket.map((p, i) => {
    const r = baca(p, { harga: ['harga paket', rupiah], wajib: ['biaya wajib tambahan', rupiah] });
    return {
      i, nama: namaPaket(p, i), ...r, tersentuh: paketTersentuh(p),
      total: r.lengkap ? r.n.harga + r.n.wajib : null,
      isi: daftarBaris(p?.isi), opsi: daftarBaris(p?.opsi),
    };
  });
  const lengkap = semua.filter((p) => p.lengkap).sort((a, b) => a.total - b.total || a.i - b.i);
  const termurah = lengkap[0]?.total;
  for (const p of lengkap) p.selisih = p.total - termurah;
  // Paket kosong sama sekali tidak ikut dibandingkan.
  return { lengkap, belum: semua.filter((p) => !p.lengkap && p.tersentuh), bisaBanding: lengkap.length >= 2 };
}

export function labelSelisih(p, lengkap) {
  if (p.selisih > 0) return `Lebih mahal ${formatRupiah(p.selisih)}`;
  return lengkap.filter((x) => x.selisih === 0).length > 1 ? 'Sama-sama termurah' : 'Termurah';
}

export const caraPaket = (p) => `${formatRupiah(p.n.harga)} harga + ${formatRupiah(p.n.wajib)} biaya wajib = ${formatRupiah(p.total)}`;

export function teksPaket(banding) {
  const { lengkap } = banding;
  const out = ['*Banding paket* (dari yang termurah)'];
  for (const p of lengkap) {
    out.push('', `*${p.nama}: ${formatRupiah(p.total)}*`, caraPaket(p));
    if (lengkap.length > 1) out.push(labelSelisih(p, lengkap));
    if (p.isi.length) out.push('Termasuk:', ...p.isi.map((x) => `- ${x}`));
    if (p.opsi.length) out.push('Opsional (belum masuk total):', ...p.opsi.map((x) => `- ${x}`));
  }
  return out.join('\n');
}

// ---------- 5. titik impas ----------

export const MAKS_GRUP = 10;
export const namaGrup = (g, i) => teks(g?.nama) || `Kelompok ${i + 1}`;

export function hitungImpas(d) {
  const grup = Array.isArray(d?.grup) ? d.grup : [];
  const r = baca(d, {
    biaya: ['biaya tetap per bulan', rupiah],
    transaksi: ['rata-rata nilai transaksi', rupiahPositif],
    hari: ['hari buka per bulan', (v) => bacaJumlah(v, { min: 1, max: 31 })],
    ...(grup.length ? {} : { margin: ['margin kotor', (v) => bacaPersen(v)] }),
  });
  r.grup = grup.map((g, i) => {
    const x = baca(g, { bagian: ['porsi penjualan', (v) => bacaPersen(v)], margin: ['margin', (v) => bacaPersen(v)] });
    r.kosong.push(...x.kosong.map((label) => `${label} ${namaGrup(g, i)}`));
    if (!x.lengkap) r.lengkap = false;
    return x;
  });
  if (!r.lengkap) return r;

  const { biaya, transaksi, hari } = r.n;
  // bobot = margin kotor dalam skala 100.000.000 (bp x bp)
  let bobot;
  const cara = [];
  if (grup.length) {
    const jumlahBagian = r.grup.reduce((s, g) => s + g.n.bagian, 0);
    if (jumlahBagian !== 10000) return { ...r, bagianSalah: formatBp(jumlahBagian) };
    bobot = r.grup.reduce((s, g) => s + g.n.bagian * g.n.margin, 0);
    cara.push(`Margin gabungan: ${r.grup.map((g) => `${formatBp(g.n.bagian)} x ${formatBp(g.n.margin)}`).join(' + ')} = ${formatBobot(bobot)}`);
  } else {
    bobot = r.n.margin * 10000;
  }
  if (bobot === 0) return { ...r, mustahil: true, cara };

  const bulanan = bagiAtas(BigInt(biaya) * 100_000_000n, BigInt(bobot));
  const harian = bagiAtas(bulanan, hari);
  const trx = bagiAtas(bulanan, hari * transaksi);
  cara.push(
    `Omzet per bulan: ${formatRupiah(biaya)} dibagi ${formatBobot(bobot)} = ${formatRupiah(bulanan)} (dibulatkan ke atas)`,
    `Per hari: ${formatRupiah(bulanan)} dibagi ${hari} hari = ${formatRupiah(harian)}`,
    `Transaksi per hari: ${formatRupiah(bulanan)} dibagi ${hari} hari dibagi ${formatRupiah(transaksi)} = ${ribuan(trx)} (dibulatkan ke atas)`,
  );
  return { ...r, bulanan, harian, trx, marginTeks: formatBobot(bobot), cara };
}

// Margin gabungan bisa punya banyak desimal; tampilkan apa adanya supaya bisa dicek.
function formatBobot(bobot) {
  const utuh = Math.floor(bobot / 1_000_000);
  const pecahan = String(bobot % 1_000_000).padStart(6, '0').replace(/0+$/, '');
  return `${utuh}${pecahan ? ',' + pecahan : ''}%`;
}

// ---------- data awal dan contoh ----------

export const menuKosong = () => ({ nama: '', harga: '', bahan: '', kemasan: '', app: '', appMode: 'rp', promo: '' });
export const lokasiKosong = () => ({ nama: '', sewa: '', transport: '', sisa: '', rencana: '', takLaku: '' });
export const paketKosong = () => ({ nama: '', harga: '', wajib: '', isi: '', opsi: '' });
export const grupKosong = () => ({ nama: '', bagian: '', margin: '' });
const boronganKosong = () => ({
  menu: '0', lewatApp: false, susut: '', margin: '',
  ongkir25: '', tenaga25: '', ongkir50: '', tenaga50: '', ongkir100: '', tenaga100: '',
});

export const KOSONG_AWAL = {
  porsi: () => ({ menus: [menuKosong()], borongan: boronganKosong() }),
  cod: () => ({ lunas: '', sisa: '', gagal: '', rugi: '' }),
  bazar: () => ({ lokasi: [lokasiKosong()] }),
  paket: () => ({ paket: [paketKosong(), paketKosong()] }),
  impas: () => ({ biaya: '', transaksi: '', hari: '', margin: '', grup: [] }),
};

export const CONTOH = {
  porsi: () => ({
    menus: [
      { nama: 'Ayam geprek', harga: '20.000', bahan: '9.000', kemasan: '1.000', app: '4.000', appMode: 'rp', promo: '2.000' },
      { nama: 'Paket hemat', harga: '15.000', bahan: '10.000', kemasan: '1.000', app: '3.000', appMode: 'rp', promo: '2.000' },
      { nama: 'Es teh jumbo', harga: '5.000', bahan: '1.500', kemasan: '700', app: '20', appMode: 'persen', promo: '0' },
    ],
    borongan: {
      menu: '0', lewatApp: false, susut: '4', margin: '20',
      ongkir25: '30.000', tenaga25: '40.000', ongkir50: '50.000', tenaga50: '70.000', ongkir100: '90.000', tenaga100: '130.000',
    },
  }),
  cod: () => ({ lunas: '8', sisa: '20.000', gagal: '2', rugi: '10.000' }),
  bazar: () => ({
    lokasi: [
      { nama: 'Bazar masjid', sewa: '200.000', transport: '100.000', sisa: '6.000', rencana: '80', takLaku: '5.000' },
      { nama: 'Car free day', sewa: '350.000', transport: '50.000', sisa: '7.000', rencana: '100', takLaku: '5.000' },
    ],
  }),
  paket: () => ({
    paket: [
      { nama: 'Paket A', harga: '300.000', wajib: '75.000', isi: 'Foto 1 jam\n10 foto edit', opsi: 'Cetak album' },
      { nama: 'Paket B', harga: '350.000', wajib: '0', isi: 'Foto 1 jam\n10 foto edit\nTransport', opsi: 'Cetak album' },
    ],
  }),
  impas: () => ({
    biaya: '15.000.000', transaksi: '35.000', hari: '30', margin: '25',
    grup: [
      { nama: 'Obat bebas', bagian: '60', margin: '20' },
      { nama: 'Vitamin', bagian: '40', margin: '35' },
    ],
  }),
};

// Data tersimpan bisa rusak atau dari versi lain: ambil hanya bentuk yang dikenal.
export function rapikan(kalk, data) {
  const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  const isi = (dasar, x) => Object.fromEntries(Object.entries(dasar).map(([k, v]) => [k, typeof obj(x)[k] === typeof v ? obj(x)[k] : v]));
  const daftar = (x, buat, maks, min) => {
    const a = (Array.isArray(x) ? x : []).slice(0, maks).map((e) => isi(buat(), e));
    while (a.length < min) a.push(buat());
    return a;
  };
  const d = obj(data);
  if (kalk === 'porsi') return { menus: daftar(d.menus, menuKosong, MAKS_MENU, 1), borongan: isi(boronganKosong(), d.borongan) };
  if (kalk === 'bazar') return { lokasi: daftar(d.lokasi, lokasiKosong, MAKS_LOKASI, 1) };
  if (kalk === 'paket') return { paket: daftar(d.paket, paketKosong, MAKS_PAKET, 2) };
  if (kalk === 'impas') return { ...isi({ biaya: '', transaksi: '', hari: '', margin: '' }, d), grup: daftar(d.grup, grupKosong, MAKS_GRUP, 0) };
  return isi(KOSONG_AWAL.cod(), d);
}
