import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { Navigation } from './components/Navigation';
import { NotificationBanner } from './components/NotificationBanner';
import { TambahRekodForm } from './components/TambahRekodForm';
import { LaporanView } from './components/LaporanView';
import { SenaraiUnitView } from './components/SenaraiUnitView';
import { SenaraiGuruView } from './components/SenaraiGuruView';
import { CarianView } from './components/CarianView';
import { AnalisisDashboard } from './components/AnalisisDashboard';
import { TakwimView } from './components/TakwimView';
import { OPRModal } from './components/OPRModal';
import { BukuLaporanModal } from './components/BukuLaporanModal';
import { ImportMuridModal } from './components/ImportMuridModal';
import { ImportGuruModal, ParsedGuruRow } from './components/ImportGuruModal';
import { SenaraiMuridUnitModal } from './components/SenaraiMuridUnitModal';
import { LoginPage } from './components/LoginPage';
import { 
  UnitKokurikulum, 
  RekodKokurikulum, 
  ActiveTab, 
  StatusLaporan,
  MuridUnit,
  GuruKokurikulumItem,
  SystemSettings
} from './types';
import { 
  getStoredUnits, 
  getStoredRecords, 
  getStoredStudents,
  getStoredTeachers,
  getStoredSystemSettings,
  saveStoredSystemSettings,
  resetStoredSystemSettings,
  DEFAULT_SYSTEM_SETTINGS,
  saveStoredRecords,
  saveStoredStudents,
  saveStoredUnits,
  saveStoredTeachers,
  addStoredRecord, 
  updateStoredRecord, 
  deleteStoredRecord, 
  bulkUpdateRecordStatus,
  addStoredUnit,
  addStoredStudent,
  deleteStoredStudent,
  importStudentsForUnit,
  importStudentsMultiUnits,
  resetToDemoData 
} from './utils/storage';
import { 
  fetchRecordsFromSupabase, 
  fetchStudentsFromSupabase, 
  fetchUnitsFromSupabase,
  fetchTeachersFromSupabase,
  fetchSystemSettingsFromSupabase,
  syncSystemSettingsToSupabase,
  syncRecordToSupabase, 
  deleteRecordFromSupabase,
  syncStudentToSupabase,
  deleteStudentFromSupabase,
  syncUnitToSupabase,
  syncTeacherToSupabase,
  deleteTeacherFromSupabase,
  batchSyncTeachersToSupabase,
  deleteClassesWithoutStudentsFromSupabase,
  syncUnitRenamesInSupabase
} from './services/supabase';

