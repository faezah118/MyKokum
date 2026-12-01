import React, { useState, useEffect, useRef } from 'react';
import logoSmkMadai from '../assets/logo_smkm.png';
import { 
  Lock, 
  User, 
  Eye, 
  EyeOff, 
  AlertCircle, 
  CheckCircle2, 
  ArrowRight, 
  School, 
  Sparkles,
  ArrowLeft,
  Settings,
  Upload,
  RotateCcw,
  Save,
  Image as ImageIcon,
  Type,
  RefreshCw,
  UserCheck
} from 'lucide-react';
import { SystemSettings } from '../types';
import { DEFAULT_SYSTEM_SETTINGS } from '../utils/storage';
import { uploadSystemLogoToSupabase } from '../services/supabase';

interface LoginPageProps {
  isLoggedIn?: boolean;
  systemSettings?: SystemSettings;
  onSaveSystemSettings?: (settings: SystemSettings) => Promise<void>;
  onResetSystemSettings?: () => Promise<void>;
  onLoginSuccess: (username: string) => void;
  onLogout?: () => void;
  onNavigateLaporan?: () => void;
  onCancel?: () => void;
}

// Helper: mampatkan logo kepada Data URL ringan jika muat naik storan awan tidak tersedia
const compressImageToDataUrl = (file: File, maxDim = 512): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result;
      if (typeof result !== 'string') {
        reject(new Error('Gagal membaca fail gambar'));
        return;
      }
      // SVG terus guna data URL asal
      if (file.type === 'image/svg+xml') {
        resolve(result);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/png', 0.9));
      };
      img.onerror = () => reject(new Error('Format gambar tidak sah'));
      img.src = result;
    };
    reader.onerror = () => reject(new Error('Gagal membaca fail'));
    reader.readAsDataURL(file);
  });
};

