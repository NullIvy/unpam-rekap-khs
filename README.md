# UNPAM Rekap Akademik

Rekap Akademik adalah userscript kecil untuk my.unpam.ac.id yang menarik nilai dari semua semester sekaligus, menghitung IPS dan IPK, memberi tanda matkul yang berisiko harus diulang, dan sejak versi 3 juga merekap presensi semua matkul, termasuk pertemuan yang belum diinput dosen. Proyek ini lahir dari rasa malas sekaligus panik. Malas karena portal cuma bisa menampilkan KHS satu semester dalam satu waktu, jadi untuk melihat perjalanan dari semester satu sampai sekarang saya harus ganti dropdown berkali kali. Panik karena setelah semuanya dikumpulkan, ternyata ada satu semester yang IPS nya anjlok tanpa saya sadari.

Dari situ saya berpikir, kalau data nilai sendiri saja susah dilihat utuh, berarti masalah kecil seperti kuesioner yang belum diisi atau nilai yang belum dipublish bisa lolos begitu saja sampai terlambat diurus. Jadilah script ini, semacam mini map untuk perjalanan kuliah, yang menunjukkan di mana posisi kita dan bagian mana yang perlu segera dibereskan.

## Preview

Panel muncul di pojok kiri bawah dan punya dua tab, Nilai dan IPK serta Presensi. Bagian atas berisi ringkasan IPK, SKS yang sudah dinilai, dan jumlah matkul yang wajib diulang, disusul daftar peringatan dan tabel IPS per semester.

![Panel rekap](screenshots/panel.png)

Tab Presensi menampilkan setiap matkul sebagai deretan kotak berwarna, satu kotak untuk satu pertemuan, jadi absen dan pertemuan yang belum diinput dosen langsung kelihatan tanpa harus membuka halaman satu per satu.

![Tab presensi](screenshots/presensi.png)

> Semua tangkapan layar memakai data contoh, bukan data mahasiswa asli.

## Tentang Proyek Ini

Rekap Akademik bukan aplikasi resmi dari Universitas Pamulang, melainkan userscript yang berjalan di dalam tab portal yang sudah login. Script ini hanya membaca tabel KHS yang memang ditampilkan untuk akun kamu sendiri. Tidak ada data yang dikirim ke server mana pun, tidak ada form yang diisi, dan tidak ada tombol yang ditekan selain dropdown semester. Semua hasil rekap disimpan di localStorage browser, jadi kalau kamu klik Reset atau hapus data browser, semuanya ikut hilang.

Prinsip yang saya pegang sederhana, yaitu script ini harus jujur soal batasnya. IPK dihitung dari huruf nilai dikali SKS memakai bobot umum, sehingga bisa sedikit berbeda dengan angka portal yang punya aturan bobot sendiri. Aturan wajib ulang juga bisa beda tiap prodi, jadi semua tanda di panel sebaiknya dianggap peringatan dini, bukan keputusan akhir. Untuk kepastian, tetap tanyakan ke prodi atau dosen PA.

## Fitur Unggulan

| Fitur | Penjelasan |
|---|---|
| Tarik Semua Semester | Satu klik untuk mengganti dropdown semester satu per satu, menunggu tabel muncul, lalu menyimpan hasilnya |
| IPS dan IPK | Dihitung dari huruf nilai dikali SKS, dibandingkan langsung dengan IPS yang tertulis di portal |
| Nilai Terbaik | Kalau sebuah matkul pernah diulang, yang dipakai untuk IPK adalah nilai terbaiknya, dan matkul itu otomatis hilang dari daftar ngulang |
| Deteksi Risiko Ngulang | Tanda merah untuk nilai E dan D, oranye untuk nilai C dan C minus yang masih bisa diperbaiki, serta peringatan UTS, UAS, dan kehadiran rendah di semester berjalan |
| Peringatan IPS Portal | Kotak merah kalau IPS di portal di bawah dua, biasanya tanda kuesioner atau administrasi yang belum beres |
| Total SKS Ulang | Menjumlahkan SKS dari semua matkul bertanda merah supaya gampang merencanakan semester berikutnya |
| Ekspor CSV | Seluruh rekap beserta catatan risikonya bisa diunduh dan dibuka di Excel atau Google Sheets |
| Rekap Presensi | Satu klik membuka halaman pertemuan semua matkul lalu merangkum status hadir, absen, dan belum diinput |
| Belum Diinput Dosen | Pertemuan yang tanggalnya sudah lewat tapi statusnya masih Belum Presensi ditandai kuning, lengkap dengan skenario terburuk persentase kehadiran |
| Rawan Syarat UAS | Peringatan merah kalau absen tiga kali atau kehadiran tercatat di bawah 75 persen |
| Waktu Input Dosen | Rata rata berapa hari setelah pertemuan dosen biasanya menginput presensi |
| Simpan Manual | Tombol cadangan untuk menyimpan semester yang sedang tampil kalau dropdown tidak terbaca otomatis |

## Instalasi

Pasang dulu ekstensi Violentmonkey atau Tampermonkey di browser, lalu buka tautan di bawah ini. Ekstensi akan langsung menawarkan tombol Install.

**[Install unpam-rekap-khs.user.js](https://raw.githubusercontent.com/NullIvy/unpam-rekap-khs/main/unpam-rekap-khs.user.js)**

Script sudah dilengkapi updateURL, jadi setiap ada versi baru di repo ini, Violentmonkey akan memperbaruinya sendiri.

## Cara Pakai

Login ke my.unpam.ac.id, buka menu Akademik lalu KHS, kemudian klik tombol bulat bergambar ombak di pojok kiri bawah. Tekan Tarik semua semester dan tunggu sampai muncul tulisan berapa semester yang tersimpan. Panel langsung menampilkan ringkasan, daftar peringatan, tabel IPS, dan detail nilai tiap semester yang bisa dibuka tutup.

Kalau ada semester yang terlewat, pilih semester itu secara manual di dropdown, tunggu tabelnya muncul, lalu klik Semester ini dan beri label yang sama dengan nama di dropdown. Tombol Hapus di tiap semester dan tombol Reset di bagian bawah bisa dipakai untuk mengulang dari awal.

Untuk presensi, buka menu PRESENSI lalu pindah ke tab Presensi di panel dan tekan Tarik semua matkul. Script akan membuka menu titik tiga, masuk ke Pertemuan Mata Kuliah, membaca kartunya, lalu kembali ke daftar untuk matkul berikutnya. Kalau ada matkul yang terlewat, buka halaman pertemuannya secara manual lalu klik Matkul ini.

Satu catatan penting, nilai di KHS baru muncul kalau kuesioner sudah diisi dan administrasi sudah beres. Kalau panel menunjukkan banyak nilai E padahal UTS dan UAS kamu aman, besar kemungkinan penyebabnya ada di situ, jadi segera cek ke bagian akademik.

## Penutup

Rekap Akademik dibuat di sela tugas Mentari yang menumpuk, dengan banyak percobaan membaca tabel yang ternyata judul kolomnya diam diam menyimpan ikon panah. Kalau tampilan portal berubah dan script tidak lagi terbaca, atau kamu punya ide untuk membuatnya lebih berguna, silakan buka issue atau kirim pull request, karena main bareng satu tim selalu lebih seru daripada solo queue.

Dibuat oleh NullIvy untuk sesama mahasiswa UNPAM yang ingin tahu posisi nilainya tanpa harus ganti dropdown berkali kali. GG and have fun.
