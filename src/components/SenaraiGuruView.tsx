import React, { useState, useMemo } from 'react';
import { 
  GraduationCap, 
  Search, 
  Plus, 
  UploadCloud, 
  Download, 
  Shield, 
  Trophy, 
  BookMarked, 
  Trash2, 
  Edit3, 
  ExternalLink, 
  CheckCircle2, 
  Users, 
  Phone,
  Mail,
  X,
  Check,
  RefreshCw,
  Database,
  Sun,
  Moon,
  Briefcase
} from 'lucide-react';
import { UnitKokurikulum, RekodKokurikulum, KategoriUnit, GuruKokurikulumItem } from '../types';

interface SenaraiGuruViewProps {
  units: UnitKokurikulum[];
  records: RekodKokurikulum[];
  teachers: GuruKokurikulumItem[];
  isLoading?: boolean;
  isSukokumLoggedIn?: boolean;
  onOpenImportGuru: () => void;
  onSelectUnit: (unitId: string) => void;
  onUpdateUnit: (updatedUnit: UnitKokurikulum) => void;
  onSaveGuru: (guru: GuruKokurikulumItem) => Promise<void>;
  onDeleteGuru: (guru: GuruKokurikulumItem) => Promise<void>;
  onRefreshFromSupabase?: () => Promise<void>;
}

// Model Agregat Profil Seorang Guru dengan 3 Unit (Kelab, Uniform, Sukan)
export interface UnifiedTeacherProfile {
  key: string;
  nama: string;
  cleanNama: string;
  sesi: 'Pagi' | 'Petang' | '—';
  kelabUnits: GuruKokurikulumItem[];
  uniformUnits: GuruKokurikulumItem[];
  sukanUnits: GuruKokurikulumItem[];
  jawatanLain: string;
  items: GuruKokurikulumItem[];
  totalRecords: number;
  phone?: string;
  emel?: string;
}

