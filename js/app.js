// Antarmuka Hitung Untung. Isian disimpan di localStorage perangkat ini, per kalkulator.
// Semua teks dipasang lewat textContent (fungsi el), tidak pernah sebagai HTML.
// Formulir dibangun sekali; saat mengetik hanya bagian hasil yang digambar ulang.
import * as L from './lib.js';

const KEY = 'hitung-untung:v1:';
const $ = (s) => document.querySelector(s);
const main = $('#main');
const rp = L.formatRupiah;

function el(tag, props = {}, ...anak) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'value') n.value = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...anak.flat().filter((a) => a !== null && a !== undefined && a !== false));
  return n;
}

// ---------- penyimpanan ----------

const state = {};
let gagalSimpanSudahDiberitahu = false;

function muat(kalk) {
  let data = null;
  try { data = JSON.parse(localStorage.getItem(KEY + kalk)); } catch { /* diblokir atau rusak */ }
  return data ? L.rapikan(kalk, data) : L.KOSONG_AWAL[kalk]();
}

function simpan(kalk) {
  try {
    localStorage.setItem(KEY + kalk, JSON.stringify(state[kalk]));
  } catch {
    if (!gagalSimpanSudahDiberitahu) toast('Isian tidak bisa disimpan. Penyimpanan browser penuh atau diblokir.');
    gagalSimpanSudahDiberitahu = true;
  }
}

let toastTimer;
function toast(pesan) {
  const t = $('#toast');
  t.textContent = pesan;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3500);
}

// ---------- potongan formulir ----------

// Satu isian berlabel. salahDi dipakai untuk memasang pesan salah setelah dihitung.
function isian(id, label, obj, kunci, { jenis = 'rupiah', bantuan, contoh } = {}) {
  const panjang = jenis === 'teks-panjang';
  const input = el(panjang ? 'textarea' : 'input', {
    id,
    type: panjang ? undefined : 'text',
    inputmode: { rupiah: 'numeric', jumlah: 'numeric', persen: 'decimal' }[jenis],
    autocomplete: 'off',
    maxlength: panjang ? 600 : jenis === 'teks' ? 40 : 20,
    rows: panjang ? 3 : undefined,
    placeholder: contoh,
    'aria-describedby': `${id}-salah${bantuan ? ` ${id}-bantu` : ''}`,
    value: obj[kunci],
    oninput: (e) => { obj[kunci] = e.target.value; },
  });
  return el('div', { class: 'isian' },
    el('label', { for: id }, label),
    bantuan && el('p', { class: 'bantu', id: `${id}-bantu` }, bantuan),
    input,
    el('p', { class: 'salah', id: `${id}-salah` }));
}

function tandaiSalah(prefix, salah, kunciSemua) {
  for (const k of kunciSemua) {
    const input = document.getElementById(prefix + k);
    if (!input) continue;
    const pesan = salah[k] || '';
    document.getElementById(`${prefix}${k}-salah`).textContent = pesan;
    if (pesan) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }
}

function tombol(teks, onclick, kelas = '', props = {}) {
  return el('button', { type: 'button', class: `btn ${kelas}`, onclick, ...props }, teks);
}

// ---------- potongan hasil ----------

// Label harga: angka utama tiap hasil.
function label(judul, angka, { rugi = false, lain = false, kecil } = {}) {
  return el('div', { class: rugi ? 'label label--rugi' : lain ? 'label label--lain' : 'label' },
    el('p', { class: 'label__judul' }, judul),
    el('p', { class: 'label__angka' }, angka),
    kecil && el('p', { class: 'label__kecil' }, kecil));
}

// Rincian hitungan bergaya pita kalkulator. Status terbuka diingat per kunci.
const terbuka = new Set();
function caraHitung(kunci, baris) {
  const d = el('details', { class: 'cara', open: terbuka.has(kunci) },
    el('summary', {}, 'Cara hitungnya'),
    el('ol', {}, baris.map((b) => el('li', {}, b.replaceAll('Rp ', 'Rp\u00a0')))));
  d.addEventListener('toggle', () => (d.open ? terbuka.add(kunci) : terbuka.delete(kunci)));
  return d;
}

