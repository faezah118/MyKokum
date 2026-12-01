-- ============================================================
-- SKRIP STRUKTUR JADUAL SUPABASE UNTUK MYKOKUM+ SMK MADAI 2026
-- Buka Supabase Dashboard -> SQL Editor -> Tampal skrip ini & klik RUN
-- ============================================================

-- 1. Jadual Unit Kokurikulum (41 Unit)
CREATE TABLE IF NOT EXISTS units (
  id TEXT PRIMARY KEY,
  nama TEXT NOT NULL,
  kategori TEXT NOT NULL,
  guru_penyelaras TEXT,
  bilangan_ahli INTEGER DEFAULT 0,
  hari_perjumpaan TEXT DEFAULT 'Rabu',
  masa_perjumpaan TEXT DEFAULT '2.00 - 4.00 Petang',
  tempat_biasa TEXT DEFAULT 'Kawasan Sekolah',
  kod_unit TEXT,
  warna_tema TEXT DEFAULT 'blue',
  sasaran_perjumpaan INTEGER DEFAULT 12,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Jadual Senarai Murid Unit
CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY,
  unit_id TEXT NOT NULL,
  nama_murid TEXT NOT NULL,
  no_kp TEXT,
  tingkatan_kelas TEXT,
  jantina TEXT,
  jawatan TEXT,
  tarikh_didaftar TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Jadual Rekod Aktiviti Kokurikulum & OPR
CREATE TABLE IF NOT EXISTS records (
  id TEXT PRIMARY KEY,
  unit_id TEXT NOT NULL,
  nama_unit TEXT NOT NULL,
  kategori_unit TEXT,
  tajuk_aktiviti TEXT NOT NULL,
  jenis_rekod TEXT NOT NULL,
  peringkat TEXT DEFAULT 'Sekolah',
  tarikh TEXT NOT NULL,
  masa_mula TEXT,
  masa_tamat TEXT,
  tempat TEXT,
  objektif JSONB DEFAULT '[]'::jsonb,
  sasaran_penglibatan JSONB,
  ringkasan_aktiviti TEXT,
  pencapaian TEXT,
  status TEXT DEFAULT 'Draf',
  nama_pelapor TEXT,
  jawatan_pelapor TEXT,
  refleksi_kekuatan TEXT,
  refleksi_penambahbaikan TEXT,
  gambar JSONB DEFAULT '[]'::jsonb,
  dicipta_pada TEXT,
  dikemaskini_pada TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Jadual Senarai Guru Kokurikulum (Direktori & Penugasan Rasmi)
CREATE TABLE IF NOT EXISTS teachers (
  id TEXT PRIMARY KEY,
  nama TEXT NOT NULL,
  unit_id TEXT NOT NULL,
  nama_unit TEXT NOT NULL,
  kategori_unit TEXT,
  peranan TEXT DEFAULT 'Guru Penasihat',
  is_ketua BOOLEAN DEFAULT false,
  jawatan TEXT,
  no_telefon TEXT,
  emel TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Polisi Keselamatan (Row Level Security - RLS)
ALTER TABLE units ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE records ENABLE ROW LEVEL SECURITY;
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;

-- Benarkan capaian baca & tulis untuk guru-guru
DROP POLICY IF EXISTS "Akses Penuh Units" ON units;
CREATE POLICY "Akses Penuh Units" ON units FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Akses Penuh Students" ON students;
CREATE POLICY "Akses Penuh Students" ON students FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Akses Penuh Records" ON records;
CREATE POLICY "Akses Penuh Records" ON records FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Akses Penuh Teachers" ON teachers;
CREATE POLICY "Akses Penuh Teachers" ON teachers FOR ALL USING (true) WITH CHECK (true);

-- 6. Bucket Storan Gambar (gambarpic) & Polisi Akses
INSERT INTO storage.buckets (id, name, public) 
VALUES ('gambarpic', 'gambarpic', true) 
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public Read gambarpic" ON storage.objects;
CREATE POLICY "Public Read gambarpic" ON storage.objects FOR SELECT USING (bucket_id = 'gambarpic');

DROP POLICY IF EXISTS "Public Upload gambarpic" ON storage.objects;
CREATE POLICY "Public Upload gambarpic" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'gambarpic');

DROP POLICY IF EXISTS "Public Update gambarpic" ON storage.objects;
CREATE POLICY "Public Update gambarpic" ON storage.objects FOR UPDATE USING (bucket_id = 'gambarpic');

-- 7. Jadual Tetapan Sistem (Logo & Nama Sistem)
CREATE TABLE IF NOT EXISTS system_settings (
  id TEXT PRIMARY KEY,
  nama_sistem TEXT NOT NULL DEFAULT 'MyKokum+',
  nama_sekolah TEXT NOT NULL DEFAULT 'SMK Madai',
  sesi_label TEXT NOT NULL DEFAULT 'Sesi 2027',
  slogan_sistem TEXT,
  nama_pk_kokurikulum TEXT DEFAULT 'ABDUL RAHMAN BIN BEDDU',
  logo_url TEXT,
  sukokum_password TEXT DEFAULT '12345678su',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Akses Penuh System Settings" ON system_settings;
CREATE POLICY "Akses Penuh System Settings" ON system_settings FOR ALL USING (true) WITH CHECK (true);


