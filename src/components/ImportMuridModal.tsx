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
  UserCheck, 
  Layers,
  ArrowRight,
  HelpCircle,
  CheckCircle2,
  AlertTriangle,
  Compass,
  Trophy,
  BookOpen,
  Filter,
  Users
} from 'lucide-react';
import { UnitKokurikulum, MuridUnit, KategoriUnit } from '../types';

export interface ImportMuridModalProps {
  units: UnitKokurikulum[];
  selectedUnitId?: string;
  onClose: () => void;
  onImportComplete?: (unitId: string, count: number) => void;
  onImportStudents?: (
    unitId: string, 
    students: Omit<MuridUnit, 'id' | 'unitId'>[], 
    mode: 'append' | 'replace'
  ) => void;
  onImportMultiUnits?: (
    items: { unitId: string; student: Omit<MuridUnit, 'id' | 'unitId'> }[],
    mode: 'append' | 'replace',
    uniqueStudentCount: number
  ) => void;
}

export interface ParsedStudentRow {
  nama: string;
  noKp: string;
  kelas: string;
  kelabNamaRaw: string;
  uniformNamaRaw: string;
  sukanNamaRaw: string;
  kelabUnit?: UnitKokurikulum;
  uniformUnit?: UnitKokurikulum;
  sukanUnit?: UnitKokurikulum;
  jantina: 'Lelaki' | 'Perempuan';
  isValid: boolean;
  warnings?: string[];
}

