# 🚀 Halaman Landing Page (`/landing`)

Dokumentasi untuk halaman profil dan konversi utama **Firefly Laptop Store & Reality Lab** pada route publik `/landing`.

---

## 📌 Informasi Umum

- **Route**: `/landing` (Publik, tanpa login)
- **File Sumber**: [`src/pages/Landing.jsx`](../../src/pages/Landing.jsx)
- **Aset Visual HD**:
  - `public/images/hero-banner.png` (16:9 — 1344×756)
  - `public/images/feature-1.png` (4:3 — 1152×864)
  - `public/images/feature-2.png` (4:3 — 1152×864)

---

## 🎨 Sistem Desain & Tipografi

- **Palet Warna**: Obsidian Lab Dark (`bg-slate-950`, kartu glassmorphism `bg-slate-900/80 border-slate-800`), aksen CTA utama Cyan (`cyan-500` / `cyan-400`), indikator verifikasi Emerald (`emerald-400`), dan aksen Firefly hangat Amber (`amber-400`).
- **Tipografi**:
  - Display / Heading: `Space Grotesk` (`font-display`)
  - Body / UI: `Inter` (`font-sans`)
  - Metrik, Harga & Kode QC: `JetBrains Mono` (`font-mono`)

---

## 🧩 Struktur Bagian Halaman

1. **Sticky Glassmorphic Navbar**: Navigasi anchor (`Layanan Lab`, `Standar QC`, `Testimoni`), tombol akses langsung ke Katalog (`/`), tombol CTA WhatsApp, serta drawer mobile ramah layar sentuh.
2. **Hero Section**: Badge status stok live dari Supabase, headline utama, tombol aksi ganda, trust markers, dan visual `hero-banner.png` dengan telemetry strip.
3. **Bento Grid Layanan & Fitur (`#layanan`)**:
   - Kartu besar Diagnostik 24-Titik dengan switcher protokol interaktif (`Thermal & Stress`, `NVMe & Memori`, `Baterai & Port`) dan visual `feature-1.png`.
   - Kartu Kurasi Siap Pakai dengan visual `feature-2.png`.
   - 3 kartu layanan pendukung: Transparansi Fisik & Baterai, Upgrade RAM & NVMe Presisi, serta Garansi & Dukungan Teknisi.
4. **Alur Pembelian 3 Langkah (`#alur`)**: Ringkasan proses konsultasi hingga pengiriman bergaransi.
5. **Statistik Kepercayaan & Testimoni (`#testimoni`)**: 4 metrik utama, 3 testimoni segmen audiens (mahasiswa, kreator, teknisi), dan banner CTA akhir.
6. **Footer Minimalis & Responsif**: Informasi toko dinamis dari tabel `settings` Supabase, tautan navigasi, dan akses `/admin/login`.

---

## 🔗 Integrasi Supabase

- Mengambil konfigurasi toko (`whatsapp`, `shop_name`, `shop_tagline`) dari tabel `settings` secara read-only.
- Mengambil jumlah stok dan harga terendah (`harga`) dari tabel `laptops` untuk menampilkan indikator stok aktif dan harga mulai di Hero Section (dengan fallback otomatis jika belum ada data).