function belum(r) {
  const salah = Object.keys(r.salah || {}).length;
  return el('p', { class: 'belum' },
    r.kosong.length ? `Belum diisi: ${r.kosong.join(', ')}.` : '',
    salah ? `${r.kosong.length ? ' ' : ''}Perbaiki isian yang ditandai merah.` : '');
}

// ---------- 1. sisa per porsi ----------

const MENU_KUNCI = ['harga', 'bahan', 'kemasan', 'app', 'promo'];

function formMenu(s, m, i) {
  const p = `m${i}-`;
  const mode = el('select', {
    id: `${p}mode`,
    onchange: (e) => { m.appMode = e.target.value; aturPapan(); },
  }, el('option', { value: 'rp' }, 'Rp'), el('option', { value: 'persen' }, '% harga'));
  mode.value = m.appMode === 'persen' ? 'persen' : 'rp';
  const app = isian(`${p}app`, 'Potongan aplikasi', m, 'app', { jenis: 'persen' });
  // Persen boleh berkoma, rupiah tidak: pilih papan angka yang pas.
  function aturPapan() { app.querySelector('input').setAttribute('inputmode', mode.value === 'persen' ? 'decimal' : 'numeric'); }
  aturPapan();
  return el('fieldset', { class: 'kartu' },
    el('legend', {}, `Menu ${i + 1}`),
    isian(`${p}nama`, 'Nama menu (boleh kosong)', m, 'nama', { jenis: 'teks' }),
    isian(`${p}harga`, 'Harga jual', m, 'harga'),
    isian(`${p}bahan`, 'Bahan', m, 'bahan'),
    isian(`${p}kemasan`, 'Kemasan', m, 'kemasan'),
    el('div', { class: 'duo' }, app, el('div', { class: 'isian' }, el('label', { for: `${p}mode` }, 'Satuan'), mode)),
    isian(`${p}promo`, 'Promo yang kamu tanggung', m, 'promo'),
    s.menus.length > 1 && tombol(`Buang menu ${i + 1}`, () => { s.menus.splice(i, 1); s.borongan.menu = '0'; ulang(); }, 'btn--tipis'));
}

