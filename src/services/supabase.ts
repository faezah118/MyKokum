import { createClient } from '@supabase/supabase-js';
import { RekodKokurikulum, UnitKokurikulum, MuridUnit, GuruKokurikulumItem, SystemSettings } from '../types';
import { INITIAL_UNITS } from '../data/initialData';

// Konfigurasi Supabase projek faezah118 (MyKokum SMK Madai)
const DEFAULT_SUPABASE_URL = 'https://tyidfdplrirkfpjmnjoz.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR5aWRmZHBscmlya2Zwam1uam96Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA5NDMzNTQsImV4cCI6MjEwNjUxOTM1NH0.KUqaMo_nJwOfqLdZZjlLVBTuri5AZfJQRIu8JEDAp1k';

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL;
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
  },
});

export const isSupabaseConfigured = (): boolean => {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
};

// ==========================================
// PENGURUSAN REKOD AKTIVITI (SUPABASE)
// ==========================================
export const fetchRecordsFromSupabase = async (): Promise<RekodKokurikulum[] | null> => {
  try {
    const { data, error } = await supabase
      .from('records')
      .select('*')
      .order('tarikh', { ascending: false });

    if (error) {
      console.warn('Perhatian Supabase fetch records:', error.message);
      return null;
    }

    if (!data || data.length === 0) return [];

    return data.map((item) => ({
      id: item.id,
      unitId: item.unit_id || item.unitId,
      namaUnit: item.nama_unit || item.namaUnit,
      kategoriUnit: item.kategori_unit || item.kategoriUnit,
      tajukAktiviti: item.tajuk_aktiviti || item.tajukAktiviti || 'Aktiviti Kokurikulum',
      jenisRekod: item.jenis_rekod || item.jenisRekod || 'Perjumpaan Mingguan',
      peringkat: item.peringkat || 'Sekolah',
      tarikh: item.tarikh,
      masaMula: item.masa_mula || item.masaMula || '14:00',
      masaTamat: item.masa_tamat || item.masaTamat || '16:00',
      tempat: item.tempat || 'Bilik Kokurikulum',
      objektif: Array.isArray(item.objektif) ? item.objektif : (item.objektif ? [item.objektif] : []),
      sasaranPenglibatan: item.sasaran_penglibatan || item.sasaranPenglibatan || {
        bilanganMuridHadir: 0,
        jumlahAhli: 0,
        peratusKehadiran: 0,
        bilanganGuruHadir: 1,
        kumpulanSasaran: 'Semua Ahli'
      },
      ringkasanAktiviti: item.ringkasan_aktiviti || item.ringkasanAktiviti || '',
      pencapaian: item.pencapaian || '',
      status: item.status || 'Draf',
      namaPelapor: item.nama_pelapor || item.namaPelapor || 'Guru Penasihat',
      jawatanPelapor: item.jawatan_pelapor || item.jawatanPelapor || 'Guru Penasihat',
      refleksiKekuatan: item.refleksi_kekuatan || item.refleksiKekuatan || '',
      refleksiPenambahbaikan: item.refleksi_penambahbaikan || item.refleksiPenambahbaikan || '',
      gambar: Array.isArray(item.gambar) ? item.gambar : [],
      diciptaPada: item.dicipta_pada || item.diciptaPada || new Date().toISOString(),
      dikemaskiniPada: item.dikemaskini_pada || item.dikemaskiniPada || new Date().toISOString(),
    }));
  } catch (err) {
    console.error('Ralat fetching rekod Supabase:', err);
    return null;
  }
};

