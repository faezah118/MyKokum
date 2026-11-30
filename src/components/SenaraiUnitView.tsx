import React, { useState, useMemo, useEffect } from 'react';
import { 
  Users, 
  Search, 
  Filter, 
  Download, 
  Printer, 
  Plus, 
  Trash2, 
  FileSpreadsheet, 
  Shield, 
  Trophy, 
  BookMarked, 
  CheckCircle2, 
  AlertCircle, 
  ChevronDown,
  Layers,
  GraduationCap,
  Calendar,
  Clock,
  MapPin,
  X,
  Check
} from 'lucide-react';
import { UnitKokurikulum, MuridUnit, KategoriUnit } from '../types';
import { deleteClassesWithoutStudentsFromSupabase } from '../services/supabase';

interface SenaraiUnitViewProps {
  units: UnitKokurikulum[];
  records?: any[];
  students: MuridUnit[];
  isSukokumLoggedIn?: boolean;
  onAddUnit?: (unit: UnitKokurikulum) => void;
  onSelectUnitForRecord?: (unitId: string) => void;
  onFilterRecordsByUnit?: (unitId: string) => void;
  onOpenImportMurid?: (unitId?: string) => void;
  onOpenSenaraiMurid?: (unit: UnitKokurikulum) => void;
  onAddStudent?: (student: MuridUnit) => void;
  onDeleteStudent?: (studentId: string) => void;
  initialUnitId?: string;
}