function viewPorsi(s) {
  const b = s.borongan;
  const pilih = el('select', { id: 'b-menu', onchange: (e) => { b.menu = e.target.value; } },
    s.menus.map((m, i) => el('option', { value: String(i) }, L.namaMenu(m, i))));
  pilih.value = String(Math.min(Number(b.menu) || 0, s.menus.length - 1));
  const lewat = el('input', { type: 'checkbox', id: 'b-app', onchange: (e) => { b.lewatApp = e.target.checked; } });
  lewat.checked = b.lewatApp;

  const hasil = el('section', { class: 'hasil', 'aria-label': 'Hasil sisa per porsi' });
  const hasilBorongan = el('div', { class: 'hasil hasil--jajar' });

  const form = [
    el('div', { class: 'jajar' }, s.menus.map((m, i) => formMenu(s, m, i))),
    el('div', { class: 'aksi' },
      s.menus.length < L.MAKS_MENU
        ? tombol('Tambah menu', () => { s.menus.push(L.menuKosong()); ulang(`m${s.menus.length - 1}-nama`); })
        : el('p', { class: 'bantu' }, `Maksimal ${L.MAKS_MENU} menu.`)),
    el('p', { class: 'bantu' }, 'Semua isian biaya wajib diisi. Tulis 0 kalau memang tidak ada.'),
    hasil,
    el('section', { class: 'borongan' },
      el('h2', {}, 'Diskon maksimal pesanan borongan'),
      el('p', { class: 'bantu' }, 'Untuk pesanan 25, 50, atau 100 kotak. Harga, bahan, dan kemasan diambil dari menu yang kamu pilih. Promo menu tidak ikut, karena diganti diskon ini.'),
      el('div', { class: 'kartu' },
        el('div', { class: 'isian' }, el('label', { for: 'b-menu' }, 'Menu yang dipesan'), pilih),
        el('label', { class: 'cek' }, lewat, el('span', {}, 'Pesanan lewat aplikasi (potongan aplikasi ikut dihitung)')),
        el('div', { class: 'duo duo--rata' },
          isian('b-susut', 'Cadangan rusak (%)', b, 'susut', { jenis: 'persen', bantuan: 'Kotak ekstra yang ikut dibuat.' }),
          isian('b-margin', 'Target margin (%)', b, 'margin', { jenis: 'persen', bantuan: 'Sisa dari uang yang dibayar pembeli.' }))),
      el('div', { class: 'jajar' }, L.UKURAN_BORONGAN.map((n) => el('fieldset', { class: 'kartu' },
        el('legend', {}, `${n} kotak`),
        isian(`b-ongkir${n}`, 'Ongkos kirim', b, `ongkir${n}`),
        isian(`b-tenaga${n}`, 'Upah tenaga', b, `tenaga${n}`)))),
      hasilBorongan),
  ];

  const gambar = () => {
    s.menus.forEach((m, i) => {
      tandaiSalah(`m${i}-`, L.hitungMenu(m).salah, MENU_KUNCI);
      pilih.options[i].textContent = L.namaMenu(m, i);
    });
    const urut = L.urutkanMenu(s.menus);
    hasil.replaceChildren(
      el('h2', {}, 'Sisa per porsi, sebelum sewa dan gaji'),
      urut.length > 1 ? el('p', { class: 'bantu' }, 'Diurutkan dari sisa rupiah terbesar.') : '',
      el('ol', { class: 'peringkat' }, urut.map((r) => el('li', {},
        !r.lengkap
          ? [el('h3', {}, r.nama), belum(r)]
          : [
            label(r.nama, rp(r.sisa), {
              rugi: r.sisa < 0,
              kecil: r.sisa < 0 ? `RUGI. ${r.persen} dari harga` : r.sisa === 0 ? 'IMPAS, tidak ada sisa' : `${r.persen} dari harga, sebelum sewa dan gaji`,
            }),
            caraHitung(`porsi${r.i}`, r.cara),
          ]))));

    const menu = s.menus[Number(pilih.value)] || s.menus[0];
    const salah = {};
    const kartu = L.UKURAN_BORONGAN.map((n) => {
      const r = L.hitungDiskon(menu, b, n);
      Object.assign(salah, r.salah);
      let isi;
      if (!r.lengkap) isi = [el('h3', {}, `${n} kotak`), belum(r)];
      else if (r.mustahil) isi = [label(`${n} kotak`, 'Tidak bisa', { rugi: true, kecil: 'Target margin (ditambah potongan persen) sudah 100% atau lebih, jadi biaya tidak akan tertutup.' })];
      else if (r.tanpaRuang) isi = [label(`${n} kotak`, 'Tidak ada ruang diskon', { rugi: true, kecil: `Harga normal pun masih kurang ${rp(r.kurang)} dari target margin.` })];
      else isi = [label(`${n} kotak, diskon maksimal`, rp(r.diskon), { kecil: `${rp(r.perKotak)} per kotak, ${r.persen} dari harga normal. Ini batas, bukan saran.` })];
      return el('div', {}, isi, r.cara && caraHitung(`diskon${n}`, r.cara));
    });
    tandaiSalah('b-', salah, ['susut', 'margin', ...L.UKURAN_BORONGAN.flatMap((n) => [`ongkir${n}`, `tenaga${n}`])]);
    hasilBorongan.replaceChildren(...kartu);
  };
  return { form, gambar };
}

// ---------- 2. batas iklan COD ----------

