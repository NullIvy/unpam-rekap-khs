# 📊 UNPAM Rekap KHS & Kehadiran

Userscript buat **my.unpam.ac.id**: tarik KHS semua semester sekali klik, hitung IPS/IPK, dan kasih peringatan matkul yang berisiko harus diulang.

> ⚠️ **Tidak resmi.** Bukan produk Universitas Pamulang. Read-only: script cuma *membaca* tabel KHS milik akun kamu sendiri, tidak mengubah/mengirim data apa pun ke server mana pun. Semua data disimpan di `localStorage` browser kamu.

## ✨ Fitur
- ⚡ **Tarik semua semester**: ganti dropdown semester otomatis, baca tabel, simpan
- 📈 **IPS & IPK** dihitung dari huruf nilai × SKS (pakai nilai terbaik kalau matkul pernah diulang)
- ⚠️ **Deteksi risiko ngulang**
  - 🔴 Nilai E / D → wajib ulang
  - 🟠 Nilai C / C- → bisa diperbaiki
  - 🟠 Semester berjalan: UTS/UAS < 50 atau kehadiran rendah
  - ⚪ Nilai belum keluar (biasanya kuesioner/pembayaran)
- 🔴 Peringatan kalau **IPS portal < 2**
- ⬇️ Ekspor **CSV** (buka di Excel / Google Sheets)

## 🚀 Install
1. Pasang ekstensi [Violentmonkey](https://violentmonkey.github.io/) atau Tampermonkey
2. Klik link ini → **Install**:
   **[unpam-rekap-khs.user.js](https://raw.githubusercontent.com/NullIvy/unpam-rekap-khs/main/unpam-rekap-khs.user.js)**
3. Buka [my.unpam.ac.id](https://my.unpam.ac.id) → **Akademik → KHS**
4. Klik tombol 📊 di pojok kanan bawah → **⚡ Tarik semua semester**

Kalau ada semester yang kelewat: pilih manual di dropdown, tunggu tabel muncul, klik **+ Semester ini**.

## ❓ Catatan
- Aturan "wajib ulang" tiap prodi bisa beda. Anggap ini **peringatan dini**, konfirmasi tetap ke prodi / dosen PA.
- Nilai di KHS baru muncul kalau kuesioner sudah diisi & administrasi beres.
- Kalau tampilan portal berubah dan script error, buka issue.

## 📄 Lisensi
MIT © NullIvy
