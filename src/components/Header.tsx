import React from 'react';
import { User, PengaturanSistem } from '../types';
import { LogOut, Key, ShieldCheck, MapPin, Menu, UserCheck, Moon, Sun } from 'lucide-react';

interface HeaderProps {
  user: User;
  settings: PengaturanSistem;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  onLogout: () => void;
  onChangePasswordClick: () => void;
  toggleSidebar: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  settings,
  theme = 'light',
  onToggleTheme,
  onLogout,
  onChangePasswordClick,
  toggleSidebar
}) => {
  const isDark = theme === 'dark';

  return (
    <header className={`sticky top-0 z-30 backdrop-blur-md print:hidden shadow-xs transition-colors duration-200 border-b ${
      isDark ? 'bg-slate-900/95 text-slate-100 border-slate-800' : 'bg-white/95 text-slate-800 border-slate-200/80'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* Left branding & mobile menu toggle */}
          <div className="flex items-center space-x-3 sm:space-x-4">
            <button
              onClick={toggleSidebar}
              className={`p-2 rounded-xl lg:hidden focus:outline-none transition-colors ${
                isDark ? 'text-slate-300 hover:text-white hover:bg-slate-800' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
              title="Buka Menu Sidebar"
              id="btn-sidebar-toggle"
            >
              <Menu className="w-6 h-6" />
            </button>

            <div className="flex items-center space-x-3">
              {settings.logo_kabupaten ? (
                <img
                  src={settings.logo_kabupaten}
                  alt="Logo Kabupaten Bireuen"
                  className={`w-11 h-11 object-contain rounded-xl p-1 shadow-xs hover:scale-105 transition-transform shrink-0 border ${
                    isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200/80'
                  }`}
                  referrerPolicy="no-referrer"
                />
              ) : null}

              <div>
                <p className={`text-[10px] sm:text-xs font-bold tracking-wider uppercase ${
                  isDark ? 'text-emerald-400' : 'text-emerald-700'
                }`}>
                  {settings.nama_instansi}
                </p>
                <h1 className={`text-base sm:text-xl font-extrabold tracking-tight flex items-center gap-2 ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}>
                  SI-BANSOS
                  <span className={`hidden md:inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                    isDark ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/50' : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                  }`}>
                    Kabupaten Bireuen
                  </span>
                </h1>
                <p className={`text-[11px] sm:text-xs font-medium hidden sm:block ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}>
                  {settings.sub_instansi}
                </p>
              </div>

              {settings.logo_dinsos ? (
                <img
                  src={settings.logo_dinsos}
                  alt="Logo Dinas Sosial"
                  className={`w-11 h-11 object-contain rounded-xl p-1 border hidden sm:block shadow-xs hover:scale-105 transition-transform shrink-0 ml-1 ${
                    isDark ? 'bg-slate-800 border-emerald-800/60' : 'bg-slate-50 border-emerald-200/80'
                  }`}
                  referrerPolicy="no-referrer"
                />
              ) : null}
            </div>
          </div>

          {/* Right User Status & Actions */}
          <div className="flex items-center space-x-3 sm:space-x-4">
            <div className="hidden md:flex flex-col items-end text-right">
              <span className={`text-sm font-bold flex items-center gap-1.5 ${
                isDark ? 'text-slate-100' : 'text-slate-800'
              }`}>
                <UserCheck className="w-4 h-4 text-emerald-500" />
                {user.name}
              </span>
              <span className={`text-xs font-medium flex items-center gap-1 ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}>
                <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                {user.role === 'admin'
                  ? 'Administrator'
                  : user.role === 'petugas_kabupaten'
                  ? 'Petugas Kabupaten'
                  : `Petugas Desa (${user.desa_nama || 'Gampong'})`}
              </span>
              {user.role === 'petugas_desa' && user.kecamatan_nama && (
                <span className={`text-[11px] font-medium flex items-center gap-1 ${
                  isDark ? 'text-amber-400' : 'text-amber-700'
                }`}>
                  <MapPin className="w-3 h-3 text-amber-500" />
                  Kec. {user.kecamatan_nama}
                </span>
              )}
            </div>

            <div className={`flex items-center space-x-1.5 sm:space-x-2 border-l pl-3 ${
              isDark ? 'border-slate-800' : 'border-slate-200'
            }`}>
              
              {/* THEME SWITCH BUTTON (DARK / LIGHT MODE) */}
              {onToggleTheme && (
                <button
                  onClick={onToggleTheme}
                  className={`p-2 rounded-xl transition-all flex items-center gap-1.5 text-xs font-semibold border ${
                    isDark
                      ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-slate-700 shadow-inner'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200 shadow-xs'
                  }`}
                  title={isDark ? 'Beralih ke Mode Terang (Light Mode)' : 'Beralih ke Mode Gelap (Dark Mode)'}
                  aria-label={isDark ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
                  id="btn-header-toggle-theme"
                >
                  {isDark ? (
                    <>
                      <Sun className="w-4 h-4 text-amber-400 animate-pulse" />
                      <span className="hidden xl:inline text-amber-200">Mode Terang</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-4 h-4 text-slate-700" />
                      <span className="hidden xl:inline text-slate-700">Mode Gelap</span>
                    </>
                  )}
                </button>
              )}

              <button
                onClick={onChangePasswordClick}
                className={`p-2 rounded-xl transition-colors flex items-center gap-1.5 text-xs font-semibold ${
                  isDark ? 'text-slate-300 hover:text-white hover:bg-slate-800' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
                title="Ubah Password"
                id="btn-header-change-password"
              >
                <Key className="w-4 h-4 text-amber-500" />
                <span className="hidden xl:inline">Ubah Password</span>
              </button>

              <button
                onClick={onLogout}
                className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-xs"
                title="Keluar dari Sistem"
                id="btn-header-logout"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar</span>
              </button>
            </div>
          </div>

        </div>
      </div>
    </header>
  );
};