function viewCod(s) {
  const hasil = el('section', { class: 'hasil', 'aria-label': 'Hasil batas iklan' });
  const form = [
    el('div', { class: 'dua' },
      el('div', {},
        el('fieldset', { class: 'kartu' },
          el('legend', {}, 'Paket lunas (diterima dan dibayar)'),
          isian('c-lunas', 'Jumlah paket lunas', s, 'lunas', { jenis: 'jumlah' }),
          isian('c-sisa', 'Sisa per paket lunas, sebelum iklan', s, 'sisa', { bantuan: 'Uang masuk dikurangi modal, kemasan, ongkir, dan biaya lain.' })),
        el('fieldset', { class: 'kartu' },
          el('legend', {}, 'Paket gagal (ditolak atau retur)'),
          isian('c-gagal', 'Jumlah paket gagal', s, 'gagal', { jenis: 'jumlah' }),
          isian('c-rugi', 'Rugi per paket gagal', s, 'rugi', { bantuan: 'Misalnya ongkir pergi pulang dan barang rusak.' }))),
      hasil),
  ];
  const gambar = () => {
    const r = L.hitungCod(s);
    tandaiSalah('c-', r.salah, ['lunas', 'sisa', 'gagal', 'rugi']);
    let isi;
    if (!r.lengkap) isi = [belum(r)];
    else if (r.tanpaPaket) isi = [el('p', { class: 'belum' }, 'Jumlah paket lunas dan gagal masih 0, belum ada yang bisa dihitung.')];
    else if (r.tanpaRuang) isi = [label('Tidak ada ruang untuk iklan', rp(r.total), { rugi: true, kecil: r.total < 0 ? 'Sebelum bayar iklan pun sudah rugi.' : 'Sebelum bayar iklan hasilnya pas impas.' }), caraHitung('cod', r.cara)];
    else {
      isi = [
        label('Batas iklan per paket dikirim', rp(r.perKirim), { kecil: `${r.dikirim} paket dikirim, termasuk yang gagal.` }),
        r.perLunas === null ? null : label('Batas iklan per pesanan lunas', rp(r.perLunas)),
        el('p', { class: 'total' }, `Batas total iklan: ${rp(r.total)}`),
        el('p', { class: 'awas' }, 'Ini batas impas, bukan anggaran yang disarankan. Belanja iklan sebesar ini berarti untungmu nol.'),
        caraHitung('cod', r.cara),
      ];
    }
    hasil.replaceChildren(el('h2', {}, 'Batas biaya iklan'), ...isi.filter(Boolean));
  };
  return { form, gambar };
}

// ---------- 3. bazar ----------

function viewBazar(s) {
  const hasil = el('section', { class: 'hasil hasil--jajar', 'aria-label': 'Hasil bazar' });
  const form = [
    el('div', { class: 'jajar' }, s.lokasi.map((l, i) => {
      const p = `z${i}-`;
      return el('fieldset', { class: 'kartu' },
        el('legend', {}, `Lokasi ${i + 1}`),
        isian(`${p}nama`, 'Nama lokasi (boleh kosong)', l, 'nama', { jenis: 'teks' }),
        isian(`${p}sewa`, 'Sewa tempat', l, 'sewa'),
        isian(`${p}transport`, 'Transport', l, 'transport'),
        isian(`${p}sisa`, 'Sisa per porsi laku', l, 'sisa', { bantuan: 'Harga jual dikurangi bahan dan kemasan.' }),
        isian(`${p}rencana`, 'Rencana porsi dimasak (tambahan)', l, 'rencana', { jenis: 'jumlah' }),
        isian(`${p}takLaku`, 'Rugi per porsi tak laku (tambahan)', l, 'takLaku', { bantuan: 'Modal yang hangus kalau satu porsi tidak terjual.' }),
        s.lokasi.length > 1 && tombol(`Buang lokasi ${i + 1}`, () => { s.lokasi.splice(i, 1); ulang(); }, 'btn--tipis'));
    })),
    el('div', { class: 'aksi' },
      s.lokasi.length < L.MAKS_LOKASI
        ? tombol('Tambah lokasi', () => { s.lokasi.push(L.lokasiKosong()); ulang(`z${s.lokasi.length - 1}-nama`); })
        : el('p', { class: 'bantu' }, `Maksimal ${L.MAKS_LOKASI} lokasi.`)),
    el('h2', {}, 'Porsi minimal supaya balik modal'),
    hasil,
  ];
  const gambar = () => {
    hasil.replaceChildren(...s.lokasi.map((l, i) => {
      const r = L.hitungBazar(l);
      tandaiSalah(`z${i}-`, r.salah, ['sewa', 'transport', 'sisa', 'rencana', 'takLaku']);
      const nama = L.namaLokasi(l, i);
      if (!r.lengkap) return el('div', {}, el('h3', {}, nama), belum(r));
      if (r.mustahil) {
        return el('div', {}, label(nama, 'Tidak bisa balik modal', { rugi: true, kecil: 'Sisa per porsi 0, jadi berapa pun yang laku tidak menutup sewa dan transport. Naikkan harga atau turunkan biaya.' }));
      }
      const info = [];
      if (r.rencana === undefined) {
        info.push(el('p', { class: 'bantu' }, 'Isi rencana porsi dan rugi per porsi tak laku kalau mau sisa masakan ikut dihitung.'));
      } else {
        if (r.minimal > r.rencana) info.push(el('p', { class: 'awas awas--rugi' }, `Rencana ${r.rencana} porsi belum cukup, walaupun habis semua.`));
        info.push(el('p', {}, `Kalau ${L.ribuan(r.rencana)} porsi habis: ${r.kalauHabis < 0 ? 'rugi' : 'sisa'} ${rp(Math.abs(r.kalauHabis))}.`));
        if (r.minLaku === undefined) info.push(el('p', { class: 'bantu' }, 'Rugi per porsi tak laku belum diisi, jadi sisa masakan belum dihitung.'));
        else {
          info.push(el('p', { class: r.rencanaKurang ? 'awas awas--rugi' : 'awas' }, r.rencanaKurang
            ? `Masak ${L.ribuan(r.rencana)} porsi tidak akan balik modal.`
            : `Masak ${L.ribuan(r.rencana)} porsi: minimal ${L.ribuan(r.minLaku)} harus laku.`),
          el('p', { class: 'bantu' }, `Anggapan: porsi yang tidak laku dibuang dan tiap porsinya rugi ${rp(r.takLaku)}.`));
        }
      }
      return el('div', {},
        label(nama, `${L.ribuan(r.minimal)} porsi`, { kecil: 'kalau semua yang dimasak laku' }),
        info,
        caraHitung(`bazar${i}`, r.cara));
    }));
  };
  return { form, gambar };
}

