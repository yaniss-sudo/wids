# AXEN WiFi (`wids-oversee`)

Sistem monitoring keamanan jaringan Wi-Fi (WIDS/CSI) dan manajemen voucher multi-role berbasis **Next.js (App Router)**, **Supabase**, dan node **ESP32**.

- **Portal Pembeli (Client):** `/` (tanpa login)
- **Login Multi-Role:** `/login`

---

## Arsitektur & Teknologi

- **Frontend & Backend API:** Next.js 16 (App Router, Turbopack), TypeScript, Tailwind CSS
- **Database:** Supabase (PostgreSQL) dengan akses server-side via `service_role`
- **Hardware / Sensor Node:** ESP32 (mengirim data WIDS, CSI, dan metrik kecepatan jaringan melalui HTTP ke `API_BASE`)

---

## Fitur Berdasarkan Role

### 1. Client (Pembeli) — `/`
- Melihat daftar paket Wi-Fi aktif dari `GET /api/packages`
- Memilih paket dan membuat pesanan voucher langsung tanpa login (`POST /api/orders`)

### 2. Master Admin (`master_admin`) — `/admin`
- **Monitoring Serangan & Kecepatan Jaringan per Node** (`GET /api/admin/monitoring`):
  - WIDS: `deauth_pps`, `beacon_pps`, `probe_pps`, `rogue_ap_count`, `rogue_bssid`, `attacker_mac`
  - Jaringan: `upload_kbps`, `gateway_rtt`, `packet_loss`, `pps`
  - Riwayat insiden keamanan (`security_logs`)
- **Manajemen Node & Denah Koordinat** (`GET/POST /api/admin/nodes`, `PATCH /api/admin/nodes/:id`):
  - Tambah node, atur lokasi & koordinat denah (`floor_plan_x`, `floor_plan_y`), dan rotasi token (`api_token` + `token_hash` SHA-256)
- **Kelola Akun** (`GET/POST /api/admin/users`): membuat akun untuk `shop_admin`, `mitra`, dll.
- **Generate Voucher Langsung** (`POST /api/admin/vouchers/generate`)

### 3. Admin Pengelola (`shop_admin`) — `/admin/toko`
- **Kelola Paket Voucher** (`GET/POST /api/packages`): tambah paket dengan nama, durasi (menit), harga, dan status aktif
- **Konfirmasi Pembayaran Mitra** (`GET /api/mitra/payments`, `PATCH /api/admin/payments/:id`): cek bukti transfer dan ubah status (`confirmed` / `rejected`)
- **Pantau Request Voucher Mitra** (`GET /api/mitra/requests`)

### 4. Mitra (`mitra`) — `/mitra`
- **Request Voucher** (`GET/POST /api/mitra/requests`)
- **Keuangan & Pembayaran ke Pengelola** (`GET/POST /api/mitra/payments`): melihat ringkasan (`total_confirmed`, `total_pending`) dan mengirim pembayaran beserta `proof_url`

---

## Akun Default (Testing)

| Role | Email | Password | Dashboard |
| :--- | :--- | :--- | :--- |
| Master Admin AXEN (`master_admin`) | `master@axen.local` | `master123` | `/admin` |
| Admin Toko (`shop_admin`) | `toko@axen.local` | `toko123` | `/admin/toko` |
| Mitra (`mitra`) | `mitra@axen.local` | `mitra123` | `/mitra` |

*(Ganti seluruh password default sebelum digunakan di lingkungan produksi sebenarnya.)*

---

## Daftar Tabel Database (Supabase)

- `users` — akun pengguna & role
- `nodes` — daftar node ESP32 (`location`, `floor_plan_x`, `floor_plan_y`, `api_token`, `token_hash`)
- `wifi_waves` — telemetri real-time kecepatan jaringan, CSI, dan metrik serangan dari ESP32
- `security_logs` — log insiden serangan
- `packages` — paket voucher (`name`, `duration_minutes`, `price`, `is_active`, `created_by`)
- `vouchers` — kode voucher dan status (`unused`, `available`, `active`, `used`, `expired`, `revoked`)
- `voucher_requests` — permintaan voucher dari mitra
- `mitra_payments` — pembayaran mitra beserta `proof_url` dan status verifikasi

---

## Ringkasan Endpoint API

| Method | Endpoint | Akses | Keterangan |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/monitoring` | `master_admin` | Metrik kecepatan, serangan per node, & log insiden |
| `GET`, `POST` | `/api/admin/nodes` | `master_admin` | List & tambah node (otomatis generate `api_token` & `token_hash`) |
| `PATCH` | `/api/admin/nodes/:id` | `master_admin` | Edit koordinat denah / lokasi / rotasi token |
| `GET`, `POST` | `/api/admin/users` | `master_admin` | List & buat akun pengguna |
| `POST` | `/api/admin/vouchers/generate` | `master_admin` | Generate voucher massal |
| `GET` | `/api/packages` | Publik | Daftar paket voucher |
| `POST` | `/api/packages` | `shop_admin`, `master_admin` | Tambah paket voucher baru |
| `GET`, `POST` | `/api/mitra/requests` | `mitra`, `shop_admin`, `master_admin` | List / buat request voucher |
| `GET`, `POST` | `/api/mitra/payments` | `mitra`, `shop_admin`, `master_admin` | Ringkasan keuangan & kirim bukti bayar |
| `PATCH` | `/api/admin/payments/:id` | `shop_admin`, `master_admin` | Konfirmasi (`confirmed`) atau tolak (`rejected`) pembayaran |

---

## Konfigurasi ESP32

Sesuaikan kedua konstanta berikut di firmware ESP32 dengan alamat server produksi dan token node di tabel `nodes`:

```cpp
const char* API_BASE   = "https://<domain-server-anda>/api";
const char* NODE_TOKEN = "<token_node_dari_dashboard_atau_supabase>";
```

---

## Menjalankan Secara Lokal

```bash
# Install dependencies
npm install

# Jalankan mode development
npm run dev

# Build produksi lokal (cek TypeScript & Next.js)
npm run build
```

---

## Tim Pengembang

- **Yanissullah** — Backend, Database (Supabase), Integrasi ESP32 & Deployment
- **Hidayatussalikin** — UI/UX & Integrasi Frontend