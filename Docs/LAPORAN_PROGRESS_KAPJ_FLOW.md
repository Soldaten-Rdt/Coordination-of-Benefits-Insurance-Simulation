# Laporan Progres Proyek — KAPJ Flow

> **Judul Proyek:** Simulasi Aplikasi Koordinasi Antar Penyelenggara Jaminan (KAPJ) Asuransi Kesehatan dalam Bentuk *Coordination of Benefit* (COB)  
> **Nama Aplikasi:** KAPJ Flow  
> **Mata Kuliah:** Kapita Selekta Rekayasa Perangkat Lunak dan Data — Universitas Gadjah Mada (2026)  
> **Kelompok:** Warung Makan Monggo  
> **Tanggal Laporan:** 25 November 2026  
> **Basis Evaluasi:** Commit `91958b6` pada branch `main` terhadap dokumen *Proposal Kapita Selekta RPL & Data*

---

## 1. Identitas Tim Pengembang

| No. | Nama Anggota | NIM | Peran | Identitas Commit Git |
| :---: | :--- | :--- | :--- | :--- |
| 1 | **Dhimas Early Oceandy** | `24/533508/PA/22584` | Frontend Developer 2 (Alur Kasus, Split Bill & Keuangan) | `Early` |
| 2 | **Rafael Mahardika Arya Dewamurti** | `24/536279/PA/22755` | UI/UX Designer | — *(Desain Figma)* |
| 3 | **Bobby Rahman Hartanto** | `24/539383/PA/22903` | Frontend Developer 1 (Fondasi, Auth, Dashboard & Pasien) | `bobbyrahmanh` |
| 4 | **Fahmi Abdillah Zain** | `24/539422/PA/22904` | Backend Developer B (Inter-Service Webhook, BPJS & Swasta) | `Fahmi Abdillah Zain` |
| 5 | **Muhammad Dhafin Alfeizar Gandhang** | `24/539735/PA/22916` | Frontend Developer 3 (Portal BPJS & Asuransi Swasta) | `Lemielll` |
| 6 | **Raditya Nathaniel Nugroho** | `24/543188/PA/23069` | Backend Developer A (Infrastruktur, DB, Core RS & E2E) | `Soldaten-Rdt` / `Soldaten` |

---

## 2. Ringkasan Eksekutif & Posisi Terhadap Jadwal Proposal

Secara keseluruhan, pengembangan sistem **KAPJ Flow** telah memasuki tahap **Presentasi Progres Pra-Laporan Akhir (Minggu 6)** sesuai **Tabel 4 (Rencana Pengerjaan Proyek)** pada proposal. Seluruh arsitektur inti (*core MVP*) pada sisi **Backend (3 layanan Go terpisah + 3 database PostgreSQL dalam Docker Compose)** maupun **Frontend (3 aplikasi web Next.js terpisah: Hospital Workspace, Simulator BPJS, dan Portal Asuransi Swasta)** telah berhasil dibangun dan digabungkan ke branch `main`.

### Posisi Terhadap Rencana 7 Minggu (Proposal Tabel 4)

| Tahapan dalam Proposal | Jadwal Rencana | Status Aktual | Keterangan |
| :--- | :--- | :---: | :--- |
| Diskusi MVP Aplikasi | Minggu 1–2 | **Selesai** | Dokumen spesifikasi & breakdown tiket backend-frontend ditetapkan. |
| Presentasi Proposal + Fiksasi Fitur | Minggu 3 | **Selesai** | Ruang lingkup MVP, 4 role pengguna, dan alur COB/Non-COB difinalkan. |
| Pengerjaan Desain UI/UX | Minggu 4 | **Selesai** | Desain antarmuka Figma lengkap tersedia (`Docs/Frontend/KAPJ Flow.png`, `KAPJ Flow (1).png`). |
| Weekly Scrum Implementasi Frontend + Backend | Minggu 4–7 | **Berjalan (~88%)** | Seluruh modul inti RS, BPJS, dan Asuransi Swasta selesai diimplementasikan; tersisa pemolesan fitur admin, penyelarasan data demo/live, dan uji penuh lintas-UI. |
| **Presentasi Progres Pra-Laporan Akhir** | **Minggu 6** | **Tahap Saat Ini** | Penyusunan laporan progres nyata berdasarkan kondisi aktual repositori. |
| Presentasi Hasil Proyek | Minggu 7 | **Mendatang** | Target penyelesaian UAT 3 portal serentak, pengukuran coverage tes, dan demo final. |