// ---------- 4. banding paket ----------

function viewPaket(s) {
  const hasil = el('section', { class: 'hasil', 'aria-label': 'Hasil banding paket' });
  const kotakTeks = el('textarea', { id: 'p-teks', rows: 12, readonly: true });
  const salin = tombol('Salin teks untuk WhatsApp', async () => {
    try {
      await navigator.clipboard.writeText(kotakTeks.value);
      toast('Teks disalin. Tempel di chat WhatsApp.');
    } catch {
      kotakTeks.focus();
      kotakTeks.select();
      toast('Tidak bisa menyalin otomatis. Teksnya sudah dipilih, salin manual.');
    }
  });
  const unduh = tombol('Unduh gambar PNG', () => unduhGambar(L.bandingPaket(s.paket)), 'btn--utama');
  const ekspor = el('section', { class: 'ekspor' },
    el('h2', {}, 'Bagikan perbandingan'),
    el('div', { class: 'aksi' }, unduh, salin),
    el('label', { for: 'p-teks' }, 'Teks yang akan disalin'),
    kotakTeks);

  const form = [
    el('div', { class: 'jajar' }, s.paket.map((p, i) => {
      const x = `p${i}-`;
      return el('fieldset', { class: 'kartu' },
        el('legend', {}, `Paket ${String.fromCharCode(65 + i)}`),
        isian(`${x}nama`, 'Nama paket (boleh kosong)', p, 'nama', { jenis: 'teks' }),
        isian(`${x}harga`, 'Harga paket', p, 'harga'),
        isian(`${x}wajib`, 'Biaya wajib tambahan', p, 'wajib', { bantuan: 'Yang pasti harus dibayar di luar harga. Tulis 0 kalau tidak ada.' }),
        isian(`${x}isi`, 'Yang termasuk (satu per baris)', p, 'isi', { jenis: 'teks-panjang' }),
        isian(`${x}opsi`, 'Tambahan opsional (satu per baris)', p, 'opsi', { jenis: 'teks-panjang' }),
        s.paket.length > 2 && tombol(`Buang paket ${String.fromCharCode(65 + i)}`, () => { s.paket.splice(i, 1); ulang(); }, 'btn--tipis'));
    })),
    el('div', { class: 'aksi' },
      s.paket.length < L.MAKS_PAKET
        ? tombol('Tambah paket', () => { s.paket.push(L.paketKosong()); ulang(`p${s.paket.length - 1}-nama`); })
        : el('p', { class: 'bantu' }, `Maksimal ${L.MAKS_PAKET} paket.`)),
    hasil,
    ekspor,
  ];
  const gambar = () => {
    s.paket.forEach((p, i) => {
      const r = L.bandingPaket([p]);
      tandaiSalah(`p${i}-`, (r.lengkap[0] || r.belum[0])?.salah || {}, ['harga', 'wajib']);
    });
    const b = L.bandingPaket(s.paket);
    const daftar = (judul, isi) => isi.length
      ? [el('p', { class: 'subjudul' }, judul), el('ul', {}, isi.map((x) => el('li', {}, x)))] : [];
    hasil.replaceChildren(
      el('h2', {}, 'Total yang benar-benar dibayar'),
      b.bisaBanding ? '' : el('p', { class: 'belum' }, 'Isi harga dan biaya wajib minimal 2 paket untuk membandingkan.'),
      el('ol', { class: 'peringkat peringkat--jajar' },
        b.lengkap.map((p) => el('li', {},
          label(p.nama, rp(p.total), { lain: p.selisih > 0, kecil: b.bisaBanding ? L.labelSelisih(p, b.lengkap) : undefined }),
          daftar('Termasuk', p.isi),
          daftar('Opsional, belum masuk total', p.opsi),
          caraHitung(`paket${p.i}`, [L.caraPaket(p)]))),
        b.belum.map((p) => el('li', {}, el('h3', {}, p.nama), belum(p)))));
    ekspor.hidden = !b.bisaBanding;
    kotakTeks.value = b.bisaBanding ? L.teksPaket(b) : '';
  };
  return { form, gambar };
}