export const syncRecordToSupabase = async (record: RekodKokurikulum): Promise<boolean> => {
  try {
    const payload = {
      id: record.id,
      unit_id: record.unitId,
      nama_unit: record.namaUnit,
      kategori_unit: record.kategoriUnit,
      tajuk_aktiviti: record.tajukAktiviti,
      jenis_rekod: record.jenisRekod,
      peringkat: record.peringkat,
      tarikh: record.tarikh,
      masa_mula: record.masaMula,
      masa_tamat: record.masaTamat,
      tempat: record.tempat,
      objektif: record.objektif,
      sasaran_penglibatan: record.sasaranPenglibatan,
      ringkasan_aktiviti: record.ringkasanAktiviti,
      pencapaian: record.pencapaian,
      status: record.status,
      nama_pelapor: record.namaPelapor,
      jawatan_pelapor: record.jawatanPelapor,
      refleksi_kekuatan: record.refleksiKekuatan,
      refleksi_penambahbaikan: record.refleksiPenambahbaikan,
      gambar: record.gambar,
      dicipta_pada: record.diciptaPada,
      dikemaskini_pada: record.dikemaskiniPada || new Date().toISOString(),
    };

    const { error } = await supabase.from('records').upsert(payload);
    if (error) {
      console.warn('Gagal upsert rekod ke Supabase:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Ralat menyegerak rekod ke Supabase:', err);
    return false;
  }
};

export const deleteRecordFromSupabase = async (recordId: string): Promise<boolean> => {
  try {
    const { error } = await supabase.from('records').delete().eq('id', recordId);
    if (error) {
      console.warn('Gagal memadam rekod di Supabase:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Ralat memadam rekod di Supabase:', err);
    return false;
  }
};

// ==========================================
// PENGURUSAN SENARAI MURID (SUPABASE)
// ==========================================
export const fetchStudentsFromSupabase = async (): Promise<MuridUnit[] | null> => {
  try {
    const { data, error } = await supabase.from('students').select('*');
    if (error) {
      console.warn('Perhatian Supabase fetch students:', error.message);
      return null;
    }

    if (!data || data.length === 0) return [];

    return data.map((item) => ({
      id: item.id,
      unitId: item.unit_id || item.unitId,
      namaMurid: item.nama_murid || item.namaMurid,
      noKp: item.no_kp || item.noKp || '',
      tingkatanKelas: item.tingkatan_kelas || item.tingkatanKelas || 'Tingkatan 1',
      jantina: item.jantina || 'Lelaki',
      jawatan: item.jawatan || 'Ahli Aktif',
      tarikhDidaftar: item.tarikh_didaftar || item.tarikhDidaftar || '',
    }));
  } catch (err) {
    console.error('Ralat fetch murid dari Supabase:', err);
    return null;
  }
};

export const syncStudentToSupabase = async (student: MuridUnit): Promise<boolean> => {
  try {
    const payload = {
      id: student.id,
      unit_id: student.unitId,
      nama_murid: student.namaMurid,
      no_kp: student.noKp,
      tingkatan_kelas: student.tingkatanKelas,
      jantina: student.jantina,
      jawatan: student.jawatan,
      tarikh_didaftar: student.tarikhDidaftar,
    };
    const { error } = await supabase.from('students').upsert(payload);
    if (error) {
      console.warn('Gagal upsert murid ke Supabase:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Ralat sync murid ke Supabase:', err);
    return false;
  }
};

export const deleteStudentFromSupabase = async (studentId: string): Promise<boolean> => {
  try {
    const { error } = await supabase.from('students').delete().eq('id', studentId);
    if (error) {
      console.warn('Gagal memadam murid di Supabase:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Ralat memadam murid di Supabase:', err);
    return false;
  }
};

// ============================================================
// PADAM KELAS YANG TIDAK MEMPUNYAI MURID DALAM DATABASE SUPABASE
// ============================================================
export const deleteClassesWithoutStudentsFromSupabase = async (): Promise<{
  success: boolean;
  deletedClasses: string[];
  message: string;
}> => {
  try {
    // 1. Dapatkan semua kelas sah yang mempunyai murid daripada jadual 'students' di Supabase
    const { data: students, error: sErr } = await supabase
      .from('students')
      .select('tingkatan_kelas, nama_murid');

    if (sErr) {
      console.warn('Perhatian semakan students di Supabase:', sErr.message);
    }

    const activeClasses = new Set<string>();
    if (students && Array.isArray(students)) {
      students.forEach((s) => {
        const name = (s.nama_murid || '').trim();
        const k = (s.tingkatan_kelas || '').trim();
        if (name && k) {
          activeClasses.add(k);
        }
      });
    }

    const deleted: string[] = [];

    // 2. Padam sebarang kelas kosong dari jadual 'classes' jika wujud dalam skema Supabase
    try {
      const { data: cData, error: cErr } = await supabase.from('classes').select('*');
      if (!cErr && Array.isArray(cData)) {
        for (const row of cData) {
          const className = (row.name || row.nama || row.id || '').trim();
          if (className && !activeClasses.has(className)) {
            const { error: delErr } = await supabase.from('classes').delete().eq('id', row.id);
            if (!delErr) deleted.push(className);
          }
        }
      }
    } catch {
      // Abaikan jika jadual 'classes' belum wujud
    }

    // 3. Padam sebarang kelas kosong dari jadual 'kelas' jika wujud dalam skema Supabase
    try {
      const { data: kData, error: kErr } = await supabase.from('kelas').select('*');
      if (!kErr && Array.isArray(kData)) {
        for (const row of kData) {
          const className = (row.nama || row.name || row.id || '').trim();
          if (className && !activeClasses.has(className)) {
            const { error: delErr } = await supabase.from('kelas').delete().eq('id', row.id);
            if (!delErr) deleted.push(className);
          }
        }
      }
    } catch {
      // Abaikan jika jadual 'kelas' belum wujud
    }

    // 4. Padam rekod dummy atau murid tanpa nama yang menghasilkan kelas kosong/hantu
    try {
      await supabase.from('students').delete().or('nama_murid.is.null,nama_murid.eq.""');
    } catch {
      // Abaikan jika tiada error
    }

    return {
      success: true,
      deletedClasses: deleted,
      message: deleted.length > 0
        ? `Berjaya memadam ${deleted.length} kelas tanpa murid daripada pangkalan data Supabase: ${deleted.join(', ')}.`
        : 'Semua kelas dalam pangkalan data Supabase kini sah dan mempunyai murid.'
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('Ralat memadam kelas tanpa murid dari Supabase:', msg);
    return { success: false, deletedClasses: [], message: msg };
  }
};

// ==========================================
// PENGURUSAN UNIT KOKURIKULUM (SUPABASE)
// ==========================================
const OFFICIAL_UNIFORM_UNITS = INITIAL_UNITS.filter((u) => u.kategori === 'Unit Beruniform');
const OFFICIAL_UNIFORM_MAP = new Map(OFFICIAL_UNIFORM_UNITS.map((u) => [u.id, u]));
const REMOVED_UNIFORM_IDS = new Set(['ub-silat']);

const OFFICIAL_KELAB_UNITS = INITIAL_UNITS.filter((u) => u.kategori === 'Kelab & Persatuan');
const OFFICIAL_KELAB_MAP = new Map(OFFICIAL_KELAB_UNITS.map((u) => [u.id, u]));
const REMOVED_KELAB_IDS = new Set(['kp-tv-madai', 'kp-sejarah-dan-patriotisme']);

const OFFICIAL_SUKAN_UNITS = INITIAL_UNITS.filter((u) => u.kategori === 'Sukan & Permainan');
const OFFICIAL_SUKAN_MAP = new Map(OFFICIAL_SUKAN_UNITS.map((u) => [u.id, u]));
const ALL_OFFICIAL_UNIT_IDS = new Set(INITIAL_UNITS.map((u) => u.id));

export const fetchUnitsFromSupabase = async (): Promise<UnitKokurikulum[] | null> => {
  try {
    const { data, error } = await supabase.from('units').select('*');
    if (error) {
      console.warn('Perhatian Supabase fetch units:', error.message);
      return null;
    }
    if (!data || data.length === 0) return [];

    const cloudUniformById = new Map<string, UnitKokurikulum>();
    const cloudKelabById = new Map<string, UnitKokurikulum>();
    const cloudSukanById = new Map<string, UnitKokurikulum>();

    data.forEach((item) => {
      let nama = item.nama;
      let kodUnit = item.kod_unit || item.kodUnit || item.id;
      let warnaTema = item.warna_tema || item.warnaTema || 'blue';
      let id = item.id;

      if (REMOVED_KELAB_IDS.has(id) || nama === 'TV Madai' || nama === 'Sejarah dan Patriotisme') {
        return;
      }

      if (REMOVED_UNIFORM_IDS.has(id) || nama === 'Silat') {
        return;
      }

      if (id === 'sp-petanque-perdana-t6' || kodUnit === 'SP-PET-T6-10' || item.nama === 'Petanque Perdana & T6') {
        id = 'sp-petanque-perdana';
        nama = 'Petanque Perdana';
        kodUnit = 'SP-PET-10';
        warnaTema = 'indigo';
      }

      const unitObj: UnitKokurikulum = {
        id,
        nama,
        kategori: item.kategori,
        guruPenyelaras: item.guru_penyelaras || item.guruPenyelaras || 'Penyelaras Unit',
        bilanganAhli: item.bilangan_ahli ?? item.bilanganAhli ?? 0,
        hariPerjumpaan: item.hari_perjumpaan || item.hariPerjumpaan || 'Rabu',
        masaPerjumpaan: item.masa_perjumpaan || item.masaPerjumpaan || '2.00 - 4.00 Petang',
        tempatBiasa: item.tempat_biasa || item.tempatBiasa || 'Kawasan Sekolah',
        kodUnit,
        warnaTema,
        sasaranPerjumpaan: item.sasaran_perjumpaan ?? item.sasaranPerjumpaan ?? 12,
      };

      if (unitObj.kategori === 'Unit Beruniform') {
        const official = OFFICIAL_UNIFORM_MAP.get(unitObj.id);
        if (official) {
          cloudUniformById.set(unitObj.id, {
            ...unitObj,
            nama: official.nama,
            kodUnit: official.kodUnit,
          });
        }
      } else if (unitObj.kategori === 'Kelab & Persatuan') {
        const official = OFFICIAL_KELAB_MAP.get(unitObj.id);
        if (official) {
          cloudKelabById.set(unitObj.id, {
            ...unitObj,
            nama: official.nama,
            kodUnit: official.kodUnit,
          });
        }
      } else if (unitObj.kategori === 'Sukan & Permainan') {
        const official = OFFICIAL_SUKAN_MAP.get(unitObj.id);
        if (official) {
          cloudSukanById.set(unitObj.id, {
            ...unitObj,
            nama: official.nama,
            kodUnit: official.kodUnit,
          });
        }
      }
    });

    // Gabungkan 10 Unit Beruniform rasmi, 17 Kelab & Persatuan rasmi, dan 13 Sukan & Permainan rasmi
    const mergedUniformUnits: UnitKokurikulum[] = OFFICIAL_UNIFORM_UNITS.map((official) => {
      return cloudUniformById.get(official.id) || official;
    });

    const mergedKelabUnits: UnitKokurikulum[] = OFFICIAL_KELAB_UNITS.map((official) => {
      return cloudKelabById.get(official.id) || official;
    });

    const mergedSukanUnits: UnitKokurikulum[] = OFFICIAL_SUKAN_UNITS.map((official) => {
      return cloudSukanById.get(official.id) || official;
    });

    return [...mergedUniformUnits, ...mergedKelabUnits, ...mergedSukanUnits];
  } catch (err) {
    console.error('Ralat fetch units dari Supabase:', err);
    return null;
  }
};

export const syncUnitRenamesInSupabase = async (): Promise<void> => {
  try {
    // 1. Kemaskini rekod lama Petanque Perdana & T6 -> Petanque Perdana sebelum pemadaman unit tidak rasmi
    await supabase
      .from('records')
      .update({ nama_unit: 'Petanque Perdana', unit_id: 'sp-petanque-perdana' })
      .or('nama_unit.eq.Petanque Perdana & T6,unit_id.eq.sp-petanque-perdana-t6');

    try {
      await supabase
        .from('teachers')
        .update({ nama_unit: 'Petanque Perdana', unit_id: 'sp-petanque-perdana' })
        .or('nama_unit.eq.Petanque Perdana & T6,unit_id.eq.sp-petanque-perdana-t6');
    } catch {
      // Abaikan jika tiada teachers table
    }

    // 2. Padam unit yang tidak termasuk dalam senarai rasmi sekolah
    const { data: existingRows } = await supabase.from('units').select('id');
    const obsoleteIds = (existingRows || [])
      .map((r: { id: string }) => r.id)
      .filter((id: string) => !ALL_OFFICIAL_UNIT_IDS.has(id));

    const idsToDelete = Array.from(
      new Set([
        'kp-tv-madai',
        'kp-sejarah-dan-patriotisme',
        'ub-silat',
        'sp-petanque-perdana-t6',
        ...obsoleteIds,
      ])
    );

    if (idsToDelete.length > 0) {
      await supabase.from('units').delete().in('id', idsToDelete);
    }

    // 3. Selaraskan kesemua 10 Unit Beruniform, 17 Kelab & Persatuan, dan 13 Sukan & Permainan rasmi
    for (const unit of [...OFFICIAL_UNIFORM_UNITS, ...OFFICIAL_KELAB_UNITS, ...OFFICIAL_SUKAN_UNITS]) {
      await supabase.from('units').upsert({
        id: unit.id,
        nama: unit.nama,
        kategori: unit.kategori,
        kod_unit: unit.kodUnit,
        hari_perjumpaan: unit.hariPerjumpaan,
        masa_perjumpaan: unit.masaPerjumpaan,
        tempat_biasa: unit.tempatBiasa,
        warna_tema: unit.warnaTema,
        sasaran_perjumpaan: unit.sasaranPerjumpaan,
      });

      await supabase
        .from('records')
        .update({ nama_unit: unit.nama })
        .eq('unit_id', unit.id);

      try {
        await supabase
          .from('teachers')
          .update({ nama_unit: unit.nama })
          .eq('unit_id', unit.id);
      } catch {
        // Abaikan jika tiada teachers table
      }
    }
  } catch (err) {
    console.warn('Ralat menyegerak pembaharuan nama unit ke Supabase:', err);
  }
};

export const renamePencintaAlamToAlamSekitarInSupabase = syncUnitRenamesInSupabase;

export const syncUnitToSupabase = async (unit: UnitKokurikulum): Promise<boolean> => {
  try {
    const payload = {
      id: unit.id,
      nama: unit.nama,
      kategori: unit.kategori,
      guru_penyelaras: unit.guruPenyelaras,
      bilangan_ahli: unit.bilanganAhli,
      hari_perjumpaan: unit.hariPerjumpaan,
      masa_perjumpaan: unit.masaPerjumpaan,
      tempat_biasa: unit.tempatBiasa,
      kod_unit: unit.kodUnit,
      warna_tema: unit.warnaTema,
      sasaran_perjumpaan: unit.sasaranPerjumpaan,
    };
    const { error } = await supabase.from('units').upsert(payload);
    if (error) {
      console.warn('Gagal upsert unit ke Supabase:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Ralat sync unit ke Supabase:', err);
    return false;
  }
};

// ==========================================
// PENGURUSAN SENARAI GURU (SUPABASE SAHAJA)
// ==========================================

export const fetchTeachersFromSupabase = async (): Promise<GuruKokurikulumItem[] | null> => {
  try {
    const teacherMap = new Map<string, GuruKokurikulumItem>();

    // 1. Cuba dapatkan daripada jadual 'teachers' jika wujud di Supabase
    try {
      const { data: tData, error: tErr } = await supabase.from('teachers').select('*');
      if (!tErr && Array.isArray(tData) && tData.length > 0) {
        tData.forEach((item) => {
          const rawName = (item.nama || '').trim();
          if (!rawName) return;
          const uId = item.unit_id || item.unitId || '';
          const key = `${uId}_${rawName.toLowerCase()}`;
          teacherMap.set(key, {
            id: item.id || `guru_${uId}_${rawName.toLowerCase().replace(/[^a-zA-Z0-9_]/g, '_')}`,
            nama: rawName,
            unitId: uId,
            namaUnit: item.nama_unit || item.namaUnit || '',
            kategoriUnit: item.kategori_unit || item.kategoriUnit || 'Kelab & Persatuan',
            peranan: item.peranan || (item.is_ketua ? 'Ketua Penyelaras / Penasihat' : 'Guru Penasihat'),
            isKetua: Boolean(item.is_ketua ?? (item.peranan === 'Ketua Penyelaras / Penasihat')),
            rekodDirekodCount: item.rekod_count || 0,
            jawatan: item.jawatan || item.peranan || 'Guru Penasihat',
            sesi: item.sesi || '',
            jawatanLain: item.jawatan_lain || item.jawatanLain || '',
            noTelefon: item.no_telefon || '',
            emel: item.emel || '',
            sumber: 'supabase',
            tarikhDidaftar: item.created_at || '',
          });
        });
      }
    } catch {
      // Abaikan jika jadual teachers belum dicipta dalam schema Supabase
    }

    // 2. Dapatkan rekod guru sahih daripada rekod aktiviti di Supabase (nama_pelapor & jawatan_pelapor)
    const { data: recData, error: rErr } = await supabase
      .from('records')
      .select('unit_id, nama_unit, kategori_unit, nama_pelapor, jawatan_pelapor, tarikh');

    if (!rErr && Array.isArray(recData)) {
      recData.forEach((r) => {
        if (r.nama_pelapor && r.nama_pelapor.trim() !== '') {
          const rawName = r.nama_pelapor.trim();
          const unitId = r.unit_id || 'unit-am';
          const key = `${unitId}_${rawName.toLowerCase()}`;
          const existing = teacherMap.get(key);
          const currentCount = existing ? existing.rekodDirekodCount + 1 : 1;
          const isKetua = Boolean(
            (r.jawatan_pelapor && (
              r.jawatan_pelapor.toLowerCase().includes('penyelaras') ||
              r.jawatan_pelapor.toLowerCase().includes('ketua')
            )) || existing?.isKetua
          );

          teacherMap.set(key, {
            id: existing ? existing.id : `guru_${unitId}_${rawName.toLowerCase().replace(/[^a-zA-Z0-9_]/g, '_')}`,
            nama: rawName,
            unitId: unitId,
            namaUnit: r.nama_unit || existing?.namaUnit || '',
            kategoriUnit: r.kategori_unit || existing?.kategoriUnit || 'Kelab & Persatuan',
            peranan: isKetua ? 'Ketua Penyelaras / Penasihat' : 'Guru Penasihat',
            isKetua: isKetua,
            rekodDirekodCount: currentCount,
            jawatan: r.jawatan_pelapor || existing?.jawatan || (isKetua ? 'Guru Penyelaras Unit' : 'Guru Penasihat'),
            sumber: 'supabase',
          });
        }
      });
    }

    // 3. Dapatkan guru daripada jadual units di Supabase jika wujud guru_penyelaras
    const { data: uData, error: uErr } = await supabase
      .from('units')
      .select('id, nama, kategori, guru_penyelaras');

    if (!uErr && Array.isArray(uData)) {
      uData.forEach((u) => {
        if (u.guru_penyelaras && u.guru_penyelaras.trim() !== '' && u.guru_penyelaras !== 'Belum Ditetapkan') {
          const rawName = u.guru_penyelaras.trim();
          const key = `${u.id}_${rawName.toLowerCase()}`;
          if (!teacherMap.has(key)) {
            teacherMap.set(key, {
              id: `guru_${u.id}_${rawName.toLowerCase().replace(/[^a-zA-Z0-9_]/g, '_')}`,
              nama: rawName,
              unitId: u.id,
              namaUnit: u.nama,
              kategoriUnit: u.kategori,
              peranan: 'Ketua Penyelaras / Penasihat',
              isKetua: true,
              rekodDirekodCount: 0,
              jawatan: `Guru Penyelaras ${u.nama}`,
              sumber: 'supabase',
            });
          }
        }
      });
    }

    // Mengembalikan senarai guru yang wujud dalam pangkalan data Supabase sahaja
    return Array.from(teacherMap.values());
  } catch (err) {
    console.error('Ralat fetching senarai guru dari Supabase:', err);
    return null;
  }
};

export const syncTeacherToSupabase = async (teacher: GuruKokurikulumItem): Promise<boolean> => {
  try {
    let success = false;

    // 1. Cuba simpan ke jadual 'teachers' jika ada
    try {
      const payload = {
        id: teacher.id,
        nama: teacher.nama,
        unit_id: teacher.unitId,
        nama_unit: teacher.namaUnit,
        kategori_unit: teacher.kategoriUnit,
        peranan: teacher.peranan,
        is_ketua: teacher.isKetua,
        jawatan: teacher.jawatan || teacher.peranan,
        no_telefon: teacher.noTelefon || null,
        emel: teacher.emel || null,
      };
      const { error: tErr } = await supabase.from('teachers').upsert(payload);
      if (!tErr) success = true;
    } catch {
      // Abaikan jika tiada jadual teachers
    }

    // 2. Kemaskini guru_penyelaras pada jadual 'units' jika merupakan Ketua
    if (teacher.isKetua && teacher.unitId) {
      const { error: uErr } = await supabase
        .from('units')
        .update({ guru_penyelaras: teacher.nama })
        .eq('id', teacher.unitId);
      if (!uErr) success = true;
    }

    return success;
  } catch (err) {
    console.error('Ralat segerak guru ke Supabase:', err);
    return false;
  }
};

export const deleteTeacherFromSupabase = async (teacher: GuruKokurikulumItem): Promise<boolean> => {
  try {
    try {
      await supabase.from('teachers').delete().eq('id', teacher.id);
    } catch {
      // Abaikan jika jadual teachers tiada
    }

    if (teacher.isKetua && teacher.unitId) {
      await supabase
        .from('units')
        .update({ guru_penyelaras: 'Belum Ditetapkan' })
        .eq('id', teacher.unitId);
    }
    return true;
  } catch (err) {
    console.error('Ralat padam guru dari Supabase:', err);
    return false;
  }
};

export const batchSyncTeachersToSupabase = async (
  teachers: GuruKokurikulumItem[]
): Promise<{ success: boolean; count: number }> => {
  if (!teachers || teachers.length === 0) return { success: true, count: 0 };
  try {
    let count = 0;
    try {
      const payload = teachers.map((t) => ({
        id: t.id,
        nama: t.nama,
        unit_id: t.unitId,
        nama_unit: t.namaUnit,
        kategori_unit: t.kategoriUnit,
        peranan: t.peranan,
        is_ketua: t.isKetua,
        jawatan: t.jawatan || t.peranan,
        no_telefon: t.noTelefon || null,
        emel: t.emel || null,
      }));
      const { error } = await supabase.from('teachers').upsert(payload);
      if (!error) count = teachers.length;
    } catch {
      // Abaikan jika jadual teachers tiada
    }

    // Kemaskini ketua bagi setiap unit
    for (const t of teachers) {
      if (t.isKetua && t.unitId) {
        await supabase
          .from('units')
          .update({ guru_penyelaras: t.nama })
          .eq('id', t.unitId);
        count++;
      }
    }
    return { success: true, count };
  } catch (err) {
    console.error('Ralat muat naik pukal guru ke Supabase:', err);
    return { success: false, count: 0 };
  }
};

// ==========================================
// MUAT NAIK PUKAL DARI TEMPATAN KE SUPABASE
// ==========================================
export const batchUploadLocalToSupabase = async (
  records: RekodKokurikulum[],
  students: MuridUnit[],
  units: UnitKokurikulum[]
): Promise<{ success: boolean; count: number; error?: string }> => {
  try {
    let count = 0;

    // 1. Upload Units
    if (units.length > 0) {
      const unitsPayload = units.map((u) => ({
        id: u.id,
        nama: u.nama,
        kategori: u.kategori,
        guru_penyelaras: u.guruPenyelaras,
        bilangan_ahli: u.bilanganAhli,
        hari_perjumpaan: u.hariPerjumpaan,
        masa_perjumpaan: u.masaPerjumpaan,
        tempat_biasa: u.tempatBiasa,
        kod_unit: u.kodUnit,
        warna_tema: u.warnaTema,
        sasaran_perjumpaan: u.sasaranPerjumpaan,
      }));
      const { error: uErr } = await supabase.from('units').upsert(unitsPayload);
      if (uErr) throw new Error(`Ralat jadual units: ${uErr.message}`);
      count += units.length;
    }

    // 2. Upload Students
    if (students.length > 0) {
      const studentsPayload = students.map((s) => ({
        id: s.id,
        unit_id: s.unitId,
        nama_murid: s.namaMurid,
        no_kp: s.noKp,
        tingkatan_kelas: s.tingkatanKelas,
        jantina: s.jantina,
        jawatan: s.jawatan,
        tarikh_didaftar: s.tarikhDidaftar,
      }));
      const { error: sErr } = await supabase.from('students').upsert(studentsPayload);
      if (sErr) throw new Error(`Ralat jadual students: ${sErr.message}`);
      count += students.length;
    }

    // 3. Upload Records
    if (records.length > 0) {
      const recordsPayload = records.map((r) => ({
        id: r.id,
        unit_id: r.unitId,
        nama_unit: r.namaUnit,
        kategori_unit: r.kategoriUnit,
        tajuk_aktiviti: r.tajukAktiviti,
        jenis_rekod: r.jenisRekod,
        peringkat: r.peringkat,
        tarikh: r.tarikh,
        masa_mula: r.masaMula,
        masa_tamat: r.masaTamat,
        tempat: r.tempat,
        objektif: r.objektif,
        sasaran_penglibatan: r.sasaranPenglibatan,
        ringkasan_aktiviti: r.ringkasanAktiviti,
        pencapaian: r.pencapaian,
        status: r.status,
        nama_pelapor: r.namaPelapor,
        jawatan_pelapor: r.jawatanPelapor,
        refleksi_kekuatan: r.refleksiKekuatan,
        refleksi_penambahbaikan: r.refleksiPenambahbaikan,
        gambar: r.gambar,
        dicipta_pada: r.diciptaPada,
        dikemaskini_pada: r.dikemaskiniPada,
      }));
      const { error: rErr } = await supabase.from('records').upsert(recordsPayload);
      if (rErr) throw new Error(`Ralat jadual records: ${rErr.message}`);
      count += records.length;
    }

    return { success: true, count };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { success: false, count: 0, error: msg };
  }
};

// ============================================================
// PENGURUSAN MUAT NAIK GAMBAR KE BUCKET SUPABASE ('gambarpic')
// ============================================================
export const SUPABASE_STORAGE_BUCKET = 'gambarpic';

export const uploadImageToSupabaseStorage = async (
  fileOrBlob: File | Blob,
  fileNamePrefix: string = 'aktiviti'
): Promise<{ success: boolean; url: string; error?: string }> => {
  try {
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(2, 8);
    const extension = fileOrBlob instanceof File 
      ? (fileOrBlob.name.split('.').pop() || 'jpg').toLowerCase()
      : 'jpg';
    
    // Format nama fail bersih untuk bucket gambarpic
    const safePrefix = fileNamePrefix.replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
    const filePath = `rekod/${safePrefix}_${timestamp}_${randomStr}.${extension}`;

    const { data, error } = await supabase.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .upload(filePath, fileOrBlob, {
        cacheControl: '3600',
        upsert: true,
        contentType: fileOrBlob.type || 'image/jpeg',
      });

    if (error) {
      console.warn('Ralat muat naik Supabase Storage (gambarpic):', error.message);
      return { success: false, url: '', error: error.message };
    }

    // Dapatkan Public URL daripada bucket
    const { data: publicUrlData } = supabase.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .getPublicUrl(data.path);

    if (!publicUrlData || !publicUrlData.publicUrl) {
      return { success: false, url: '', error: 'Gagal menjana URL awam dari Supabase Storage.' };
    }

    return { success: true, url: publicUrlData.publicUrl };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('Pengecualian muat naik ke Supabase Storage (gambarpic):', msg);
    return { success: false, url: '', error: msg };
  }
};

// ============================================================
// PENGURUSAN TETAPAN SISTEM (NAMA SISTEM & LOGO RASMI)
// ============================================================
const SYSTEM_SETTINGS_STORAGE_PATH = 'branding/system_settings.json';

export const uploadSystemLogoToSupabase = async (
  file: File
): Promise<{ success: boolean; url: string; error?: string }> => {
  try {
    const timestamp = Date.now();
    const extension = (file.name.split('.').pop() || 'png').toLowerCase();
    const filePath = `branding/logo_sistem_${timestamp}.${extension}`;

    const { data, error } = await supabase.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: true,
        contentType: file.type || 'image/png',
      });

    if (error) {
      console.warn('Ralat muat naik logo ke Supabase Storage:', error.message);
      return { success: false, url: '', error: error.message };
    }

    const { data: publicUrlData } = supabase.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .getPublicUrl(data.path);

    if (!publicUrlData || !publicUrlData.publicUrl) {
      return { success: false, url: '', error: 'Gagal menjana URL awam logo.' };
    }

    return { success: true, url: publicUrlData.publicUrl };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { success: false, url: '', error: msg };
  }
};

export const fetchSystemSettingsFromSupabase = async (): Promise<SystemSettings | null> => {
  let storageJson: Partial<SystemSettings> | null = null;
  try {
    const { data: publicUrlData } = supabase.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .getPublicUrl(SYSTEM_SETTINGS_STORAGE_PATH);

    if (publicUrlData?.publicUrl) {
      const response = await fetch(`${publicUrlData.publicUrl}?t=${Date.now()}`, {
        cache: 'no-store',
      });
      if (response.ok) {
        const json = await response.json();
        if (json && typeof json === 'object') {
          storageJson = json;
        }
      }
    }
  } catch {
    // Abaikan jika fail JSON belum wujud
  }

  // 1. Cuba baca daripada jadual 'system_settings' jika wujud
  try {
    const { data, error } = await supabase
      .from('system_settings')
      .select('*')
      .eq('id', 'global')
      .maybeSingle();

    if (!error && data) {
      return {
        namaSistem: data.nama_sistem || storageJson?.namaSistem || 'MyKokum+',
        namaSekolah: data.nama_sekolah || storageJson?.namaSekolah || 'SMK Madai',
        sesiLabel: data.sesi_label || storageJson?.sesiLabel || 'Sesi 2027',
        sloganSistem:
          data.slogan_sistem ||
          storageJson?.sloganSistem ||
          'Sistem Berpusat Kokurikulum SMK Madai • Rekod Aktiviti, OPR & Senarai Murid',
        namaPkKokurikulum:
          data.nama_pk_kokurikulum ||
          storageJson?.namaPkKokurikulum ||
          'ABDUL RAHMAN BIN BEDDU',
        logoUrl: data.logo_url || storageJson?.logoUrl || '',
        sukokumPassword:
          data.sukokum_password ||
          storageJson?.sukokumPassword ||
          '12345678su',
        updatedAt: data.updated_at || data.created_at || storageJson?.updatedAt,
      };
    }
  } catch {
    // Abaikan jika jadual system_settings belum dicipta
  }

  // 2. Fallback: guna fail JSON dari bucket gambarpic (branding/system_settings.json)
  if (storageJson && storageJson.namaSistem) {
    return {
      namaSistem: storageJson.namaSistem || 'MyKokum+',
      namaSekolah: storageJson.namaSekolah || 'SMK Madai',
      sesiLabel: storageJson.sesiLabel || 'Sesi 2027',
      sloganSistem:
        storageJson.sloganSistem ||
        'Sistem Berpusat Kokurikulum SMK Madai • Rekod Aktiviti, OPR & Senarai Murid',
      namaPkKokurikulum: storageJson.namaPkKokurikulum || 'ABDUL RAHMAN BIN BEDDU',
      logoUrl: storageJson.logoUrl || '',
      sukokumPassword: storageJson.sukokumPassword || '12345678su',
      updatedAt: storageJson.updatedAt,
    };
  }

  return null;
};

export const syncSystemSettingsToSupabase = async (settings: SystemSettings): Promise<boolean> => {
  let savedAny = false;

  // 1. Cuba simpan ke jadual 'system_settings' (dengan fallback jika lajur baharu belum ditambah dalam SQL)
  try {
    const { error } = await supabase.from('system_settings').upsert({
      id: 'global',
      nama_sistem: settings.namaSistem,
      nama_sekolah: settings.namaSekolah,
      sesi_label: settings.sesiLabel,
      slogan_sistem: settings.sloganSistem,
      nama_pk_kokurikulum: settings.namaPkKokurikulum,
      logo_url: settings.logoUrl,
      sukokum_password: settings.sukokumPassword || '12345678su',
      updated_at: settings.updatedAt || new Date().toISOString(),
    });
    if (!error) {
      savedAny = true;
    } else {
      const { error: fallbackError } = await supabase.from('system_settings').upsert({
        id: 'global',
        nama_sistem: settings.namaSistem,
        nama_sekolah: settings.namaSekolah,
        sesi_label: settings.sesiLabel,
        slogan_sistem: settings.sloganSistem,
        logo_url: settings.logoUrl,
        updated_at: settings.updatedAt || new Date().toISOString(),
      });
      if (!fallbackError) {
        savedAny = true;
      }
    }
  } catch {
    // Abaikan jika jadual belum dicipta
  }

  // 2. Simpan juga ke bucket 'gambarpic' supaya berfungsi secara cloud tanpa migrasi jadual
  try {
    const jsonBlob = new Blob([JSON.stringify(settings, null, 2)], {
      type: 'application/json',
    });
    const { error } = await supabase.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .upload(SYSTEM_SETTINGS_STORAGE_PATH, jsonBlob, {
        cacheControl: '0',
        upsert: true,
        contentType: 'application/json',
      });
    if (!error) {
      savedAny = true;
    }
  } catch (err) {
    console.warn('Ralat menyimpan tetapan sistem ke Supabase Storage:', err);
  }

  return savedAny;
};