---

## 3. Perbandingan Arsitektur & Tech Stack (Proposal Bab 6.1 vs Realisasi)

Pada pelaksanaan teknis di repositori, kelompok melakukan penyesuaian arsitektur yang lebih terstruktur dan realistis tanpa menyimpang dari tujuan utama proposal:

| Komponen | Rencana di Proposal (Bab 6.1) | Realisasi Aktual di Repositori | Alasan / Catatan Teknis |
| :--- | :--- | :--- | :--- |
| **Database OLTP** | PostgreSQL / MySQL | **PostgreSQL 17** (`postgres:17-alpine`) | Dijalankan sebagai **3 database terisolasi** (`hospital_db :5432`, `bpjs_db :5433`, `insurer_db :5434`) untuk menjamin isolasi data antar-institusi. |
| **Engine Simulasi** | Open Factory Twin | **Custom Go Simulation Engine + FHIR-inspired JSON Webhooks** | Memitigasi risiko Bab 6.6 (*tim belum familiar dengan Open Factory Twin*). Kontrak payload (`ClaimBundle`, `ClaimResponseBundle`, `CommunicationMessage`) diimplementasikan langsung di Go (`pkg/contracts/fhir_dto.go`). |
| **Backend & Gateway** | Go | **Go 1.24** (`go 1.24.0`, `pgx/v5`, `golang-jwt/v5`, `golang.org/x/crypto`) | Satu binary `cmd/api/main.go` dikonfigurasi menjadi 3 layanan mandiri: `hospital-api (:8081)`, `bpjs-api (:8082)`, dan `insurer-api (:8083)` via Docker Compose. |
| **Kontrak API** | OpenAPI | **OpenAPI 3.0.3 + Swagger UI + REST Client** | Spesifikasi tersedia di `Docs/openapi/` (`hospital-api.yaml`, `bpjs-api.yaml`, `insurer-api.yaml`), disajikan melalui endpoint `/swagger/`, serta dilengkapi koleksi `.http` & Bruno di `Docs/http-client/`. |
| **Frontend** | Next.js / TypeScript | **Next.js 15 (`^15.3.3`), React 19 (`^19.1.0`), TypeScript (`^5.8.3`), Tailwind CSS v4** | Dibangun dalam 3 aplikasi web terpisah: `apps/hospital-web (:3001)`, `apps/bpjs-web (:3002)`, dan `apps/insurer-web (:3003)`. |

### Arsitektur Sistem Aktual

```mermaid
flowchart LR
    subgraph Frontend["3 Aplikasi Frontend Next.js"]
        HW["Hospital Web (:3001)"]
        BW["Simulator BPJS Web (:3002)"]
        IW["Asuransi Swasta Web (:3003)"]
    end

    subgraph Backend["3 Backend API Go (:8081–:8083)"]
        HA["hospital-api (:8081)"]
        BA["bpjs-api (:8082)"]
        IA["insurer-api (:8083)"]
    end

    subgraph Database["3 Database PostgreSQL 17"]
        HD[("hospital_db :5432")]
        BD[("bpjs_db :5433")]
        ID[("insurer_db :5434")]
    end

    HW -->|HTTP REST + JWT| HA
    BW -->|HTTP REST + JWT| BA
    IW -->|HTTP REST + JWT| IA

    HA -->|Webhook ClaimBundle| BA
    HA -->|Webhook ClaimBundle| IA
    BA -->|Webhook ClaimResponse| HA
    IA -->|Webhook ClaimResponse| HA

    HA --- HD
    BA --- BD
    IA --- ID
```

---

## 4. Evaluasi Progres Fitur Utama MVP (Pemetaan Tabel 2 & Tabel 3 Proposal)

### A. Matriks Status Fitur Utama MVP (Tabel 2 Proposal)