// Gambar perbandingan selebar 1080 px, huruf besar supaya terbaca di HP.
function gambarPaket(banding) {
  const W = 1080, P = 56, DALAM = W - P * 2 - 72;
  const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
  const INK = '#171a33', MUTED = '#4c5070', BIRU = '#24286e', KUNING = '#ffd23f';
  const canvas = document.createElement('canvas');
  const c = canvas.getContext('2d');

  const pecah = (teks, maks) => {
    const baris = [];
    let kini = '';
    for (let kata of teks.split(/\s+/)) {
      const coba = kini ? `${kini} ${kata}` : kata;
      if (c.measureText(coba).width <= maks) { kini = coba; continue; }
      if (kini) baris.push(kini);
      // Kata yang lebih lebar dari kartu dipotong per huruf.
      while (c.measureText(kata).width > maks) {
        let n = kata.length - 1;
        while (n > 1 && c.measureText(kata.slice(0, n)).width > maks) n -= 1;
        baris.push(kata.slice(0, n));
        kata = kata.slice(n);
      }
      kini = kata;
    }
    if (kini) baris.push(kini);
    return baris;
  };

  // Satu fungsi tata letak dipakai dua kali: ukur tinggi (lukis = false), lalu lukis.
  const tata = (lukis) => {
    let y = 0;
    const tulis = (teks, x, ukuran, tebal, warna, jarak = 1.3) => {
      c.font = `${tebal} ${ukuran}px ${FONT}`;
      for (const b of pecah(teks, DALAM - (x - P - 36))) {
        y += Math.round(ukuran * jarak);
        if (lukis) { c.fillStyle = warna; c.fillText(b, x, y); }
      }
    };
    y = 40;
    tulis('Banding paket', P, 64, 800, BIRU);
    tulis('Total yang benar-benar dibayar, termurah di atas', P, 32, 400, MUTED, 1.5);
    y += 24;
    for (const p of banding.lengkap) {
      const atas = y;
      const tinggi = p.tinggi || 0;
      if (lukis) {
        c.fillStyle = '#ffffff';
        c.fillRect(P, atas, W - P * 2, tinggi);
        c.fillStyle = p.selisih === 0 ? KUNING : '#c9cbe0';
        c.fillRect(P, atas, 14, tinggi);
      }
      const x = P + 36;
      y += 14;
      tulis(p.nama, x, 42, 700, INK);
      tulis(rp(p.total), x, 76, 800, INK, 1.2);
      y += 6;
      tulis(L.labelSelisih(p, banding.lengkap), x, 36, 700, p.selisih === 0 ? BIRU : '#a3231b');
      tulis(L.caraPaket(p), x, 30, 400, MUTED, 1.5);
      for (const [judul, isi] of [['Termasuk', p.isi], ['Opsional, belum masuk total', p.opsi]]) {
        if (!isi.length) continue;
        y += 14;
        tulis(judul, x, 30, 700, MUTED);
        for (const item of isi) tulis(`- ${item}`, x, 34, 400, INK, 1.35);
      }
      y += 32;
      p.tinggi = y - atas;
      y += 24;
    }
    tulis('Dibuat dengan Hitung Untung dari angka yang diisi sendiri.', P, 26, 400, MUTED);
    return y + 40;
  };

  canvas.width = W;
  const H = tata(false);
  canvas.height = H;
  c.fillStyle = '#eceef6';
  c.fillRect(0, 0, W, H);
  tata(true);
  return canvas;
}

