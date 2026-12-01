import { UnitKokurikulum, RekodKokurikulum, StatusLaporan, MuridUnit, GuruKokurikulumItem, SystemSettings } from '../types';
import { INITIAL_UNITS, INITIAL_RECORDS, INITIAL_STUDENTS } from '../data/initialData';

const STORAGE_KEYS = {
  UNITS: 'mykokum_units_smk_madai_2026_v5',
  RECORDS: 'mykokum_records_from_database_v4',
  STUDENTS: 'mykokum_students_smk_madai_2026_v3',
  TEACHERS: 'mykokum_teachers_from_supabase_v2',
  SYSTEM_SETTINGS: 'mykokum_system_settings_v1',
  INITIALIZED_V3: 'mykokum_init_smk_madai_v3',
};

export const DEFAULT_SUKOKUM_ID = 'sukokum';
export const DEFAULT_SUKOKUM_PASSWORD = '12345678su';

export const DEFAULT_SYSTEM_SETTINGS: SystemSettings = {
  namaSistem: 'MyKokum+',
  namaSekolah: 'SMK Madai',
  sesiLabel: 'Sesi 2027',
  sloganSistem: 'Sistem Berpusat Kokurikulum SMK Madai • Rekod Aktiviti, OPR & Senarai Murid',
  namaPkKokurikulum: 'ABDUL RAHMAN BIN BEDDU',
  logoUrl: '',
  sukokumPassword: DEFAULT_SUKOKUM_PASSWORD,
};

export const getStoredSystemSettings = (): SystemSettings => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SYSTEM_SETTINGS);
    if (!raw) return DEFAULT_SYSTEM_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SYSTEM_SETTINGS,
      ...parsed,
      sukokumPassword: parsed?.sukokumPassword?.trim() || DEFAULT_SUKOKUM_PASSWORD,
    };
  } catch (err) {
    console.error('Ralat membaca tetapan sistem dari localStorage:', err);
    return DEFAULT_SYSTEM_SETTINGS;
  }
};

export const saveStoredSystemSettings = (settings: SystemSettings): SystemSettings => {
  const current = getStoredSystemSettings();
  const merged: SystemSettings = {
    ...DEFAULT_SYSTEM_SETTINGS,
    ...settings,
    namaSistem: settings.namaSistem?.trim() || DEFAULT_SYSTEM_SETTINGS.namaSistem,
    namaSekolah: settings.namaSekolah?.trim() || DEFAULT_SYSTEM_SETTINGS.namaSekolah,
    sesiLabel: settings.sesiLabel?.trim() || DEFAULT_SYSTEM_SETTINGS.sesiLabel,
    sloganSistem: settings.sloganSistem?.trim() || DEFAULT_SYSTEM_SETTINGS.sloganSistem,
    namaPkKokurikulum: settings.namaPkKokurikulum?.trim() || DEFAULT_SYSTEM_SETTINGS.namaPkKokurikulum,
    logoUrl: settings.logoUrl?.trim() || '',
    sukokumPassword:
      settings.sukokumPassword?.trim() ||
      current.sukokumPassword ||
      DEFAULT_SUKOKUM_PASSWORD,
    updatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(STORAGE_KEYS.SYSTEM_SETTINGS, JSON.stringify(merged));
  } catch (err) {
    console.error('Ralat menyimpan tetapan sistem ke localStorage:', err);
  }
  return merged;
};

export const resetStoredSystemSettings = (): SystemSettings => {
  const current = getStoredSystemSettings();
  const resetBranding: SystemSettings = {
    ...DEFAULT_SYSTEM_SETTINGS,
    sukokumPassword: current.sukokumPassword || DEFAULT_SUKOKUM_PASSWORD,
    updatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(STORAGE_KEYS.SYSTEM_SETTINGS, JSON.stringify(resetBranding));
  } catch (err) {
    console.error('Ralat set semula tetapan sistem:', err);
  }
  return resetBranding;
};

