import React, { useState, useEffect } from 'react';
import { User } from '../types';
import { triggerPrint } from '../lib/printUtils';
import { 
  LayoutDashboard, 
  Database, 
  MapPin, 
  Users, 
  FileText, 
  DownloadCloud, 
  UserCheck, 
  Settings, 
  LogOut, 
  ChevronDown, 
  ChevronRight,
  ShieldAlert,
  ShieldCheck,
  Building2,
  ListFilter,
  FileSpreadsheet,
  Printer,
  History,
  Lock,
  HardDrive
} from 'lucide-react';

interface SidebarProps {
  user: User;
  activeMenu: string;
  onSelectMenu: (menuKey: string) => void;
  onLogout: () => void;
  isOpen: boolean;
  onCloseMobile: () => void;
  theme?: 'light' | 'dark';
}

export const Sidebar: React.FC<SidebarProps> = ({
  user,
  activeMenu,
  onSelectMenu,
  onLogout,
  isOpen,
  onCloseMobile,
  theme = 'light'
}) => {
  const isDark = theme === 'dark';
  const [openSubmenus, setOpenSubmenus] = useState<Record<string, boolean>>({
    bansos: true,
    wilayah: false,
    sosial: false,
    laporan: false,
    importExport: false,
    pengguna: false,
    sistem: false
  });

  useEffect(() => {
    if (activeMenu === 'pengaturan' || activeMenu === 'backup-restore') {
      setOpenSubmenus(prev => ({ ...prev, sistem: true }));
    }
  }, [activeMenu]);

  const toggleSubmenu = (key: string) => {
    setOpenSubmenus(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleMenuClick = (key: string) => {
    onSelectMenu(key);
    onCloseMobile();
  };

  const isAdmin = user.role === 'admin';
  const isKabupaten = user.role === 'petugas_kabupaten';
  const isDesa = user.role === 'petugas_desa';

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed top-20 bottom-0 left-0 w-72 border-r z-40 transition-transform duration-300 ease-in-out overflow-y-auto print:hidden shadow-xs backdrop-blur-md ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${isDark ? 'bg-slate-900/95 text-slate-200 border-slate-800' : 'bg-white/95 text-slate-700 border-slate-200/80'}`}
      >
        <div className="p-4 space-y-6">

          {/* User Profile Badge Box */}
          <div className={`p-3.5 rounded-2xl border shadow-xs ${isDark ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-50 border-slate-200/80'}`}>
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 flex items-center justify-center font-bold text-lg shrink-0">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="overflow-hidden">
                <p className={`text-xs font-bold truncate ${isDark ? 'text-white' : 'text-slate-800'}`}>{user.name}</p>
                <p className={`text-[11px] font-semibold capitalize ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                  {user.role === 'admin' ? 'Administrator' : user.role === 'petugas_kabupaten' ? 'Petugas Kabupaten' : 'Petugas Desa'}
                </p>
                {isDesa && user.desa_nama && (
                  <p className={`text-[10px] truncate font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {user.desa_nama} ({user.kecamatan_nama})
                  </p>
                )}
              </div>
            </div>
          </div>

          <nav className="space-y-1.5 text-sm">

            {/* DASHBOARD */}
            <button
              onClick={() => handleMenuClick('dashboard')}
              className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition-all font-medium ${
                activeMenu === 'dashboard'
                  ? 'bg-emerald-600 text-white shadow-md font-semibold'
                  : isDark ? 'hover:bg-slate-800 text-slate-300 hover:text-white' : 'hover:bg-slate-100 text-slate-700 hover:text-slate-900'
              }`}
              id="menu-dashboard"
            >
              <LayoutDashboard className="w-5 h-5" />
              <span>Dashboard</span>
            </button>

            {/* PETA PERSEBARAN BANSOS (INTERACTIVE MAP) */}
            <button
              onClick={() => handleMenuClick('peta-persebaran')}
              className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition-all font-medium ${
                activeMenu === 'peta-persebaran'
                  ? 'bg-emerald-600 text-white shadow-md font-semibold'
                  : isDark ? 'hover:bg-emerald-500/10 text-emerald-400 hover:text-emerald-300 font-semibold' : 'hover:bg-emerald-50 text-emerald-900 font-semibold'
              }`}
              id="menu-peta-persebaran"
            >
              <MapPin className={`w-5 h-5 ${activeMenu === 'peta-persebaran' ? 'text-white' : isDark ? 'text-emerald-400' : 'text-emerald-600'}`} />
              <span>Peta Persebaran Wilayah</span>
            </button>

            {/* VERIFIKASI USULAN DESA */}
            <button
              onClick={() => handleMenuClick('verifikasi-usulan')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all font-medium ${
                activeMenu === 'verifikasi-usulan'
                  ? 'bg-emerald-600 text-white shadow-md font-semibold'
                  : isDark ? 'hover:bg-amber-500/10 text-amber-400 hover:text-amber-300 font-semibold' : 'hover:bg-amber-50 text-amber-900 hover:text-amber-950 font-semibold'
              }`}
              id="menu-verifikasi-usulan"
            >
              <div className="flex items-center space-x-3">
                <ShieldCheck className={`w-5 h-5 ${activeMenu === 'verifikasi-usulan' ? 'text-white' : isDark ? 'text-amber-400' : 'text-amber-600'}`} />
                <span>Verifikasi Usulan Desa</span>
              </div>
            </button>

            {/* DATA BANSOS SUBMENU */}
            <div>
              <button
                onClick={() => toggleSubmenu('bansos')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-300 hover:text-white' : 'hover:bg-slate-100 text-slate-700 hover:text-slate-900'}`}
              >
                <div className="flex items-center space-x-3">
                  <Database className={`w-5 h-5 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} />
                  <span>Data Bansos</span>
                </div>
                {openSubmenus.bansos ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronRight className="w-4 h-4 text-slate-500" />}
              </button>

              {openSubmenus.bansos && (
                <div className="ml-8 mt-1 space-y-1 border-l-2 border-slate-200 pl-3">
                  {!isDesa && (
                    <button
                      onClick={() => handleMenuClick('data-perkabupaten')}
                      className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors ${
                        activeMenu === 'data-perkabupaten' ? 'bg-emerald-50 text-emerald-800 font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                      id="menu-perkabupaten"
                    >
                      Data Perkabupaten
                    </button>
                  )}

                  {!isDesa && (
                    <button
                      onClick={() => handleMenuClick('data-perkecamatan')}
                      className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors ${
                        activeMenu === 'data-perkecamatan' ? 'bg-emerald-50 text-emerald-800 font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                      id="menu-perkecamatan"
                    >
                      Data Perkecamatan
                    </button>
                  )}

                  <button
                    onClick={() => handleMenuClick('data-perdesa')}
                    className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors ${
                      activeMenu === 'data-perdesa' ? 'bg-emerald-50 text-emerald-800 font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                    id="menu-perdesa"
                  >
                    Data Perdesa / Gampong
                  </button>

                  <button
                    onClick={() => handleMenuClick('data-penerima')}
                    className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors ${
                      activeMenu === 'data-penerima' ? 'bg-emerald-50 text-emerald-800 font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                    id="menu-penerima"
                  >
                    Data Penerima Bansos
                  </button>

                  <button
                    onClick={() => handleMenuClick('peta-persebaran')}
                    className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors ${
                      activeMenu === 'peta-persebaran' ? 'bg-emerald-50 text-emerald-800 font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                    id="menu-peta-persebaran-sub"
                  >
                    Peta Titik Penerima
                  </button>

                  <button
                    onClick={() => handleMenuClick('verifikasi-usulan')}
                    className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors ${
                      activeMenu === 'verifikasi-usulan' ? 'bg-amber-100 text-amber-900 font-bold' : 'text-amber-800 hover:text-amber-900 hover:bg-amber-50 font-semibold'
                    }`}
                    id="menu-verifikasi-usulan-sub"
                  >
                    Verifikasi Usulan Desa
                  </button>
                </div>
              )}
            </div>

            {/* DATA WILAYAH SUBMENU (Admin & Petugas Kab) */}
            {!isDesa && (
              <div>
                <button
                  onClick={() => toggleSubmenu('wilayah')}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-300 hover:text-white' : 'hover:bg-slate-100 text-slate-700 hover:text-slate-900'}`}
                >
                  <div className="flex items-center space-x-3">
                    <Building2 className={`w-5 h-5 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                    <span>Data Wilayah</span>
                  </div>
                  {openSubmenus.wilayah ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronRight className="w-4 h-4 text-slate-500" />}
                </button>

                {openSubmenus.wilayah && (
                  <div className="ml-8 mt-1 space-y-1 border-l-2 border-slate-200 pl-3">
                    <button
                      onClick={() => handleMenuClick('wilayah-kecamatan')}
                      className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors ${
                        activeMenu === 'wilayah-kecamatan' ? 'bg-blue-50 text-blue-800 font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                      id="menu-wilayah-kecamatan"
                    >
                      Kecamatan (17 Kecamatan)
                    </button>
                    <button
                      onClick={() => handleMenuClick('wilayah-desa')}
                      className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors ${
                        activeMenu === 'wilayah-desa' ? 'bg-blue-50 text-blue-800 font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                      id="menu-wilayah-desa"
                    >
                      Desa / Gampong
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* DATA SOSIAL SUBMENU */}
            <div>
              <button
                onClick={() => toggleSubmenu('sosial')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-300 hover:text-white' : 'hover:bg-slate-100 text-slate-700 hover:text-slate-900'}`}
              >
                <div className="flex items-center space-x-3">
                  <ListFilter className={`w-5 h-5 ${isDark ? 'text-amber-400' : 'text-amber-600'}`} />
                  <span>Data Sosial</span>
                </div>
                {openSubmenus.sosial ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronRight className="w-4 h-4 text-slate-500" />}
              </button>

              {openSubmenus.sosial && (
                <div className="ml-8 mt-1 space-y-1 border-l-2 border-slate-200 pl-3">
                  <button
                    onClick={() => handleMenuClick('data-desil')}
                    className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors ${
                      activeMenu === 'data-desil' ? 'bg-amber-50 text-amber-900 font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                    id="menu-data-desil"
                  >
                    Data Desil (Desil 1–10)
                  </button>
                  <button
                    onClick={() => handleMenuClick('data-disabilitas')}
                    className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors ${
                      activeMenu === 'data-disabilitas' ? 'bg-amber-50 text-amber-900 font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                    id="menu-data-disabilitas"
                  >
                    Data Disabilitas
                  </button>
                  <button
                    onClick={() => handleMenuClick('jenis-bantuan')}
                    className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors ${
                      activeMenu === 'jenis-bantuan' ? 'bg-amber-50 text-amber-900 font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                    id="menu-jenis-bantuan"
                  >
                    Jenis Bantuan Sosial
                  </button>
                </div>
              )}
            </div>

            {/* LAPORAN SUBMENU */}
            <div>
              <button
                onClick={() => toggleSubmenu('laporan')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-300 hover:text-white' : 'hover:bg-slate-100 text-slate-700 hover:text-slate-900'}`}
              >
                <div className="flex items-center space-x-3">
                  <FileText className={`w-5 h-5 ${isDark ? 'text-purple-400' : 'text-purple-600'}`} />
                  <span>Laporan</span>
                </div>
                {openSubmenus.laporan ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronRight className="w-4 h-4 text-slate-500" />}
              </button>

              {openSubmenus.laporan && (
                <div className="ml-8 mt-1 space-y-1 border-l-2 border-slate-200 pl-3">
                  {!isDesa && (
                    <button
                      onClick={() => handleMenuClick('laporan-kabupaten')}
                      className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors ${
                        activeMenu === 'laporan-kabupaten' ? 'bg-purple-50 text-purple-800 font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      Laporan Kabupaten
                    </button>
                  )}
                  {!isDesa && (
                    <button
                      onClick={() => handleMenuClick('laporan-kecamatan')}
                      className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors ${
                        activeMenu === 'laporan-kecamatan' ? 'bg-purple-50 text-purple-800 font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      Laporan Kecamatan
                    </button>
                  )}
                  <button
                    onClick={() => handleMenuClick('laporan-desa')}
                    className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors ${
                      activeMenu === 'laporan-desa' ? 'bg-purple-50 text-purple-800 font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    Laporan Desa / Gampong
                  </button>
                  <button
                    onClick={() => handleMenuClick('laporan-desil')}
                    className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors ${
                      activeMenu === 'laporan-desil' ? 'bg-purple-50 text-purple-800 font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    Laporan Desil
                  </button>
                  <button
                    onClick={() => handleMenuClick('laporan-disabilitas')}
                    className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors ${
                      activeMenu === 'laporan-disabilitas' ? 'bg-purple-50 text-purple-800 font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    Laporan Disabilitas
                  </button>
                </div>
              )}
            </div>

            {/* IMPORT / EXPORT SUBMENU */}
            <div>
              <button
                onClick={() => toggleSubmenu('importExport')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-300 hover:text-white' : 'hover:bg-slate-100 text-slate-700 hover:text-slate-900'}`}
              >
                <div className="flex items-center space-x-3">
                  <FileSpreadsheet className={`w-5 h-5 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} />
                  <span>Import / Export</span>
                </div>
                {openSubmenus.importExport ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronRight className="w-4 h-4 text-slate-500" />}
              </button>

              {openSubmenus.importExport && (
                <div className="ml-8 mt-1 space-y-1 border-l-2 border-slate-200 pl-3">
                  <button
                    onClick={() => handleMenuClick('import-excel')}
                    className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors ${
                      activeMenu === 'import-excel' ? 'bg-emerald-50 text-emerald-800 font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    Import Data Excel
                  </button>
                  <button
                    onClick={() => handleMenuClick('export-excel')}
                    className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors ${
                      activeMenu === 'export-excel' ? 'bg-emerald-50 text-emerald-800 font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    Export Data Excel
                  </button>
                  <button
                    onClick={() => handleMenuClick('export-pdf')}
                    className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors ${
                      activeMenu === 'export-pdf' ? 'bg-emerald-50 text-emerald-800 font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    Cetak Laporan PDF
                  </button>
                  <button
                    onClick={() => {
                      triggerPrint();
                      onCloseMobile();
                    }}
                    className="w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors text-slate-600 hover:text-slate-900 hover:bg-slate-50 flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5 text-slate-500" />
                    Cetak Browser (Print)
                  </button>
                </div>
              )}
            </div>

            {/* PENGGUNA (Admin User Management, Ubah Password, Log) */}
            <div>
              <button
                onClick={() => toggleSubmenu('pengguna')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-300 hover:text-white' : 'hover:bg-slate-100 text-slate-700 hover:text-slate-900'}`}
              >
                <div className="flex items-center space-x-3">
                  <Users className={`w-5 h-5 ${isDark ? 'text-sky-400' : 'text-sky-600'}`} />
                  <span>Pengguna</span>
                </div>
                {openSubmenus.pengguna ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronRight className="w-4 h-4 text-slate-500" />}
              </button>

              {openSubmenus.pengguna && (
                <div className="ml-8 mt-1 space-y-1 border-l-2 border-slate-200 pl-3">
                  {isAdmin && (
                    <button
                      onClick={() => handleMenuClick('manajemen-user')}
                      className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors ${
                        activeMenu === 'manajemen-user' ? 'bg-sky-50 text-sky-800 font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                      id="menu-manajemen-user"
                    >
                      Manajemen User
                    </button>
                  )}
                  <button
                    onClick={() => handleMenuClick('ubah-password')}
                    className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors ${
                      activeMenu === 'ubah-password' ? 'bg-sky-50 text-sky-800 font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                    id="menu-ubah-password"
                  >
                    Ubah Password
                  </button>
                  {isAdmin && (
                    <button
                      onClick={() => handleMenuClick('log-aktivitas')}
                      className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors ${
                        activeMenu === 'log-aktivitas' ? 'bg-sky-50 text-sky-800 font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                      id="menu-log-aktivitas"
                    >
                      Log Aktivitas
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* SISTEM (Pengaturan, Backup, Restore) - Admin Only */}
            {isAdmin && (
              <div>
                <button
                  onClick={() => toggleSubmenu('sistem')}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-300 hover:text-white' : 'hover:bg-slate-100 text-slate-700 hover:text-slate-900'}`}
                >
                  <div className="flex items-center space-x-3">
                    <Settings className={`w-5 h-5 ${isDark ? 'text-amber-400' : 'text-amber-600'}`} />
                    <span>Pengaturan</span>
                  </div>
                  {openSubmenus.sistem ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronRight className="w-4 h-4 text-slate-500" />}
                </button>

                {openSubmenus.sistem && (
                  <div className="ml-8 mt-1 space-y-1 border-l-2 border-slate-200 pl-3">
                    <button
                      onClick={() => handleMenuClick('pengaturan')}
                      className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors ${
                        activeMenu === 'pengaturan' ? 'bg-amber-50 text-amber-900 font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                      id="menu-pengaturan"
                    >
                      Pengaturan Instansi
                    </button>
                    <button
                      onClick={() => handleMenuClick('backup-restore')}
                      className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors ${
                        activeMenu === 'backup-restore' ? 'bg-amber-50 text-amber-900 font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                      id="menu-backup-restore"
                    >
                      Backup Database
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* LOGOUT */}
            <div className="pt-4 border-t border-slate-200">
              <button
                onClick={onLogout}
                className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-rose-600 hover:text-rose-700 hover:bg-rose-50 font-semibold transition-colors"
                id="menu-logout"
              >
                <LogOut className="w-5 h-5" />
                <span>Logout</span>
              </button>
            </div>

          </nav>
        </div>
      </aside>
    </>
  );
};
