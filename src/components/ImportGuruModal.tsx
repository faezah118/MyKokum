import React, { useState, useRef, useMemo } from 'react';
import { 
  X, 
  UploadCloud, 
  FileSpreadsheet, 
  ClipboardCopy, 
  Sparkles, 
  Download, 
  Check, 
  AlertCircle, 
  Trash2, 
  GraduationCap, 
  CheckCircle2, 
  HelpCircle,
  Users,
  Shield,
  Trophy,
  BookMarked,
  Info
} from 'lucide-react';
import { UnitKokurikulum, KategoriUnit } from '../types';

export type RolePerananGuru = 'Ketua Penyelaras / Penasihat' | 'Penolong Penyelaras / Penasihat' | 'Guru Penasihat';

export interface ParsedGuruRow {
  namaGuru: string;
  unitDetected: string;
  unitIdMatched: string;
  peranan: RolePerananGuru;
  sesi?: string;
  jawatanLain?: string;
  kategoriUnit?: KategoriUnit;
  noTelefon?: string;
  emel?: string;
  rawRoleTag?: string; // '(K)' | '(P)'
}

export interface ParsedTeacherRow {
  nama: string;
  cleanNama: string;
  roleTag: 'K' | 'P' | null;
  sesi: string;
  kelabRaw: string;
  uniformRaw: string;
  sukanRaw: string;
  jawatanLain: string;
  kelabUnit?: UnitKokurikulum;
  uniformUnit?: UnitKokurikulum;
  sukanUnit?: UnitKokurikulum;
  kelabRole: RolePerananGuru;
  uniformRole: RolePerananGuru;
  sukanRole: RolePerananGuru;
}

interface ImportGuruModalProps {
  units: UnitKokurikulum[];
  onClose: () => void;
  onImportGuru: (
    assignments: ParsedGuruRow[],
    mode: 'replace' | 'append'
  ) => void;
}

