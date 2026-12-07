-- =============================================
-- Seed Data - Lab Asset Management System
-- Idempotent: aman dijalankan berulang kali
-- =============================================

-- Password semua akun demo: password123
-- Hash bcrypt (sudah diverifikasi): $2a$10$Y0WDqZN0ssmF2ubM9fCpf.QXLWjZy4zunB1joVCZ.z3E3q3wKe91u

INSERT INTO users (name, email, password_hash, role, phone) VALUES
('Admin Sistem', 'admin@lab.ac.id', '$2a$10$Y0WDqZN0ssmF2ubM9fCpf.QXLWjZy4zunB1joVCZ.z3E3q3wKe91u', 'admin', '081200000001'),
('Dr. Budi Santoso', 'budi@lab.ac.id', '$2a$10$Y0WDqZN0ssmF2ubM9fCpf.QXLWjZy4zunB1joVCZ.z3E3q3wKe91u', 'kepala_lab', '081200000002'),
('Andi Pratama', 'andi@lab.ac.id', '$2a$10$Y0WDqZN0ssmF2ubM9fCpf.QXLWjZy4zunB1joVCZ.z3E3q3wKe91u', 'laboran', '081200000003'),
('Siti Nurhaliza', 'siti@lab.ac.id', '$2a$10$Y0WDqZN0ssmF2ubM9fCpf.QXLWjZy4zunB1joVCZ.z3E3q3wKe91u', 'peminjam', '081200000004'),
('Rizky Maulana', 'rizky@lab.ac.id', '$2a$10$Y0WDqZN0ssmF2ubM9fCpf.QXLWjZy4zunB1joVCZ.z3E3q3wKe91u', 'peminjam', '081200000005'),
('Dewi Lestari', 'dewi@lab.ac.id', '$2a$10$Y0WDqZN0ssmF2ubM9fCpf.QXLWjZy4zunB1joVCZ.z3E3q3wKe91u', 'laboran', '081200000006'),
('Fajar Nugroho', 'fajar@lab.ac.id', '$2a$10$Y0WDqZN0ssmF2ubM9fCpf.QXLWjZy4zunB1joVCZ.z3E3q3wKe91u', 'peminjam', '081200000007'),
('Nur Aisyah', 'nur@lab.ac.id', '$2a$10$Y0WDqZN0ssmF2ubM9fCpf.QXLWjZy4zunB1joVCZ.z3E3q3wKe91u', 'peminjam', '081200000008'),
('Agus Setiawan', 'agus@lab.ac.id', '$2a$10$Y0WDqZN0ssmF2ubM9fCpf.QXLWjZy4zunB1joVCZ.z3E3q3wKe91u', 'kepala_lab', '081200000009')
ON CONFLICT (email) DO NOTHING;

-- User nonaktif (contoh data soft-delete)
INSERT INTO users (name, email, password_hash, role, phone, is_active) VALUES
('Eko Prasetyo', 'eko@lab.ac.id', '$2a$10$Y0WDqZN0ssmF2ubM9fCpf.QXLWjZy4zunB1joVCZ.z3E3q3wKe91u', 'peminjam', '081200000010', FALSE)
ON CONFLICT (email) DO NOTHING;

-- Pastikan password akun demo selalu benar, termasuk untuk database yang sudah pernah di-seed
-- dengan hash lama yang rusak.
UPDATE users
SET password_hash = '$2a$10$Y0WDqZN0ssmF2ubM9fCpf.QXLWjZy4zunB1joVCZ.z3E3q3wKe91u',
    updated_at = NOW()
WHERE email IN (
  'admin@lab.ac.id', 'budi@lab.ac.id', 'andi@lab.ac.id', 'siti@lab.ac.id',
  'rizky@lab.ac.id', 'dewi@lab.ac.id', 'fajar@lab.ac.id', 'nur@lab.ac.id',
  'agus@lab.ac.id', 'eko@lab.ac.id'
);

INSERT INTO categories (name, description) VALUES
('Elektronik', 'Perangkat elektronik seperti komputer, monitor, printer'),
('Jaringan', 'Peralatan jaringan seperti router, switch, kabel'),
('Alat Praktikum', 'Peralatan untuk kegiatan praktikum'),
('Furnitur', 'Meja, kursi, lemari laboratorium'),
('Proyektor & Display', 'Proyektor, layar proyektor, TV'),
('Audio Visual', 'Kamera, mikrofon, speaker, dan perangkat multimedia'),
('Perkakas & Tools', 'Toolset, solder, tang, obeng, dan perkakas tangan')
ON CONFLICT (name) DO NOTHING;

