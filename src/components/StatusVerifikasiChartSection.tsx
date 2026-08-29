import React, { useState, useMemo } from 'react';
import { 
  User, 
  PenerimaBansos, 
  Kecamatan, 
  Desa,
  StatusVerifikasi 
} from '../types';
import { 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  XCircle, 
  BarChart3, 
  PieChart as PieIcon, 
  ShieldCheck, 
  Layers, 
  Filter, 
  ArrowUpRight, 
  Activity, 
  CheckCheck, 
  FileSpreadsheet, 
  RefreshCw,
  Info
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
  Legend
} from 'recharts';

interface StatusVerifikasiChartSectionProps {
  user: User;
  penerimaList: PenerimaBansos[];
  kecamatanList: Kecamatan[];
  desaList: Desa[];
  onNavigateMenu: (menuKey: string) => void;
}

export const StatusVerifikasiChartSection: React.FC<StatusVerifikasiChartSectionProps> = ({
  user,
  penerimaList,
  kecamatanList,
  desaList,
  onNavigateMenu
}) => {
  const isDesa = user.role === 'petugas_desa';

  // Scope list by user role (desa operator sees their village, admin/kabupaten sees all)
  const scopedList = useMemo(() => {
    if (isDesa) {
      return penerimaList.filter(p => p.kecamatan_id === user.kecamatan_id && p.desa_id === user.desa_id);
    }
    return penerimaList;
  }, [penerimaList, isDesa, user.kecamatan_id, user.desa_id]);

  // Filter states
  const [selectedBantuan, setSelectedBantuan] = useState<string>('semua');
  const [selectedKecamatan, setSelectedKecamatan] = useState<string>('semua');
  const [chartViewMode, setChartViewMode] = useState<'program' | 'desil' | 'komposisi'>('program');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // Filtered dataset
  const activeDataset = useMemo(() => {
    return scopedList.filter(p => {
      if (selectedBantuan !== 'semua' && p.jenis_bantuan !== selectedBantuan) {
        return false;
      }
      if (selectedKecamatan !== 'semua' && p.kecamatan_id !== selectedKecamatan) {
        return false;
      }
      return true;
    });
  }, [scopedList, selectedBantuan, selectedKecamatan]);

  const totalFiltered = activeDataset.length;

  // 1. Overall Status Verifikasi Count & Percentages
  const statusSummary = useMemo(() => {
    let disetujui = 0;
    let menunggu = 0;
    let perbaikan = 0;
    let ditolak = 0;

    activeDataset.forEach(p => {
      const st = p.status_verifikasi || 'Disetujui';
      if (st === 'Disetujui') disetujui++;
      else if (st === 'Menunggu Verifikasi') menunggu++;
      else if (st === 'Perlu Perbaikan') perbaikan++;
      else if (st === 'Ditolak') ditolak++;
    });

    const approvalRate = totalFiltered > 0 ? ((disetujui / totalFiltered) * 100).toFixed(1) : '0';
    const pendingRate = totalFiltered > 0 ? ((menunggu / totalFiltered) * 100).toFixed(1) : '0';
    const revisionRate = totalFiltered > 0 ? ((perbaikan / totalFiltered) * 100).toFixed(1) : '0';
    const rejectedRate = totalFiltered > 0 ? ((ditolak / totalFiltered) * 100).toFixed(1) : '0';

    return {
      disetujui,
      menunggu,
      perbaikan,
      ditolak,
      total: totalFiltered,
      approvalRate,
      pendingRate,
      revisionRate,
      rejectedRate
    };
  }, [activeDataset, totalFiltered]);

  // Donut chart data for Status Verifikasi
  const donutData = useMemo(() => {
    return [
      { 
        name: 'Disetujui', 
        value: statusSummary.disetujui, 
        persen: parseFloat(statusSummary.approvalRate), 
        color: '#10b981',
        deskripsi: 'Data terverifikasi valid dan siap disalurkan'
      },
      { 
        name: 'Menunggu Verifikasi', 
        value: statusSummary.menunggu, 
        persen: parseFloat(statusSummary.pendingRate), 
        color: '#f59e0b',
        deskripsi: 'Usulan baru menunggu persetujuan admin'
      },
      { 
        name: 'Perlu Perbaikan', 
        value: statusSummary.perbaikan, 
        persen: parseFloat(statusSummary.revisionRate), 
        color: '#0284c7',
        deskripsi: 'Berkas dikembalikan ke operator desa untuk revisi'
      },
      { 
        name: 'Ditolak', 
        value: statusSummary.ditolak, 
        persen: parseFloat(statusSummary.rejectedRate), 
        color: '#ef4444',
        deskripsi: 'Tidak memenuhi kriteria penerima bansos'
      }
    ].filter(item => item.value > 0 || totalFiltered === 0);
  }, [statusSummary, totalFiltered]);

  // 2. Status Verifikasi per Program Bantuan
  const programChartData = useMemo(() => {
    const programMap: Record<string, {
      program: string;
      shortProgram: string;
      Disetujui: number;
      Menunggu: number;
      Perbaikan: number;
      Ditolak: number;
      Total: number;
    }> = {};

    activeDataset.forEach(p => {
      const prog = p.jenis_bantuan || 'PKH (Program Keluarga Harapan)';
      const shortName = prog.split(' (')[0];
      
      if (!programMap[prog]) {
        programMap[prog] = {
          program: prog,
          shortProgram: shortName,
          Disetujui: 0,
          Menunggu: 0,
          Perbaikan: 0,
          Ditolak: 0,
          Total: 0
        };
      }

      const st = p.status_verifikasi || 'Disetujui';
      if (st === 'Disetujui') programMap[prog].Disetujui++;
      else if (st === 'Menunggu Verifikasi') programMap[prog].Menunggu++;
      else if (st === 'Perlu Perbaikan') programMap[prog].Perbaikan++;
      else if (st === 'Ditolak') programMap[prog].Ditolak++;

      programMap[prog].Total++;
    });

    return Object.values(programMap).sort((a, b) => b.Total - a.Total);
  }, [activeDataset]);

  // 3. Status Verifikasi per Tingkat Desil (Desil 1 - 5)
  const desilChartData = useMemo(() => {
    const desils = ['Desil 1', 'Desil 2', 'Desil 3', 'Desil 4', 'Desil 5'];
    
    return desils.map(desilKey => {
      const listInDesil = activeDataset.filter(p => p.desil === desilKey);
      
      const disetujui = listInDesil.filter(p => (p.status_verifikasi || 'Disetujui') === 'Disetujui').length;
      const menunggu = listInDesil.filter(p => p.status_verifikasi === 'Menunggu Verifikasi').length;
      const perbaikan = listInDesil.filter(p => p.status_verifikasi === 'Perlu Perbaikan').length;
      const ditolak = listInDesil.filter(p => p.status_verifikasi === 'Ditolak').length;

      return {
        desil: desilKey,
        Disetujui: disetujui,
        Menunggu: menunggu,
        Perbaikan: perbaikan,
        Ditolak: ditolak,
        Total: listInDesil.length
      };
    });
  }, [activeDataset]);

  // Unique Bantuan options for filter
  const bantuanOptions = useMemo(() => {
    const set = new Set<string>();
    scopedList.forEach(p => {
      if (p.jenis_bantuan) set.add(p.jenis_bantuan);
    });
    return Array.from(set);
  }, [scopedList]);

  // Trigger brief refresh animation
  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 400);
  };

  // Custom Tooltip for Stacked Bar Charts
  const CustomStackedBarTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const totalItem = payload.reduce((sum: number, entry: any) => sum + (entry.value || 0), 0);
      return (
        <div className="bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl text-xs z-50 min-w-[200px]">
          <p className="font-extrabold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-1.5 mb-2">
            {label}
          </p>
          <div className="space-y-1.5 text-slate-600 dark:text-slate-300">
            {payload.map((entry: any, idx: number) => (
              <div key={idx} className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                  <span className="font-medium">{entry.name}:</span>
                </span>
                <strong className="text-slate-900 dark:text-white font-mono">
                  {entry.value} KPM ({totalItem > 0 ? ((entry.value / totalItem) * 100).toFixed(0) : 0}%)
                </strong>
              </div>
            ))}
            <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 mt-2 flex justify-between font-bold text-slate-900 dark:text-white">
              <span>Total Usulan:</span>
              <span>{totalItem} KPM</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  // Custom Tooltip for Donut Pie Chart
  const CustomDonutTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xl text-xs z-50">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: data.color }} />
            <strong className="text-slate-900 dark:text-white font-bold">{data.name}</strong>
          </div>
          <div className="text-slate-600 dark:text-slate-300 space-y-0.5">
            <p className="flex justify-between gap-3">
              <span>Jumlah KPM:</span>
              <strong className="text-slate-900 dark:text-white font-mono">{data.value} Jiwa</strong>
            </p>
            <p className="flex justify-between gap-3">
              <span>Proporsi:</span>
              <strong className="text-emerald-600 dark:text-emerald-400 font-bold">{data.persen}%</strong>
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl dark:bg-slate-900 p-5 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none space-y-6 transition-colors duration-200" id="section-status-verifikasi-recharts">
      
      {/* 1. Header & Controls */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
        
        <div className="flex items-start sm:items-center gap-3">
          <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 rounded-2xl border border-emerald-200 dark:border-emerald-900 shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                Ringkasan Status Verifikasi Bantuan Sosial
              </h2>
              <span className="px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-full text-[10px] font-extrabold uppercase flex items-center gap-1">
                <Activity className="w-3 h-3 text-emerald-600 dark:text-emerald-400 animate-pulse" />
                Real-Time
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Visualisasi komprehensif tingkat persetujuan, antrean verifikasi, dan distribusi berkas usulan per program bansos.
            </p>
          </div>
        </div>

        {/* Action & Filter Controls */}
        <div className="flex items-center gap-2 flex-wrap shrink-0 w-full lg:w-auto">
          
          {/* Program Filter */}
          <select
            value={selectedBantuan}
            onChange={(e) => setSelectedBantuan(e.target.value)}
            className="text-xs bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            id="filter-chart-bantuan"
          >
            <option value="semua">Semua Program Bansos</option>
            {bantuanOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt.split(' (')[0]}
              </option>
            ))}
          </select>

          {/* Kecamatan Filter (if Admin) */}
          {!isDesa && (
            <select
              value={selectedKecamatan}
              onChange={(e) => setSelectedKecamatan(e.target.value)}
              className="text-xs bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              id="filter-chart-kecamatan"
            >
              <option value="semua">Seluruh Kecamatan</option>
              {kecamatanList.map(k => (
                <option key={k.id} value={k.id}>{k.nama}</option>
              ))}
            </select>
          )}

          {/* Refresh Button */}
          <button
            onClick={handleRefresh}
            className="p-1.5 bg-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors shadow-xs dark:shadow-none"
            title="Segarkan Data Grafik"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-emerald-600 dark:text-emerald-400' : ''}`} />
          </button>

          {/* Navigate to Verification Page */}
          <button
            onClick={() => onNavigateMenu('verifikasi-usulan')}
            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs dark:shadow-none transition-all flex items-center gap-1.5 ml-auto lg:ml-0"
            id="btn-chart-to-verifikasi"
          >
            <span>Buka Modul Verifikasi</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

      </div>

      {/* 2. Real-Time KPI Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        
        {/* Card 1: Disetujui */}
        <div className="bg-emerald-50 dark:bg-emerald-950/30 p-3.5 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 shadow-2xs">
          <div className="flex items-center justify-between text-emerald-800 dark:text-emerald-300 text-xs font-bold">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Disetujui (Valid)
            </span>
            <span className="text-[10px] font-extrabold bg-emerald-200/80 dark:bg-emerald-900 px-1.5 py-0.2 rounded-full">
              {statusSummary.approvalRate}%
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-900 dark:text-emerald-200">
              {statusSummary.disetujui}
            </span>
            <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">KPM Siap Salur</span>
          </div>
        </div>

        {/* Card 2: Menunggu Verifikasi */}
        <div className="bg-amber-50 dark:bg-amber-950/30 p-3.5 rounded-2xl border border-amber-200 dark:border-amber-900/60 shadow-2xs">
          <div className="flex items-center justify-between text-amber-800 dark:text-amber-300 text-xs font-bold">
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              Menunggu ACC
            </span>
            <span className="text-[10px] font-extrabold bg-amber-200/80 dark:bg-amber-900 px-1.5 py-0.2 rounded-full">
              {statusSummary.pendingRate}%
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-amber-900 dark:text-amber-200">
              {statusSummary.menunggu}
            </span>
            <span className="text-[11px] text-amber-700 dark:text-amber-400 font-medium">Antrean Verifikasi</span>
          </div>
        </div>

        {/* Card 3: Perlu Perbaikan */}
        <div className="bg-sky-50/70 dark:bg-sky-950/30 p-3.5 rounded-2xl border border-sky-200 dark:border-sky-900/60 shadow-2xs">
          <div className="flex items-center justify-between text-sky-800 dark:text-sky-300 text-xs font-bold">
            <span className="flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              Perlu Perbaikan
            </span>
            <span className="text-[10px] font-extrabold bg-sky-200/80 dark:bg-sky-900 px-1.5 py-0.2 rounded-full">
              {statusSummary.revisionRate}%
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-sky-900 dark:text-sky-200">
              {statusSummary.perbaikan}
            </span>
            <span className="text-[11px] text-sky-700 dark:text-sky-400 font-medium">Revisi Operator</span>
          </div>
        </div>

        {/* Card 4: Ditolak */}
        <div className="bg-rose-50 dark:bg-rose-950/30 p-3.5 rounded-2xl border border-rose-200 dark:border-rose-900/60 shadow-2xs">
          <div className="flex items-center justify-between text-rose-800 dark:text-rose-300 text-xs font-bold">
            <span className="flex items-center gap-1.5">
              <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              Ditolak
            </span>
            <span className="text-[10px] font-extrabold bg-rose-200/80 dark:bg-rose-900 px-1.5 py-0.2 rounded-full">
              {statusSummary.rejectedRate}%
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-rose-900 dark:text-rose-200">
              {statusSummary.ditolak}
            </span>
            <span className="text-[11px] text-rose-700 dark:text-rose-400 font-medium">Tidak Memenuhi Syarat</span>
          </div>
        </div>

      </div>

      {/* 3. Recharts Main Visualizations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side (2 Columns): Stacked Bar Chart */}
        <div className="lg:col-span-2 bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl dark:bg-slate-800/60 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                {chartViewMode === 'program' 
                  ? 'Distribusi Status Verifikasi per Program Bantuan' 
                  : 'Distribusi Status Verifikasi per Tingkat Desil'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Data teragregasi secara real-time berdasarkan usulan yang diajukan ke Dinsos Bireuen.
              </p>
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-700 text-[11px] font-bold shrink-0">
              <button
                onClick={() => setChartViewMode('program')}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  chartViewMode === 'program'
                    ? 'bg-emerald-600 text-white shadow-xs dark:shadow-none'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Per Program
              </button>
              <button
                onClick={() => setChartViewMode('desil')}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  chartViewMode === 'desil'
                    ? 'bg-emerald-600 text-white shadow-xs dark:shadow-none'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Per Desil
              </button>
            </div>
          </div>

          {/* Bar Chart Canvas */}
          <div className="w-full h-72 sm:h-80">
            <ResponsiveContainer width="100%" height="100%">
              {chartViewMode === 'program' ? (
                <BarChart 
                  data={programChartData} 
                  margin={{ top: 10, right: 10, left: -20, bottom: 25 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" strokeOpacity={0.4} vertical={false} />
                  <XAxis 
                    dataKey="shortProgram" 
                    tick={{ fontSize: 10, fill: '#64748b' }} 
                    interval={0}
                    angle={-15}
                    textAnchor="end"
                  />
                  <YAxis tick={{ fontSize: 10, fill: '#64748b' }} allowDecimals={false} />
                  <Tooltip content={<CustomStackedBarTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                  <Bar dataKey="Disetujui" stackId="a" fill="#10b981" name="Disetujui" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="Menunggu" stackId="a" fill="#f59e0b" name="Menunggu ACC" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="Perbaikan" stackId="a" fill="#0284c7" name="Perlu Perbaikan" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="Ditolak" stackId="a" fill="#ef4444" name="Ditolak" radius={[4, 4, 0, 0]} />
                </BarChart>
              ) : (
                <BarChart 
                  data={desilChartData} 
                  margin={{ top: 10, right: 10, left: -20, bottom: 10 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" strokeOpacity={0.4} vertical={false} />
                  <XAxis 
                    dataKey="desil" 
                    tick={{ fontSize: 11, fill: '#64748b' }} 
                  />
                  <YAxis tick={{ fontSize: 10, fill: '#64748b' }} allowDecimals={false} />
                  <Tooltip content={<CustomStackedBarTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                  <Bar dataKey="Disetujui" fill="#10b981" name="Disetujui" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Menunggu" fill="#f59e0b" name="Menunggu ACC" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Perbaikan" fill="#0284c7" name="Perlu Perbaikan" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Ditolak" fill="#ef4444" name="Ditolak" radius={[4, 4, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-700/60 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>Menampilkan data dari total <strong>{totalFiltered}</strong> KPM usulan aktif</span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">Pembaruan Otomatis Terhubung</span>
          </div>

        </div>

        {/* Right Side (1 Column): Donut Pie Chart & Progress Breakdown */}
        <div className="bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl dark:bg-slate-800/60 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          
          <div>
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <PieIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Proporsi Keputusan Verifikasi
              </h3>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Rasio kelulusan verifikasi administrasi & lapangan
            </p>
          </div>

          {/* Donut Chart */}
          <div className="w-full h-48 sm:h-52 flex items-center justify-center my-2 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={76}
                  paddingAngle={3}
                >
                  {donutData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomDonutTooltip />} />
              </PieChart>
            </ResponsiveContainer>

            {/* Center Summary Label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
              <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-none">
                {statusSummary.approvalRate}%
              </span>
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-400 uppercase mt-0.5">
                Persetujuan
              </span>
            </div>
          </div>

          {/* Detailed Breakdown Legend List */}
          <div className="space-y-2 border-t border-slate-200 dark:border-slate-700/60 pt-3">
            {donutData.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-slate-700 dark:text-slate-300 font-medium">{item.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-slate-900 dark:text-white font-mono">{item.value} KPM</span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">({item.persen}%)</span>
                </div>
              </div>
            ))}
          </div>

        </div>

      </div>

    </div>
  );
};