// ==========================================
// PENGURUSAN UNIT KOKURIKULUM
// ==========================================
const OFFICIAL_UNIFORM_BY_ID = new Map(
  INITIAL_UNITS.filter((u) => u.kategori === 'Unit Beruniform').map((u) => [u.id, u])
);

const OFFICIAL_KELAB_BY_ID = new Map(
  INITIAL_UNITS.filter((u) => u.kategori === 'Kelab & Persatuan').map((u) => [u.id, u])
);

const OFFICIAL_SUKAN_BY_ID = new Map(
  INITIAL_UNITS.filter((u) => u.kategori === 'Sukan & Permainan').map((u) => [u.id, u])
);

const REMOVED_UNIFORM_IDS = new Set(['ub-silat']);
const REMOVED_KELAB_IDS = new Set(['kp-tv-madai', 'kp-sejarah-dan-patriotisme']);

export const getStoredUnits = (): UnitKokurikulum[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.UNITS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.UNITS, JSON.stringify(INITIAL_UNITS));
      return INITIAL_UNITS;
    }
    const parsed = JSON.parse(raw);
    const list: UnitKokurikulum[] = Array.isArray(parsed) && parsed.length >= 30 ? parsed : INITIAL_UNITS;
    
    let hasChanges = false;

    // Ganti semua Unit Beruniform kepada 10 unit rasmi sahaja
    const existingUniformMap = new Map<string, UnitKokurikulum>();
    const currentUniforms = list.filter((u: UnitKokurikulum) => u.kategori === 'Unit Beruniform');
    currentUniforms.forEach((u) => {
      if (REMOVED_UNIFORM_IDS.has(u.id)) {
        hasChanges = true;
        return;
      }
      existingUniformMap.set(u.id, u);
    });

    if (currentUniforms.length !== OFFICIAL_UNIFORM_BY_ID.size) {
      hasChanges = true;
    }

    const uniformUnits: UnitKokurikulum[] = Array.from(OFFICIAL_UNIFORM_BY_ID.values()).map((official) => {
      const prev = existingUniformMap.get(official.id);
      if (!prev) {
        hasChanges = true;
        return official;
      }
      if (prev.nama !== official.nama || prev.kodUnit !== official.kodUnit) {
        hasChanges = true;
      }
      return {
        ...prev,
        nama: official.nama,
        kodUnit: official.kodUnit,
      };
    });

    // Ganti semua Sukan & Permainan kepada 13 unit rasmi sahaja (serta selaraskan Petanque Perdana & T6)
    const existingSukanMap = new Map<string, UnitKokurikulum>();
    const currentSukans = list.filter((u: UnitKokurikulum) => u.kategori === 'Sukan & Permainan');
    currentSukans.forEach((u) => {
      if (u.id === 'sp-petanque-perdana-t6' || u.kodUnit === 'SP-PET-T6-10' || u.nama === 'Petanque Perdana & T6') {
        hasChanges = true;
        existingSukanMap.set('sp-petanque-perdana', {
          ...u,
          id: 'sp-petanque-perdana',
          nama: 'Petanque Perdana',
          kodUnit: 'SP-PET-10',
          warnaTema: 'indigo',
        });
        return;
      }
      if (!OFFICIAL_SUKAN_BY_ID.has(u.id)) {
        hasChanges = true;
        return;
      }
      existingSukanMap.set(u.id, u);
    });

    if (currentSukans.length !== OFFICIAL_SUKAN_BY_ID.size) {
      hasChanges = true;
    }

    const sukanUnits: UnitKokurikulum[] = Array.from(OFFICIAL_SUKAN_BY_ID.values()).map((official) => {
      const prev = existingSukanMap.get(official.id);
      if (!prev) {
        hasChanges = true;
        return official;
      }
      if (prev.nama !== official.nama || prev.kodUnit !== official.kodUnit) {
        hasChanges = true;
      }
      return {
        ...prev,
        nama: official.nama,
        kodUnit: official.kodUnit,
      };
    });

    // Ganti semua Kelab & Persatuan kepada 17 kelab rasmi sahaja (kekalkan bilanganAhli & penyelaras jika sepadan)
    const existingKelabMap = new Map<string, UnitKokurikulum>();
    const currentKelabs = list.filter((u: UnitKokurikulum) => u.kategori === 'Kelab & Persatuan');
    currentKelabs.forEach((u) => {
      if (REMOVED_KELAB_IDS.has(u.id)) {
        hasChanges = true;
        return;
      }
      existingKelabMap.set(u.id, u);
    });

    if (currentKelabs.length !== OFFICIAL_KELAB_BY_ID.size) {
      hasChanges = true;
    }

    const updatedKelabList: UnitKokurikulum[] = Array.from(OFFICIAL_KELAB_BY_ID.values()).map((official) => {
      const prev = existingKelabMap.get(official.id);
      if (!prev) {
        hasChanges = true;
        return official;
      }
      if (prev.nama !== official.nama || prev.kodUnit !== official.kodUnit) {
        hasChanges = true;
      }
      return {
        ...prev,
        nama: official.nama,
        kodUnit: official.kodUnit,
      };
    });

    const processedList: UnitKokurikulum[] = [...uniformUnits, ...updatedKelabList, ...sukanUnits];

    if (hasChanges) {
      localStorage.setItem(STORAGE_KEYS.UNITS, JSON.stringify(processedList));
    }

    return processedList;
  } catch (err) {
    console.error('Ralat membaca units dari localStorage:', err);
    return INITIAL_UNITS;
  }
};