INSERT INTO locations (name, building, floor, description) VALUES
('Lab Rekayasa Perangkat Lunak', 'Gedung Teknik', 'Lantai 2', 'Laboratorium RPL kapasitas 40 mahasiswa'),
('Lab Jaringan Komputer', 'Gedung Teknik', 'Lantai 3', 'Laboratorium jaringan dengan rack server'),
('Lab Basis Data', 'Gedung Teknik', 'Lantai 2', 'Laboratorium basis data dan data warehouse'),
('Gudang Peralatan', 'Gedung Teknik', 'Lantai 1', 'Tempat penyimpanan peralatan cadangan'),
('Ruang Server', 'Gedung Teknik', 'Lantai 1', 'Ruang server utama jurusan'),
('Lab Multimedia', 'Gedung Teknik', 'Lantai 3', 'Laboratorium multimedia dan desain'),
('Ruang Dosen', 'Gedung Teknik', 'Lantai 2', 'Ruang kerja dosen jurusan')
ON CONFLICT (name) DO NOTHING;

INSERT INTO assets (asset_code, name, category_id, location_id, brand, model, serial_number, specifications, acquisition_date, acquisition_cost, residual_value, useful_life_years, condition, qr_token) VALUES
('AST-ELK-001', 'Komputer Desktop Lab RPL #1',
  (SELECT id FROM categories WHERE name = 'Elektronik'),
  (SELECT id FROM locations WHERE name = 'Lab Rekayasa Perangkat Lunak'),
  'Dell', 'OptiPlex 7090', 'DL-7090-001', 'Intel i7-11700, RAM 16GB, SSD 512GB',
  '2023-01-15', 15000000, 1500000, 5, 'baik', 'QR-AST-ELK-001'),

('AST-ELK-002', 'Komputer Desktop Lab RPL #2',
  (SELECT id FROM categories WHERE name = 'Elektronik'),
  (SELECT id FROM locations WHERE name = 'Lab Rekayasa Perangkat Lunak'),
  'Dell', 'OptiPlex 7090', 'DL-7090-002', 'Intel i7-11700, RAM 16GB, SSD 512GB',
  '2023-01-15', 15000000, 1500000, 5, 'baik', 'QR-AST-ELK-002'),

('AST-ELK-003', 'Monitor LED 24 inch',
  (SELECT id FROM categories WHERE name = 'Elektronik'),
  (SELECT id FROM locations WHERE name = 'Lab Rekayasa Perangkat Lunak'),
  'LG', '24MK430H', 'LG-24MK-003', 'IPS Panel, 1920x1080, 75Hz',
  '2023-03-20', 2500000, 250000, 5, 'baik', 'QR-AST-ELK-003'),

('AST-JRG-001', 'Router Cisco 2901',
  (SELECT id FROM categories WHERE name = 'Jaringan'),
  (SELECT id FROM locations WHERE name = 'Lab Jaringan Komputer'),
  'Cisco', '2901', 'CSC-2901-001', '2 GE ports, 256MB DRAM',
  '2022-06-10', 25000000, 2500000, 7, 'baik', 'QR-AST-JRG-001'),

('AST-JRG-002', 'Switch Managed 24-Port',
  (SELECT id FROM categories WHERE name = 'Jaringan'),
  (SELECT id FROM locations WHERE name = 'Lab Jaringan Komputer'),
  'Cisco', 'Catalyst 2960', 'CSC-2960-001', '24 port 10/100/1000, managed',
  '2022-06-10', 18000000, 1800000, 7, 'rusak_ringan', 'QR-AST-JRG-002'),

('AST-PRY-001', 'Proyektor Lab RPL',
  (SELECT id FROM categories WHERE name = 'Proyektor & Display'),
  (SELECT id FROM locations WHERE name = 'Lab Rekayasa Perangkat Lunak'),
  'Epson', 'EB-X51', 'EPS-X51-001', '3800 lumens, XGA, HDMI',
  '2023-07-01', 8000000, 500000, 5, 'baik', 'QR-AST-PRY-001'),

('AST-PRT-001', 'Multimeter Digital',
  (SELECT id FROM categories WHERE name = 'Alat Praktikum'),
  (SELECT id FROM locations WHERE name = 'Gudang Peralatan'),
  'Fluke', '117', 'FLK-117-001', 'True RMS, AutoVolt',
  '2021-09-01', 5000000, 500000, 8, 'baik', 'QR-AST-PRT-001'),