export const SenaraiUnitView: React.FC<SenaraiUnitViewProps> = ({
  units,
  students,
  isSukokumLoggedIn = false,
  onOpenImportMurid,
  onAddStudent,
  onDeleteStudent,
  initialUnitId,
}) => {
  // 1. State Drop-down Unit & Kelas
  const [selectedUnitId, setSelectedUnitId] = useState<string>(
    initialUnitId || units[0]?.id || ''
  );
  const [selectedKelas, setSelectedKelas] = useState<string>('SEMUA');
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  // State Tambah Murid Baharu (SU Kokum)
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [newNama, setNewNama] = useState<string>('');
  const [newNoKp, setNewNoKp] = useState<string>('');
  const [newKelas, setNewKelas] = useState<string>('4 Cemerlang');
  const [newJantina, setNewJantina] = useState<'Lelaki' | 'Perempuan'>('Lelaki');
  const [newJawatan, setNewJawatan] = useState<string>('Ahli Aktif');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [isCleaningClasses, setIsCleaningClasses] = useState<boolean>(false);
  const [cleanupNotice, setCleanupNotice] = useState<string | null>(null);

  // Fungsi padam kelas yang tidak mempunyai murid dalam database Supabase
  const handleCleanEmptyClasses = async () => {
    setIsCleaningClasses(true);
    setCleanupNotice(null);
    try {
      const res = await deleteClassesWithoutStudentsFromSupabase();
      setCleanupNotice(res.message);
      setTimeout(() => {
        setCleanupNotice(null);
      }, 6000);
    } catch {
      setCleanupNotice('Ralat semasa menjalankan pemadaman kelas tanpa murid di Supabase.');
      setTimeout(() => {
        setCleanupNotice(null);
      }, 6000);
    } finally {
      setIsCleaningClasses(false);
    }
  };

  // Sync initialUnitId sekiranya berubah dari luar
  useEffect(() => {
    if (initialUnitId && units.some((u) => u.id === initialUnitId)) {
      setSelectedUnitId(initialUnitId);
      setSelectedKelas('SEMUA');
    }
  }, [initialUnitId, units]);

  // Unit yang sedang dipilih
  const currentUnit = useMemo(() => {
    return units.find((u) => u.id === selectedUnitId) || units[0];
  }, [units, selectedUnitId]);

  // Dapatkan semua murid di bawah unit yang dipilih
  const unitStudents = useMemo(() => {
    if (!currentUnit) return [];
    const targetId = currentUnit.id;
    const targetName = currentUnit.nama.toLowerCase().trim();

    const seen = new Set<string>();
    const list: MuridUnit[] = [];

    students.forEach((s) => {
      const isDirectMatch = s.unitId === targetId;
      const isAssignedMatch =
        (currentUnit.kategori === 'Unit Beruniform' && s.unitBeruniform?.toLowerCase().trim() === targetName) ||
        (currentUnit.kategori === 'Kelab & Persatuan' && s.kelabPersatuan?.toLowerCase().trim() === targetName) ||
        (currentUnit.kategori === 'Sukan & Permainan' && s.sukanPermainan?.toLowerCase().trim() === targetName);

      if (isDirectMatch || isAssignedMatch) {
        const key = `${(s.namaMurid || '').toLowerCase().trim()}__${(s.tingkatanKelas || '').toLowerCase().trim()}`;
        if (!seen.has(key)) {
          seen.add(key);
          list.push(s);
        }
      }
    });

    // Susun mengikut kelas dan nama
    list.sort((a, b) => 
      (a.tingkatanKelas || '').localeCompare(b.tingkatanKelas || '', undefined, { numeric: true }) ||
      (a.namaMurid || '').localeCompare(b.namaMurid || '')
    );

    return list;
  }, [students, currentUnit]);

  // Dapatkan HANYA senarai kelas yang benar-benar mempunyai murid berdaftar dalam pangkalan data
  // Kelas yang tidak mempunyai murid dipadam secara automatik dan tidak dipaparkan
  const allClasses = useMemo(() => {
    const classSet = new Set<string>();
    students.forEach((s) => {
      const k = (s.tingkatanKelas || '').trim();
      const n = (s.namaMurid || '').trim();
      if (k && n) {
        classSet.add(k);
      }
    });

    return Array.from(classSet).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [students]);

  // Senarai kelas yang mempunyai murid dalam unit semasa (Sifar Kelas Kosong)
  const unitClasses = useMemo(() => {
    const classCounts = new Map<string, number>();
    unitStudents.forEach((s) => {
      const k = (s.tingkatanKelas || '').trim();
      const n = (s.namaMurid || '').trim();
      if (k && n) {
        classCounts.set(k, (classCounts.get(k) || 0) + 1);
      }
    });

    return Array.from(classCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  }, [unitStudents]);

  // Sekiranya kelas terpilih tiada murid dalam unit ini, setkan semula kepada 'SEMUA'
  useEffect(() => {
    if (selectedKelas !== 'SEMUA' && !unitClasses.some((c) => c.name === selectedKelas)) {
      setSelectedKelas('SEMUA');
    }
  }, [unitClasses, selectedKelas]);

  // Murid yang ditapis mengikut kelas dan carian
  const filteredStudents = useMemo(() => {
    return unitStudents.filter((s) => {
      const matchKelas = selectedKelas === 'SEMUA' || s.tingkatanKelas === selectedKelas;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        s.namaMurid.toLowerCase().includes(q) ||
        (s.noKp && s.noKp.toLowerCase().includes(q));
      return matchKelas && matchSearch;
    });
  }, [unitStudents, selectedKelas, searchQuery]);

  // Muat Turun CSV Senarai Murid Unit yang Dipilih
  const handleDownloadCSV = () => {
    if (!currentUnit || filteredStudents.length === 0) return;

    const headers = ['Bil', 'Nama Murid', 'No. Kad Pengenalan', 'Kelas', 'Jantina', 'Nama Unit', 'Kategori', 'Jawatan'];
    const csvLines = [headers.join(',')];

    filteredStudents.forEach((s, idx) => {
      const escape = (val: string) => `"${(val || '').replace(/"/g, '""')}"`;
      csvLines.push([
        idx + 1,
        escape(s.namaMurid),
        escape(s.noKp || '-'),
        escape(s.tingkatanKelas),
        escape(s.jantina || 'Lelaki'),
        escape(currentUnit.nama),
        escape(currentUnit.kategori),
        escape(s.jawatan || 'Ahli Aktif'),
      ].join(','));
    });

    const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const cleanUnit = currentUnit.nama.replace(/\s+/g, '_');
    const classTag = selectedKelas === 'SEMUA' ? 'Semua_Kelas' : selectedKelas.replace(/\s+/g, '_');
    link.setAttribute('download', `senarai_murid_${cleanUnit}_${classTag}_2027.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Cetak Senarai Murid / Borang Kehadiran
  const handlePrint = () => {
    window.print();
  };

  // Tambah murid secara manual
  const handleAddStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNama.trim() || !currentUnit) return;

    const newStudentItem: MuridUnit = {
      id: `m_${currentUnit.id}_${Date.now()}`,
      unitId: currentUnit.id,
      namaMurid: newNama.trim(),
      noKp: newNoKp.trim(),
      tingkatanKelas: newKelas.trim(),
      jantina: newJantina,
      jawatan: newJawatan.trim() || 'Ahli Aktif',
      tarikhDidaftar: new Date().toISOString(),
      unitBeruniform: currentUnit.kategori === 'Unit Beruniform' ? currentUnit.nama : undefined,
      kelabPersatuan: currentUnit.kategori === 'Kelab & Persatuan' ? currentUnit.nama : undefined,
      sukanPermainan: currentUnit.kategori === 'Sukan & Permainan' ? currentUnit.nama : undefined,
    };

    if (onAddStudent) {
      onAddStudent(newStudentItem);
    }

    setNewNama('');
    setNewNoKp('');
    setShowAddForm(false);
  };

  // Padam murid
  const handleDelete = (studentId: string) => {
    if (onDeleteStudent) {
      onDeleteStudent(studentId);
    }
    setDeleteConfirmId(null);
  };

  // Kategori Icon
  const CategoryIcon = 
    currentUnit?.kategori === 'Unit Beruniform' 
      ? Shield 
      : currentUnit?.kategori === 'Sukan & Permainan' 
      ? Trophy 
      : BookMarked;

  const categoryColorClass =
    currentUnit?.kategori === 'Unit Beruniform'
      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
      : currentUnit?.kategori === 'Sukan & Permainan'
      ? 'bg-rose-50 text-rose-800 border-rose-200'
      : 'bg-blue-50 text-blue-800 border-blue-200';

  return (
    <div className="space-y-6">
      
      {/* 1. HEADER UTAMA (SENARAI MURID) */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 rounded-2xl shadow-sm border border-slate-800 no-print">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-400/30">
                Pangkalan Data Murid Kokurikulum 2027
              </span>
              <span className="text-xs text-slate-400">SMK Madai</span>
            </div>
            <h2 className="text-2xl font-bold mt-1.5 tracking-tight flex items-center gap-2.5">
              <Users className="w-6 h-6 text-blue-400" />
              <span>Senarai Murid Mengikut Unit Kokurikulum</span>
            </h2>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Pilih unit kokurikulum dan kelas melalui drop-down di bawah untuk melihat, mencetak, atau memuat turun senarai nama murid, nombor kad pengenalan, dan kelas yang berdaftar.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {isSukokumLoggedIn && onOpenImportMurid && (
              <button
                type="button"
                onClick={() => onOpenImportMurid(currentUnit?.id)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Import Senarai Murid (CSV)</span>
              </button>
            )}

            {isSukokumLoggedIn && (
              <button
                type="button"
                onClick={handleCleanEmptyClasses}
                disabled={isCleaningClasses}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-rose-900 text-slate-200 hover:text-white text-xs font-bold border border-slate-700 transition-all cursor-pointer disabled:opacity-50"
                title="Padam kelas yang tidak mempunyai sebarang murid dalam pangkalan data Supabase"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                <span>{isCleaningClasses ? 'Sedang Memadam...' : 'Padam Kelas Tanpa Murid (Supabase)'}</span>
              </button>
            )}

            {isSukokumLoggedIn && (
              <button
                type="button"
                onClick={() => setShowAddForm(!showAddForm)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-700 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4 text-emerald-400" />
                <span>+ Tambah Murid</span>
              </button>
            )}
          </div>
        </div>

        {/* Notis Pembersihan Kelas Supabase */}
        {cleanupNotice && (
          <div className="mt-4 p-3.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-semibold flex items-center justify-between animate-fadeIn">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{cleanupNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setCleanupNotice(null)}
              className="text-emerald-300 hover:text-white p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* 2. BAR KAWALAN DIPERMUDAHKAN (DUA DROP-DOWN: UNIT & KELAS) */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4 no-print">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <Filter className="w-4 h-4 text-blue-600" />
            <span>Pilihan Unit Kokurikulum & Kelas:</span>
          </span>
          <span className="text-[11px] font-semibold text-slate-500">
            {filteredStudents.length} daripada {unitStudents.length} orang murid dipaparkan
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
          
          {/* Drop-down 1: Pilihan Nama Unit */}
          <div className="lg:col-span-5 space-y-1">
            <label className="block text-[11px] font-extrabold text-slate-700 uppercase tracking-wider">
              1. Pilih Nama Unit Kokurikulum <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <select
                value={selectedUnitId}
                onChange={(e) => {
                  setSelectedUnitId(e.target.value);
                  setSelectedKelas('SEMUA');
                  setSearchQuery('');
                }}
                className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-white text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all cursor-pointer shadow-2xs"
              >
                <optgroup label={`⛺ UNIT BERUNIFORM (${units.filter((u) => u.kategori === 'Unit Beruniform').length} Unit)`}>
                  {units
                    .filter((u) => u.kategori === 'Unit Beruniform')
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.nama} ({u.kodUnit})
                      </option>
                    ))}
                </optgroup>
                <optgroup label={`🔬 KELAB & PERSATUAN (${units.filter((u) => u.kategori === 'Kelab & Persatuan').length} Unit)`}>
                  {units
                    .filter((u) => u.kategori === 'Kelab & Persatuan')
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.nama} ({u.kodUnit})
                      </option>
                    ))}
                </optgroup>
                <optgroup label={`⚽ SUKAN & PERMAINAN (${units.filter((u) => u.kategori === 'Sukan & Permainan').length} Unit)`}>
                  {units
                    .filter((u) => u.kategori === 'Sukan & Permainan')
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.nama} ({u.kodUnit})
                      </option>
                    ))}
                </optgroup>
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
            </div>
          </div>

          {/* Drop-down 2: Pilihan Semua Kelas atau Spesifik Kelas */}
          <div className="lg:col-span-4 space-y-1">
            <label className="block text-[11px] font-extrabold text-slate-700 uppercase tracking-wider">
              2. Pilihan Kelas (Tingkatan)
            </label>
            <div className="relative">
              <select
                value={selectedKelas}
                onChange={(e) => setSelectedKelas(e.target.value)}
                className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-white text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all cursor-pointer shadow-2xs"
              >
                <option value="SEMUA">Semua Kelas ({unitStudents.length} Murid)</option>
                {unitClasses.length > 0 ? (
                  unitClasses.map((cls) => (
                    <option key={cls.name} value={cls.name}>
                      {cls.name} ({cls.count} Murid)
                    </option>
                  ))
                ) : (
                  <option disabled value="">Tiada kelas berdaftar bagi unit ini</option>
                )}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
            </div>
          </div>

          {/* Carian Nama Murid / No. KP */}
          <div className="lg:col-span-3 space-y-1">
            <label className="block text-[11px] font-extrabold text-slate-700 uppercase tracking-wider">
              Carian Pantas
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Cari nama / No. KP..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:ring-2 focus:ring-blue-500 shadow-2xs font-medium"
              />
            </div>
          </div>

        </div>

        {/* Tindakan Cetak & Muat Turun CSV */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          {/* Info Unit Aktif */}
          {currentUnit && (
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-bold text-xs ${categoryColorClass}`}>
                <CategoryIcon className="w-3.5 h-3.5 shrink-0" />
                <span>{currentUnit.kategori}</span>
              </span>
              <span className="font-extrabold text-slate-900 text-sm">
                {currentUnit.nama}
              </span>
              <span className="text-slate-400 font-mono">({currentUnit.kodUnit})</span>
              <span className="text-slate-500 hidden md:inline">• Guru Penyelaras: <strong className="text-slate-700">{currentUnit.guruPenyelaras}</strong></span>
            </div>
          )}

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={handlePrint}
              disabled={filteredStudents.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-300 transition-colors cursor-pointer disabled:opacity-50"
              title="Cetak senarai murid terpilih untuk rekod fail atau lembaran kehadiran"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Senarai</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadCSV}
              disabled={filteredStudents.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              title="Muat turun senarai murid ini dalam format fail CSV"
            >
              <Download className="w-4 h-4" />
              <span>Muat Turun CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. BORANG TAMBAH MURID MANUAL (MODAL / INLINE UNTUK SU KOKUM) */}
      {showAddForm && isSukokumLoggedIn && (
        <div className="bg-blue-50/80 border border-blue-200 rounded-2xl p-5 space-y-4 no-print animate-fadeIn">
          <div className="flex items-center justify-between pb-2 border-b border-blue-200">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-700" />
              <h4 className="font-bold text-blue-950 text-sm">
                Daftar Murid Baharu — {currentUnit?.nama}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleAddStudentSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
            <div className="sm:col-span-2">
              <label className="block text-slate-700 font-bold mb-1">
                Nama Penuh Murid <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={newNama}
                onChange={(e) => setNewNama(e.target.value)}
                placeholder="Contoh: Muhammad Danish bin Syazwan"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">
                No. Kad Pengenalan
              </label>
              <input
                type="text"
                value={newNoKp}
                onChange={(e) => setNewNoKp(e.target.value)}
                placeholder="090101-12-1234"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">
                Kelas / Tingkatan
              </label>
              <input
                type="text"
                value={newKelas}
                onChange={(e) => setNewKelas(e.target.value)}
                placeholder="4 Cemerlang"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
              />
            </div>

            <div className="flex items-end gap-2">
              <button
                type="submit"
                className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Simpan Murid</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 4. PAPARAN PRINTABLE (KHAS UNTUK CETAKAN) */}
      <div className="hidden print:block p-4 space-y-4 text-black">
        <div className="text-center border-b-2 border-black pb-3 space-y-1">
          <h2 className="text-lg font-black uppercase">SEKOLAH MENENGAH KEBANGSAAN MADAI, KUNAK SABAH</h2>
          <h3 className="text-sm font-bold uppercase">UNIT KOKURIKULUM SESI PERSEKOLAHAN 2027</h3>
          <h4 className="text-xs font-semibold uppercase">
            SENARAI NAMA MURID: {currentUnit?.nama} ({currentUnit?.kategori}) — {selectedKelas === 'SEMUA' ? 'SEMUA KELAS' : `KELAS ${selectedKelas.toUpperCase()}`}
          </h4>
          <p className="text-[10px]">Guru Penyelaras: {currentUnit?.guruPenyelaras} | Jumlah Ahli: {filteredStudents.length} Orang</p>
        </div>
      </div>

      {/* 5. JADUAL SENARAI NAMA MURID */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        
        {/* Table Header Bar */}
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between no-print">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-slate-900 text-xs">
              Senarai Murid Berdaftar:
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-blue-100 text-blue-900 border border-blue-200">
              {filteredStudents.length} Orang Murid
            </span>
            {selectedKelas !== 'SEMUA' && (
              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-200 text-slate-800">
                Kelas: {selectedKelas}
              </span>
            )}
          </div>

          <span className="text-[11px] text-slate-500 font-medium hidden sm:inline">
            Unit: <strong>{currentUnit?.nama}</strong>
          </span>
        </div>

        {/* Empty State */}
        {filteredStudents.length === 0 ? (
          <div className="text-center py-16 px-4 space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
              <Users className="w-7 h-7" />
            </div>
            <div>
              <h4 className="font-bold text-slate-800 text-sm">
                Tiada Rekod Murid Ditemui
              </h4>
              <p className="text-slate-500 text-xs mt-1 max-w-md mx-auto">
                {searchQuery || selectedKelas !== 'SEMUA'
                  ? `Tiada murid bagi tapisan kelas "${selectedKelas}" atau carian "${searchQuery}". Cuba ubah pilihan carian.`
                  : `Belum ada murid yang didaftarkan untuk unit ${currentUnit?.nama}. Anda boleh mengimport data atau menambah murid.`}
              </p>
            </div>

            {isSukokumLoggedIn && (
              <div className="flex items-center justify-center gap-2 pt-2 no-print">
                {onOpenImportMurid && (
                  <button
                    type="button"
                    onClick={() => onOpenImportMurid(currentUnit?.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>Import Murid untuk Unit Ini</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowAddForm(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-emerald-400" />
                  <span>+ Tambah Murid Manual</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="p-3.5 w-12 text-center">Bil</th>
                  <th className="p-3.5">Nama Penuh Murid</th>
                  <th className="p-3.5">No. Kad Pengenalan</th>
                  <th className="p-3.5">Tingkatan / Kelas</th>
                  <th className="p-3.5">Jawatan</th>
                  <th className="p-3.5 hidden md:table-cell">Unit-Unit Lain</th>
                  {isSukokumLoggedIn && <th className="p-3.5 text-center w-16 no-print">Tindakan</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((student, idx) => (
                  <tr key={student.id || idx} className="hover:bg-blue-50/40 transition-colors">
                    
                    {/* 1. Bil */}
                    <td className="p-3.5 text-center font-mono text-slate-400 font-bold">
                      {idx + 1}
                    </td>

                    {/* 2. Nama Murid */}
                    <td className="p-3.5">
                      <div className="font-extrabold text-slate-900 text-xs sm:text-sm">
                        {student.namaMurid}
                      </div>
                      <span className={`inline-block text-[9px] px-1.5 py-0.2 rounded font-bold mt-0.5 ${
                        student.jantina === 'Perempuan' 
                          ? 'bg-rose-50 text-rose-700 border border-rose-200' 
                          : 'bg-blue-50 text-blue-700 border border-blue-200'
                      }`}>
                        {student.jantina || 'Lelaki'}
                      </span>
                    </td>

                    {/* 3. No. Kad Pengenalan */}
                    <td className="p-3.5 font-mono text-slate-700 font-semibold text-xs">
                      {student.noKp || '-'}
                    </td>

                    {/* 4. Kelas */}
                    <td className="p-3.5">
                      <span className="inline-block px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-bold border border-slate-200 text-xs">
                        {student.tingkatanKelas}
                      </span>
                    </td>

                    {/* 5. Jawatan */}
                    <td className="p-3.5">
                      <span className="font-semibold text-slate-700">
                        {student.jawatan || 'Ahli Aktif'}
                      </span>
                    </td>

                    {/* 6. Unit Lain (Kelab / Uniform / Sukan) */}
                    <td className="p-3.5 hidden md:table-cell">
                      <div className="flex items-center gap-1.5 flex-wrap text-[10px]">
                        {student.kelabPersatuan && currentUnit?.kategori !== 'Kelab & Persatuan' && (
                          <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                            Kelab: {student.kelabPersatuan}
                          </span>
                        )}
                        {student.unitBeruniform && currentUnit?.kategori !== 'Unit Beruniform' && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Uniform: {student.unitBeruniform}
                          </span>
                        )}
                        {student.sukanPermainan && currentUnit?.kategori !== 'Sukan & Permainan' && (
                          <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
                            Sukan: {student.sukanPermainan}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* 7. Tindakan (Hanya SU Kokum) */}
                    {isSukokumLoggedIn && (
                      <td className="p-3.5 text-center no-print">
                        {deleteConfirmId === student.id ? (
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDelete(student.id)}
                              className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded font-bold text-[10px] cursor-pointer"
                              title="Sahkan padam"
                            >
                              Ya
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteConfirmId(null)}
                              className="px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded font-bold text-[10px] cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(student.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Padam murid daripada unit ini"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    )}

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer Ringkasan */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 no-print">
          <div>
            Unit Terpilih: <strong className="text-slate-900">{currentUnit?.nama}</strong> ({currentUnit?.kategori})
          </div>
          <div>
            Jumlah Murid dalam Paparan: <strong className="text-blue-700 font-extrabold">{filteredStudents.length} Orang</strong>
          </div>
        </div>

      </div>

    </div>
  );
};