function unduhGambar(banding) {
  gambarPaket(banding).toBlob((blob) => {
    if (!blob) { toast('Gambar gagal dibuat di browser ini. Pakai tombol salin teks.'); return; }
    const url = URL.createObjectURL(blob);
    const a = el('a', { href: url, download: 'banding-paket.png' });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Gambar diunduh.');
  }, 'image/png');
}

// ---------- 5. titik impas ----------

function viewImpas(s) {
  const hasil = el('section', { class: 'hasil', 'aria-label': 'Hasil titik impas' });
  const pakaiGrup = s.grup.length > 0;
  const tambah = () => { s.grup.push(L.grupKosong()); ulang(`g${s.grup.length - 1}-nama`); };
  const form = [
    el('div', { class: 'dua' },
      el('div', {},
        el('fieldset', { class: 'kartu' },
          el('legend', {}, 'Toko atau apotek kamu'),
          isian('i-biaya', 'Biaya tetap per bulan', s, 'biaya', { bantuan: 'Sewa, gaji, listrik, dan biaya yang tetap ada walau sepi.' }),
          isian('i-transaksi', 'Rata-rata nilai satu transaksi', s, 'transaksi'),
          isian('i-hari', 'Hari buka per bulan', s, 'hari', { jenis: 'jumlah' }),
          !pakaiGrup && isian('i-margin', 'Margin kotor (%)', s, 'margin', { jenis: 'persen', bantuan: 'Dari tiap penjualan, berapa persen sisa setelah modal barang.' })),
        el('fieldset', { class: 'kartu' },
          el('legend', {}, 'Kelompok produk (tidak wajib)'),
          el('p', { class: 'bantu' }, pakaiGrup
            ? 'Margin dihitung gabungan dari kelompok ini. Total porsi penjualan harus 100%.'
            : 'Pakai kalau margin tiap jenis barang beda jauh.'),
          s.grup.map((g, i) => el('div', { class: 'grup' },
            isian(`g${i}-nama`, `Nama kelompok ${i + 1}`, g, 'nama', { jenis: 'teks' }),
            el('div', { class: 'duo duo--rata' },
              isian(`g${i}-bagian`, 'Porsi jualan (%)', g, 'bagian', { jenis: 'persen' }),
              isian(`g${i}-margin`, 'Margin (%)', g, 'margin', { jenis: 'persen' })),
            tombol(`Buang kelompok ${i + 1}`, () => { s.grup.splice(i, 1); ulang(); }, 'btn--tipis'))),
          s.grup.length < L.MAKS_GRUP
            ? tombol('Tambah kelompok', tambah)
            : el('p', { class: 'bantu' }, `Maksimal ${L.MAKS_GRUP} kelompok.`))),
      hasil),
  ];
  const gambar = () => {
    const r = L.hitungImpas(s);
    tandaiSalah('i-', r.salah, ['biaya', 'transaksi', 'hari', 'margin']);
    r.grup.forEach((g, i) => tandaiSalah(`g${i}-`, g.salah, ['bagian', 'margin']));
    let isi;
    if (!r.lengkap) {
      const adaSalah = Object.keys(r.salah).length || r.grup.some((g) => Object.keys(g.salah).length);
      isi = [belum({ kosong: r.kosong, salah: adaSalah ? { x: 1 } : {} })];
    } else if (r.bagianSalah) {
      isi = [el('p', { class: 'awas awas--rugi' }, `Total porsi penjualan ${r.bagianSalah}, bukan 100%. Betulkan dulu, baru dihitung.`)];
    } else if (r.mustahil) {
      isi = [label('Tidak bisa impas', 'Margin 0%', { rugi: true, kecil: 'Tiap penjualan tidak menyisakan apa pun untuk menutup biaya tetap, berapa pun omzetnya.' })];
    } else {
      isi = [
        label('Omzet impas per bulan', rp(r.bulanan), { kecil: `Margin kotor ${r.marginTeks}. Di bawah angka ini kamu rugi.` }),
        label('Omzet impas per hari', rp(r.harian), { kecil: `${s.hari.trim()} hari buka` }),
        label('Transaksi per hari', `${L.ribuan(r.trx)} transaksi`),
        caraHitung('impas', r.cara),
      ];
    }
    hasil.replaceChildren(el('h2', {}, 'Titik impas'), ...isi);
  };
  return { form, gambar };
}