('AST-FRN-001', 'Meja Komputer Lab RPL',
  (SELECT id FROM categories WHERE name = 'Furnitur'),
  (SELECT id FROM locations WHERE name = 'Lab Rekayasa Perangkat Lunak'),
  'Olympic', 'MJ-120', NULL, 'Meja komputer 120x60cm dengan rak keyboard',
  '2022-01-10', 1500000, 150000, 10, 'baik', 'QR-AST-FRN-001'),

-- ===== Data dummy tambahan =====
('AST-ELK-004', 'Laptop Lenovo ThinkPad T14',
  (SELECT id FROM categories WHERE name = 'Elektronik'),
  (SELECT id FROM locations WHERE name = 'Lab Rekayasa Perangkat Lunak'),
  'Lenovo', 'ThinkPad T14 Gen 3', 'LNV-T14-004', 'Intel i5-1240P, RAM 16GB, SSD 512GB',
  '2023-09-12', 18500000, 1850000, 5, 'baik', 'QR-AST-ELK-004'),

('AST-ELK-005', 'Printer HP LaserJet Pro',
  (SELECT id FROM categories WHERE name = 'Elektronik'),
  (SELECT id FROM locations WHERE name = 'Ruang Dosen'),
  'HP', 'LaserJet Pro M404dn', 'HP-M404-005', 'Monochrome laser, duplex, LAN',
  '2022-11-05', 6200000, 620000, 5, 'baik', 'QR-AST-ELK-005'),

('AST-ELK-006', 'Komputer Desktop Lab RPL #3',
  (SELECT id FROM categories WHERE name = 'Elektronik'),
  (SELECT id FROM locations WHERE name = 'Lab Rekayasa Perangkat Lunak'),
  'HP', 'ProDesk 400 G7', 'HP-400-006', 'Intel i5-10500, RAM 8GB, SSD 256GB',
  '2022-04-18', 11000000, 1100000, 5, 'rusak_ringan', 'QR-AST-ELK-006'),

('AST-ELK-007', 'Monitor LED 27 inch',
  (SELECT id FROM categories WHERE name = 'Elektronik'),
  (SELECT id FROM locations WHERE name = 'Lab Multimedia'),
  'Samsung', 'LS27R350', 'SM-27R-007', 'IPS Panel, 1920x1080, 75Hz',
  '2023-05-22', 3200000, 320000, 5, 'baik', 'QR-AST-ELK-007'),

('AST-ELK-008', 'Server Dell PowerEdge R450',
  (SELECT id FROM categories WHERE name = 'Elektronik'),
  (SELECT id FROM locations WHERE name = 'Ruang Server'),
  'Dell', 'PowerEdge R450', 'DL-R450-008', 'Xeon Silver 4310, RAM 64GB, SSD 2TB',
  '2023-02-08', 85000000, 8500000, 7, 'baik', 'QR-AST-ELK-008'),

('AST-ELK-009', 'Keyboard Mekanik Lab',
  (SELECT id FROM categories WHERE name = 'Elektronik'),
  (SELECT id FROM locations WHERE name = 'Gudang Peralatan'),
  'Keychron', 'K2', 'KC-K2-009', '75%, hot-swap, wired',
  '2021-03-14', 1200000, 0, 4, 'dihapuskan', 'QR-AST-ELK-009'),

('AST-JRG-003', 'Access Point Ubiquiti UniFi',
  (SELECT id FROM categories WHERE name = 'Jaringan'),
  (SELECT id FROM locations WHERE name = 'Lab Jaringan Komputer'),
  'Ubiquiti', 'U6-LR', 'UB-U6LR-003', 'WiFi 6, dual-band, PoE',
  '2023-08-30', 2800000, 280000, 5, 'baik', 'QR-AST-JRG-003'),

('AST-JRG-004', 'Kabel UTP Cat6 (Roll 305m)',
  (SELECT id FROM categories WHERE name = 'Jaringan'),
  (SELECT id FROM locations WHERE name = 'Gudang Peralatan'),
  'Belden', 'Cat6 305m', NULL, 'Kabel UTP Cat6, roll 305 meter',
  '2023-01-20', 2100000, 210000, 5, 'baik', 'QR-AST-JRG-004'),

('AST-JRG-005', 'Router Mikrotik RB4011',
  (SELECT id FROM categories WHERE name = 'Jaringan'),
  (SELECT id FROM locations WHERE name = 'Lab Jaringan Komputer'),
  'Mikrotik', 'RB4011iGS+', 'MT-4011-005', '10x Gigabit, SFP+, RouterOS',
  '2022-09-15', 4200000, 420000, 6, 'baik', 'QR-AST-JRG-005'),