export const SenaraiGuruView: React.FC<SenaraiGuruViewProps> = ({
  units,
  records,
  teachers,
  isLoading = false,
  isSukokumLoggedIn = false,
  onOpenImportGuru,
  onSelectUnit,
  onUpdateUnit,
  onSaveGuru,
  onDeleteGuru,
  onRefreshFromSupabase,
}) => {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedSesi, setSelectedSesi] = useState<'SEMUA' | 'Pagi' | 'Petang'>('SEMUA');
  const [selectedPeranan, setSelectedPeranan] = useState<'SEMUA' | 'Ketua' | 'Penolong' | 'Penasihat'>('SEMUA');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  
  // State Modal Tambah / Kemaskini Profil Guru
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingTeacher, setEditingTeacher] = useState<UnifiedTeacherProfile | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Form Fields
  const [formNama, setFormNama] = useState<string>('');
  const [formSesi, setFormSesi] = useState<'Pagi' | 'Petang'>('Pagi');
  const [formKelabUnitId, setFormKelabUnitId] = useState<string>('');
  const [formKelabRole, setFormKelabRole] = useState<'Ketua Penyelaras / Penasihat' | 'Penolong Penyelaras / Penasihat' | 'Guru Penasihat' | 'TIADA'>('Guru Penasihat');
  const [formUniformUnitId, setFormUniformUnitId] = useState<string>('');
  const [formUniformRole, setFormUniformRole] = useState<'Ketua Penyelaras / Penasihat' | 'Penolong Penyelaras / Penasihat' | 'Guru Penasihat' | 'TIADA'>('Guru Penasihat');
  const [formSukanUnitId, setFormSukanUnitId] = useState<string>('');
  const [formSukanRole, setFormSukanRole] = useState<'Ketua Penyelaras / Penasihat' | 'Penolong Penyelaras / Penasihat' | 'Guru Penasihat' | 'TIADA'>('Guru Penasihat');
  const [formJawatanLain, setFormJawatanLain] = useState<string>('');
  const [formPhone, setFormPhone] = useState<string>('');
  const [formEmel, setFormEmel] = useState<string>('');

  // Helper untuk membersihkan tag peranan daripada teks
  const cleanRoleTag = (text: string): string => {
    if (!text) return '';
    return text
      .replace(/\(\s*(?:k|kp|p|ketua|penolong)\s*\)/gi, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  };

  // Kumpulan Unit Mengikut Kategori untuk Dropdown
  const kelabUnitOptions = useMemo(() => units.filter((u) => u.kategori === 'Kelab & Persatuan'), [units]);
  const uniformUnitOptions = useMemo(() => units.filter((u) => u.kategori === 'Unit Beruniform'), [units]);
  const sukanUnitOptions = useMemo(() => units.filter((u) => u.kategori === 'Sukan & Permainan'), [units]);

  // Agregat senarai guru kepada UnifiedTeacherProfile (1 Baris = 1 Guru)
  const unifiedTeacherList: UnifiedTeacherProfile[] = useMemo(() => {
    const profileMap = new Map<string, UnifiedTeacherProfile>();

    teachers.forEach((item) => {
      const clean = cleanRoleTag(item.nama);
      if (!clean) return;
      const key = clean.toLowerCase();

      // Kira aktiviti yang direkodkan guru ini
      const recCount = records.filter(
        (r) => r.unitId === item.unitId && (r.namaPelapor === item.nama || r.namaPelapor.toLowerCase().includes(clean.toLowerCase()))
      ).length;
      const itemRecCount = Math.max(item.rekodDirekodCount || 0, recCount);

      if (!profileMap.has(key)) {
        let sesiVal: 'Pagi' | 'Petang' | '—' = '—';
        if (item.sesi) {
          const sLower = item.sesi.toLowerCase();
          if (sLower.includes('petang')) sesiVal = 'Petang';
          else if (sLower.includes('pagi')) sesiVal = 'Pagi';
        }

        profileMap.set(key, {
          key,
          nama: clean,
          cleanNama: clean,
          sesi: sesiVal,
          kelabUnits: [],
          uniformUnits: [],
          sukanUnits: [],
          jawatanLain: item.jawatanLain && item.jawatanLain !== '-' ? item.jawatanLain.trim() : '',
          items: [],
          totalRecords: 0,
          phone: item.noTelefon,
          emel: item.emel,
        });
      }

      const prof = profileMap.get(key)!;
      prof.items.push(item);
      prof.totalRecords += itemRecCount;

      // Kemaskini sesi jika belum ada
      if (prof.sesi === '—' && item.sesi) {
        const sLower = item.sesi.toLowerCase();
        if (sLower.includes('petang')) prof.sesi = 'Petang';
        else if (sLower.includes('pagi')) prof.sesi = 'Pagi';
      }

      // Kemaskini jawatan lain jika ada
      if (!prof.jawatanLain && item.jawatanLain && item.jawatanLain !== '-') {
        prof.jawatanLain = item.jawatanLain.trim();
      }

      // Kemaskini no telefon / emel jika ada
      if (!prof.phone && item.noTelefon) prof.phone = item.noTelefon;
      if (!prof.emel && item.emel) prof.emel = item.emel;

      // Klasifikasi unit mengikut kategori
      if (item.kategoriUnit === 'Kelab & Persatuan') {
        if (!prof.kelabUnits.some((k) => k.unitId === item.unitId)) {
          prof.kelabUnits.push(item);
        }
      } else if (item.kategoriUnit === 'Unit Beruniform') {
        if (!prof.uniformUnits.some((u) => u.unitId === item.unitId)) {
          prof.uniformUnits.push(item);
        }
      } else if (item.kategoriUnit === 'Sukan & Permainan') {
        if (!prof.sukanUnits.some((s) => s.unitId === item.unitId)) {
          prof.sukanUnits.push(item);
        }
      }
    });

    // Susun nama mengikut abjad (A-Z)
    return Array.from(profileMap.values()).sort((a, b) => a.nama.localeCompare(b.nama));
  }, [teachers, records]);

  // Penapisan mengikut Carian, Sesi, dan Peranan
  const filteredTeacherList = useMemo(() => {
    return unifiedTeacherList.filter((prof) => {
      // 1. Tapis Sesi
      if (selectedSesi !== 'SEMUA') {
        if (prof.sesi !== selectedSesi) return false;
      }

      // 2. Tapis Peranan
      if (selectedPeranan !== 'SEMUA') {
        const hasKetua = prof.items.some((i) => i.isKetua || i.peranan === 'Ketua Penyelaras / Penasihat');
        const hasPenolong = prof.items.some((i) => i.peranan === 'Penolong Penyelaras / Penasihat');
        const hasPenasihat = prof.items.some((i) => !i.isKetua && i.peranan === 'Guru Penasihat');

        if (selectedPeranan === 'Ketua' && !hasKetua) return false;
        if (selectedPeranan === 'Penolong' && !hasPenolong) return false;
        if (selectedPeranan === 'Penasihat' && !hasPenasihat) return false;
      }

      // 3. Carian Teks
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase().trim();
        const inName = prof.nama.toLowerCase().includes(q);
        const inSesi = prof.sesi.toLowerCase().includes(q);
        const inJawatan = prof.jawatanLain.toLowerCase().includes(q);
        const inKelab = prof.kelabUnits.some((k) => k.namaUnit.toLowerCase().includes(q));
        const inUniform = prof.uniformUnits.some((u) => u.namaUnit.toLowerCase().includes(q));
        const inSukan = prof.sukanUnits.some((s) => s.namaUnit.toLowerCase().includes(q));

        if (!inName && !inSesi && !inJawatan && !inKelab && !inUniform && !inSukan) {
          return false;
        }
      }

      return true;
    });
  }, [unifiedTeacherList, selectedSesi, selectedPeranan, searchTerm]);

  // Statistik Kategori & Peranan
  const totalGuruCount = unifiedTeacherList.length;
  const pagiCount = unifiedTeacherList.filter((g) => g.sesi === 'Pagi').length;
  const petangCount = unifiedTeacherList.filter((g) => g.sesi === 'Petang').length;
  const ketuaCount = unifiedTeacherList.filter((g) => 
    g.items.some((i) => i.isKetua || i.peranan === 'Ketua Penyelaras / Penasihat')
  ).length;
  const penolongCount = unifiedTeacherList.filter((g) => 
    g.items.some((i) => i.peranan === 'Penolong Penyelaras / Penasihat')
  ).length;

  // Handler Segar Semula Supabase
  const handleRefresh = async () => {
    if (!onRefreshFromSupabase) return;
    setIsRefreshing(true);
    try {
      await onRefreshFromSupabase();
    } finally {
      setIsRefreshing(false);
    }
  };

  // Buka Modal Tambah Guru Baharu
  const handleOpenAddModal = () => {
    setEditingTeacher(null);
    setFormNama('');
    setFormSesi('Pagi');
    setFormKelabUnitId(kelabUnitOptions[0]?.id || '');
    setFormKelabRole('Guru Penasihat');
    setFormUniformUnitId(uniformUnitOptions[0]?.id || '');
    setFormUniformRole('Guru Penasihat');
    setFormSukanUnitId(sukanUnitOptions[0]?.id || '');
    setFormSukanRole('Guru Penasihat');
    setFormJawatanLain('');
    setFormPhone('');
    setFormEmel('');
    setShowModal(true);
  };

  // Buka Modal Edit Guru Sedia Ada
  const handleOpenEditModal = (profile: UnifiedTeacherProfile) => {
    setEditingTeacher(profile);
    setFormNama(profile.nama);
    setFormSesi(profile.sesi === 'Petang' ? 'Petang' : 'Pagi');

    // Set Kelab
    const existingKelab = profile.kelabUnits[0];
    if (existingKelab) {
      setFormKelabUnitId(existingKelab.unitId);
      setFormKelabRole(existingKelab.peranan);
    } else {
      setFormKelabUnitId('');
      setFormKelabRole('TIADA');
    }

    // Set Uniform
    const existingUniform = profile.uniformUnits[0];
    if (existingUniform) {
      setFormUniformUnitId(existingUniform.unitId);
      setFormUniformRole(existingUniform.peranan);
    } else {
      setFormUniformUnitId('');
      setFormUniformRole('TIADA');
    }

    // Set Sukan
    const existingSukan = profile.sukanUnits[0];
    if (existingSukan) {
      setFormSukanUnitId(existingSukan.unitId);
      setFormSukanRole(existingSukan.peranan);
    } else {
      setFormSukanUnitId('');
      setFormSukanRole('TIADA');
    }

    setFormJawatanLain(profile.jawatanLain || '');
    setFormPhone(profile.phone || '');
    setFormEmel(profile.emel || '');
    setShowModal(true);
  };

  // Simpan / Kemas Kini Guru ke Supabase
  const handleSaveTeacherSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNama.trim()) return;

    setIsSubmitting(true);
    try {
      const cleanName = cleanRoleTag(formNama.trim());
      const assignmentsToSave: { unit: UnitKokurikulum; role: 'Ketua Penyelaras / Penasihat' | 'Penolong Penyelaras / Penasihat' | 'Guru Penasihat' }[] = [];

      // 1. Semak Kelab & Persatuan
      if (formKelabUnitId && formKelabRole !== 'TIADA') {
        const u = units.find((x) => x.id === formKelabUnitId);
        if (u) assignmentsToSave.push({ unit: u, role: formKelabRole });
      }

      // 2. Semak Badan Beruniform
      if (formUniformUnitId && formUniformRole !== 'TIADA') {
        const u = units.find((x) => x.id === formUniformUnitId);
        if (u) assignmentsToSave.push({ unit: u, role: formUniformRole });
      }

      // 3. Semak Sukan & Permainan
      if (formSukanUnitId && formSukanRole !== 'TIADA') {
        const u = units.find((x) => x.id === formSukanUnitId);
        if (u) assignmentsToSave.push({ unit: u, role: formSukanRole });
      }

      // Jika tiada mana-mana unit dipilih tetapi ada nama (contoh jawatan khas)
      if (assignmentsToSave.length === 0 && units.length > 0) {
        assignmentsToSave.push({ unit: units[0], role: 'Guru Penasihat' });
      }

      // Padam unit lama guru yang tidak lagi dipilih
      if (editingTeacher) {
        const activeUnitIds = new Set(assignmentsToSave.map((a) => a.unit.id));
        for (const oldItem of editingTeacher.items) {
          if (!activeUnitIds.has(oldItem.unitId)) {
            await onDeleteGuru(oldItem);
          }
        }
      }

      // Simpan setiap penugasan unit guru ke Supabase
      for (const assign of assignmentsToSave) {
        const isKetuaRole = assign.role === 'Ketua Penyelaras / Penasihat';
        const isPenolongRole = assign.role === 'Penolong Penyelaras / Penasihat';
        const roleLabel = isKetuaRole
          ? `Guru Penyelaras ${assign.unit.nama}`
          : isPenolongRole
          ? `Penolong Penyelaras ${assign.unit.nama}`
          : 'Guru Penasihat';

        const guruItem: GuruKokurikulumItem = {
          id: `guru_${assign.unit.id}_${cleanName.toLowerCase().replace(/[^a-zA-Z0-9_]/g, '_')}`,
          nama: cleanName,
          unitId: assign.unit.id,
          namaUnit: assign.unit.nama,
          kategoriUnit: assign.unit.kategori,
          peranan: assign.role,
          isKetua: isKetuaRole,
          rekodDirekodCount: 0,
          jawatan: formJawatanLain.trim() ? `${roleLabel} • ${formJawatanLain.trim()}` : roleLabel,
          sesi: formSesi,
          jawatanLain: formJawatanLain.trim() || undefined,
          noTelefon: formPhone.trim() || undefined,
          emel: formEmel.trim() || undefined,
          sumber: 'supabase',
        };

        await onSaveGuru(guruItem);

        // Jika Ketua, kemaskini maklumat penyelaras pada unit
        if (isKetuaRole) {
          onUpdateUnit({
            ...assign.unit,
            guruPenyelaras: cleanName,
          });
        }
      }

      setShowModal(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Padam Semua Rekod Guru dari Supabase
  const handleDeleteTeacherProfile = async (profile: UnifiedTeacherProfile) => {
    const unitNames = [
      ...profile.kelabUnits.map((u) => u.namaUnit),
      ...profile.uniformUnits.map((u) => u.namaUnit),
      ...profile.sukanUnits.map((u) => u.namaUnit),
    ].join(', ');

    if (!window.confirm(`Adakah anda pasti mahu memadam rekod guru "${profile.nama}" daripada pangkalan data Supabase?\n\nUnit berkaitan: ${unitNames || 'Tiada unit'}`)) {
      return;
    }

    for (const item of profile.items) {
      await onDeleteGuru(item);
    }
  };

  // Muat Turun Senarai Guru (CSV) Mengikut Format Tepat
  const handleExportCSV = () => {
    const headers = [
      'Bil',
      'Nama Guru',
      'Sesi',
      'Kelab & Persatuan',
      'Badan Beruniform',
      'Sukan & Permainan',
      'Peranan / Jawatan Lain',
    ];

    const formatUnitCol = (items: GuruKokurikulumItem[]) => {
      if (!items || items.length === 0) return '-';
      return items.map((i) => {
        const isKetua = i.isKetua || i.peranan === 'Ketua Penyelaras / Penasihat';
        const isPenolong = i.peranan === 'Penolong Penyelaras / Penasihat';
        const tag = isKetua ? ' (K)' : isPenolong ? ' (P)' : '';
        return `${cleanRoleTag(i.namaUnit)}${tag}`;
      }).join(', ');
    };

    const rows = filteredTeacherList.map((prof, idx) => [
      idx + 1,
      `"${prof.nama}"`,
      `"${prof.sesi}"`,
      `"${formatUnitCol(prof.kelabUnits)}"`,
      `"${formatUnitCol(prof.uniformUnits)}"`,
      `"${formatUnitCol(prof.sukanUnits)}"`,
      `"${prof.jawatanLain || '-'}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `senarai_guru_kokurikulum_smk_madai_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Helper Paparan Unit Berserta Simbol (K) & (P)
  const renderUnitCell = (items: GuruKokurikulumItem[]) => {
    if (!items || items.length === 0) {
      return <span className="text-slate-400 font-normal italic">—</span>;
    }

    return (
      <div className="flex flex-col gap-1">
        {items.map((item) => {
          const isKetua = item.isKetua || item.peranan === 'Ketua Penyelaras / Penasihat';
          const isPenolong = item.peranan === 'Penolong Penyelaras / Penasihat';
          const baseName = cleanRoleTag(item.namaUnit);

          return (
            <div key={item.id} className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => onSelectUnit(item.unitId)}
                className="font-semibold text-slate-800 hover:text-teal-700 hover:underline flex items-center gap-1 group text-left transition-colors"
                title={`Lihat maklumat unit ${baseName}`}
              >
                <span>{baseName}</span>
                <ExternalLink className="w-2.5 h-2.5 opacity-0 group-hover:opacity-60 transition-opacity text-teal-600" />
              </button>
              {isKetua && (
                <span className="px-1.5 py-0.2 rounded text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-300 shadow-2xs">
                  (K)
                </span>
              )}
              {isPenolong && (
                <span className="px-1.5 py-0.2 rounded text-[10px] font-black bg-sky-100 text-sky-800 border border-sky-300 shadow-2xs">
                  (P)
                </span>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      
      {/* 1. HERO HEADER SENARAI GURU */}
      <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 text-white p-6 rounded-2xl shadow-sm border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-500/20 text-teal-300 border border-teal-400/30 flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Pengurusan Tenaga Pengajar Kokurikulum</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>Pangkalan Data Supabase: {totalGuruCount} Guru Berdaftar</span>
              </span>
            </div>
            <h2 className="text-2xl font-bold mt-2 tracking-tight">
              Direktori & Senarai Guru Kokurikulum 2027
            </h2>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Memaparkan senarai guru dengan pecahan sesi, kelab persatuan, badan beruniform, sukan permainan serta peranan (K) bagi ketua dan (P) bagi penolong.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto flex-wrap">
            {onRefreshFromSupabase && (
              <button
                type="button"
                onClick={handleRefresh}
                disabled={isRefreshing || isLoading}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/20 transition-colors disabled:opacity-50"
                title="Segar semula senarai guru dari pangkalan data Supabase"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>{isRefreshing ? 'Menyegerak...' : 'Segar Semula Supabase'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/20 transition-colors"
              title="Eksport data senarai guru ke fail CSV mengikut format lajur tepat"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Muat Turun CSV</span>
            </button>
            {isSukokumLoggedIn && (
              <button
                type="button"
                onClick={onOpenImportGuru}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold shadow-xs transition-colors"
                title="Import senarai guru mengikut kedudukan sel (Nama, Sesi, Kelab, Uniform, Sukan, Jawatan Lain)"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Import Pukal Guru</span>
              </button>
            )}
            {isSukokumLoggedIn && (
              <button
                type="button"
                onClick={handleOpenAddModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>+ Tambah Guru</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. STATS OVERVIEW CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Jumlah Guru */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3.5">
          <div className="p-3 bg-teal-50 text-teal-700 rounded-xl">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
              Jumlah Guru Unik
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-black text-slate-900">{totalGuruCount} Orang</span>
            </div>
            <span className="text-[10px] text-emerald-600 font-medium">100% Pangkalan Data Supabase</span>
          </div>
        </div>

        {/* KPI 2: Pecahan Sesi */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3.5">
          <div className="p-3 bg-amber-50 text-amber-700 rounded-xl">
            <Sun className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
              Pecahan Sesi Bertugas
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-xs font-bold text-slate-800">Pagi: <span className="text-amber-700 font-black">{pagiCount}</span></span>
              <span className="text-slate-300">|</span>
              <span className="text-xs font-bold text-slate-800">Petang: <span className="text-indigo-700 font-black">{petangCount}</span></span>
            </div>
            <span className="text-[10px] text-slate-400">SMK Madai 2027</span>
          </div>
        </div>

        {/* KPI 3: Kepimpinan Unit (K & P) */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3.5">
          <div className="p-3 bg-emerald-50 text-emerald-700 rounded-xl">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
              Kepimpinan Unit (K / P)
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-xs font-bold text-amber-800">Ketua (K): <span className="font-black">{ketuaCount}</span></span>
              <span className="text-slate-300">|</span>
              <span className="text-xs font-bold text-sky-800">Penolong (P): <span className="font-black">{penolongCount}</span></span>
            </div>
            <span className="text-[10px] text-slate-400">Penyelaras & Penolong Kokum</span>
          </div>
        </div>

        {/* KPI 4: Liputan 3 Kategori */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3.5">
          <div className="p-3 bg-blue-50 text-blue-700 rounded-xl">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
              Penugasan Unit Lengkap
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-black text-slate-900">{teachers.length}</span>
              <span className="text-xs text-slate-500">penugasan unit</span>
            </div>
            <span className="text-[10px] text-slate-400">Kelab • Uniform • Sukan</span>
          </div>
        </div>
      </div>

      {/* 3. FILTER & SEARCH TOOLBAR */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari nama guru, unit (STEM, KASPA, Pingpong...), sesi, atau jawatan lain..."
            className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:bg-white focus:ring-2 focus:ring-teal-500 focus:outline-hidden transition-all"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Sesi Filter */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            {(['SEMUA', 'Pagi', 'Petang'] as const).map((sesi) => (
              <button
                key={sesi}
                type="button"
                onClick={() => setSelectedSesi(sesi)}
                className={`px-3 py-1 rounded-lg transition-all ${
                  selectedSesi === sesi
                    ? 'bg-white text-teal-900 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {sesi === 'SEMUA' ? 'Semua Sesi' : sesi}
              </button>
            ))}
          </div>

          {/* Peranan Filter */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            {(['SEMUA', 'Ketua', 'Penolong', 'Penasihat'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setSelectedPeranan(p)}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  selectedPeranan === p
                    ? 'bg-white text-teal-900 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p === 'SEMUA'
                  ? 'Semua Peranan'
                  : p === 'Ketua'
                  ? 'Ketua (K)'
                  : p === 'Penolong'
                  ? 'Penolong (P)'
                  : 'Penasihat'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4. JADUAL UTAMA SENARAI GURU (MENGIKUT URUTAN TEPAT) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-teal-700" />
            <h3 className="text-sm font-bold text-slate-900">
              Senarai Guru Kokurikulum ({filteredTeacherList.length} Orang)
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
              <Database className="w-3 h-3" />
              <span>Sumber Sahih Supabase Cloud</span>
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left text-slate-700">
            <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="p-3.5 text-center w-12">Bil</th>
                <th className="p-3.5">Nama</th>
                <th className="p-3.5 text-center">Sesi</th>
                <th className="p-3.5">Kelab Persatuan</th>
                <th className="p-3.5">Badan Beruniform</th>
                <th className="p-3.5">Sukan Permainan</th>
                <th className="p-3.5">Peranan / Jawatan Lain</th>
                <th className="p-3.5 text-right w-36">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTeacherList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center">
                    <div className="max-w-md mx-auto space-y-3">
                      <div className="w-12 h-12 mx-auto rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center">
                        <GraduationCap className="w-6 h-6" />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900">
                        {unifiedTeacherList.length === 0 
                          ? 'Pangkalan Data Belum Mempunyai Rekod Guru'
                          : 'Tiada Rekod Memenuhi Kriteria Carian'}
                      </h4>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        {unifiedTeacherList.length === 0 
                          ? 'Sila klik butang "+ Tambah Guru" atau butang "Import Pukal Guru" di bahagian atas untuk mendaftar tenaga pengajar ke dalam pangkalan data Supabase.'
                          : 'Tiada rekod guru yang sepadan dengan kata kunci carian atau tapisan pilihan anda. Sila kosongkan kata kunci carian.'}
                      </p>
                      {unifiedTeacherList.length === 0 && isSukokumLoggedIn && (
                        <div className="pt-2 flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={handleOpenAddModal}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-xs hover:bg-blue-500"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>+ Tambah Guru Pertama</span>
                          </button>
                          <button
                            type="button"
                            onClick={onOpenImportGuru}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold shadow-xs hover:bg-teal-500"
                          >
                            <UploadCloud className="w-3.5 h-3.5" />
                            <span>Import Pukal Guru</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredTeacherList.map((prof, index) => {
                  return (
                    <tr key={prof.key} className="hover:bg-slate-50/80 transition-colors">
                      {/* 1. Bil */}
                      <td className="p-3.5 font-mono text-slate-500 text-center text-[11px] font-semibold">
                        {index + 1}
                      </td>

                      {/* 2. Nama */}
                      <td className="p-3.5">
                        <div className="font-bold text-slate-900 text-xs">
                          {prof.nama}
                        </div>
                        {(prof.phone || prof.emel) && (
                          <div className="flex items-center gap-2 mt-0.5 text-[10px] text-slate-400">
                            {prof.phone && <span>{prof.phone}</span>}
                            {prof.phone && prof.emel && <span>•</span>}
                            {prof.emel && <span>{prof.emel}</span>}
                          </div>
                        )}
                      </td>

                      {/* 3. Sesi */}
                      <td className="p-3.5 text-center">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          prof.sesi === 'Petang'
                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                            : prof.sesi === 'Pagi'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}>
                          {prof.sesi}
                        </span>
                      </td>

                      {/* 4. Kelab Persatuan */}
                      <td className="p-3.5">
                        {renderUnitCell(prof.kelabUnits)}
                      </td>

                      {/* 5. Badan Beruniform */}
                      <td className="p-3.5">
                        {renderUnitCell(prof.uniformUnits)}
                      </td>

                      {/* 6. Sukan Permainan */}
                      <td className="p-3.5">
                        {renderUnitCell(prof.sukanUnits)}
                      </td>

                      {/* 7. Peranan / Jawatan Lain */}
                      <td className="p-3.5">
                        {prof.jawatanLain ? (
                          <span className="font-medium text-slate-700">
                            {prof.jawatanLain}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">—</span>
                        )}
                      </td>

                      {/* 8. Tindakan (Button Tindakan, Button Delete) */}
                      <td className="p-3.5 text-right">
                        {isSukokumLoggedIn ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(prof)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 text-[11px] font-bold border border-teal-200/80 transition-colors shadow-2xs"
                              title={`Kemaskini peranan atau unit bagi ${prof.nama}`}
                            >
                              <Edit3 className="w-3 h-3 text-teal-600" />
                              <span>Tindakan</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTeacherProfile(prof)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-bold border border-red-200/80 transition-colors shadow-2xs"
                              title={`Padam rekod ${prof.nama} dari pangkalan data Supabase`}
                            >
                              <Trash2 className="w-3 h-3 text-red-600" />
                              <span>Delete</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400 italic">
                            Paparan Sahaja
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. MODAL TAMBAH / KEMASKINI GURU DENGAN TIGA UNIT (KELAB, UNIFORM, SUKAN) */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-2xs p-4 animate-fadeIn overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl border border-slate-200 overflow-hidden my-8">
            
            {/* Modal Header */}
            <div className="p-4 bg-gradient-to-r from-teal-900 to-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-teal-300" />
                <h4 className="text-sm font-bold">
                  {editingTeacher ? `Kemaskini Guru: ${editingTeacher.nama}` : 'Tambah Guru Kokurikulum Baharu'}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-slate-300 hover:text-white p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveTeacherSubmit} className="p-5 space-y-4 text-xs max-h-[80vh] overflow-y-auto">
              
              {/* Nama Guru & Sesi */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nama Penuh Guru <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formNama}
                    onChange={(e) => setFormNama(e.target.value)}
                    placeholder="Contoh: Achok Bin Rafai"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-teal-500 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Sesi Bertugas <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formSesi}
                    onChange={(e) => setFormSesi(e.target.value as 'Pagi' | 'Petang')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white font-bold text-slate-800 focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="Pagi">Pagi</option>
                    <option value="Petang">Petang</option>
                  </select>
                </div>
              </div>

              {/* 1. Kelab & Persatuan */}
              <div className="p-3.5 rounded-xl border border-blue-100 bg-blue-50/40 space-y-2">
                <div className="flex items-center gap-1.5 text-blue-900 font-bold text-xs">
                  <BookMarked className="w-3.5 h-3.5 text-blue-600" />
                  <span>Kelab & Persatuan</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Unit Kelab</label>
                    <select
                      value={formKelabUnitId}
                      onChange={(e) => setFormKelabUnitId(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    >
                      <option value="">-- Tiada Kelab --</option>
                      {kelabUnitOptions.map((u) => (
                        <option key={u.id} value={u.id}>{u.nama}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Peranan dalam Kelab</label>
                    <select
                      value={formKelabRole}
                      onChange={(e) => setFormKelabRole(e.target.value as any)}
                      disabled={!formKelabUnitId}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white font-medium disabled:opacity-50"
                    >
                      <option value="Guru Penasihat">Guru Penasihat</option>
                      <option value="Ketua Penyelaras / Penasihat">Ketua (K)</option>
                      <option value="Penolong Penyelaras / Penasihat">Penolong (P)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* 2. Badan Beruniform */}
              <div className="p-3.5 rounded-xl border border-emerald-100 bg-emerald-50/40 space-y-2">
                <div className="flex items-center gap-1.5 text-emerald-900 font-bold text-xs">
                  <Shield className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Badan Beruniform</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Unit Beruniform</label>
                    <select
                      value={formUniformUnitId}
                      onChange={(e) => setFormUniformUnitId(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    >
                      <option value="">-- Tiada Unit Uniform --</option>
                      {uniformUnitOptions.map((u) => (
                        <option key={u.id} value={u.id}>{u.nama}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Peranan dalam Uniform</label>
                    <select
                      value={formUniformRole}
                      onChange={(e) => setFormUniformRole(e.target.value as any)}
                      disabled={!formUniformUnitId}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white font-medium disabled:opacity-50"
                    >
                      <option value="Guru Penasihat">Guru Penasihat</option>
                      <option value="Ketua Penyelaras / Penasihat">Ketua (K)</option>
                      <option value="Penolong Penyelaras / Penasihat">Penolong (P)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* 3. Sukan & Permainan */}
              <div className="p-3.5 rounded-xl border border-rose-100 bg-rose-50/40 space-y-2">
                <div className="flex items-center gap-1.5 text-rose-900 font-bold text-xs">
                  <Trophy className="w-3.5 h-3.5 text-rose-600" />
                  <span>Sukan & Permainan</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Unit Sukan</label>
                    <select
                      value={formSukanUnitId}
                      onChange={(e) => setFormSukanUnitId(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    >
                      <option value="">-- Tiada Sukan --</option>
                      {sukanUnitOptions.map((u) => (
                        <option key={u.id} value={u.id}>{u.nama}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Peranan dalam Sukan</label>
                    <select
                      value={formSukanRole}
                      onChange={(e) => setFormSukanRole(e.target.value as any)}
                      disabled={!formSukanUnitId}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white font-medium disabled:opacity-50"
                    >
                      <option value="Guru Penasihat">Guru Penasihat</option>
                      <option value="Ketua Penyelaras / Penasihat">Ketua (K)</option>
                      <option value="Penolong Penyelaras / Penasihat">Penolong (P)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* 4. Peranan / Jawatan Lain */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Peranan / Jawatan Lain (Pilihan)
                </label>
                <input
                  type="text"
                  value={formJawatanLain}
                  onChange={(e) => setFormJawatanLain(e.target.value)}
                  placeholder="Contoh: Setiausaha Sukan, Penyelaras Kokurikulum Petang, Bendahari PIBG"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-teal-500"
                />
              </div>

              {/* No. Telefon & Emel */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    No. Telefon (Pilihan)
                  </label>
                  <input
                    type="text"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="012-3456789"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Emel Rasmi (Pilihan)
                  </label>
                  <input
                    type="email"
                    value={formEmel}
                    onChange={(e) => setFormEmel(e.target.value)}
                    placeholder="guru@moe-dl.edu.my"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
              </div>

              {/* Form Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>{isSubmitting ? 'Menyimpan...' : 'Simpan ke Supabase'}</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};