export const ImportGuruModal: React.FC<ImportGuruModalProps> = ({
  units,
  onClose,
  onImportGuru,
}) => {
  const [activeTab, setActiveTab] = useState<'paste' | 'upload' | 'sample'>('paste');
  const [pasteContent, setPasteContent] = useState<string>('');
  const [importMode, setImportMode] = useState<'replace' | 'append'>('replace');
  const [parsedTeachers, setParsedTeachers] = useState<ParsedTeacherRow[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Helper untuk mengekstrak tanda (K) atau (P)
  const extractRoleTag = (text: string): 'K' | 'P' | null => {
    if (!text) return null;
    // Semak (K), (KP), atau (Ketua)
    if (/\(\s*(?:k|kp|ketua)\s*\)/i.test(text)) return 'K';
    // Semak (P) atau (Penolong) - pastikan bukan (PPKI)
    if (/\(\s*(?:p|penolong)\s*\)/i.test(text) && !/\(\s*ppki\s*\)/i.test(text)) return 'P';
    return null;
  };

  // Helper untuk membersihkan tanda (K) atau (P) daripada nama guru atau unit
  const cleanRoleTag = (text: string): string => {
    if (!text) return '';
    return text
      .replace(/\(\s*(?:k|kp|p|ketua|penolong)\s*\)/gi, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  };

  // Helper pemadanan nama unit kokurikulum yang pintar & teguh
  const matchUnit = (rawText: string, category: KategoriUnit): UnitKokurikulum | undefined => {
    if (!rawText) return undefined;
    const clean = cleanRoleTag(rawText).toLowerCase().trim();
    if (!clean || clean === '-' || clean === 'tiada' || clean === 'none' || clean === 'n/a') {
      return undefined;
    }

    const targetPool = units.filter((u) => u.kategori === category);

    // 1. Padanan Tepat Nama
    const exact = targetPool.find(
      (u) => u.nama.toLowerCase() === clean || u.nama.toLowerCase().replace(/[^\w\s]/g, '').trim() === clean
    );
    if (exact) return exact;

    // 2. Padanan Alias & Kata Kunci Mengikut Kategori
    if (category === 'Unit Beruniform') {
      if (clean.includes('bomba')) return targetPool.find((u) => u.id === 'ub-kadet-bomba');
      if (clean.includes('pengakap ppki') || clean.includes('scout ppki')) return targetPool.find((u) => u.id === 'ub-pengakap-ppki');
      if (clean.includes('pengakap') || clean.includes('scout')) return targetPool.find((u) => u.id === 'ub-pengakap');
      if (clean.includes('kaspa') || clean.includes('pertahanan awam') || clean.includes('jpa3')) return targetPool.find((u) => u.id === 'ub-kaspa');
      if (clean.includes('polis')) return targetPool.find((u) => u.id === 'ub-kadet-polis');
      if (clean.includes('pandu puteri') || clean.includes('girl guide')) return targetPool.find((u) => u.id === 'ub-pandu-puteri');
      if (clean.includes('krs t6') || clean.includes('remaja sekolah t6')) return targetPool.find((u) => u.id === 'ub-kadet-remaja-sekolah-t6');
      if (clean.includes('krs') || clean.includes('kadet remaja')) return targetPool.find((u) => u.id === 'ub-krs');
      if (clean.includes('bsmm') || clean.includes('pbsm') || clean.includes('sabit merah') || clean.includes('red crescent')) return targetPool.find((u) => u.id === 'ub-bsmm');
      if (clean.includes('ppim') || clean.includes('puteri islam')) return targetPool.find((u) => u.id === 'ub-ppim');
      if (clean.includes('silat') || clean.includes('gayong') || clean.includes('cekak')) return targetPool.find((u) => u.id === 'ub-silat');
    }

    if (category === 'Kelab & Persatuan') {
      if (clean === 'bm' || clean.includes('bahasa melayu') || clean.includes('melayu')) return targetPool.find((u) => u.id === 'kp-bahasa-melayu');
      if (clean === 'bi' || clean.includes('bahasa inggeris') || clean.includes('english')) return targetPool.find((u) => u.id === 'kp-bahasa-inggeris');
      if (clean.includes('stem') || clean.includes('sains')) return targetPool.find((u) => u.id === 'kp-stem');
      if (clean.includes('patriotisme') || clean.includes('sejarah dan patriotisme')) return targetPool.find((u) => u.id === 'kp-sejarah-dan-patriotisme');
      if (clean.includes('sejarah')) return targetPool.find((u) => u.id === 'kp-sejarah');
      if (clean.includes('geografi') || clean.includes('geo')) return targetPool.find((u) => u.id === 'kp-geografi');
      if (clean.includes('islam') || clean.includes('pai') || clean.includes('agama')) return targetPool.find((u) => u.id === 'kp-pendidikan-islam');
      if (clean.includes('ict') || clean.includes('komputer') || clean.includes('it')) return targetPool.find((u) => u.id === 'kp-ict');
      if (clean.includes('psv') || clean.includes('seni visual') || clean.includes('seni visual')) return targetPool.find((u) => u.id === 'kp-psv');
      if (clean.includes('kerjaya') || clean.includes('kaunseling') || clean.includes('prs')) return targetPool.find((u) => u.id === 'kp-kerjaya');
      if (clean.includes('seni tari') || clean.includes('tari') || clean.includes('kebudayaan')) return targetPool.find((u) => u.kodUnit === 'KP-ST-10' || u.id === 'kp-kebudayaan' || u.nama.toLowerCase().includes('tari'));
      if (clean.includes('spbt') || clean.includes('buku teks')) return targetPool.find((u) => u.id === 'kp-spbt');
      if (clean.includes('alam sekitar') || clean.includes('pencinta alam') || clean.includes('alam') || clean.includes('lestari')) return targetPool.find((u) => u.kodUnit === 'KP-ALAM-12' || u.id === 'kp-pencinta-alam' || u.nama.toLowerCase().includes('alam'));
      if (clean.includes('doktor') || clean.includes('doktor muda') || clean.includes('kesihatan')) return targetPool.find((u) => u.id === 'kp-doktor-muda');
      if (clean.includes('koperasi') || clean.includes('koperasi sekolah')) return targetPool.find((u) => u.id === 'kp-koperasi');
      if (clean.includes('jenayah') || clean.includes('kpj') || clean.includes('pencegah jenayah')) return targetPool.find((u) => u.id === 'kp-pencegah-jenayah');
      if (clean.includes('usahawan') || clean.includes('keusahawanan') || clean.includes('usahawan muda')) return targetPool.find((u) => u.id === 'kp-usahawan-muda');
      if (clean.includes('tv') || clean.includes('madai') || clean.includes('media') || clean.includes('penyiaran')) return targetPool.find((u) => u.id === 'kp-tv-madai');
    }

    if (category === 'Sukan & Permainan') {
      if (clean.includes('badminton')) return targetPool.find((u) => u.id === 'sp-badminton');
      if (clean.includes('bola jaring') || clean.includes('netball')) return targetPool.find((u) => u.id === 'sp-bola-jaring');
      if (clean.includes('bola sepak') || clean.includes('football') || clean.includes('soccer')) return targetPool.find((u) => u.id === 'sp-bola-sepak');
      if (clean.includes('bola tampar') || clean.includes('volleyball')) return targetPool.find((u) => u.id === 'sp-bola-tampar');
      if (clean.includes('pingpong') || clean.includes('ping pong') || clean.includes('table tennis')) return targetPool.find((u) => u.id === 'sp-pingpong');
      if (clean.includes('catur') || clean.includes('chess')) return targetPool.find((u) => u.id === 'sp-catur');
      if (clean.includes('olahraga') || clean.includes('balapan') || clean.includes('athletics')) return targetPool.find((u) => u.id === 'sp-olahraga');
      if (clean.includes('bola baling') || clean.includes('handball')) return targetPool.find((u) => u.id === 'sp-bola-baling');
      if (clean.includes('petanque ppki') || clean.includes('petank ppki')) return targetPool.find((u) => u.id === 'sp-petanque-ppki' || u.kodUnit === 'SP-PET-PPKI-09');
      if (
        clean.includes('petanque t6') || 
        clean.includes('petanque tingkatan 6') || 
        clean.includes('petank t6') || 
        clean.includes('pett6') || 
        clean.includes('sp-pett6-13')
      ) {
        return targetPool.find((u) => u.id === 'sp-petanque-tingkatan-6' || u.kodUnit === 'SP-PETT6-13');
      }
      if (
        clean.includes('petanque perdana') || 
        clean.includes('petank perdana') || 
        clean.includes('sp-pet-10') ||
        clean.includes('petanque') || 
        clean.includes('petank')
      ) {
        return targetPool.find((u) => u.id === 'sp-petanque-perdana' || u.kodUnit === 'SP-PET-10');
      }
      if (clean.includes('sepak takraw') || clean.includes('takraw')) return targetPool.find((u) => u.id === 'sp-sepak-takraw');
      if (clean.includes('memanah') || clean.includes('archery')) return targetPool.find((u) => u.id === 'sp-memanah');
    }

    // 3. Substring Partial Match dalam pool
    const partial = targetPool.find(
      (u) => clean.includes(u.nama.toLowerCase()) || u.nama.toLowerCase().includes(clean)
    );
    if (partial) return partial;

    // 4. Fallback jika tersilap kategori
    const anyMatch = units.find(
      (u) => clean.includes(u.nama.toLowerCase()) || u.nama.toLowerCase().includes(clean)
    );
    return anyMatch;
  };

  // Helper untuk menentukan peranan bagi satu unit berdasarkan tag (K) atau (P)
  const determineRole = (
    unitRawText: string,
    teacherRoleTag: 'K' | 'P' | null
  ): RolePerananGuru => {
    // 1. Semak jika ada tanda (K) atau (P) khusus pada teks unit itu sendiri
    const unitTag = extractRoleTag(unitRawText);
    if (unitTag === 'K') return 'Ketua Penyelaras / Penasihat';
    if (unitTag === 'P') return 'Penolong Penyelaras / Penasihat';

    // 2. Jika tiada pada unit, gunakan tanda (K) atau (P) yang terdapat pada nama guru
    if (teacherRoleTag === 'K') return 'Ketua Penyelaras / Penasihat';
    if (teacherRoleTag === 'P') return 'Penolong Penyelaras / Penasihat';

    // 3. Piawai: Guru Penasihat
    return 'Guru Penasihat';
  };

  // Helper parse raw text mengikut format 6 lajur:
  // nama, sesi, kelab persatuan, badan beruniform, sukan permainan, jawatan lain
  const parseRawTextToTeachers = (raw: string): ParsedTeacherRow[] => {
    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return [];

    const results: ParsedTeacherRow[] = [];
    const firstLine = lines[0].toLowerCase();
    const hasHeader = 
      firstLine.includes('nama') || 
      firstLine.includes('sesi') || 
      firstLine.includes('kelab') || 
      firstLine.includes('persatuan') ||
      firstLine.includes('uniform') ||
      firstLine.includes('badan') ||
      firstLine.includes('sukan') ||
      firstLine.includes('jawatan');

    const startIndex = hasHeader ? 1 : 0;

    for (let i = startIndex; i < lines.length; i++) {
      const line = lines[i];
      let tokens: string[] = [];

      if (line.includes('\t')) {
        tokens = line.split('\t').map((t) => t.trim());
      } else if (line.includes(',')) {
        tokens = line.split(',').map((t) => t.trim().replace(/^"|"$/g, ''));
      } else if (line.includes(';')) {
        tokens = line.split(';').map((t) => t.trim());
      } else {
        tokens = [line];
      }

      if (tokens.length === 1 && !isNaN(Number(tokens[0]))) {
        continue;
      }

      // Jika lajur pertama adalah nombor bil (cth: 1, 2, 3), anjak offset
      let colOffset = 0;
      if (tokens.length > 6 && !isNaN(Number(tokens[0])) && tokens[0].length <= 3) {
        colOffset = 1;
      }

      const rawNama = tokens[colOffset] || '';
      const sesi = tokens[colOffset + 1] || 'Pagi';
      const kelabRaw = tokens[colOffset + 2] || '';
      const uniformRaw = tokens[colOffset + 3] || '';
      const sukanRaw = tokens[colOffset + 4] || '';
      const jawatanLain = tokens[colOffset + 5] || '';

      if (rawNama.length < 2) continue;

      // Kesan tanda (K) atau (P) pada nama guru
      const roleTag = extractRoleTag(rawNama);
      const cleanNama = cleanRoleTag(rawNama);

      // Padankan setiap unit
      const kelabUnit = matchUnit(kelabRaw, 'Kelab & Persatuan');
      const uniformUnit = matchUnit(uniformRaw, 'Unit Beruniform');
      const sukanUnit = matchUnit(sukanRaw, 'Sukan & Permainan');

      // Tentukan peranan bagi setiap unit
      const kelabRole = determineRole(kelabRaw, roleTag);
      const uniformRole = determineRole(uniformRaw, roleTag);
      const sukanRole = determineRole(sukanRaw, roleTag);

      results.push({
        nama: rawNama,
        cleanNama,
        roleTag,
        sesi: sesi && sesi !== '-' ? sesi : 'Pagi',
        kelabRaw,
        uniformRaw,
        sukanRaw,
        jawatanLain: jawatanLain && jawatanLain !== '-' ? jawatanLain : '',
        kelabUnit,
        uniformUnit,
        sukanUnit,
        kelabRole,
        uniformRole,
        sukanRole,
      });
    }

    return results;
  };

  const handleProcessPaste = () => {
    setParseError(null);
    if (!pasteContent.trim()) {
      setParseError('Sila tampal teks atau data terlebih dahulu.');
      return;
    }
    const rows = parseRawTextToTeachers(pasteContent);
    if (rows.length === 0) {
      setParseError('Format tidak dikenali. Sila pastikan format lajur: nama, sesi, kelab persatuan, badan beruniform, sukan permainan, jawatan lain.');
      return;
    }
    setParsedTeachers(rows);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setParseError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        setPasteContent(content);
        const rows = parseRawTextToTeachers(content);
        if (rows.length === 0) {
          setParseError('Tiada rekod guru yang sah ditemui dalam fail yang dimuat naik.');
        } else {
          setParsedTeachers(rows);
        }
      }
    };
    reader.onerror = () => {
      setParseError('Gagal membaca fail.');
    };
    reader.readAsText(file);
  };

  // Muatkan Data Contoh 6 Lajur Rasmi SMK Madai Sesi 2027
  const handleLoadSample = () => {
    const sampleText = [
      'nama,sesi,kelab persatuan,badan beruniform,sukan permainan,jawatan lain',
      'Cikgu Ahmad Faris bin Zulkifli (K),Pagi,STEM,Kadet Remaja Sekolah,Badminton,Setiausaha Sukan',
      'Ustazah Nurul Hidayah binti Osman (P),Pagi,Pendidikan Islam,Pergerakan Puteri Islam,Bola Jaring,Penyelaras Dakwah',
      'Cikgu Kamaruddin bin Hashim (K),Petang,Bahasa Melayu,Pengakap,Bola Sepak,Ketua Rumah Sukan Merah',
      'Cikgu Tan Mei Ling,Pagi,Bahasa Inggeris,BSMM,Bola Tampar,-',
      'Cikgu Mohd Razif bin Hamzah (K),Pagi,Sejarah,Kadet Polis,Sepak Takraw,Penyelaras SPBT',
      'Cikgu Nor Aini binti Ismail (P),Petang,Alam Sekitar,KASPA,Petanque Perdana,-',
      'Cikgu Shahril Nizam bin Kassim,Pagi,ICT,KRS T6,Petanque Tingkatan 6,Guru Disiplin',
      'Ustaz Hafizuddin bin Zakaria (K),Pagi,Pendidikan Islam,Silat,Memanah,Guru Kebajikan',
    ].join('\n');

    setPasteContent(sampleText);
    const rows = parseRawTextToTeachers(sampleText);
    setParsedTeachers(rows);
    setParseError(null);
  };

  // Muat Turun Templat CSV Rasmi 6 Lajur yang Diminta
  const handleDownloadTemplate = () => {
    const csvContent = [
      'nama,sesi,kelab persatuan,badan beruniform,sukan permainan,jawatan lain',
      'Cikgu Ahmad Faris bin Zulkifli (K),Pagi,STEM,Kadet Remaja Sekolah,Badminton,Setiausaha Sukan',
      'Ustazah Nurul Hidayah binti Osman (P),Pagi,Pendidikan Islam,Pergerakan Puteri Islam,Bola Jaring,Penyelaras Dakwah',
      'Cikgu Kamaruddin bin Hashim (K),Petang,Bahasa Melayu,Pengakap,Bola Sepak,Ketua Rumah Sukan Merah',
      'Cikgu Tan Mei Ling,Pagi,Bahasa Inggeris,BSMM,Bola Tampar,-',
      'Cikgu Mohd Razif bin Hamzah (K),Pagi,Sejarah,Kadet Polis,Sepak Takraw,Penyelaras SPBT',
      'Cikgu Nor Aini binti Ismail (P),Petang,Alam Sekitar,KASPA,Petanque Perdana,-',
      'Cikgu Shahril Nizam bin Kassim,Pagi,ICT,KRS T6,Petanque Tingkatan 6,Guru Disiplin',
    ].join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'templat_import_guru_smk_madai_6_lajur.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Kemaskini peranan atau unit dalam baris pratonton
  const handleTeacherChange = (
    index: number,
    field: 'kelabRole' | 'uniformRole' | 'sukanRole' | 'kelabUnit' | 'uniformUnit' | 'sukanUnit',
    value: any
  ) => {
    const updated = [...parsedTeachers];
    updated[index] = {
      ...updated[index],
      [field]: value,
    };
    setParsedTeachers(updated);
  };

  const handleRemoveRow = (index: number) => {
    setParsedTeachers(parsedTeachers.filter((_, idx) => idx !== index));
  };

  // Kiraan keseluruhan penugasan unit yang dikesan
  const totalAssignmentsCount = useMemo(() => {
    let count = 0;
    parsedTeachers.forEach((t) => {
      if (t.kelabUnit) count++;
      if (t.uniformUnit) count++;
      if (t.sukanUnit) count++;
    });
    return count;
  }, [parsedTeachers]);

  // Kiraan peranan
  const roleBreakdown = useMemo(() => {
    let ketua = 0;
    let penolong = 0;
    let penasihat = 0;

    parsedTeachers.forEach((t) => {
      if (t.kelabUnit) {
        if (t.kelabRole === 'Ketua Penyelaras / Penasihat') ketua++;
        else if (t.kelabRole === 'Penolong Penyelaras / Penasihat') penolong++;
        else penasihat++;
      }
      if (t.uniformUnit) {
        if (t.uniformRole === 'Ketua Penyelaras / Penasihat') ketua++;
        else if (t.uniformRole === 'Penolong Penyelaras / Penasihat') penolong++;
        else penasihat++;
      }
      if (t.sukanUnit) {
        if (t.sukanRole === 'Ketua Penyelaras / Penasihat') ketua++;
        else if (t.sukanRole === 'Penolong Penyelaras / Penasihat') penolong++;
        else penasihat++;
      }
    });

    return { ketua, penolong, penasihat };
  }, [parsedTeachers]);

  // Sahkan & jana array penugasan guru untuk dihantar ke App.tsx
  const handleConfirmImport = () => {
    if (parsedTeachers.length === 0) return;

    const assignments: ParsedGuruRow[] = [];

    parsedTeachers.forEach((t) => {
      // 1. Kelab & Persatuan
      if (t.kelabUnit) {
        assignments.push({
          namaGuru: t.cleanNama,
          unitDetected: t.kelabRaw,
          unitIdMatched: t.kelabUnit.id,
          peranan: t.kelabRole,
          sesi: t.sesi,
          jawatanLain: t.jawatanLain,
          kategoriUnit: 'Kelab & Persatuan',
          rawRoleTag: t.kelabRole === 'Ketua Penyelaras / Penasihat' ? '(K)' : t.kelabRole === 'Penolong Penyelaras / Penasihat' ? '(P)' : '',
        });
      }

      // 2. Unit Beruniform
      if (t.uniformUnit) {
        assignments.push({
          namaGuru: t.cleanNama,
          unitDetected: t.uniformRaw,
          unitIdMatched: t.uniformUnit.id,
          peranan: t.uniformRole,
          sesi: t.sesi,
          jawatanLain: t.jawatanLain,
          kategoriUnit: 'Unit Beruniform',
          rawRoleTag: t.uniformRole === 'Ketua Penyelaras / Penasihat' ? '(K)' : t.uniformRole === 'Penolong Penyelaras / Penasihat' ? '(P)' : '',
        });
      }

      // 3. Sukan & Permainan
      if (t.sukanUnit) {
        assignments.push({
          namaGuru: t.cleanNama,
          unitDetected: t.sukanRaw,
          unitIdMatched: t.sukanUnit.id,
          peranan: t.sukanRole,
          sesi: t.sesi,
          jawatanLain: t.jawatanLain,
          kategoriUnit: 'Sukan & Permainan',
          rawRoleTag: t.sukanRole === 'Ketua Penyelaras / Penasihat' ? '(K)' : t.sukanRole === 'Penolong Penyelaras / Penasihat' ? '(P)' : '',
        });
      }
    });

    if (assignments.length === 0) {
      setParseError('Tiada sebarang penugasan unit yang sepadan. Sila semak nama unit dalam data.');
      return;
    }

    onImportGuru(assignments, importMode);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col border border-slate-200 overflow-hidden my-auto">
        
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-gradient-to-r from-teal-900 to-slate-900 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-teal-500/20 rounded-xl border border-teal-400/30 text-teal-300">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-400/20 text-teal-300 border border-teal-400/30">
                  Format 6 Lajur Rasmi
                </span>
                <span className="text-xs text-teal-200/80">SMK Madai 2027</span>
              </div>
              <h3 className="text-lg font-bold mt-0.5">Import Senarai Guru Penasihat Kokurikulum</h3>
              <p className="text-xs text-teal-200/80">
                nama, sesi, kelab persatuan, badan beruniform, sukan permainan, jawatan lain
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          
          {/* Penerangan Panduan Format & Tanda (K)/(P) */}
          <div className="p-4 bg-teal-50/80 rounded-2xl border border-teal-200/80 text-xs text-teal-950 space-y-2">
            <div className="flex items-start gap-2.5">
              <Info className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold text-teal-900">
                  Struktur Sel / Lajur Import Guru (Tepat Mengikut Format):
                </p>
                <div className="flex items-center gap-1.5 flex-wrap font-mono text-[11px] text-teal-900 bg-white/80 px-2.5 py-1.5 rounded-lg border border-teal-200">
                  <span className="font-bold">1. nama</span> → 
                  <span className="font-bold">2. sesi</span> → 
                  <span className="font-bold">3. kelab persatuan</span> → 
                  <span className="font-bold">4. badan beruniform</span> → 
                  <span className="font-bold">5. sukan permainan</span> → 
                  <span className="font-bold">6. jawatan lain</span>
                </div>
                <p className="text-[11px] text-teal-800 leading-relaxed pt-1">
                  💡 <strong>Penetapan Peranan Automatik:</strong> Sekiranya ada tanda <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 font-bold border border-amber-300">(K)</span> pada nama guru, sistem menetapkannya sebagai <strong>Ketua Guru Penyelaras / Penasihat</strong>. Sekiranya ada tanda <span className="px-1.5 py-0.5 rounded bg-sky-100 text-sky-900 font-bold border border-sky-300">(P)</span>, sistem menetapkannya sebagai <strong>Penolong Penyelaras</strong>. Tanpa tanda, peranan automatik disetkan sebagai <strong>Guru Penasihat</strong>.
                </p>
              </div>
            </div>
          </div>

          {/* Action Tabs & Template Download */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('paste')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'paste'
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                }`}
              >
                <ClipboardCopy className="w-3.5 h-3.5 inline mr-1" />
                Tampal Teks / Excel (6 Lajur)
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('upload')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'upload'
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                }`}
              >
                <UploadCloud className="w-3.5 h-3.5 inline mr-1" />
                Muat Naik CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('sample');
                  handleLoadSample();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'sample'
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 inline mr-1 text-amber-500" />
                Data Contoh SMK Madai
              </button>
            </div>

            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold shadow-2xs self-start sm:self-auto cursor-pointer"
              title="Muat turun fail templat CSV 6 lajur"
            >
              <Download className="w-3.5 h-3.5 text-teal-700" />
              <span>Muat Turun Templat CSV</span>
            </button>
          </div>

          {/* Mode 1: Paste Input */}
          {(activeTab === 'paste' || activeTab === 'sample') && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <FileSpreadsheet className="w-4 h-4 text-teal-700" />
                  <span>Salin dan tampal data 6 lajur daripada fail Excel / Google Sheets:</span>
                </label>
                <span className="text-[11px] text-slate-500 font-mono">
                  nama, sesi, kelab, uniform, sukan, jawatan lain
                </span>
              </div>
              <textarea
                value={pasteContent}
                onChange={(e) => setPasteContent(e.target.value)}
                placeholder="Contoh:&#10;Cikgu Ahmad Faris bin Zulkifli (K)	Pagi	STEM	Kadet Remaja Sekolah	Badminton	Setiausaha Sukan&#10;Ustazah Nurul Hidayah (P)	Pagi	Pendidikan Islam	Pergerakan Puteri Islam	Bola Jaring	Penyelaras Surau&#10;Cikgu Kamaruddin (K)	Petang	Bahasa Melayu	Pengakap	Bola Sepak	Ketua Rumah Sukan Merah"
                rows={5}
                className="w-full p-3 rounded-xl border border-slate-300 text-xs font-mono focus:ring-2 focus:ring-teal-500 focus:outline-hidden bg-slate-50/50 focus:bg-white transition-all"
              />
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-500">
                  Menyokong salin-tampal dari Excel (pemisah Tab) atau fail teks CSV (pemisah koma).
                </span>
                <button
                  type="button"
                  onClick={handleProcessPaste}
                  className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                >
                  Proses & Pratonton Data Guru
                </button>
              </div>
            </div>
          )}

          {/* Mode 2: File Upload */}
          {activeTab === 'upload' && (
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-teal-300 hover:border-teal-500 bg-teal-50/40 p-8 rounded-2xl text-center cursor-pointer transition-all"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv, .txt, .tsv"
                onChange={handleFileUpload}
                className="hidden"
              />
              <UploadCloud className="w-10 h-10 text-teal-700 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-800">
                {fileName ? `Fail Dipilih: ${fileName}` : 'Klik untuk Pilih Fail CSV Guru Kokurikulum'}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Menyokong fail .csv dengan 6 lajur: nama, sesi, kelab persatuan, badan beruniform, sukan permainan, jawatan lain
              </p>
            </div>
          )}

          {/* Error Notice */}
          {parseError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2 animate-fadeIn">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{parseError}</span>
            </div>
          )}

          {/* Pratonton & Ringkasan Penugasan Guru */}
          {parsedTeachers.length > 0 && (
            <div className="space-y-4 pt-3 border-t border-slate-200">
              
              {/* Kad Statistik Ringkasan Pratonton */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                  <span className="text-xl font-black text-slate-900">{parsedTeachers.length}</span>
                  <p className="text-[10px] font-bold text-slate-500 uppercase">Jumlah Guru</p>
                </div>
                <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 text-center">
                  <span className="text-xl font-black text-teal-800">{totalAssignmentsCount}</span>
                  <p className="text-[10px] font-bold text-teal-700 uppercase">Penugasan Unit</p>
                </div>
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-center">
                  <span className="text-xl font-black text-amber-800">{roleBreakdown.ketua}</span>
                  <p className="text-[10px] font-bold text-amber-700 uppercase">Ketua Penyelaras (K)</p>
                </div>
                <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-center">
                  <span className="text-xl font-black text-sky-800">{roleBreakdown.penolong}</span>
                  <p className="text-[10px] font-bold text-sky-700 uppercase">Penolong (P)</p>
                </div>
              </div>

              {/* Kawalan Mod Import */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <h4 className="text-xs font-bold text-slate-900">
                    Pratonton Data 6 Lajur & Padanan Unit Kokurikulum
                  </h4>
                </div>

                <div className="flex items-center gap-3 text-xs">
                  <span className="font-semibold text-slate-600">Tindakan Pada Pangkalan Data:</span>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="guruImportMode"
                      value="replace"
                      checked={importMode === 'replace'}
                      onChange={() => setImportMode('replace')}
                      className="text-teal-700 focus:ring-teal-500"
                    />
                    <span className="font-medium text-slate-800">Ganti Penyelaras Unit Berkenaan</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="guruImportMode"
                      value="append"
                      checked={importMode === 'append'}
                      onChange={() => setImportMode('append')}
                      className="text-teal-700 focus:ring-teal-500"
                    />
                    <span className="font-medium text-slate-800">Tambah Ke Senarai Sedia Ada</span>
                  </label>
                </div>
              </div>

              {/* Jadual Pratonton 6 Lajur */}
              <div className="border border-slate-200 rounded-xl overflow-hidden max-h-72 overflow-y-auto">
                <table className="w-full text-xs text-left text-slate-700">
                  <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 text-[10px] uppercase sticky top-0 z-10 shadow-2xs">
                    <tr>
                      <th className="p-2.5 w-10 text-center">Bil</th>
                      <th className="p-2.5 min-w-[180px]">Nama Guru & Tanda (K)/(P)</th>
                      <th className="p-2.5 w-16 text-center">Sesi</th>
                      <th className="p-2.5 min-w-[200px]">Kelab & Persatuan</th>
                      <th className="p-2.5 min-w-[200px]">Badan Beruniform</th>
                      <th className="p-2.5 min-w-[200px]">Sukan & Permainan</th>
                      <th className="p-2.5 min-w-[140px]">Jawatan Lain</th>
                      <th className="p-2.5 w-12 text-center">Batal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {parsedTeachers.map((t, idx) => {
                      return (
                        <tr key={idx} className="hover:bg-slate-50 transition-colors">
                          <td className="p-2.5 text-center text-slate-400 font-mono text-[11px]">
                            {idx + 1}
                          </td>

                          {/* 1. Nama Guru */}
                          <td className="p-2.5">
                            <div className="font-bold text-slate-900 flex items-center gap-1.5 flex-wrap">
                              <span>{t.cleanNama}</span>
                              {t.roleTag === 'K' && (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
                                  (K) Ketua
                                </span>
                              )}
                              {t.roleTag === 'P' && (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-sky-100 text-sky-900 border border-sky-300">
                                  (P) Penolong
                                </span>
                              )}
                            </div>
                            {t.roleTag && (
                              <span className="text-[10px] text-slate-400 block mt-0.5 font-mono">
                                Asal: &quot;{t.nama}&quot;
                              </span>
                            )}
                          </td>

                          {/* 2. Sesi */}
                          <td className="p-2.5 text-center">
                            <span className="px-2 py-0.5 rounded-md font-semibold text-[11px] bg-slate-100 text-slate-700 border border-slate-200">
                              {t.sesi || 'Pagi'}
                            </span>
                          </td>

                          {/* 3. Kelab & Persatuan */}
                          <td className="p-2.5">
                            {t.kelabUnit ? (
                              <div className="space-y-1">
                                <div className="flex items-center gap-1 text-[11px] font-bold text-blue-900">
                                  <BookMarked className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                                  <span>{t.kelabUnit.nama}</span>
                                </div>
                                <select
                                  value={t.kelabRole}
                                  onChange={(e) => handleTeacherChange(idx, 'kelabRole', e.target.value as RolePerananGuru)}
                                  className={`w-full px-2 py-1 rounded text-[10px] font-bold border transition-colors ${
                                    t.kelabRole === 'Ketua Penyelaras / Penasihat'
                                      ? 'bg-amber-50 text-amber-900 border-amber-300'
                                      : t.kelabRole === 'Penolong Penyelaras / Penasihat'
                                      ? 'bg-sky-50 text-sky-900 border-sky-300'
                                      : 'bg-slate-50 text-slate-700 border-slate-200'
                                  }`}
                                >
                                  <option value="Ketua Penyelaras / Penasihat">Ketua Penyelaras (K)</option>
                                  <option value="Penolong Penyelaras / Penasihat">Penolong (P)</option>
                                  <option value="Guru Penasihat">Guru Penasihat</option>
                                </select>
                              </div>
                            ) : (
                              <span className="text-slate-400 text-[11px] italic">
                                {t.kelabRaw ? `Tidak dipadankan (${t.kelabRaw})` : '—'}
                              </span>
                            )}
                          </td>

                          {/* 4. Badan Beruniform */}
                          <td className="p-2.5">
                            {t.uniformUnit ? (
                              <div className="space-y-1">
                                <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-900">
                                  <Shield className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                  <span>{t.uniformUnit.nama}</span>
                                </div>
                                <select
                                  value={t.uniformRole}
                                  onChange={(e) => handleTeacherChange(idx, 'uniformRole', e.target.value as RolePerananGuru)}
                                  className={`w-full px-2 py-1 rounded text-[10px] font-bold border transition-colors ${
                                    t.uniformRole === 'Ketua Penyelaras / Penasihat'
                                      ? 'bg-amber-50 text-amber-900 border-amber-300'
                                      : t.uniformRole === 'Penolong Penyelaras / Penasihat'
                                      ? 'bg-sky-50 text-sky-900 border-sky-300'
                                      : 'bg-slate-50 text-slate-700 border-slate-200'
                                  }`}
                                >
                                  <option value="Ketua Penyelaras / Penasihat">Ketua Penyelaras (K)</option>
                                  <option value="Penolong Penyelaras / Penasihat">Penolong (P)</option>
                                  <option value="Guru Penasihat">Guru Penasihat</option>
                                </select>
                              </div>
                            ) : (
                              <span className="text-slate-400 text-[11px] italic">
                                {t.uniformRaw ? `Tidak dipadankan (${t.uniformRaw})` : '—'}
                              </span>
                            )}
                          </td>

                          {/* 5. Sukan & Permainan */}
                          <td className="p-2.5">
                            {t.sukanUnit ? (
                              <div className="space-y-1">
                                <div className="flex items-center gap-1 text-[11px] font-bold text-rose-900">
                                  <Trophy className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                                  <span>{t.sukanUnit.nama}</span>
                                </div>
                                <select
                                  value={t.sukanRole}
                                  onChange={(e) => handleTeacherChange(idx, 'sukanRole', e.target.value as RolePerananGuru)}
                                  className={`w-full px-2 py-1 rounded text-[10px] font-bold border transition-colors ${
                                    t.sukanRole === 'Ketua Penyelaras / Penasihat'
                                      ? 'bg-amber-50 text-amber-900 border-amber-300'
                                      : t.sukanRole === 'Penolong Penyelaras / Penasihat'
                                      ? 'bg-sky-50 text-sky-900 border-sky-300'
                                      : 'bg-slate-50 text-slate-700 border-slate-200'
                                  }`}
                                >
                                  <option value="Ketua Penyelaras / Penasihat">Ketua Penyelaras (K)</option>
                                  <option value="Penolong Penyelaras / Penasihat">Penolong (P)</option>
                                  <option value="Guru Penasihat">Guru Penasihat</option>
                                </select>
                              </div>
                            ) : (
                              <span className="text-slate-400 text-[11px] italic">
                                {t.sukanRaw ? `Tidak dipadankan (${t.sukanRaw})` : '—'}
                              </span>
                            )}
                          </td>

                          {/* 6. Jawatan Lain */}
                          <td className="p-2.5">
                            <span className="text-[11px] text-slate-700">
                              {t.jawatanLain || '—'}
                            </span>
                          </td>

                          {/* Padam Baris */}
                          <td className="p-2.5 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveRow(idx)}
                              className="text-slate-400 hover:text-red-600 p-1 rounded transition-colors cursor-pointer"
                              title="Padam baris guru ini"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <span className="text-xs text-slate-500 font-medium">
            {parsedTeachers.length > 0
              ? `${parsedTeachers.length} orang guru dikesan (${totalAssignmentsCount} penugasan unit kokurikulum)`
              : 'Tampal atau muat naik fail CSV 6 lajur untuk memulakan import'}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirmImport}
              disabled={parsedTeachers.length === 0 || totalAssignmentsCount === 0}
              className="px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Sahkan & Simpan Guru ke Supabase ({totalAssignmentsCount})</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
