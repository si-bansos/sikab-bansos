import React from 'react';
import { PengaturanSistem } from '../types';

interface FooterProps {
  settings: PengaturanSistem;
  theme?: 'light' | 'dark';
}

export const Footer: React.FC<FooterProps> = ({ settings, theme = 'light' }) => {
  const isDark = theme === 'dark';

  return (
    <footer className={`border-t text-xs py-6 mt-auto print:hidden shadow-xs dark:shadow-none transition-colors duration-200 ${
      isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl border-slate-200 dark:border-slate-700/50 text-slate-500 dark:text-slate-400'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {settings.logo_kabupaten && (
            <img 
              src={settings.logo_kabupaten} 
              alt="Logo Bireuen" 
              className={`w-8 h-8 object-contain p-0.5 rounded-lg shrink-0 border ${
                isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl border-slate-200 dark:border-slate-700/50'
              }`} 
              referrerPolicy="no-referrer"
            />
          )}
          <div>
            <p className={`font-bold ${isDark ? 'text-slate-200' : 'text-slate-800 dark:text-slate-200'}`}>
              {settings.nama_instansi} - {settings.sub_instansi}
            </p>
            <p className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'}`}>
              {settings.alamat}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-right">
          <div className="text-left sm:text-right text-[11px]">
            <p className={`font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700 dark:text-slate-300'}`}>
              Copyright &copy; 2026–2027 Nazarullah, S.Kom I SI-BANSOS Kabupaten Bireuen
            </p>
            <p className={isDark ? 'text-slate-500 dark:text-slate-400' : 'text-slate-400'}>
              Sistem Informasi Bantuan Sosial Terpadu
            </p>
          </div>
          {settings.logo_dinsos && (
            <img 
              src={settings.logo_dinsos} 
              alt="Logo Dinsos" 
              className={`w-8 h-8 object-contain p-0.5 rounded-lg shrink-0 border ${
                isDark ? 'bg-slate-800 border-emerald-800/60' : 'bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl border-emerald-200'
              }`} 
              referrerPolicy="no-referrer"
            />
          )}
        </div>
      </div>
    </footer>
  );
};
