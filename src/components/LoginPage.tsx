import React, { useState } from 'react';
import logoSmkMadai from '../assets/logo_smkm.png';
import { 
  ShieldCheck, 
  Lock, 
  User, 
  Eye, 
  EyeOff, 
  AlertCircle, 
  CheckCircle2, 
  ArrowRight, 
  School, 
  Award,
  Sparkles,
  ArrowLeft
} from 'lucide-react';

interface LoginPageProps {
  isLoggedIn?: boolean;
  onLoginSuccess: (username: string) => void;
  onLogout?: () => void;
  onNavigateLaporan?: () => void;
  onCancel?: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  isLoggedIn = false,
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

  if (isLoggedIn) {
    return (
      <div className="min-h-[75vh] flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8 animate-fadeIn">
        <div className="w-full max-w-md space-y-6">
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
                Semua menu dan ciri pengurusan lanjutan telah dibuka untuk sesi anda.
              </p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-md space-y-4 text-xs">
            <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-2">
              <h4 className="font-bold text-emerald-950 flex items-center gap-1.5 text-xs">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <span>Ciri-ciri SU Kokum yang Aktif:</span>
              </h4>
              <ul className="space-y-1.5 text-emerald-900 font-medium text-[11px]">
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
                  <span>Jana & Cetak Buku Laporan Tahunan Kokurikulum 2027</span>
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              {onNavigateLaporan && (
                <button
                  type="button"
                  onClick={onNavigateLaporan}
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Buka Laporan Aktiviti & OPR</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="w-full py-2 px-4 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs transition-colors cursor-pointer"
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
          <div className="inline-flex items-center justify-center w-18 h-18 rounded-2xl bg-white shadow-md border border-slate-200/90 p-1.5 ring-4 ring-blue-50">
            <img 
              src={logoSmkMadai || '/logo_smkm.png'} 
              alt="Logo SMK Madai" 
              className="w-full h-full object-contain" 
            />
          </div>
          <div>
            <div className="flex items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-900 border border-blue-200">
                <School className="w-3 h-3 text-blue-700" />
                <span>SMK Madai, Sabah</span>
              </span>
              <span className="px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                Sesi 2027
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-2">
              Portal Log Masuk SU Kokum
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-sm mx-auto">
              Akses pengurusan penuh kokurikulum sekolah: import murid/guru, penugasan guru, dan penjanaan buku laporan tahunan.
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
            Hanya pengguna SU Kokum yang log masuk dibenarkan untuk mengimport murid & guru, menambah murid & guru baharu, serta menjana Buku Laporan Tahunan Kokurikulum.
          </p>
        </div>

      </div>
    </div>
  );
};