| No. | Fitur Utama (Proposal) | Status | Progres Backend | Progres Frontend | Catatan Realisasi |
| :---: | :--- | :---: | :---: | :---: | :--- |
| 1 | **Manajemen Pasien & Kasus** | **Selesai** | 100% | 100% | Direktori pasien, registrasi + verifikasi BPJS simulasi, profil pasien + kelola skema COB, pembuatan kasus rawat inap/jalan, dan detail kasus stepper 6 tahap. |
| 2 | **Pengelolaan Dokumen** | **Selesai** | 100% | 100% | Upload multipart PDF/JPG/PNG (`POST /api/documents/upload`), checklist dokumen wajib dinamis per penjamin (BPJS & Swasta), dan hapus berkas. |
| 3 | **Koordinasi Klaim** | **Selesai** | 100% | 100% | Dispatch subklaim ke BPJS & Swasta via webhook, halaman review di `bpjs-web` & `insurer-web` (Setujui, Revisi, Tolak), preview potongan non-cover, komunikasi klarifikasi, resubmit, dan notifikasi RS. |
| 4 | **Split Bill Calculator** | **Selesai** | 100% | 100% | Simulasi pembagian biaya persentase maupun nominal manual, mendukung mode `COB` dan `NON_COB`, tombol `Hitung` & `Terapkan`, serta rekonsiliasi pasca-keputusan penjamin. |
| 5 | **Tracking Pembayaran** | **Selesai** | 100% | 100% | Tampilan invoice kasus, pencatatan transaksi per penjamin/pasien (`BPJS`, `PRIVATE_INSURANCE`, `PATIENT`), validasi overpayment, ringkasan keuangan, dan rekonsiliasi bank. |
| 6 | **Manajemen Akun & Hak Akses** | **Parsial (~50%)** | ~60% | ~45% | Autentikasi JWT HS256 (login/logout/profil `/api/me`), preset akun demo 3 role, proteksi rute, serta toggle mode simulasi `COB`/`NON_COB` sudah berjalan. **Belum ada:** modul CRUD pengguna, pengaturan role/hak akses dinamis, dan master data penjamin untuk role *Administrator Sistem*. |

---

### B. Pemetaan Halaman Aplikasi Aktual (Tabel 3 Proposal)

#### 1. Portal Rumah Sakit — `apps/hospital-web` (`http://localhost:3001`)
Seluruh halaman berada di bawah `HospitalShell` dengan sidebar dan topbar seragam yang dilengkapi *route prefetching* dan *in-memory SWR GET cache* untuk perpindahan menu instan:
- **Login (`/login`):** Autentikasi petugas RS dengan tombol pengisian cepat akun demo (`siti.rahmawati@rs-jantung.co.id`).
- **Dashboard Operasional (`/dashboard`):** 4 kartu KPI, banner status mode simulasi COB (`v2.4 Sandbox`), tabel kasus terbaru dengan filter tab, kalkulator split-bill cepat, panel *Perlu Tindak Lanjut*, *Aktivitas Terbaru*, dan grafik *Alokasi Biaya Bulan Ini*.
- **Direktori Data Pasien (`/patients`):** 4 kartu ringkasan pasien, pencarian nama/NIK/kode pasien, filter penjamin & tab status, ekspor CSV, serta paginasi.
- **Registrasi Pasien Baru (`/patients/new`):** Form identitas pasien (NIK 16 digit), kepesertaan BPJS Primer + tombol verifikasi `VClaim API Dummy`, kepesertaan Asuransi Swasta Sekunder/Tersier, simpan draft lokal, dan simpan ke API.
- **Profil Pasien (`/patients/[id]`):** Hero identitas & status COB, modal *Ubah Data* kontak/alamat (`PATCH /api/patients/:id`), panel penjamin aktif + modal *Kelola Skema COB* (`PATCH /api/patients/:id/coverages`), riwayat kasus perawatan, linimasa aktivitas, dan ringkasan riwayat klaim.
- **Daftar Kasus (`/cases`), Buat Kasus (`/cases/new`), & Detail Kasus (`/cases/[id]`):** Pengelolaan episode rawat, item tagihan per kategori, stepper 6 tahap alur koordinasi, dokumen wajib, kalkulator split bill, dispatch/resubmit subklaim, komunikasi dua arah, invoice, dan pencatatan pembayaran.
- **Koordinasi Klaim (`/claims`):** Konsol simulasi pembagian biaya (*Split Bill Calculator*) lintas kasus aktif dan ekspor/cetak rekap biaya.
- **Pembayaran & Rekonsiliasi (`/payments`):** 4 kartu metrik keuangan, daftar status pembayaran lintas kasus, dan tab rekonsiliasi referensi bank.
- **Notifikasi (`/notifications`):** Daftar pemberitahuan keputusan/revisi dari penjamin dengan filter *Belum dibaca* dan penandaan baca (`PATCH /api/notifications/:id/read`).

