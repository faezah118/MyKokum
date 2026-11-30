import React from 'react';
import logoSmkMadai from '../assets/logo_smkm.png';
import { 
  BookOpen, 
  Layers, 
  ShieldCheck, 
  UserPlus, 
  GraduationCap, 
  School,
  Lock,
  LogOut,
  Settings
} from 'lucide-react';
import { RekodKokurikulum, UnitKokurikulum, SystemSettings } from '../types';

interface HeaderProps {
  records: RekodKokurikulum[];
  units: UnitKokurikulum[];
  systemSettings: SystemSettings;
  isSukokumLoggedIn: boolean;
  onOpenLogin: () => void;
  onOpenSettings?: () => void;
  onLogout: () => void;
  onOpenBukuLaporan: () => void;
  onResetData?: () => void;
  onOpenImportMurid?: () => void;
  onOpenImportGuru?: () => void;
  onOpenSupabaseModal?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  records,
  units,
  systemSettings,
  isSukokumLoggedIn,
  onOpenLogin,
  onOpenSettings,
  onLogout,
  onOpenBukuLaporan,
  onOpenImportMurid,
  onOpenImportGuru,
}) => {
  const needUpdateCount = records.filter((r) => r.status === 'Perlu Kemaskini').length;
  const activeLogoSrc = systemSettings.logoUrl || logoSmkMadai || '/logo_smkm.png';
  const systemName = systemSettings.namaSistem || 'MyKokum+';
  const hasPlusSuffix = systemName.endsWith('+') && systemName.length > 1;
  const systemBaseName = hasPlusSuffix ? systemName.slice(0, -1) : systemName;

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between py-3 gap-3">
          
          {/* Logo & Tajuk Aplikasi di Sebelah Kiri */}
          <div className="flex items-center gap-3">
            <div className="w-13 h-13 rounded-xl bg-white flex items-center justify-center shadow-xs border border-slate-200/90 p-1 shrink-0 overflow-hidden ring-2 ring-blue-50">
              <img
                src={activeLogoSrc}
                alt={`Logo Rasmi ${systemSettings.namaSekolah || 'Sekolah'}`}
                className="w-full h-full object-contain"
                loading="eager"
              />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-bold tracking-tight text-slate-900">
                  {systemBaseName}
                  {hasPlusSuffix && <span className="text-blue-600 font-extrabold">+</span>}
                </h1>
                {systemSettings.namaSekolah && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-900 border border-blue-200">
                    <School className="w-3 h-3 text-blue-700" />
                    <span>{systemSettings.namaSekolah}</span>
                  </span>
                )}
                {systemSettings.sesiLabel && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                    {systemSettings.sesiLabel}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 line-clamp-1">
                {systemSettings.sloganSistem || `Sistem Berpusat Kokurikulum ${systemSettings.namaSekolah} • Rekod Aktiviti, OPR & Senarai Murid`}
              </p>
            </div>
          </div>

          {/* Quick Metrics & Auth Action Buttons */}
          <div className="flex items-center flex-wrap gap-2 sm:gap-3">
            {/* Quick Status Pill */}
            <div className="hidden lg:flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 text-xs">
              <span className="flex items-center gap-1.5 font-medium text-slate-700">
                <Layers className="w-3.5 h-3.5 text-blue-600" />
                <span>{units.length} Unit</span>
              </span>
              <span className="text-slate-300">|</span>
              <span className="text-slate-600">
                <strong className="text-slate-900">{records.length}</strong> Rekod
              </span>
              {needUpdateCount > 0 && (
                <>
                  <span className="text-slate-300">|</span>
                  <span className="text-amber-600 font-semibold flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                    {needUpdateCount} Perlu Tindakan
                  </span>
                </>
              )}
            </div>

            {/* CIRI KHAS SU KOKUM: Import Murid (Hanya jika login) */}
            {isSukokumLoggedIn && onOpenImportMurid && (
              <button
                type="button"
                onClick={onOpenImportMurid}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold border border-emerald-200 transition-colors"
                title="Import Senarai Murid mengikut unit"
              >
                <UserPlus className="w-3.5 h-3.5 text-emerald-700" />
                <span className="hidden sm:inline">Import Murid</span>
                <span className="sm:hidden">Murid</span>
              </button>
            )}

            {/* CIRI KHAS SU KOKUM: Import Guru (Hanya jika login) */}
            {isSukokumLoggedIn && onOpenImportGuru && (
              <button
                type="button"
                onClick={onOpenImportGuru}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-semibold border border-teal-200 transition-colors"
                title="Import Senarai Guru Penasihat & Penyelaras Kokurikulum"
              >
                <GraduationCap className="w-3.5 h-3.5 text-teal-700" />
                <span className="hidden sm:inline">Import Guru</span>
                <span className="sm:hidden">Guru</span>
              </button>
            )}

            {/* CIRI KHAS SU KOKUM: Generate Buku Laporan (Hanya jika login) */}
            {isSukokumLoggedIn && onOpenBukuLaporan && (
              <button
                type="button"
                onClick={onOpenBukuLaporan}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold border border-indigo-200 transition-colors"
                title="Buka Buku Laporan Tahunan Kokurikulum 2027"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Buku Laporan 2027</span>
                <span className="sm:hidden">Buku 2027</span>
              </button>
            )}

            {/* Status Log Masuk / Butang Log Masuk SU Kokum */}
            {isSukokumLoggedIn ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onOpenSettings || onOpenLogin}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-xs font-bold transition-colors cursor-pointer"
                  title="Buka Akaun & Tetapan Sistem SU Kokum (Ubah Logo & Nama Sistem)"
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                  <span>SU Kokum</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenSettings || onOpenLogin}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                  title="Tetapan Sistem (Ubah Logo & Nama Sistem)"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Tetapan</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-slate-600 text-xs font-semibold transition-colors cursor-pointer"
                  title="Log keluar daripada sesi SU Kokum"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Log Keluar</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold shadow-xs shadow-blue-500/20 transition-all cursor-pointer"
                title="Log masuk sebagai SU Kokum untuk akses penuh sistem"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Log Masuk SU Kokum</span>
              </button>
            )}

          </div>

        </div>
      </div>
    </header>
  );
};