export const saveStoredUnits = (units: UnitKokurikulum[]): void => {
  try {
    localStorage.setItem(STORAGE_KEYS.UNITS, JSON.stringify(units));
  } catch (err) {
    console.error('Ralat menyimpan units ke localStorage:', err);
  }
};

export const addStoredUnit = (unit: UnitKokurikulum): UnitKokurikulum[] => {
  const current = getStoredUnits();
  const updated = [...current, unit];
  saveStoredUnits(updated);
  return updated;
};

// ==========================================
// PENGURUSAN SENARAI MURID MENGIKUT UNIT
// ==========================================
export const getStoredStudents = (): MuridUnit[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.STUDENTS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(INITIAL_STUDENTS));
      return INITIAL_STUDENTS;
    }
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : INITIAL_STUDENTS;
    return list.map((s: MuridUnit) => {
      let kelab = s.kelabPersatuan;
      if (kelab === 'Pencinta Alam' || kelab === 'Alam Sekitar') kelab = 'Kelab Alam Sekitar';
      if (kelab === 'Kebudayaan' || kelab === 'Seni Tari') kelab = 'Kelab Kebudayaan (Seni Tari)';
      if (kelab === 'Doktor Muda') kelab = 'Kelab Doktor Muda';
      if (kelab === 'Kerjaya') kelab = 'Kelab Kerjaya';
      if (kelab === 'ICT') kelab = 'Kelab Komputer / ICT';
      if (kelab === 'Koperasi') kelab = 'Kelab Koperasi';
      if (kelab === 'Pencegah Jenayah') kelab = 'Kelab Pencegah Jenayah';
      if (kelab === 'SPBT') kelab = 'Kelab SPBT';
      if (kelab === 'Usahawan Muda') kelab = 'Kelab Usahawan Muda Pendidikan Khas';
      if (kelab === 'Bahasa Inggeris') kelab = 'Persatuan Bahasa Inggeris';
      if (kelab === 'Bahasa Melayu') kelab = 'Persatuan Bahasa Melayu';
      if (kelab === 'Geografi') kelab = 'Persatuan Geografi';
      if (kelab === 'Pendidikan Islam') kelab = 'Persatuan Pendidikan Islam';
      if (kelab === 'PSV') kelab = 'Persatuan PSV';
      if (kelab === 'Sejarah') kelab = 'Persatuan Sejarah';
      if (kelab === 'STEM' || kelab === 'Persatuan STEM (Science, Technology, Engineering, Mathematics)') kelab = 'Persatuan STEM';

      let uniform = s.unitBeruniform;
      if (uniform === 'BSMM') uniform = 'Bulan Sabit Merah Malaysia (BSMM)';
      if (uniform === 'KRS') uniform = 'Kadet Remaja Sekolah (KRS)';
      if (uniform === 'Kadet Remaja Sekolah T6' || uniform === 'KRS T6') uniform = 'Kadet Remaja Sekolah (Tingkatan 6)';
      if (uniform === 'KASPA') uniform = 'Kadet Sekolah Pertahanan Awam (KASPA)';
      if (uniform === 'PPIM') uniform = 'Pergerakan Puteri Islam Malaysia (PPIM)';

      let sukan = s.sukanPermainan;
      let unitId = s.unitId;
      if (unitId === 'sp-petanque-perdana-t6' || sukan === 'Petanque Perdana & T6') {
        const isT6 =
          (s.tingkatanKelas || '').toLowerCase().includes('6') ||
          (s.tingkatanKelas || '').toLowerCase().includes('t6');
        if (isT6) {
          if (unitId === 'sp-petanque-perdana-t6') unitId = 'sp-petanque-tingkatan-6';
          if (sukan === 'Petanque Perdana & T6') sukan = 'Petanque Tingkatan 6';
        } else {
          if (unitId === 'sp-petanque-perdana-t6') unitId = 'sp-petanque-perdana';
          if (sukan === 'Petanque Perdana & T6') sukan = 'Petanque Perdana';
        }
      }

      return { ...s, kelabPersatuan: kelab, unitBeruniform: uniform, sukanPermainan: sukan, unitId };
    });
  } catch (err) {
    console.error('Ralat membaca senarai murid dari localStorage:', err);
    return INITIAL_STUDENTS;
  }
};