#### 2. Portal Simulator BPJS — `apps/bpjs-web` (`http://localhost:3002`)
- **Login (`/login`):** Autentikasi reviewer BPJS (`triana.mayasari@bpjs-kesehatan.go.id`).
- **Dashboard Reviewer (`/dashboard`):** 5 metrik KPI, antrean subklaim prioritas beserta sisa SLA, distribusi keputusan, faskes mitra teraktif, pedoman verifikasi INA-CBG, dan log aktivitas.
- **Antrean & Detail Klaim (`/claims`, `/claims/[subclaimCode]`):** Filter kategori/status, status *Dalam Review*, checklist kepatuhan JKN 4 poin, serta aksi keputusan (`APPROVED`, `REVISION_REQUIRED`, `REJECTED`) yang langsung mengirim webhook ke Hospital Service.

#### 3. Portal Asuransi Swasta — `apps/insurer-web` (`http://localhost:3003`)
- **Login (`/login`):** Autentikasi underwriter asuransi swasta (`bambang.sudarsono@sehatsentosa.co.id`).
- **Dashboard Adjudikasi (`/dashboard`):** 5 metrik KPI, daftar pengajuan CoB sekunder terbaru, aturan polis & batas otoritas underwriter, ringkasan potongan non-cover, dan log aktivitas.
- **Antrean & Detail Klaim (`/claims`, `/claims/[subclaimCode]`):** Evaluasi batas manfaat polis & kamar, form simulasi potongan non-cover (`POST /api/claims/:code/adjudicate-preview`), dan pengiriman keputusan adjudikasi via webhook kembali ke Hospital Service.

---

## 5. Rincian Kontribusi Nyata per Anggota Tim

Berdasarkan riwayat commit Git pada repositori (20 commit sejak 21 November 2026 s/d 25 November 2026):

1. **Raditya Nathaniel Nugroho (`Soldaten-Rdt`) — Backend Dev A**
   - Inisialisasi repositori, ticketing plan (`Docs/Backend/kapj_flow_backend_engineering_ticketing_plan.md`), dan `docker-compose.yml` + `Dockerfile`.
   - Pembangunan struktur database PostgreSQL (`hospital_001.sql`, `bpjs_001.sql`, `insurer_001.sql`) beserta seeder data demo.
   - Implementasi shared packages (`pkg/contracts`, `pkg/middleware`, `pkg/httpclient`, `pkg/response`) serta modul inti RS Fase 1 & 3 (auth, config, pasien, kasus, dokumen upload, kalkulasi split bill, invoice, dan pembayaran).
   - Finalisasi & verifikasi E2E integrasi lintas-layanan (`e2e_test.go`, `swagger_test.go`).

2. **Fahmi Abdillah Zain — Backend Dev B**
   - Implementasi Subclaim Dispatcher RS (`T-201` — `subclaim_dispatch_handlers.go`).
   - Implementasi lengkap layanan `bpjs-service` (`T-202`, `T-203` — `bpjs_handlers.go`) dan `insurer-service` (`T-204`, `T-205` — `insurer_handlers.go`), termasuk mesin preview potongan non-cover dan validasi otoritas underwriter.
   - Implementasi Webhook Receiver RS, rekonsiliasi ekses otomatis, komunikasi dua arah, dan sistem notifikasi (`T-206`), serta agregator dashboard RS (`T-304`).
   - Penyusunan kontrak OpenAPI (`Docs/openapi/*.yaml`), koleksi `.http` / Bruno, serta dokumentasi `implementasi-backend-dev-b.md` dan `FRONTEND_HANDOFF.md`.

3. **Rafael Mahardika Arya Dewamurti — UI/UX Designer**
   - Perancangan menyeluruh antarmuka sistem pada Figma (`Docs/Frontend/KAPJ Flow.png`, `KAPJ Flow (1).png`) yang mencakup seluruh layar Hospital Workspace, Simulator BPJS, dan Portal Asuransi Swasta.

