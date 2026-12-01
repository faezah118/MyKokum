import React, { useState, useMemo } from 'react';
import { 
  Award, 
  Users, 
  CheckCircle, 
  AlertTriangle, 
  Calendar, 
  BookOpen, 
  ArrowUpRight,
  Shield,
  Trophy,
  BookMarked,
  Filter,
  CheckCircle2,
  ExternalLink,
  Download,
  FileSpreadsheet,
  Layers,
  Sparkles,
  Check,
  Compass,
  Search,
  GraduationCap
} from 'lucide-react';
import { RekodKokurikulum, UnitKokurikulum, KategoriUnit, MuridUnit } from '../types';

interface AnalisisDashboardProps {
  records: RekodKokurikulum[];
  units: UnitKokurikulum[];
  students?: MuridUnit[];
  isSukokumLoggedIn?: boolean;
  onOpenBukuLaporan: () => void;
  onSelectUnit: (unitId: string) => void;
}

export const AnalisisDashboard: React.FC<AnalisisDashboardProps> = ({
  records,
  units,
  students = [],
  isSukokumLoggedIn = false,
  onOpenBukuLaporan,
  onSelectUnit,
}) => {
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);
  const [unitFilterKategori, setUnitFilterKategori] = useState<'Semua' | KategoriUnit>('Semua');
  const [unitFilterQuery, setUnitFilterQuery] = useState<string>('');

  // Aggregate Metrics
  const totalActivities = records.length;
  const completedRecords = records.filter((r) => r.status === 'Selesai').length;
  
  // Attendance Calculation
  const totalAttendanceSum = records.reduce((acc, r) => acc + (r.sasaranPenglibatan.peratusKehadiran || 0), 0);
  const averageAttendance = totalActivities > 0 ? Math.round(totalAttendanceSum / totalActivities) : 0;

  // Achievement counts by level
  const peringkatCounts = {
    Sekolah: records.filter((r) => r.peringkat === 'Sekolah').length,
    'Zon / Daerah': records.filter((r) => r.peringkat === 'Zon / Daerah').length,
    Negeri: records.filter((r) => r.peringkat === 'Negeri').length,
    Kebangsaan: records.filter((r) => r.peringkat === 'Kebangsaan').length,
    Antarabangsa: records.filter((r) => r.peringkat === 'Antarabangsa').length,
  };

  const totalAchievements = records.filter(
    (r) => r.peringkat !== 'Sekolah' || r.jenisRekod === 'Pertandingan & Kejohanan' || r.jenisRekod === 'Pencapaian Khas'
  ).length;

  // Units meeting progress analysis
  const unitStats = units.map((u) => {
    const uRecords = records.filter((r) => r.unitId === u.id);
    const completedMeetings = uRecords.filter((r) => r.jenisRekod === 'Perjumpaan Mingguan').length;
    const progressPercent = Math.min(100, Math.round((completedMeetings / u.sasaranPerjumpaan) * 100));
    return {
      unit: u,
      recordsCount: uRecords.length,
      completedMeetings,
      progressPercent,
      isLagging: completedMeetings < 4,
    };
  });

  const laggingUnits = unitStats.filter((us) => us.isLagging);

  // Grouped by Category
  const uniformStats = unitStats.filter((us) => us.unit.kategori === 'Unit Beruniform');
  const sukanStats = unitStats.filter((us) => us.unit.kategori === 'Sukan & Permainan');
  const kelabStats = unitStats.filter((us) => us.unit.kategori === 'Kelab & Persatuan');

  // Kiraan murid mengikut kategori kokurikulum
  const uniformUnitIds = new Set(units.filter((u) => u.kategori === 'Unit Beruniform').map((u) => u.id));
  const kelabUnitIds = new Set(units.filter((u) => u.kategori === 'Kelab & Persatuan').map((u) => u.id));
  const sukanUnitIds = new Set(units.filter((u) => u.kategori === 'Sukan & Permainan').map((u) => u.id));

  const uniformStudentsCount = students.filter((s) => uniformUnitIds.has(s.unitId)).length;
  const kelabStudentsCount = students.filter((s) => kelabUnitIds.has(s.unitId)).length;
  const sukanStudentsCount = students.filter((s) => sukanUnitIds.has(s.unitId)).length;

  // Muat turun senarai murid bagi satu kategori penuh
  // Format Tepat yang Diminta: Hanya list nama murid, kelas, dan [kategori unit] sahaja
  const handleDownloadCategory = (kategori: KategoriUnit) => {
    const targetUnits = units.filter((u) => u.kategori === kategori);
    const targetUnitIds = new Set(targetUnits.map((u) => u.id));

    const seen = new Set<string>();
    const list: {
      nama: string;
      kelas: string;
      unitName: string;
    }[] = [];

    students.forEach((s) => {
      let unitName = '';
      if (targetUnitIds.has(s.unitId)) {
        const u = units.find((item) => item.id === s.unitId);
        unitName = u?.nama || '';
      } else if (kategori === 'Unit Beruniform' && s.unitBeruniform) {
        unitName = s.unitBeruniform;
      } else if (kategori === 'Kelab & Persatuan' && s.kelabPersatuan) {
        unitName = s.kelabPersatuan;
      } else if (kategori === 'Sukan & Permainan' && s.sukanPermainan) {
        unitName = s.sukanPermainan;
      }

      if (unitName && s.namaMurid) {
        const key = `${s.namaMurid.toLowerCase().trim()}__${(s.tingkatanKelas || '').toLowerCase().trim()}__${unitName.toLowerCase().trim()}`;
        if (!seen.has(key)) {
          seen.add(key);
          list.push({
            nama: s.namaMurid.trim(),
            kelas: s.tingkatanKelas?.trim() || 'Tingkatan 1',
            unitName: unitName.trim(),
          });
        }
      }
    });

    // Susun mengikut Unit, kemudian Kelas, kemudian Nama Murid
    list.sort((a, b) => 
      a.unitName.localeCompare(b.unitName) || 
      a.kelas.localeCompare(b.kelas) || 
      a.nama.localeCompare(b.nama)
    );

    // Format lajur: Bil, Nama Murid, Kelas, [Kategori]
    const categoryColumnTitle = 
      kategori === 'Sukan & Permainan'
        ? 'Sukan Permainan'
        : kategori === 'Unit Beruniform'
        ? 'Unit Beruniform'
        : 'Kelab Persatuan';

    const headers = ['Bil', 'Nama Murid', 'Kelas', categoryColumnTitle];
    const csvLines = [headers.join(',')];

    list.forEach((row, idx) => {
      csvLines.push([
        idx + 1,
        `"${row.nama.replace(/"/g, '""')}"`,
        `"${row.kelas.replace(/"/g, '""')}"`,
        `"${row.unitName.replace(/"/g, '""')}"`,
      ].join(','));
    });

    const cleanKatName = kategori.toLowerCase().replace(/[^\w]/g, '_');
    const filename = `senarai_murid_${cleanKatName}_smk_madai_2027.csv`;

    const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setDownloadNotice(
      `Fail "${filename}" (${list.length} rekod) berjaya dimuat turun! Kandungan: Nama Murid, Kelas, dan ${categoryColumnTitle} sahaja.`
    );
    setTimeout(() => {
      setDownloadNotice(null);
    }, 4500);
  };

  // Muat turun senarai murid bagi satu unit khusus (Hanya: nama murid, kelas, dan nama unit)
  const handleDownloadUnit = (unit: UnitKokurikulum) => {
    const unitStudents = students.filter((s) => s.unitId === unit.id);
    const list = unitStudents.map((s) => ({
      nama: s.namaMurid.trim(),
      kelas: s.tingkatanKelas?.trim() || 'Tingkatan 1',
      unitName: unit.nama,
    }));

    list.sort((a, b) => a.kelas.localeCompare(b.kelas) || a.nama.localeCompare(b.nama));

    const categoryColumnTitle = 
      unit.kategori === 'Sukan & Permainan'
        ? 'Sukan Permainan'
        : unit.kategori === 'Unit Beruniform'
        ? 'Unit Beruniform'
        : 'Kelab Persatuan';

    const headers = ['Bil', 'Nama Murid', 'Kelas', categoryColumnTitle];
    const csvLines = [headers.join(',')];

    list.forEach((row, idx) => {
      csvLines.push([
        idx + 1,
        `"${row.nama.replace(/"/g, '""')}"`,
        `"${row.kelas.replace(/"/g, '""')}"`,
        `"${row.unitName.replace(/"/g, '""')}"`,
      ].join(','));
    });

    const cleanUnitName = unit.nama.toLowerCase().replace(/[^\w]/g, '_');
    const filename = `senarai_murid_${cleanUnitName}_smk_madai_2027.csv`;

    const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setDownloadNotice(
      `Fail "${filename}" (${list.length} murid) berjaya dimuat turun! Kandungan: Nama Murid, Kelas, dan ${unit.nama} sahaja.`
    );
    setTimeout(() => {
      setDownloadNotice(null);
    }, 4500);
  };

  // Muat turun senarai induk ringkas semua murid unik (Nama Murid, Kelas, Kelab Persatuan, Unit Beruniform, Sukan Permainan)
  const handleDownloadAllMaster = () => {
    const seen = new Set<string>();
    const masterList: {
      nama: string;
      kelas: string;
      kelab: string;
      uniform: string;
      sukan: string;
    }[] = [];

    students.forEach((s) => {
      const key = `${(s.namaMurid || '').toLowerCase().trim()}__${(s.tingkatanKelas || '').toLowerCase().trim()}`;
      if (!seen.has(key) && s.namaMurid) {
        seen.add(key);

        let kelab = s.kelabPersatuan || '';
        let uniform = s.unitBeruniform || '';
        let sukan = s.sukanPermainan || '';

        // Semak fallback unitId
        const u = units.find((item) => item.id === s.unitId);
        if (u) {
          if (u.kategori === 'Kelab & Persatuan' && !kelab) kelab = u.nama;
          if (u.kategori === 'Unit Beruniform' && !uniform) uniform = u.nama;
          if (u.kategori === 'Sukan & Permainan' && !sukan) sukan = u.nama;
        }

        masterList.push({
          nama: s.namaMurid.trim(),
          kelas: s.tingkatanKelas?.trim() || 'Tingkatan 1',
          kelab: kelab.trim() || '-',
          uniform: uniform.trim() || '-',
          sukan: sukan.trim() || '-',
        });
      }
    });

    masterList.sort((a, b) => a.kelas.localeCompare(b.kelas) || a.nama.localeCompare(b.nama));

    const headers = ['Bil', 'Nama Murid', 'Kelas', 'Kelab Persatuan', 'Unit Beruniform', 'Sukan Permainan'];
    const csvLines = [headers.join(',')];

    masterList.forEach((row, idx) => {
      csvLines.push([
        idx + 1,
        `"${row.nama.replace(/"/g, '""')}"`,
        `"${row.kelas.replace(/"/g, '""')}"`,
        `"${row.kelab.replace(/"/g, '""')}"`,
        `"${row.uniform.replace(/"/g, '""')}"`,
        `"${row.sukan.replace(/"/g, '""')}"`,
      ].join(','));
    });

    const filename = `senarai_induk_semua_murid_kokurikulum_smk_madai_2027.csv`;

    const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setDownloadNotice(
      `Fail "${filename}" (${masterList.length} orang murid) berjaya dimuat turun! Kandungan: Nama Murid, Kelas, dan 3 Unit Kokurikulum.`
    );
    setTimeout(() => {
      setDownloadNotice(null);
    }, 4500);
  };

  // Pengiraan bilangan pelajar mengikut setiap unit yang telah didaftarkan
  const unitStudentStats = useMemo(() => {
    return units.map((u) => {
      const targetId = u.id;
      const targetName = u.nama.toLowerCase().trim();
      const seen = new Set<string>();
      let importedCount = 0;

      students.forEach((s) => {
        const isDirectMatch = s.unitId === targetId;
        const isAssignedMatch =
          (u.kategori === 'Unit Beruniform' && s.unitBeruniform?.toLowerCase().trim() === targetName) ||
          (u.kategori === 'Kelab & Persatuan' && s.kelabPersatuan?.toLowerCase().trim() === targetName) ||
          (u.kategori === 'Sukan & Permainan' && s.sukanPermainan?.toLowerCase().trim() === targetName);

        if (isDirectMatch || isAssignedMatch) {
          const key = `${(s.namaMurid || '').toLowerCase().trim()}__${(s.tingkatanKelas || '').toLowerCase().trim()}`;
          if (!seen.has(key)) {
            seen.add(key);
            importedCount++;
          }
        }
      });

      const finalCount = importedCount > 0 ? importedCount : (u.bilanganAhli || 0);

      return {
        unit: u,
        count: finalCount,
        importedCount,
        hasImportedData: importedCount > 0,
      };
    });
  }, [units, students]);

  // Statistik keseluruhan murid
  const totalStudentsEnrolled = useMemo(() => {
    return unitStudentStats.reduce((sum, item) => sum + item.count, 0);
  }, [unitStudentStats]);

  const uniformTotalStudents = useMemo(() => {
    return unitStudentStats
      .filter((item) => item.unit.kategori === 'Unit Beruniform')
      .reduce((sum, item) => sum + item.count, 0);
  }, [unitStudentStats]);

  const kelabTotalStudents = useMemo(() => {
    return unitStudentStats
      .filter((item) => item.unit.kategori === 'Kelab & Persatuan')
      .reduce((sum, item) => sum + item.count, 0);
  }, [unitStudentStats]);

  const sukanTotalStudents = useMemo(() => {
    return unitStudentStats
      .filter((item) => item.unit.kategori === 'Sukan & Permainan')
      .reduce((sum, item) => sum + item.count, 0);
  }, [unitStudentStats]);

  // Senarai unit yang ditapis untuk sub-menu
  const filteredUnitStats = useMemo(() => {
    return unitStudentStats.filter((item) => {
      const matchKategori = unitFilterKategori === 'Semua' || item.unit.kategori === unitFilterKategori;
      const q = unitFilterQuery.toLowerCase().trim();
      const matchQuery = !q || 
        item.unit.nama.toLowerCase().includes(q) ||
        (item.unit.kodUnit && item.unit.kodUnit.toLowerCase().includes(q)) ||
        item.unit.guruPenyelaras.toLowerCase().includes(q);

      return matchKategori && matchQuery;
    });
  }, [unitStudentStats, unitFilterKategori, unitFilterQuery]);

  const handleDownloadUnitSummaryCsv = () => {
    const headers = ['Bil', 'Kategori Unit', 'Kod Unit', 'Nama Unit Kokurikulum', 'Guru Penyelaras', 'Bilangan Murid Didaftar (2027)'];
    const rows = filteredUnitStats.map((item, idx) => [
      idx + 1,
      `"${item.unit.kategori}"`,
      `"${item.unit.kodUnit || ''}"`,
      `"${item.unit.nama.replace(/"/g, '""')}"`,
      `"${item.unit.guruPenyelaras.replace(/"/g, '""')}"`,
      item.count,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Bilangan_Pelajar_Mengikut_Unit_Kokurikulum_2027.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setDownloadNotice('Senarai bilangan pelajar mengikut unit berjaya dimuat turun (CSV).');
    setTimeout(() => setDownloadNotice(null), 5000);
  };

  const categoriesConfig: {
    kategori: KategoriUnit;
    title: string;
    icon: React.ElementType;
    color: string;
    bgColor: string;
    borderColor: string;
    textColor: string;
    badgeBg: string;
    stats: typeof unitStats;
    studentCount: number;
  }[] = [
    {
      kategori: 'Unit Beruniform',
      title: 'Unit Beruniform',
      icon: Shield,
      color: 'emerald',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-200',
      textColor: 'text-emerald-700',
      badgeBg: 'bg-emerald-100 text-emerald-900 border-emerald-300',
      stats: uniformStats,
      studentCount: uniformStudentsCount,
    },
    {
      kategori: 'Kelab & Persatuan',
      title: 'Kelab & Persatuan',
      icon: BookMarked,
      color: 'blue',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
      textColor: 'text-blue-700',
      badgeBg: 'bg-blue-100 text-blue-900 border-blue-300',
      stats: kelabStats,
      studentCount: kelabStudentsCount,
    },
    {
      kategori: 'Sukan & Permainan',
      title: 'Sukan & Permainan',
      icon: Trophy,
      color: 'rose',
      bgColor: 'bg-rose-50',
      borderColor: 'border-rose-200',
      textColor: 'text-rose-700',
      badgeBg: 'bg-rose-100 text-rose-900 border-rose-300',
      stats: sukanStats,
      studentCount: sukanStudentsCount,
    },
  ];

  const categoriesToDisplay = categoriesConfig;

  // High achievements summary from records
  const recentAchievements = records
    .filter((r) => r.peringkat !== 'Sekolah' && r.pencapaian && r.pencapaian.trim() !== '')
    .slice(0, 4);

  return (
    <div className="space-y-6">
      
      {/* 1. HERO HEADER PAPAN PEMUKA */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 text-white p-6 rounded-2xl shadow-sm border border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                isSukokumLoggedIn
                  ? 'bg-blue-500/20 text-blue-300 border border-blue-400/30'
                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
              }`}>
                {isSukokumLoggedIn ? 'Papan Pemuka Setiausaha Kokurikulum (Admin)' : 'Paparan Awam Kokurikulum'}
              </span>
              <span className="text-xs text-slate-400">Tahun 2027</span>
            </div>
            <h2 className="text-2xl font-bold mt-1.5 tracking-tight">
              Analisis Data Terpusat Kokurikulum 2027
            </h2>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl">
              {isSukokumLoggedIn
                ? 'Pemantauan holistik pelaksanaan aktiviti perjumpaan mingguan, penglibatan murid, dan pencapaian kejohanan bagi memenuhi KPI Kokurikulum SMK Madai.'
                : 'Paparan rasmi status kemajuan perjumpaan mingguan unit kokurikulum dan pecahan aktiviti mengikut peringkat bagi SMK Madai.'}
            </p>
          </div>

          {isSukokumLoggedIn && (
            <button
              type="button"
              onClick={onOpenBukuLaporan}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all self-start sm:self-auto cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>Buku Laporan Tahunan</span>
            </button>
          )}
        </div>
      </div>

      {/* NOTIFIKASI PAPARAN BUKAN ADMIN (APABILA TIDAK LOGIN SEBAGAI SU KOKUM) */}
      {!isSukokumLoggedIn && (
        <div className="p-4 rounded-2xl bg-blue-50/90 border border-blue-200 text-blue-950 text-xs flex items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <Shield className="w-4 h-4 text-blue-600 shrink-0" />
            <span className="leading-relaxed">
              <strong>Mod Paparan Awam:</strong> Memaparkan sub-menu <em>Status Kemajuan Perjumpaan Mingguan Unit Kokurikulum</em> dan <em>Pecahan Aktiviti Mengikut Peringkat</em>. Sub-menu KPI, pusat muat turun, dan senarai pendaftaran unit dikhaskan untuk log masuk pentadbir SU Kokum.
            </span>
          </div>
        </div>
      )}

      {/* NOTIFIKASI MUAT TURUN CSV (UNTUK SU KOKUM) */}
      {isSukokumLoggedIn && downloadNotice && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-2xl text-emerald-900 text-xs flex items-center justify-between gap-3 shadow-xs animate-fadeIn">
          <div className="flex items-center gap-2 font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{downloadNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setDownloadNotice(null)}
            className="text-emerald-700 hover:text-emerald-900 p-1 text-xs font-bold cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* 2. 4 KAD KPI UTAMA (HANYA UNTUK PENTADBIR SU KOKUM) */}
      {isSukokumLoggedIn && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Aktiviti Dilaksana */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-semibold uppercase tracking-wider">Aktiviti Dilaksana</span>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">{totalActivities}</span>
            <span className="text-xs text-emerald-600 font-semibold flex items-center">
              <ArrowUpRight className="w-3.5 h-3.5" />
              {completedRecords} Disahkan
            </span>
          </div>
          <p className="text-[11px] text-slate-500">
            Daripada {units.length} unit kokurikulum berdaftar
          </p>
        </div>

        {/* KPI 2: Purata Kehadiran */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-semibold uppercase tracking-wider">Purata Kehadiran</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">{averageAttendance}%</span>
            <span className="text-xs text-emerald-600 font-semibold">Sasaran KPM &gt;85%</span>
          </div>
          <p className="text-[11px] text-slate-500">
            Berdasarkan rekod kehadiran perjumpaan mingguan
          </p>
        </div>

        {/* KPI 3: Pencapaian Kejohanan */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-semibold uppercase tracking-wider">Pencapaian Kejohanan</span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">{totalAchievements}</span>
            <span className="text-xs text-amber-600 font-semibold">Pingat & Anugerah</span>
          </div>
          <p className="text-[11px] text-slate-500">
            Peringkat Daerah, Negeri, Kebangsaan & Antarabangsa
          </p>
        </div>

        {/* KPI 4: Status Perjumpaan */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-semibold uppercase tracking-wider">Status 12 Perjumpaan</span>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <CheckCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">
              {units.length - laggingUnits.length} / {units.length}
            </span>
            <span className="text-xs text-indigo-600 font-semibold">Mengikut Jadual</span>
          </div>
          <p className="text-[11px] text-slate-500">
            {laggingUnits.length > 0 ? `${laggingUnits.length} unit memerlukan bimbingan` : 'Semua unit aktif'}
          </p>
        </div>
      </div>
      )}

      {/* 2.5 PUSAT MUAT TURUN SENARAI NAMA MURID (HANYA UNTUK PENTADBIR SU KOKUM) */}
      {isSukokumLoggedIn && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-900 border border-blue-200">
                Pusat Muat Turun Data Murid
              </span>
              <span className="text-xs text-slate-500">• {students.length} Pendaftaran Murid Aktif</span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-1 flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-blue-600" />
              <span>Muat Turun Senarai Nama Murid Mengikut Kategori Kokurikulum</span>
            </h3>
            <p className="text-xs text-slate-500">
              Setiap fail muat turun diformatkan secara ringkas dan khusus: hanya mengandungi <strong className="text-slate-700">Nama Murid</strong>, <strong className="text-slate-700">Kelas</strong>, dan <strong className="text-slate-700">Kategori Unit</strong> berkenaan.
            </p>
          </div>

          <button
            type="button"
            onClick={handleDownloadAllMaster}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs transition-colors self-start sm:self-auto cursor-pointer"
            title="Muat turun senarai induk mengandungi semua murid sekolah dengan pecahan ketiga-tiga unit"
          >
            <Download className="w-3.5 h-3.5 text-blue-400" />
            <span>Muat Turun Senarai Induk (3-dalam-1)</span>
          </button>
        </div>

        {/* 3 Kad Muat Turun Utama */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          {/* Kad 1: Unit Beruniform */}
          <div className="bg-emerald-50/70 rounded-2xl border border-emerald-200 p-4 space-y-3 flex flex-col justify-between hover:shadow-xs transition-all">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded-md bg-emerald-200/70 text-emerald-900 text-[10px] font-extrabold uppercase tracking-wider">
                  {units.filter((u) => u.kategori === 'Unit Beruniform').length} Unit Beruniform
                </span>
                <span className="text-xs font-bold text-emerald-800">
                  {uniformStudentsCount} Murid Didaftar
                </span>
              </div>
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-600" />
                <span>Unit Beruniform</span>
              </h4>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                BSMM, Kadet Bomba, Kadet Polis, KRS, Kadet Remaja Sekolah (Tingkatan 6), KASPA, Pandu Puteri, Pengakap, Pengakap PPKI, PPIM.
              </p>
              <div className="pt-1">
                <span className="inline-block text-[10px] px-2 py-0.5 rounded bg-emerald-100/80 text-emerald-900 font-bold border border-emerald-200 font-mono">
                  Lajur: Nama Murid, Kelas, Unit Beruniform
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleDownloadCategory('Unit Beruniform')}
              className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Muat Turun Unit Beruniform (CSV)</span>
            </button>
          </div>

          {/* Kad 2: Kelab & Persatuan */}
          <div className="bg-blue-50/70 rounded-2xl border border-blue-200 p-4 space-y-3 flex flex-col justify-between hover:shadow-xs transition-all">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded-md bg-blue-200/70 text-blue-900 text-[10px] font-extrabold uppercase tracking-wider">
                  {units.filter((u) => u.kategori === 'Kelab & Persatuan').length} Kelab & Persatuan
                </span>
                <span className="text-xs font-bold text-blue-800">
                  {kelabStudentsCount} Murid Didaftar
                </span>
              </div>
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <BookMarked className="w-4 h-4 text-blue-600" />
                <span>Kelab & Persatuan</span>
              </h4>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Kelab Alam Sekitar, Kelab Doktor Muda, Kelab Malaysiaku, Persatuan STEM, Persatuan Bahasa Melayu, dan lain-lain.
              </p>
              <div className="pt-1">
                <span className="inline-block text-[10px] px-2 py-0.5 rounded bg-blue-100/80 text-blue-900 font-bold border border-blue-200 font-mono">
                  Lajur: Nama Murid, Kelas, Kelab Persatuan
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleDownloadCategory('Kelab & Persatuan')}
              className="w-full py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Muat Turun Kelab & Persatuan (CSV)</span>
            </button>
          </div>

          {/* Kad 3: Sukan & Permainan */}
          <div className="bg-rose-50/70 rounded-2xl border border-rose-200 p-4 space-y-3 flex flex-col justify-between hover:shadow-xs transition-all">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded-md bg-rose-200/70 text-rose-900 text-[10px] font-extrabold uppercase tracking-wider">
                  {units.filter((u) => u.kategori === 'Sukan & Permainan').length} Sukan & Permainan
                </span>
                <span className="text-xs font-bold text-rose-800">
                  {sukanStudentsCount} Murid Didaftar
                </span>
              </div>
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Trophy className="w-4 h-4 text-rose-600" />
                <span>Sukan & Permainan</span>
              </h4>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Badminton, Bola Baling, Bola Jaring, Bola Sepak, Bola Tampar, Catur, Memanah, Olahraga, Petanque Perdana, Petanque PPKI, Petanque Tingkatan 6, Pingpong, Sepak Takraw.
              </p>
              <div className="pt-1">
                <span className="inline-block text-[10px] px-2 py-0.5 rounded bg-rose-100/80 text-rose-900 font-bold border border-rose-200 font-mono">
                  Lajur: Nama Murid, Kelas, Sukan Permainan
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleDownloadCategory('Sukan & Permainan')}
              className="w-full py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Muat Turun Sukan & Permainan (CSV)</span>
            </button>
          </div>

        </div>
      </div>
      )}

      {/* 3. STATUS KEMAJUAN PERJUMPAAN MINGGUAN (DILETAKKAN DI ATAS & DIPISAHKAN MENGIKUT KATEGORI) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden space-y-5 p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800">
                Keutamaan Pemantauan SU
              </span>
              <span className="text-xs text-slate-400">Sasaran KPM: 12 Perjumpaan</span>
            </div>
            <h3 className="text-lg font-bold text-slate-900 mt-1">
              Status Kemajuan Perjumpaan Mingguan Unit Kokurikulum 2027
            </h3>
            <p className="text-xs text-slate-500">
              Dipisahkan mengikut 3 kategori kokurikulum: Unit Beruniform, Kelab & Persatuan, dan Sukan & Permainan.
            </p>
          </div>
        </div>

        {/* Paparan Kategori Unit */}
        <div className="space-y-6">
          {categoriesToDisplay.map((cat) => {
            const CatIcon = cat.icon;
            const catLaggingCount = cat.stats.filter((s) => s.isLagging).length;
            const catTotalMeetings = cat.stats.reduce((acc, s) => acc + s.completedMeetings, 0);
            const catAveragePercent = cat.stats.length > 0 
              ? Math.round(cat.stats.reduce((acc, s) => acc + s.progressPercent, 0) / cat.stats.length)
              : 0;

            return (
              <div 
                key={cat.kategori} 
                className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50/50"
              >
                {/* Header Kategori */}
                <div className={`p-4 ${cat.bgColor} border-b ${cat.borderColor} flex flex-col md:flex-row md:items-center justify-between gap-3`}>
                  <div className="flex items-center gap-2.5">
                    <div className={`p-2 rounded-xl bg-white ${cat.textColor} shadow-xs border ${cat.borderColor}`}>
                      <CatIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2 flex-wrap">
                        <span>{cat.title}</span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-white/80 font-bold border border-slate-200 text-slate-700">
                          {cat.stats.length} Unit
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-white/90 font-bold border border-slate-200 text-slate-800">
                          {cat.studentCount} Orang Murid
                        </span>
                      </h4>
                      <p className="text-[11px] text-slate-600">
                        {catTotalMeetings} jumlah perjumpaan direkodkan • Purata Kemajuan: {catAveragePercent}%
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs flex-wrap">
                    {/* Butang Muat Turun Senarai Murid Kategori Ini (Hanya Admin SU Kokum) */}
                    {isSukokumLoggedIn && (
                      <button
                        type="button"
                        onClick={() => handleDownloadCategory(cat.kategori)}
                        className={`px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 ${cat.textColor} font-bold border ${cat.borderColor} shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer`}
                        title={`Muat turun fail CSV senarai murid untuk semua unit di bawah ${cat.title}`}
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Muat Turun Murid ({cat.studentCount})</span>
                      </button>
                    )}

                    <span className="px-2.5 py-1 rounded-lg bg-white font-semibold text-slate-700 border border-slate-200">
                      Purata: <strong className="text-slate-900">{catAveragePercent}%</strong>
                    </span>

                    {catLaggingCount > 0 ? (
                      <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 font-semibold border border-amber-200 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                        <span>{catLaggingCount} Perlu Perhatian</span>
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 font-semibold border border-emerald-200 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Semua Aktif</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Jadual Unit Kategori */}
                <div className="overflow-x-auto bg-white">
                  <table className="w-full text-xs text-left text-slate-700">
                    <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                      <tr>
                        <th className="p-3">Nama Unit</th>
                        <th className="p-3">Guru Penyelaras</th>
                        <th className="p-3 text-center">Ahli</th>
                        <th className="p-3 text-center">Perjumpaan Selesai</th>
                        <th className="p-3">Kemajuan Sasaran 12 Kali</th>
                        <th className="p-3 text-right">Tindakan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {cat.stats.map(({ unit, completedMeetings, progressPercent, isLagging }) => (
                        <tr key={unit.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3 font-bold text-slate-900">
                            {unit.nama}
                          </td>
                          <td className="p-3 text-slate-600 font-medium">
                            {unit.guruPenyelaras}
                          </td>
                          <td className="p-3 text-center font-semibold text-slate-700">
                            {unit.bilanganAhli}
                          </td>
                          <td className="p-3 text-center font-bold text-blue-700">
                            {completedMeetings} / {unit.sasaranPerjumpaan}
                          </td>
                          <td className="p-3 w-48">
                            <div className="space-y-1">
                              <div className="flex justify-between text-[11px]">
                                <span className="font-bold text-slate-800">{progressPercent}%</span>
                                {isLagging ? (
                                  <span className="text-amber-600 font-bold flex items-center gap-0.5 text-[10px]">
                                    <AlertTriangle className="w-3 h-3" />
                                    Perlu Tambah
                                  </span>
                                ) : (
                                  <span className="text-emerald-700 font-bold text-[10px]">Baik</span>
                                )}
                              </div>
                              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200/60">
                                <div
                                  className={`h-full rounded-full transition-all duration-300 ${
                                    progressPercent >= 100
                                      ? 'bg-emerald-500'
                                      : progressPercent >= 50
                                      ? 'bg-blue-600'
                                      : 'bg-amber-500'
                                  }`}
                                  style={{ width: `${progressPercent}%` }}
                                ></div>
                              </div>
                            </div>
                          </td>
                          <td className="p-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {/* Butang Muat Turun Murid Unit Khusus (Hanya Admin SU Kokum) */}
                              {isSukokumLoggedIn && (
                                <button
                                  type="button"
                                  onClick={() => handleDownloadUnit(unit)}
                                  className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                                  title={`Muat turun senarai murid bagi ${unit.nama} (CSV)`}
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </button>
                              )}
                              
                              <button
                                type="button"
                                onClick={() => onSelectUnit(unit.id)}
                                className="px-2.5 py-1 text-xs font-semibold text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors inline-flex items-center gap-1 cursor-pointer"
                              >
                                <span>Profil</span>
                                <ExternalLink className="w-3 h-3" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SUB-MENU: BILANGAN PELAJAR MENGIKUT UNIT YANG TELAH DIDAFTARKAN (HANYA UNTUK PENTADBIR SU KOKUM) */}
      {isSukokumLoggedIn && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
        {/* Header Sub-Menu */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 flex-wrap">
                  <span>Bilangan Pelajar Mengikut Unit Yang Telah Didaftarkan</span>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                    Sesi 2027
                  </span>
                </h3>
                <p className="text-xs text-slate-500">
                  Taburan pecahan jumlah murid berdaftar bagi setiap daripada {units.length} unit kokurikulum SMK Madai.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadUnitSummaryCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
              title="Muat turun senarai bilangan murid mengikut unit dalam format CSV"
            >
              <Download className="w-3.5 h-3.5 text-indigo-300" />
              <span>Muat Turun Ringkasan (CSV)</span>
            </button>
          </div>
        </div>

        {/* 4 Kad Ringkasan Statistik Murid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="p-4 rounded-xl bg-gradient-to-br from-indigo-50 to-blue-50 border border-indigo-100">
            <p className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider">Keseluruhan Murid</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-slate-900">{totalStudentsEnrolled}</span>
              <span className="text-xs font-medium text-slate-500">orang murid</span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1">{units.length} Unit Kokurikulum</p>
          </div>

          <div className="p-4 rounded-xl bg-gradient-to-br from-blue-50 to-sky-50 border border-blue-100">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">Unit Beruniform</p>
              <Shield className="w-3.5 h-3.5 text-blue-600" />
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-blue-900">{uniformTotalStudents}</span>
              <span className="text-xs font-medium text-slate-500">ahli</span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1">{units.filter((u) => u.kategori === 'Unit Beruniform').length} Badan Beruniform</p>
          </div>

          <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Kelab & Persatuan</p>
              <BookMarked className="w-3.5 h-3.5 text-emerald-600" />
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-emerald-900">{kelabTotalStudents}</span>
              <span className="text-xs font-medium text-slate-500">ahli</span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1">{units.filter((u) => u.kategori === 'Kelab & Persatuan').length} Kelab & Persatuan</p>
          </div>

          <div className="p-4 rounded-xl bg-gradient-to-br from-rose-50 to-orange-50 border border-rose-100">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold text-rose-700 uppercase tracking-wider">Sukan & Permainan</p>
              <Trophy className="w-3.5 h-3.5 text-rose-600" />
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-rose-900">{sukanTotalStudents}</span>
              <span className="text-xs font-medium text-slate-500">ahli</span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1">{units.filter((u) => u.kategori === 'Sukan & Permainan').length} Sukan Permainan</p>
          </div>
        </div>

        {/* Bar Kawalan: Penapis Kategori & Carian */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
          {/* Penapis Kategori Unit */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl overflow-x-auto">
            <button
              type="button"
              onClick={() => setUnitFilterKategori('Semua')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                unitFilterKategori === 'Semua'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua ({unitStudentStats.length})
            </button>
            <button
              type="button"
              onClick={() => setUnitFilterKategori('Unit Beruniform')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                unitFilterKategori === 'Unit Beruniform'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Beruniform ({units.filter((u) => u.kategori === 'Unit Beruniform').length})
            </button>
            <button
              type="button"
              onClick={() => setUnitFilterKategori('Kelab & Persatuan')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                unitFilterKategori === 'Kelab & Persatuan'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Kelab & Persatuan ({units.filter((u) => u.kategori === 'Kelab & Persatuan').length})
            </button>
            <button
              type="button"
              onClick={() => setUnitFilterKategori('Sukan & Permainan')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                unitFilterKategori === 'Sukan & Permainan'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sukan Permainan ({units.filter((u) => u.kategori === 'Sukan & Permainan').length})
            </button>
          </div>

          {/* Kotak Carian Unit */}
          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={unitFilterQuery}
              onChange={(e) => setUnitFilterQuery(e.target.value)}
              placeholder="Cari unit atau penyelaras..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
            />
          </div>
        </div>

        {/* Jadual Bilangan Pelajar Mengikut Unit */}
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-3.5 w-12 text-center">Bil</th>
                <th className="py-3 px-4">Nama Unit Kokurikulum</th>
                <th className="py-3 px-4">Guru Penyelaras</th>
                <th className="py-3 px-4">Kategori</th>
                <th className="py-3 px-4 text-center">Bilangan Murid Didaftar</th>
                <th className="py-3 px-4 text-right">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUnitStats.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Tiada unit yang sepadan dengan carian "{unitFilterQuery}".
                  </td>
                </tr>
              ) : (
                filteredUnitStats.map((item, index) => {
                  const u = item.unit;
                  const isUniform = u.kategori === 'Unit Beruniform';
                  const isKelab = u.kategori === 'Kelab & Persatuan';

                  const badgeColor = isUniform
                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                    : isKelab
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200';

                  const IconComp = isUniform ? Shield : isKelab ? BookMarked : Trophy;

                  return (
                    <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-3.5 text-center font-bold text-slate-400">
                        {index + 1}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className={`p-1.5 rounded-lg border ${badgeColor}`}>
                            <IconComp className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 block">
                              {u.nama}
                            </span>
                            <span className="text-[11px] text-slate-500 font-mono">
                              {u.kodUnit || 'KOKU'} • {u.hariPerjumpaan} ({u.masaPerjumpaan})
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-[11px] font-medium text-slate-700">
                          {u.guruPenyelaras}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-bold border ${badgeColor}`}>
                          {u.kategori}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="inline-flex flex-col items-center">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-indigo-50 text-indigo-700 border border-indigo-200 shadow-2xs">
                            <Users className="w-3 h-3 text-indigo-500" />
                            <span>{item.count} Murid</span>
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onSelectUnit(u.id)}
                          className="px-3 py-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer border border-indigo-200 shadow-2xs"
                          title={`Lihat senarai nama penuh murid bagi unit ${u.nama}`}
                        >
                          <span>Senarai Murid</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* 4. PECAHAN AKTIVITI MENGIKUT PERINGKAT */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-600" />
              <h3 className="text-base font-bold text-slate-900">
                Pecahan Aktiviti Mengikut Peringkat
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Taburan penganjuran dan penyertaan pertandingan mengikut hierarki peringkat Kokurikulum 2027.
            </p>
          </div>
          <span className="text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-lg border border-slate-200 self-start sm:self-auto">
            Jumlah: {totalActivities} Aktiviti
          </span>
        </div>

        {/* 5 Kolum Peringkat: Sekolah, Zon / Daerah, Negeri, Kebangsaan, Antarabangsa */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-center">
          {/* Peringkat Sekolah */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-2xl font-black text-slate-800">{peringkatCounts['Sekolah']}</span>
            <p className="text-[11px] uppercase font-bold text-slate-500">Sekolah</p>
            <p className="text-[10px] text-slate-400">Aktiviti Dalaman</p>
          </div>

          {/* Peringkat Zon / Daerah */}
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 space-y-1">
            <span className="text-2xl font-black text-blue-700">{peringkatCounts['Zon / Daerah']}</span>
            <p className="text-[11px] uppercase font-bold text-blue-800">Zon / Daerah</p>
            <p className="text-[10px] text-blue-600">PPD / Zon Lahad Datu</p>
          </div>

          {/* Peringkat Negeri */}
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
            <span className="text-2xl font-black text-amber-700">{peringkatCounts['Negeri']}</span>
            <p className="text-[11px] uppercase font-bold text-amber-800">Negeri</p>
            <p className="text-[10px] text-amber-600">JPN Sabah</p>
          </div>

          {/* Peringkat Kebangsaan */}
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 space-y-1">
            <span className="text-2xl font-black text-rose-700">{peringkatCounts['Kebangsaan']}</span>
            <p className="text-[11px] uppercase font-bold text-rose-800">Kebangsaan</p>
            <p className="text-[10px] text-rose-600">KPM Malaysia</p>
          </div>

          {/* Peringkat Antarabangsa */}
          <div className="p-4 rounded-xl bg-purple-50 border border-purple-200 space-y-1 col-span-2 sm:col-span-1">
            <span className="text-2xl font-black text-purple-700">{peringkatCounts['Antarabangsa']}</span>
            <p className="text-[11px] uppercase font-bold text-purple-800">Antarabangsa</p>
            <p className="text-[10px] text-purple-600">Global / Serantau</p>
          </div>
        </div>

        {/* Sorotan Ringkasan Pencapaian */}
        <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 space-y-2">
          <div className="flex items-center gap-2 font-bold text-amber-900">
            <Award className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Sorotan Kejayaan Kokurikulum SMK Madai Sesi 2027:</span>
          </div>
          {recentAchievements.length > 0 ? (
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-6 list-disc text-slate-700">
              {recentAchievements.map((rec) => (
                <li key={rec.id} className="text-[11px]">
                  <strong className="text-slate-900">{rec.namaUnit} ({rec.peringkat}):</strong> {rec.pencapaian}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[11px] text-amber-800 pl-6">
              Pencapaian peringkat Daerah, Negeri dan Kebangsaan direkodkan secara langsung daripada pengesahan aktiviti guru penasihat dan dikemukakan dalam Buku Laporan Tahunan.
            </p>
          )}
        </div>
      </div>

    </div>
  );
};
