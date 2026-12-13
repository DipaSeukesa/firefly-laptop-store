# 📚 Dokumentasi Sistem Firefly Laptop Store

Selamat datang di repositori dokumentasi resmi **Firefly Laptop Store & Reality Lab System**. Dokumen ini merangkum seluruh arsitektur halaman, komponen, struktur database Supabase, dan alur kerja aplikasi.

---

## 🗂️ Daftar Indeks Dokumentasi Per Halaman

Setiap halaman di aplikasi didokumentasikan secara rinci pada folder [`docs/pages/`](./pages/):

| No | File Dokumentasi | Halaman (Route) | File Sumber | Deskripsi Utama |
|---|---|---|---|---|
| 01 | [01-home.md](./pages/01-home.md) | `/` (Hub) & `/toko` / `/lapak` | [`src/pages/Home.jsx`](../src/pages/Home.jsx) & [`src/pages/Toko.jsx`](../src/pages/Toko.jsx) | `/` sebagai Command Hub (widget Keuangan & Total Aset); `/toko` & `/lapak` untuk etalase laptop. |
| 02 | [02-admin-login.md](./pages/02-admin-login.md) | `/admin/login` | [`src/pages/AdminLogin.jsx`](../src/pages/AdminLogin.jsx) | Autentikasi aman Admin menggunakan Supabase Auth (Email & Password). |
| 03 | [03-admin-dashboard.md](./pages/03-admin-dashboard.md) | `/admin/dashboard` | [`src/pages/AdminDashboard.jsx`](../src/pages/AdminDashboard.jsx) | Manajemen CRUD produk laptop dagangan, konfigurasi toko, dan galeri foto. |
| 04 | [04-finance.md](./pages/04-finance.md) | `/finance` | [`src/pages/Finance.jsx`](../src/pages/Finance.jsx) | Pembukuan kas, multi-dompet + atur saldo awal, modal, fee transfer, dan arsip transaksi. |
| 05 | [05-assets.md](./pages/06-assets.md) | `/assets` | [`src/pages/Assets.jsx`](../src/pages/Assets.jsx) | Gudang aset fisik, Reality Map 6 zona (RK1-3, MJ1-3), & sinkronisasi nilai aset ke Keuangan. |
| 06 | Projects | `/projects` | [`src/pages/Projects.jsx`](../src/pages/Projects.jsx) | Daftar project, checklist langkah kerja, & pengecekan alat otomatis ke Gudang Aset. |
| 07 | [10-landing.md](./pages/10-landing.md) | `/landing` (Profile) | [`src/pages/Landing.jsx`](../src/pages/Landing.jsx) | Halaman profil Firefly Laptop Store & Reality Lab dengan Bento Grid dan aset HD. |

---

## 🤖 Petunjuk untuk AI / Pengembang

Untuk agen AI atau developer yang ingin memodifikasi atau menambah fitur baru, wajib membaca panduan standar di:
👉 **[AGENTS.md](../AGENTS.md)** (atau [agen.md](../agen.md))

Panduan tersebut memuat aturan arsitektur, konvensi penamaan kode, keamanan lingkungan (`.env`), serta pedoman UI/UX.

---

## 🛠️ Ringkasan Teknologi

- **Frontend Core**: React 18 (Vite 5), React Router DOM v6
- **Styling**: Tailwind CSS v3, Glassmorphism Dark Mode
- **Icons**: Lucide React
- **Backend & Database**: Supabase (PostgreSQL, Supabase Auth, Supabase Realtime Channels)
- **Eksport Gambar**: html2canvas