('AST-PRY-002', 'Proyektor Lab Multimedia',
  (SELECT id FROM categories WHERE name = 'Proyektor & Display'),
  (SELECT id FROM locations WHERE name = 'Lab Multimedia'),
  'Epson', 'EB-X06', 'EPS-X06-002', '3600 lumens, XGA, HDMI',
  '2021-10-11', 7500000, 350000, 5, 'rusak_berat', 'QR-AST-PRY-002'),

('AST-PRY-003', 'TV LED 55 inch',
  (SELECT id FROM categories WHERE name = 'Proyektor & Display'),
  (SELECT id FROM locations WHERE name = 'Lab Multimedia'),
  'LG', '55UR640S', 'LG-55UR-003', '4K UHD, 55 inch, commercial display',
  '2023-11-02', 9800000, 980000, 6, 'baik', 'QR-AST-PRY-003'),

('AST-PRT-002', 'Oscilloscope Digital',
  (SELECT id FROM categories WHERE name = 'Alat Praktikum'),
  (SELECT id FROM locations WHERE name = 'Lab Jaringan Komputer'),
  'Rigol', 'DS1054Z', 'RG-1054-002', '4 channel, 50MHz, 1GSa/s',
  '2022-02-17', 9500000, 950000, 8, 'baik', 'QR-AST-PRT-002'),

('AST-PRT-003', 'Power Supply DC Adjustable',
  (SELECT id FROM categories WHERE name = 'Alat Praktikum'),
  (SELECT id FROM locations WHERE name = 'Gudang Peralatan'),
  'Keysight', 'E36102B', 'KS-3610-003', '0-6V/5A, 1 channel',
  '2021-12-09', 7800000, 780000, 8, 'baik', 'QR-AST-PRT-003'),

('AST-PRT-004', 'Soldering Station',
  (SELECT id FROM categories WHERE name = 'Perkakas & Tools'),
  (SELECT id FROM locations WHERE name = 'Lab Jaringan Komputer'),
  'Hakko', 'FX-888D', 'HK-888-004', 'Digital temperature control, 70W',
  '2020-07-25', 1900000, 190000, 6, 'rusak_ringan', 'QR-AST-PRT-004'),

('AST-FRN-002', 'Kursi Lab Ergonomis',
  (SELECT id FROM categories WHERE name = 'Furnitur'),
  (SELECT id FROM locations WHERE name = 'Lab Rekayasa Perangkat Lunak'),
  'Savello', 'Ergo Pro', NULL, 'Kursi kerja dengan sandaran mesh',
  '2022-08-19', 1350000, 135000, 10, 'baik', 'QR-AST-FRN-002'),

('AST-FRN-003', 'Lemari Arsip Besi',
  (SELECT id FROM categories WHERE name = 'Furnitur'),
  (SELECT id FROM locations WHERE name = 'Ruang Dosen'),
  'Lion', 'LA-4D', NULL, 'Lemari arsip 4 pintu, kunci',
  '2021-05-06', 2400000, 240000, 10, 'baik', 'QR-AST-FRN-003'),

('AST-AV-001', 'Kamera DSLR Canon',
  (SELECT id FROM categories WHERE name = 'Audio Visual'),
  (SELECT id FROM locations WHERE name = 'Lab Multimedia'),
  'Canon', 'EOS 90D', 'CN-90D-001', '32.5MP APS-C, kit lens 18-135mm',
  '2023-04-03', 16500000, 1650000, 5, 'baik', 'QR-AST-AV-001'),

('AST-AV-002', 'Mikrofon Condenser',
  (SELECT id FROM categories WHERE name = 'Audio Visual'),
  (SELECT id FROM locations WHERE name = 'Lab Multimedia'),
  'Audio-Technica', 'AT2020', 'AT-2020-002', 'Cardioid condenser, XLR',
  '2022-12-12', 1700000, 170000, 5, 'baik', 'QR-AST-AV-002')
ON CONFLICT (asset_code) DO NOTHING;

-- =============================================
-- Sample Loans
-- =============================================
INSERT INTO loans (asset_id, borrower_id, approved_by, status, loan_date, expected_return_date, actual_return_date, purpose)
SELECT (SELECT id FROM assets WHERE asset_code = 'AST-PRT-001'),
       (SELECT id FROM users WHERE email = 'siti@lab.ac.id'),
       (SELECT id FROM users WHERE email = 'budi@lab.ac.id'),
       'dikembalikan', '2024-09-01', '2024-09-15', '2024-09-14', 'Praktikum Elektronika Dasar'
WHERE NOT EXISTS (
  SELECT 1 FROM loans l
  JOIN assets a ON a.id = l.asset_id
  WHERE a.asset_code = 'AST-PRT-001' AND l.purpose = 'Praktikum Elektronika Dasar'
);

