import React, { useState, useEffect, useRef } from 'react';
import { 
  PenerimaBansos, 
  Kecamatan, 
  Desa, 
  PengaturanSistem, 
  LogAktivitas, 
  User 
} from '../types';
import { api } from '../lib/api';
import * as XLSX from 'xlsx';
import { 
  HardDrive, 
  Download, 
  Upload, 
  RefreshCw, 
  ShieldCheck, 
  AlertTriangle, 
  FileText, 
  FileSpreadsheet, 
  Database, 
  CheckCircle2, 
  Clock, 
  Calendar, 
  Trash2, 
  Layers, 
  RotateCcw, 
  FileJson, 
  Eye, 
  HelpCircle,
  Sparkles,
  Info
} from 'lucide-react';

interface BackupRestorePageProps {
  currentUser: User;
  penerimaList: PenerimaBansos[];
  kecamatanList: Kecamatan[];
  desaList: Desa[];
  settings: PengaturanSistem;
  logs: LogAktivitas[];
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  onRefreshData: () => Promise<void>;
}

export const BackupRestorePage: React.FC<BackupRestorePageProps> = ({
  currentUser,
  penerimaList,
  kecamatanList,
  desaList,
  settings,
  logs,
  showToast,
  onRefreshData
}) => {
  const [activeTab, setActiveTab] = useState<'backup' | 'restore' | 'snapshots' | 'maintenance'>('backup');
  const [loading, setLoading] = useState(false);
  
  // Database stats from server
  const [dbStats, setDbStats] = useState<{
    totalPenerima: number;
    totalUsers: number;
    totalKecamatan: number;
    totalDesa: number;
    totalLogs: number;
    dbSizeBytes: number;
    dbSizeFormatted: string;
    lastModified: string | null;
    systemVersion: string;
  } | null>(null);

  // Snapshot states
  const [snapshots, setSnapshots] = useState<any[]>([]);
  const [snapshotNote, setSnapshotNote] = useState('');
  const [creatingSnapshot, setCreatingSnapshot] = useState(false);

  // Restore states
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewData, setPreviewData] = useState<{
    app?: string;
    version?: string;
    exported_at?: string;
    exported_by?: string;
    counts?: {
      penerima?: number;
      users?: number;
      kecamatan?: number;
      desa?: number;
      logs?: number;
    };
    rawJson?: any;
    isValid: boolean;
    errorMsg?: string;
  } | null>(null);
  const [restoreMode, setRestoreMode] = useState<'replace' | 'merge'>('replace');
  const [restoreConfirmText, setRestoreConfirmText] = useState('');
  const [isRestoring, setIsRestoring] = useState(false);

  // Reset database state
  const [resetConfirmText, setResetConfirmText] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  // Load stats and snapshots on mount
  useEffect(() => {
    loadStatsAndSnapshots();
  }, []);

  const loadStatsAndSnapshots = async () => {
    try {
      const [statsRes, snapsRes] = await Promise.allSettled([
        api.getDatabaseStats(),
        api.getSnapshots()
      ]);

      if (statsRes.status === 'fulfilled' && statsRes.value.success) {
        setDbStats(statsRes.value.stats);
      }
      if (snapsRes.status === 'fulfilled' && snapsRes.value.success) {
        setSnapshots(snapsRes.value.snapshots);
      }
    } catch (err) {
      console.error('Error fetching backup info:', err);
    }
  };

  // 1. BACKUP HANDLERS
  const handleDownloadJsonBackup = async () => {
    try {
      setLoading(true);
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const filename = `SI-BANSOS-BIREUEN-BACKUP-${timestamp}.json`;

      // Fetch fresh database from backend
      const data = await api.getBackupData();
      
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showToast(`Backup database JSON (${filename}) berhasil diunduh!`, 'success');
      loadStatsAndSnapshots();
    } catch (err: any) {
      showToast(err.message || 'Gagal mengunduh backup database', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadExcelDump = () => {
    try {
      setLoading(true);
      const wb = XLSX.utils.book_new();

      // Sheet 1: Penerima Bansos
      const penerimaSheetData = penerimaList.map((p, idx) => ({
        No: idx + 1,
        NIK: p.nik,
        No_KK: p.no_kk,
        Nama: p.nama,
        Jenis_Kelamin: p.jenis_kelamin,
        Tempat_Lahir: p.tempat_lahir,
        Tanggal_Lahir: p.tanggal_lahir,
        Nomor_HP: p.nomor_hp,
        Kecamatan: p.kecamatan_nama || '',
        Gampong_Desa: p.desa_nama || '',
        Alamat: p.alamat,
        Desil: p.desil,
        Jenis_Bantuan: p.jenis_bantuan,
        Status_Penerima: p.status_penerima,
        Status_Verifikasi: p.status_verifikasi || 'Disetujui',
        Disabilitas: p.jenis_disabilitas,
        Tahun: p.tahun_penerimaan,
        Sumber_Data: p.sumber_data,
        Latitude: p.latitude || '',
        Longitude: p.longitude || '',
        Catatan_Verifikasi: p.catatan_verifikasi || ''
      }));
      const wsPenerima = XLSX.utils.json_to_sheet(penerimaSheetData);
      XLSX.utils.book_append_sheet(wb, wsPenerima, 'Data_Penerima_KPM');

      // Sheet 2: Kecamatan
      const kecSheetData = kecamatanList.map((k, idx) => ({
        No: idx + 1,
        ID: k.id,
        Kode_Wilayah: k.kode,
        Nama_Kecamatan: k.nama,
        Status: k.status
      }));
      const wsKec = XLSX.utils.json_to_sheet(kecSheetData);
      XLSX.utils.book_append_sheet(wb, wsKec, 'Master_Kecamatan');

      // Sheet 3: Desa / Gampong
      const desaSheetData = desaList.map((d, idx) => ({
        No: idx + 1,
        ID: d.id,
        Kecamatan_ID: d.kecamatan_id,
        Kode_Gampong: d.kode,
        Nama_Gampong: d.nama,
        Status: d.status
      }));
      const wsDesa = XLSX.utils.json_to_sheet(desaSheetData);
      XLSX.utils.book_append_sheet(wb, wsDesa, 'Master_Gampong');

      // Sheet 4: Ringkasan Instansi
      const infoSheetData = [
        { Parameter: 'Nama Sistem', Nilai: 'SI-BANSOS Kabupaten Bireuen' },
        { Parameter: 'Instansi', Nilai: settings.nama_instansi },
        { Parameter: 'Sub Instansi', Nilai: settings.sub_instansi },
        { Parameter: 'Kepala Dinas', Nilai: `${settings.nama_kepala_dinas} (${settings.nip_kepala_dinas})` },
        { Parameter: 'Waktu Backup Excel', Nilai: new Date().toLocaleString('id-ID') },
        { Parameter: 'Petugas Ekspor', Nilai: currentUser.name },
        { Parameter: 'Total Penerima', Nilai: penerimaList.length },
        { Parameter: 'Total Kecamatan', Nilai: kecamatanList.length },
        { Parameter: 'Total Gampong', Nilai: desaList.length }
      ];
      const wsInfo = XLSX.utils.json_to_sheet(infoSheetData);
      XLSX.utils.book_append_sheet(wb, wsInfo, 'Informasi_Sistem');

      const timestamp = new Date().toISOString().slice(0, 10);
      XLSX.writeFile(wb, `SI-BANSOS-BIREUEN-EXCEL-DUMP-${timestamp}.xlsx`);
      showToast('Dump Arsip Excel (.xlsx) berhasil diunduh!', 'success');
    } catch (err: any) {
      showToast(err.message || 'Gagal export data Excel', 'error');
    } finally {
      setLoading(false);
    }
  };

  // 2. RESTORE FILE PARSER & PREVIEW
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    const reader = new FileReader();

    reader.onload = (event) => {
      try {
        const content = JSON.parse(event.target?.result as string);
        
        let pCount = 0;
        let uCount = 0;
        let kCount = 0;
        let dCount = 0;
        let lCount = 0;

        if (content.data) {
          pCount = Array.isArray(content.data.penerima) ? content.data.penerima.length : 0;
          uCount = Array.isArray(content.data.users) ? content.data.users.length : 0;
          kCount = Array.isArray(content.data.kecamatan) ? content.data.kecamatan.length : 0;
          dCount = Array.isArray(content.data.desa) ? content.data.desa.length : 0;
          lCount = Array.isArray(content.data.logs) ? content.data.logs.length : 0;
        } else {
          pCount = Array.isArray(content.penerima) ? content.penerima.length : Array.isArray(content.penerimaList) ? content.penerimaList.length : 0;
          uCount = Array.isArray(content.users) ? content.users.length : 0;
          kCount = Array.isArray(content.kecamatan) ? content.kecamatan.length : 0;
          dCount = Array.isArray(content.desa) ? content.desa.length : 0;
          lCount = Array.isArray(content.logs) ? content.logs.length : 0;
        }

        const isValid = pCount > 0 || uCount > 0 || dCount > 0;

        setPreviewData({
          app: content.app || 'SI-BANSOS Backup Data',
          version: content.version || '2.6',
          exported_at: content.exported_at || new Date().toISOString(),
          exported_by: content.exported_by || 'Administrator',
          counts: {
            penerima: pCount,
            users: uCount,
            kecamatan: kCount,
            desa: dCount,
            logs: lCount
          },
          rawJson: content,
          isValid: isValid,
          errorMsg: isValid ? undefined : 'File JSON tidak memuat struktur tabel data bansos yang dikenali.'
        });

      } catch (err: any) {
        setPreviewData({
          isValid: false,
          errorMsg: 'Format file tidak valid (Gagal parsing JSON: ' + err.message + ')'
        });
      }
    };

    reader.readAsText(file);
  };

  const handleExecuteRestore = async () => {
    if (!previewData || !previewData.isValid || !previewData.rawJson) {
      showToast('Pilih file backup JSON yang valid terlebih dahulu.', 'error');
      return;
    }

    try {
      setIsRestoring(true);
      const res = await api.restoreDB(previewData.rawJson, 'replace');
      showToast(res.message || 'Database berhasil dipulihkan!', 'success');
      
      // Reset restore preview
      setSelectedFile(null);
      setPreviewData(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      
      await onRefreshData();
      await loadStatsAndSnapshots();
    } catch (err: any) {
      showToast(err.message || 'Gagal memulihkan database', 'error');
    } finally {
      setIsRestoring(false);
    }
  };

  // 3. SNAPSHOT HANDLERS
  const handleCreateSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreatingSnapshot(true);
      const res = await api.createSnapshot(snapshotNote || 'Snapshot Manual Titik Pemulihan');
      showToast(res.message || 'Snapshot database berhasil dibuat!', 'success');
      setSnapshotNote('');
      await loadStatsAndSnapshots();
    } catch (err: any) {
      showToast(err.message || 'Gagal membuat snapshot database', 'error');
    } finally {
      setCreatingSnapshot(false);
    }
  };

  const handleRestoreSnapshot = async (filename: string) => {
    if (!window.confirm(`PERINGATAN: Apakah Anda yakin ingin memulihkan database ke snapshot "${filename}"? Perubahan data setelah snapshot dibuat akan digantikan.`)) {
      return;
    }

    try {
      setLoading(true);
      const res = await api.restoreSnapshot(filename);
      showToast(res.message || `Database berhasil dipulihkan dari snapshot ${filename}!`, 'success');
      await onRefreshData();
      await loadStatsAndSnapshots();
    } catch (err: any) {
      showToast(err.message || 'Gagal memulihkan snapshot', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSnapshot = async (filename: string) => {
    if (!window.confirm(`Hapus file snapshot "${filename}"?`)) return;

    try {
      await api.deleteSnapshot(filename);
      showToast(`Snapshot ${filename} berhasil dihapus.`, 'info');
      await loadStatsAndSnapshots();
    } catch (err: any) {
      showToast(err.message || 'Gagal menghapus snapshot', 'error');
    }
  };

  // 4. RESET DATABASE HANDLER
  const handleExecuteReset = async () => {
    if (resetConfirmText !== 'RESET-BIREUEN') {
      showToast('Ketik teks konfirmasi "RESET-BIREUEN" untuk menjalankan factory reset.', 'error');
      return;
    }

    try {
      setIsResetting(true);
      const res = await api.resetDatabase();
      showToast(res.message || 'Database berhasil direset ke data awal!', 'success');
      setResetConfirmText('');
      await onRefreshData();
      await loadStatsAndSnapshots();
    } catch (err: any) {
      showToast(err.message || 'Gagal mereset database', 'error');
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="space-y-6 text-slate-800 dark:text-slate-200" id="backup-restore-page">
      {/* Top Banner Header - Match image closely */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Backup &amp; Restore Database
          </h1>
          <div className="flex items-center space-x-2 text-slate-500 dark:text-slate-400 text-xs mt-1">
            <span className="text-blue-600 font-medium cursor-pointer">Dashboard</span>
            <span className="text-slate-400">&gt;</span>
            <span className="text-slate-500 dark:text-slate-400 font-medium">Pengaturan</span>
            <span className="text-slate-400">&gt;</span>
            <span className="text-slate-800 dark:text-slate-200 font-bold">Backup Database</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleCreateSnapshot}
            disabled={creatingSnapshot}
            className="px-4 py-2.5 bg-[#3b5998] hover:bg-blue-700 text-white rounded-lg text-sm font-bold shadow-sm dark:shadow-none transition-all flex items-center gap-2"
          >
            <Database className="w-4 h-4" />
            <span>{creatingSnapshot ? 'Menyimpan...' : 'Buat Cadangan'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column: Berkas Cadangan */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl rounded-2xl border border-slate-200 dark:border-slate-700/50 shadow-sm dark:shadow-none overflow-hidden">
          <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/50">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-slate-800 dark:text-slate-200 text-base">Berkas Cadangan</h3>
              <span className="bg-blue-50 text-blue-600 text-xs font-bold px-2.5 py-0.5 rounded-full">{snapshots.length}</span>
            </div>
            <div className="flex items-center gap-1.5 bg-slate-100/80 text-slate-600 dark:text-slate-400 px-3 py-1 rounded-full text-xs font-semibold">
              <Database className="w-3.5 h-3.5" />
              <span>perpustakaan_bireuen</span>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
              <thead className="text-slate-500 dark:text-slate-400 uppercase font-bold border-b border-slate-200 dark:border-slate-700/50 tracking-wider text-[10px]">
                <tr>
                  <th className="py-4 px-5 w-12">NO</th>
                  <th className="py-4 px-5">NAMA BERKAS</th>
                  <th className="py-4 px-5 w-24">UKURAN</th>
                  <th className="py-4 px-5 w-40">WAKTU DIBUAT</th>
                  <th className="py-4 px-5 text-center w-24">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {snapshots.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-slate-400">
                      Belum ada berkas cadangan.
                    </td>
                  </tr>
                ) : (
                  snapshots.map((snap, index) => (
                    <tr key={snap.id} className="hover:bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl/50 transition-colors">
                      <td className="py-4 px-5 text-slate-500 dark:text-slate-400">{index + 1}</td>
                      <td className="py-4 px-5 font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2.5">
                        <div className="p-1 bg-[#4285f4] text-white rounded shrink-0">
                          <FileText className="w-3.5 h-3.5" />
                        </div>
                        <span className="truncate">{snap.filename.replace('.json', '.sql')}</span>
                      </td>
                      <td className="py-4 px-5">
                        <span className="bg-slate-100 text-slate-600 dark:text-slate-400 px-2 py-1 rounded text-[10px] font-bold">
                          {snap.sizeFormatted}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-slate-500 dark:text-slate-400">
                        {new Date(snap.created_at).toLocaleString('en-GB').replace(',', '')}
                      </td>
                      <td className="py-4 px-5 text-center">
                        <div className="flex items-center justify-center gap-3">
                          <a 
                            href={`/api/backup/snapshots/download/${snap.filename}`}
                            download
                            className="text-[#4285f4] hover:text-blue-800 transition-colors"
                            title="Unduh"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                          <button
                            onClick={() => handleDeleteSnapshot(snap.filename)}
                            className="text-rose-500 hover:text-rose-700 dark:text-rose-400 transition-colors"
                            title="Hapus"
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
        </div>

        {/* Right Column: Restore */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl rounded-2xl border border-slate-200 dark:border-slate-700/50 shadow-sm dark:shadow-none p-5">
            <h3 className="font-bold text-slate-900 dark:text-white text-base mb-4 border-b border-slate-100 dark:border-slate-800/50 pb-4">Restore Database</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-2">
                  Berkas Cadangan (.sql) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="file"
                    accept=".json,.sql"
                    onChange={handleFileChange}
                    ref={fileInputRef}
                    className="block w-full text-xs text-slate-500 dark:text-slate-400
                      file:mr-3 file:py-2 file:px-4
                      file:rounded-lg file:border-0
                      file:text-xs file:font-medium
                      file:bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl file:text-slate-700 dark:text-slate-300
                      file:border file:border-slate-200 dark:border-slate-700/50
                      hover:file:bg-slate-100
                      border border-slate-200 dark:border-slate-700/50 rounded-lg cursor-pointer bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl"
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
                  Ukuran maksimal 50 MB.
                </p>
              </div>

              <button
                onClick={handleExecuteRestore}
                disabled={isRestoring || !previewData?.isValid}
                className={`w-full py-2.5 rounded-lg text-sm font-bold shadow-sm dark:shadow-none transition-all flex items-center justify-center gap-2 ${
                  isRestoring || !previewData?.isValid
                    ? 'bg-rose-400 text-white cursor-not-allowed'
                    : 'bg-[#e24444] hover:bg-rose-700 text-white'
                }`}
              >
                <RefreshCw className={`w-4 h-4 ${isRestoring ? 'animate-spin' : ''}`} />
                <span>{isRestoring ? 'Memulihkan...' : 'Pulihkan Basis Data'}</span>
              </button>
            </div>
          </div>

          <div className="bg-[#fef4e2] border border-[#f5e3b9] p-4 rounded-xl flex gap-3 items-start shadow-sm dark:shadow-none">
            <AlertTriangle className="w-5 h-5 text-amber-800 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-[13px] font-bold text-amber-900 dark:text-amber-300 mb-1">Perhatian</h4>
              <p className="text-xs text-amber-800 dark:text-amber-400/90 leading-relaxed">
                Proses restore menimpa seluruh data yang ada. Pastikan Anda sudah membuat cadangan terbaru sebelum memulihkan dari berkas lain.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