4. **Bobby Rahman Hartanto (`bobbyrahmanh`) — Frontend Dev 1**
   - Setup proyek `apps/hospital-web`, token desain (`globals.css`), sistem komponen UI (`Button`, `Modal`, `ToastProvider`), API client & token auth guard (`lib/api/`, `lib/auth/`).
   - Implementasi halaman Login (`/login`), Dashboard Operasional (`/dashboard`), Direktori Pasien (`/patients`), Registrasi Pasien Baru (`/patients/new`), dan Profil Pasien (`/patients/[id]`).
   - Penyelesaian konflik merge layout, penyatuan sidebar/topbar agar seragam di seluruh halaman, serta penambahan mekanisme *SWR cache* & *route prefetching* untuk navigasi menu tanpa jeda.

5. **Dhimas Early Oceandy (`Early`) — Frontend Dev 2**
   - Penyusunan dokumen pembagian kerja frontend (`Docs/Frontend/KAPJ_Flow_Frontend_Task_Breakdown.md`).
   - Implementasi penuh alur siklus kasus pada `hospital-web`: daftar & pembuatan kasus (`/cases`, `/cases/new`), detail kasus dengan stepper 6 tahap (`/cases/[id]`), manajemen dokumen klaim, Split Bill Calculator, halaman Koordinasi Klaim (`/claims`), invoice & pencatatan pembayaran (`/payments`), serta notifikasi (`/notifications`).

6. **Muhammad Dhafin Alfeizar Gandhang (`Lemielll`) — Frontend Dev 3**
   - Setup dan implementasi penuh dua aplikasi portal penjamin: `apps/bpjs-web` (`:3002`) dan `apps/insurer-web` (`:3003`), mencakup autentikasi, dashboard KPI, antrean klaim dengan filter SLA, detail pemeriksaan medis/polis, simulasi potongan non-cover, hingga pengiriman keputusan ke Hospital Service.

---

## 6. Status Pengujian & Indikator Keberhasilan (Proposal Bab 6.3–6.5)

### A. Status Pengujian Saat Ini

| Jenis Pengujian | Cakupan di Repositori | Status Verifikasi Terkini |
| :--- | :--- | :--- |
| **Unit Testing (Backend)** | `internal/server/splitbill_test.go`, `internal/server/adjudication_test.go`, `internal/server/swagger_test.go` | File test tersedia untuk logika perhitungan split bill, adjudikasi potongan non-cover, dan kelengkapan spec OpenAPI. *(Belum dijalankan ulang pada audit sesi ini karena binary `go` tidak tersedia di PATH shell lingkungan saat audit).* |
| **Integration & E2E Testing (Backend)** | `internal/server/e2e_test.go` (`TestE2ECoBRevisionAndNonCoB`) | Tersedia dan menguji skenario lengkap: CoB 2 penjamin sampai lunas, validasi dokumen wajib hilang, permintaan revisi + resubmit, serta alur Non-CoB (BPJS tunggal). |
| **Static Check & Build Frontend (`hospital-web`)** | `tsc --noEmit`, `next lint`, `next build` | **Lulus (0 error / 0 warning)** pada commit `91958b6`. |
| **Static Check & Build Frontend (`bpjs-web` & `insurer-web`)** | `tsc --noEmit`, `eslint .`, `next build` | **Belum dijalankan** pada audit sesi ini. |
| **System / UAT Lintas 3 Portal di Browser** | Simulasi interaktif UI `:3001` ↔ `:3002` ↔ `:3003` terhadap Docker Compose | **Perlu dieksekusi** secara menyeluruh menjelang presentasi akhir. |

### B. Evaluasi Terhadap Indikator Keberhasilan (Bab 6.5 Proposal)

- **Indikator 1 (*Acceptable* — 7 skenario pengujian utama terpenuhi):** Logika pembagian biaya, form asuransi, komunikasi antar-layanan via webhook, alur pembayaran, pembentukan invoice, pelacakan riwayat DB, serta pipeline COB & Non-COB **sudah diimplementasikan secara fungsional** dan tercakup pada test E2E backend.
- **Indikator 2 & 3 (*Almost Complete* ≥ 70% / *Complete* 100% coverage):** Pengukuran kuantitatif *code coverage* formal pada Go (`go test -cover ./...`) maupun pengujian otomatis/UI pada sisi frontend **belum diukur dan didokumentasikan**.

---

## 7. Kesenjangan (*Gap*) & Rencana Tindak Lanjut Menuju Presentasi Final (Minggu 7)

Agar sistem siap dipresentasikan pada **Minggu 7**, berikut daftar kesenjangan yang teridentifikasi beserta langkah tindak lanjutnya:

1. **Uji End-to-End Lintas 3 UI Secara Live:**
   - Menjalankan Docker Compose (`:8081`, `:8082`, `:8083`) bersama ketiga frontend (`:3001`, `:3002`, `:3003`) dan memverifikasi skenario CoB penuh, revisi berkas, serta Non-CoB langsung dari browser.
   - Menjalankan `typecheck`, `lint`, dan `build` pada `apps/bpjs-web` dan `apps/insurer-web`.
2. **Penyelarasan Data Mock/Referensi vs Data Live Database:**
   - Memastikan halaman Dashboard & Data Pasien pada `apps/hospital-web` memprioritaskan data aktual dari database PostgreSQL saat pengguna sudah login (bukan tertahan tampilan referensi statis ketika data berubah akibat transaksi demo).
3. **Keputusan Lingkup Role Administrator Sistem (Fitur MVP No. 6):**
   - Menentukan apakah cakupan MVP cukup dengan konfigurasi mode simulasi COB/Non-COB + preset akun yang sudah ada, atau perlu menambahkan halaman manajemen pengguna/konfigurasi sederhana serta mengaktifkan menu *Pengaturan Akun* dan *Bantuan* di sidebar.
4. **Pengukuran Coverage & Bukti Pengujian:**
   - Menjalankan `go test -cover ./...`, `go vet ./...`, dan `TestE2ECoBRevisionAndNonCoB`, lalu menyimpan tangkapan layar hasil pengujian sebagai lampiran Laporan Akhir.
5. **Pembaruan Dokumentasi & Kemudahan Deployment:**
   - Memperbarui `README.md` di root repositori (yang saat ini masih menyatakan *"Frontend Next.js belum tersedia di repository ini"*) agar mencerminkan keberadaan `apps/hospital-web`, `apps/bpjs-web`, dan `apps/insurer-web` lengkap dengan panduan menjalankannya.

---

## 8. Lampiran: Riwayat Milestone Commit Terbaru (`main`)

| Tanggal | Commit | Kontributor | Ringkasan Milestone |
| :---: | :---: | :--- | :--- |
| 21 Nov 2026 | `088cdd7` | `Soldaten` | Inisialisasi repositori proyek. |
| 22 Nov 2026 | `f2c6019` | `Soldaten-Rdt` | Dokumentasi awal dan ticketing plan backend. |
| 22 Nov 2026 | `d623bc3` | `Soldaten-Rdt` | Implementasi backend Fase 0–3 Dev A (DB, migrasi, seeder, core Hospital API). |
| 24 Nov 2026 | `febb9c7` | `Fahmi Abdillah Zain` | Implementasi Dev B (Dispatcher, BPJS API, Insurer API, Webhook, Dashboard RS, OpenAPI). |
| 24 Nov 2026 | `358806d`–`f656d90` | `bobbyrahmanh` | Fondasi `hospital-web`, halaman Login, dan Dashboard Operasional RS. |
| 24 Nov 2026 | `f348000`–`b74fcd3` | `Lemielll` | Pembangunan & re-design UI portal `bpjs-web` dan `insurer-web`. |
| 24 Nov 2026 | `41b44b6`–`591fe0b` | `Early` | Implementasi manajemen kasus, dokumen, split bill, klaim, invoice, dan pembayaran. |
| 24 Nov 2026 | `4b924d4` | `Soldaten-Rdt` | Finalisasi integrasi backend Fase 4 (`e2e_test.go`, OpenAPI, REST Client). |
| 25 Nov 2026 | `be1c8a3`–`7ee09da` | `bobbyrahmanh` | Merge `frontend-3` ke `main` dan pembaruan daftar tim di `README.md`. |
| 25 Nov 2026 | `b82a434` | `bobbyrahmanh` | Implementasi halaman Direktori Data Pasien (`/patients`). |
| 25 Nov 2026 | `a1d54e5`–`641b509` | `Early` | Penambahan dokumentasi breakdown frontend dan re-design UI kasus, klaim, & pembayaran. |
| 25 Nov 2026 | `a938140`–`9f5339c` | `bobbyrahmanh` | Implementasi Form Tambah Pasien (`/patients/new`), Profil Pasien (`/patients/[id]`), dan resolusi konflik merge. |
| 25 Nov 2026 | `91958b6` | `bobbyrahmanh` | Penyatuan sidebar Dashboard di seluruh halaman & optimasi navigasi menu instan. |