INSERT INTO loans (asset_id, borrower_id, approved_by, status, loan_date, expected_return_date, actual_return_date, purpose)
SELECT (SELECT id FROM assets WHERE asset_code = 'AST-PRY-001'),
       (SELECT id FROM users WHERE email = 'rizky@lab.ac.id'),
       NULL,
       'diajukan', CURRENT_DATE, CURRENT_DATE + 2, NULL, 'Presentasi tugas akhir'
WHERE NOT EXISTS (
  SELECT 1 FROM loans l
  JOIN assets a ON a.id = l.asset_id
  WHERE a.asset_code = 'AST-PRY-001' AND l.purpose = 'Presentasi tugas akhir'
);

-- Disetujui, belum diserahkan
INSERT INTO loans (asset_id, borrower_id, approved_by, status, loan_date, expected_return_date, actual_return_date, purpose)
SELECT (SELECT id FROM assets WHERE asset_code = 'AST-ELK-004'),
       (SELECT id FROM users WHERE email = 'siti@lab.ac.id'),
       (SELECT id FROM users WHERE email = 'budi@lab.ac.id'),
       'disetujui', CURRENT_DATE, CURRENT_DATE + 3, NULL, 'Pengerjaan proyek mata kuliah RPL'
WHERE NOT EXISTS (
  SELECT 1 FROM loans l
  JOIN assets a ON a.id = l.asset_id
  WHERE a.asset_code = 'AST-ELK-004' AND l.purpose = 'Pengerjaan proyek mata kuliah RPL'
);

-- Sedang dipinjam dan TERLAMBAT
INSERT INTO loans (asset_id, borrower_id, approved_by, status, loan_date, expected_return_date, actual_return_date, purpose)
SELECT (SELECT id FROM assets WHERE asset_code = 'AST-ELK-007'),
       (SELECT id FROM users WHERE email = 'rizky@lab.ac.id'),
       (SELECT id FROM users WHERE email = 'budi@lab.ac.id'),
       'dipinjam', CURRENT_DATE - 10, CURRENT_DATE - 3, NULL, 'Desain poster kegiatan seminar'
WHERE NOT EXISTS (
  SELECT 1 FROM loans l
  JOIN assets a ON a.id = l.asset_id
  WHERE a.asset_code = 'AST-ELK-007' AND l.purpose = 'Desain poster kegiatan seminar'
);

-- Sedang dipinjam, masih dalam tenggat
INSERT INTO loans (asset_id, borrower_id, approved_by, status, loan_date, expected_return_date, actual_return_date, purpose)
SELECT (SELECT id FROM assets WHERE asset_code = 'AST-ELK-005'),
       (SELECT id FROM users WHERE email = 'nur@lab.ac.id'),
       (SELECT id FROM users WHERE email = 'andi@lab.ac.id'),
       'dipinjam', CURRENT_DATE - 1, CURRENT_DATE + 6, NULL, 'Cetak laporan penelitian dosen'
WHERE NOT EXISTS (
  SELECT 1 FROM loans l
  JOIN assets a ON a.id = l.asset_id
  WHERE a.asset_code = 'AST-ELK-005' AND l.purpose = 'Cetak laporan penelitian dosen'
);

-- Sudah dikembalikan
INSERT INTO loans (asset_id, borrower_id, approved_by, status, loan_date, expected_return_date, actual_return_date, purpose)
SELECT (SELECT id FROM assets WHERE asset_code = 'AST-JRG-004'),
       (SELECT id FROM users WHERE email = 'fajar@lab.ac.id'),
       (SELECT id FROM users WHERE email = 'andi@lab.ac.id'),
       'dikembalikan', CURRENT_DATE - 20, CURRENT_DATE - 15, CURRENT_DATE - 16, 'Instalasi kabel lab komputer'
WHERE NOT EXISTS (
  SELECT 1 FROM loans l
  JOIN assets a ON a.id = l.asset_id
  WHERE a.asset_code = 'AST-JRG-004' AND l.purpose = 'Instalasi kabel lab komputer'
);

-- Ditolak
INSERT INTO loans (asset_id, borrower_id, approved_by, status, loan_date, expected_return_date, actual_return_date, purpose)
SELECT (SELECT id FROM assets WHERE asset_code = 'AST-ELK-008'),
       (SELECT id FROM users WHERE email = 'rizky@lab.ac.id'),
       (SELECT id FROM users WHERE email = 'budi@lab.ac.id'),
       'ditolak', CURRENT_DATE - 8, CURRENT_DATE - 1, NULL, 'Uji coba konfigurasi server'