export const saveStoredStudents = (students: MuridUnit[]): void => {
  try {
    localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(students));
    // Kemaskini juga bilangan ahli unit secara automatik berdasarkan bilangan murid berdaftar
    syncUnitsMemberCount(students);
  } catch (err) {
    console.error('Ralat menyimpan senarai murid ke localStorage:', err);
  }
};

export const getStudentsByUnitId = (unitId: string): MuridUnit[] => {
  const all = getStoredStudents();
  return all.filter((m) => m.unitId === unitId);
};

export const addStoredStudent = (student: MuridUnit): MuridUnit[] => {
  const all = getStoredStudents();
  const updated = [student, ...all];
  saveStoredStudents(updated);
  return updated;
};

export const updateStoredStudent = (student: MuridUnit): MuridUnit[] => {
  const all = getStoredStudents();
  const updated = all.map((m) => (m.id === student.id ? student : m));
  saveStoredStudents(updated);
  return updated;
};

export const deleteStoredStudent = (studentId: string): MuridUnit[] => {
  const all = getStoredStudents();
  const updated = all.filter((m) => m.id !== studentId);
  saveStoredStudents(updated);
  return updated;
};

export const importStudentsForUnit = (
  unitId: string, 
  newStudents: Omit<MuridUnit, 'id' | 'unitId'>[],
  mode: 'append' | 'replace' = 'append'
): { students: MuridUnit[]; addedCount: number } => {
  const current = getStoredStudents();
  const now = new Date().toISOString();

  const prepared: MuridUnit[] = newStudents.map((s, index) => ({
    id: `m_${unitId}_${Date.now()}_${index}`,
    unitId,
    namaMurid: s.namaMurid.trim(),
    noKp: s.noKp?.trim() || '',
    tingkatanKelas: s.tingkatanKelas?.trim() || 'Tingkatan 1',
    jantina: s.jantina || 'Lelaki',
    jawatan: s.jawatan?.trim() || 'Ahli Aktif',
    tarikhDidaftar: now,
  }));

  let updatedList: MuridUnit[];
  if (mode === 'replace') {
    updatedList = [...current.filter((m) => m.unitId !== unitId), ...prepared];
  } else {
    updatedList = [...prepared, ...current];
  }

  saveStoredStudents(updatedList);
  syncUnitsMemberCount(updatedList);
  return { students: updatedList, addedCount: prepared.length };
};

