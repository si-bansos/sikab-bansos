import React, { useState, useMemo } from 'react';
import { 
  PenerimaBansos, 
  Kecamatan, 
  Desa, 
  User, 
  PengaturanSistem,
  FilterState 
} from '../types';
import { 
  Search, 
  Filter, 
  Plus, 
  Download, 
  Printer, 
  Eye, 
  EyeOff, 
  Edit3, 
  Trash2, 
  FileCheck2, 
  RefreshCw, 
  MapPin, 
  ChevronLeft, 
  ChevronRight, 
  FileSpreadsheet, 
  FileText, 
  X, 
  User as UserIcon, 
  CreditCard, 
  Hash, 
  AlertCircle, 
  CheckCircle2,
  Accessibility,
  Ear,
  Brain,
  Smile,
  Activity,
  Layers,
  HeartHandshake,
  Building2,
  Clock,
  AlertTriangle,
  XCircle,
  ShieldCheck,
  BarChart3,
  TrendingUp
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { PrintHeaderFooter } from '../components/PrintHeaderFooter';
import { triggerPrint } from '../lib/printUtils';
import { generateOfficialPDF } from '../lib/pdfUtils';
import { exportToWord } from '../lib/wordExport';

interface DataPenerimaPageProps {
  user: User;
  settings: PengaturanSistem;
  penerimaList: PenerimaBansos[];
  kecamatanList: Kecamatan[];
  desaList: Desa[];
  onAddClick: () => void;
  onEditClick: (penerima: PenerimaBansos) => void;
  onDetailClick: (penerima: PenerimaBansos) => void;
  onDeleteClick: (penerima: PenerimaBansos) => void;
  onImportClick: () => void;
  title?: string;
  subtitle?: string;
  filterPreset?: Partial<FilterState>;
}

export const DataPenerimaPage: React.FC<DataPenerimaPageProps> = ({
  user,
  settings,
  penerimaList,
  kecamatanList,
  desaList,
  onAddClick,
  onEditClick,
  onDetailClick,
  onDeleteClick,
  onImportClick,
  title = 'Data Penerima Bantuan Sosial',
  subtitle = 'Daftar penerima bansos Kabupaten Bireuen',
  filterPreset
}) => {
  const [filter, setFilter] = useState<FilterState>({
    search: '',
    kecamatan_id: filterPreset?.kecamatan_id || '',
    desa_id: filterPreset?.desa_id || '',
    desil: filterPreset?.desil || '',
    disabilitas: filterPreset?.disabilitas || '',
    jenis_bantuan: filterPreset?.jenis_bantuan || '',
    status_penerima: filterPreset?.status_penerima || '',
    tahun: filterPreset?.tahun || ''
  });

  const [searchTarget, setSearchTarget] = useState<'all' | 'nama' | 'nik' | 'no_kk'>('all');
  const [maskNIK, setMaskNIK] = useState(true);
  const [downloadDropdownOpen, setDownloadDropdownOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [exportNotice, setExportNotice] = useState<{ message: string; type: 'csv' | 'pdf' | 'excel' } | null>(null);
  const itemsPerPage = 10;

  const isDesa = user.role === 'petugas_desa';

  // Base list scoped by user role
  const scopedList = useMemo(() => {
    if (isDesa) {
      return penerimaList.filter(item => item.kecamatan_id === user.kecamatan_id && item.desa_id === user.desa_id);
    }
    return penerimaList;
  }, [penerimaList, isDesa, user.kecamatan_id, user.desa_id]);

  // Dependent village list
  const filteredDesaList = filter.kecamatan_id
    ? desaList.filter(d => d.kecamatan_id === filter.kecamatan_id)
    : desaList;

  // Real-time Disability Counts for Quick Filter Bar
  const disabilitasCounts = useMemo(() => {
    const counts = {
      all: scopedList.length,
      non: 0,
      semua_disabilitas: 0,
      fisik: 0,
      penglihatan: 0,
      pendengaran: 0,
      wicara: 0,
      intelektual: 0,
      mental: 0,
      ganda: 0
    };

    scopedList.forEach(item => {
      const d = item.jenis_disabilitas || 'Tidak ada disabilitas';
      if (d === 'Tidak ada disabilitas') {
        counts.non++;
      } else {
        counts.semua_disabilitas++;
      }

      if (d === 'Disabilitas fisik') counts.fisik++;
      else if (d === 'Disabilitas sensorik penglihatan') counts.penglihatan++;
      else if (d === 'Disabilitas sensorik pendengaran') counts.pendengaran++;
      else if (d === 'Disabilitas sensorik wicara') counts.wicara++;
      else if (d === 'Disabilitas intelektual') counts.intelektual++;
      else if (d === 'Disabilitas mental') counts.mental++;
      else if (d === 'Disabilitas ganda' || d === 'Disabilitas fisik dan mental') counts.ganda++;
    });

    return counts;
  }, [scopedList]);

  // Calculation of summary specifically for the active/filtered kecamatan
  const activeKecamatanId = isDesa ? user.kecamatan_id : filter.kecamatan_id;
  const activeKecamatanObj = kecamatanList.find(k => k.id === activeKecamatanId);
  const activeKecamatanName = activeKecamatanObj ? activeKecamatanObj.nama : 'Seluruh Wilayah Kab. Bireuen';

  const kecamatanSummary = useMemo(() => {
    let listInKecamatan = penerimaList;
    if (isDesa) {
      listInKecamatan = penerimaList.filter(p => p.kecamatan_id === user.kecamatan_id);
    } else if (filter.kecamatan_id) {
      listInKecamatan = penerimaList.filter(p => p.kecamatan_id === filter.kecamatan_id);
    }

    const total = listInKecamatan.length;
    let disetujui = 0;
    let menunggu = 0;
    let perbaikan = 0;
    let ditolak = 0;

    listInKecamatan.forEach(p => {
      const st = p.status_verifikasi || 'Disetujui';
      if (st === 'Disetujui') disetujui++;
      else if (st === 'Menunggu Verifikasi') menunggu++;
      else if (st === 'Perlu Perbaikan') perbaikan++;
      else if (st === 'Ditolak') ditolak++;
    });

    const pctDisetujui = total > 0 ? ((disetujui / total) * 100).toFixed(1) : '0';
    const pctMenunggu = total > 0 ? ((menunggu / total) * 100).toFixed(1) : '0';
    const pctPerbaikan = total > 0 ? ((perbaikan / total) * 100).toFixed(1) : '0';
    const pctDitolak = total > 0 ? ((ditolak / total) * 100).toFixed(1) : '0';

    return {
      isFiltered: Boolean(activeKecamatanId),
      namaKecamatan: activeKecamatanName,
      total,
      disetujui,
      menunggu,
      perbaikan,
      ditolak,
      pctDisetujui,
      pctMenunggu,
      pctPerbaikan,
      pctDitolak
    };
  }, [penerimaList, isDesa, user.kecamatan_id, filter.kecamatan_id, activeKecamatanId, activeKecamatanName]);

  // Filter computation
  const filteredData = penerimaList.filter(item => {
    if (isDesa) {
      if (item.kecamatan_id !== user.kecamatan_id || item.desa_id !== user.desa_id) return false;
    }

    if (filter.kecamatan_id && item.kecamatan_id !== filter.kecamatan_id) return false;
    if (filter.desa_id && item.desa_id !== filter.desa_id) return false;
    if (filter.desil && item.desil !== filter.desil) return false;

    // Enhanced Disabilitas Filter Logic
    if (filter.disabilitas) {
      if (filter.disabilitas === 'SEMUA_DISABILITAS') {
        if (!item.jenis_disabilitas || item.jenis_disabilitas === 'Tidak ada disabilitas') return false;
      } else if (filter.disabilitas === 'Disabilitas ganda') {
        if (item.jenis_disabilitas !== 'Disabilitas ganda' && item.jenis_disabilitas !== 'Disabilitas fisik dan mental') return false;
      } else {
        if (item.jenis_disabilitas !== filter.disabilitas) return false;
      }
    }

    if (filter.jenis_bantuan && item.jenis_bantuan !== filter.jenis_bantuan) return false;
    if (filter.status_penerima && item.status_penerima !== filter.status_penerima) return false;
    if (filter.tahun && String(item.tahun_penerimaan) !== String(filter.tahun)) return false;

    if (filter.search) {
      const q = filter.search.toLowerCase().trim();
      if (searchTarget === 'nama') {
        return item.nama.toLowerCase().includes(q);
      } else if (searchTarget === 'nik') {
        return item.nik.toLowerCase().includes(q);
      } else if (searchTarget === 'no_kk') {
        return item.no_kk.toLowerCase().includes(q);
      } else {
        // All fields
        const matchNik = item.nik.toLowerCase().includes(q);
        const matchKk = item.no_kk.toLowerCase().includes(q);
        const matchNama = item.nama.toLowerCase().includes(q);
        const matchKec = item.kecamatan_nama?.toLowerCase().includes(q);
        const matchDesa = item.desa_nama?.toLowerCase().includes(q);
        const matchAlamat = item.alamat?.toLowerCase().includes(q);
        return matchNik || matchKk || matchNama || matchKec || matchDesa || matchAlamat;
      }
    }

    return true;
  });

  // Pagination
  const totalPages = Math.ceil(filteredData.length / itemsPerPage) || 1;
  const paginatedData = filteredData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const formatNIK = (nik: string) => {
    if (!maskNIK || user.role === 'admin') return nik;
    if (nik.length < 16) return nik;
    return `${nik.slice(0, 6)}********${nik.slice(14)}`;
  };

  // Helper to highlight matching text query
  const renderHighlightedText = (text: string, query: string) => {
    if (!query || !query.trim()) return <span>{text}</span>;
    const cleanQuery = query.trim();
    // Escape regex special characters
    const escaped = cleanQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
    return (
      <span>
        {parts.map((part, i) =>
          part.toLowerCase() === cleanQuery.toLowerCase() ? (
            <mark key={i} className="bg-amber-400 text-slate-950 font-bold px-0.5 rounded">
              {part}
            </mark>
          ) : (
            <span key={i}>{part}</span>
          )
        )}
      </span>
    );
  };

  // 1. EXPORT TO CSV
  const handleExportWord = () => {
    if (filteredData.length === 0) {
      alert('Tidak ada data penerima yang sesuai filter untuk diekspor ke Word.');
      return;
    }

    setExportNotice({
      message: 'Sedang menyiapkan dokumen Word (.doc)...',
      type: 'excel' // Reusing excel color
    });

    let html = `<div style="text-align: center; margin-bottom: 20px;">
      <h2>Laporan Data Penerima Bantuan Sosial</h2>
      <p>Pemerintah Kabupaten Bireuen - Dinas Sosial</p>
    </div>
    <table border="1" cellpadding="5" cellspacing="0" style="width: 100%; border-collapse: collapse; font-family: Arial, sans-serif; font-size: 11pt;">
      <thead style="background-color: #f2f2f2;">
        <tr>
          <th>No</th>
          <th>NIK</th>
          <th>No. KK</th>
          <th>Nama Lengkap</th>
          <th>Kecamatan</th>
          <th>Gampong</th>
          <th>Desil</th>
          <th>Bantuan</th>
        </tr>
      </thead>
      <tbody>`;

    filteredData.forEach((p, idx) => {
      html += `
        <tr>
          <td>${idx + 1}</td>
          <td>${maskNIK && user.role !== 'admin' ? p.nik.slice(0, 4) + 'XXXX' + p.nik.slice(-4) : p.nik}</td>
          <td>${maskNIK && user.role !== 'admin' ? p.no_kk.slice(0, 4) + 'XXXX' + p.no_kk.slice(-4) : p.no_kk}</td>
          <td>${p.nama}</td>
          <td>${p.kecamatan_nama || '-'}</td>
          <td>${p.desa_nama || '-'}</td>
          <td>${p.desil}</td>
          <td>${p.jenis_bantuan}</td>
        </tr>`;
    });

    html += `</tbody></table>`;

    exportToWord(html, 'SI-BANSOS-Data.doc');
    
    setExportNotice({
      message: 'File Word berhasil diunduh.',
      type: 'excel'
    });
    setTimeout(() => setExportNotice(null), 5000);
  };

  const handleExportCSV = () => {
    if (filteredData.length === 0) {
      alert('Tidak ada data penerima yang sesuai filter untuk diekspor ke CSV.');
      return;
    }

    const headers = [
      'No',
      'NIK',
      'Nomor KK',
      'Nama Lengkap Penerima',
      'Jenis Kelamin',
      'Tempat Lahir',
      'Tanggal Lahir',
      'Nomor HP',
      'Kecamatan',
      'Gampong / Desa',
      'Alamat Lengkap',
      'Tingkat Desil',
      'Jenis Program Bantuan',
      'Status Penerima',
      'Status Verifikasi',
      'Penyandang Disabilitas',
      'Tahun Penerimaan',
      'Sumber Data',
      'Latitude',
      'Longitude',
      'Catatan Verifikasi'
    ];

    const escapeCsv = (val: any) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = filteredData.map((p, idx) => [
      idx + 1,
      maskNIK && user.role !== 'admin' ? formatNIK(p.nik) : `="${p.nik}"`,
      maskNIK && user.role !== 'admin' ? formatNIK(p.no_kk) : `="${p.no_kk}"`,
      p.nama,
      p.jenis_kelamin,
      p.tempat_lahir || '-',
      p.tanggal_lahir || '-',
      p.nomor_hp || '-',
      p.kecamatan_nama || '-',
      p.desa_nama || '-',
      p.alamat || '-',
      p.desil,
      p.jenis_bantuan,
      p.status_penerima,
      p.status_verifikasi || 'Disetujui',
      p.jenis_disabilitas || 'Tidak ada disabilitas',
      p.tahun_penerimaan,
      p.sumber_data || 'Dinas Sosial',
      p.latitude || '',
      p.longitude || '',
      p.catatan_verifikasi || '-'
    ].map(escapeCsv).join(','));

    // UTF-8 BOM (\uFEFF) for perfect character display in Microsoft Excel & Google Sheets
    const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const timestamp = new Date().toISOString().slice(0, 10);
    const filename = `Laporan-Penerima-Bansos-Bireuen-${timestamp}.csv`;
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setExportNotice({
      message: `Laporan CSV berhasil diunduh (${filteredData.length} data KPM). Berkas: ${filename}`,
      type: 'csv'
    });
    setTimeout(() => setExportNotice(null), 5000);
  };

  // 2. EXPORT TO EXCEL (.XLSX)
  const handleExportExcel = () => {
    if (filteredData.length === 0) {
      alert('Tidak ada data penerima yang sesuai filter untuk diekspor ke Excel.');
      return;
    }

    const exportRows = filteredData.map((p, idx) => ({
      No: idx + 1,
      NIK: maskNIK && user.role !== 'admin' ? formatNIK(p.nik) : p.nik,
      No_KK: maskNIK && user.role !== 'admin' ? formatNIK(p.no_kk) : p.no_kk,
      Nama_Lengkap: p.nama,
      Jenis_Kelamin: p.jenis_kelamin,
      Tempat_Lahir: p.tempat_lahir || '-',
      Tanggal_Lahir: p.tanggal_lahir || '-',
      Nomor_HP: p.nomor_hp || '-',
      Kecamatan: p.kecamatan_nama || '-',
      Gampong_Desa: p.desa_nama || '-',
      Alamat: p.alamat,
      Desil: p.desil,
      Jenis_Bantuan: p.jenis_bantuan,
      Status_Penerima: p.status_penerima,
      Status_Verifikasi: p.status_verifikasi || 'Disetujui',
      Disabilitas: p.jenis_disabilitas,
      Tahun: p.tahun_penerimaan,
      Sumber_Data: p.sumber_data || 'Dinas Sosial',
      Latitude: p.latitude || '',
      Longitude: p.longitude || '',
      Catatan_Verifikasi: p.catatan_verifikasi || ''
    }));

    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Penerima_Bansos');
    const timestamp = new Date().toISOString().slice(0, 10);
    const filename = `Laporan-Penerima-Bansos-Bireuen-${timestamp}.xlsx`;
    XLSX.writeFile(wb, filename);

    setExportNotice({
      message: `Laporan Excel (.xlsx) berhasil diunduh (${filteredData.length} data KPM). Berkas: ${filename}`,
      type: 'excel'
    });
    setTimeout(() => setExportNotice(null), 5000);
  };

// 3. EXPORT TO OFFICIAL PDF REPORT
  const handleExportPDF = () => {
    if (filteredData.length === 0) {
      alert('Tidak ada data penerima yang sesuai filter untuk diekspor ke PDF.');
      return;
    }
    
    setExportNotice({
      message: 'Sedang menyiapkan Dokumen PDF Resmi...',
      type: 'pdf'
    });
    
    const kecName = filter.kecamatan_id ? kecamatanList.find(k => k.id === filter.kecamatan_id)?.nama : 'Semua Kecamatan';
    const desaName = filter.desa_id ? desaList.find(d => d.id === filter.desa_id)?.nama : 'Semua Gampong';
    const desilText = filter.desil || 'Semua Desil';
    const bantuanText = filter.jenis_bantuan || 'Semua Bantuan';
    const disabilitasText = filter.disabilitas === 'SEMUA_DISABILITAS' ? 'Semua Disabilitas' : (filter.disabilitas || 'Semua Disabilitas');
    const metadataStr = `Kecamatan: ${kecName} | Gampong: ${desaName} | Kategori: ${desilText} | Disabilitas: ${disabilitasText} | Program: ${bantuanText} | Total: ${filteredData.length} KPM`;

    const rows = filteredData.map((p, idx) => [
      idx + 1,
      maskNIK && user.role !== 'admin' ? formatNIK(p.nik) : p.nik,
      maskNIK && user.role !== 'admin' ? formatNIK(p.no_kk) : p.no_kk,
      p.nama,
      p.kecamatan_nama || '-',
      p.desa_nama || '-',
      p.desil,
      p.jenis_bantuan,
      p.jenis_disabilitas === 'Tidak ada disabilitas' ? 'Non-Disabilitas' : p.jenis_disabilitas,
      p.status_penerima
    ]);

    const timestamp = new Date().toISOString().slice(0, 10);
    const filename = `Laporan-Penerima-Bansos-Bireuen-${timestamp}.pdf`;

    generateOfficialPDF({
      title: title || 'LAPORAN DATA PENERIMA BANTUAN SOSIAL',
      metadataStr,
      headers: [['No', 'NIK', 'No. KK', 'Nama Penerima', 'Kecamatan', 'Gampong / Desa', 'Desil', 'Bantuan', 'Disabilitas', 'Status']],
      rows,
      settings,
      filename,
      columnStyles: {
        0: { halign: 'center', cellWidth: 10 },
        1: { halign: 'center', cellWidth: 32, font: 'courier' },
        2: { halign: 'center', cellWidth: 32, font: 'courier' },
        3: { halign: 'left', fontStyle: 'bold', cellWidth: 42 },
        4: { halign: 'left', cellWidth: 28 },
        5: { halign: 'left', cellWidth: 32 },
        6: { halign: 'center', cellWidth: 16, fontStyle: 'bold' },
        7: { halign: 'left', cellWidth: 28 },
        8: { halign: 'left', cellWidth: 30 },
        9: { halign: 'center', cellWidth: 20 }
      }
    });
    
    setExportNotice({
      message: `Dokumen PDF Resmi berhasil diunduh (${filteredData.length} data KPM). Berkas: ${filename}`,
      type: 'pdf'
    });
    setTimeout(() => setExportNotice(null), 5000);
  };

  return (
    <>
      {/* SCREEN VIEW */}
      <div className="space-y-6 text-white print:hidden">
      
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900 p-6 rounded-3xl border border-slate-800 shadow-md dark:shadow-none">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-wide">{title}</h1>
          <p className="text-xs text-slate-400 mt-1">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setMaskNIK(!maskNIK)}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
            title="Toggle Penyamaran NIK"
            id="btn-toggle-mask-nik"
          >
            {maskNIK ? <EyeOff className="w-4 h-4 text-amber-400" /> : <Eye className="w-4 h-4 text-emerald-400" />}
            <span>{maskNIK ? 'NIK Tersamar' : 'NIK Lengkap'}</span>
          </button>

          <button
            onClick={onImportClick}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
            id="btn-import-excel"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Import Excel / Sheets</span>
          </button>

          {(user?.role === 'admin' || user?.role === 'petugas_kabupaten') && (
            <>
          {/* Download Data Dropdown */}
          <div
            className="relative inline-block text-left"
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                setDownloadDropdownOpen(false);
              }
            }}
          >
            <button
              onClick={() => setDownloadDropdownOpen(!downloadDropdownOpen)}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-teal-300 border border-teal-500/40 hover:border-teal-500 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm dark:shadow-none transition-all"
              title="Download Seluruh Data ke format CSV atau Excel"
              id="btn-download-data"
            >
              <Download className="w-4 h-4 text-teal-400" />
              <span>Download Data</span>
            </button>

            {downloadDropdownOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-xl shadow-lg z-50 overflow-hidden text-sm">
                <button
                  onClick={() => {
                    handleExportExcel();
                    setDownloadDropdownOpen(false);
                  }}
                  className="w-full text-left px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:bg-emerald-500/10 hover:text-emerald-700 dark:text-emerald-400 flex items-center gap-2 transition-colors font-medium"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
                  Format Excel (.xlsx)
                </button>
                <div className="h-px bg-slate-100"></div>
                <button
                  onClick={() => {
                    handleExportCSV();
                    setDownloadDropdownOpen(false);
                  }}
                  className="w-full text-left px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-teal-50 hover:text-teal-700 flex items-center gap-2 transition-colors font-medium"
                >
                  <FileText className="w-4 h-4 text-teal-500" />
                  Format CSV (.csv)
                </button>
              </div>
            )}
          </div>

          {/* Export PDF */}
          <button
            onClick={handleExportPDF}
            className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md dark:shadow-none transition-all"
            title="Download Dokumen PDF Resmi Lengkap dengan Kop Surat Dinas Sosial"
            id="btn-export-pdf"
          >
            <FileCheck2 className="w-4 h-4" />
            <span>Download PDF</span>
          </button>

          {/* Print / Cetak */}
          <button
            onClick={() => triggerPrint('.hidden.print\\:block', title || 'Laporan Data Penerima Bantuan Sosial')}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
            title="Cetak Laporan Tabel ke Format PDF"
            id="btn-print-report"
          >
            <Printer className="w-4 h-4 text-emerald-400" />
            <span>Cetak Laporan</span>
          </button>
            </>
          )}

          {/* Tambah Data */}
          <button
            onClick={onAddClick}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-lg transition-colors flex items-center gap-1.5"
            id="btn-add-penerima"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Data</span>
          </button>
        </div>
      </div>

      {/* Export Status Notification Banner */}
      {exportNotice && (
        <div className="bg-emerald-950/70 border border-emerald-500/60 p-4 rounded-2xl flex items-center justify-between gap-3 text-xs text-emerald-200 shadow-md dark:shadow-none">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-emerald-500/20 text-emerald-300 rounded-lg border border-emerald-500/40">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <span className="font-semibold">{exportNotice.message}</span>
          </div>
          <button 
            onClick={() => setExportNotice(null)}
            className="text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Comprehensive Multi-Filter Bar & Search */}
      <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-md dark:shadow-none space-y-4 text-xs">
        
        {/* Search Header with Mode Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-slate-800/80">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-emerald-400" />
            <span className="font-bold text-slate-200 text-xs">Pencarian Penerima Bansos</span>
            {filter.search && (
              <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 font-bold rounded-md text-[11px] border border-emerald-500/30">
                {filteredData.length} Hasil
              </span>
            )}
          </div>

          {/* Search Target Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <span className="text-[11px] text-slate-400 mr-1 hidden sm:inline">Cari Berdasarkan:</span>
            <button
              onClick={() => { setSearchTarget('all'); setCurrentPage(1); }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors flex items-center gap-1 ${
                searchTarget === 'all'
                  ? 'bg-emerald-600 text-white shadow-sm dark:shadow-none'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
              id="search-target-all"
            >
              <span>Semua</span>
            </button>

            <button
              onClick={() => { setSearchTarget('nama'); setCurrentPage(1); }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors flex items-center gap-1 ${
                searchTarget === 'nama'
                  ? 'bg-emerald-600 text-white shadow-sm dark:shadow-none'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
              id="search-target-nama"
            >
              <UserIcon className="w-3 h-3" />
              <span>Nama</span>
            </button>

            <button
              onClick={() => { setSearchTarget('nik'); setCurrentPage(1); }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors flex items-center gap-1 ${
                searchTarget === 'nik'
                  ? 'bg-emerald-600 text-white shadow-sm dark:shadow-none'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
              id="search-target-nik"
            >
              <CreditCard className="w-3 h-3" />
              <span>NIK (16 Digit)</span>
            </button>

            <button
              onClick={() => { setSearchTarget('no_kk'); setCurrentPage(1); }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors flex items-center gap-1 ${
                searchTarget === 'no_kk'
                  ? 'bg-emerald-600 text-white shadow-sm dark:shadow-none'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
              id="search-target-kk"
            >
              <Hash className="w-3 h-3" />
              <span>No. KK</span>
            </button>
          </div>
        </div>

        {/* Search Input Box */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4 text-slate-400" />
          </div>
          <input
            type="text"
            value={filter.search}
            onChange={e => {
              setFilter({ ...filter, search: e.target.value });
              setCurrentPage(1);
            }}
            className="w-full bg-slate-800/90 border border-slate-700 rounded-xl pl-10 pr-10 py-2.5 text-white placeholder:text-slate-500 dark:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-xs transition-all"
            placeholder={
              searchTarget === 'nama'
                ? "Ketik Nama Penerima Bansos (contoh: Fatimah, Iskandar, Aminah)..."
                : searchTarget === 'nik'
                ? "Ketik 16 Digit NIK Penerima (contoh: 111101...)..."
                : searchTarget === 'no_kk'
                ? "Ketik Nomor Kartu Keluarga (KK)..."
                : "Pencarian cepat berdasarkan Nama, 16 Digit NIK, Nomor KK, Desa, atau Kecamatan..."
            }
            id="input-search-penerima"
            autoComplete="off"
          />
          {filter.search && (
            <button
              onClick={() => {
                setFilter({ ...filter, search: '' });
                setCurrentPage(1);
              }}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-white transition-colors"
              title="Hapus Pencarian"
              id="btn-clear-search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Quick Disability Filter Bar (Filter Cepat Ragam Disabilitas Instan) */}
        <div className="bg-slate-800/80 p-3.5 rounded-2xl border border-slate-700/80 space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="p-1 bg-violet-500/20 text-violet-300 rounded-lg border border-violet-500/40 shrink-0">
                <Accessibility className="w-4 h-4" />
              </div>
              <span className="font-bold text-slate-200 text-xs flex items-center gap-1.5">
                Filter Cepat Ragam Disabilitas:
              </span>
              {filter.disabilitas && (
                <span className="px-2 py-0.5 bg-violet-500/20 text-violet-300 border border-violet-500/40 rounded-full text-[10px] font-extrabold flex items-center gap-1">
                  <span>Aktif: {
                    filter.disabilitas === 'SEMUA_DISABILITAS' 
                      ? 'Semua Disabilitas' 
                      : filter.disabilitas === 'Tidak ada disabilitas'
                      ? 'Non-Disabilitas'
                      : filter.disabilitas
                  }</span>
                  <button
                    onClick={() => { setFilter({ ...filter, disabilitas: '' }); setCurrentPage(1); }}
                    className="hover:text-white ml-0.5"
                    title="Reset Filter Disabilitas"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
            </div>

            <div className="text-[11px] text-slate-400 flex items-center gap-3">
              <span>
                Total Penyandang Disabilitas: <strong className="text-violet-400 font-mono font-bold">{disabilitasCounts.semua_disabilitas}</strong> dari <strong className="text-slate-200 font-mono font-bold">{disabilitasCounts.all}</strong> KPM
              </span>
            </div>
          </div>

          {/* Quick Disability Category Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-slate-700">
            
            {/* Pill: Semua Data */}
            <button
              onClick={() => { setFilter({ ...filter, disabilitas: '' }); setCurrentPage(1); }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                !filter.disabilitas
                  ? 'bg-emerald-600 text-white shadow-sm dark:shadow-none ring-2 ring-emerald-400/40'
                  : 'bg-slate-900/90 text-slate-300 hover:bg-slate-700 border border-slate-700'
              }`}
              id="filter-disabilitas-all"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Semua KPM</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                !filter.disabilitas ? 'bg-emerald-700 text-white' : 'bg-slate-800 text-slate-400'
              }`}>
                {disabilitasCounts.all}
              </span>
            </button>

            {/* Pill: Non-Disabilitas */}
            <button
              onClick={() => { setFilter({ ...filter, disabilitas: 'Tidak ada disabilitas' }); setCurrentPage(1); }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                filter.disabilitas === 'Tidak ada disabilitas'
                  ? 'bg-slate-200 text-slate-900 dark:text-white shadow-sm dark:shadow-none ring-2 ring-slate-400'
                  : 'bg-slate-900/90 text-slate-300 hover:bg-slate-700 border border-slate-700'
              }`}
              id="filter-disabilitas-non"
            >
              <Smile className="w-3.5 h-3.5 text-slate-400" />
              <span>Non-Disabilitas</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                filter.disabilitas === 'Tidak ada disabilitas' ? 'bg-slate-300 text-slate-900 dark:text-white' : 'bg-slate-800 text-slate-400'
              }`}>
                {disabilitasCounts.non}
              </span>
            </button>

            {/* Pill: Semua Ragam Disabilitas */}
            <button
              onClick={() => { setFilter({ ...filter, disabilitas: 'SEMUA_DISABILITAS' }); setCurrentPage(1); }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                filter.disabilitas === 'SEMUA_DISABILITAS'
                  ? 'bg-violet-600 text-white shadow-sm dark:shadow-none ring-2 ring-violet-400/50'
                  : 'bg-violet-950/40 text-violet-300 hover:bg-violet-900/50 border border-violet-800/60'
              }`}
              id="filter-disabilitas-semua-ragam"
            >
              <Accessibility className="w-3.5 h-3.5 text-violet-400" />
              <span>Semua Disabilitas</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-extrabold ${
                filter.disabilitas === 'SEMUA_DISABILITAS' ? 'bg-violet-700 text-white' : 'bg-violet-900/60 text-violet-200'
              }`}>
                {disabilitasCounts.semua_disabilitas}
              </span>
            </button>

            {/* Pill: Disabilitas Fisik */}
            <button
              onClick={() => { setFilter({ ...filter, disabilitas: 'Disabilitas fisik' }); setCurrentPage(1); }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 flex items-center gap-1.5 ${
                filter.disabilitas === 'Disabilitas fisik'
                  ? 'bg-blue-600 text-white shadow-sm dark:shadow-none ring-2 ring-blue-400/50'
                  : 'bg-slate-900/90 text-slate-300 hover:bg-slate-700 border border-slate-700'
              }`}
              id="filter-disabilitas-fisik"
            >
              <span>Fisik</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                filter.disabilitas === 'Disabilitas fisik' ? 'bg-blue-700 text-white' : 'bg-slate-800 text-slate-400'
              }`}>
                {disabilitasCounts.fisik}
              </span>
            </button>

            {/* Pill: Sensorik Penglihatan */}
            <button
              onClick={() => { setFilter({ ...filter, disabilitas: 'Disabilitas sensorik penglihatan' }); setCurrentPage(1); }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 flex items-center gap-1.5 ${
                filter.disabilitas === 'Disabilitas sensorik penglihatan'
                  ? 'bg-amber-600 text-white shadow-sm dark:shadow-none ring-2 ring-amber-400/50'
                  : 'bg-slate-900/90 text-slate-300 hover:bg-slate-700 border border-slate-700'
              }`}
              id="filter-disabilitas-penglihatan"
            >
              <Eye className="w-3.5 h-3.5 text-amber-400" />
              <span>Penglihatan</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                filter.disabilitas === 'Disabilitas sensorik penglihatan' ? 'bg-amber-700 text-white' : 'bg-slate-800 text-slate-400'
              }`}>
                {disabilitasCounts.penglihatan}
              </span>
            </button>

            {/* Pill: Sensorik Pendengaran */}
            <button
              onClick={() => { setFilter({ ...filter, disabilitas: 'Disabilitas sensorik pendengaran' }); setCurrentPage(1); }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 flex items-center gap-1.5 ${
                filter.disabilitas === 'Disabilitas sensorik pendengaran'
                  ? 'bg-teal-600 text-white shadow-sm dark:shadow-none ring-2 ring-teal-400/50'
                  : 'bg-slate-900/90 text-slate-300 hover:bg-slate-700 border border-slate-700'
              }`}
              id="filter-disabilitas-pendengaran"
            >
              <Ear className="w-3.5 h-3.5 text-teal-400" />
              <span>Pendengaran</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                filter.disabilitas === 'Disabilitas sensorik pendengaran' ? 'bg-teal-700 text-white' : 'bg-slate-800 text-slate-400'
              }`}>
                {disabilitasCounts.pendengaran}
              </span>
            </button>

            {/* Pill: Sensorik Wicara */}
            <button
              onClick={() => { setFilter({ ...filter, disabilitas: 'Disabilitas sensorik wicara' }); setCurrentPage(1); }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 flex items-center gap-1.5 ${
                filter.disabilitas === 'Disabilitas sensorik wicara'
                  ? 'bg-cyan-600 text-white shadow-sm dark:shadow-none ring-2 ring-cyan-400/50'
                  : 'bg-slate-900/90 text-slate-300 hover:bg-slate-700 border border-slate-700'
              }`}
              id="filter-disabilitas-wicara"
            >
              <span>Wicara</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                filter.disabilitas === 'Disabilitas sensorik wicara' ? 'bg-cyan-700 text-white' : 'bg-slate-800 text-slate-400'
              }`}>
                {disabilitasCounts.wicara}
              </span>
            </button>

            {/* Pill: Intelektual */}
            <button
              onClick={() => { setFilter({ ...filter, disabilitas: 'Disabilitas intelektual' }); setCurrentPage(1); }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 flex items-center gap-1.5 ${
                filter.disabilitas === 'Disabilitas intelektual'
                  ? 'bg-pink-600 text-white shadow-sm dark:shadow-none ring-2 ring-pink-400/50'
                  : 'bg-slate-900/90 text-slate-300 hover:bg-slate-700 border border-slate-700'
              }`}
              id="filter-disabilitas-intelektual"
            >
              <Brain className="w-3.5 h-3.5 text-pink-400" />
              <span>Intelektual</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                filter.disabilitas === 'Disabilitas intelektual' ? 'bg-pink-700 text-white' : 'bg-slate-800 text-slate-400'
              }`}>
                {disabilitasCounts.intelektual}
              </span>
            </button>

            {/* Pill: Mental */}
            <button
              onClick={() => { setFilter({ ...filter, disabilitas: 'Disabilitas mental' }); setCurrentPage(1); }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 flex items-center gap-1.5 ${
                filter.disabilitas === 'Disabilitas mental'
                  ? 'bg-indigo-600 text-white shadow-sm dark:shadow-none ring-2 ring-indigo-400/50'
                  : 'bg-slate-900/90 text-slate-300 hover:bg-slate-700 border border-slate-700'
              }`}
              id="filter-disabilitas-mental"
            >
              <Activity className="w-3.5 h-3.5 text-indigo-400" />
              <span>Mental</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                filter.disabilitas === 'Disabilitas mental' ? 'bg-indigo-700 text-white' : 'bg-slate-800 text-slate-400'
              }`}>
                {disabilitasCounts.mental}
              </span>
            </button>

            {/* Pill: Disabilitas Ganda */}
            <button
              onClick={() => { setFilter({ ...filter, disabilitas: 'Disabilitas ganda' }); setCurrentPage(1); }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 flex items-center gap-1.5 ${
                filter.disabilitas === 'Disabilitas ganda'
                  ? 'bg-purple-600 text-white shadow-sm dark:shadow-none ring-2 ring-purple-400/50'
                  : 'bg-slate-900/90 text-slate-300 hover:bg-slate-700 border border-slate-700'
              }`}
              id="filter-disabilitas-ganda"
            >
              <HeartHandshake className="w-3.5 h-3.5 text-purple-400" />
              <span>Ganda / Komposit</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                filter.disabilitas === 'Disabilitas ganda' ? 'bg-purple-700 text-white' : 'bg-slate-800 text-slate-400'
              }`}>
                {disabilitasCounts.ganda}
              </span>
            </button>

          </div>
        </div>

        {/* Dropdown Filters */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 pt-1">
          
          {!isDesa && (
            <div>
              <label className="block text-[11px] text-slate-400 font-medium mb-1">Kecamatan</label>
              <select
                value={filter.kecamatan_id}
                onChange={e => {
                  setFilter({ ...filter, kecamatan_id: e.target.value, desa_id: '' });
                  setCurrentPage(1);
                }}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-2 text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="">Semua Kecamatan</option>
                {kecamatanList.map(k => (
                  <option key={k.id} value={k.id}>{k.nama}</option>
                ))}
              </select>
            </div>
          )}

          {!isDesa && (
            <div>
              <label className="block text-[11px] text-slate-400 font-medium mb-1">Desa/Gampong</label>
              <select
                value={filter.desa_id}
                onChange={e => {
                  setFilter({ ...filter, desa_id: e.target.value });
                  setCurrentPage(1);
                }}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-2 text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="">Semua Desa</option>
                {filteredDesaList.map(d => (
                  <option key={d.id} value={d.id}>{d.nama}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-[11px] text-slate-400 font-medium mb-1">Kategori Desil</label>
            <select
              value={filter.desil}
              onChange={e => {
                setFilter({ ...filter, desil: e.target.value });
                setCurrentPage(1);
              }}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-2 text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="">Semua Desil</option>
              {Array.from({ length: 10 }).map((_, i) => (
                <option key={i} value={`Desil ${i + 1}`}>Desil {i + 1}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 font-medium mb-1">Disabilitas</label>
            <select
              value={filter.disabilitas}
              onChange={e => {
                setFilter({ ...filter, disabilitas: e.target.value });
                setCurrentPage(1);
              }}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-2 text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="">Semua Disabilitas</option>
              <option value="SEMUA_DISABILITAS">Semua Penyandang Disabilitas</option>
              <option value="Tidak ada disabilitas">Tidak ada disabilitas</option>
              <option value="Disabilitas fisik">Disabilitas fisik</option>
              <option value="Disabilitas sensorik penglihatan">Disabilitas penglihatan</option>
              <option value="Disabilitas sensorik pendengaran">Disabilitas pendengaran</option>
              <option value="Disabilitas sensorik wicara">Disabilitas wicara</option>
              <option value="Disabilitas intelektual">Disabilitas intelektual</option>
              <option value="Disabilitas mental">Disabilitas mental</option>
              <option value="Disabilitas ganda">Disabilitas ganda</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 font-medium mb-1">Jenis Bantuan</label>
            <select
              value={filter.jenis_bantuan}
              onChange={e => {
                setFilter({ ...filter, jenis_bantuan: e.target.value });
                setCurrentPage(1);
              }}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-2 text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="">Semua Bantuan</option>
              <option value="PKH (Program Keluarga Harapan)">PKH</option>
              <option value="BPNT (Bantuan Pangan Non Tunai)">BPNT</option>
              <option value="BLT Desa / Gampong">BLT Desa</option>
              <option value="Bansos Disabilitas">Bansos Disabilitas</option>
              <option value="RTLH (Rumah Tidak Layak Huni)">RTLH</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 font-medium mb-1">Reset Filter</label>
            <button
              onClick={() => {
                setFilter({
                  search: '',
                  kecamatan_id: '',
                  desa_id: '',
                  desil: '',
                  disabilitas: '',
                  jenis_bantuan: '',
                  status_penerima: '',
                  tahun: ''
                });
                setCurrentPage(1);
              }}
              className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold flex items-center justify-center gap-1 border border-slate-700"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>

        </div>

      </div>

      {/* KECAMATAN VERIFICATION SUMMARY STATS CARD */}
      <div className="bg-slate-900 p-4 sm:p-5 rounded-3xl border border-slate-800 shadow-xl space-y-4" id="card-ringkasan-verifikasi-kecamatan">
        
        {/* Card Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3.5 border-b border-slate-800/80">
          <div className="flex items-start sm:items-center gap-3">
            <div className={`p-2.5 rounded-2xl border shrink-0 ${
              kecamatanSummary.isFiltered 
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' 
                : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30'
            }`}>
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                  Ringkasan Verifikasi Wilayah:
                  <span className="text-emerald-400 underline decoration-emerald-500/50 decoration-2 underline-offset-4">
                    {kecamatanSummary.namaKecamatan}
                  </span>
                </h3>
                {kecamatanSummary.isFiltered ? (
                  <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-full text-[10px] font-extrabold flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    Kecamatan Terfilter
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 bg-slate-800 text-slate-300 border border-slate-700 rounded-full text-[10px] font-semibold">
                    Akumulasi Seluruh Kabupaten
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Jumlah total penerima dan rincian persentase status verifikasi usulan bansos untuk kecamatan terpilih.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs self-start md:self-auto bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-700">
            <span className="text-slate-400">Total KPM Wilayah:</span>
            <span className="text-white font-mono font-black text-sm">
              {kecamatanSummary.total} KPM
            </span>
          </div>
        </div>

        {/* 4 Status Metric Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          
          {/* 1. Disetujui */}
          <div className="bg-emerald-950/30 p-3.5 rounded-2xl border border-emerald-800/40 flex flex-col justify-between">
            <div className="flex items-center justify-between text-emerald-400 text-xs font-bold">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Disetujui (Valid)
              </span>
              <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full text-[11px] font-mono font-bold">
                {kecamatanSummary.pctDisetujui}%
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline justify-between">
              <span className="text-2xl font-black text-white font-mono">
                {kecamatanSummary.disetujui}
              </span>
              <span className="text-[11px] text-emerald-300/80 font-medium">KPM Siap Salur</span>
            </div>
            <div className="w-full bg-emerald-950 rounded-full h-1.5 mt-2.5 overflow-hidden border border-emerald-900/60">
              <div 
                className="bg-emerald-500 h-full rounded-full transition-all duration-500" 
                style={{ width: `${kecamatanSummary.pctDisetujui}%` }}
              />
            </div>
          </div>

          {/* 2. Menunggu Verifikasi */}
          <div className="bg-amber-950/30 p-3.5 rounded-2xl border border-amber-800/40 flex flex-col justify-between">
            <div className="flex items-center justify-between text-amber-400 text-xs font-bold">
              <span className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-400" />
                Menunggu ACC
              </span>
              <span className="px-2 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-full text-[11px] font-mono font-bold">
                {kecamatanSummary.pctMenunggu}%
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline justify-between">
              <span className="text-2xl font-black text-white font-mono">
                {kecamatanSummary.menunggu}
              </span>
              <span className="text-[11px] text-amber-300/80 font-medium">Antrean Verifikasi</span>
            </div>
            <div className="w-full bg-amber-950 rounded-full h-1.5 mt-2.5 overflow-hidden border border-amber-900/60">
              <div 
                className="bg-amber-500 h-full rounded-full transition-all duration-500" 
                style={{ width: `${kecamatanSummary.pctMenunggu}%` }}
              />
            </div>
          </div>

          {/* 3. Perlu Perbaikan */}
          <div className="bg-sky-950/30 p-3.5 rounded-2xl border border-sky-800/40 flex flex-col justify-between">
            <div className="flex items-center justify-between text-sky-400 text-xs font-bold">
              <span className="flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-sky-400" />
                Perlu Perbaikan
              </span>
              <span className="px-2 py-0.5 bg-sky-500/20 text-sky-300 border border-sky-500/30 rounded-full text-[11px] font-mono font-bold">
                {kecamatanSummary.pctPerbaikan}%
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline justify-between">
              <span className="text-2xl font-black text-white font-mono">
                {kecamatanSummary.perbaikan}
              </span>
              <span className="text-[11px] text-sky-300/80 font-medium">Revisi Operator</span>
            </div>
            <div className="w-full bg-sky-950 rounded-full h-1.5 mt-2.5 overflow-hidden border border-sky-900/60">
              <div 
                className="bg-sky-500 h-full rounded-full transition-all duration-500" 
                style={{ width: `${kecamatanSummary.pctPerbaikan}%` }}
              />
            </div>
          </div>

          {/* 4. Ditolak */}
          <div className="bg-rose-950/30 p-3.5 rounded-2xl border border-rose-800/40 flex flex-col justify-between">
            <div className="flex items-center justify-between text-rose-400 text-xs font-bold">
              <span className="flex items-center gap-1.5">
                <XCircle className="w-4 h-4 text-rose-400" />
                Ditolak
              </span>
              <span className="px-2 py-0.5 bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-full text-[11px] font-mono font-bold">
                {kecamatanSummary.pctDitolak}%
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline justify-between">
              <span className="text-2xl font-black text-white font-mono">
                {kecamatanSummary.ditolak}
              </span>
              <span className="text-[11px] text-rose-300/80 font-medium">Tidak Lolos</span>
            </div>
            <div className="w-full bg-rose-950 rounded-full h-1.5 mt-2.5 overflow-hidden border border-rose-900/60">
              <div 
                className="bg-rose-500 h-full rounded-full transition-all duration-500" 
                style={{ width: `${kecamatanSummary.pctDitolak}%` }}
              />
            </div>
          </div>

        </div>

        {/* Combined Proportion Bar */}
        {kecamatanSummary.total > 0 && (
          <div className="pt-2 border-t border-slate-800/60">
            <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5">
              <span className="flex items-center gap-1">
                <BarChart3 className="w-3.5 h-3.5 text-slate-400" />
                Komposisi Kelulusan Verifikasi:
              </span>
              <span className="font-semibold text-emerald-400">
                Tingkat Kelulusan: {kecamatanSummary.pctDisetujui}% ({kecamatanSummary.disetujui} dari {kecamatanSummary.total} KPM)
              </span>
            </div>
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden flex border border-slate-700">
              <div style={{ width: `${kecamatanSummary.pctDisetujui}%` }} className="bg-emerald-500" title={`Disetujui: ${kecamatanSummary.pctDisetujui}%`} />
              <div style={{ width: `${kecamatanSummary.pctMenunggu}%` }} className="bg-amber-500" title={`Menunggu: ${kecamatanSummary.pctMenunggu}%`} />
              <div style={{ width: `${kecamatanSummary.pctPerbaikan}%` }} className="bg-sky-500" title={`Perlu Perbaikan: ${kecamatanSummary.pctPerbaikan}%`} />
              <div style={{ width: `${kecamatanSummary.pctDitolak}%` }} className="bg-rose-500" title={`Ditolak: ${kecamatanSummary.pctDitolak}%`} />
            </div>
          </div>
        )}
      </div>

      {/* Main Data Table */}
      <div className="bg-slate-900 rounded-3xl border border-slate-800 shadow-xl overflow-hidden">
        
        <div className="p-4 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>Menampilkan <strong>{paginatedData.length}</strong> dari <strong>{filteredData.length}</strong> data terfilter</span>
          <span>Halaman {currentPage} dari {totalPages}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-800/80 text-slate-200 uppercase tracking-wider font-semibold border-b border-slate-700">
              <tr>
                <th className="py-3.5 px-4 text-center">No</th>
                <th className="py-3.5 px-4">Nama Penerima / NIK</th>
                <th className="py-3.5 px-4">Kecamatan & Desa</th>
                <th className="py-3.5 px-4 text-center">Desil</th>
                <th className="py-3.5 px-4">Jenis Bantuan</th>
                <th className="py-3.5 px-4">Verifikasi Desa</th>
                <th className="py-3.5 px-4">Disabilitas</th>
                <th className="py-3.5 px-4 text-center">Koordinat</th>
                <th className="py-3.5 px-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {paginatedData.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-14 px-4 text-slate-400">
                    <div className="max-w-md mx-auto flex flex-col items-center justify-center space-y-3">
                      <div className="p-3.5 bg-slate-800 text-slate-400 rounded-2xl border border-slate-700">
                        <AlertCircle className="w-8 h-8 text-amber-400" />
                      </div>
                      <div className="text-center">
                        <h4 className="text-sm font-bold text-slate-200">
                          {filter.search 
                            ? `Tidak ada data yang cocok dengan pencarian "${filter.search}"`
                            : 'Tidak ada data penerima bantuan sosial'}
                        </h4>
                        <p className="text-xs text-slate-400 mt-1">
                          {filter.search
                            ? 'Silakan periksa ejaan Nama atau pastikan 16 digit NIK sudah benar.'
                            : 'Coba ubah atau reset filter untuk melihat data lainnya.'}
                        </p>
                      </div>
                      {filter.search && (
                        <button
                          onClick={() => {
                            setFilter({ ...filter, search: '' });
                            setCurrentPage(1);
                          }}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-md dark:shadow-none transition-colors flex items-center gap-1.5"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Hapus Pencarian & Tampilkan Semua</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedData.map((item, index) => (
                  <tr key={item.id} className="hover:bg-slate-800/50 transition-colors">
                    
                    <td className="py-3.5 px-4 text-center font-medium text-slate-400">
                      {(currentPage - 1) * itemsPerPage + index + 1}
                    </td>

                    <td className="py-3.5 px-4">
                      <p className="font-bold text-white text-sm">
                        {renderHighlightedText(item.nama, filter.search)}
                      </p>
                      <p className="text-[11px] font-mono text-slate-400">
                        NIK: {renderHighlightedText(formatNIK(item.nik), filter.search)}
                      </p>
                    </td>

                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-200">
                        {renderHighlightedText(item.desa_nama || '-', filter.search)}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {renderHighlightedText(item.kecamatan_nama || '-', filter.search)}
                      </p>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <span className="bg-emerald-500/20 text-emerald-300 font-bold px-2.5 py-1 rounded-lg border border-emerald-500/30">
                        {item.desil}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-white">{item.jenis_bantuan}</p>
                      <span className="text-[10px] text-slate-400">{item.status_penerima} ({item.tahun_penerimaan})</span>
                    </td>

                    <td className="py-3.5 px-4">
                      {(!item.status_verifikasi || item.status_verifikasi === 'Disetujui') && (
                        <span className="px-2 py-0.5 bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 rounded text-[10px] font-bold">
                          Disetujui
                        </span>
                      )}
                      {item.status_verifikasi === 'Menunggu Verifikasi' && (
                        <span className="px-2 py-0.5 bg-amber-500/15 text-amber-300 border border-amber-500/30 rounded text-[10px] font-bold">
                          Menunggu
                        </span>
                      )}
                      {item.status_verifikasi === 'Perlu Perbaikan' && (
                        <span className="px-2 py-0.5 bg-sky-500/15 text-sky-300 border border-sky-500/30 rounded text-[10px] font-bold">
                          Revisi
                        </span>
                      )}
                      {item.status_verifikasi === 'Ditolak' && (
                        <span className="px-2 py-0.5 bg-rose-500/15 text-rose-300 border border-rose-500/30 rounded text-[10px] font-bold">
                          Ditolak
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className={`inline-block px-2 py-0.5 rounded text-[11px] ${
                        item.jenis_disabilitas === 'Tidak ada disabilitas'
                          ? 'text-slate-400'
                          : 'bg-purple-500/20 text-purple-300 font-semibold border border-purple-500/30'
                      }`}>
                        {item.jenis_disabilitas}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      {item.latitude && item.longitude ? (
                        <span className="text-[11px] text-emerald-400 font-mono flex items-center justify-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          Ada GPS
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 italic">Belum Set</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center space-x-1.5">
                        <button
                          onClick={() => onDetailClick(item)}
                          className="p-1.5 bg-slate-800 hover:bg-slate-700 text-sky-400 rounded-lg transition-colors"
                          title="Lihat Detail"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => onEditClick(item)}
                          className="p-1.5 bg-slate-800 hover:bg-slate-700 text-amber-400 rounded-lg transition-colors"
                          title="Edit Data"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => onDeleteClick(item)}
                          className="p-1.5 bg-slate-800 hover:bg-slate-700 text-rose-400 rounded-lg transition-colors"
                          title="Hapus Data"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>

                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="p-4 border-t border-slate-800 flex items-center justify-between text-xs">
          <button
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg disabled:opacity-40 transition-colors flex items-center gap-1"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Sebelumnya</span>
          </button>

          <span className="text-slate-400">
            Halaman <strong className="text-white">{currentPage}</strong> dari <strong className="text-white">{totalPages}</strong>
          </span>

          <button
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg disabled:opacity-40 transition-colors flex items-center gap-1"
          >
            <span>Selanjutnya</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

      </div>
      </div>

      {/* PRINT-ONLY OFFICIAL REPORT VIEW WITH KOP SURAT */}
      <div className="hidden print:block bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl text-slate-900 dark:text-white p-4">
        <PrintHeaderFooter
          title={title || "LAPORAN DATA PENERIMA BANTUAN SOSIAL"}
          subtitle={subtitle || "Dinas Sosial Kabupaten Bireuen"}
          settings={settings}
        >
          <table className="w-full text-xs border-collapse border border-slate-900 mt-4">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-900 font-bold text-center">
                <th className="border border-slate-900 p-2 w-10">NO</th>
                <th className="border border-slate-900 p-2">NIK</th>
                <th className="border border-slate-900 p-2">NO. KK</th>
                <th className="border border-slate-900 p-2">NAMA PENERIMA</th>
                <th className="border border-slate-900 p-2">KECAMATAN</th>
                <th className="border border-slate-900 p-2">GAMPONG / DESA</th>
                <th className="border border-slate-900 p-2">DESIL</th>
                <th className="border border-slate-900 p-2">JENIS BANTUAN</th>
                <th className="border border-slate-900 p-2">STATUS</th>
              </tr>
            </thead>
            <tbody>
              {filteredData.map((item, index) => (
                <tr key={item.id || index} className="border-b border-slate-900">
                  <td className="border border-slate-900 p-2 text-center">{index + 1}</td>
                  <td className="border border-slate-900 p-2 font-mono text-center">{!maskNIK ? item.nik : item.nik.slice(0, 6) + '**********'}</td>
                  <td className="border border-slate-900 p-2 font-mono text-center">{!maskNIK ? item.no_kk : item.no_kk.slice(0, 6) + '**********'}</td>
                  <td className="border border-slate-900 p-2 font-semibold">{item.nama}</td>
                  <td className="border border-slate-900 p-2">{item.kecamatan_nama || '-'}</td>
                  <td className="border border-slate-900 p-2">{item.desa_nama || '-'}</td>
                  <td className="border border-slate-900 p-2 text-center font-bold">{item.desil}</td>
                  <td className="border border-slate-900 p-2">{item.jenis_bantuan}</td>
                  <td className="border border-slate-900 p-2 text-center">{item.status_penerima}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </PrintHeaderFooter>
      </div>
    </>
  );
};