WHERE NOT EXISTS (
  SELECT 1 FROM loans l
  JOIN assets a ON a.id = l.asset_id
  WHERE a.asset_code = 'AST-ELK-008' AND l.purpose = 'Uji coba konfigurasi server'
);

-- Dibatalkan
INSERT INTO loans (asset_id, borrower_id, approved_by, status, loan_date, expected_return_date, actual_return_date, purpose)
SELECT (SELECT id FROM assets WHERE asset_code = 'AST-FRN-002'),
       (SELECT id FROM users WHERE email = 'nur@lab.ac.id'),
       NULL,
       'dibatalkan', CURRENT_DATE - 4, CURRENT_DATE + 3, NULL, 'Kegiatan rapat organisasi'
WHERE NOT EXISTS (
  SELECT 1 FROM loans l
  JOIN assets a ON a.id = l.asset_id
  WHERE a.asset_code = 'AST-FRN-002' AND l.purpose = 'Kegiatan rapat organisasi'
);

-- =============================================
-- Sample Damages
-- =============================================
INSERT INTO damages (asset_id, reported_by, severity, description, reported_date, is_resolved, resolved_date, resolution_notes, repair_cost)
SELECT (SELECT id FROM assets WHERE asset_code = 'AST-JRG-002'),
       (SELECT id FROM users WHERE email = 'andi@lab.ac.id'),
       'ringan', 'Port 23 dan 24 tidak terdeteksi device', '2024-08-15', FALSE, NULL, NULL, NULL
WHERE NOT EXISTS (
  SELECT 1 FROM damages d
  JOIN assets a ON a.id = d.asset_id
  WHERE a.asset_code = 'AST-JRG-002' AND d.description = 'Port 23 dan 24 tidak terdeteksi device'
);

INSERT INTO damages (asset_id, reported_by, severity, description, reported_date, is_resolved, resolved_date, resolution_notes, repair_cost)
SELECT (SELECT id FROM assets WHERE asset_code = 'AST-ELK-006'),
       (SELECT id FROM users WHERE email = 'siti@lab.ac.id'),
       'ringan', 'Kipas CPU berisik dan suhu tinggi', CURRENT_DATE - 25, TRUE, CURRENT_DATE - 20,
       'Kipas dibersihkan dan thermal paste diganti', 150000
WHERE NOT EXISTS (
  SELECT 1 FROM damages d
  JOIN assets a ON a.id = d.asset_id
  WHERE a.asset_code = 'AST-ELK-006' AND d.description = 'Kipas CPU berisik dan suhu tinggi'
);

INSERT INTO damages (asset_id, reported_by, severity, description, reported_date, is_resolved, resolved_date, resolution_notes, repair_cost)
SELECT (SELECT id FROM assets WHERE asset_code = 'AST-PRY-002'),
       (SELECT id FROM users WHERE email = 'fajar@lab.ac.id'),
       'berat', 'Lampu proyektor mati dan muncul garis di layar', CURRENT_DATE - 6, FALSE, NULL, NULL, NULL
WHERE NOT EXISTS (
  SELECT 1 FROM damages d
  JOIN assets a ON a.id = d.asset_id
  WHERE a.asset_code = 'AST-PRY-002' AND d.description = 'Lampu proyektor mati dan muncul garis di layar'
);

INSERT INTO damages (asset_id, reported_by, severity, description, reported_date, is_resolved, resolved_date, resolution_notes, repair_cost)
SELECT (SELECT id FROM assets WHERE asset_code = 'AST-PRT-004'),
       (SELECT id FROM users WHERE email = 'andi@lab.ac.id'),
       'sedang', 'Suhu solder tidak stabil', CURRENT_DATE - 12, TRUE, CURRENT_DATE - 9,
       'Heater element diganti', 350000
WHERE NOT EXISTS (
  SELECT 1 FROM damages d
  JOIN assets a ON a.id = d.asset_id
  WHERE a.asset_code = 'AST-PRT-004' AND d.description = 'Suhu solder tidak stabil'
);

-- =============================================
-- Sample Maintenances
-- =============================================
INSERT INTO maintenances (asset_id, assigned_to, type, status, scheduled_date, completed_date, description, cost, notes)
SELECT (SELECT id FROM assets WHERE asset_code = 'AST-ELK-001'),
       (SELECT id FROM users WHERE email = 'andi@lab.ac.id'),
       'preventive', 'selesai', '2024-06-01', '2024-06-01', 'Pembersihan dan update OS', 0, 'Selesai sesuai jadwal'