export const importStudentsMultiUnits = (
  items: { unitId: string; student: Omit<MuridUnit, 'id' | 'unitId'> }[],
  mode: 'append' | 'replace' = 'append'
): { students: MuridUnit[]; addedCount: number } => {
  const current = getStoredStudents();
  const now = new Date().toISOString();

  const prepared: MuridUnit[] = items.map((item, index) => ({
    id: `m_${item.unitId}_${Date.now()}_${index}`,
    unitId: item.unitId,
    namaMurid: item.student.namaMurid.trim(),
    noKp: item.student.noKp?.trim() || '',
    tingkatanKelas: item.student.tingkatanKelas?.trim() || 'Tingkatan 1',
    jantina: item.student.jantina || 'Lelaki',
    jawatan: item.student.jawatan?.trim() || 'Ahli Aktif',
    tarikhDidaftar: now,
    kelabPersatuan: item.student.kelabPersatuan?.trim(),
    unitBeruniform: item.student.unitBeruniform?.trim(),
    sukanPermainan: item.student.sukanPermainan?.trim(),
  }));

  let updatedList: MuridUnit[];
  if (mode === 'replace') {
    updatedList = prepared;
  } else {
    // Elakkan duplikasi tepat (unitId yang sama dan noKp/namaMurid yang sama)
    const existingKeys = new Set(
      current.map((s) => `${s.unitId}__${(s.noKp || s.namaMurid).toLowerCase().trim()}`)
    );
    const nonDuplicates = prepared.filter(
      (p) => !existingKeys.has(`${p.unitId}__${(p.noKp || p.namaMurid).toLowerCase().trim()}`)
    );
    updatedList = [...nonDuplicates, ...current];
  }

  saveStoredStudents(updatedList);
  syncUnitsMemberCount(updatedList);
  return { students: updatedList, addedCount: prepared.length };
};

// Menyelaraskan bilangan ahli dalam unit apabila bilangan murid berubah
export const syncUnitsMemberCount = (students: MuridUnit[]) => {
  try {
    const units = getStoredUnits();
    let hasChanges = false;

    const countByUnitId: Record<string, number> = {};
    students.forEach((s) => {
      countByUnitId[s.unitId] = (countByUnitId[s.unitId] || 0) + 1;
    });

    const updatedUnits = units.map((u) => {
      const actualCount = countByUnitId[u.id] || 0;
      if (actualCount !== u.bilanganAhli) {
        hasChanges = true;
        return { ...u, bilanganAhli: actualCount };
      }
      return u;
    });

    if (hasChanges) {
      localStorage.setItem(STORAGE_KEYS.UNITS, JSON.stringify(updatedUnits));
    }
  } catch (err) {
    console.error('Ralat menyelaraskan bilangan ahli unit:', err);
  }
};

// ==========================================
// PENGURUSAN REKOD AKTIVITI (HANYA DARI DATABASE)
// ==========================================
export const getStoredRecords = (): RekodKokurikulum[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.RECORDS);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.map((rec: RekodKokurikulum) => {
      if (rec.unitId === 'sp-petanque-perdana-t6' || rec.namaUnit === 'Petanque Perdana & T6') {
        return {
          ...rec,
          unitId: 'sp-petanque-perdana',
          namaUnit: 'Petanque Perdana',
        };
      }
      if (rec.unitId === 'kp-stem' || rec.namaUnit === 'Persatuan STEM (Science, Technology, Engineering, Mathematics)') {
        return {
          ...rec,
          namaUnit: 'Persatuan STEM',
        };
      }
      return rec;
    });
  } catch (err) {
    console.error('Ralat membaca rekod dari localStorage:', err);
    return [];
  }
};

export const saveStoredRecords = (records: RekodKokurikulum[]): void => {
  try {
    localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(records));
  } catch (err) {
    console.error('Ralat menyimpan rekod ke localStorage:', err);
  }
};

export const addStoredRecord = (newRecord: RekodKokurikulum): RekodKokurikulum[] => {
  const current = getStoredRecords();
  const updated = [newRecord, ...current];
  saveStoredRecords(updated);
  return updated;
};