export const ImportMuridModal: React.FC<ImportMuridModalProps> = ({
  units,
  selectedUnitId,
  onClose,
  onImportComplete,
  onImportStudents,
  onImportMultiUnits,
}) => {
  const [activeTab, setActiveTab] = useState<'upload' | 'paste' | 'sample'>('upload');
  const [pasteContent, setPasteContent] = useState<string>('');
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');
  const [parsedRows, setParsedRows] = useState<ParsedStudentRow[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [searchFilter, setSearchFilter] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Senarai unit mengikut kategori
  const uniformUnits = useMemo(() => units.filter((u) => u.kategori === 'Unit Beruniform'), [units]);
  const kelabUnits = useMemo(() => units.filter((u) => u.kategori === 'Kelab & Persatuan'), [units]);
  const sukanUnits = useMemo(() => units.filter((u) => u.kategori === 'Sukan & Permainan'), [units]);

  // Algoritma Pemadanan Pintar Unit (Smart Unit Matching)
  const matchUnit = (rawName: string, category: KategoriUnit): UnitKokurikulum | undefined => {
    if (!rawName || !rawName.trim()) return undefined;

    const clean = rawName
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (!clean) return undefined;

    const targetPool = units.filter((u) => u.kategori === category);

    // 1. Padanan Tepat Nama
    const exact = targetPool.find(
      (u) => u.nama.toLowerCase() === clean || u.nama.toLowerCase().replace(/[^\w\s]/g, '').trim() === clean
    );
    if (exact) return exact;

    // 2. Padanan Alias / Kata Kunci Mengikut Kategori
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
      if (clean.includes('psv') || clean.includes('seni visual') || clean.includes('seni')) return targetPool.find((u) => u.id === 'kp-psv');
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
        clean.includes('petank tingkatan 6') || 
        clean.includes('pett6') || 
        clean.includes('sp-pett6-13') ||
        clean.includes('petanque t 6')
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

    // 3. Substring Partial Match
    const partial = targetPool.find(
      (u) => clean.includes(u.nama.toLowerCase()) || u.nama.toLowerCase().includes(clean)
    );
    if (partial) return partial;

    // 4. Fallback: Cari merentasi semua unit jika user tersilap letak lajur
    const anyMatch = units.find(
      (u) => clean.includes(u.nama.toLowerCase()) || u.nama.toLowerCase().includes(clean)
    );
    return anyMatch;
  };

  // Helper untuk menentukan Jantina murid secara automatik
  const deduceGender = (nama: string, noKp: string): 'Lelaki' | 'Perempuan' => {
    const cleanNoKp = noKp.replace(/[^\d]/g, '');
    if (cleanNoKp.length >= 12) {
      const lastDigit = parseInt(cleanNoKp.slice(-1), 10);
      if (!isNaN(lastDigit)) {
        return lastDigit % 2 === 0 ? 'Perempuan' : 'Lelaki';
      }
    }

    const n = nama.toLowerCase();
    if (
      n.includes('binti') || 
      n.includes('bt.') || 
      n.includes(' bt ') || 
      n.includes('a/p') || 
      n.includes('anak perempuan') ||
      n.includes('nur ') ||
      n.includes('siti ') ||
      n.includes('puteri ') ||
      n.includes('fatin ') ||
      n.includes('dayang ')
    ) {
      return 'Perempuan';
    }

    return 'Lelaki';
  };

  // Helper pembahagian token baris CSV (mengambil kira koma di dalam petikan "")
  const tokenizeLine = (line: string): string[] => {
    // Jika format tab (dari salinan Excel)
    if (line.includes('\t')) {
      return line.split('\t').map((t) => t.trim().replace(/^["']|["']$/g, ''));
    }

    // Format CSV biasa atau koma
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    const delimiter = line.includes(';') ? ';' : ',';

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === delimiter && !inQuotes) {
        result.push(current.trim().replace(/^["']|["']$/g, ''));
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current.trim().replace(/^["']|["']$/g, ''));

    return result;
  };

  // Pemprosesan fail CSV ke baris murid
  // Format diminta: nama, nokp, kelas, kelab persatuan, unit beruniform, sukan permainan
  const parseCsvText = (rawText: string): ParsedStudentRow[] => {
    // Buang BOM
    const cleanText = rawText.replace(/^\uFEFF/, '');
    const lines = cleanText.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return [];

    let colNama = 0;
    let colNoKp = 1;
    let colKelas = 2;
    let colKelab = 3;
    let colUniform = 4;
    let colSukan = 5;

    let startIndex = 0;
    const firstLineLower = lines[0].toLowerCase();

    // Semakan jika baris pertama adalah Header
    const isHeader = 
      firstLineLower.includes('nama') || 
      firstLineLower.includes('kp') || 
      firstLineLower.includes('ic') || 
      firstLineLower.includes('kelas') || 
      firstLineLower.includes('kelab') || 
      firstLineLower.includes('uniform') || 
      firstLineLower.includes('sukan');

    if (isHeader) {
      startIndex = 1;
      const headerTokens = tokenizeLine(lines[0]).map((h) => h.toLowerCase());

      headerTokens.forEach((header, idx) => {
        if (header.includes('nama') || header.includes('name') || header.includes('murid')) {
          colNama = idx;
        } else if (header.includes('kp') || header.includes('ic') || header.includes('kad pengenalan')) {
          colNoKp = idx;
        } else if (header.includes('kelas') || header.includes('tingkatan') || header.includes('class')) {
          colKelas = idx;
        } else if (header.includes('kelab') || header.includes('persatuan')) {
          colKelab = idx;
        } else if (header.includes('uniform') || header.includes('badan beruniform') || header.includes('beruniform')) {
          colUniform = idx;
        } else if (header.includes('sukan') || header.includes('permainan') || header.includes('1m1s') || header.includes('sport')) {
          colSukan = idx;
        }
      });
    }

    const rows: ParsedStudentRow[] = [];

    for (let i = startIndex; i < lines.length; i++) {
      const tokens = tokenizeLine(lines[i]);
      if (tokens.length === 0) continue;

      // Semakan jika lajur pertama ialah nombor indeks semata-mata (cth: "1", "2") dan bukan nama
      let offset = 0;
      if (tokens.length > 6 && !isNaN(Number(tokens[0])) && Number(tokens[0]) <= 5000) {
        offset = 1;
      }

      const nama = tokens[colNama + offset] || tokens[0 + offset] || '';
      if (!nama || nama.length < 2) continue;

      const noKp = tokens[colNoKp + offset] || tokens[1 + offset] || '';
      const kelas = tokens[colKelas + offset] || tokens[2 + offset] || '4 Cemerlang';
      const kelabRaw = tokens[colKelab + offset] || tokens[3 + offset] || '';
      const uniformRaw = tokens[colUniform + offset] || tokens[4 + offset] || '';
      const sukanRaw = tokens[colSukan + offset] || tokens[5 + offset] || '';

      const kelabUnit = matchUnit(kelabRaw, 'Kelab & Persatuan');
      const uniformUnit = matchUnit(uniformRaw, 'Unit Beruniform');
      const sukanUnit = matchUnit(sukanRaw, 'Sukan & Permainan');

      const warnings: string[] = [];
      if (kelabRaw && !kelabUnit) warnings.push(`Kelab "${kelabRaw}" belum dipadankan`);
      if (uniformRaw && !uniformUnit) warnings.push(`Uniform "${uniformRaw}" belum dipadankan`);
      if (sukanRaw && !sukanUnit) warnings.push(`Sukan "${sukanRaw}" belum dipadankan`);

      rows.push({
        nama: nama.trim(),
        noKp: noKp.trim(),
        kelas: kelas.trim(),
        kelabNamaRaw: kelabRaw.trim(),
        uniformNamaRaw: uniformRaw.trim(),
        sukanNamaRaw: sukanRaw.trim(),
        kelabUnit,
        uniformUnit,
        sukanUnit,
        jantina: deduceGender(nama, noKp),
        isValid: Boolean(nama.trim().length >= 2),
        warnings: warnings.length > 0 ? warnings : undefined,
      });
    }

    return rows;
  };

  // Muat naik fail
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setParseError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (!content || !content.trim()) {
        setParseError('Fail CSV yang dimuat naik didapati kosong.');
        return;
      }
      setPasteContent(content);
      const rows = parseCsvText(content);
      if (rows.length === 0) {
        setParseError('Tiada rekod murid yang sah dijumpai dalam fail CSV ini. Sila pastikan format mengandungi: nama, nokp, kelas, kelab persatuan, unit beruniform, sukan permainan.');
      } else {
        setParsedRows(rows);
      }
    };
    reader.onerror = () => {
      setParseError('Ralat membaca fail CSV.');
    };
    reader.readAsText(file);
  };

  // Proses tampalan teks
  const handleProcessPaste = () => {
    setParseError(null);
    if (!pasteContent.trim()) {
      setParseError('Sila tampal teks CSV murid terlebih dahulu.');
      return;
    }
    const rows = parseCsvText(pasteContent);
    if (rows.length === 0) {
      setParseError('Tiada rekod murid yang sah dijumpai. Sila pastikan format: nama, nokp, kelas, kelab persatuan, unit beruniform, sukan permainan.');
      return;
    }
    setParsedRows(rows);
  };

  // Contoh data pantas rasmi SMK Madai
  const handleLoadSampleData = () => {
    setParseError(null);
    const sampleRows: ParsedStudentRow[] = [
      {
        nama: 'Muhammad Adam bin Hairul',
        noKp: '090312-12-5511',
        kelas: '4 Cemerlang',
        kelabNamaRaw: 'STEM',
        uniformNamaRaw: 'Kadet Bomba',
        sukanNamaRaw: 'Badminton',
        kelabUnit: matchUnit('STEM', 'Kelab & Persatuan'),
        uniformUnit: matchUnit('Kadet Bomba', 'Unit Beruniform'),
        sukanUnit: matchUnit('Badminton', 'Sukan & Permainan'),
        jantina: 'Lelaki',
        isValid: true,
      },
      {
        nama: 'Nur Damia Insyirah binti Zamri',
        noKp: '090715-12-8822',
        kelas: '4 Cemerlang',
        kelabNamaRaw: 'Bahasa Melayu',
        uniformNamaRaw: 'Pandu Puteri',
        sukanNamaRaw: 'Bola Jaring',
        kelabUnit: matchUnit('Bahasa Melayu', 'Kelab & Persatuan'),
        uniformUnit: matchUnit('Pandu Puteri', 'Unit Beruniform'),
        sukanUnit: matchUnit('Bola Jaring', 'Sukan & Permainan'),
        jantina: 'Perempuan',
        isValid: true,
      },
      {
        nama: 'Aiman Farhan bin Sukor',
        noKp: '100220-12-1133',
        kelas: '3 Arif',
        kelabNamaRaw: 'ICT',
        uniformNamaRaw: 'Pengakap',
        sukanNamaRaw: 'Bola Sepak',
        kelabUnit: matchUnit('ICT', 'Kelab & Persatuan'),
        uniformUnit: matchUnit('Pengakap', 'Unit Beruniform'),
        sukanUnit: matchUnit('Bola Sepak', 'Sukan & Permainan'),
        jantina: 'Lelaki',
        isValid: true,
      },
      {
        nama: 'Nurul Huda binti Bahrin',
        noKp: '100808-12-4400',
        kelas: '3 Bestari',
        kelabNamaRaw: 'Pendidikan Islam',
        uniformNamaRaw: 'PPIM',
        sukanNamaRaw: 'Olahraga',
        kelabUnit: matchUnit('Pendidikan Islam', 'Kelab & Persatuan'),
        uniformUnit: matchUnit('PPIM', 'Unit Beruniform'),
        sukanUnit: matchUnit('Olahraga', 'Sukan & Permainan'),
        jantina: 'Perempuan',
        isValid: true,
      },
      {
        nama: 'Calvin Lee Wei Shen',
        noKp: '110505-12-3344',
        kelas: '2 Amanah',
        kelabNamaRaw: 'Bahasa Inggeris',
        uniformNamaRaw: 'KRS',
        sukanNamaRaw: 'Catur',
        kelabUnit: matchUnit('Bahasa Inggeris', 'Kelab & Persatuan'),
        uniformUnit: matchUnit('KRS', 'Unit Beruniform'),
        sukanUnit: matchUnit('Catur', 'Sukan & Permainan'),
        jantina: 'Lelaki',
        isValid: true,
      },
      {
        nama: 'Dayang Siti Aminah binti Kassim',
        noKp: '110912-12-7755',
        kelas: '2 Dedikasi',
        kelabNamaRaw: 'Doktor Muda',
        uniformNamaRaw: 'BSMM',
        sukanNamaRaw: 'Bola Tampar',
        kelabUnit: matchUnit('Doktor Muda', 'Kelab & Persatuan'),
        uniformUnit: matchUnit('BSMM', 'Unit Beruniform'),
        sukanUnit: matchUnit('Bola Tampar', 'Sukan & Permainan'),
        jantina: 'Perempuan',
        isValid: true,
      },
      {
        nama: 'Muhammad Aliff Haikal bin Shahril',
        noKp: '120101-12-9911',
        kelas: '1 Cekal',
        kelabNamaRaw: 'Sejarah',
        uniformNamaRaw: 'Silat',
        sukanNamaRaw: 'Sepak Takraw',
        kelabUnit: matchUnit('Sejarah', 'Kelab & Persatuan'),
        uniformUnit: matchUnit('Silat', 'Unit Beruniform'),
        sukanUnit: matchUnit('Sepak Takraw', 'Sukan & Permainan'),
        jantina: 'Lelaki',
        isValid: true,
      },
      {
        nama: 'Puteri Nur Balqis binti Mazlan',
        noKp: '120414-12-6633',
        kelas: '1 Bestari',
        kelabNamaRaw: 'Alam Sekitar',
        uniformNamaRaw: 'KASPA',
        sukanNamaRaw: 'Petanque Perdana',
        kelabUnit: matchUnit('Alam Sekitar', 'Kelab & Persatuan'),
        uniformUnit: matchUnit('KASPA', 'Unit Beruniform'),
        sukanUnit: matchUnit('Petanque Perdana', 'Sukan & Permainan'),
        jantina: 'Perempuan',
        isValid: true,
      },
      {
        nama: 'Shahril Nizam bin Kassim',
        noKp: '070520-12-7811',
        kelas: '6 Atas Sastera 2',
        kelabNamaRaw: 'STEM',
        uniformNamaRaw: 'KRS T6',
        sukanNamaRaw: 'Petanque Tingkatan 6',
        kelabUnit: matchUnit('STEM', 'Kelab & Persatuan'),
        uniformUnit: matchUnit('KRS T6', 'Unit Beruniform'),
        sukanUnit: matchUnit('Petanque Tingkatan 6', 'Sukan & Permainan'),
        jantina: 'Lelaki',
        isValid: true,
      },
    ];

    setParsedRows(sampleRows);
    setPasteContent(
      "nama,nokp,kelas,kelab persatuan,unit beruniform,sukan permainan\n" +
      sampleRows.map((s) => `${s.nama},${s.noKp},${s.kelas},${s.kelabNamaRaw},${s.uniformNamaRaw},${s.sukanNamaRaw}`).join('\n')
    );
  };

  // Muat turun templat CSV mengikut format tepat yang diminta
  const handleDownloadTemplate = () => {
    const csvContent = 
      "nama,nokp,kelas,kelab persatuan,unit beruniform,sukan permainan\n" +
      "Muhammad Adam bin Hairul,090312-12-5511,4 Cemerlang,STEM,Kadet Bomba,Badminton\n" +
      "Nur Damia Insyirah binti Zamri,090715-12-8822,4 Cemerlang,Bahasa Melayu,Pandu Puteri,Bola Jaring\n" +
      "Aiman Farhan bin Sukor,100220-12-1133,3 Arif,ICT,Pengakap,Bola Sepak\n" +
      "Nurul Huda binti Bahrin,100808-12-4400,3 Bestari,Pendidikan Islam,PPIM,Olahraga\n" +
      "Calvin Lee Wei Shen,110505-12-3344,2 Amanah,Bahasa Inggeris,KRS,Catur\n" +
      "Dayang Siti Aminah binti Kassim,110912-12-7755,2 Dedikasi,Doktor Muda,BSMM,Bola Tampar\n" +
      "Muhammad Aliff Haikal bin Shahril,120101-12-9911,1 Cekal,Sejarah,Silat,Sepak Takraw\n" +
      "Puteri Nur Balqis binti Mazlan,120414-12-6633,1 Bestari,Alam Sekitar,KASPA,Petanque Perdana\n" +
      "Shahril Nizam bin Kassim,070520-12-7811,6 Atas Sastera 2,STEM,KRS T6,Petanque Tingkatan 6\n";

    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `templat_import_murid_smk_madai_6_lajur.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Padam satu baris dari pratonton
  const handleRemoveRow = (index: number) => {
    setParsedRows(parsedRows.filter((_, i) => i !== index));
  };

  // Kira jumlah pendaftaran kokurikulum
  const totalRegistrations = useMemo(() => {
    return parsedRows.reduce((acc, row) => {
      let count = 0;
      if (row.kelabUnit) count++;
      if (row.uniformUnit) count++;
      if (row.sukanUnit) count++;
      return acc + count;
    }, 0);
  }, [parsedRows]);

  // Statistik unit terbabit
  const unitsInvolved = useMemo(() => {
    const unitSet = new Set<string>();
    parsedRows.forEach((r) => {
      if (r.kelabUnit) unitSet.add(r.kelabUnit.nama);
      if (r.uniformUnit) unitSet.add(r.uniformUnit.nama);
      if (r.sukanUnit) unitSet.add(r.sukanUnit.nama);
    });
    return Array.from(unitSet);
  }, [parsedRows]);

  // Tapis pratonton
  const filteredRows = useMemo(() => {
    if (!searchFilter.trim()) return parsedRows;
    const q = searchFilter.toLowerCase();
    return parsedRows.filter(
      (r) =>
        r.nama.toLowerCase().includes(q) ||
        r.noKp.toLowerCase().includes(q) ||
        r.kelas.toLowerCase().includes(q) ||
        r.kelabNamaRaw.toLowerCase().includes(q) ||
        r.uniformNamaRaw.toLowerCase().includes(q) ||
        r.sukanNamaRaw.toLowerCase().includes(q)
    );
  }, [parsedRows, searchFilter]);

  // Simpan data murid ke dalam sistem
  const handleSaveImport = () => {
    if (parsedRows.length === 0) {
      setParseError('Tiada senarai murid untuk diimport.');
      return;
    }

    // Jana senarai penugasan merentasi unit
    const multiItems: { unitId: string; student: Omit<MuridUnit, 'id' | 'unitId'> }[] = [];

    parsedRows.forEach((row) => {
      const studentBase: Omit<MuridUnit, 'id' | 'unitId'> = {
        namaMurid: row.nama,
        noKp: row.noKp,
        tingkatanKelas: row.kelas,
        jantina: row.jantina,
        jawatan: 'Ahli Aktif',
        kelabPersatuan: row.kelabUnit ? row.kelabUnit.nama : row.kelabNamaRaw,
        unitBeruniform: row.uniformUnit ? row.uniformUnit.nama : row.uniformNamaRaw,
        sukanPermainan: row.sukanUnit ? row.sukanUnit.nama : row.sukanNamaRaw,
      };

      // 1. Daftar ke Kelab & Persatuan
      if (row.kelabUnit) {
        multiItems.push({
          unitId: row.kelabUnit.id,
          student: { ...studentBase },
        });
      }

      // 2. Daftar ke Unit Beruniform
      if (row.uniformUnit) {
        multiItems.push({
          unitId: row.uniformUnit.id,
          student: { ...studentBase },
        });
      }

      // 3. Daftar ke Sukan & Permainan
      if (row.sukanUnit) {
        multiItems.push({
          unitId: row.sukanUnit.id,
          student: { ...studentBase },
        });
      }

      // Sekiranya tiada satu pun unit dipadankan tetapi ada selectedUnitId
      if (!row.kelabUnit && !row.uniformUnit && !row.sukanUnit && selectedUnitId) {
        multiItems.push({
          unitId: selectedUnitId,
          student: { ...studentBase },
        });
      }
    });

    if (multiItems.length === 0) {
      setParseError('Sila pastikan sekurang-kurangnya nama kelab, unit beruniform, atau sukan permainan dipadankan dengan unit sekolah.');
      return;
    }

    if (onImportMultiUnits) {
      onImportMultiUnits(multiItems, importMode, parsedRows.length);
    } else if (onImportStudents && selectedUnitId) {
      const studentsForTarget = multiItems
        .filter((item) => item.unitId === selectedUnitId)
        .map((item) => item.student);
      onImportStudents(selectedUnitId, studentsForTarget, importMode);
    }

    if (onImportComplete) {
      onImportComplete(selectedUnitId || 'multi', parsedRows.length);
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 no-print animate-fadeIn">
      <div className="bg-white w-full max-w-5xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh] border border-slate-200">
        
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-slate-950 via-blue-950 to-slate-900 text-white px-6 py-5 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-blue-600/90 flex items-center justify-center text-white shadow-lg ring-2 ring-blue-400/30">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-extrabold tracking-tight">
                  Import Senarai Murid Kokurikulum (Format CSV)
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-500/20 text-blue-300 border border-blue-400/30">
                  SMK Madai
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Struktur CSV: <span className="text-amber-300 font-bold font-mono">nama, nokp, kelas, kelab persatuan, unit beruniform, sukan permainan</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
            title="Tutup Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="overflow-y-auto p-5 sm:p-6 space-y-5 flex-1 text-xs">
          
          {/* Format Explanation Cards */}
          <div className="bg-blue-50/70 border border-blue-200/80 rounded-2xl p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
              <span className="font-bold text-blue-950 text-xs flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Susunan 6 Lajur Fail CSV yang Diselaraskan:</span>
              </span>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] shadow-xs transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Muat Turun Templat CSV (.csv)</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              <div className="bg-white p-2.5 rounded-xl border border-blue-200/70 shadow-2xs">
                <div className="text-[10px] font-bold text-blue-600 uppercase">Lajur 1</div>
                <div className="font-extrabold text-slate-900 mt-0.5">nama</div>
                <div className="text-[10px] text-slate-500 truncate">Nama Penuh Murid</div>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-blue-200/70 shadow-2xs">
                <div className="text-[10px] font-bold text-blue-600 uppercase">Lajur 2</div>
                <div className="font-extrabold text-slate-900 mt-0.5">nokp</div>
                <div className="text-[10px] text-slate-500 truncate">No Kad Pengenalan</div>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-blue-200/70 shadow-2xs">
                <div className="text-[10px] font-bold text-blue-600 uppercase">Lajur 3</div>
                <div className="font-extrabold text-slate-900 mt-0.5">kelas</div>
                <div className="text-[10px] text-slate-500 truncate">Tingkatan / Kelas</div>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-blue-200/70 shadow-2xs">
                <div className="text-[10px] font-bold text-emerald-600 uppercase flex items-center gap-1">
                  <BookOpen className="w-2.5 h-2.5" />
                  <span>Lajur 4</span>
                </div>
                <div className="font-extrabold text-slate-900 mt-0.5">kelab persatuan</div>
                <div className="text-[10px] text-slate-500 truncate">18 Unit Kelab</div>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-blue-200/70 shadow-2xs">
                <div className="text-[10px] font-bold text-amber-600 uppercase flex items-center gap-1">
                  <Compass className="w-2.5 h-2.5" />
                  <span>Lajur 5</span>
                </div>
                <div className="font-extrabold text-slate-900 mt-0.5">unit beruniform</div>
                <div className="text-[10px] text-slate-500 truncate">11 Badan Uniform</div>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-blue-200/70 shadow-2xs">
                <div className="text-[10px] font-bold text-purple-600 uppercase flex items-center gap-1">
                  <Trophy className="w-2.5 h-2.5" />
                  <span>Lajur 6</span>
                </div>
                <div className="font-extrabold text-slate-900 mt-0.5">sukan permainan</div>
                <div className="text-[10px] text-slate-500 truncate">12 Unit Sukan</div>
              </div>
            </div>
          </div>

          {/* Action Tabs & Mode Selection */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setActiveTab('upload')}
                className={`px-3.5 py-2 rounded-xl font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'upload'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <UploadCloud className="w-4 h-4" />
                <span>Muat Naik Fail CSV (.csv)</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('paste')}
                className={`px-3.5 py-2 rounded-xl font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'paste'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <ClipboardCopy className="w-4 h-4" />
                <span>Salin & Tampal Teks</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('sample');
                  handleLoadSampleData();
                }}
                className={`px-3.5 py-2 rounded-xl font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'sample'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span>Contoh Data SMK Madai</span>
              </button>
            </div>

            {/* Mod Import */}
            <div className="flex items-center gap-3 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 text-xs">
              <span className="font-bold text-slate-700">Mod Simpan:</span>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="importMode"
                  value="append"
                  checked={importMode === 'append'}
                  onChange={() => setImportMode('append')}
                  className="text-blue-600 focus:ring-blue-500"
                />
                <span className="font-semibold text-slate-700">Kemas kini / Tambah</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="importMode"
                  value="replace"
                  checked={importMode === 'replace'}
                  onChange={() => setImportMode('replace')}
                  className="text-blue-600 focus:ring-blue-500"
                />
                <span className="font-semibold text-rose-700">Gantikan Semua</span>
              </label>
            </div>
          </div>

          {/* TAB 1: Upload File */}
          {activeTab === 'upload' && (
            <div className="space-y-3">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-blue-300 hover:border-blue-600 p-8 sm:p-10 rounded-2xl text-center cursor-pointer bg-blue-50/20 hover:bg-blue-50/50 transition-all group"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv, .txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <div className="w-14 h-14 rounded-2xl bg-blue-100 text-blue-700 mx-auto flex items-center justify-center mb-3 group-hover:scale-105 transition-transform shadow-2xs">
                  <UploadCloud className="w-7 h-7" />
                </div>
                <h4 className="font-bold text-slate-900 text-sm">
                  {fileName ? fileName : 'Pilih atau Tarik Fail CSV Anda ke Sini'}
                </h4>
                <p className="text-slate-500 text-xs mt-1 max-w-md mx-auto">
                  Pastikan fail mempunyai susunan lajur: <strong>nama, nokp, kelas, kelab persatuan, unit beruniform, sukan permainan</strong>
                </p>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-blue-200 text-blue-700 font-semibold text-[11px] mt-3">
                  <span>Format Disokong: .CSV, .TXT (Koma, Semicolon, atau Tab Delimited)</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Salin & Tampal */}
          {activeTab === 'paste' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-500 font-medium">
                  Tampal terus data baris CSV atau lajur yang disalin dari Microsoft Excel / Google Sheets:
                </span>
                <span className="text-[10px] text-blue-600 font-mono">
                  nama,nokp,kelas,kelab persatuan,unit beruniform,sukan permainan
                </span>
              </div>
              <textarea
                rows={6}
                value={pasteContent}
                onChange={(e) => setPasteContent(e.target.value)}
                placeholder={`nama,nokp,kelas,kelab persatuan,unit beruniform,sukan permainan\nMuhammad Adam bin Hairul,090312-12-5511,4 Cemerlang,STEM,Kadet Bomba,Badminton\nNur Damia Insyirah binti Zamri,090715-12-8822,4 Cemerlang,Bahasa Melayu,Pandu Puteri,Bola Jaring`}
                className="w-full p-3 font-mono text-[11px] rounded-2xl border border-slate-300 focus:ring-2 focus:ring-blue-500 bg-white leading-relaxed"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleProcessPaste}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <span>Imbas & Pratonton Data CSV</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: Sample Data */}
          {activeTab === 'sample' && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <span className="font-bold block text-xs">Contoh Data Rasmi SMK Madai Dimuatkan</span>
                  <span className="text-[11px] text-emerald-800">
                    8 orang murid contoh dengan padanan lengkap 3 kategori kokurikulum sedia untuk disemak dan diimport.
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLoadSampleData}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shrink-0 cursor-pointer shadow-2xs"
              >
                Muat Semula Contoh
              </button>
            </div>
          )}

          {/* Ralat Pemprosesan */}
          {parseError && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="leading-relaxed font-semibold">{parseError}</div>
            </div>
          )}

          {/* PRATONTON JADUAL MURID (PREVIEW TABLE) */}
          {parsedRows.length > 0 && (
            <div className="space-y-3 pt-2">
              
              {/* Kad Ringkasan Data */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Jumlah Murid Unik</span>
                    <div className="text-xl font-black text-slate-900">{parsedRows.length} Orang</div>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                    <Users className="w-4 h-4" />
                  </div>
                </div>

                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Pendaftaran Kokurikulum</span>
                    <div className="text-xl font-black text-emerald-700">{totalRegistrations} Rekod</div>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                    <Layers className="w-4 h-4" />
                  </div>
                </div>

                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Unit Sekolah Terlibat</span>
                    <div className="text-xl font-black text-blue-700">{unitsInvolved.length} Unit</div>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                    <Check className="w-4 h-4" />
                  </div>
                </div>
              </div>

              {/* Baris Carian & Tindakan Pratonton */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-slate-900 text-xs">
                    Pratonton Senarai Murid ({filteredRows.length} / {parsedRows.length}):
                  </span>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Tapis carian murid..."
                      value={searchFilter}
                      onChange={(e) => setSearchFilter(e.target.value)}
                      className="px-2.5 py-1 text-[11px] rounded-lg border border-slate-300 focus:ring-1 focus:ring-blue-500 bg-white w-48"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setParsedRows([])}
                  className="text-rose-600 hover:text-rose-800 font-bold flex items-center gap-1 self-end cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Kosongkan Semua</span>
                </button>
              </div>

              {/* Jadual Pratonton */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden max-h-72 overflow-y-auto shadow-2xs">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-slate-900 text-white sticky top-0 font-bold z-10">
                    <tr>
                      <th className="p-2.5 w-10 text-center">Bil</th>
                      <th className="p-2.5">Nama Murid</th>
                      <th className="p-2.5">No. KP</th>
                      <th className="p-2.5">Kelas</th>
                      <th className="p-2.5">
                        <span className="inline-flex items-center gap-1 text-emerald-300">
                          <BookOpen className="w-3 h-3" />
                          <span>Kelab & Persatuan</span>
                        </span>
                      </th>
                      <th className="p-2.5">
                        <span className="inline-flex items-center gap-1 text-amber-300">
                          <Compass className="w-3 h-3" />
                          <span>Unit Beruniform</span>
                        </span>
                      </th>
                      <th className="p-2.5">
                        <span className="inline-flex items-center gap-1 text-purple-300">
                          <Trophy className="w-3 h-3" />
                          <span>Sukan & Permainan</span>
                        </span>
                      </th>
                      <th className="p-2.5 text-center w-12">Tindakan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-blue-50/40 transition-colors">
                        <td className="p-2.5 text-center text-slate-400 font-mono">{idx + 1}</td>
                        <td className="p-2.5">
                          <div className="font-extrabold text-slate-900">{row.nama}</div>
                          <span className={`inline-block text-[9px] px-1.5 py-0.2 rounded font-bold ${
                            row.jantina === 'Perempuan' 
                              ? 'bg-rose-50 text-rose-700 border border-rose-200' 
                              : 'bg-blue-50 text-blue-700 border border-blue-200'
                          }`}>
                            {row.jantina}
                          </span>
                        </td>
                        <td className="p-2.5 text-slate-600 font-mono">{row.noKp || '-'}</td>
                        <td className="p-2.5">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 font-bold border border-slate-200">
                            {row.kelas}
                          </span>
                        </td>

                        {/* Kelab & Persatuan */}
                        <td className="p-2.5">
                          {row.kelabUnit ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                              <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                              <span>{row.kelabUnit.nama}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px]">
                              <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
                              <span>{row.kelabNamaRaw || 'Tiada'}</span>
                            </span>
                          )}
                        </td>

                        {/* Unit Beruniform */}
                        <td className="p-2.5">
                          {row.uniformUnit ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 border border-blue-200 font-bold">
                              <Check className="w-3 h-3 text-blue-600 shrink-0" />
                              <span>{row.uniformUnit.nama}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px]">
                              <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
                              <span>{row.uniformNamaRaw || 'Tiada'}</span>
                            </span>
                          )}
                        </td>

                        {/* Sukan & Permainan */}
                        <td className="p-2.5">
                          {row.sukanUnit ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 text-purple-800 border border-purple-200 font-bold">
                              <Check className="w-3 h-3 text-purple-600 shrink-0" />
                              <span>{row.sukanUnit.nama}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px]">
                              <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
                              <span>{row.sukanNamaRaw || 'Tiada'}</span>
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="p-2.5 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveRow(idx)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Buang murid ini"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="text-slate-600 text-xs">
            {parsedRows.length > 0 ? (
              <span>
                Sedia untuk menyimpan: <strong className="text-slate-900">{parsedRows.length} orang murid</strong> ({totalRegistrations} pendaftaran merentasi {unitsInvolved.length} unit)
              </span>
            ) : (
              <span className="text-slate-400">
                Sila muat naik fail CSV atau tampal teks untuk memulakan semakan.
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 rounded-xl hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSaveImport}
              disabled={parsedRows.length === 0}
              className={`px-5 py-2.5 rounded-xl text-white text-xs font-bold shadow-md transition-all flex items-center gap-2 ${
                parsedRows.length > 0
                  ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-500/20 cursor-pointer'
                  : 'bg-slate-400 cursor-not-allowed opacity-60'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>Simpan Senarai Murid ({parsedRows.length} Murid)</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
