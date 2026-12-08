# Laporan Pengujian (Test Report)
## Sistem Manajemen Inventaris dan Aset Laboratorium

| Item | Keterangan |
|------|------------|
| Nama Proyek | Rancang Bangun Sistem Manajemen Inventaris dan Pemeliharaan Aset Laboratorium Berbasis Web |
| Mata Kuliah | Project Based Software Engineering — Sisfo Unhas 2026 |
| Kelompok | Kelompok 3 |
| Tanggal Eksekusi | 8 Desember 2026 |
| Versi Aplikasi | Commit `a54d56c` (aplikasi) + commit test & dokumen sesudahnya |
| Dokumen Acuan | `docs/test-case.md` |
| Status Akhir | **LULUS (16/16)** |

---

## 1. Ringkasan Eksekutif

| Metrik | Nilai |
|--------|-------|
| Total test case otomatis | 16 |
| Lulus (Pass) | **16** |
| Gagal (Fail) | 0 |
| Dilewati (Skip) | 0 |
| Total durasi eksekusi | ± 318 ms |
| Build produksi | **Berhasil** (`npm run build`) |

Seluruh test case otomatis pada `docs/test-case.md` berhasil dieksekusi dan lulus.
Pengujian dijalankan pada database yang sudah di-seed sehingga seluruh skenario
memiliki data pendukung. Test yang mengubah data berjalan dalam transaksi dan
di-`ROLLBACK`, sehingga data demo tetap utuh.

---

## 2. Lingkungan Eksekusi

| Komponen | Nilai |
|----------|-------|
| Sistem operasi | Windows |
| Runtime | Node.js 24 |
| Framework | Next.js 15.5.29 |
| Database | PostgreSQL |
| Perintah uji | `npm test` |
| File uji | `scripts/smoke-test.js` |
| Jumlah halaman build | 21 route |

---

## 3. Hasil Eksekusi Test Case

| ID | Nama Test Case | Hasil | Durasi (ms) | Keterangan |
|----|----------------|-------|-------------|------------|
| TC-01 | Kolom `users.location_id` tersedia | ✅ Pass | 84.32 | Skema valid |
| TC-02 | `rejectLoan` parameter benar | ✅ Pass | 12.43 | `rowCount = 1`, `approved_by` terisi |
| TC-03 | Insert audit log | ✅ Pass | 2.81 | `id` dikembalikan |
| TC-04 | Integritas ketersediaan aset | ✅ Pass | 6.75 | 0 anomali |
| TC-05 | Semua status peminjaman terwakili | ✅ Pass | 1.09 | 6 status lengkap |
| TC-06 | Siklus peminjaman lengkap | ✅ Pass | 11.59 | Berakhir `dikembalikan` |
| TC-07 | Tolak hanya status `diajukan` | ✅ Pass | 1.97 | `rowCount = 0` untuk `disetujui` |
| TC-08 | Scan QR token valid | ✅ Pass | 1.74 | Aset sesuai token |
| TC-09 | Scan QR token tidak dikenal | ✅ Pass | 0.73 | 0 baris |
| TC-10 | Laporan kerusakan berat | ✅ Pass | 5.89 | Kondisi aset = `rusak_berat` |
| TC-11 | Penyelesaian kerusakan | ✅ Pass | 4.64 | `resolved_date` terisi, aset `baik` |
| TC-12a | Kombinasi tipe × status pemeliharaan | ✅ Pass | 4.33 | 8 kombinasi lengkap |
| TC-12b | Pemeliharaan selesai | ✅ Pass | 2.92 | `completed_date` terisi |
| TC-13 | Proteksi hapus aset | ✅ Pass | 3.02 | Aset beriwayat terdeteksi |
| TC-14 | Scoping lokasi lab | ✅ Pass | 2.85 | Tidak ada kebocoran data |
| TC-15 | Proteksi route middleware | ✅ Pass | 0.57 | 2 route terlindungi |

---

## 4. Rekapitulasi per Modul

| Modul | Jumlah TC | Pass | Fail | Catatan |
|-------|-----------|------|------|---------|
| Database / Skema | 1 | 1 | 0 | `users.location_id` |
| Peminjaman (Loans) | 4 | 4 | 0 | Termasuk bug fix `rejectLoan` |
| Audit Log | 1 | 1 | 0 | `auditLog` dapat menulis |
| Aset (Assets) | 2 | 2 | 0 | Ketersediaan & proteksi hapus |
| Scan QR | 2 | 2 | 0 | Token valid & tidak valid |
| Kerusakan (Damages) | 2 | 2 | 0 | Lapor & selesaikan |
| Pemeliharaan (Maintenance) | 2 | 2 | 0 | Tipe × status |
| User & Scoping | 1 | 1 | 0 | Isolasi per lab |
| Middleware | 1 | 1 | 0 | Proteksi route |
| **Total** | **16** | **16** | **0** | |