WHERE NOT EXISTS (
  SELECT 1 FROM maintenances m
  JOIN assets a ON a.id = m.asset_id
  WHERE a.asset_code = 'AST-ELK-001' AND m.description = 'Pembersihan dan update OS'
);

INSERT INTO maintenances (asset_id, assigned_to, type, status, scheduled_date, completed_date, description, cost, notes)
SELECT (SELECT id FROM assets WHERE asset_code = 'AST-JRG-002'),
       (SELECT id FROM users WHERE email = 'andi@lab.ac.id'),
       'corrective', 'dijadwalkan', CURRENT_DATE + 5, NULL, 'Perbaikan port 23-24 switch', NULL, 'Menunggu spare part'
WHERE NOT EXISTS (
  SELECT 1 FROM maintenances m
  JOIN assets a ON a.id = m.asset_id
  WHERE a.asset_code = 'AST-JRG-002' AND m.description = 'Perbaikan port 23-24 switch'
);

INSERT INTO maintenances (asset_id, assigned_to, type, status, scheduled_date, completed_date, description, cost, notes)
SELECT (SELECT id FROM assets WHERE asset_code = 'AST-ELK-002'),
       (SELECT id FROM users WHERE email = 'dewi@lab.ac.id'),
       'preventive', 'selesai', CURRENT_DATE - 30, CURRENT_DATE - 30, 'Pembersihan debu dan pengecekan RAM', 0, 'Kondisi normal'
WHERE NOT EXISTS (
  SELECT 1 FROM maintenances m
  JOIN assets a ON a.id = m.asset_id
  WHERE a.asset_code = 'AST-ELK-002' AND m.description = 'Pembersihan debu dan pengecekan RAM'
);

INSERT INTO maintenances (asset_id, assigned_to, type, status, scheduled_date, completed_date, description, cost, notes)
SELECT (SELECT id FROM assets WHERE asset_code = 'AST-ELK-006'),
       (SELECT id FROM users WHERE email = 'andi@lab.ac.id'),
       'corrective', 'dalam_proses', CURRENT_DATE - 2, NULL, 'Penggantian thermal paste dan kipas CPU', 150000, 'Sedang dikerjakan'
WHERE NOT EXISTS (
  SELECT 1 FROM maintenances m
  JOIN assets a ON a.id = m.asset_id
  WHERE a.asset_code = 'AST-ELK-006' AND m.description = 'Penggantian thermal paste dan kipas CPU'
);

INSERT INTO maintenances (asset_id, assigned_to, type, status, scheduled_date, completed_date, description, cost, notes)
SELECT (SELECT id FROM assets WHERE asset_code = 'AST-ELK-008'),
       (SELECT id FROM users WHERE email = 'dewi@lab.ac.id'),
       'preventive', 'dijadwalkan', CURRENT_DATE + 10, NULL, 'Pengecekan RAID dan firmware server', NULL, 'Dijadwalkan di luar jam kerja'
WHERE NOT EXISTS (
  SELECT 1 FROM maintenances m
  JOIN assets a ON a.id = m.asset_id
  WHERE a.asset_code = 'AST-ELK-008' AND m.description = 'Pengecekan RAID dan firmware server'
);

INSERT INTO maintenances (asset_id, assigned_to, type, status, scheduled_date, completed_date, description, cost, notes)
SELECT (SELECT id FROM assets WHERE asset_code = 'AST-PRT-003'),
       (SELECT id FROM users WHERE email = 'andi@lab.ac.id'),
       'preventive', 'dibatalkan', CURRENT_DATE - 5, NULL, 'Kalibrasi power supply', NULL, 'Dibatalkan karena lab sedang digunakan'
WHERE NOT EXISTS (
  SELECT 1 FROM maintenances m
  JOIN assets a ON a.id = m.asset_id
  WHERE a.asset_code = 'AST-PRT-003' AND m.description = 'Kalibrasi power supply'
);

-- =============================================
-- Sample Asset Location History
-- =============================================
INSERT INTO asset_location_history (asset_id, from_location_id, to_location_id, moved_by, moved_at, reason)
SELECT (SELECT id FROM assets WHERE asset_code = 'AST-ELK-001'),
       (SELECT id FROM locations WHERE name = 'Gudang Peralatan'),
       (SELECT id FROM locations WHERE name = 'Lab Rekayasa Perangkat Lunak'),
       (SELECT id FROM users WHERE email = 'andi@lab.ac.id'),
       NOW() - INTERVAL '60 days',
       'Pemasangan unit baru di Lab RPL'
