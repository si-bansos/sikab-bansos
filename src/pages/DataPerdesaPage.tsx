import React, { useState, useEffect, useRef } from 'react';
import { Kecamatan, Desa, PenerimaBansos, PengaturanSistem, User } from '../types';
import { Home, Users, Building2, Eye, Printer, FileCheck2, Download, MapPin, Table as TableIcon, Layers, Compass, ExternalLink } from 'lucide-react';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { PrintHeaderFooter } from '../components/PrintHeaderFooter';
import { triggerPrint } from '../lib/printUtils';
import { generateOfficialPDF } from '../lib/pdfUtils';
import { exportToWord } from '../lib/wordExport';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { BIREUEN_CENTER, KECAMATAN_COORDINATES, getResolvedCoordinates, PROGRAM_COLORS } from '../data/bireuenGeoData';

interface DataPerdesaPageProps {
  settings?: PengaturanSistem;
  kecamatanList: Kecamatan[];
  desaList: Desa[];
  penerimaList: PenerimaBansos[];
  user?: User;
  onSelectBeneficiaryDetail: (penerima: PenerimaBansos) => void;
}

export const DataPerdesaPage: React.FC<DataPerdesaPageProps> = ({
  settings,
  kecamatanList,
  desaList,
  penerimaList,
  user,
  onSelectBeneficiaryDetail
}) => {
  const [selectedKecId, setSelectedKecId] = useState<string>('');
  const [selectedDesaId, setSelectedDesaId] = useState<string>('');
  const [viewMode, setViewMode] = useState<'table' | 'map'>('table');

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersGroupRef = useRef<L.LayerGroup | null>(null);

  const filteredDesa = selectedKecId
    ? desaList.filter(d => d.kecamatan_id === selectedKecId)
    : desaList;

  const filteredPenerima = penerimaList.filter(p => {
    if (selectedKecId && p.kecamatan_id !== selectedKecId) return false;
    if (selectedDesaId && p.desa_id !== selectedDesaId) return false;
    return true;
  });

  const selectedDesa = desaList.find(d => d.id === selectedDesaId);

  // Initialize/Update Leaflet map when switching to map view
  useEffect(() => {
    if (viewMode !== 'map' || !mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      });

      const map = L.map(mapContainerRef.current, {
        center: [BIREUEN_CENTER.lat, BIREUEN_CENTER.lng],
        zoom: 12
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap | SI-BANSOS Kab. Bireuen',
        maxZoom: 19
      }).addTo(map);

      const markers = L.layerGroup().addTo(map);
      markersGroupRef.current = markers;
      mapInstanceRef.current = map;
    }

    // Render markers for filtered beneficiaries
    if (mapInstanceRef.current && markersGroupRef.current) {
      const markers = markersGroupRef.current;
      markers.clearLayers();
      const bounds: L.LatLngExpression[] = [];

      filteredPenerima.forEach((p, idx) => {
        const coords = getResolvedCoordinates(p, idx);
        const color = PROGRAM_COLORS[p.jenis_bantuan]?.hex || '#10b981';

        const circleMarker = L.circleMarker([coords.lat, coords.lng], {
          radius: 8,
          fillColor: color,
          color: '#ffffff',
          weight: 2,
          opacity: 1,
          fillOpacity: 0.9
        });

        circleMarker.bindPopup(`
          <div style="font-family: inherit; font-size: 12px; color: #1e293b; min-width: 220px;">
            <div style="font-weight: 800; font-size: 13px; color: #0f172a; margin-bottom: 2px;">${p.nama}</div>
            <div style="font-size: 10px; color: #64748b; margin-bottom: 6px;">NIK: ${p.nik}</div>
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 6px; font-size: 11px; margin-bottom: 6px;">
              <div><strong>Gampong:</strong> ${p.desa_nama || '-'}</div>
              <div><strong>Desil:</strong> <span style="font-weight: 700; color: #059669;">${p.desil}</span></div>
              <div><strong>Program:</strong> ${p.jenis_bantuan}</div>
              <div><strong>Status:</strong> ${p.status_penerima}</div>
            </div>
            <a href="https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}" target="_blank" rel="noopener noreferrer" style="display: block; text-align: center; background: #059669; color: white; padding: 4px 8px; border-radius: 6px; font-size: 11px; font-weight: 700; text-decoration: none;">
              Buka di Google Maps
            </a>
          </div>
        `);

        circleMarker.addTo(markers);
        bounds.push([coords.lat, coords.lng]);
      });

      if (bounds.length > 0) {
        mapInstanceRef.current.fitBounds(L.latLngBounds(bounds), { padding: [30, 30], maxZoom: 15 });
      }
    }
  }, [viewMode, filteredPenerima, selectedKecId, selectedDesaId]);

  const handleExportWord = () => {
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

    filteredPenerima.forEach((p, idx) => {
      html += `
        <tr>
          <td>${idx + 1}</td>
          <td>${user?.role !== 'admin' ? p.nik.slice(0, 4) + 'XXXX' + p.nik.slice(-4) : p.nik}</td>
          <td>${user?.role !== 'admin' ? p.no_kk.slice(0, 4) + 'XXXX' + p.no_kk.slice(-4) : p.no_kk}</td>
          <td>${p.nama}</td>
          <td>${p.kecamatan_nama || '-'}</td>
          <td>${p.desa_nama || '-'}</td>
          <td>${p.desil}</td>
          <td>${p.jenis_bantuan}</td>
        </tr>`;
    });

    html += `</tbody></table>`;
    
    const filename = `Laporan-Penerima-$${selectedDesa ? selectedDesa.nama : 'Bireuen'}.doc`;
    exportToWord(html, filename);
  };

  const handleExportExcel = () => {
    const rows = filteredPenerima.map((p, idx) => ({
      No: idx + 1,
      NIK: p.nik,
      No_KK: p.no_kk,
      Nama: p.nama,
      Kecamatan: p.kecamatan_nama || '-',
      Desa: p.desa_nama || '-',
      Alamat: p.alamat,
      Desil: p.desil,
      Jenis_Bantuan: p.jenis_bantuan,
      Status: p.status_penerima,
      Disabilitas: p.jenis_disabilitas,
      Tahun: p.tahun_penerimaan
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Penerima_Gampong');
    XLSX.writeFile(wb, `Laporan-Penerima-Bansos-Gampong-${selectedDesa ? selectedDesa.nama : 'Bireuen'}.xlsx`);
  };

const handleExportPDF = () => {
    if (filteredPenerima.length === 0) return;

    const pdfRows = filteredPenerima.map((p, idx) => [
      idx + 1,
      p.nik,
      p.no_kk,
      p.nama,
      p.kecamatan_nama || '-',
      p.desa_nama || '-',
      p.desil,
      p.jenis_bantuan,
      p.jenis_disabilitas,
      p.status_penerima
    ]);

    generateOfficialPDF({
      title: `LAPORAN DATA PENERIMA BANSOS GAMPONG / DESA ${selectedDesa ? selectedDesa.nama.toUpperCase() : 'BIREUEN'}`,
      metadataStr: `Total Data: ${filteredPenerima.length} KPM`,
      headers: [['No', 'NIK', 'KK', 'Nama Penerima', 'Kecamatan', 'Desa / Gampong', 'Desil', 'Bantuan', 'Disabilitas', 'Status']],
      rows: pdfRows,
      settings,
      filename: `Laporan-Penerima-Bansos-Gampong-${selectedDesa ? selectedDesa.nama : 'Bireuen'}.pdf`,
      signatureLocation: selectedDesa ? selectedDesa.nama : 'Bireuen',
      signatureRole: selectedDesa ? 'Keuchik Gampong' : undefined,
      signatureTitle: selectedDesa ? selectedDesa.nama : undefined,
      signatureName: selectedDesa ? '( _________________________ )' : undefined,
      signatureNip: selectedDesa ? '' : undefined,
    });
  };

  return (
    <>
      {/* SCREEN VIEW */}
      <div className="space-y-6 text-white print:hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between bg-slate-900 p-6 rounded-3xl border border-slate-800 shadow-md dark:shadow-none">
          <div>
            <h1 className="text-xl font-bold text-white tracking-wide">Data Perdesa / Gampong</h1>
            <p className="text-xs text-slate-400 mt-1">
              Filter data bantuan sosial berdasarkan Desa/Gampong resmi Kabupaten Bireuen
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(user?.role === 'admin' || user?.role === 'petugas_kabupaten') && (
              <>
                <button
                  onClick={handleExportWord}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-blue-300 border border-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  title="Download Format Word (.doc)"
                >
                  <FileCheck2 className="w-4 h-4 text-blue-400" />
                  <span>Export Word</span>
                </button>
                <button
                  onClick={handleExportExcel}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  title="Download Spreadsheet Excel (.xlsx)"
                >
                  <Download className="w-4 h-4" />
                  <span>Export Excel</span>
                </button>

                <button
                  onClick={handleExportPDF}
                  className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm dark:shadow-none transition-colors"
                  title="Download Dokumen PDF Resmi"
                >
                  <FileCheck2 className="w-4 h-4" />
                  <span>Download PDF</span>
                </button>

                <button
                  onClick={() => triggerPrint('.hidden.print\:block', `Laporan Penerima Bansos Gampong ${selectedDesa ? selectedDesa.nama : 'Bireuen'}`)}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  title="Cetak Laporan ke Printer atau Simpan PDF lewat Browser"
                >
                  <Printer className="w-4 h-4 text-emerald-400" />
                  <span>Cetak / Print</span>
                </button>
              </>
            )}
          </div>
        </div>

      {/* Selector Dropdowns */}
      <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
        <div>
          <label className="block text-slate-300 font-semibold mb-1">Pilih Kecamatan</label>
          <select
            value={selectedKecId}
            onChange={e => {
              setSelectedKecId(e.target.value);
              setSelectedDesaId('');
            }}
            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-emerald-500"
          >
            <option value="">-- Semua Kecamatan --</option>
            {kecamatanList.map(k => (
              <option key={k.id} value={k.id}>{k.nama}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-slate-300 font-semibold mb-1">Pilih Desa / Gampong</label>
          <select
            value={selectedDesaId}
            onChange={e => setSelectedDesaId(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-emerald-500"
          >
            <option value="">-- Semua Desa/Gampong --</option>
            {filteredDesa.map(d => (
              <option key={d.id} value={d.id}>{d.nama}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Village Card Stats if Selected */}
      {selectedDesa && (
        <div className="bg-gradient-to-r from-emerald-950/80 to-slate-900 p-5 rounded-2xl border border-emerald-800/40 flex items-center justify-between text-xs">
          <div>
            <span className="text-[10px] uppercase tracking-wider text-emerald-400 font-bold block mb-0.5">
              Profil Desa / Gampong Terpilih
            </span>
            <h2 className="text-lg font-extrabold text-white">{selectedDesa.nama}</h2>
            <p className="text-slate-300 font-mono text-[11px] mt-0.5">Kode Desa: {selectedDesa.kode}</p>
          </div>

          <div className="text-right">
            <span className="text-slate-400 text-[11px]">Total Penerima Bansos:</span>
            <p className="text-xl font-black text-emerald-400">{filteredPenerima.length} Jiwa</p>
          </div>
        </div>
      )}

      {/* View Mode Switcher */}
      <div className="flex items-center justify-between">
        <div className="flex items-center bg-slate-900 p-1.5 rounded-2xl border border-slate-800">
          <button
            onClick={() => setViewMode('table')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              viewMode === 'table' ? 'bg-emerald-600 text-white shadow-xs dark:shadow-none' : 'text-slate-400 hover:text-white'
            }`}
          >
            <TableIcon className="w-4 h-4" />
            <span>Tampilan Tabel</span>
          </button>
          <button
            onClick={() => setViewMode('map')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              viewMode === 'map' ? 'bg-emerald-600 text-white shadow-xs dark:shadow-none' : 'text-slate-400 hover:text-white'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>Peta Titik Gampong</span>
          </button>
        </div>

        <span className="text-xs text-slate-400">
          Menampilkan <strong className="text-emerald-400 font-bold">{filteredPenerima.length}</strong> KPM
        </span>
      </div>

      {/* MAP VIEW CONTAINER */}
      {viewMode === 'map' && (
        <div className="bg-slate-900 rounded-3xl border border-slate-800 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-400" />
              Visualisasi Titik Persebaran {selectedDesa ? `Gampong ${selectedDesa.nama}` : 'Perdesa'}
            </h3>
            <span className="text-xs text-slate-400">{filteredPenerima.length} Titik Terplot</span>
          </div>

          <div className="rounded-2xl overflow-hidden border border-slate-700 relative" style={{ height: '480px' }}>
            <div ref={mapContainerRef} className="w-full h-full" />
          </div>
        </div>
      )}

      {/* Beneficiaries Table */}
      {viewMode === 'table' && (
      <div className="bg-slate-900 rounded-3xl border border-slate-800 p-5">
        <h3 className="text-sm font-bold text-white mb-4">
          Daftar Penerima Bantuan Sosial {selectedDesa ? `Gampong ${selectedDesa.nama}` : ''}
        </h3>

        <div className="overflow-x-auto text-xs">
          <table className="w-full text-left text-slate-300">
            <thead className="bg-slate-800 text-slate-200 uppercase font-semibold">
              <tr>
                <th className="py-3.5 px-4">Nama</th>
                <th className="py-3.5 px-4">Kecamatan / Desa</th>
                <th className="py-3.5 px-4">Desil</th>
                <th className="py-3.5 px-4">Jenis Bantuan</th>
                <th className="py-3.5 px-4">Disabilitas</th>
                <th className="py-3.5 px-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filteredPenerima.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-slate-500 dark:text-slate-400">
                    Tidak ada data penerima bantuan sosial untuk desa yang dipilih.
                  </td>
                </tr>
              ) : (
                filteredPenerima.map(p => (
                  <tr key={p.id} className="hover:bg-slate-800/50">
                    <td className="py-3.5 px-4 font-bold text-white">{p.nama}</td>
                    <td className="py-3.5 px-4">{p.desa_nama || '-'} ({p.kecamatan_nama || '-'})</td>
                    <td className="py-3.5 px-4"><span className="text-emerald-400 font-bold">{p.desil}</span></td>
                    <td className="py-3.5 px-4">{p.jenis_bantuan}</td>
                    <td className="py-3.5 px-4">{p.jenis_disabilitas}</td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => onSelectBeneficiaryDetail(p)}
                        className="px-3 py-1 bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 rounded-lg hover:bg-emerald-600 hover:text-white transition-colors"
                      >
                        Detail
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}

      </div>

      {/* PRINT-ONLY VIEW WITH OFFICIAL KOP SURAT */}
      <div className="hidden print:block bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl text-slate-900 dark:text-white p-4">
        {settings && (
          <PrintHeaderFooter
            title={`LAPORAN DATA PENERIMA BANTUAN SOSIAL ${selectedDesa ? 'GAMPONG ' + selectedDesa.nama.toUpperCase() : 'PERDESA / GAMPONG'}`}
            subtitle="Pemerintah Kabupaten Bireuen - Dinas Sosial"
            settings={settings}
            signatureLocation={selectedDesa ? selectedDesa.nama : undefined}
            signatureRole={selectedDesa ? 'Keuchik Gampong' : undefined}
            signatureTitle={selectedDesa ? selectedDesa.nama : undefined}
            signatureName={selectedDesa ? '( _________________________ )' : undefined}
            signatureNip={selectedDesa ? '' : undefined}
          >
            <table className="w-full text-xs border-collapse border border-slate-900 mt-2">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-900 font-bold text-center">
                  <th className="border border-slate-900 p-2 w-10">NO</th>
                  <th className="border border-slate-900 p-2">NIK</th>
                  <th className="border border-slate-900 p-2">NAMA PENERIMA</th>
                  <th className="border border-slate-900 p-2">GAMPONG / DESA</th>
                  <th className="border border-slate-900 p-2">KECAMATAN</th>
                  <th className="border border-slate-900 p-2">DESIL</th>
                  <th className="border border-slate-900 p-2">JENIS BANTUAN</th>
                </tr>
              </thead>
              <tbody>
                {filteredPenerima.map((p, idx) => (
                  <tr key={p.id || idx} className="border-b border-slate-900">
                    <td className="border border-slate-900 p-2 text-center">{idx + 1}</td>
                    <td className="border border-slate-900 p-2 font-mono text-center">{p.nik}</td>
                    <td className="border border-slate-900 p-2 font-semibold">{p.nama}</td>
                    <td className="border border-slate-900 p-2">{p.desa_nama || '-'}</td>
                    <td className="border border-slate-900 p-2">{p.kecamatan_nama || '-'}</td>
                    <td className="border border-slate-900 p-2 text-center font-bold">{p.desil}</td>
                    <td className="border border-slate-900 p-2">{p.jenis_bantuan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </PrintHeaderFooter>
        )}
      </div>
    </>
  );
};