export const updateStoredRecord = (updatedRecord: RekodKokurikulum): RekodKokurikulum[] => {
  const current = getStoredRecords();
  const updated = current.map((rec) => (rec.id === updatedRecord.id ? updatedRecord : rec));
  saveStoredRecords(updated);
  return updated;
};

export const deleteStoredRecord = (id: string): RekodKokurikulum[] => {
  const current = getStoredRecords();
  const updated = current.filter((rec) => rec.id !== id);
  saveStoredRecords(updated);
  return updated;
};

export const bulkUpdateRecordStatus = (ids: string[], newStatus: StatusLaporan): RekodKokurikulum[] => {
  const current = getStoredRecords();
  const now = new Date().toISOString();
  const updated = current.map((rec) => {
    if (ids.includes(rec.id)) {
      return {
        ...rec,
        status: newStatus,
        dikemaskiniPada: now,
      };
    }
    return rec;
  });
  saveStoredRecords(updated);
  return updated;
};

// ==========================================
// PENGURUSAN SENARAI GURU (DARI SUPABASE SAHAJA)
// ==========================================
export const getStoredTeachers = (): GuruKokurikulumItem[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TEACHERS);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((t: GuruKokurikulumItem) => {
      if (t.unitId === 'kp-stem' || t.namaUnit === 'Persatuan STEM (Science, Technology, Engineering, Mathematics)') {
        return {
          ...t,
          namaUnit: 'Persatuan STEM',
        };
      }
      return t;
    });
  } catch (err) {
    console.error('Ralat membaca senarai guru dari localStorage:', err);
    return [];
  }
};

export const saveStoredTeachers = (teachers: GuruKokurikulumItem[]): void => {
  try {
    localStorage.setItem(STORAGE_KEYS.TEACHERS, JSON.stringify(teachers));
  } catch (err) {
    console.error('Ralat menyimpan senarai guru ke localStorage:', err);
  }
};

export const addStoredTeacher = (teacher: GuruKokurikulumItem): GuruKokurikulumItem[] => {
  const current = getStoredTeachers();
  const exists = current.some((t) => t.id === teacher.id || (t.nama === teacher.nama && t.unitId === teacher.unitId));
  const updated = exists 
    ? current.map((t) => (t.id === teacher.id || (t.nama === teacher.nama && t.unitId === teacher.unitId)) ? teacher : t)
    : [teacher, ...current];
  saveStoredTeachers(updated);
  return updated;
};

export const updateStoredTeacher = (teacher: GuruKokurikulumItem): GuruKokurikulumItem[] => {
  const current = getStoredTeachers();
  const updated = current.map((t) => (t.id === teacher.id ? teacher : t));
  saveStoredTeachers(updated);
  return updated;
};

export const deleteStoredTeacher = (teacherId: string): GuruKokurikulumItem[] => {
  const current = getStoredTeachers();
  const updated = current.filter((t) => t.id !== teacherId);
  saveStoredTeachers(updated);
  return updated;
};

export const resetToDemoData = (): { 
  units: UnitKokurikulum[]; 
  records: RekodKokurikulum[];
  students: MuridUnit[];
} => {
  saveStoredUnits(INITIAL_UNITS);
  saveStoredRecords(INITIAL_RECORDS);
  saveStoredStudents(INITIAL_STUDENTS);
  return { units: INITIAL_UNITS, records: INITIAL_RECORDS, students: INITIAL_STUDENTS };
};

export const formatTarikhMY = (tarikhStr: string): string => {
  if (!tarikhStr) return '-';
  try {
    const [year, month, day] = tarikhStr.split('-');
    if (!year || !month || !day) return tarikhStr;
    const monthsMalay = [
      'Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun',
      'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'
    ];
    const mIdx = parseInt(month, 10) - 1;
    return `${parseInt(day, 10)} ${monthsMalay[mIdx] || month} ${year}`;
  } catch {
    return tarikhStr;
  }
};