export default function App() {
  const [units, setUnits] = useState<UnitKokurikulum[]>([]);
  const [records, setRecords] = useState<RekodKokurikulum[]>([]);
  const [students, setStudents] = useState<MuridUnit[]>([]);
  const [teachers, setTeachers] = useState<GuruKokurikulumItem[]>([]);
  const [systemSettings, setSystemSettings] = useState<SystemSettings>(() => getStoredSystemSettings());
  const [activeTab, setActiveTab] = useState<ActiveTab>('laporan');
  const [userRole, setUserRole] = useState<'penyelaras' | 'setiausaha'>('penyelaras');
  const [isSukokumLoggedIn, setIsSukokumLoggedIn] = useState<boolean>(() => {
    try {
      return localStorage.getItem('mykokum_sukokum_auth') === 'true';
    } catch {
      return false;
    }
  });

  const handleLoginSuccess = (username: string) => {
    setIsSukokumLoggedIn(true);
    try {
      localStorage.setItem('mykokum_sukokum_auth', 'true');
    } catch (e) {
      console.warn('Storage error:', e);
    }
    showToast(`Log masuk berjaya sebagai ${username}! Semua menu dan ciri pengurusan telah dibuka.`);
    setActiveTab('laporan');
  };

  const handleLogout = () => {
    setIsSukokumLoggedIn(false);
    try {
      localStorage.removeItem('mykokum_sukokum_auth');
    } catch (e) {
      console.warn('Storage error:', e);
    }
    showToast('Anda telah log keluar daripada sesi SU Kokum.');
    if (activeTab !== 'tambah' && activeTab !== 'laporan') {
      setActiveTab('laporan');
    }
  };

  // Modals & Sub-states
  const [editingRecord, setEditingRecord] = useState<RekodKokurikulum | null>(null);
  const [activeOPRRecord, setActiveOPRRecord] = useState<RekodKokurikulum | null>(null);
  const [showBukuLaporan, setShowBukuLaporan] = useState<boolean>(false);
  
  // Import & Senarai Murid / Guru Modals
  const [showImportMurid, setShowImportMurid] = useState<boolean>(false);
  const [showImportGuru, setShowImportGuru] = useState<boolean>(false);
  const [targetUnitForImport, setTargetUnitForImport] = useState<string | undefined>(undefined);
  const [activeUnitForSenaraiMurid, setActiveUnitForSenaraiMurid] = useState<UnitKokurikulum | null>(null);

  const [targetUnitForAdd, setTargetUnitForAdd] = useState<string | undefined>(undefined);
  const [targetUnitFilter, setTargetUnitFilter] = useState<string | undefined>(undefined);
  const [selectedUnitForSenarai, setSelectedUnitForSenarai] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Load from local storage immediately, then check Supabase Cloud
  useEffect(() => {
    const loadedUnits = getStoredUnits();
    const loadedRecords = getStoredRecords();
    const loadedStudents = getStoredStudents();
    const loadedTeachers = getStoredTeachers();
    setUnits(loadedUnits);
    setRecords(loadedRecords);
    setStudents(loadedStudents);
    setTeachers(loadedTeachers);

    // Ambil data sahih dari Supabase Database (Hanya paparkan rekod dari database)
    const loadFromCloud = async () => {
      try {
        const [cloudRecords, cloudStudents, cloudUnits, cloudTeachers, cloudSettings] = await Promise.all([
          fetchRecordsFromSupabase(),
          fetchStudentsFromSupabase(),
          fetchUnitsFromSupabase(),
          fetchTeachersFromSupabase(),
          fetchSystemSettingsFromSupabase(),
        ]);

        if (cloudSettings) {
          setSystemSettings(cloudSettings);
          saveStoredSystemSettings(cloudSettings);
        }

        if (cloudUnits && cloudUnits.length >= 30) {
          setUnits(cloudUnits);
          saveStoredUnits(cloudUnits);
        }

        // Hanya paparkan rekod yang benar-benar wujud dalam pangkalan data
        if (cloudRecords !== null) {
          setRecords(cloudRecords);
          saveStoredRecords(cloudRecords);
        }

        if (cloudStudents && cloudStudents.length > 0) {
          const validStudents = cloudStudents.filter((s) => s.namaMurid && s.namaMurid.trim() !== '');
          setStudents(validStudents);
          saveStoredStudents(validStudents);
        }

        // Jalankan pemadaman kelas tanpa murid dalam database Supabase secara automatik
        deleteClassesWithoutStudentsFromSupabase().catch((err) => {
          console.warn('Pembersihan kelas kosong Supabase:', err);
        });

        // Selaraskan pembaharuan nama unit rasmi (Alam Sekitar, Seni Tari dsb.) di Supabase
        syncUnitRenamesInSupabase().catch((err) => {
          console.warn('Kemaskini nama unit di Supabase:', err);
        });

        // Hanya paparkan rekod senarai guru dari Supabase sahaja
        if (cloudTeachers !== null) {
          setTeachers(cloudTeachers);
          saveStoredTeachers(cloudTeachers);

          // Kemaskini maklumat penyelaras pada senarai unit jika ada padanan guru Supabase
          setUnits((prevUnits) => {
            const updated = prevUnits.map((u) => {
              const ketua = cloudTeachers.find((t) => t.unitId === u.id && t.isKetua);
              const unitTeachers = cloudTeachers.filter((t) => t.unitId === u.id).map((t) => t.nama);
              return {
                ...u,
                guruPenyelaras: ketua ? ketua.nama : (u.guruPenyelaras && u.guruPenyelaras !== 'Belum Ditetapkan' ? u.guruPenyelaras : (unitTeachers[0] || 'Belum Ditetapkan')),
                senaraiGuru: unitTeachers.length > 0 ? unitTeachers : (u.senaraiGuru || []),
              };
            });
            saveStoredUnits(updated);
            return updated;
          });
        }
      } catch (err) {
        console.warn('Perhatian sambungan Supabase:', err);
      }
    };

    loadFromCloud();
  }, []);

  // Kemaskini tajuk halaman & favicon mengikut tetapan nama sistem dan logo
  useEffect(() => {
    const sysName = systemSettings.namaSistem || DEFAULT_SYSTEM_SETTINGS.namaSistem;
    const schName = systemSettings.namaSekolah || DEFAULT_SYSTEM_SETTINGS.namaSekolah;
    const sesi = systemSettings.sesiLabel || '';
    document.title = `${sysName} | Pengurusan Kokurikulum ${schName}${sesi ? ` (${sesi})` : ''}`;

    const faviconLink = document.querySelector<HTMLLinkElement>("link[rel='icon']");
    if (faviconLink) {
      faviconLink.href = systemSettings.logoUrl || '/logo_smkm.png';
    }
  }, [systemSettings]);

  const handleSaveSystemSettings = async (newSettings: SystemSettings) => {
    const saved = saveStoredSystemSettings(newSettings);
    setSystemSettings(saved);
    const synced = await syncSystemSettingsToSupabase(saved);
    if (synced) {
      showToast(`Tetapan "${saved.namaSistem}" berjaya disimpan dan disegerakkan ke Supabase.`);
    } else {
      showToast(`Tetapan "${saved.namaSistem}" berjaya disimpan.`);
    }
  };

  const handleResetSystemSettings = async () => {
    const resetVal = resetStoredSystemSettings();
    setSystemSettings(resetVal);
    await syncSystemSettingsToSupabase(resetVal);
    showToast('Logo dan nama sistem ditetapkan semula ke tetapan asal.');
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // Handle Save Record (Add or Edit)
  const handleSaveRecord = (recordToSave: RekodKokurikulum) => {
    if (editingRecord) {
      const updated = updateStoredRecord(recordToSave);
      setRecords(updated);
      setEditingRecord(null);
      showToast(`Rekod "${recordToSave.tajukAktiviti}" berjaya dikemaskini.`);
    } else {
      const updated = addStoredRecord(recordToSave);
      setRecords(updated);
      showToast(`Rekod "${recordToSave.tajukAktiviti}" berjaya disimpan ke dalam sistem.`);
    }

    // Segerak ke Supabase Cloud di latar belakang
    syncRecordToSupabase(recordToSave).catch((err) => {
      console.warn('Sync Supabase Rekod tertunda:', err);
    });

    setActiveTab('laporan');
    setTargetUnitForAdd(undefined);
  };

  // Handle Delete Record
  const handleDeleteRecord = (id: string) => {
    const updated = deleteStoredRecord(id);
    setRecords(updated);
    deleteRecordFromSupabase(id).catch((err) => {
      console.warn('Padam Supabase Rekod tertunda:', err);
    });
    showToast('Rekod aktiviti berjaya dipadamkan.');
  };

  // Handle Bulk Status Update
  const handleBulkUpdate = (recordIds: string[], newStatus: StatusLaporan) => {
    const updated = bulkUpdateRecordStatus(recordIds, newStatus);
    setRecords(updated);
    showToast(`Status bagi ${recordIds.length} rekod telah dikemaskini kepada "${newStatus}".`);
  };

  // Handle Add New Unit
  const handleAddUnit = (newUnit: UnitKokurikulum) => {
    const updated = addStoredUnit(newUnit);
    setUnits(updated);
    syncUnitToSupabase(newUnit).catch((err) => {
      console.warn('Sync Supabase Unit tertunda:', err);
    });
    showToast(`Unit "${newUnit.nama}" berjaya didaftarkan di SMK Madai.`);
  };

  // Handle Import Students
  const handleImportStudents = (
    unitId: string, 
    newStudents: Omit<MuridUnit, 'id' | 'unitId'>[], 
    mode: 'append' | 'replace'
  ) => {
    const res = importStudentsForUnit(unitId, newStudents, mode);
    setStudents(res.students);
    // Reload updated units to reflect synced member counts
    const updatedUnits = getStoredUnits();
    setUnits(updatedUnits);
    const targetUnit = updatedUnits.find((u) => u.id === unitId);
    showToast(`Berjaya menyimpan ${res.addedCount} orang murid untuk unit "${targetUnit?.nama || 'Kokurikulum'}".`);
  };

  // Handle Multi-Unit Student Import (Format: Nama, No KP, Kelas, Kelab, Uniform, Sukan)
  const handleImportMultiUnits = (
    items: { unitId: string; student: Omit<MuridUnit, 'id' | 'unitId'> }[],
    mode: 'append' | 'replace',
    uniqueStudentCount: number
  ) => {
    const res = importStudentsMultiUnits(items, mode);
    setStudents(res.students);
    const updatedUnits = getStoredUnits();
    setUnits(updatedUnits);
    showToast(
      `Berjaya mengimport ${uniqueStudentCount} orang murid (${res.addedCount} pendaftaran unit kokurikulum SMK Madai).`
    );
  };

  // Handle Single Student Add
  const handleAddStudent = (student: MuridUnit) => {
    const updated = addStoredStudent(student);
    setStudents(updated);
    const updatedUnits = getStoredUnits();
    setUnits(updatedUnits);
    syncStudentToSupabase(student).catch((err) => {
      console.warn('Sync Supabase Murid tertunda:', err);
    });
    showToast(`Murid "${student.namaMurid}" berjaya didaftarkan.`);
  };

  // Handle Single Student Delete
  const handleDeleteStudent = (studentId: string) => {
    const updated = deleteStoredStudent(studentId);
    setStudents(updated);
    const updatedUnits = getStoredUnits();
    setUnits(updatedUnits);
    deleteStudentFromSupabase(studentId).catch((err) => {
      console.warn('Padam Supabase Murid tertunda:', err);
    });
    showToast('Rekod murid berjaya dipadamkan.');
  };

  // Handle Quick Record For Specific Unit
  const handleSelectUnitForRecord = (unitId: string) => {
    setTargetUnitForAdd(unitId);
    setEditingRecord(null);
    setActiveTab('tambah');
  };

  // Handle Edit Record Action
  const handleStartEdit = (record: RekodKokurikulum) => {
    setEditingRecord(record);
    setActiveTab('tambah');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Handle Reset Data
  const handleResetData = () => {
    const demo = resetToDemoData();
    setUnits(demo.units);
    setRecords(demo.records);
    setStudents(demo.students);
    setEditingRecord(null);
    setActiveTab('laporan');
    showToast('Data contoh rasmi SMK Madai 2027 berjaya dimuatkan semula.');
  };

  // Handle Import Guru - Segerak ke Supabase
  const handleImportGuru = async (
    assignments: ParsedGuruRow[],
    mode: 'replace' | 'append'
  ) => {
    const newGuruItems: GuruKokurikulumItem[] = assignments.map((a, idx) => {
      const targetUnit = units.find((u) => u.id === a.unitIdMatched);
      const isKetua = a.peranan === 'Ketua Penyelaras / Penasihat';
      const isPenolong = a.peranan === 'Penolong Penyelaras / Penasihat';
      let jawatanLabel = isKetua
        ? `Guru Penyelaras ${targetUnit?.nama || ''}`
        : isPenolong
        ? `Penolong Penyelaras ${targetUnit?.nama || ''}`
        : 'Guru Penasihat';
      if (a.jawatanLain && a.jawatanLain.trim() !== '' && a.jawatanLain !== '-') {
        jawatanLabel = `${jawatanLabel} • ${a.jawatanLain}`;
      }

      return {
        id: `guru_${a.unitIdMatched}_${a.namaGuru.toLowerCase().replace(/[^a-zA-Z0-9_]/g, '_')}_${Date.now()}_${idx}`,
        nama: a.namaGuru,
        unitId: a.unitIdMatched,
        namaUnit: targetUnit?.nama || a.unitDetected || 'Unit Kokurikulum',
        kategoriUnit: targetUnit?.kategori || a.kategoriUnit || 'Kelab & Persatuan',
        peranan: a.peranan,
        isKetua: isKetua,
        rekodDirekodCount: 0,
        jawatan: jawatanLabel,
        sesi: a.sesi,
        jawatanLain: a.jawatanLain,
        noTelefon: a.noTelefon,
        emel: a.emel,
        sumber: 'supabase',
      };
    });

    let updatedTeachers = [...teachers];
    if (mode === 'replace') {
      const affectedUnitIds = new Set(assignments.map((a) => a.unitIdMatched));
      updatedTeachers = [
        ...updatedTeachers.filter((t) => !affectedUnitIds.has(t.unitId)),
        ...newGuruItems,
      ];
    } else {
      newGuruItems.forEach((ng) => {
        const idx = updatedTeachers.findIndex((t) => t.nama.toLowerCase() === ng.nama.toLowerCase() && t.unitId === ng.unitId);
        if (idx !== -1) {
          updatedTeachers[idx] = ng;
        } else {
          updatedTeachers.push(ng);
        }
      });
    }

    setTeachers(updatedTeachers);
    saveStoredTeachers(updatedTeachers);

    // Kemaskini units
    let updatedUnits = [...units];
    assignments.forEach((a) => {
      const unitIndex = updatedUnits.findIndex((u) => u.id === a.unitIdMatched);
      if (unitIndex !== -1) {
        const targetUnit = updatedUnits[unitIndex];
        const currentSenarai = targetUnit.senaraiGuru || [];
        const newSenarai = mode === 'replace'
          ? [a.namaGuru]
          : Array.from(new Set([...currentSenarai, a.namaGuru]));

        updatedUnits[unitIndex] = {
          ...targetUnit,
          guruPenyelaras: (a.peranan === 'Ketua Penyelaras / Penasihat' || mode === 'replace')
            ? a.namaGuru
            : targetUnit.guruPenyelaras,
          senaraiGuru: newSenarai,
        };
      }
    });

    setUnits(updatedUnits);
    saveStoredUnits(updatedUnits);

    showToast(`${assignments.length} Guru berjaya diimport dan disegerakkan ke Supabase Cloud.`);
    setShowImportGuru(false);

    // Muat naik pukal ke Supabase
    try {
      await batchSyncTeachersToSupabase(newGuruItems);
    } catch (err) {
      console.warn('Ralat segerak pukal guru ke Supabase:', err);
    }
  };

  // Handle Save Guru (Tambah atau Kemas Kini) - Terus ke Supabase
  const handleSaveGuru = async (guruToSave: GuruKokurikulumItem) => {
    const exists = teachers.some((t) => t.id === guruToSave.id);
    const updatedTeachers = exists
      ? teachers.map((t) => (t.id === guruToSave.id ? guruToSave : t))
      : [guruToSave, ...teachers];
    setTeachers(updatedTeachers);
    saveStoredTeachers(updatedTeachers);

    // Kemaskini unit berkaitan
    setUnits((prevUnits) => {
      const updated = prevUnits.map((u) => {
        if (u.id === guruToSave.unitId) {
          const currentList = u.senaraiGuru || [];
          const newList = Array.from(new Set([...currentList, guruToSave.nama]));
          return {
            ...u,
            guruPenyelaras: guruToSave.isKetua ? guruToSave.nama : u.guruPenyelaras,
            senaraiGuru: newList,
          };
        }
        return u;
      });
      saveStoredUnits(updated);
      return updated;
    });

    showToast(`Maklumat guru "${guruToSave.nama}" berjaya disimpan ke Supabase.`);

    try {
      await syncTeacherToSupabase(guruToSave);
    } catch (err) {
      console.warn('Ralat segerak guru ke Supabase:', err);
    }
  };

  // Handle Delete Guru - Padam dari Supabase
  const handleDeleteGuru = async (guruToDelete: GuruKokurikulumItem) => {
    const updatedTeachers = teachers.filter((t) => t.id !== guruToDelete.id);
    setTeachers(updatedTeachers);
    saveStoredTeachers(updatedTeachers);

    // Kemaskini unit berkaitan
    setUnits((prevUnits) => {
      const updated = prevUnits.map((u) => {
        if (u.id === guruToDelete.unitId) {
          const newList = (u.senaraiGuru || []).filter((g) => g !== guruToDelete.nama);
          return {
            ...u,
            guruPenyelaras: u.guruPenyelaras === guruToDelete.nama ? (newList[0] || 'Belum Ditetapkan') : u.guruPenyelaras,
            senaraiGuru: newList,
          };
        }
        return u;
      });
      saveStoredUnits(updated);
      return updated;
    });

    showToast(`Rekod guru "${guruToDelete.nama}" telah dipadam daripada Supabase.`);

    try {
      await deleteTeacherFromSupabase(guruToDelete);
    } catch (err) {
      console.warn('Ralat memadam guru di Supabase:', err);
    }
  };

  // Handle Refresh Guru from Supabase
  const handleRefreshGuruFromSupabase = async () => {
    const cloudTeachers = await fetchTeachersFromSupabase();
    if (cloudTeachers !== null) {
      setTeachers(cloudTeachers);
      saveStoredTeachers(cloudTeachers);
      showToast(`${cloudTeachers.length} rekod guru berjaya disegerakkan daripada Supabase.`);
    }
  };

  // Handle Update Single Unit
  const handleUpdateUnit = async (updatedUnit: UnitKokurikulum) => {
    const updatedList = units.map((u) => (u.id === updatedUnit.id ? updatedUnit : u));
    setUnits(updatedList);
    saveStoredUnits(updatedList);

    try {
      await syncUnitToSupabase(updatedUnit);
    } catch (err) {
      console.warn('Sync unit error:', err);
    }

    showToast(`Maklumat ${updatedUnit.nama} berjaya dikemas kini!`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl text-xs font-semibold flex items-center gap-2 border border-slate-700 animate-fadeIn no-print">
          <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Aplikasi */}
      <Header
        records={records}
        units={units}
        systemSettings={systemSettings}
        isSukokumLoggedIn={isSukokumLoggedIn}
        onOpenLogin={() => setActiveTab('login')}
        onOpenSettings={() => setActiveTab('login')}
        onLogout={handleLogout}
        onOpenBukuLaporan={() => {
          if (!isSukokumLoggedIn) {
            showToast('Sila log masuk sebagai SU Kokum untuk menjana Buku Laporan.');
            setActiveTab('login');
            return;
          }
          setShowBukuLaporan(true);
        }}
        onOpenImportMurid={() => {
          if (!isSukokumLoggedIn) {
            showToast('Sila log masuk sebagai SU Kokum untuk import murid.');
            setActiveTab('login');
            return;
          }
          setTargetUnitForImport(undefined);
          setShowImportMurid(true);
        }}
        onOpenImportGuru={() => {
          if (!isSukokumLoggedIn) {
            showToast('Sila log masuk sebagai SU Kokum untuk import guru.');
            setActiveTab('login');
            return;
          }
          setShowImportGuru(true);
        }}
      />

      {/* Navigasi Utama */}
      <Navigation
        activeTab={activeTab}
        setActiveTab={(tab) => {
          if (tab !== 'tambah') {
            setEditingRecord(null);
          }
          setActiveTab(tab);
        }}
        recordCount={records.length}
        unitCount={units.length}
        isSukokumLoggedIn={isSukokumLoggedIn}
      />

      {/* Main App Container */}
      <main className={`flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 ${(activeOPRRecord || showBukuLaporan) ? 'no-print' : ''}`}>
        
        {/* Automated Reminder Banner */}
        <NotificationBanner
          records={records}
          onEditRecord={handleStartEdit}
        />

        {/* Tab 1: Tambah / Kemaskini Rekod */}
        {activeTab === 'tambah' && (
          <TambahRekodForm
            units={units}
            students={students}
            teachers={teachers}
            isSukokumLoggedIn={isSukokumLoggedIn}
            onOpenImportForUnit={(unitId) => {
              if (!isSukokumLoggedIn) {
                showToast('Sila log masuk sebagai SU Kokum untuk import murid.');
                setActiveTab('login');
                return;
              }
              setTargetUnitForImport(unitId);
              setShowImportMurid(true);
            }}
            onSaveRecord={handleSaveRecord}
            onSaveTeacher={handleSaveGuru}
            onCancel={() => {
              setEditingRecord(null);
              setActiveTab('laporan');
            }}
            editingRecord={editingRecord}
            defaultUnitId={targetUnitForAdd}
          />
        )}

        {/* Tab 2: Laporan Aktiviti & OPR */}
        {activeTab === 'laporan' && (
          <LaporanView
            records={records}
            units={units}
            isSukokumLoggedIn={isSukokumLoggedIn}
            onOpenOPR={(record) => setActiveOPRRecord(record)}
            onEditRecord={handleStartEdit}
            onDeleteRecord={handleDeleteRecord}
            onNavigateTambah={(unitId) => {
              setTargetUnitForAdd(unitId);
              setEditingRecord(null);
              setActiveTab('tambah');
            }}
            onOpenBukuLaporan={() => {
              if (!isSukokumLoggedIn) {
                showToast('Sila log masuk sebagai SU Kokum untuk menjana Buku Laporan.');
                setActiveTab('login');
                return;
              }
              setShowBukuLaporan(true);
            }}
            initialFilterUnitId={targetUnitFilter}
          />
        )}

        {/* Tab 3: Senarai Murid Mengikut Unit Kokurikulum (SU Kokum sahaja) */}
        {isSukokumLoggedIn && activeTab === 'senarai' && (
          <SenaraiUnitView
            units={units}
            records={records}
            students={students}
            isSukokumLoggedIn={isSukokumLoggedIn}
            initialUnitId={selectedUnitForSenarai}
            onAddStudent={handleAddStudent}
            onDeleteStudent={handleDeleteStudent}
            onOpenImportMurid={(unitId) => {
              if (!isSukokumLoggedIn) {
                showToast('Sila log masuk sebagai SU Kokum untuk import murid.');
                setActiveTab('login');
                return;
              }
              setTargetUnitForImport(unitId);
              setShowImportMurid(true);
            }}
          />
        )}

        {/* Tab 4: Senarai Guru Kokurikulum (SU Kokum sahaja) */}
        {isSukokumLoggedIn && activeTab === 'guru' && (
          <SenaraiGuruView
            units={units}
            records={records}
            teachers={teachers}
            isSukokumLoggedIn={isSukokumLoggedIn}
            onOpenImportGuru={() => {
              if (!isSukokumLoggedIn) {
                showToast('Sila log masuk sebagai SU Kokum untuk import guru.');
                setActiveTab('login');
                return;
              }
              setShowImportGuru(true);
            }}
            onSelectUnit={(unitId) => {
              setTargetUnitFilter(unitId);
              setActiveTab('senarai');
            }}
            onUpdateUnit={handleUpdateUnit}
            onSaveGuru={handleSaveGuru}
            onDeleteGuru={handleDeleteGuru}
            onRefreshFromSupabase={handleRefreshGuruFromSupabase}
          />
        )}

        {/* Tab 5: Analisis SU Kokum (SU Kokum sahaja) */}
        {isSukokumLoggedIn && activeTab === 'analisis' && (
          <AnalisisDashboard
            records={records}
            units={units}
            students={students}
            isSukokumLoggedIn={isSukokumLoggedIn}
            onOpenBukuLaporan={() => {
              if (!isSukokumLoggedIn) {
                showToast('Sila log masuk sebagai SU Kokum untuk menjana Buku Laporan.');
                setActiveTab('login');
                return;
              }
              setShowBukuLaporan(true);
            }}
            onSelectUnit={(unitId) => {
              setSelectedUnitForSenarai(unitId);
              setActiveTab('senarai');
            }}
          />
        )}

        {/* Tab 6: Takwim Kokurikulum (SU Kokum sahaja) */}
        {isSukokumLoggedIn && activeTab === 'takwim' && (
          <TakwimView
            records={records}
            units={units}
            onNavigateTambah={(unitId) => {
              setTargetUnitForAdd(unitId);
              setEditingRecord(null);
              setActiveTab('tambah');
            }}
            onOpenOPR={(record) => setActiveOPRRecord(record)}
          />
        )}

        {/* Tab 7: Carian Pantas Rekod (SU Kokum sahaja) */}
        {isSukokumLoggedIn && activeTab === 'carian' && (
          <CarianView
            records={records}
            units={units}
            onOpenOPR={(record) => setActiveOPRRecord(record)}
            onEditRecord={handleStartEdit}
            onDeleteRecord={handleDeleteRecord}
          />
        )}

        {/* Tab 8: Log Masuk & Tetapan Akaun SU Kokum */}
        {activeTab === 'login' && (
          <LoginPage
            isLoggedIn={isSukokumLoggedIn}
            systemSettings={systemSettings}
            onSaveSystemSettings={handleSaveSystemSettings}
            onResetSystemSettings={handleResetSystemSettings}
            onLoginSuccess={handleLoginSuccess}
            onLogout={handleLogout}
            onNavigateLaporan={() => setActiveTab('laporan')}
            onCancel={() => setActiveTab('laporan')}
          />
        )}

      </main>

      {/* MODAL 1: OPR Automatik (One Page Report) */}
      {activeOPRRecord && (
        <OPRModal
          record={activeOPRRecord}
          systemSettings={systemSettings}
          onClose={() => setActiveOPRRecord(null)}
        />
      )}

      {/* MODAL 2: Buku Laporan Tahunan Kokurikulum 2027 */}
      {showBukuLaporan && isSukokumLoggedIn && (
        <BukuLaporanModal
          records={records}
          units={units}
          systemSettings={systemSettings}
          onClose={() => setShowBukuLaporan(false)}
        />
      )}

      {/* MODAL 3: Import Senarai Murid SMK Madai */}
      {showImportMurid && isSukokumLoggedIn && (
        <ImportMuridModal
          units={units}
          selectedUnitId={targetUnitForImport}
          onClose={() => setShowImportMurid(false)}
          onImportStudents={handleImportStudents}
          onImportMultiUnits={handleImportMultiUnits}
          onImportComplete={(unitId, count) => {
            // Callback after successful import
          }}
        />
      )}

      {/* MODAL 4: Import Senarai Guru Penasihat Kokurikulum */}
      {showImportGuru && isSukokumLoggedIn && (
        <ImportGuruModal
          units={units}
          onClose={() => setShowImportGuru(false)}
          onImportGuru={handleImportGuru}
        />
      )}

      {/* MODAL 5: Paparan & Pengurusan Senarai Murid Unit */}
      {activeUnitForSenaraiMurid && (
        <SenaraiMuridUnitModal
          unit={activeUnitForSenaraiMurid}
          students={students.filter((s) => s.unitId === activeUnitForSenaraiMurid.id)}
          isSukokumLoggedIn={isSukokumLoggedIn}
          onClose={() => setActiveUnitForSenaraiMurid(null)}
          onAddStudent={(newStudent) => {
            if (!isSukokumLoggedIn) {
              showToast('Sila log masuk sebagai SU Kokum untuk menambah murid.');
              setActiveTab('login');
              return;
            }
            handleAddStudent(newStudent);
          }}
          onDeleteStudent={(studentId) => {
            if (!isSukokumLoggedIn) {
              showToast('Sila log masuk sebagai SU Kokum untuk memadam murid.');
              setActiveTab('login');
              return;
            }
            handleDeleteStudent(studentId);
          }}
          onOpenImportForUnit={(unitId) => {
            if (!isSukokumLoggedIn) {
              showToast('Sila log masuk sebagai SU Kokum untuk import murid.');
              setActiveTab('login');
              return;
            }
            setTargetUnitForImport(unitId);
            setShowImportMurid(true);
          }}
        />
      )}

      {/* Footer Aplikasi */}
      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500 no-print">
        <div className="max-w-7xl mx-auto px-4 space-y-1">
          <p className="font-semibold text-slate-700">
            {systemSettings.namaSistem || 'MyKokum+'} © 2027 — Sistem Pengurusan Kokurikulum {systemSettings.namaSekolah || 'SMK Madai'}
          </p>
          <p className="text-slate-400 text-[11px]">
            Direka khas untuk Guru Penyelaras Unit & Setiausaha Kokurikulum {systemSettings.namaSekolah || 'SMK Madai'}
          </p>
        </div>
      </footer>

    </div>
  );
}
