-- =============================================
-- Lab Asset Management System - Database Schema
-- Idempotent: aman dijalankan berulang kali
-- =============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================
-- ENUM TYPES
-- =============================================
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('admin', 'kepala_lab', 'laboran', 'peminjam');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE asset_condition AS ENUM ('baik', 'rusak_ringan', 'rusak_berat', 'hilang', 'dihapuskan');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE loan_status AS ENUM ('diajukan', 'disetujui', 'ditolak', 'dibatalkan', 'dipinjam', 'dikembalikan', 'terlambat');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Untuk database lama yang belum memiliki status 'dibatalkan'
ALTER TYPE loan_status ADD VALUE IF NOT EXISTS 'dibatalkan';

DO $$ BEGIN
  CREATE TYPE damage_severity AS ENUM ('ringan', 'sedang', 'berat');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE maintenance_type AS ENUM ('preventive', 'corrective');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE maintenance_status AS ENUM ('dijadwalkan', 'dalam_proses', 'selesai', 'dibatalkan');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- =============================================
-- TABLES
-- =============================================

-- Users
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role user_role NOT NULL DEFAULT 'peminjam',
    phone VARCHAR(20),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Untuk database lama yang belum memiliki kolom is_active
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;

-- Categories (Klasifikasi Barang)
CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Locations (Lokasi Aset)
CREATE TABLE IF NOT EXISTS locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL UNIQUE,
    building VARCHAR(100),
    floor VARCHAR(20),
    description TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Relasi user ke lokasi lab. Dipakai untuk membatasi data kepala lab & laboran
-- agar hanya melihat aset dan aktivitas di lab yang menjadi tanggung jawabnya.
ALTER TABLE users ADD COLUMN IF NOT EXISTS location_id UUID REFERENCES locations(id) ON DELETE SET NULL;

-- Assets (Aset Utama)
CREATE TABLE IF NOT EXISTS assets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(200) NOT NULL,
    category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    location_id UUID REFERENCES locations(id) ON DELETE SET NULL,
    brand VARCHAR(100),
    model VARCHAR(100),
    serial_number VARCHAR(100),
    specifications TEXT,
    acquisition_date DATE,
    acquisition_cost DECIMAL(15,2) DEFAULT 0,
    residual_value DECIMAL(15,2) DEFAULT 0,
    useful_life_years INT DEFAULT 5,
    condition asset_condition DEFAULT 'baik',
    qr_token VARCHAR(100) UNIQUE NOT NULL,
    is_available BOOLEAN DEFAULT TRUE,
    notes TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Loans (Peminjaman)
CREATE TABLE IF NOT EXISTS loans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_id UUID REFERENCES assets(id) ON DELETE CASCADE NOT NULL,
    borrower_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    approved_by UUID REFERENCES users(id) ON DELETE SET NULL,
    status loan_status DEFAULT 'diajukan',
    loan_date DATE,
    expected_return_date DATE,
    actual_return_date DATE,
    purpose TEXT,
    notes TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Damages (Kerusakan)
CREATE TABLE IF NOT EXISTS damages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_id UUID REFERENCES assets(id) ON DELETE CASCADE NOT NULL,
    reported_by UUID REFERENCES users(id) ON DELETE SET NULL,
    severity damage_severity NOT NULL,
    description TEXT NOT NULL,
    reported_date DATE DEFAULT CURRENT_DATE,
    repair_cost DECIMAL(15,2),
    is_resolved BOOLEAN DEFAULT FALSE,
    resolved_date DATE,
    resolution_notes TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Maintenance (Pemeliharaan)
CREATE TABLE IF NOT EXISTS maintenances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_id UUID REFERENCES assets(id) ON DELETE CASCADE NOT NULL,
    assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
    type maintenance_type NOT NULL,
    status maintenance_status DEFAULT 'dijadwalkan',
    scheduled_date DATE NOT NULL,
    completed_date DATE,
    description TEXT,
    cost DECIMAL(15,2),
    notes TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Asset Location History (Riwayat Perpindahan Lokasi)
CREATE TABLE IF NOT EXISTS asset_location_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_id UUID REFERENCES assets(id) ON DELETE CASCADE NOT NULL,
    from_location_id UUID REFERENCES locations(id) ON DELETE SET NULL,
    to_location_id UUID REFERENCES locations(id) ON DELETE SET NULL,
    moved_by UUID REFERENCES users(id) ON DELETE SET NULL,
    moved_at TIMESTAMP DEFAULT NOW(),
    reason TEXT
);

-- Audit Log (Riwayat Aktivitas)
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(50) NOT NULL,
    entity VARCHAR(50) NOT NULL,
    entity_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);

-- =============================================
-- INDEXES
-- =============================================
CREATE INDEX IF NOT EXISTS idx_assets_category ON assets(category_id);
CREATE INDEX IF NOT EXISTS idx_assets_location ON assets(location_id);
CREATE INDEX IF NOT EXISTS idx_assets_condition ON assets(condition);
CREATE INDEX IF NOT EXISTS idx_assets_qr_token ON assets(qr_token);
CREATE INDEX IF NOT EXISTS idx_loans_asset ON loans(asset_id);
CREATE INDEX IF NOT EXISTS idx_loans_borrower ON loans(borrower_id);
CREATE INDEX IF NOT EXISTS idx_loans_status ON loans(status);
CREATE INDEX IF NOT EXISTS idx_damages_asset ON damages(asset_id);
CREATE INDEX IF NOT EXISTS idx_maintenances_asset ON maintenances(asset_id);
CREATE INDEX IF NOT EXISTS idx_maintenances_status ON maintenances(status);
CREATE INDEX IF NOT EXISTS idx_location_history_asset ON asset_location_history(asset_id);
CREATE INDEX IF NOT EXISTS idx_users_location ON users(location_id);
