# Dokumentasi Fitur Laksamana Office

> Disusun dari kode aplikasi per 21 Desember 2026 (commit `9cbaa76`). Nama dan fungsi tiap layar diambil dari
> menu aplikasi (`app/utils/layar/`), ringkasan modul dari Panduan Sistem (`app/utils/help/panduan/`).
> Dokumen ini adalah **peta fitur**: apa saja yang ada, di mana, dan untuk siapa. Cara memakai langkah demi
> langkah ada di modul **Panduan Sistem** di dalam aplikasi.

## Daftar isi

1. [Gambaran umum](#gambaran-umum)
2. [Menjalankan di localhost](#menjalankan-di-localhost)
3. [Konsep yang berlaku di semua modul](#konsep-yang-berlaku-di-semua-modul)
4. [Ringkasan modul](#ringkasan-modul)
5. [Halaman umum](#halaman-umum)
6. [Operasional](#operasional)
   - [Stock](#stock)
   - [Reservasi](#reservasi)
   - [Service Excellent](#service-excellent)
   - [Radar](#radar)
   - [Cashier](#cashier)
   - [POS](#pos)
7. [Tim & Kru](#tim--kru)
   - [Roster](#roster)
   - [Akademi](#akademi)
   - [Staff Performance](#staff-performance)
8. [Marketing & Event](#marketing--event)
   - [Konten](#konten)
   - [Event](#event)
   - [Homepage](#homepage)
   - [Marketing](#marketing)
9. [Bisnis & Target](#bisnis--target)
   - [Finance](#finance)
   - [Task Management](#task-management)
   - [Howandi Life OS](#howandi-life-os)
   - [Management Compass](#management-compass)
   - [Kantor Virtual](#kantor-virtual)
   - [Analytics](#analytics)
10. [Lainnya](#lainnya)
   - [Panduan Sistem](#panduan-sistem)
11. [Modul nonaktif](#modul-nonaktif)

## Gambaran umum

Laksamana Office adalah aplikasi kantor internal Laksamana Muda: satu aplikasi web untuk semua divisi, dari
reservasi meja, kasir, stok, dan keuangan sampai konten, event, dan kinerja kru.

- **20 modul aktif** dengan **250 layar**, dikelompokkan menjadi 5 grup di Beranda.
- 1 modul sedang dimatikan: Absensi (lihat [Modul nonaktif](#modul-nonaktif)).
- Satu tampilan untuk HP dan desktop, dan bisa dipasang di HP seperti aplikasi (PWA).
- Semua data dibaca dan disimpan lewat **laksamana-api** (`/api/v1`).
- Pengganti Office lama: setiap layar dibangun ulang dengan susunan yang sama seperti di Office lama.

## Menjalankan di localhost

Butuh Node.js 24 (sama dengan CI). Dari folder proyek:

```powershell
npm ci                    # sekali saja: memasang dependensi persis sesuai package-lock.json
cp .env.example .env      # memakai API dev (dev-api.laksamanamuda.id)
npm run dev               # buka http://localhost:3000
```

- Masuk dengan **nama atau username** dan **PIN** akun di API dev.
- Label **Mode uji · data dev** di bawah layar menandakan aplikasi terhubung ke API dev, bukan data production.
- Gunakan port **3000**: API dev hanya menerima permintaan dari `http://localhost:3000` (CORS). Kalau port itu
  sudah terpakai, Nuxt pindah ke port lain dan login akan gagal.
- Jangan arahkan `NUXT_PUBLIC_API_BASE` ke API production (`api.laksamanamuda.id`) saat develop.
- `/styleguide` (hanya di mode dev) menampilkan semua komponen tampilan.

## Konsep yang berlaku di semua modul

- **Satu akun, satu PIN.** Akun baru, PIN yang direset admin, atau PIN bawaan wajib diganti dulu sebelum bisa membuka apa pun.
- **Beranda** menampilkan kartu modul yang boleh dibuka akun itu, per grup. Modul yang belum punya halaman tampil dengan label **Segera**.
- **Akses dua lapis.**
  1. Kunci akses modul: diatur superadmin di **Kelola Akses** Office (`/akses`). Modul tanpa kunci tidak muncul di Beranda.
  2. Hak per layar di dalam modul: diatur di layar **Kelola Akses** milik modul itu (peran kru dan halaman yang boleh dibuka atau diubah).
- **Kerangka modul.** Di dalam modul, sidebar berisi layar-layar modul itu sendiri. Beberapa modul punya tombol **+** emas untuk
  aksi yang paling sering, kotak cari, dan lonceng notifikasi di bilah atas.
- **Aman dipakai bersamaan.** Kalau dua orang mengubah data yang sama, yang menyimpan belakangan mendapat pemberitahuan konflik.
  Tidak ada perubahan yang tertimpa diam-diam.
- **Log Activity.** Sebagian besar modul mencatat siapa mengubah apa dan kapan.
- **Notifikasi di HP.** Di HP, Beranda menawarkan **Aktifkan notifikasi di HP ini**. Sesudah diaktifkan, order Stock, approval order,
  task, dan agenda yang menyangkut akun itu muncul sebagai notifikasi. Di iPhone, pasang Office ke layar utama dulu lalu buka dari ikonnya.

## Ringkasan modul

| Grup | Modul | Fungsi singkat | Kunci akses | Layar |
|---|---|---|---|---|
| Operasional | [Stock](#stock) | Ordering, purchasing & HPP | `ordering`, `purchasing`, `usage`, `hpp`, `breakloss`, `tree` | 26 |
| Operasional | [Reservasi](#reservasi) | Booking dan tamu | `reservasi` | 8 |
| Operasional | [Service Excellent](#service-excellent) | Review, feedback, reward | `service_excellent` | 5 |
| Operasional | [Radar](#radar) | Pusat koordinasi | `radar` (otomatis dimiliki semua akun) | 6 |
| Operasional | [Cashier](#cashier) | Setoran & dana masuk | `cashier` | 11 |
| Operasional | [POS](#pos) | Kasir: order, bayar & struk | `pos` | 5 |
| Tim & Kru | [Roster](#roster) | Jadwal shift & daily worker | `jadwal`, `dw` | 19 |
| Tim & Kru | [Akademi](#akademi) | Training kru | `akademi` | 13 |
| Tim & Kru | [Staff Performance](#staff-performance) | Human resource | `hr` | 17 |
| Marketing & Event | [Konten](#konten) | Content operations | `konten` | 22 |
| Marketing & Event | [Event](#event) | Event management | `event` | 15 |
| Marketing & Event | [Homepage](#homepage) | Menu, berita & event website | `menu`, `news`, `homepage` | 5 |
| Marketing & Event | [Marketing](#marketing) | CRM dan event | `marketing` | 17 |
| Bisnis & Target | [Finance](#finance) | Omset, kas kecil, brankas | `kompas`, `finance`, `brankas` | 26 |
| Bisnis & Target | [Task Management](#task-management) | Task, project & purchasing | `bd` | 11 |
| Bisnis & Target | [Howandi Life OS](#howandi-life-os) | Akses Nahkoda | `howandi_life` | 12 |
| Bisnis & Target | [Management Compass](#management-compass) | Ruang management: omset, capaian target, dan laporan | `investor` | 7 |
| Bisnis & Target | [Kantor Virtual](#kantor-virtual) | Kantor 3D: karyawan n8n, jadwal, token AI | tidak ada (terbuka untuk admin modul mana pun) | 8 |
| Bisnis & Target | [Analytics](#analytics) | Analisa Penjualan | `analytics` | 17 |
| Lainnya | [Panduan Sistem](#panduan-sistem) | Panduan pemakaian tiap modul | `help` | — |
| | **Total** | | | **250** |

## Halaman umum

Halaman di luar modul, untuk semua akun yang sudah login (kecuali yang disebut lain).

| Halaman | Alamat | Fungsi |
|---|---|---|
| Masuk | `/login` | Masuk dengan nama atau username dan PIN. |
| Ganti PIN wajib | `/ganti-pin` | Muncul sendiri setelah login bila PIN masih bawaan, baru dibuat, atau direset admin. |
| Beranda | `/` | Salam, lalu kartu semua modul yang boleh dibuka, per grup. |
| Modul | `/modul` | Daftar modul yang dipegang akun ini. |
| Profil | `/profil` | Data akun dan ganti PIN. |
| Kelola Akses Office | `/akses` | Khusus superadmin: daftar kru dan kunci akses modul tiap orang. |
| Pilih meja (publik) | `/d/<token>` | Tanpa login: tamu memilih meja kosong dari link denah yang dikirim bot WhatsApp. Link berlaku 30 menit. |

## Operasional

### Stock

**Ordering, purchasing & HPP.**

Modul ini terdiri dari beberapa bagian:

- **Ordering** (`ordering`): Mengajukan order bahan baku, meminta barang dari Central Kitchen, dan check-in barang yang datang. Untuk kitchen, bar, dan floor.
- **Purchasing** (`purchasing`): Antrian order yang masuk, jadwal jemput, belanja online, dan daftar kontak vendor berikut nomor rekeningnya. Untuk tim purchasing.
- **Pemakaian bahan baku** (`usage`): Mencatat pemakaian bahan, waste, serah terima antar shift, dan stock opname. Untuk kitchen, bar, dan supervisor.
- **HPP & resep** (`hpp`): Resep dapur, harga bahan, modal per menu, dan COGS. Angkanya dipakai memutuskan harga jual. Untuk kitchen lead, bar lead, dan manajemen.
- **Resep** (`tree`): Bahan dan takaran tiap menu makanan dan minuman, tanpa harga. Untuk tim kitchen (resep makanan) dan bar (resep minuman).
- **Break & Loss** (`breakloss`): Mencatat barang inventaris yang pecah atau hilang, berikut stok terkininya. Untuk steward, bar, dan supervisor.

- **Kunci akses:** `ordering`, `purchasing`, `usage`, `hpp`, `breakloss`, `tree`
- **Jumlah layar:** 26

| Kelompok | Layar | Fungsi | Alamat |
|---|---|---|---|
| Ordering | Form Order Belanja | Pengajuan order barang baru. | `/stock/ordering/order` |
| Ordering | Approval Order | Order belanja anggota disetujui head divisinya. | `/stock/ordering/acc` |
| Ordering | Central Kitchen | Pengajuan ke Central Kitchen. | `/stock/ordering/ck` |
| Ordering | Gudang Bar | Stok Gudang Bar — diminta tim bar. | `/stock/ordering/gb` |
| Ordering | Check-in Penerimaan | Tandai barang yang datang per nomor PO. | `/stock/ordering/checkin` |
| Purchasing | Monitor Order | Antrean pesanan bahan baku. | `/stock/purchasing/dashboard` |
| Purchasing | Jemput Hari Ini | Barang yang dijemput sendiri. | `/stock/purchasing/jemput` |
| Purchasing | Barang Online | Pesanan daring & penerimaannya. | `/stock/purchasing/online` |
| Purchasing | CK Purchasing | Stok, mutasi & dashboard Central Kitchen. | `/stock/purchasing/ck` |
| Purchasing | Rekap Per Bulan | Rekap & analitik order bulanan. | `/stock/purchasing/overview` |
| Purchasing | Database & Vendor | Kontak vendor & aturan distribusi bahan. | `/stock/purchasing/database` |
| Pemakaian Bahan Baku | Daily SO | Buku stok harian: awal + masuk − keluar, lalu stok fisik. | `/stock/usage/opname` |
| Pemakaian Bahan Baku | Pemakaian Bahan | Bahan untuk prasmanan, training & RND. | `/stock/usage/pemakaian` |
| Pemakaian Bahan Baku | Waste Produk | Produk & bahan terbuang beserta sebabnya. | `/stock/usage/waste` |
| Pemakaian Bahan Baku | Serah Terima | Stok keluar ke Kitchen/Bar, wajib berfoto. | `/stock/usage/serah` |
| HPP & Resep | Dashboard HPP | COGS, menu paling boros & penggerak modal. | `/stock/hpp/dash` |
| HPP & Resep | Daftar Resep | Semua resep base & menu jadi berikut modalnya. | `/stock/hpp/resep` |
| HPP & Resep | Bahan & Harga | Harga beli tiap bahan — sumber semua angka modal. | `/stock/hpp/bahan` |
| HPP & Resep | Barang Floor | Dibeli & berharga, tapi tidak masuk resep. | `/stock/hpp/floor` |
| HPP & Resep | Pemakaian & Selisih | Stok awal, belanja, pemakaian & opname. | `/stock/hpp/pakai` |
| HPP & Resep | Kalkulator HPP | Hitung modal & harga jual tanpa menyimpan. | `/stock/hpp/kalk` |
| HPP & Resep | Pengaturan HPP | Target COGS, buffer & ambang lampu selisih. | `/stock/hpp/atur` |
| Resep | Resep | Bahan & takaran tiap menu, tanpa harga. | `/stock/resep` |
| Break & Loss | Break & Loss | Barang pecah & hilang + stok terkini. | `/stock/breakloss` |
| Sistem | Kelola Akses | Kru Ordering & Purchasing beserta perannya. | `/stock/akses` |
| Sistem | Log Activity | Siapa mengubah apa di modul Stock. | `/stock/purchasing/log` |

**Terhubung dengan modul lain:**

- Order belanja dari divisi disetujui head divisinya dulu, lalu masuk antrean Purchasing (**Monitor Order**).
- Menu prasmanan event Marketing yang dibeli dari vendor muncul di **Monitor Order › Event**; Purchasing memesannya mulai H-2.
- Resep **Prasmanan** di HPP menjadi saran menu paket prasmanan di Marketing.
- **Bahan & Harga** adalah sumber semua angka modal (HPP). **Analytics › Menu & Bahan Baku** menghitung modal menu yang terjual dari resep HPP dan membandingkannya dengan COGS di Laba Rugi.
- Master vendor Stock juga dibaca Task Management (Purchasing) dan Finance (pembayaran vendor).

**Dibahas di Panduan Sistem:** Tentang Panel Ordering · Masalah Umum · Tentang Panel Purchasing · Masalah Umum · Tentang Panel Pemakaian · Mencatat · Melihat Bulan Lain · Masalah Umum · Tentang Panel HPP & Resep · Menyusun Resep · Spare Modal · Mengisi Angka di Halaman HPP · Kode Menu di POS · Cetak Resep (PDF) · Ekspor & Impor Excel · Masalah Umum · Tentang layar Resep · Tentang Panel Break & Loss · Mencatat · Stok Terkini · Masalah Umum.

### Reservasi

**Booking dan tamu.**

Mencatat booking meja tamu, menagih dan memverifikasi DP, mengatur denah meja malam itu, dan menandai siapa yang benar-benar datang.

- **Dipakai oleh:** host, kasir, marketing, dan manajemen.
- **Kunci akses:** `reservasi`
- **Jumlah layar:** 8

| Kelompok | Layar | Fungsi | Alamat |
|---|---|---|---|
| Operasi | Dashboard & recap | Data reservasi, denah meja, dan antrean dalam satu halaman. | `/reservasi/dashboard` |
| Operasi | Input reservasi | Isi data tamu. Target: selesai di bawah 2 menit. | `/reservasi/input` |
| Keuangan | Dana masuk (DP) | Cek uang DP yang benar-benar masuk. | `/reservasi/finance` |
| Data & analisa | Riwayat | Arsip reservasi yang sudah lewat, dasar CRM dan evaluasi. | `/reservasi/riwayat` |
| Data & analisa | Analitik | Insight bisnis dari seluruh data reservasi. | `/reservasi/analitik` |
| Kontrol | Atur denah & meja | Editor denah, jadwal denah per tanggal, dan kapasitas tiap meja. | `/reservasi/denah` |
| Kontrol | Kelola Akses | Kelola pilihan dropdown, role kru & hak akses. | `/reservasi/master` |
| Kontrol | Log Activity | Jejak seluruh aktivitas: siapa, kapan, apa yang diubah. | `/reservasi/audit` |

**Terhubung dengan modul lain:**

- Reservasi VIP yang dibuat di **Marketing** mendarat di sini dan ikut mengunci mejanya.
- DP yang masuk dibaca **Cashier** dan **Finance** (Dana Masuk) dan dicocokkan dengan mutasi QRIS BRI.
- Permintaan kwitansi diterbitkan oleh **Finance › Invoice & Kwitansi**.
- Profil tamu (jumlah kunjungan, no-show, member, blacklist) muncul saat nomor HP diketik di **Input Reservasi** dan saat mencari di **Riwayat**.
- Tamu bisa memilih meja sendiri lewat link denah yang dikirim bot WhatsApp (halaman publik `/d/<token>`, tanpa login, berlaku 30 menit).
- Satu backend dengan **Service Excellent**. Booking dan pax-nya tampil di **Radar** dan **Roster › Kalender tamu**; kapasitas meja dipakai **Analytics › Performa Meja**.

**Dibahas di Panduan Sistem:** Tentang Modul Reservasi · Membuat Reservasi Baru · Mengubah & Membatalkan · Arti Setiap Status · DP & Verifikasi Transfer · Denah Meja · Masalah Umum.

### Service Excellent

**Review, feedback, reward.**

Mengajak tamu menulis Google Review, memverifikasi buktinya, dan mencatat pujian serta keluhan per divisi.

- **Dipakai oleh:** host, floor, dan manajemen.
- **Kunci akses:** `service_excellent`
- **Jumlah layar:** 5

| Kelompok | Layar | Fungsi | Alamat |
|---|---|---|---|
| Service Excellent | Dashboard | Pencapaian tim dan papan reward. | `/service_excellent` |
| Service Excellent | Google review | Ajakan review ke tamu, klaim, dan verifikasinya. | `/service_excellent/review` |
| Service Excellent | Catat feedback | Pujian & keluhan tamu, dikategorikan per divisi. | `/service_excellent/feedback` |
| Kontrol | Kelola akses | Kelola role dan hak akses Service Excellent. | `/service_excellent/peran` |
| Kontrol | Setelan | Link Google Review, saklar ajakan WhatsApp, dan reward. | `/service_excellent/setelan` |

**Terhubung dengan modul lain:**

- Satu backend dengan **Reservasi**.
- Cek Google otomatis memakai data ulasan Google yang sama dengan **Konten › Google Review**.

**Dibahas di Panduan Sistem:** Tentang Modul Service Excellent · Google Review · Papan Reward · Catat Feedback · Masalah Umum.

### Radar

**Pusat koordinasi.**

Satu papan yang menggabungkan agenda dari Marketing, Event, Reservasi, dan promo dari BD OS. Hanya membaca.

- **Dipakai oleh:** seluruh kru operasional.
- **Kunci akses:** `radar` (otomatis dimiliki semua akun)
- **Jumlah layar:** 6

| Layar | Fungsi | Alamat |
|---|---|---|
| Radar | Pusat koordinasi. | `/radar` |
| Kalender terpadu | Tiga modul, satu jadwal. | `/radar/kalender` |
| Event | Marketing + Event. | `/radar/agenda` |
| Entertainment | Jadwal MC, DJ & Band. | `/radar/hiburan` |
| Reservasi | Dari modul Reservasi. | `/radar/reservasi` |
| Promo | Dari BD OS. | `/radar/promo` |

**Terhubung dengan modul lain:**

- Hanya membaca. Sumbernya: acara **Marketing**, acara dan jadwal hiburan **Event**, booking **Reservasi**, dan promo dari **Task Management**.
- Perubahan tetap dilakukan di modul asalnya.

**Dibahas di Panduan Sistem:** Tentang Modul Radar · Membaca Papannya · Masalah Umum.

### Cashier

**Setoran & dana masuk.**

Layar kerja kasir tiap hari: setoran per metode pembayaran, bon tamu, compliment, catatan void, dan stok rokok.

- **Dipakai oleh:** kasir dan supervisor.
- **Kunci akses:** `cashier`
- **Jumlah layar:** 11

| Kelompok | Layar | Fungsi | Alamat |
|---|---|---|---|
| Kasir | Report Daily | Setoran per metode pembayaran: POS vs Actual. | `/cashier/report` |
| Kasir | Piutang / Bon | Bill yang belum dibayar tamu & owner — beserta metode POS sementaranya. | `/cashier/piutang` |
| Kasir | Compliment | Catatan compliment beserta alasan & PIC penanggungnya. | `/cashier/compliment` |
| Kasir | Void Menu | Tiap menu yang di-void wajib dicatat berikut kronologinya. | `/cashier/voidb` |
| Kasir | Daily Stock Rokok | Barang masuk & keluar per hari, per item. | `/cashier/rokok` |
| Kasir | Rekap Stock Rokok | Masuk, keluar, dan sisa tiap produk sepanjang satu bulan. | `/cashier/rokokrekap` |
| Kasir | Performa Kasir | Omset yang diakui tiap kasir — angka final. | `/cashier/kasir` |
| Kasir | Dana Masuk (DP) | Uang DP reservasi yang sudah masuk — dibaca dari modul Reservasi. | `/cashier/dp` |
| Kasir | Pencocokan QRIS BRI | Mutasi masuk rekening BRI dicocokkan ke DP reservasi. | `/cashier/bri` |
| Sistem | Pengaturan Cashier | Atur item Daily Stock Rokok dan metode pembayaran. | `/cashier/rokokset` |
| Sistem | Kelola Akses | Atur halaman Cashier yang boleh dibuka tiap kru. | `/cashier/akses` |

**Terhubung dengan modul lain:**

- **Report Daily**, **Piutang / Bon**, **Compliment**, dan **Performa Kasir** juga tampil di **Finance** dengan angka yang sama.
- Void yang dicatat kasir dibaca **Finance › Laporan Void**.
- **Dana Masuk (DP)** dibaca dari **Reservasi**; **Pencocokan QRIS BRI** mencocokkan mutasi rekening BRI ke DP reservasi.

**Dibahas di Panduan Sistem:** Tentang Modul Cashier · Report Daily: POS vs Actual · Mencatat Void Menu · Piutang, Compliment, dan DP · Performa Kasir · Masalah Umum.

### POS

**Kasir: order, bayar & struk.**

Kasir: membuat order, memilih meja, menerima pembayaran, mencetak struk, dan melihat laporan omset serta PB1 harian.

- **Dipakai oleh:** kasir dan admin POS.
- **Kunci akses:** `pos`
- **Jumlah layar:** 5

| Kelompok | Layar | Fungsi | Alamat |
|---|---|---|---|
| Kasir | Kasir | Order baru: grid menu, meja, bayar, struk. | `/pos/kasir` |
| Kasir | Open Order | Order yang masih terbuka di semua perangkat. | `/pos/terbuka` |
| Kasir | Riwayat | Transaksi yang sudah dibayar atau dibatalkan. | `/pos/riwayat` |
| Kasir | Laporan | Omset & PB1 harian — klik tanggal untuk rinciannya. | `/pos/laporan` |
| Sistem | Pengaturan | Menu, pengguna & PIN, pajak, printer, cadangan. | `/pos/pengaturan` |

**Terhubung dengan modul lain:**

- Order bisa dibuka di beberapa perangkat sekaligus (**Open Order**); laporan harian mencakup omset dan PB1.

**Dibahas di Panduan Sistem:** Tentang Modul POS · Membuat Order & Menerima Bayar · Riwayat, Cetak Ulang, dan Void · Laporan Harian · Pengaturan (admin) · Masalah Umum.

## Tim & Kru

### Roster

**Jadwal shift & daily worker.**

Modul ini terdiri dari beberapa bagian:

- **Jadwal shift** (`jadwal`): Menyusun jadwal shift kru per divisi, mengajukan off dan cuti, dan melihat jadwal sendiri. Untuk semua kru, head divisi, dan HRD.
- **Daily Worker (DW)** (`dw`): Mengatur pekerja harian: head mengajukan kebutuhan divisinya, HRD menyetujui dan menunjuk orangnya, lalu kehadirannya dikonfirmasi di lokasi. Untuk head divisi dan HRD.

- **Kunci akses:** `jadwal`, `dw`
- **Jumlah layar:** 19

**Jadwal shift**

| Kelompok | Layar | Fungsi | Alamat |
|---|---|---|---|
| Jadwal | Dashboard | Siapa masuk dan siapa libur hari ini. | `/jadwal/dashboard` |
| Jadwal | Jadwal bulanan | Lembar sebulan penuh per divisi. | `/jadwal/bulanan` |
| Jadwal | Input mingguan | Susun jadwal satu minggu. | `/jadwal/minggu` |
| Jadwal | Rekap pegawai | Jadwal sebulan dan jam kerja satu orang. | `/jadwal/rekap` |
| Kru | Jadwal saya | Shift saya bulan ini. | `/jadwal/saya` |
| Kru | Pengajuan | Off, izin, cuti, dan tukar shift. | `/jadwal/pengajuan` |
| Pengaturan | Data pegawai | Tambah kru baru, ubah data diri, nonaktifkan yang keluar. | `/jadwal/pegawai` |
| Pengaturan | Pengaturan | Definisi shift, head divisi, penempatan kru. | `/jadwal/pengaturan` |

**Daily Worker (DW)**

| Kelompok | Layar | Fungsi | Alamat |
|---|---|---|---|
| Operasional | Dashboard | DW yang masuk hari ini. | `/dw` |
| Operasional | Konfirmasi kehadiran | Siapa yang benar-benar datang — inilah dasar pembayarannya. | `/dw/hadir` |
| Operasional | Kalender tamu | Pax dari Marketing, Event & Reservasi — klik hari untuk ajukan DW. | `/dw/tamu` |
| Daily Worker | Kalender DW | Sebulan penuh per divisi. | `/dw/kalender` |
| Daily Worker | Permintaan DW | Permintaan divisi Anda & putusannya. | `/dw/permintaan` |
| Daily Worker | Antrean pengajuan | Setujui atau tolak permintaan & pengajuan DW. | `/dw/antrean` |
| Data | Rekap pegawai | Jadwal sebulan, jam kerja & upah satu DW. | `/dw/rekap` |
| Data | Pembayaran | Rekap mingguan & daftar transfer. | `/dw/bayar` |
| Sistem | Database DW | Talent pool daily worker. | `/dw/pekerja` |
| Sistem | Pengaturan | Tarif, posisi, jam bawaan, panduan jumlah DW. | `/dw/pengaturan` |
| Sistem | Hak akses | Siapa yang berhak memutuskan di modul ini. | `/dw/akses` |

**Terhubung dengan modul lain:**

- **Kalender tamu** di Daily Worker menjumlahkan pax dari **Marketing**, **Event**, dan **Reservasi** sebagai dasar mengajukan DW.
- Modul Absensi (sedang nonaktif) membaca shift dari jadwal ini dan dari DW.

**Dibahas di Panduan Sistem:** Tentang Modul Jadwal Shift · Melihat Jadwal Sendiri · Mengekspor ke Excel · Masalah Umum · Tentang Modul Daily Worker · Mengajukan Kebutuhan DW (Head) · Menyetujui & Menunjuk Orang (HRD) · Konfirmasi Kehadiran — ini yang menentukan upahnya · Masalah Umum.

### Akademi

**Training kru.**

Materi training kru, program bulanan, dan catatan siapa sudah lulus apa.

- **Dipakai oleh:** semua kru, head divisi, dan HRD.
- **Kunci akses:** `akademi`
- **Jumlah layar:** 13

| Kelompok | Layar | Fungsi | Alamat |
|---|---|---|---|
| Operasi | Beranda | Progress trainingmu dan materi yang menunggu. | `/akademi/dashboard` |
| Operasi | Materi Saya | Materi training untuk divisimu + materi semua divisi. | `/akademi/materi` |
| Operasi | Program Bulanan | Training baru & refresher tiap bulan, standar dijaga terus. | `/akademi/program` |
| Operasi | Perpustakaan | Semua materi lintas divisi; materi luar divisimu terbuka dalam Mode Baca. | `/akademi/perpus` |
| Data & analisa | Struktur Organisasi | Jalur komando kapal & PIC divisimu. | `/akademi/struktur` |
| Data & analisa | Progress & Sertifikat | Jejak trainingmu di Akademi Laksamana. | `/akademi/sertifikat` |
| Data & analisa | Progress Tim | Progress wajib kru divisimu, untuk PIC & manajemen. | `/akademi/tim` |
| Kontrol | Anjungan | Pusat kendali training, kondisi standar kru secara keseluruhan. | `/akademi/anjungan` |
| Kontrol | Kelola Materi | Tambah / edit video, modul, SOP, menu baru, dan kuis. | `/akademi/kelola-materi` |
| Kontrol | Kelola Program | Susun training bulanan: materi baru + refresher lama. | `/akademi/kelola-program` |
| Kontrol | Kelola Kru | Divisi dan peran kru. Akun & login dikelola di Office. | `/akademi/kelola-kru` |
| Kontrol | Log Activity | Jejak audit training (500 terakhir). | `/akademi/log` |
| Kontrol | Sinkronisasi & Backup | Status data & unduh backup. Data tersimpan di server. | `/akademi/sync` |

**Terhubung dengan modul lain:**

- Akun dan login kru dikelola di Office (**Kelola Akses**), bukan di Akademi.

**Dibahas di Panduan Sistem:** Tentang Modul Akademi · Mengerjakan Materi · Memantau Tim (Head & HRD) · Masalah Umum.

### Staff Performance

**Human resource.**

Menilai kinerja kru: KPI divisi, OKR, performance review, coaching, dan pengembangan kariernya.

- **Dipakai oleh:** HRD, head divisi, dan manajemen.
- **Kunci akses:** `hr`
- **Jumlah layar:** 17

| Kelompok | Layar | Fungsi | Alamat |
|---|---|---|---|
| Utama | Anjungan | Ringkasan kinerja bulan ini. | `/hr` |
| Utama | People Score | Skor tujuh komponen & ranking. | `/hr/score` |
| Kinerja | Kehadiran | Report Talenta & skor presensi. | `/hr/kehadiran` |
| Kinerja | KPI Divisi | Target indikator & aktualnya. | `/hr/kpi` |
| Kinerja | OKR & Target | Objective dan key result. | `/hr/okr` |
| Kinerja | Performance Review | Penilaian berlapis 12 aspek. | `/hr/review` |
| Pengembangan | Training Center | Program, hasil & sertifikat. | `/hr/training` |
| Pengembangan | Competency Matrix | Kompetensi per kru. | `/hr/comp` |
| Pengembangan | Coaching Log | Sesi coaching & action plan. | `/hr/coach` |
| Pengembangan | Career & Succession | Jenjang karier & kandidat. | `/hr/career` |
| Budaya | Reward & Recognition | Badge, poin & leaderboard. | `/hr/reward` |
| Budaya | Disiplin | Pelanggaran & saran SP. | `/hr/disc` |
| Budaya | Engagement | Mood tim & kotak saran. | `/hr/engage` |
| Operasional | Kru | Data kru & profil kinerja. | `/hr/emp` |
| Operasional | Kalender HR | Agenda HR & tanggal penting. | `/hr/cal` |
| Sistem | Pengaturan | Bobot skor, grade, aturan kehadiran. | `/hr/settings` |
| Sistem | Log Activity | Jejak aksi terbaru. | `/hr/audit` |

**Dibahas di Panduan Sistem:** Tentang Modul Staff Performance · Menilai Kinerja · Pengembangan & Budaya · Masalah Umum.

## Marketing & Event

### Konten

**Content operations.**

Merencanakan konten, mengerjakan produksinya, menayangkannya, mengukur hasilnya per platform, dan menangani ulasan Google.

- **Dipakai oleh:** tim konten dan content director.
- **Kunci akses:** `konten`
- **Jumlah layar:** 22

| Kelompok | Layar | Fungsi | Alamat |
|---|---|---|---|
| — | Dashboard | Ringkasan operasional real-time. | `/konten/dashboard` |
| Perencanaan | Content Planning | Semua unit konten dari ide sampai tayang. | `/konten/planning` |
| Perencanaan | Pipeline | Papan alur produksi. | `/konten/pipeline` |
| Perencanaan | Kalender | Jadwal tayang & rencana posting. | `/konten/calendar` |
| Produksi | Shooting Schedule | Jadwal produksi foto & video. | `/konten/shooting` |
| Produksi | Design Queue | Antrian pekerjaan desain. | `/konten/design` |
| Produksi | Editing Queue | Antrian pekerjaan video. | `/konten/editing` |
| Produksi | Asset Management | Pustaka file produksi. | `/konten/assets` |
| Publikasi | Approval | Alur persetujuan konten berjenjang. | `/konten/approval` |
| Publikasi | Publishing | Catatan publikasi aktual. | `/konten/publishing` |
| — | KOL & Medpar Management | Database KOL & Media Partner + planning kunjungan event. | `/konten/kol` |
| — | Brand Management | Master data & pedoman brand. | `/konten/brands` |
| Insight & Riset | Insight Konten | Postingan terpopuler, akun terhubung & insight per platform. | `/konten/insight` |
| Insight & Riset | Riset Tren | Riset tren AI dari postingan brand. | `/konten/riset` |
| Insight & Riset | Bank Konten | Ide konten & content planning AI. | `/konten/bank` |
| Insight & Riset | Pertumbuhan Akun | Kenaikan follower, views & interaksi, plus umur & gender follower. | `/konten/tumbuh` |
| Insight & Riset | Performa Iklan | Iklan Facebook & Instagram: mana yang works, mana yang tidak. | `/konten/iklan` |
| Insight & Riset | Performa Desain | Virality konten berdesain & jumlah desain selesai per kategori. | `/konten/designperf` |
| — | Google Review | Ulasan Google tamu: yang perlu ditangani, dibalas langsung, dan dianalisa AI. | `/konten/greview` |
| Pengaturan | Pengaturan Sosmed | Profil brand, TikTok, Instagram & Meta Ads. | `/konten/sosmed` |
| Pengaturan | Kelola Akses | Konfigurasi sistem, daftar kru & hak akses. | `/konten/settings` |
| — | Log Activity | Jejak audit seluruh aktivitas. | `/konten/activity` |

**Terhubung dengan modul lain:**

- **Request Design** dari **Marketing** dan **Event** masuk ke antrean desain dan editing di sini.
- **Google Review** tersinkron dengan Google Business Profile: ulasan bisa dibalas langsung, dikelompokkan per topik, dan dianalisa AI. Datanya juga dipakai **Service Excellent**.

**Dibahas di Panduan Sistem:** Alur Kerja di Modul Ini · Merencanakan Konten · Antrian Produksi · Insight & Riset · Google Review · Masalah Umum.

### Event

**Event management.**

Merencanakan acara dari wacana sampai selesai: jadwal talent, tiket, check-in hari H, dan laporan hasilnya.

- **Dipakai oleh:** tim event dan manajemen.
- **Kunci akses:** `event`
- **Jumlah layar:** 15

| Kelompok | Layar | Fungsi | Alamat |
|---|---|---|---|
| Ruang Komando | Dashboard | Event hari ini, jadwal talent yang belum diisi, dan event 7 hari ke depan. | `/event/dashboard` |
| Ruang Komando | Kalender | Kalender terpadu multi-sumber. | `/event/calendar` |
| Event & Talent | Event Management | Perencanaan, tabel, papan Kanban, dan riwayat event. | `/event/events` |
| Event & Talent | Request Design & Content | Ajukan desain atau video untuk event — masuk ke antrian modul Konten. | `/event/designreq` |
| Event & Talent | Database Mitra | Mitra kerjasama event: kontak PIC, bidang, dan catatan. | `/event/mitra` |
| Event & Talent | Talent Management | Kelola profil, jadwal & fee talent. | `/event/talents` |
| Event & Talent | Talent Schedule | Kalender jadwal, anti double-booking, dan jadwal off. | `/event/schedule` |
| Finance & Kontrol | Approval Flow | Meja putusan manajemen. | `/event/approval` |
| Finance & Kontrol | Fee & Pembayaran | Rekap otomatis show done × fee. | `/event/fee` |
| Operasional | Ticketing | Event ber-tiket yang sudah disetujui. | `/event/ticketing` |
| Operasional | Check-in | Scan QR, kursi terisi langsung. | `/event/checkin` |
| Analitik | Report & Analytics | Ringkasan, laporan omzet, tiket & kehadiran, dan performa event & talent. | `/event/report` |
| Analitik | Performa Omset & Bonus | Omset yang diakui tiap PIC event berikut skema bonusnya. | `/event/perfomset` |
| Sistem | Jam Talent | Jam bawaan talent per kategori, untuk mengisi Talent Schedule otomatis. | `/event/jam-talent` |
| Sistem | Kelola Akses | Siapa berperan apa, dan peran itu boleh membuka apa. | `/event/akses` |

**Terhubung dengan modul lain:**

- **Request Design & Content** masuk ke antrean modul **Konten**.
- Event yang sudah disetujui masuk **Ticketing**; hari H, tiket di-scan di **Check-in**.
- Jadwal talent tampil di **Radar** dan **Management Compass** (Entertainment), dan dipakai **Analytics › Performa Talent**.
- Saklar "tampil di website" untuk event diatur dari modul **Homepage**.
- Toko tiket publik untuk pembeli bukan bagian Office; yang ada di sini hanya layar staf.

**Dibahas di Panduan Sistem:** Tentang Modul Event · Membuat Event Baru · Briefing di Detail Event · Database Mitra · Request Design dari E.4 · Arti Status Event · Talent & Jadwalnya · Ticketing & Check-In · Masalah Umum.

### Homepage

**Menu, berita & event website.**

- **Kunci akses:** `menu`, `news`, `homepage`
- **Jumlah layar:** 5

| Layar | Fungsi | Alamat |
|---|---|---|
| Ringkasan | Yang sedang tampil di website. | `/homepage` |
| Menu | Katalog, harga, habis hari ini. | `/homepage/menu` |
| Berita | Kabar dari Laksamana. | `/homepage/berita` |
| Promo | Slider promo & banner di website. | `/homepage/promo` |
| Event | Event yang tampil di website. | `/homepage/event` |

**Catatan:**

- Panel isi website publik Laksamana Muda: katalog menu dan harga (termasuk tanda habis hari ini), berita, slider promo, dan event yang tampil.
- Tiga kunci akses (`menu`, `news`, `homepage`) supaya F&B, marketing, dan tim Event masing-masing memegang bagiannya sendiri.
- Modul baru: tidak ada padanannya di Office lama.

### Marketing

**CRM dan event.**

Dari peluang masuk sampai acaranya berjalan: pipeline, brief & penawaran, reservasi VIP, invoice, dan pengakuan omsetnya.

- **Dipakai oleh:** tim marketing dan manajemen.
- **Kunci akses:** `marketing`
- **Jumlah layar:** 17

| Kelompok | Layar | Fungsi | Alamat |
|---|---|---|---|
| Ruang Komando | Dashboard | Ringkasan aktivitas & target hari ini. | `/marketing/dashboard` |
| Ruang Komando | Kalender | Satu jadwal untuk seluruh venue. | `/marketing/calendar` |
| Event | Sales Pipeline & Event | Papan peluang & daftar seluruh event — satu tempat. | `/marketing/pipeline` |
| Event | Reservasi VIP | Booking ruang VIP — langsung mengunci meja di modul Reservasi. | `/marketing/vip` |
| Event | Request Design & Video | Ajukan kebutuhan desain & video — masuk ke antrian modul Konten. | `/marketing/designreq` |
| Finance & Kontrol | Menu Kalkulator | Hitung harga jual per pax & diskon dari harga deal customer. | `/marketing/kalkulator` |
| Finance & Kontrol | Invoice & Payment | Siklus invoice & tracking pembayaran. | `/marketing/invoices` |
| Finance & Kontrol | Approval Flow | Persetujuan negosiasi harga / diskon khusus. | `/marketing/approvals` |
| Finance & Kontrol | Purchase Order | Kirim kebutuhan pembelian ke papan Purchasing BD OS. | `/marketing/purchasing` |
| Analitik | Performa Omset & Bonus | Omset yang diakui tiap PIC berikut skema bonusnya — angkanya sama dengan panel Finance. | `/marketing/perfomset` |
| Analitik | Reporting | Omset & jumlah event per kategori. | `/marketing/reports` |
| Sistem | Database Client | CRM — semua klien dari Lead sampai repeat customer. | `/marketing/crm` |
| Sistem | Katalog | Materi presentasi venue — gambar & deskripsi, bisa dijalankan layar penuh. | `/marketing/katalog` |
| Sistem | Notification Center | Semua pengingat penting. | `/marketing/notifications` |
| Sistem | Kelola Akses | Data pegawai dari database user Office sekaligus role & hak aksesnya. | `/marketing/staff` |
| Sistem | Pengaturan | Aturan bisnis, tarif & data. | `/marketing/settings` |
| Sistem | Log Activity | Jejak seluruh perubahan data. | `/marketing/timeline` |

**Terhubung dengan modul lain:**

- **Reservasi VIP** langsung mengunci meja di modul **Reservasi**.
- **Request Design & Video** masuk ke antrean modul **Konten**; **Purchase Order** masuk ke papan Purchasing **Task Management**.
- Paket prasmanan memakai resep Prasmanan dari **Stock › HPP**; menu yang dibeli dari vendor diteruskan ke **Stock › Monitor Order › Event**.
- **Performa Omset & Bonus** memakai angka yang sama dengan panel **Finance**; Finance memotong omset harian untuk event Marketing di **Breakdown Sumber Omset**.
- Event Marketing tampil di **Radar**, **Management Compass** (Upcoming event), **Roster › Kalender tamu**, dan **Analytics › Pengaruh Marketing**.

**Dibahas di Panduan Sistem:** Alur Kerja di Modul Ini · Membuat Event Baru · Kirim Info Event ke Grup Security · Detail Event & Event Brief · Reservasi VIP · Penawaran, Invoice, dan Omset yang Diakui · Request Design & Video · Katalog: Presentasi Venue · Masalah Umum.

## Bisnis & Target

### Finance

**Omset, kas kecil, brankas.**

Modul ini terdiri dari beberapa bagian:

- **Panel Omset** (`kompas`): Mencatat omset harian venue, lalu memecahnya: mana yang milik kasir shift dan mana yang diakui untuk event tim marketing. Untuk finance dan supervisor kasir.
- **Kas kecil & rekap** (`finance`): Input dan breakdown omset harian, buku kas kecil, rekap penjualan yang mencocokkan POS dengan setoran bank, dana masuk, rencana pembayaran, papan performa, dan brankas. Untuk finance.
- **Brankas perusahaan** (`brankas`): Posisi kas perusahaan per bank, piutang, perpindahan uang antar wallet, dan pengembalian modal investor. Untuk CFO dan manajemen keuangan.

- **Kunci akses:** `kompas`, `finance`, `brankas`
- **Jumlah layar:** 26

| Kelompok | Layar | Fungsi | Alamat |
|---|---|---|---|
| Panel Omset | Input Omset Harian | Catat pendapatan, diskon, tax & service, dan trafik harian. | `/finance/omset/input` |
| Panel Omset | Breakdown Sumber Omset | Isi omset per kasir, lalu potong untuk event marketing, Reservasi VIP & event internal. | `/finance/omset/breakdown` |
| Panel Omset | Report Daily | Setoran per metode pembayaran: POS vs Actual. | `/finance/omset/report` |
| Panel Omset | Piutang / Bon | Bill yang belum dibayar tamu & owner — beserta metode POS sementaranya. | `/finance/omset/piutang` |
| Panel Omset | Compliment | Catatan compliment beserta alasan & PIC penanggungnya. | `/finance/omset/compliment` |
| Kas Kecil | Buku Kas Kecil | Semua transaksi berikut saldo berjalan tiap pos. | `/finance/kas` |
| Kas Kecil | Input Transaksi Kas Kecil | Satu baris = satu transaksi; tambah baris sebanyak yang perlu lalu simpan sekaligus. | `/finance/kas/input` |
| Kas Kecil | Tagihan Rutin | Langganan & tagihan berulang — kapan jatuh temponya, dan berapa yang sudah dibayar. | `/finance/kas/tagihan` |
| Kas Kecil | Planning Pembayaran | Lembar transfer mingguan per rekening pembayar. | `/finance/kas/bayar` |
| Kas Kecil | Rekap Penjualan | Cocokkan POS dengan setoran bank — angka penjualannya after tax & service. | `/finance/kas/rekap` |
| Kas Kecil | Dana Masuk (DP) | DP reservasi yang sudah masuk — halaman milik modul Reservasi. | `/finance/kas/dp` |
| Kas Kecil | Pencocokan QRIS BRI | Mutasi masuk rekening BRI dicocokkan ke DP reservasi. | `/finance/kas/bri` |
| Kas Kecil | Invoice & Kwitansi | Permintaan kwitansi dari Reservasi — periksa dana masuknya, lalu terbitkan. | `/finance/kas/invoice` |
| Kas Kecil | Laporan Void | Menu yang di-void berikut kronologinya — dicatat kasir di modul Cashier. | `/finance/kas/void` |
| Kas Kecil | Dashboard Omset | Pencapaian target bulan berjalan. | `/finance/kas/bulanan` |
| Kas Kecil | Dashboard Analytics | Komposisi & sumber pendapatan. | `/finance/kas/analytics` |
| Kas Kecil | Performa Marketing | Kontribusi omset per marketing. | `/finance/kas/marketing` |
| Kas Kecil | Performa Event | Kontribusi omset per PIC event. | `/finance/kas/event` |
| Kas Kecil | Performa Kasir | Omset yang diakui tiap kasir — angka final. | `/finance/kas/kasir` |
| Perusahaan | Ringkasan Brankas | Posisi kas perusahaan dan keputusan terdekat. | `/finance/brankas` |
| Perusahaan | Saldo & Rekening | Dihitung dari Aktual Masuk di Rekap Penjualan. | `/finance/brankas/saldo` |
| Perusahaan | Mutasi & Transfer | Setor, tarik, dan pindah uang antar wallet. | `/finance/brankas/mutasi` |
| Perusahaan | Uang Pending / Piutang | Bon yang dicatat kasir dan belum dibayar tamu. | `/finance/brankas/pending` |
| Perusahaan | Pengembalian Modal | Progres pengembalian modal per investor. | `/finance/brankas/modal` |
| Perusahaan | Pengaturan | Pos & kategori kas kecil, saldo awal, pemetaan metode pembayaran, dan biaya bulanan. | `/finance/pengaturan` |
| Perusahaan | Kelola Akses | Siapa boleh membuka modul Finance dan mengubah halaman mana. | `/finance/akses` |

**Terhubung dengan modul lain:**

- Tiga kunci akses: `kompas` (Panel Omset), `finance` (kas kecil, rekap, dan laporan), dan `brankas` (Perusahaan).
- Beberapa layar adalah layar bersama: **Report Daily**, **Piutang / Bon**, **Compliment**, dan **Performa Kasir** dari **Cashier**; **Dana Masuk (DP)** dan **Invoice & Kwitansi** dari **Reservasi**; **Laporan Void** dari catatan kasir.
- **Performa Marketing** dan **Performa Event** menghitung kontribusi omset tiap PIC dari modul asalnya.

**Dibahas di Panduan Sistem:** Tentang Panel Ini · Mengisi Omset Harian · Breakdown Sumber Omset · Masalah Umum · Tentang Modul Finance · Panel Omset: Input & Breakdown Harian · Dana Masuk & Pencocokan QRIS BRI · Pengaturan & Kelola Akses · Kas Kecil · Rekap Penjualan & Setoran Cash · Planning Pembayaran · Tagihan Rutin · Invoice & Kwitansi · Papan Performa & Bonus · Masalah Umum · Tentang Panel Brankas · Saldo Rekening — jangan dicari kotak isiannya · Mutasi & Transfer Wallet · Uang Pending / Piutang · Pengembalian Modal Investor · Masalah Umum.

### Task Management

**Task, project & purchasing.**

Ruang kerja tim: task berstatus, project berjangka, promo, dan purchase order.

- **Dipakai oleh:** tim BD.
- **Kunci akses:** `bd`
- **Jumlah layar:** 11

| Kelompok | Layar | Fungsi | Alamat |
|---|---|---|---|
| Workspace | Dashboard | Kondisi hari ini — task, project & purchasing. | `/bd/dashboard` |
| Workspace | My Task | Task yang kamu pegang — yang telat, minggu ini, dan yang masih menunggu task lain. | `/bd/mytask` |
| Workspace | Daily Task | Pekerjaan harian tim — bisa berulang otomatis (harian, hari kerja, mingguan, bulanan). | `/bd/daily` |
| Workspace | Recurring Task | Semua task berulang — maju sendiri ke jadwal berikutnya, ditandai Done atau tidak. | `/bd/recurring` |
| Workspace | Projects | Pekerjaan besar berjangka + milestone. | `/bd/projects` |
| Workspace | Calendar | Deadline, milestone & agenda. | `/bd/calendar` |
| Workspace | Undangan & Notifikasi | Undangan agenda, review, dan kabar tentang task-mu. | `/bd/inbox` |
| Workspace | Tiket Sistem | Laporkan keluhan atau permintaan perubahan sistem, lalu pantau statusnya. | `/bd/tiket` |
| Operasi | Promotion | Promo berjalan & akan datang — terbaca seluruh kru di Radar. | `/bd/promo` |
| Operasi | Purchasing | Purchase request mingguan, vendor & status pembelian. | `/bd/purchasing` |
| Sistem | Kelola Akses | Halaman yang boleh dibuka tiap kru, plus data kru & atasannya. | `/bd/tim` |

**Terhubung dengan modul lain:**

- **Promotion** terbaca seluruh kru di **Radar** dan di **Management Compass**.
- **Purchasing** menerima Purchase Order dari **Marketing**.
- **Tiket Sistem** adalah tempat melapor keluhan atau meminta perubahan sistem Office.

**Dibahas di Panduan Sistem:** Tentang Task Management · Task, sub-task, dan urutan · Tiket Sistem · Koordinasi & Promotion · Purchase Order · Masalah Umum.

### Howandi Life OS

**Akses Nahkoda.**

Pusat kendali pribadi: agenda, task, project, konten, goal, keuangan pribadi, dan portofolio usaha.

- **Dipakai oleh:** Nahkoda.
- **Kunci akses:** `howandi_life`
- **Jumlah layar:** 12

| Kelompok | Layar | Fungsi | Alamat |
|---|---|---|---|
| Cockpit | Command Center | Satu halaman. Semua kondisi hari ini. | `/hlife/home` |
| Cockpit | Calendar | Google Calendar = single source of truth untuk waktu. | `/hlife/calendar` |
| Execution | Tasks | Task & project tersambung — task yang sama, view berbeda. | `/hlife/tasks` |
| Execution | Project Center | Klik project untuk lihat detail & task-nya. | `/hlife/projects` |
| Execution | Content Pipeline | Konten pribadi + side project. Pilih akun untuk fokus. | `/hlife/content` |
| Growth | Goals | Target terukur (numerik) + deskripsi singkat. | `/hlife/goals` |
| Growth | Roadmap & Dreams | Target karir & hidup per tahun, dan semua mimpi. | `/hlife/roadmap` |
| Growth | Learning & Refleksi | Pelajaran dari buku, video, film, podcast. | `/hlife/learning` |
| Growth | Evaluasi Diri | Review tiap minggu — recap otomatis per bulan. | `/hlife/reviews` |
| Holding & wealth | Finance & Aset | Kekayaan pribadi + bisnis, ledger bulanan, dan aset. | `/hlife/finance` |
| Holding & wealth | Businesses | Howandi Chandra Inc. — detail tiap anak perusahaan. | `/hlife/business` |
| Sistem | Data, Sync & Login | Penyimpanan, backup, integrasi Google Calendar. | `/hlife/settings` |

**Terhubung dengan modul lain:**

- Ruang pribadi Nahkoda; Google Calendar menjadi sumber jadwal.

**Dibahas di Panduan Sistem:** Peta Menu · Siapa yang Bisa Membukanya · Masalah Umum.

### Management Compass

**Ruang management: omset, capaian target, dan laporan.**

Halaman khusus investor: laba rugi, riwayat dividen, management fee, agenda acara, dan promo. Investor hanya membaca.

- **Dipakai oleh:** investor, manajemen, dan admin modul investor.
- **Kunci akses:** `investor`
- **Jumlah layar:** 7

| Kelompok | Layar | Fungsi | Alamat |
|---|---|---|---|
| Kinerja | Laba Rugi | Omset, biaya, dan laba dari laporan Laba Rugi ESB. | `/investor` |
| Investasi | Dividen | Riwayat dividen yang sudah dibagikan. | `/investor/dividen` |
| Investasi | Management | Management fee, pembagian 2 slot PT. LIN, dan bagian tiap penerima. | `/investor/fee` |
| Agenda | Upcoming event | Acara terjadwal dari modul Marketing & Event. | `/investor/event` |
| Agenda | Entertainment | Jadwal MC, DJ & Band harian dari modul Event. | `/investor/hiburan` |
| Agenda | Promo | Yang sedang berjalan dan yang akan datang, dari modul BD OS. | `/investor/promo` |
| Sistem | Kelola Akses | Akses per halaman, peran tiap orang, dan komposisi management fee. | `/investor/akses` |

**Terhubung dengan modul lain:**

- Investor hanya membaca. **Upcoming event** diambil dari **Marketing** dan **Event**, **Entertainment** dari **Event**, dan **Promo** dari **Task Management**.

**Dibahas di Panduan Sistem:** Tentang Management Compass · Peran & Akses · Membaca Laba Rugi · Dividen · Management (Fee & 2 Slot) · Upcoming Event & Promo · Masalah Umum.

### Kantor Virtual

**Kantor 3D: karyawan n8n, jadwal, token AI.**

- **Kunci akses:** tidak ada (terbuka untuk admin modul mana pun)
- **Jumlah layar:** 8

| Layar | Fungsi | Alamat |
|---|---|---|
| Kantor | Kantor 3D: siapa sedang bekerja. | `/kantor` |
| Tugas | Beri tugas ke agent dan setujui hasilnya. | `/kantor/tugas` |
| Karyawan | Kelompok workflow n8n sebagai karyawan. | `/kantor/karyawan` |
| Jadwal | Jadwal berikutnya tiap workflow. | `/kantor/jadwal` |
| Aktivitas | Eksekusi terbaru. | `/kantor/aktivitas` |
| Token AI | Pemakaian token dan saldo OpenAI. | `/kantor/token` |
| Log | Panggilan n8n dan galatnya. | `/kantor/log` |
| Pengaturan | Saldo, harga model, dan kode akses. | `/kantor/pengaturan` |

**Catatan:**

- Kantor Virtual (`kantor.laksamanamuda.id`) yang ditampilkan di dalam Office: workflow n8n digambarkan sebagai tim karyawan di kantor 3D.
- Tidak memakai kunci akses sendiri: siapa pun yang menjadi admin salah satu modul boleh membukanya.

### Analytics

**Analisa Penjualan.**

Menganalisa penjualan dari berkas POS yang diunggah: menu, jam, meja, promo, void, dan pengaruh acara terhadap omset.

- **Dipakai oleh:** finance dan manajemen.
- **Kunci akses:** `analytics`
- **Jumlah layar:** 17

| Kelompok | Layar | Fungsi | Alamat |
|---|---|---|---|
| Analisa | Ringkasan | Angka pokok dari laporan POS yang diunggah. | `/analytics/ringkasan` |
| Analisa | Tren Bulanan | Total omset bulan ke bulan, dan perbandingan dua bulan. | `/analytics/tren` |
| Analisa | Hari & Jam | Omset per hari dalam seminggu, dan sebaran jamnya. | `/analytics/hari` |
| Analisa | Metode Kunjungan | Rekap kanal, cara tamu datang, dan cara mereka membayar. | `/analytics/kunjungan` |
| Analisa | Performa Meja | Omset tiap meja, kapasitasnya di denah Reservasi, dan omset per kursinya. | `/analytics/meja` |
| Analisa | Menu & Bahan Baku | Menu terlaris dan perkiraan bahan yang seharusnya keluar. | `/analytics/menu` |
| Analisa | Kategori Menu | Omset per kategori menu — termasuk EVENT, terpisah dari peringkat menu. | `/analytics/kategori` |
| Analisa | Promo & Klaim | Promo mana yang paling banyak diklaim, barang apa, dan jam berapa. | `/analytics/promo` |
| Analisa | Pengaruh Event | Omset hari berevent dibanding hari biasa. | `/analytics/event` |
| Analisa | Pengaruh Marketing | Omset hari ada acara Marketing dibanding hari biasa. | `/analytics/marketing` |
| Analisa | Performa Talent | Kontribusi omset tiap penampil, dihitung dari jam tampilnya sendiri. | `/analytics/talent` |
| Analisa | Error & Koreksi | Bill yang ditandai error — sebabnya, nilainya, dan siapa yang memegangnya. | `/analytics/error` |
| Analisa | Void & Cancel | Siapa yang membatalkan, alasannya, itemnya, nilainya, dan jamnya. | `/analytics/voidb` |
| Analisa | Laba Rugi | Omset, biaya, dan laba dari laporan Laba Rugi ESB. | `/analytics/pengeluaran` |
| Data | Unggah Laporan | Berkas Sales Recapitulation dari POS. | `/analytics/unggah` |
| Sistem | Pengaturan | Batas jam shift dan pemetaan nama menu. | `/analytics/pengaturan` |
| Sistem | Kelola Akses | Siapa boleh membuka dan mengubah halaman mana. | `/analytics/akses` |

**Terhubung dengan modul lain:**

- Bahan bakunya berkas **Sales Recapitulation** dari POS yang diunggah di **Unggah Laporan**, dan laporan Laba Rugi ESB.
- **Performa Meja** memakai kapasitas meja dari denah **Reservasi**; **Pengaruh Event** dan **Pengaruh Marketing** membandingkan hari berevent dengan hari biasa.

**Dibahas di Panduan Sistem:** Mulai dari sini: Unggah Laporan · Halaman Mana Menjawab Apa · Laba Rugi · Modal Menu Terjual vs COGS ESB · Kenapa Angka Omset Berbeda di Tiga Layar · Membaca Angkanya dengan Benar · Masalah Umum.

## Lainnya

### Panduan Sistem

**Panduan pemakaian tiap modul.**

- **Kunci akses:** `help`

**Catatan:**

- Satu bab per modul (per kunci akses): cara memakai modul langkah demi langkah, untuk kru yang memakainya.
- Bab yang tampil mengikuti akses pembacanya. Bab yang belum ditulis ditandai **Segera**.
- Saat ini ada 27 bab, termasuk satu bab umum tentang cara masuk dan membuka modul.

## Modul nonaktif

### Absensi

**Absen masuk & pulang.** Modul ini dimatikan sementara: tidak tampil di Beranda, sidebar, maupun Panduan, dan
halamannya menjawab 404. Kodenya tetap ada dan bisa dinyalakan lagi.

Absen masuk dan pulang lewat HP, dengan verifikasi lokasi dan wajah. Telat dan lembur dihitung sendiri dari jam shift.

| Layar | Fungsi | Alamat |
|---|---|---|
| Absen | Ringkasan hari ini & pintu ke aplikasi absen. | `/absensi` |
| Riwayat | Absensi, telat & lembur — dihitung ulang tiap dibuka. | `/absensi/riwayat` |
| Antrean | Pengajuan absen di luar ketentuan, untuk HR. | `/absensi/antrean` |
| Wajah | Sidik wajah yang terdaftar. | `/absensi/wajah` |
| Atur | Titik kerja & aturan absensi, untuk HR. | `/absensi/atur` |