// ---------- kerangka ----------

const HALAMAN = {
  porsi: ['Sisa per porsi', 'Harga segini, tiap porsi masih sisa berapa?', viewPorsi],
  cod: ['Batas iklan COD', 'Iklan paling mahal berapa sebelum jualan COD kamu rugi?', viewCod],
  bazar: ['Hitung bazar', 'Harus laku berapa porsi supaya sewa lapak tertutup?', viewBazar],
  paket: ['Banding paket', 'Paket mana yang sebenarnya lebih murah setelah biaya wajib?', viewPaket],
  impas: ['Titik impas toko', 'Omzet berapa supaya toko atau apotek tidak nombok?', viewImpas],
};

let aktif = 'porsi';

const adaIsian = (kalk) => JSON.stringify(state[kalk]) !== JSON.stringify(L.KOSONG_AWAL[kalk]());

function ganti(data, tanya) {
  const contohSama = JSON.stringify(state[aktif]) === JSON.stringify(L.CONTOH[aktif]());
  if (adaIsian(aktif) && !contohSama && !window.confirm(tanya)) return;
  state[aktif] = data;
  terbuka.clear();
  simpan(aktif);
  ulang();
}

// Bangun ulang halaman aktif. fokus: id elemen yang difokuskan sesudahnya.
function ulang(fokus) {
  simpan(aktif);
  const [judul, tanya, view] = HALAMAN[aktif];
  const dipegang = document.activeElement;
  const teksTombol = dipegang?.tagName === 'BUTTON' ? dipegang.textContent : null;
  const { form, gambar } = view(state[aktif]);
  const badan = el('div', {
    oninput: () => { simpan(aktif); gambar(); },
    onchange: () => { simpan(aktif); gambar(); },
  }, form);
  main.replaceChildren(
    el('div', { class: 'kepala' },
      el('h1', {}, judul),
      el('p', { class: 'tanya' }, tanya),
      el('div', { class: 'aksi' },
        tombol('Coba contoh', () => ganti(L.CONTOH[aktif](), 'Isianmu di kalkulator ini akan diganti contoh. Lanjut?'), 'btn--utama'),
        tombol('Kosongkan', () => ganti(L.KOSONG_AWAL[aktif](), 'Hapus semua isian di kalkulator ini?'))),
      JSON.stringify(state[aktif]) === JSON.stringify(L.CONTOH[aktif]())
        ? el('p', { class: 'contoh' }, 'Ini data contoh. Ganti dengan angkamu sendiri.') : null),
    badan);
  gambar();
  // Tanda "data contoh" hilang begitu ada angka yang diubah.
  badan.addEventListener('input', () => main.querySelector('.contoh')?.remove());
  if (fokus) document.getElementById(fokus)?.focus();
  else if (teksTombol) ([...main.querySelectorAll('button')].find((b) => b.textContent === teksTombol) || main).focus({ preventScroll: true });
}

function rute() {
  const nama = location.hash.replace(/^#\//, '');
  aktif = Object.hasOwn(HALAMAN, nama) ? nama : 'porsi';
  for (const a of document.querySelectorAll('#tabs a')) {
    if (a.dataset.tab === aktif) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  document.title = `${HALAMAN[aktif][0]} - Hitung Untung`;
  terbuka.clear();
  ulang();
}

for (const k of Object.keys(HALAMAN)) state[k] = muat(k);
window.addEventListener('hashchange', () => {
  if (location.hash === '#main') return; // tautan lewati ke isi
  rute();
  window.scrollTo(0, 0);
});
$('.skip').addEventListener('click', (e) => { e.preventDefault(); main.focus(); });
rute();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => { /* tanpa mode offline */ });
}