export const LoginPage: React.FC<LoginPageProps> = ({
  isLoggedIn = false,
  systemSettings = DEFAULT_SYSTEM_SETTINGS,
  onSaveSystemSettings,
  onResetSystemSettings,
  onLoginSuccess,
  onLogout,
  onNavigateLaporan,
  onCancel,
}) => {
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // State Tetapan Sistem (Logo & Nama Sistem) dalam Akaun SU Kokum
  const [namaSistem, setNamaSistem] = useState<string>(systemSettings.namaSistem);
  const [namaSekolah, setNamaSekolah] = useState<string>(systemSettings.namaSekolah);
  const [sesiLabel, setSesiLabel] = useState<string>(systemSettings.sesiLabel);
  const [sloganSistem, setSloganSistem] = useState<string>(systemSettings.sloganSistem);
  const [namaPkKokurikulum, setNamaPkKokurikulum] = useState<string>(
    systemSettings.namaPkKokurikulum || DEFAULT_SYSTEM_SETTINGS.namaPkKokurikulum
  );
  const [logoUrl, setLogoUrl] = useState<string>(systemSettings.logoUrl);
  const [isUploadingLogo, setIsUploadingLogo] = useState<boolean>(false);
  const [isSavingSettings, setIsSavingSettings] = useState<boolean>(false);
  const [settingsFeedback, setSettingsFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setNamaSistem(systemSettings.namaSistem);
    setNamaSekolah(systemSettings.namaSekolah);
    setSesiLabel(systemSettings.sesiLabel);
    setSloganSistem(systemSettings.sloganSistem);
    setNamaPkKokurikulum(systemSettings.namaPkKokurikulum || DEFAULT_SYSTEM_SETTINGS.namaPkKokurikulum);
    setLogoUrl(systemSettings.logoUrl);
  }, [systemSettings]);

  const activeLogoPreview = logoUrl || logoSmkMadai || '/logo_smkm.png';
  const previewSystemName = namaSistem.trim() || DEFAULT_SYSTEM_SETTINGS.namaSistem;
  const previewHasPlus = previewSystemName.endsWith('+') && previewSystemName.length > 1;
  const previewBaseName = previewHasPlus ? previewSystemName.slice(0, -1) : previewSystemName;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsLoading(true);

    setTimeout(() => {
      const cleanUser = username.trim().toLowerCase();
      const cleanPass = password.trim();

      // Semakan Kredensial SU Kokum: Username: Sukokum, Katalaluan: 12345678
      if (cleanUser === 'sukokum' && cleanPass === '12345678') {
        setIsLoading(false);
        onLoginSuccess('Sukokum');
      } else {
        setIsLoading(false);
        setErrorMsg('Username atau katalaluan tidak tepat. Sila gunakan Username: Sukokum dan Katalaluan: 12345678');
      }
    }, 400);
  };

  // Helper untuk auto-fill akaun SU Kokum
  const handleAutoFill = () => {
    setUsername('Sukokum');
    setPassword('12345678');
    setErrorMsg(null);
  };

  // Muat naik fail logo sistem
  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setSettingsFeedback({ type: 'error', text: 'Sila pilih fail gambar yang sah (PNG, JPG, WEBP atau SVG).' });
      return;
    }

    setIsUploadingLogo(true);
    setSettingsFeedback(null);
    try {
      // Cuba muat naik ke Supabase Storage terlebih dahulu
      const uploadRes = await uploadSystemLogoToSupabase(file);
      if (uploadRes.success && uploadRes.url) {
        setLogoUrl(uploadRes.url);
        setSettingsFeedback({
          type: 'success',
          text: 'Logo baharu berjaya dimuat naik. Klik "Simpan Tetapan Sistem" untuk menggunakan logo ini.',
        });
      } else {
        // Fallback: simpan sebagai Data URL termampat jika storan awan tidak tersedia
        const dataUrl = await compressImageToDataUrl(file);
        setLogoUrl(dataUrl);
        setSettingsFeedback({
          type: 'success',
          text: 'Logo dipilih. Klik "Simpan Tetapan Sistem" untuk mengaktifkan perubahan.',
        });
      }
    } catch (err) {
      setSettingsFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal memproses fail gambar logo.',
      });
    } finally {
      setIsUploadingLogo(false);
      if (logoInputRef.current) {
        logoInputRef.current.value = '';
      }
    }
  };

  // Simpan tetapan logo & nama sistem
  const handleSaveSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveSystemSettings) return;
    if (!namaSistem.trim()) {
      setSettingsFeedback({ type: 'error', text: 'Nama sistem tidak boleh dibiarkan kosong.' });
      return;
    }

    setIsSavingSettings(true);
    setSettingsFeedback(null);
    try {
      await onSaveSystemSettings({
        namaSistem: namaSistem.trim(),
        namaSekolah: namaSekolah.trim() || DEFAULT_SYSTEM_SETTINGS.namaSekolah,
        sesiLabel: sesiLabel.trim() || DEFAULT_SYSTEM_SETTINGS.sesiLabel,
        sloganSistem: sloganSistem.trim() || DEFAULT_SYSTEM_SETTINGS.sloganSistem,
        namaPkKokurikulum: namaPkKokurikulum.trim() || DEFAULT_SYSTEM_SETTINGS.namaPkKokurikulum,
        logoUrl: logoUrl.trim(),
      });
      setSettingsFeedback({
        type: 'success',
        text: 'Tetapan sistem, logo, dan nama PK Kokurikulum berjaya dikemaskini dan disimpan.',
      });
    } catch {
      setSettingsFeedback({
        type: 'error',
        text: 'Gagal menyimpan tetapan sistem. Sila cuba lagi.',
      });
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Set semula ke logo & nama sistem asal
  const handleResetSettings = async () => {
    if (!onResetSystemSettings) return;
    setIsSavingSettings(true);
    setSettingsFeedback(null);
    try {
      await onResetSystemSettings();
      setSettingsFeedback({
        type: 'success',
        text: 'Logo dan nama sistem telah ditetapkan semula kepada tetapan asal.',
      });
    } finally {
      setIsSavingSettings(false);
    }
  };

  if (isLoggedIn) {
    return (
      <div className="min-h-[75vh] flex flex-col justify-center items-center py-8 px-4 sm:px-6 lg:px-8 animate-fadeIn">
        <div className="w-full max-w-3xl space-y-6">
          
          {/* Header Akaun SU Kokum */}
          <div className="text-center space-y-3">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-600 text-white shadow-lg ring-4 ring-emerald-100">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-900 border border-emerald-300">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>Sesi Aktif: Setiausaha Kokurikulum</span>
              </span>
              <h2 className="text-2xl font-black text-slate-900 mt-2">
                Akaun SU Kokum Sedang Log Masuk
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Urus akses pentadbiran kokurikulum dan tetapan identiti sistem anda di sini.
              </p>
            </div>
          </div>

          {/* KARTU TETAPAN SISTEM: UBAH LOGO & NAMA SISTEM */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-md overflow-hidden">
            <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white px-6 py-4 flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-300">
                  <Settings className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold tracking-tight">
                    Tetapan Logo & Nama Sistem
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    Ubah logo rasmi, nama sistem, nama sekolah dan keterangan pada header, OPR & buku laporan
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-500/20 text-blue-200 border border-blue-400/30">
                Tetapan Pentadbir SU Kokum
              </span>
            </div>

            <form onSubmit={handleSaveSettingsSubmit} className="p-6 space-y-5 text-xs">
              
              {/* Pratonton Langsung Header */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Pratonton Paparan Header Sistem
                </span>
                <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center border border-slate-200 p-1 shrink-0 overflow-hidden ring-2 ring-blue-50">
                    <img
                      src={activeLogoPreview}
                      alt="Pratonton Logo Sistem"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-lg font-bold tracking-tight text-slate-900">
                        {previewBaseName}
                        {previewHasPlus && <span className="text-blue-600 font-extrabold">+</span>}
                      </span>
                      {namaSekolah.trim() && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-900 border border-blue-200">
                          <School className="w-3 h-3 text-blue-700" />
                          <span>{namaSekolah.trim()}</span>
                        </span>
                      )}
                      {sesiLabel.trim() && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                          {sesiLabel.trim()}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {sloganSistem.trim() || `Sistem Berpusat Kokurikulum ${namaSekolah.trim() || 'Sekolah'}`}
                    </p>
                  </div>
                </div>
              </div>

              {/* Feedback Message */}
              {settingsFeedback && (
                <div
                  className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2 ${
                    settingsFeedback.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {settingsFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span>{settingsFeedback.text}</span>
                </div>
              )}

              {/* Bahagian 1: Ubah Logo Sistem */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <label className="font-bold text-slate-800 flex items-center gap-1.5 text-xs">
                    <ImageIcon className="w-4 h-4 text-blue-600" />
                    <span>Logo Rasmi Sistem / Sekolah</span>
                  </label>
                  {logoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setLogoUrl('');
                        setSettingsFeedback(null);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-rose-600 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Guna Logo Asal</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <div className="w-20 h-20 rounded-2xl bg-slate-50 border border-slate-200 p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                    <img
                      src={activeLogoPreview}
                      alt="Logo Semasa"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex-1 w-full space-y-2.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        onChange={handleLogoFileChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        disabled={isUploadingLogo}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold border border-blue-200 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {isUploadingLogo ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>{isUploadingLogo ? 'Memuat Naik Logo...' : 'Muat Naik Gambar Logo'}</span>
                      </button>
                      <span className="text-[11px] text-slate-400">
                        Format disokong: PNG, JPG, SVG, WEBP
                      </span>
                    </div>

                    <div>
                      <input
                        type="text"
                        value={logoUrl}
                        onChange={(e) => setLogoUrl(e.target.value)}
                        placeholder="Atau tampal pautan URL gambar logo (pilihan)..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-700 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Bahagian 2: Ubah Nama Sistem & Maklumat Sekolah */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                    <Type className="w-3.5 h-3.5 text-blue-600" />
                    <span>Nama Sistem <span className="text-rose-500">*</span></span>
                  </label>
                  <input
                    type="text"
                    required
                    value={namaSistem}
                    onChange={(e) => setNamaSistem(e.target.value)}
                    placeholder="Contoh: MyKokum+ atau e-Kokum"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                    <School className="w-3.5 h-3.5 text-blue-600" />
                    <span>Nama Sekolah / Institusi</span>
                  </label>
                  <input
                    type="text"
                    value={namaSekolah}
                    onChange={(e) => setNamaSekolah(e.target.value)}
                    placeholder="Contoh: SMK Madai"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Label Sesi / Tahun
                  </label>
                  <input
                    type="text"
                    value={sesiLabel}
                    onChange={(e) => setSesiLabel(e.target.value)}
                    placeholder="Contoh: Sesi 2027"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Keterangan / Slogan Sistem
                  </label>
                  <input
                    type="text"
                    value={sloganSistem}
                    onChange={(e) => setSloganSistem(e.target.value)}
                    placeholder="Contoh: Sistem Berpusat Kokurikulum SMK Madai..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                    <span>Nama Guru Penolong Kanan Kokurikulum</span>
                  </label>
                  <input
                    type="text"
                    value={namaPkKokurikulum}
                    onChange={(e) => setNamaPkKokurikulum(e.target.value)}
                    placeholder="Contoh: ABDUL RAHMAN BIN BEDDU"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold uppercase text-slate-900 focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Nama ini akan dipaparkan pada ruangan pengesahan One Page Report (OPR) dan Buku Laporan Tahunan Kokurikulum.
                  </p>
                </div>
              </div>

              {/* Butang Simpan & Set Semula */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleResetSettings}
                  disabled={isSavingSettings || isUploadingLogo}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Set Semula Tetapan Asal</span>
                </button>

                <button
                  type="submit"
                  disabled={isSavingSettings || isUploadingLogo}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isSavingSettings ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>{isSavingSettings ? 'Menyimpan...' : 'Simpan Tetapan Sistem'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Kartu Ringkasan Ciri & Tindakan Akaun */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-md space-y-4 text-xs">
            <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-2">
              <h4 className="font-bold text-emerald-950 flex items-center gap-1.5 text-xs">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <span>Ciri-ciri SU Kokum yang Aktif:</span>
              </h4>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-emerald-900 font-medium text-[11px]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Ubah Logo & Nama Sistem</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Import Senarai Murid (CSV / Excel APDM)</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Import Senarai Guru Penasihat</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Tambah & Daftarkan Murid Baharu</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Tambah Guru ke Pangkalan Data Supabase</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Jana & Cetak Buku Laporan Tahunan 2027</span>
                </li>
              </ul>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              {onNavigateLaporan && (
                <button
                  type="button"
                  onClick={onNavigateLaporan}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Buka Laporan Aktiviti & OPR</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="py-2.5 px-5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs transition-colors cursor-pointer"
                >
                  Log Keluar Sesi SU Kokum
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[80vh] flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8 animate-fadeIn">
      <div className="w-full max-w-md space-y-6">
        
        {/* Logo & Tajuk Portal */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-18 h-18 rounded-2xl bg-white shadow-md border border-slate-200/90 p-1.5 ring-4 ring-blue-50 overflow-hidden">
            <img 
              src={systemSettings.logoUrl || logoSmkMadai || '/logo_smkm.png'} 
              alt={`Logo ${systemSettings.namaSekolah || 'Sekolah'}`} 
              className="w-full h-full object-contain" 
            />
          </div>
          <div>
            <div className="flex items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-900 border border-blue-200">
                <School className="w-3 h-3 text-blue-700" />
                <span>{systemSettings.namaSekolah || 'SMK Madai'}</span>
              </span>
              <span className="px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                {systemSettings.sesiLabel || 'Sesi 2027'}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-2">
              Portal Log Masuk SU Kokum
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-sm mx-auto">
              Akses pengurusan penuh {systemSettings.namaSistem || 'MyKokum+'}: tetapan logo & nama sistem, import murid/guru, dan penjanaan buku laporan.
            </p>
          </div>
        </div>

        {/* Card Borang Log Masuk */}
        <div className="bg-white p-7 rounded-3xl border border-slate-200 shadow-md space-y-5">
          
          {/* Error Message */}
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5 animate-shake">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="leading-relaxed font-medium">{errorMsg}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Input Username */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                Username / ID Pengguna <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username (cth: Sukokum)"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all font-medium"
                />
              </div>
            </div>

            {/* Input Katalaluan */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-800">
                  Katalaluan <span className="text-rose-500">*</span>
                </label>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan katalaluan"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Butang Submit Log Masuk */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs sm:text-sm font-bold shadow-md shadow-blue-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>Mengesahkan Maklumat...</span>
                </>
              ) : (
                <>
                  <span>Log Masuk Sebagai SU Kokum</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Credential Card */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Kredensial Rasmi SU Kokum:</span>
              </span>
              <button
                type="button"
                onClick={handleAutoFill}
                className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-[11px] border border-blue-200 transition-colors"
                title="Isi borang secara automatik dengan kredensial SU Kokum"
              >
                Isi Automatik
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px] font-mono text-slate-600 bg-white p-2 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-sans">Username:</span>
                <strong className="text-slate-900">Sukokum</strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-sans">Katalaluan:</span>
                <strong className="text-slate-900">12345678</strong>
              </div>
            </div>
          </div>

          {/* Batal / Kembali ke Paparan Tetamu */}
          {onCancel && (
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 font-semibold"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali ke Laman Utama (Paparan Umum)</span>
              </button>
            </div>
          )}

        </div>

        {/* Info Ciri Berperanan */}
        <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100 text-xs text-slate-600 space-y-1.5 text-center">
          <p className="font-bold text-blue-900">
            Kebenaran Akses Setiausaha Kokurikulum:
          </p>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Hanya pengguna SU Kokum yang log masuk dibenarkan untuk mengubah tetapan logo & nama sistem, mengimport murid & guru, menambah murid & guru baharu, serta menjana Buku Laporan Tahunan.
          </p>
        </div>

      </div>
    </div>
  );
};