WHERE NOT EXISTS (
  SELECT 1 FROM asset_location_history h
  JOIN assets a ON a.id = h.asset_id
  WHERE a.asset_code = 'AST-ELK-001' AND h.reason = 'Pemasangan unit baru di Lab RPL'
);

INSERT INTO asset_location_history (asset_id, from_location_id, to_location_id, moved_by, moved_at, reason)
SELECT (SELECT id FROM assets WHERE asset_code = 'AST-PRT-002'),
       (SELECT id FROM locations WHERE name = 'Gudang Peralatan'),
       (SELECT id FROM locations WHERE name = 'Lab Jaringan Komputer'),
       (SELECT id FROM users WHERE email = 'dewi@lab.ac.id'),
       NOW() - INTERVAL '30 days',
       'Digunakan untuk praktikum jaringan'
WHERE NOT EXISTS (
  SELECT 1 FROM asset_location_history h
  JOIN assets a ON a.id = h.asset_id
  WHERE a.asset_code = 'AST-PRT-002' AND h.reason = 'Digunakan untuk praktikum jaringan'
);

INSERT INTO asset_location_history (asset_id, from_location_id, to_location_id, moved_by, moved_at, reason)
SELECT (SELECT id FROM assets WHERE asset_code = 'AST-PRY-003'),
       (SELECT id FROM locations WHERE name = 'Ruang Dosen'),
       (SELECT id FROM locations WHERE name = 'Lab Multimedia'),
       (SELECT id FROM users WHERE email = 'andi@lab.ac.id'),
       NOW() - INTERVAL '14 days',
       'Pemasangan TV untuk presentasi di Lab Multimedia'
WHERE NOT EXISTS (
  SELECT 1 FROM asset_location_history h
  JOIN assets a ON a.id = h.asset_id
  WHERE a.asset_code = 'AST-PRY-003' AND h.reason = 'Pemasangan TV untuk presentasi di Lab Multimedia'
);

-- =============================================
-- Sample Audit Logs
-- =============================================
INSERT INTO audit_logs (user_id, action, entity, entity_id, old_values, new_values, created_at)
SELECT (SELECT id FROM users WHERE email = 'admin@lab.ac.id'),
       'create', 'asset',
       (SELECT id FROM assets WHERE asset_code = 'AST-ELK-004'),
       NULL,
       '{"name":"Laptop Lenovo ThinkPad T14","condition":"baik"}'::jsonb,
       NOW() - INTERVAL '45 days'
WHERE NOT EXISTS (
  SELECT 1 FROM audit_logs al
  WHERE al.action = 'create' AND al.entity = 'asset'
    AND al.entity_id = (SELECT id FROM assets WHERE asset_code = 'AST-ELK-004')
);

INSERT INTO audit_logs (user_id, action, entity, entity_id, old_values, new_values, created_at)
SELECT (SELECT id FROM users WHERE email = 'budi@lab.ac.id'),
       'approve', 'loan',
       (SELECT id FROM loans WHERE purpose = 'Pengerjaan proyek mata kuliah RPL' LIMIT 1),
       NULL,
       '{"status":"disetujui"}'::jsonb,
       NOW() - INTERVAL '2 days'
WHERE NOT EXISTS (
  SELECT 1 FROM audit_logs al
  WHERE al.action = 'approve' AND al.entity = 'loan'
    AND al.entity_id = (SELECT id FROM loans WHERE purpose = 'Pengerjaan proyek mata kuliah RPL' LIMIT 1)
);

INSERT INTO audit_logs (user_id, action, entity, entity_id, old_values, new_values, created_at)
SELECT (SELECT id FROM users WHERE email = 'andi@lab.ac.id'),
       'maintain_update', 'maintenance',
       (SELECT id FROM maintenances WHERE description = 'Penggantian thermal paste dan kipas CPU' LIMIT 1),
       '{"status":"dijadwalkan"}'::jsonb,
       '{"status":"dalam_proses"}'::jsonb,
       NOW() - INTERVAL '1 day'
WHERE NOT EXISTS (
  SELECT 1 FROM audit_logs al
  WHERE al.action = 'maintain_update' AND al.entity = 'maintenance'
    AND al.entity_id = (SELECT id FROM maintenances WHERE description = 'Penggantian thermal paste dan kipas CPU' LIMIT 1)
);

-- =============================================
-- Sinkronisasi ketersediaan aset dengan kondisi & peminjaman aktif
-- =============================================
UPDATE assets
SET is_available = FALSE
WHERE condition IN ('rusak_berat', 'hilang', 'dihapuskan')
   OR id IN (SELECT asset_id FROM loans WHERE status = 'dipinjam');
