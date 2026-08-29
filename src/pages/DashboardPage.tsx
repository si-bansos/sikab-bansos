import React, { useState } from 'react';
import { 
  User, 
  PenerimaBansos, 
  Kecamatan, 
  Desa, 
  LogAktivitas,
  PengaturanSistem 
} from '../types';
import { 
  Users, 
  Building2, 
  Home, 
  Layers, 
  AlertCircle, 
  History, 
  CheckCircle2,
  PieChart as PieIcon,
  BarChart3,
  Calendar,
  ShieldCheck,
  PackageCheck,
  TrendingUp,
  Activity,
  MapPin,
  Compass
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  TooltipProps
} from 'recharts';
import { StatusVerifikasiChartSection } from '../components/StatusVerifikasiChartSection';

interface DashboardPageProps {
  user: User;
  penerimaList: PenerimaBansos[];
  kecamatanList: Kecamatan[];
  desaList: Desa[];
  logs: LogAktivitas[];
  settings: PengaturanSistem;
  onNavigateMenu: (menuKey: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  user,
  penerimaList,
  kecamatanList,
  desaList,
  logs,
  settings,
  onNavigateMenu
}) => {
  const [activeChartTab, setActiveChartTab] = useState<'usia' | 'status' | 'bantuan' | 'verifikasi'>('usia');

  // Filter list based on user scope
  const isDesa = user.role === 'petugas_desa';
  const filteredList = isDesa
    ? penerimaList.filter(p => p.kecamatan_id === user.kecamatan_id && p.desa_id === user.desa_id)
    : penerimaList;

  const totalPenerima = filteredList.length;

  // Helper to calculate age from birth date string (YYYY-MM-DD)
  const calculateAge = (dobString?: string): number | null => {
    if (!dobString) return null;
    const birthDate = new Date(dobString);
    if (isNaN(birthDate.getTime())) return null;
    const now = new Date();
    let age = now.getFullYear() - birthDate.getFullYear();
    const monthDiff = now.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birthDate.getDate())) {
      age--;
    }
    return age >= 0 ? age : null;
  };

  // 1. AGE GROUP DISTRIBUTION DATA
  const ageGroups = [
    { label: '< 18 Thn (Anak/Remaja)', range: [0, 17], key: 'anak', color: '#38bdf8' },
    { label: '18 - 35 Thn (Pemuda/Produktif)', range: [18, 35], key: 'pemuda', color: '#10b981' },
    { label: '36 - 50 Thn (Dewasa Madya)', range: [36, 50], key: 'dewasa', color: '#059669' },
    { label: '51 - 65 Thn (Pra-Lansia)', range: [51, 65], key: 'pralansia', color: '#f59e0b' },
    { label: '> 65 Thn (Lansia/Lanjut Usia)', range: [66, 150], key: 'lansia', color: '#ec4899' },
  ];

  let totalValidAgeCount = 0;
  let totalAgeSum = 0;

  const ageData = ageGroups.map(group => {
    const matched = filteredList.filter(p => {
      const age = calculateAge(p.tanggal_lahir);
      if (age === null) return false;
      return age >= group.range[0] && age <= group.range[1];
    });

    const priaCount = matched.filter(p => p.jenis_kelamin === 'Laki-laki').length;
    const wanitaCount = matched.filter(p => p.jenis_kelamin === 'Perempuan').length;

    matched.forEach(p => {
      const a = calculateAge(p.tanggal_lahir);
      if (a !== null) {
        totalAgeSum += a;
        totalValidAgeCount++;
      }
    });

    const count = matched.length;
    const percentage = totalPenerima > 0 ? ((count / totalPenerima) * 100).toFixed(1) : '0';

    return {
      name: group.label,
      shortName: group.label.split(' ')[0] + ' ' + group.label.split(' ')[1],
      jumlah: count,
      pria: priaCount,
      wanita: wanitaCount,
      persen: parseFloat(percentage),
      color: group.color
    };
  });

  const averageAge = totalValidAgeCount > 0 ? (totalAgeSum / totalValidAgeCount).toFixed(1) : '-';
  const totalLansia = ageData.find(g => g.name.includes('> 65'))?.jumlah || 0;
  const totalProduktif = (ageData.find(g => g.name.includes('18 - 35'))?.jumlah || 0) + (ageData.find(g => g.name.includes('36 - 50'))?.jumlah || 0);

  // 2. STATUS PENERIMA DISTRIBUTION
  const statusPenerimaOrder = ['Aktif', 'Terdanai', 'Proses Validasi', 'Usulan Baru', 'Nonaktif'];
  const statusColorMap: Record<string, string> = {
    'Aktif': '#10b981', // emerald
    'Terdanai': '#0284c7', // sky
    'Proses Validasi': '#f59e0b', // amber
    'Usulan Baru': '#8b5cf6', // purple
    'Nonaktif': '#64748b' // slate
  };

  const statusPenerimaData = statusPenerimaOrder.map(st => {
    const count = filteredList.filter(p => (p.status_penerima || 'Aktif') === st).length;
    const percentage = totalPenerima > 0 ? ((count / totalPenerima) * 100).toFixed(1) : '0';
    return {
      name: st,
      jumlah: count,
      persen: parseFloat(percentage),
      color: statusColorMap[st] || '#10b981'
    };
  });

  // 3. STATUS VERIFIKASI DISTRIBUTION
  const statusVerifikasiOrder = ['Disetujui', 'Menunggu Verifikasi', 'Perlu Perbaikan', 'Ditolak'];
  const statusVerifColorMap: Record<string, string> = {
    'Disetujui': '#10b981',
    'Menunggu Verifikasi': '#f59e0b',
    'Perlu Perbaikan': '#3b82f6',
    'Ditolak': '#ef4444'
  };

  const statusVerifikasiData = statusVerifikasiOrder.map(st => {
    const count = filteredList.filter(p => (p.status_verifikasi || 'Disetujui') === st).length;
    const percentage = totalPenerima > 0 ? ((count / totalPenerima) * 100).toFixed(1) : '0';
    return {
      name: st,
      jumlah: count,
      persen: parseFloat(percentage),
      color: statusVerifColorMap[st] || '#10b981'
    };
  });

  // 4. JENIS BANTUAN DISTRIBUTION
  const bantuanCounts: Record<string, number> = {};
  filteredList.forEach(p => {
    const b = p.jenis_bantuan || 'PKH (Program Keluarga Harapan)';
    bantuanCounts[b] = (bantuanCounts[b] || 0) + 1;
  });

  const bantuanColors = ['#059669', '#0284c7', '#d97706', '#7c3aed', '#db2777', '#2563eb', '#0d9488', '#4b5563'];
  const jenisBantuanData = Object.entries(bantuanCounts).map(([nama, count], idx) => {
    const shortLabel = nama.split(' (')[0];
    const percentage = totalPenerima > 0 ? ((count / totalPenerima) * 100).toFixed(1) : '0';
    return {
      name: shortLabel,
      fullName: nama,
      jumlah: count,
      persen: parseFloat(percentage),
      color: bantuanColors[idx % bantuanColors.length]
    };
  }).sort((a, b) => b.jumlah - a.jumlah);

  // Desil counts (1 to 10)
  const desilCounts: Record<string, number> = {};
  for (let i = 1; i <= 10; i++) {
    desilCounts[`Desil ${i}`] = filteredList.filter(p => p.desil === `Desil ${i}`).length;
  }

  // Disability totals
  const totalDisabilitas = filteredList.filter(p => p.jenis_disabilitas !== 'Tidak ada disabilitas').length;
  const totalTidakDisabilitas = filteredList.filter(p => p.jenis_disabilitas === 'Tidak ada disabilitas').length;

  // Disability breakdown by type
  const disabilitasTypeCounts: Record<string, number> = {};
  filteredList.forEach(p => {
    disabilitasTypeCounts[p.jenis_disabilitas] = (disabilitasTypeCounts[p.jenis_disabilitas] || 0) + 1;
  });

  // Kecamatan breakdown
  const kecCounts: Record<string, number> = {};
  filteredList.forEach(p => {
    const name = p.kecamatan_nama || 'Lainnya';
    kecCounts[name] = (kecCounts[name] || 0) + 1;
  });

  // 5. DATA KECAMATAN (For Bar Chart)
  const kecamatanChartData = kecamatanList.map(kec => {
    const count = kecCounts[kec.nama] || 0;
    const percentage = totalPenerima > 0 ? ((count / totalPenerima) * 100).toFixed(1) : '0';
    return {
      name: kec.nama.replace('Kecamatan ', ''),
      fullName: kec.nama,
      jumlah: count,
      persen: parseFloat(percentage),
      color: '#0284c7' // sky-600
    };
  }).sort((a, b) => b.jumlah - a.jumlah);

  // Custom Tooltip for Recharts
  const CustomChartTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl p-3 rounded-xl border border-slate-200 dark:border-slate-700/50 shadow-xl text-xs z-50">
          <p className="font-bold text-slate-800 dark:text-slate-200 mb-1">{data.fullName || data.name || label}</p>
          <div className="space-y-1 text-slate-600 dark:text-slate-400">
            <p className="flex items-center justify-between gap-4">
              <span>Total KPM:</span>
              <strong className="text-emerald-700 dark:text-emerald-400 font-bold">{data.jumlah} Jiwa</strong>
            </p>
            {data.persen !== undefined && (
              <p className="flex items-center justify-between gap-4">
                <span>Persentase:</span>
                <strong className="text-slate-900 dark:text-white font-semibold">{data.persen}%</strong>
              </p>
            )}
            {data.pria !== undefined && data.wanita !== undefined && (
              <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800/50 mt-1 flex justify-between gap-3 text-[11px]">
                <span className="text-sky-600 font-medium">Pria: {data.pria}</span>
                <span className="text-pink-600 font-medium">Wanita: {data.wanita}</span>
              </div>
            )}
          </div>
        </div>
      );
    }
    return null;
  };

  // 3. DEADLINE VERIFIKASI (Sesuai Pengaturan Sistem)
  const batasVerifikasiHari = settings.batas_hari_verifikasi || 7;
  const batasWaktuPeringatanHari = batasVerifikasiHari - 2; // Peringatan muncul H-2 (atau jika sudah lewat)
  const now = new Date();
  
  let usulanMendekatiBatasWaktuCount = 0;
  
  // Hitung jumlah usulan yang mendekati batas waktu dari data keseluruhan yang relevan
  penerimaList.forEach(p => {
    if (p.status_verifikasi === 'Menunggu Verifikasi') {
      const tanggalMulai = p.tanggal_usulan || p.created_at;
      if (tanggalMulai) {
        const dMulai = new Date(tanggalMulai);
        if (!isNaN(dMulai.getTime())) {
          const diffMs = now.getTime() - dMulai.getTime();
          const diffDays = diffMs / (1000 * 3600 * 24);
          
          if (diffDays >= batasWaktuPeringatanHari) {
            usulanMendekatiBatasWaktuCount++;
          }
        }
      }
    }
  });

  return (
    <div className="space-y-6 text-slate-800 dark:text-slate-200">
      
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-900 p-6 rounded-3xl border border-emerald-600 shadow-md dark:shadow-none flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-white">
        <div>
          <div className="flex items-center space-x-2 text-emerald-200 text-xs font-bold uppercase tracking-wider mb-1">
            <Building2 className="w-4 h-4" />
            <span>SI-BANSOS Dashboard Eksekutif</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Selamat Datang, {user.name}
          </h1>
          <p className="text-xs text-emerald-100 mt-1 max-w-2xl leading-relaxed">
            {isDesa
              ? `Monitoring & Visualisasi Bantuan Sosial Gampong ${user.desa_nama || ''} Kecamatan ${user.kecamatan_nama || ''}`
              : `Sistem Informasi Bantuan Sosial Terpadu Kabupaten Bireuen — Analisis Demografi & Distribusi KPM`}
          </p>
        </div>

        <div className="flex items-center space-x-3 shrink-0">
          <button
            onClick={() => onNavigateMenu('verifikasi-usulan')}
            className="px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl text-xs font-bold shadow-sm dark:shadow-none transition-all flex items-center gap-1.5"
            id="btn-dash-verifikasi"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Verifikasi Usulan ({penerimaList.filter(p => p.status_verifikasi === 'Menunggu Verifikasi').length})</span>
          </button>

          <button
            onClick={() => onNavigateMenu('data-penerima')}
            className="px-4 py-2.5 bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl hover:bg-emerald-50 dark:bg-emerald-500/10 text-emerald-900 rounded-xl text-xs font-bold shadow-sm dark:shadow-none transition-all flex items-center gap-1.5"
            id="btn-dash-penerima"
          >
            <Users className="w-4 h-4" />
            <span>Kelola Penerima</span>
          </button>
        </div>
      </div>

      {/* DEADLINE VERIFICATION WARNING NOTICE */}
      {usulanMendekatiBatasWaktuCount > 0 && user.role !== 'petugas_desa' && (
        <div className="bg-rose-50 dark:bg-rose-500/10 border border-rose-300 p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs dark:shadow-none">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-400 rounded-xl border border-rose-200 shrink-0">
              <AlertCircle className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-rose-900 dark:text-rose-300">
                Peringatan: {usulanMendekatiBatasWaktuCount} Usulan Mendekati / Melewati Batas Waktu Verifikasi!
              </h3>
              <p className="text-[11px] text-rose-800 dark:text-rose-400 mt-0.5">
                Data usulan telah mendekati batas waktu verifikasi sistem ({batasVerifikasiHari} hari). Segera proses untuk mencegah penumpukan data.
              </p>
            </div>
          </div>

          <button
            onClick={() => onNavigateMenu('verifikasi-usulan')}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shrink-0 transition-colors shadow-xs dark:shadow-none"
          >
            Tinjau Data Kritis
          </button>
        </div>
      )}

      {/* VERIFICATION PENDING NOTICE FOR ADMIN & OPERATOR */}
      {penerimaList.some(p => p.status_verifikasi === 'Menunggu Verifikasi') && (
        <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-300 p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs dark:shadow-none">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-400 rounded-xl border border-amber-200 shrink-0">
              <AlertCircle className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-amber-900 dark:text-amber-300">
                Ada {penerimaList.filter(p => p.status_verifikasi === 'Menunggu Verifikasi').length} Usulan Data Desa Menunggu Verifikasi Administrator
              </h3>
              <p className="text-[11px] text-amber-800 dark:text-amber-400 mt-0.5">
                Operator Gampong telah menyeleksi dan mengajukan calon penerima bansos baru. Mohon diperiksa dan disetujui.
              </p>
            </div>
          </div>

          <button
            onClick={() => onNavigateMenu('verifikasi-usulan')}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-xs shrink-0 transition-colors shadow-xs dark:shadow-none"
          >
            Proses Verifikasi Sekarang
          </button>
        </div>
      )}

      {/* Primary Statistics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Total Penerima */}
        <div className="bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl p-5 rounded-2xl border border-slate-200 dark:border-slate-700/50 shadow-xs dark:shadow-none flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Penerima Bansos</p>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">{totalPenerima}</h3>
            <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-bold mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Data Terverifikasi</span>
            </p>
          </div>
          <div className="p-3.5 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 rounded-2xl border border-emerald-200">
            <Users className="w-7 h-7" />
          </div>
        </div>

        {/* Card 2: Total Desil 1 - 3 (Sangat Miskin & Miskin) */}
        <div className="bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl p-5 rounded-2xl border border-slate-200 dark:border-slate-700/50 shadow-xs dark:shadow-none flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Penerima Desil 1 – 3</p>
            <h3 className="text-2xl font-black text-amber-700 dark:text-amber-400 mt-1">
              {(desilCounts['Desil 1'] || 0) + (desilCounts['Desil 2'] || 0) + (desilCounts['Desil 3'] || 0)}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Prioritas Bantuan Sosial</p>
          </div>
          <div className="p-3.5 bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400 rounded-2xl border border-amber-200">
            <Layers className="w-7 h-7" />
          </div>
        </div>

        {/* Card 3: Disabilitas */}
        <div className="bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl p-5 rounded-2xl border border-slate-200 dark:border-slate-700/50 shadow-xs dark:shadow-none flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Penyandang Disabilitas</p>
            <h3 className="text-2xl font-black text-purple-700 dark:text-purple-400 mt-1">{totalDisabilitas}</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Non-Disabilitas: {totalTidakDisabilitas}</p>
          </div>
          <div className="p-3.5 bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-400 rounded-2xl border border-purple-200">
            <AlertCircle className="w-7 h-7" />
          </div>
        </div>

        {/* Card 4: Wilayah Scope */}
        <div className="bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl p-5 rounded-2xl border border-slate-200 dark:border-slate-700/50 shadow-xs dark:shadow-none flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Wilayah Cakupan</p>
            <h3 className="text-2xl font-black text-sky-700 dark:text-sky-400 mt-1">
              {isDesa ? '1 Desa' : '17 Kecamatan'}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              {isDesa ? `${user.desa_nama}` : `${desaList.length} Desa / Gampong`}
            </p>
          </div>
          <div className="p-3.5 bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-400 rounded-2xl border border-sky-200">
            <Home className="w-7 h-7" />
          </div>
        </div>

      </div>

      {/* REAL-TIME SOCIAL ASSISTANCE VERIFICATION STATUS RECHARTS VISUALIZATION */}
      <StatusVerifikasiChartSection
        user={user}
        penerimaList={penerimaList}
        kecamatanList={kecamatanList}
        desaList={desaList}
        onNavigateMenu={onNavigateMenu}
      />

      {/* GIS INTERACTIVE MAP QUICK ACCESS BANNER */}
      <div className="bg-gradient-to-r from-emerald-900 via-slate-900 to-emerald-950 p-6 rounded-3xl border border-emerald-800/50 shadow-md dark:shadow-none flex flex-col md:flex-row md:items-center justify-between gap-4 text-white">
        <div className="flex items-start sm:items-center gap-4">
          <div className="p-3 bg-emerald-500/20 text-emerald-400 rounded-2xl border border-emerald-500/30 shrink-0">
            <MapPin className="w-8 h-8" />
          </div>
          <div>
            <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full text-[10px] font-extrabold uppercase tracking-wider mb-1 inline-block">
              GIS & Pemetaan Spasial Bireuen
            </span>
            <h3 className="text-base sm:text-lg font-extrabold text-white">
              Peta Interaktif Persebaran Titik Penerima Bantuan Sosial
            </h3>
            <p className="text-xs text-slate-300 max-w-2xl mt-0.5">
              Visualisasikan sebaran lokasi KPM secara geografis di 17 Kecamatan dan seluruh Gampong dengan filter program bansos, tingkat desil, serta navigasi rute.
            </p>
          </div>
        </div>

        <button
          onClick={() => onNavigateMenu('peta-persebaran')}
          className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-lg shrink-0"
          id="btn-dashboard-open-map"
        >
          <Compass className="w-4 h-4" />
          <span>Buka Peta Persebaran</span>
        </button>
      </div>

      {/* RECHARTS SUMMARY DASHBOARD SECTION */}
      <div className="bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl p-6 rounded-3xl border border-slate-200 dark:border-slate-700/50 shadow-xs dark:shadow-none space-y-6" id="dashboard-recharts-summary">
        
        {/* Section Header & Tab Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-700/50">
          <div>
            <div className="flex items-center space-x-2">
              <div className="p-2 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 rounded-xl border border-emerald-200">
                <BarChart3 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white tracking-tight">
                  Visualisasi Distribusi Demografi & Status Bantuan Sosial
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Grafik interaktif distribusi penerima bansos berdasarkan kelompok usia, status kepesertaan, program bantuan, dan verifikasi.
                </p>
              </div>
            </div>
          </div>

          {/* Tab Filter Switcher */}
          <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200 dark:border-slate-700/50 shrink-0 overflow-x-auto">
            <button
              onClick={() => setActiveChartTab('usia')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeChartTab === 'usia'
                  ? 'bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl text-emerald-800 dark:text-emerald-300 shadow-xs dark:shadow-none'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-white'
              }`}
              id="tab-chart-usia"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Kelompok Usia</span>
            </button>

            <button
              onClick={() => setActiveChartTab('status')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeChartTab === 'status'
                  ? 'bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl text-emerald-800 dark:text-emerald-300 shadow-xs dark:shadow-none'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-white'
              }`}
              id="tab-chart-status"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Status Penerima</span>
            </button>

            <button
              onClick={() => setActiveChartTab('bantuan')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeChartTab === 'bantuan'
                  ? 'bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl text-emerald-800 dark:text-emerald-300 shadow-xs dark:shadow-none'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-white'
              }`}
              id="tab-chart-bantuan"
            >
              <PackageCheck className="w-3.5 h-3.5" />
              <span>Jenis Bantuan</span>
            </button>

            <button
              onClick={() => setActiveChartTab('verifikasi')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeChartTab === 'verifikasi'
                  ? 'bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl text-emerald-800 dark:text-emerald-300 shadow-xs dark:shadow-none'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-white'
              }`}
              id="tab-chart-verifikasi"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Status Verifikasi</span>
            </button>
          </div>
        </div>

        {/* TAB 1: KELOMPOK USIA */}
        {activeChartTab === 'usia' && (
          <div className="space-y-6">
            
            {/* Quick Metrics Bar for Age */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700/50">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold block">Rata-Rata Usia KPM</span>
                <span className="text-lg font-black text-slate-900 dark:text-white mt-0.5 block">{averageAge} Tahun</span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700/50">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold block">Usia Produktif (18-50)</span>
                <span className="text-lg font-black text-emerald-700 dark:text-emerald-400 mt-0.5 block">{totalProduktif} KPM</span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700/50">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold block">Lansia (&gt;65 Thn)</span>
                <span className="text-lg font-black text-pink-700 mt-0.5 block">{totalLansia} KPM</span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700/50">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold block">Total KPM Terdata</span>
                <span className="text-lg font-black text-slate-800 dark:text-slate-200 mt-0.5 block">{totalPenerima} Jiwa</span>
              </div>
            </div>

            {/* Charts Grid: Bar Chart (Left) + Donut Chart (Right) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Bar Chart (2 cols) */}
              <div className="lg:col-span-2 bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-4 rounded-2xl border border-slate-200 dark:border-slate-700/50 flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                    <BarChart3 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    Grafik Batang Distribusi Usia & Komposisi Gender
                  </h4>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Dalam Jiwa</span>
                </div>

                <div className="w-full h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={ageData} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis 
                        dataKey="shortName" 
                        tick={{ fontSize: 11, fill: '#475569' }} 
                        interval={0}
                        angle={-15}
                        textAnchor="end"
                      />
                      <YAxis tick={{ fontSize: 11, fill: '#475569' }} allowDecimals={false} />
                      <Tooltip content={<CustomChartTooltip />} />
                      <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                      <Bar dataKey="pria" name="Pria" fill="#0284c7" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="wanita" name="Wanita" fill="#ec4899" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Pie / Donut Chart (1 col) */}
              <div className="bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-4 rounded-2xl border border-slate-200 dark:border-slate-700/50 flex flex-col">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                    <PieIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    Proporsi Kelompok Usia
                  </h4>
                </div>

                <div className="w-full h-56 flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={ageData}
                        dataKey="jumlah"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={3}
                      >
                        {ageData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomChartTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                {/* Legend list */}
                <div className="space-y-1.5 mt-2 overflow-y-auto max-h-36 pr-1 text-[11px]">
                  {ageData.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                        <span className="text-slate-700 dark:text-slate-300 font-medium truncate max-w-[130px]">{item.name}</span>
                      </div>
                      <span className="font-bold text-slate-900 dark:text-white">{item.jumlah} ({item.persen}%)</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>

          </div>
        )}

        {/* TAB 2: STATUS PENERIMA */}
        {activeChartTab === 'status' && (
          <div className="space-y-6">
            
            {/* Quick Metrics Bar for Status */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700/50">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold block">Status Aktif</span>
                <span className="text-lg font-black text-emerald-700 dark:text-emerald-400 mt-0.5 block">
                  {statusPenerimaData.find(s => s.name === 'Aktif')?.jumlah || 0} KPM
                </span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700/50">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold block">Status Terdanai</span>
                <span className="text-lg font-black text-sky-700 dark:text-sky-400 mt-0.5 block">
                  {statusPenerimaData.find(s => s.name === 'Terdanai')?.jumlah || 0} KPM
                </span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700/50">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold block">Proses Validasi</span>
                <span className="text-lg font-black text-amber-700 dark:text-amber-400 mt-0.5 block">
                  {statusPenerimaData.find(s => s.name === 'Proses Validasi')?.jumlah || 0} KPM
                </span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700/50">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold block">Usulan Baru</span>
                <span className="text-lg font-black text-purple-700 dark:text-purple-400 mt-0.5 block">
                  {statusPenerimaData.find(s => s.name === 'Usulan Baru')?.jumlah || 0} KPM
                </span>
              </div>
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              <div className="lg:col-span-2 bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-4 rounded-2xl border border-slate-200 dark:border-slate-700/50 flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                    <BarChart3 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    Grafik Jumlah KPM Berdasarkan Status Penerima
                  </h4>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Dalam Jiwa</span>
                </div>

                <div className="w-full h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={statusPenerimaData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#475569' }} allowDecimals={false} />
                      <Tooltip content={<CustomChartTooltip />} />
                      <Bar dataKey="jumlah" name="Jumlah Penerima" radius={[6, 6, 0, 0]}>
                        {statusPenerimaData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Pie Donut Chart */}
              <div className="bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-4 rounded-2xl border border-slate-200 dark:border-slate-700/50 flex flex-col">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                    <PieIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    Persentase Status
                  </h4>
                </div>

                <div className="w-full h-56 flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusPenerimaData}
                        dataKey="jumlah"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={3}
                      >
                        {statusPenerimaData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomChartTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-1.5 mt-2 overflow-y-auto max-h-36 pr-1 text-[11px]">
                  {statusPenerimaData.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                        <span className="text-slate-700 dark:text-slate-300 font-medium">{item.name}</span>
                      </div>
                      <span className="font-bold text-slate-900 dark:text-white">{item.jumlah} ({item.persen}%)</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>

          </div>
        )}

        {/* TAB 3: JENIS BANTUAN */}
        {activeChartTab === 'bantuan' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              <div className="lg:col-span-2 bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-4 rounded-2xl border border-slate-200 dark:border-slate-700/50 flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                    <BarChart3 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    Distribusi Per Program Bantuan Sosial
                  </h4>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Bireuen</span>
                </div>

                <div className="w-full h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={jenisBantuanData} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis 
                        dataKey="name" 
                        tick={{ fontSize: 10, fill: '#475569' }} 
                        interval={0}
                        angle={-15}
                        textAnchor="end"
                      />
                      <YAxis tick={{ fontSize: 11, fill: '#475569' }} allowDecimals={false} />
                      <Tooltip content={<CustomChartTooltip />} />
                      <Bar dataKey="jumlah" name="Jumlah Penerima" radius={[6, 6, 0, 0]}>
                        {jenisBantuanData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Pie Donut Chart */}
              <div className="bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-4 rounded-2xl border border-slate-200 dark:border-slate-700/50 flex flex-col">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                    <PieIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    Pangsa Program Bantuan
                  </h4>
                </div>

                <div className="w-full h-56 flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={jenisBantuanData}
                        dataKey="jumlah"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={3}
                      >
                        {jenisBantuanData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomChartTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-1.5 mt-2 overflow-y-auto max-h-36 pr-1 text-[11px]">
                  {jenisBantuanData.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                        <span className="text-slate-700 dark:text-slate-300 font-medium truncate max-w-[130px]">{item.name}</span>
                      </div>
                      <span className="font-bold text-slate-900 dark:text-white">{item.jumlah} ({item.persen}%)</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* TAB 4: STATUS VERIFIKASI */}
        {activeChartTab === 'verifikasi' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              <div className="lg:col-span-2 bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-4 rounded-2xl border border-slate-200 dark:border-slate-700/50 flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                    <BarChart3 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    Status Verifikasi Usulan Data Desa
                  </h4>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Bireuen</span>
                </div>

                <div className="w-full h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={statusVerifikasiData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#475569' }} allowDecimals={false} />
                      <Tooltip content={<CustomChartTooltip />} />
                      <Bar dataKey="jumlah" name="Jumlah Usulan" radius={[6, 6, 0, 0]}>
                        {statusVerifikasiData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Pie Donut Chart */}
              <div className="bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-4 rounded-2xl border border-slate-200 dark:border-slate-700/50 flex flex-col">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                    <PieIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    Proporsi Verifikasi
                  </h4>
                </div>

                <div className="w-full h-56 flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusVerifikasiData}
                        dataKey="jumlah"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={3}
                      >
                        {statusVerifikasiData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomChartTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-1.5 mt-2 overflow-y-auto max-h-36 pr-1 text-[11px]">
                  {statusVerifikasiData.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                        <span className="text-slate-700 dark:text-slate-300 font-medium">{item.name}</span>
                      </div>
                      <span className="font-bold text-slate-900 dark:text-white">{item.jumlah} ({item.persen}%)</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        )}

      </div>

      {/* DESIL BREAKDOWN 1 TO 10 GRID */}
      <div className="bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl p-6 rounded-3xl border border-slate-200 dark:border-slate-700/50 shadow-xs dark:shadow-none">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-700/50 mb-4">
          <div className="flex items-center space-x-2">
            <Layers className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Rincian Data Penerima Berdasarkan Desil (Desil 1 – 10)</h3>
          </div>
          <button
            onClick={() => onNavigateMenu('data-desil')}
            className="text-xs text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:text-emerald-300 font-bold"
          >
            Lihat Semua Desil &rarr;
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          {Array.from({ length: 10 }).map((_, idx) => {
            const desilKey = `Desil ${idx + 1}`;
            const count = desilCounts[desilKey] || 0;
            return (
              <div
                key={idx}
                className="bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700/50 text-center hover:border-emerald-500 transition-colors"
              >
                <p className="font-semibold text-slate-500 dark:text-slate-400">{desilKey}</p>
                <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">{count}</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">Penerima</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* VISUAL CHARTS BREAKDOWN */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Chart 1: Per Kecamatan Breakdown */}
        {!isDesa && (
          <div className="bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl p-6 rounded-3xl border border-slate-200 dark:border-slate-700/50 shadow-xs dark:shadow-none flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-700/50 mb-4">
              <div className="flex items-center space-x-2">
                <BarChart3 className="w-5 h-5 text-sky-700 dark:text-sky-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Distribusi Penerima Per Kecamatan</h3>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">17 Kecamatan</span>
            </div>

            <div className="h-[400px] w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={kecamatanChartData} margin={{ top: 10, right: 10, left: -20, bottom: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 10, fill: '#64748b' }} 
                    interval={0}
                    angle={-45}
                    textAnchor="end"
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                  />
                  <Tooltip content={<CustomChartTooltip />} cursor={{ fill: '#f8fafc' }} />
                  <Bar dataKey="jumlah" radius={[4, 4, 0, 0]} maxBarSize={40}>
                    {kecamatanChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Chart 2: Disability Breakdown */}
        <div className="bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl p-6 rounded-3xl border border-slate-200 dark:border-slate-700/50 shadow-xs dark:shadow-none flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-700/50 mb-4">
            <div className="flex items-center space-x-2">
              <PieIcon className="w-5 h-5 text-purple-700 dark:text-purple-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Statistik Kategori Disabilitas</h3>
            </div>
            <span className="text-[11px] text-purple-700 dark:text-purple-400 font-bold">{totalDisabilitas} Jiwa</span>
          </div>

          <div className="space-y-2.5 overflow-y-auto max-h-72 pr-2 text-xs">
            {Object.entries(disabilitasTypeCounts).map(([type, count], idx) => {
              const percentage = totalPenerima > 0 ? ((count / totalPenerima) * 100).toFixed(1) : 0;
              return (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between font-medium text-slate-700 dark:text-slate-300">
                    <span className={type === 'Tidak ada disabilitas' ? 'text-slate-500 dark:text-slate-400' : 'text-purple-700 dark:text-purple-400 font-semibold'}>
                      {type}
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">{count} ({percentage}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-2 rounded-full transition-all duration-500 ${
                        type === 'Tidak ada disabilitas' ? 'bg-slate-300' : 'bg-purple-600'
                      }`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* RECENT ACTIVITY LOGS */}
      {user.role === 'admin' && (
        <div className="bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl p-6 rounded-3xl border border-slate-200 dark:border-slate-700/50 shadow-xs dark:shadow-none">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-700/50 mb-4">
            <div className="flex items-center space-x-2">
              <History className="w-5 h-5 text-amber-700 dark:text-amber-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Aktivitas Pengguna Terakhir</h3>
            </div>
            <button
              onClick={() => onNavigateMenu('log-aktivitas')}
              className="text-xs text-amber-700 dark:text-amber-400 hover:text-amber-800 dark:text-amber-400 font-bold"
            >
              Lihat Log Lengkap &rarr;
            </button>
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {logs.slice(0, 5).map(log => (
              <div key={log.id} className="py-2.5 flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">
                    {log.user_name} <span className="text-slate-500 dark:text-slate-400 font-normal">({log.aktivitas})</span>
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{log.keterangan}</p>
                </div>
                <div className="text-right shrink-0 text-[10px] text-slate-400">
                  {new Date(log.waktu).toLocaleString('id-ID')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
};

