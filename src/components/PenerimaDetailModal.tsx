import React from 'react';
import { PenerimaBansos, PengaturanSistem, LogAktivitas } from '../types';
import { 
  X, 
  MapPin, 
  Edit3, 
  Printer, 
  FileCheck2, 
  User, 
  Calendar, 
  Home, 
  Phone, 
  HeartHandshake, 
  AlertCircle,
  ExternalLink,
  History
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { KopSurat } from './PrintHeaderFooter';
import { triggerPrint } from '../lib/printUtils';

interface PenerimaDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  penerima: PenerimaBansos | null;
  settings: PengaturanSistem;
  logs?: LogAktivitas[];
  onEdit?: (penerima: PenerimaBansos) => void;
  onOpenMap?: (lat: number, lng: number, title: string, addr: string) => void;
}

export const PenerimaDetailModal: React.FC<PenerimaDetailModalProps> = ({
  isOpen,
  onClose,
  penerima,
  settings,
  logs = [],
  onEdit,
  onOpenMap
}) => {
  if (!isOpen || !penerima) return null;

  // Filter logs terkait data penerima ini
  const relevantLogs = logs.filter(log => 
    log.keterangan.includes(penerima.nama) || log.keterangan.includes(penerima.nik)
  );

  const handlePrintCard = () => {
    triggerPrint('.fixed.inset-0', `Kartu Detail Penerima Bansos - ${penerima.nama}`);
  };

  const handleExportPDF = () => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // Header
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text((settings.nama_instansi || 'PEMERINTAH KABUPATEN BIREUEN').toUpperCase(), 105, 15, { align: 'center' });
    doc.setFontSize(12);
    doc.text((settings.sub_instansi || 'DINAS SOSIAL KABUPATEN BIREUEN').toUpperCase(), 105, 21, { align: 'center' });
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text(settings.alamat || 'Jl. Mayjen T. Hamzah Bendahara No. 12, Bireuen, Aceh', 105, 26, { align: 'center' });

    doc.line(15, 29, 195, 29);

    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('KARTU DATA DETAIL PENERIMA BANTUAN SOSIAL', 105, 36, { align: 'center' });

    autoTable(doc, {
      startY: 42,
      head: [['Kategori', 'Informasi Penerima']],
      body: [
        ['Nama Lengkap', penerima.nama],
        ['NIK', penerima.nik],
        ['Nomor KK', penerima.no_kk],
        ['Jenis Kelamin', penerima.jenis_kelamin],
        ['Tempat, Tanggal Lahir', `${penerima.tempat_lahir}, ${penerima.tanggal_lahir}`],
        ['Kecamatan', penerima.kecamatan_nama || '-'],
        ['Desa / Gampong', penerima.desa_nama || '-'],
        ['Alamat', penerima.alamat],
        ['Kategori Desil', penerima.desil],
        ['Jenis Bantuan', penerima.jenis_bantuan],
        ['Status Penerima', penerima.status_penerima],
        ['Jenis Disabilitas', penerima.jenis_disabilitas],
        ['Sumber Data', penerima.sumber_data],
        ['Tahun Penerimaan', String(penerima.tahun_penerimaan)],
        ['Titik Koordinat', `${penerima.latitude || '-'}, ${penerima.longitude || '-'}`],
      ],
      theme: 'grid',
      styles: { fontSize: 9 },
      headStyles: { fillColor: [16, 185, 129], textColor: [255, 255, 255] }
    });

    // Signature
    const finalY = (doc as any).lastAutoTable.finalY + 15;
    const dateStr = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

    doc.setFontSize(9);
    doc.text(`Bireuen, ${dateStr}`, 140, finalY);
    doc.text(settings.jabatan_kepala_dinas || 'Kepala Dinas Sosial', 140, finalY + 5);
    doc.text('Kabupaten Bireuen', 140, finalY + 10);

    doc.setFont('helvetica', 'bold');
    doc.text(settings.nama_kepala_dinas || 'Dr. Alfian', 140, finalY + 30);
    doc.setFont('helvetica', 'normal');
    doc.text(`NIP. ${settings.nip_kepala_dinas}`, 140, finalY + 35);

    doc.save(`Detail-Penerima-${penerima.nik}.pdf`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/40 backdrop-blur-xs print:static print:bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl overflow-y-auto">
      <div className="bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-2xl max-w-3xl w-full shadow-2xl my-6 text-slate-800 dark:text-slate-200 flex flex-col max-h-[90vh] print:max-h-none print:shadow-none print:border-none print:bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl print:text-black">
        
        {/* KOP SURAT RESMI - TAMPIL SAAT PRINT */}
        <div className="hidden print:block p-6 border-b-2 border-slate-900">
          <KopSurat settings={settings} />
          <div className="text-center mt-2 mb-4">
            <h3 className="text-base font-bold uppercase underline text-slate-900 dark:text-white">KARTU DETAIL DATA PENERIMA BANTUAN SOSIAL</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">Dinas Sosial Kabupaten Bireuen</p>
          </div>
        </div>

        {/* Header Screen */}
        <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-700/50 print:hidden">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 rounded-2xl border border-emerald-200">
              <FileCheck2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Detail Data Penerima Bantuan Sosial</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">SI-BANSOS Kabupaten Bireuen</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 dark:text-slate-300 hover:bg-slate-100 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body Printable Card */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">

          {/* Top Banner Card */}
          <div className="bg-gradient-to-r from-emerald-50 to-slate-50 p-5 rounded-2xl border border-emerald-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-xs font-bold px-2.5 py-0.5 rounded-full border border-emerald-200">
                  {penerima.desil}
                </span>
                <span className="bg-sky-100 dark:bg-sky-500/20 text-sky-800 text-xs font-bold px-2.5 py-0.5 rounded-full border border-sky-200">
                  {penerima.status_penerima}
                </span>
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-wide">{penerima.nama}</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 font-mono mt-0.5">NIK: {penerima.nik} | KK: {penerima.no_kk}</p>
            </div>

            <div className="text-left sm:text-right">
              <span className="text-xs text-slate-500 dark:text-slate-400 block">Jenis Bantuan:</span>
              <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">{penerima.jenis_bantuan}</span>
            </div>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            
            {/* IDENTITAS */}
            <div className="bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-4 rounded-xl border border-slate-200 dark:border-slate-700/50 space-y-2">
              <h4 className="font-bold text-emerald-800 dark:text-emerald-300 text-sm flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-700/50 pb-2 mb-2">
                <User className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Identitas Diri
              </h4>
              <p><strong className="text-slate-500 dark:text-slate-400">Jenis Kelamin:</strong> <span className="text-slate-800 dark:text-slate-200 font-medium">{penerima.jenis_kelamin}</span></p>
              <p><strong className="text-slate-500 dark:text-slate-400">Tempat, Tgl Lahir:</strong> <span className="text-slate-800 dark:text-slate-200 font-medium">{penerima.tempat_lahir}, {penerima.tanggal_lahir}</span></p>
              <p><strong className="text-slate-500 dark:text-slate-400">Nomor HP:</strong> <span className="text-slate-800 dark:text-slate-200 font-medium">{penerima.nomor_hp || '-'}</span></p>
            </div>

            {/* WILAYAH */}
            <div className="bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-4 rounded-xl border border-slate-200 dark:border-slate-700/50 space-y-2">
              <h4 className="font-bold text-sky-800 text-sm flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-700/50 pb-2 mb-2">
                <Home className="w-4 h-4 text-sky-600" />
                Wilayah Administrasi & GIS
              </h4>
              <p><strong className="text-slate-500 dark:text-slate-400">Kecamatan:</strong> <span className="text-slate-800 dark:text-slate-200 font-medium">{penerima.kecamatan_nama || '-'}</span></p>
              <p><strong className="text-slate-500 dark:text-slate-400">Desa / Gampong:</strong> <span className="text-slate-800 dark:text-slate-200 font-medium">{penerima.desa_nama || '-'}</span></p>
              <p><strong className="text-slate-500 dark:text-slate-400">Alamat:</strong> <span className="text-slate-800 dark:text-slate-200 font-medium">{penerima.alamat}</span></p>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700/50 mt-2">
                <p className="flex items-center gap-1 text-slate-700 dark:text-slate-300 font-mono text-[11px]">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span><strong>Koordinat:</strong> {penerima.latitude ?? '-'}, {penerima.longitude ?? '-'}</span>
                </p>
                {penerima.latitude && penerima.longitude && (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${penerima.latitude},${penerima.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-sky-700 dark:text-sky-400 hover:text-sky-800 font-bold mt-1 transition-colors"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Buka Lokasi di Google Maps</span>
                  </a>
                )}
              </div>
            </div>

            {/* DATA SOSIAL */}
            <div className="bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-4 rounded-xl border border-slate-200 dark:border-slate-700/50 space-y-2">
              <h4 className="font-bold text-amber-800 dark:text-amber-400 text-sm flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-700/50 pb-2 mb-2">
                <HeartHandshake className="w-4 h-4 text-amber-600" />
                Data Sosial & Bantuan
              </h4>
              <p><strong className="text-slate-500 dark:text-slate-400">Kategori Desil:</strong> <span className="text-emerald-700 dark:text-emerald-400 font-bold">{penerima.desil}</span></p>
              <p><strong className="text-slate-500 dark:text-slate-400">Sumber Data:</strong> <span className="text-slate-800 dark:text-slate-200 font-medium">{penerima.sumber_data}</span></p>
              <p><strong className="text-slate-500 dark:text-slate-400">Tahun Penerimaan:</strong> <span className="text-slate-800 dark:text-slate-200 font-medium">{penerima.tahun_penerimaan}</span></p>
              {penerima.keterangan_bantuan && (
                <p><strong className="text-slate-500 dark:text-slate-400">Keterangan:</strong> <span className="text-slate-800 dark:text-slate-200 font-medium">{penerima.keterangan_bantuan}</span></p>
              )}
            </div>

            {/* DISABILITAS */}
            <div className="bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-4 rounded-xl border border-slate-200 dark:border-slate-700/50 space-y-2">
              <h4 className="font-bold text-purple-800 text-sm flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-700/50 pb-2 mb-2">
                <AlertCircle className="w-4 h-4 text-purple-600" />
                Status Disabilitas
              </h4>
              <p><strong className="text-slate-500 dark:text-slate-400">Kategori:</strong> <span className="font-bold text-slate-800 dark:text-slate-200">{penerima.jenis_disabilitas}</span></p>
            </div>

          </div>

          {/* DOKUMENTASI FOTO */}
          <div className="bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-4 rounded-xl border border-slate-200 dark:border-slate-700/50">
            <h4 className="font-bold text-slate-900 dark:text-white text-sm mb-3">Dokumentasi Lapangan & Identitas</h4>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-2 truncate">Foto KPM:</p>
                {penerima.foto_ptks ? (
                  <img src={penerima.foto_ptks} alt="Foto PTKS" className="w-full h-32 object-cover rounded-xl border border-slate-200 dark:border-slate-700/50" />
                ) : (
                  <div className="h-32 rounded-xl bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 flex items-center justify-center text-slate-400 text-[10px] text-center p-2">
                    Foto KPM belum diunggah
                  </div>
                )}
              </div>

              <div>
                <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-2 truncate">Foto Rumah KPM:</p>
                {penerima.foto_rumah ? (
                  <img src={penerima.foto_rumah} alt="Foto Rumah" className="w-full h-32 object-cover rounded-xl border border-slate-200 dark:border-slate-700/50" />
                ) : (
                  <div className="h-32 rounded-xl bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 flex items-center justify-center text-slate-400 text-[10px] text-center p-2">
                    Foto rumah belum diunggah
                  </div>
                )}
              </div>
              
              <div>
                <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-2 truncate">Foto KTP:</p>
                {penerima.foto_ktp ? (
                  <img src={penerima.foto_ktp} alt="Foto KTP" className="w-full h-32 object-cover rounded-xl border border-slate-200 dark:border-slate-700/50" />
                ) : (
                  <div className="h-32 rounded-xl bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 flex items-center justify-center text-slate-400 text-[10px] text-center p-2">
                    Foto KTP belum diunggah
                  </div>
                )}
              </div>

              <div>
                <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-2 truncate">Foto KK:</p>
                {penerima.foto_kk ? (
                  <img src={penerima.foto_kk} alt="Foto KK" className="w-full h-32 object-cover rounded-xl border border-slate-200 dark:border-slate-700/50" />
                ) : (
                  <div className="h-32 rounded-xl bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 flex items-center justify-center text-slate-400 text-[10px] text-center p-2">
                    Foto KK belum diunggah
                  </div>
                )}
              </div>
            </div>

            {penerima.keterangan_kondisi_rumah && (
              <p className="text-xs text-slate-700 dark:text-slate-300 mt-3 p-3 bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl rounded-xl border border-slate-200 dark:border-slate-700/50">
                <strong className="text-slate-500 dark:text-slate-400">Kondisi Bangunan:</strong> {penerima.keterangan_kondisi_rumah}
              </p>
            )}
          </div>

          {/* TITIK KOORDINAT */}
          <div className="bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-4 rounded-xl border border-slate-200 dark:border-slate-700/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div>
              <h4 className="font-bold text-emerald-800 dark:text-emerald-300 text-sm flex items-center gap-1.5 mb-1">
                <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Titik Koordinat Lokasi
              </h4>
              <p className="text-slate-700 dark:text-slate-300 font-mono">
                Latitude: {penerima.latitude || '-'} | Longitude: {penerima.longitude || '-'}
              </p>
            </div>

            {penerima.latitude && penerima.longitude && onOpenMap && (
              <button
                onClick={() => onOpenMap(
                  penerima.latitude!, 
                  penerima.longitude!, 
                  penerima.nama, 
                  `${penerima.desa_nama || ''}, ${penerima.kecamatan_nama || ''}`
                )}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold flex items-center gap-1.5 transition-colors shrink-0 shadow-xs dark:shadow-none"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Lihat di Peta</span>
              </button>
            )}
          </div>

          {/* RIWAYAT PERUBAHAN DATA (AUDIT LOG) */}
          {relevantLogs.length > 0 && (
            <div className="bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-4 rounded-xl border border-slate-200 dark:border-slate-700/50 text-xs print:hidden mt-4">
              <h4 className="font-bold text-slate-700 dark:text-slate-300 text-sm flex items-center gap-1.5 mb-3 border-b border-slate-200 dark:border-slate-700/50 pb-2">
                <History className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                Riwayat Perubahan Data (Audit Log)
              </h4>
              <div className="space-y-3">
                {relevantLogs.map((log, index) => (
                  <div key={log.id} className="flex gap-3 items-start relative">
                    <div className="w-2 h-2 mt-1.5 rounded-full bg-slate-400 shrink-0 z-10 relative"></div>
                    {index !== relevantLogs.length - 1 && (
                      <div className="absolute left-1 top-3 bottom-[-16px] w-px bg-slate-200 z-0"></div>
                    )}
                    <div className="bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 p-2.5 rounded-lg flex-1 shadow-sm dark:shadow-none relative z-10">
                      <p className="font-semibold text-slate-700 dark:text-slate-300 leading-snug">
                        {log.aktivitas} <span className="font-normal text-slate-500 dark:text-slate-400">oleh</span> {log.user_name} <span className="font-normal text-slate-500 dark:text-slate-400">({log.role})</span>
                      </p>
                      <p className="text-slate-500 dark:text-slate-400 text-[10px] mt-1">{new Date(log.waktu).toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' })}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-700/50 flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl/80 rounded-b-2xl print:hidden">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:text-white hover:bg-slate-200/60 rounded-xl border border-slate-200 dark:border-slate-700/50 transition-colors"
          >
            Kembali
          </button>

          <div className="flex items-center space-x-2">
            {onEdit && (
              <button
                onClick={() => {
                  onClose();
                  onEdit(penerima);
                }}
                className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 shadow-xs dark:shadow-none"
              >
                <Edit3 className="w-4 h-4" />
                <span>Edit Data</span>
              </button>
            )}

            <button
              onClick={handleExportPDF}
              className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 shadow-xs dark:shadow-none"
            >
              <FileCheck2 className="w-4 h-4" />
              <span>Cetak PDF</span>
            </button>

            <button
              onClick={handlePrintCard}
              className="px-3.5 py-2 bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl hover:bg-slate-100 text-slate-700 dark:text-slate-300 border border-slate-300 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-xs dark:shadow-none"
            >
              <Printer className="w-4 h-4" />
              <span>Print Browser</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
