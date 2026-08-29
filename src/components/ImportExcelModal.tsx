import React, { useState, useEffect } from 'react';
import { X, FileSpreadsheet, Download, Upload, AlertCircle, CheckCircle2, Link as LinkIcon, LogIn } from 'lucide-react';
import * as XLSX from 'xlsx';
import { extractSpreadsheetId, fetchSheetData } from '../lib/googleSheets';
import { getAccessToken, googleSignIn, initAuth } from '../lib/firebaseAuth';
import { User } from 'firebase/auth';

interface ImportExcelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportSubmit: (items: any[]) => Promise<any>;
}

export const ImportExcelModal: React.FC<ImportExcelModalProps> = ({
  isOpen,
  onClose,
  onImportSubmit
}) => {
  const [importMethod, setImportMethod] = useState<'excel' | 'sheets'>('excel');
  const [sheetUrl, setSheetUrl] = useState('');
  
  const [parsedData, setParsedData] = useState<any[]>([]);
  const [fileInfo, setFileInfo] = useState<{ name: string; size: number } | null>(null);
  const [validationSummary, setValidationSummary] = useState<{
    valid: number;
    failed: number;
    errors: { row: number; reason: string; nama?: string }[];
  } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [needsAuth, setNeedsAuth] = useState(false);

  useEffect(() => {
    const unsubscribe = initAuth(
      () => setNeedsAuth(false),
      () => setNeedsAuth(true)
    );
    return () => unsubscribe();
  }, []);

  if (!isOpen) return null;

  const handleDownloadTemplate = () => {
    const templateRows = [
      {
        nik: '1111091204750001',
        no_kk: '1111090101150042',
        nama: 'Ahmad Abdullah',
        jenis_kelamin: 'Laki-laki',
        tempat_lahir: 'Bireuen',
        tanggal_lahir: '1980-05-12',
        kecamatan: 'Kota Juang',
        desa: 'Bireuen Meunasah Capa',
        alamat: 'Dusun Mulia No 10',
        desil: 'Desil 1',
        jenis_disabilitas: 'Tidak ada disabilitas',
        jenis_bantuan: 'PKH (Program Keluarga Harapan)',
        keterangan: 'Survei Lapangan 2026',
        latitude: 5.2045,
        longitude: 96.7012
      }
    ];

    const ws = XLSX.utils.json_to_sheet(templateRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template_Penerima_Bansos');
    XLSX.writeFile(wb, 'Template_Import_SI-BANSOS_Bireuen.xlsx');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileInfo({ name: file.name, size: file.size });
    setIsProcessing(true);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheet = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheet];
        const json = XLSX.utils.sheet_to_json(worksheet);

        setParsedData(json);
        validateRows(json);
      } catch (err) {
        alert('Gagal membaca file Excel. Pastikan file berformat .xlsx atau .xls valid.');
      } finally {
        setIsProcessing(false);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleFetchSheet = async () => {
    if (!sheetUrl) {
      alert('Masukkan URL Google Sheets terlebih dahulu.');
      return;
    }
    
    const spreadsheetId = extractSpreadsheetId(sheetUrl);
    if (!spreadsheetId) {
      alert('URL Google Sheets tidak valid. Pastikan format URL benar.');
      return;
    }

    setIsProcessing(true);
    try {
      let token = await getAccessToken();
      if (!token) {
        const authResult = await googleSignIn();
        if (authResult) {
          token = authResult.accessToken;
        } else {
          throw new Error('Authentication failed.');
        }
      }

      const rows = await fetchSheetData(spreadsheetId, 'A:Z');
      setFileInfo({ name: `Google Sheet (${spreadsheetId.substring(0, 8)}...)`, size: 0 });
      setParsedData(rows);
      validateRows(rows);
    } catch (err: any) {
      alert('Gagal mengambil data dari Google Sheets: ' + (err.message || 'Error tidak dikenal'));
    } finally {
      setIsProcessing(false);
    }
  };

  const validateRows = (rows: any[]) => {
    let valid = 0;
    let failed = 0;
    const errors: { row: number; reason: string; nama?: string }[] = [];

    rows.forEach((row, idx) => {
      const rowNum = idx + 2; // header line offset
      const nik = String(row.nik || '').replace(/\D/g, '');
      const kk = String(row.no_kk || row.kk || '').replace(/\D/g, '');

      if (nik.length !== 16) {
        failed++;
        errors.push({ row: rowNum, nama: row.nama, reason: 'NIK harus 16 digit angka' });
        return;
      }

      if (kk.length !== 16) {
        failed++;
        errors.push({ row: rowNum, nama: row.nama, reason: 'Nomor KK harus 16 digit angka' });
        return;
      }

      if (!row.nama) {
        failed++;
        errors.push({ row: rowNum, nama: 'Kosong', reason: 'Nama penerima tidak boleh kosong' });
        return;
      }

      valid++;
    });

    setValidationSummary({ valid, failed, errors });
  };

  const handleExecuteImport = async () => {
    if (parsedData.length === 0) return;
    setIsProcessing(true);
    try {
      const res = await onImportSubmit(parsedData);
      alert(res.message || 'Import data berhasil selesai.');
      onClose();
    } catch (err: any) {
      alert(err.message || 'Gagal melakukan import data.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs print:hidden">
      <div className="bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-2xl max-w-2xl w-full shadow-2xl p-6 relative animate-scale-up text-slate-800 dark:text-slate-200 max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-700/50">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 rounded-2xl border border-emerald-200">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Import Data Penerima</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">SI-BANSOS Kabupaten Bireuen</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:text-slate-300 hover:bg-slate-100 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="py-5 overflow-y-auto flex-1 space-y-5 text-xs">
          
          {/* Method Selection Tabs */}
          <div className="flex space-x-2 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => {
                setImportMethod('excel');
                setParsedData([]);
                setValidationSummary(null);
                setFileInfo(null);
              }}
              className={`flex-1 py-2 font-semibold text-center rounded-lg transition-colors ${importMethod === 'excel' ? 'bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl shadow-sm dark:shadow-none text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-slate-300'}`}
            >
              Excel (.xlsx)
            </button>
            <button
              onClick={() => {
                setImportMethod('sheets');
                setParsedData([]);
                setValidationSummary(null);
                setFileInfo(null);
              }}
              className={`flex-1 py-2 font-semibold text-center rounded-lg transition-colors flex items-center justify-center gap-1.5 ${importMethod === 'sheets' ? 'bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl shadow-sm dark:shadow-none text-blue-600' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-slate-300'}`}
            >
              Google Sheets
            </button>
          </div>

          {importMethod === 'excel' ? (
            <>
              {/* Download Template Box */}
              <div className="bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-4 rounded-2xl border border-slate-200 dark:border-slate-700/50 flex items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-slate-800 dark:text-slate-200">Unduh Format Template Excel Official</h4>
                  <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">
                    Gunakan template standar agar nama kolom dan data NIK/KK valid saat diimpor.
                  </p>
                </div>
                <button
                  onClick={handleDownloadTemplate}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold flex items-center gap-1.5 shrink-0 transition-colors shadow-xs dark:shadow-none"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Template</span>
                </button>
              </div>

              {/* Upload Input File Area */}
              <div className="border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center hover:border-emerald-500 transition-colors bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl/60">
                <Upload className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto mb-2" />
                <p className="font-bold text-slate-800 dark:text-slate-200 text-sm">Pilih File Excel (.xlsx / .xls)</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 mb-3">Ukuran maksimal file 10MB</p>

                <input
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  onChange={handleFileChange}
                  className="hidden"
                  id="excel-file-input"
                />
                <label
                  htmlFor="excel-file-input"
                  className="px-4 py-2 bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl hover:bg-slate-100 text-slate-700 dark:text-slate-300 rounded-xl font-semibold cursor-pointer border border-slate-300 shadow-xs dark:shadow-none inline-block transition-colors"
                >
                  Pilih File Excel...
                </label>

                {fileInfo && (
                  <p className="text-emerald-700 dark:text-emerald-400 font-bold mt-3 text-xs">
                    File Terpilih: {fileInfo.name}
                  </p>
                )}
              </div>
            </>
          ) : (
            <div className="border-2 border-dashed border-blue-200 rounded-2xl p-6 text-center bg-blue-50/40">
              <div className="mx-auto bg-blue-100 w-12 h-12 rounded-full flex items-center justify-center mb-3">
                <FileSpreadsheet className="w-6 h-6 text-blue-600" />
              </div>
              <p className="font-bold text-slate-800 dark:text-slate-200 text-sm">Import dari Google Sheets</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 mb-4">Pastikan Anda memiliki akses membaca file Spreadsheet yang dituju.</p>
              
              <div className="max-w-md mx-auto space-y-3">
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <LinkIcon className="w-4 h-4 text-slate-400" />
                  </div>
                  <input
                    type="url"
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    value={sheetUrl}
                    onChange={(e) => setSheetUrl(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                  />
                </div>
                
                <button
                  onClick={handleFetchSheet}
                  disabled={isProcessing || !sheetUrl.trim()}
                  className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {isProcessing ? 'Memproses...' : needsAuth ? (
                    <>
                      <LogIn className="w-4 h-4" />
                      <span>Hubungkan Akun Google & Ambil Data</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      <span>Ambil Data Spreadsheet</span>
                    </>
                  )}
                </button>
              </div>

              {fileInfo && (
                <p className="text-blue-700 font-bold mt-4 text-xs">
                  Sumber: {fileInfo.name}
                </p>
              )}
            </div>
          )}

          {/* Validation Summary */}
          {validationSummary && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3 text-center font-bold">
                <div className="bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 p-3.5 rounded-2xl text-emerald-900">
                  <CheckCircle2 className="w-5 h-5 mx-auto mb-1 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-xl block">{validationSummary.valid}</span>
                  <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">Data Valid</span>
                </div>

                <div className="bg-rose-50 dark:bg-rose-500/10 border border-rose-200 p-3.5 rounded-2xl text-rose-900 dark:text-rose-300">
                  <AlertCircle className="w-5 h-5 mx-auto mb-1 text-rose-600" />
                  <span className="text-xl block">{validationSummary.failed}</span>
                  <span className="text-[11px] font-medium text-rose-700 dark:text-rose-400">Data Gagal / Tidak Valid</span>
                </div>
              </div>

              {validationSummary.errors.length > 0 && (
                <div className="bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700/50 max-h-36 overflow-y-auto">
                  <p className="font-bold text-rose-700 dark:text-rose-400 mb-1.5">Rincian Data Gagal Validasi:</p>
                  <ul className="space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                    {validationSummary.errors.map((e, idx) => (
                      <li key={idx} className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700/50/80 py-1">
                        <span>Baris Data #{e.row} ({e.nama || 'Tanpa Nama'}):</span>
                        <span className="text-rose-600 font-semibold">{e.reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-700/50 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:text-white hover:bg-slate-100 rounded-xl border border-slate-200 dark:border-slate-700/50 transition-colors"
          >
            Batal
          </button>

          <button
            onClick={handleExecuteImport}
            disabled={isProcessing || !validationSummary || validationSummary.valid === 0}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs dark:shadow-none transition-colors disabled:opacity-60 flex items-center gap-2"
          >
            <Upload className="w-4 h-4" />
            <span>{isProcessing ? 'Memproses...' : 'Proses Import Data Valid'}</span>
          </button>
        </div>

      </div>
    </div>
  );
};