---

## 5. Bug yang Ditemukan dan Diperbaiki

| Kode | Bug | Dampak | Perbaikan | Verifikasi |
|------|-----|--------|-----------|------------|
| B1 | `rejectLoan` memakai `$1` & `$2` tetapi hanya mengirim 1 parameter | Penolakan peminjaman error saat runtime | Kirim `[session.user.id, id]` + transaksi `FOR UPDATE` | TC-02, TC-07 |
| B2 | `auditLog()` tidak pernah dipanggil | Halaman Audit Log kosong | Panggil `auditLog` di semua aksi CRUD & transisi status | TC-03 |
| B3 | `matcher` middleware tidak memuat `/audit-logs` & `/api/assets` | Route dapat diakses tanpa login | Tambahkan kedua route ke `matcher` | TC-15 |
| B5 | `createLoan` tanpa transaksi | Risiko race condition peminjaman ganda | Bungkus `BEGIN`/`COMMIT` + `FOR UPDATE` | TC-06 |

Seluruh perbaikan sudah masuk ke commit `a54d56c` dan build produksi berhasil.

---

## 6. Bukti Eksekusi

### 6.1 Output `npm test`

```
✔ TC-01 skema: kolom users.location_id tersedia (84.3218ms)
✔ TC-02 rejectLoan: query menolak pengajuan dengan parameter yang benar (12.4301ms)
✔ TC-03 audit log: insert memakai kolom yang dipakai lib/audit.js (2.805ms)
✔ TC-04 integritas: tidak ada aset dengan ketersediaan yang salah (6.746ms)
✔ TC-05 seed: semua status peminjaman terwakili (1.087ms)
✔ TC-06 siklus peminjaman: diajukan -> disetujui -> dipinjam -> dikembalikan (11.5921ms)
✔ TC-07 penolakan hanya berlaku untuk status diajukan (1.9651ms)
✔ TC-08 scan QR: token valid mengembalikan aset yang benar (1.744ms)
✔ TC-09 scan QR: token tidak dikenal mengembalikan 0 baris (0.7268ms)
✔ TC-10 laporan kerusakan berat mengubah kondisi aset (5.8935ms)
✔ TC-11 penyelesaian kerusakan mengisi tanggal & memulihkan aset (4.6395ms)
✔ TC-12a seed: semua kombinasi tipe x status pemeliharaan terwakili (4.331ms)
✔ TC-12b pemeliharaan selesai mengisi completed_date (2.9223ms)
✔ TC-13 aset dengan riwayat tidak boleh dihapus (guard query) (3.0164ms)
✔ TC-14 kepala lab & laboran hanya melihat aset di labnya (2.8536ms)
✔ TC-15 middleware melindungi /audit-logs dan /api/assets (0.5702ms)

ℹ tests 16
ℹ pass 16
ℹ fail 0
ℹ duration_ms 318.0009
```

### 6.2 Output `npm run build`

```
✓ Compiled successfully in 7.7s
✓ Generating static pages (21/21)
Route (app) ... 21 route
ƒ Middleware 63.1 kB
```

---

## 7. Kesimpulan

1. Seluruh **16 test case otomatis lulus** tanpa kegagalan.
2. Empat bug utama (B1, B2, B3, B5) sudah diperbaiki dan diverifikasi oleh test.
3. Aplikasi berhasil di-build untuk produksi tanpa error.
4. Delapan fitur utama proyek tercakup oleh test case (lihat pemetaan di `docs/test-case.md`).
5. Aplikasi siap digunakan untuk demo dan penilaian proyek.

---

## 8. Rekomendasi

1. Menjalankan **skenario uji manual (M-01 s/d M-10)** pada `docs/test-case.md` saat demo UI dan melampirkan screenshot sebagai bukti tambahan.
2. Menambahkan test otorisasi level server action (mis. peminjam tidak bisa approve) dengan mocking session NextAuth.
3. Menambahkan test end-to-end (Playwright) untuk alur login → scan → pinjam → kembalikan.
4. Menjadikan `npm test` bagian dari CI (GitHub Actions) agar regresi terdeteksi otomatis.

---

*Laporan ini dihasilkan dari eksekusi nyata `npm test` dan `npm run build` pada commit `a54d56c` (aplikasi) beserta commit test & dokumen sesudahnya.*
