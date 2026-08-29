import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Kecamatan, 
  Desa, 
  PenerimaBansos, 
  PengaturanSistem, 
  User 
} from '../types';
import { 
  MapPin, 
  Layers, 
  Filter, 
  Search, 
  Eye, 
  EyeOff, 
  ExternalLink, 
  Compass, 
  Maximize2, 
  Info, 
  RefreshCw, 
  Building2, 
  Users, 
  CheckCircle2, 
  AlertCircle, 
  ArrowUpRight,
  ShieldCheck,
  Printer,
  Download,
  ListFilter
} from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { 
  BIREUEN_CENTER, 
  KECAMATAN_COORDINATES, 
  getResolvedCoordinates, 
  PROGRAM_COLORS, 
  DESIL_COLORS, 
  STATUS_COLORS 
} from '../data/bireuenGeoData';
import { triggerPrint } from '../lib/printUtils';
import * as XLSX from 'xlsx';

interface PetaPersebaranPageProps {
  user: User;
  settings?: PengaturanSistem;
  penerimaList: PenerimaBansos[];
  kecamatanList: Kecamatan[];
  desaList: Desa[];
  onDetailClick: (penerima: PenerimaBansos) => void;
  onEditClick?: (penerima: PenerimaBansos) => void;
}

type TileProvider = 'osm' | 'satellite';
type ColorMode = 'program' | 'desil' | 'status';

export const PetaPersebaranPage: React.FC<PetaPersebaranPageProps> = ({
  user,
  settings,
  penerimaList,
  kecamatanList,
  desaList,
  onDetailClick,
}) => {
  // Filter States
  const [selectedKecamatan, setSelectedKecamatan] = useState<string>(
    user.role === 'petugas_desa' && user.kecamatan_id ? user.kecamatan_id : ''
  );
  const [selectedDesa, setSelectedDesa] = useState<string>(
    user.role === 'petugas_desa' && user.desa_id ? user.desa_id : ''
  );
  const [selectedProgram, setSelectedProgram] = useState<string>('');
  const [selectedDesil, setSelectedDesil] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [selectedDisabilitas, setSelectedDisabilitas] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [maskNIK, setMaskNIK] = useState<boolean>(true);
  
  // Map display settings
  const [tileProvider, setTileProvider] = useState<TileProvider>('osm');
  const [colorMode, setColorMode] = useState<ColorMode>('program');
  const [sidebarPanelOpen, setSidebarPanelOpen] = useState<boolean>(true);
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null);

  // Map references
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const markerObjMapRef = useRef<Map<string, L.CircleMarker | L.Marker>>(new Map());

  const isDesa = user.role === 'petugas_desa';

  // Filter Gampong based on selected Kecamatan
  const availableDesaList = useMemo(() => {
    if (!selectedKecamatan) return desaList;
    return desaList.filter(d => d.kecamatan_id === selectedKecamatan);
  }, [desaList, selectedKecamatan]);

  // Mask NIK Helper
  const formatNIK = (val: string) => {
    if (!val) return '-';
    if (!maskNIK || user.role === 'admin') return val;
    if (val.length < 8) return val;
    return `${val.substring(0, 6)}******${val.substring(val.length - 4)}`;
  };

  // Filtered Beneficiaries
  const filteredPenerima = useMemo(() => {
    return penerimaList.filter(p => {
      // Role scope lock for petugas_desa
      if (isDesa && user.desa_id && p.desa_id !== user.desa_id) return false;
      if (isDesa && user.kecamatan_id && p.kecamatan_id !== user.kecamatan_id) return false;

      if (selectedKecamatan && p.kecamatan_id !== selectedKecamatan) return false;
      if (selectedDesa && p.desa_id !== selectedDesa) return false;
      if (selectedProgram && p.jenis_bantuan !== selectedProgram) return false;
      if (selectedDesil && p.desil !== selectedDesil) return false;
      if (selectedStatus && p.status_penerima !== selectedStatus) return false;
      
      if (selectedDisabilitas) {
        if (selectedDisabilitas === 'disabilitas_only' && (p.jenis_disabilitas === 'Tidak ada disabilitas' || !p.jenis_disabilitas)) return false;
        if (selectedDisabilitas === 'non_disabilitas' && p.jenis_disabilitas && p.jenis_disabilitas !== 'Tidak ada disabilitas') return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchNama = p.nama.toLowerCase().includes(q);
        const matchNik = p.nik.includes(q);
        const matchKk = p.no_kk.includes(q);
        const matchDesa = (p.desa_nama || '').toLowerCase().includes(q);
        const matchKec = (p.kecamatan_nama || '').toLowerCase().includes(q);
        const matchAlamat = (p.alamat || '').toLowerCase().includes(q);
        if (!matchNama && !matchNik && !matchKk && !matchDesa && !matchKec && !matchAlamat) return false;
      }

      return true;
    });
  }, [
    penerimaList, 
    isDesa, 
    user, 
    selectedKecamatan, 
    selectedDesa, 
    selectedProgram, 
    selectedDesil, 
    selectedStatus, 
    selectedDisabilitas, 
    searchQuery
  ]);

  // Aggregate stats per Desa
  const desaDistributionStats = useMemo(() => {
    const counts: Record<string, { desa_id: string; desa_nama: string; kec_nama: string; total: number; desil1_2: number; disabilitas: number; lat: number; lng: number }> = {};
    
    filteredPenerima.forEach((p, idx) => {
      const key = p.desa_id || p.desa_nama || 'unknown';
      const coords = getResolvedCoordinates(p, idx);
      if (!counts[key]) {
        counts[key] = {
          desa_id: p.desa_id || '',
          desa_nama: p.desa_nama || 'Gampong Belum Terdefinisi',
          kec_nama: p.kecamatan_nama || 'Kecamatan',
          total: 0,
          desil1_2: 0,
          disabilitas: 0,
          lat: coords.lat,
          lng: coords.lng
        };
      }
      counts[key].total += 1;
      if (p.desil === 'Desil 1' || p.desil === 'Desil 2') counts[key].desil1_2 += 1;
      if (p.jenis_disabilitas && p.jenis_disabilitas !== 'Tidak ada disabilitas') counts[key].disabilitas += 1;
    });

    return Object.values(counts).sort((a, b) => b.total - a.total);
  }, [filteredPenerima]);

  // High priority metrics
  const totalDesil1And2 = useMemo(() => {
    return filteredPenerima.filter(p => p.desil === 'Desil 1' || p.desil === 'Desil 2').length;
  }, [filteredPenerima]);

  const totalDisabilitas = useMemo(() => {
    return filteredPenerima.filter(p => p.jenis_disabilitas && p.jenis_disabilitas !== 'Tidak ada disabilitas').length;
  }, [filteredPenerima]);

  // Helper for marker colors
  const getMarkerColor = (p: PenerimaBansos): string => {
    if (colorMode === 'desil') {
      return DESIL_COLORS[p.desil]?.hex || '#3b82f6';
    }
    if (colorMode === 'status') {
      return STATUS_COLORS[p.status_penerima]?.hex || '#10b981';
    }
    return PROGRAM_COLORS[p.jenis_bantuan]?.hex || '#10b981';
  };

  // Initialize and Setup Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Fix leaflet asset URLs
    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    });

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [BIREUEN_CENTER.lat, BIREUEN_CENTER.lng],
        zoom: BIREUEN_CENTER.zoom,
        zoomControl: false
      });

      // Add Zoom control at top right
      L.control.zoom({ position: 'topright' }).addTo(map);

      // Create base tile layer
      const getTileUrl = (provider: TileProvider) => {
        if (provider === 'satellite') {
          return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
        }
        return 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
      };

      const tileLayer = L.tileLayer(getTileUrl(tileProvider), {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> | SI-BANSOS Kab. Bireuen',
        maxZoom: 19
      }).addTo(map);

      tileLayerRef.current = tileLayer;

      // Group for markers
      const markersGroup = L.layerGroup().addTo(map);
      markersLayerGroupRef.current = markersGroup;

      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update Tile Layer when tileProvider changes
  useEffect(() => {
    if (!mapInstanceRef.current || !tileLayerRef.current) return;

    let url = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    let attribution = '&copy; OpenStreetMap contributors | SI-BANSOS Bireuen';

    if (tileProvider === 'satellite') {
      url = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
      attribution = '&copy; Esri World Imagery | SI-BANSOS Bireuen';
    }

    tileLayerRef.current.setUrl(url);
  }, [tileProvider]);

  // Render Markers on Map
  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerGroupRef.current) return;

    const markersGroup = markersLayerGroupRef.current;
    markersGroup.clearLayers();
    markerObjMapRef.current.clear();

    const bounds: L.LatLngExpression[] = [];

    filteredPenerima.forEach((p, idx) => {
      const coords = getResolvedCoordinates(p, idx);
      const color = getMarkerColor(p);

      const circleMarker = L.circleMarker([coords.lat, coords.lng], {
        radius: 8,
        fillColor: color,
        color: '#ffffff',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.88,
      });

      // Custom HTML Popup content
      const popupHtml = `
        <div style="font-family: inherit; font-size: 12px; line-height: 1.4; color: #1e293b; min-width: 250px; max-width: 290px; padding: 2px;">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px;">
            <span style="font-size: 10px; font-weight: 700; background-color: #f1f5f9; color: #475569; padding: 2px 6px; border-radius: 6px; border: 1px solid #cbd5e1;">
              ${p.desil}
            </span>
            <span style="font-size: 10px; font-weight: 700; color: ${color};">
              ${p.status_penerima}
            </span>
          </div>

          <div style="display: flex; gap: 8px; margin-bottom: 8px;">
            ${p.foto_ptks ? `<img src="${p.foto_ptks}" alt="${p.nama}" style="width: 44px; height: 44px; border-radius: 8px; object-fit: cover; border: 1px solid #cbd5e1;" />` : ''}
            <div style="flex: 1; min-width: 0;">
              <h4 style="margin: 0; font-size: 13px; font-weight: 700; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                ${p.nama}
              </h4>
              <p style="margin: 2px 0 0; font-size: 11px; font-family: monospace; color: #64748b;">
                NIK: ${formatNIK(p.nik)}
              </p>
            </div>
          </div>

          <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 6px 8px; margin-bottom: 8px; font-size: 11px;">
            <div style="margin-bottom: 3px;">
              <strong style="color: #334155;">Wilayah:</strong> ${p.desa_nama || '-'}, ${p.kecamatan_nama || '-'}
            </div>
            <div style="margin-bottom: 3px;">
              <strong style="color: #334155;">Program:</strong> <span style="font-weight: 600; color: #0284c7;">${p.jenis_bantuan}</span>
            </div>
            ${p.jenis_disabilitas && p.jenis_disabilitas !== 'Tidak ada disabilitas' ? `
              <div style="color: #e11d48; font-weight: 600; font-size: 10.5px;">
                ♿ ${p.jenis_disabilitas}
              </div>
            ` : ''}
          </div>

          <div style="display: flex; gap: 6px;">
            <button id="btn-popup-detail-${p.id}" style="flex: 1; padding: 5px 8px; background-color: #059669; color: white; border: none; border-radius: 6px; font-size: 11px; font-weight: 600; cursor: pointer;">
              Lihat Detail
            </button>
            <a href="https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}" target="_blank" rel="noopener noreferrer" style="padding: 5px 8px; background-color: #f1f5f9; color: #334155; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 11px; font-weight: 600; text-decoration: none; display: flex; align-items: center; justify-content: center;">
              Google Maps
            </a>
          </div>
        </div>
      `;

      circleMarker.bindPopup(popupHtml, { maxWidth: 300 });

      circleMarker.on('popupopen', () => {
        setSelectedPointId(p.id);
        const detailBtn = document.getElementById(`btn-popup-detail-${p.id}`);
        if (detailBtn) {
          detailBtn.onclick = () => {
            onDetailClick(p);
          };
        }
      });

      circleMarker.addTo(markersGroup);
      markerObjMapRef.current.set(p.id, circleMarker);
      bounds.push([coords.lat, coords.lng]);
    });

    // Auto-fit bounds if we have points and not manually locked
    if (bounds.length > 0) {
      if (selectedDesa || selectedKecamatan || searchQuery) {
        mapInstanceRef.current.fitBounds(L.latLngBounds(bounds), {
          padding: [40, 40],
          maxZoom: 15
        });
      }
    }
  }, [filteredPenerima, colorMode, maskNIK]);

  // Center or Fly to specific Kecamatan / Desa
  const handleFlyToKecamatan = (kecId: string) => {
    setSelectedKecamatan(kecId);
    setSelectedDesa('');
    if (!mapInstanceRef.current) return;

    if (kecId && KECAMATAN_COORDINATES[kecId]) {
      const target = KECAMATAN_COORDINATES[kecId];
      mapInstanceRef.current.flyTo([target.lat, target.lng], target.zoom, { duration: 1.2 });
    } else {
      mapInstanceRef.current.flyTo([BIREUEN_CENTER.lat, BIREUEN_CENTER.lng], BIREUEN_CENTER.zoom, { duration: 1.2 });
    }
  };

  const handleFlyToDesa = (desaItem: { desa_id: string; desa_nama: string; lat: number; lng: number }) => {
    if (!mapInstanceRef.current) return;
    if (desaItem.desa_id) setSelectedDesa(desaItem.desa_id);
    mapInstanceRef.current.flyTo([desaItem.lat, desaItem.lng], 15, { duration: 1.2 });
  };

  const handleResetMapCenter = () => {
    setSelectedKecamatan('');
    setSelectedDesa('');
    setSelectedProgram('');
    setSelectedDesil('');
    setSelectedStatus('');
    setSelectedDisabilitas('');
    setSearchQuery('');
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([BIREUEN_CENTER.lat, BIREUEN_CENTER.lng], BIREUEN_CENTER.zoom, { duration: 1.2 });
    }
  };

  // Export Geo-Data to Excel
  const handleExportGeoExcel = () => {
    if (filteredPenerima.length === 0) {
      alert('Tidak ada data penerima yang sesuai filter untuk diekspor.');
      return;
    }

    const rows = filteredPenerima.map((p, idx) => {
      const coords = getResolvedCoordinates(p, idx);
      return {
        No: idx + 1,
        NIK: maskNIK && user.role !== 'admin' ? formatNIK(p.nik) : p.nik,
        No_KK: maskNIK && user.role !== 'admin' ? formatNIK(p.no_kk) : p.no_kk,
        Nama_KPM: p.nama,
        Jenis_Kelamin: p.jenis_kelamin,
        Kecamatan: p.kecamatan_nama || '-',
        Gampong_Desa: p.desa_nama || '-',
        Alamat: p.alamat,
        Desil: p.desil,
        Program_Bansos: p.jenis_bantuan,
        Status: p.status_penerima,
        Disabilitas: p.jenis_disabilitas,
        Latitude: coords.lat,
        Longitude: coords.lng,
        Estimasi_Titik: coords.isEstimated ? 'Estimasi Gampong/Kecamatan' : 'GPS Presisi'
      };
    });

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Peta_Penerima_Bireuen');
    XLSX.writeFile(wb, `Peta-Persebaran-Bansos-Bireuen-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  return (
    <div className="space-y-4 animate-fade-in text-slate-800 dark:text-slate-200" id="peta-persebaran-page">
      
      {/* HEADER SECTION & TITLE */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl p-5 rounded-2xl border border-slate-200 dark:border-slate-700/50 shadow-xs dark:shadow-none">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 rounded-xl border border-emerald-200">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Peta Persebaran Titik Penerima Bantuan Sosial
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Visualisasi spasial dan pemetaan lokasi Keluarga Penerima Manfaat (KPM) per Gampong di Kabupaten Bireuen
              </p>
            </div>
          </div>
        </div>

        {/* Quick Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          {/* NIK Mask Toggle */}
          <button
            onClick={() => setMaskNIK(!maskNIK)}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700/50 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
            title="Toggle Samarkan NIK"
            id="btn-map-mask-nik"
          >
            {maskNIK ? <EyeOff className="w-3.5 h-3.5 text-amber-600" /> : <Eye className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
            <span>{maskNIK ? 'NIK Tersamar' : 'NIK Lengkap'}</span>
          </button>

          {/* Export Geo Data */}
          {(user.role === 'admin' || user.role === 'petugas_kabupaten') && (
            <button
              onClick={handleExportGeoExcel}
              className="px-3 py-1.5 bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-300 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
              title="Ekspor Data Koordinat ke Excel"
              id="btn-export-map-excel"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Ekspor Koordinat</span>
            </button>
          )}

          {/* Reset Map Center */}
          <button
            onClick={handleResetMapCenter}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs dark:shadow-none"
            title="Reset Peta ke Kabupaten Bireuen"
            id="btn-reset-map-view"
          >
            <Compass className="w-3.5 h-3.5 text-emerald-400" />
            <span>Pusatkan Bireuen</span>
          </button>
        </div>
      </div>

      {/* STATS OVERVIEW CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700/50 shadow-xs dark:shadow-none flex items-center gap-3">
          <div className="p-2.5 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl border border-emerald-200">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Titik Terpetakan</p>
            <p className="text-lg font-black text-slate-900 dark:text-white">{filteredPenerima.length} <span className="text-[11px] font-normal text-slate-400">KPM</span></p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700/50 shadow-xs dark:shadow-none flex items-center gap-3">
          <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl border border-blue-200">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Gampong Terdata</p>
            <p className="text-lg font-black text-slate-900 dark:text-white">{desaDistributionStats.length} <span className="text-[11px] font-normal text-slate-400">Desa</span></p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700/50 shadow-xs dark:shadow-none flex items-center gap-3">
          <div className="p-2.5 bg-red-50 text-red-600 rounded-xl border border-red-200">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Desil 1 & 2 (Prioritas)</p>
            <p className="text-lg font-black text-red-600">{totalDesil1And2} <span className="text-[11px] font-normal text-slate-400">KPM</span></p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700/50 shadow-xs dark:shadow-none flex items-center gap-3">
          <div className="p-2.5 bg-rose-50 dark:bg-rose-500/10 text-rose-600 rounded-xl border border-rose-200">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Penyandang Disabilitas</p>
            <p className="text-lg font-black text-rose-600">{totalDisabilitas} <span className="text-[11px] font-normal text-slate-400">KPM</span></p>
          </div>
        </div>
      </div>

      {/* FILTER & MAP CONTROLS BAR */}
      <div className="bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl p-4 rounded-2xl border border-slate-200 dark:border-slate-700/50 shadow-xs dark:shadow-none space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
          
          {/* 1. Kecamatan Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              Kecamatan ({kecamatanList.length})
            </label>
            <select
              value={selectedKecamatan}
              onChange={(e) => handleFlyToKecamatan(e.target.value)}
              disabled={isDesa && !!user.kecamatan_id}
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-xl text-slate-800 dark:text-slate-200 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:opacity-60"
              id="filter-map-kecamatan"
            >
              <option value="">Semua Kecamatan (17 Wilayah)</option>
              {kecamatanList.map(k => (
                <option key={k.id} value={k.id}>{k.nama}</option>
              ))}
            </select>
          </div>

          {/* 2. Desa / Gampong Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              Gampong / Desa
            </label>
            <select
              value={selectedDesa}
              onChange={(e) => setSelectedDesa(e.target.value)}
              disabled={isDesa && !!user.desa_id}
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-xl text-slate-800 dark:text-slate-200 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:opacity-60"
              id="filter-map-desa"
            >
              <option value="">Semua Gampong</option>
              {availableDesaList.map(d => (
                <option key={d.id} value={d.id}>{d.nama}</option>
              ))}
            </select>
          </div>

          {/* 3. Program Bantuan Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              Program Bansos
            </label>
            <select
              value={selectedProgram}
              onChange={(e) => setSelectedProgram(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-xl text-slate-800 dark:text-slate-200 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-500"
              id="filter-map-program"
            >
              <option value="">Semua Program Bansos</option>
              <option value="PKH (Program Keluarga Harapan)">PKH (Keluarga Harapan)</option>
              <option value="BPNT (Bantuan Pangan Non Tunai)">BPNT (Pangan Sembako)</option>
              <option value="BLT Desa / Gampong">BLT Desa / Gampong</option>
              <option value="Bansos Disabilitas">Bansos Disabilitas</option>
              <option value="RTLH (Rumah Tidak Layak Huni)">RTLH (Bedah Rumah)</option>
              <option value="Bansos Sembako APBK">Bansos Sembako APBK</option>
              <option value="KIS / PBI-JK">KIS / PBI-JK</option>
              <option value="BST (Bantuan Sosial Tunai)">BST (Bansos Tunai)</option>
            </select>
          </div>

          {/* 4. Desil Category Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              Kategori Desil
            </label>
            <select
              value={selectedDesil}
              onChange={(e) => setSelectedDesil(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-xl text-slate-800 dark:text-slate-200 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-500"
              id="filter-map-desil"
            >
              <option value="">Semua Desil (1–10)</option>
              <option value="Desil 1">Desil 1 (Sangat Miskin)</option>
              <option value="Desil 2">Desil 2 (Miskin)</option>
              <option value="Desil 3">Desil 3 (Hampir Miskin)</option>
              <option value="Desil 4">Desil 4 (Rentan Miskin)</option>
              <option value="Desil 5">Desil 5</option>
              <option value="Desil 6">Desil 6</option>
            </select>
          </div>

          {/* 5. Status Penerima Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              Status Penerima
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-xl text-slate-800 dark:text-slate-200 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-500"
              id="filter-map-status"
            >
              <option value="">Semua Status</option>
              <option value="Aktif">Aktif</option>
              <option value="Terdanai">Terdanai</option>
              <option value="Usulan Baru">Usulan Baru</option>
              <option value="Proses Validasi">Proses Validasi</option>
              <option value="Nonaktif">Nonaktif</option>
            </select>
          </div>

          {/* 6. Disabilitas Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              Penyandang Disabilitas
            </label>
            <select
              value={selectedDisabilitas}
              onChange={(e) => setSelectedDisabilitas(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-xl text-slate-800 dark:text-slate-200 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-500"
              id="filter-map-disabilitas"
            >
              <option value="">Semua KPM</option>
              <option value="disabilitas_only">Hanya Penyandang Disabilitas</option>
              <option value="non_disabilitas">Bukan Penyandang Disabilitas</option>
            </select>
          </div>

        </div>

        {/* Search & Style Controls Secondary Row */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/50">
          
          {/* Quick Search */}
          <div className="relative w-full sm:w-80">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Cari nama, NIK, gampong, atau alamat..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
              id="input-search-map"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 dark:text-slate-400 text-xs"
              >
                ×
              </button>
            )}
          </div>

          {/* Layer and Color Scheme Controls */}
          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-end">
            
            {/* Tile Layer Selector */}
            <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-1 rounded-xl border border-slate-200 dark:border-slate-700/50">
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 px-1 flex items-center gap-1">
                <Layers className="w-3 h-3" /> Tema Peta:
              </span>
              <button
                onClick={() => setTileProvider('osm')}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition-all ${
                  tileProvider === 'osm' ? 'bg-emerald-600 text-white shadow-xs dark:shadow-none' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-white'
                }`}
              >
                Standar
              </button>
              <button
                onClick={() => setTileProvider('satellite')}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition-all ${
                  tileProvider === 'satellite' ? 'bg-emerald-600 text-white shadow-xs dark:shadow-none' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-white'
                }`}
              >
                Satelit
              </button>
            </div>

            {/* Marker Color Mode */}
            <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl p-1 rounded-xl border border-slate-200 dark:border-slate-700/50">
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 px-1">
                Warna Titik:
              </span>
              <button
                onClick={() => setColorMode('program')}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition-all ${
                  colorMode === 'program' ? 'bg-emerald-600 text-white shadow-xs dark:shadow-none' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-white'
                }`}
              >
                Program Bansos
              </button>
              <button
                onClick={() => setColorMode('desil')}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition-all ${
                  colorMode === 'desil' ? 'bg-emerald-600 text-white shadow-xs dark:shadow-none' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-white'
                }`}
              >
                Desil
              </button>
              <button
                onClick={() => setColorMode('status')}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition-all ${
                  colorMode === 'status' ? 'bg-emerald-600 text-white shadow-xs dark:shadow-none' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-white'
                }`}
              >
                Status
              </button>
            </div>

          </div>

        </div>

      </div>

      {/* MAIN INTERACTIVE MAP & SIDEBAR CONTAINER */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        
        {/* MAP CANVAS (3 cols on desktop) */}
        <div className={`rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700/50 shadow-xs dark:shadow-none relative bg-slate-100 ${
          sidebarPanelOpen ? 'lg:col-span-3' : 'lg:col-span-4'
        }`} style={{ minHeight: '620px', height: '620px' }}>
          
          {/* Leaflet Map DOM Element */}
          <div ref={mapContainerRef} className="w-full h-full min-h-[620px] z-0" />

          {/* Floating Map Legend Overlay */}
          <div className="absolute bottom-4 left-4 z-10 bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl/95 backdrop-blur-md p-3 rounded-2xl border border-slate-200 dark:border-slate-700/50 shadow-lg text-[11px] max-w-xs pointer-events-auto">
            <p className="font-bold text-slate-800 dark:text-slate-200 mb-1.5 flex items-center justify-between">
              <span>Legenda Warna Titik ({colorMode.toUpperCase()})</span>
            </p>

            {colorMode === 'program' && (
              <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10px]">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shrink-0" />
                  <span className="truncate">PKH</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                  <span className="truncate">BPNT Pangan</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
                  <span className="truncate">BLT Gampong</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
                  <span className="truncate">Disabilitas</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-500 shrink-0" />
                  <span className="truncate">RTLH Rumah</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-teal-500 shrink-0" />
                  <span className="truncate">Sembako APBK</span>
                </div>
              </div>
            )}

            {colorMode === 'desil' && (
              <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10px]">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-600 shrink-0" />
                  <span>Desil 1 (Sangat Miskin)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-orange-500 shrink-0" />
                  <span>Desil 2 (Miskin)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
                  <span>Desil 3 (Hampir Miskin)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-lime-500 shrink-0" />
                  <span>Desil 4 (Rentan)</span>
                </div>
              </div>
            )}

            {colorMode === 'status' && (
              <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10px]">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                  <span>Aktif / Terdanai</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
                  <span>Usulan Baru</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shrink-0" />
                  <span>Proses Validasi</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-500 shrink-0" />
                  <span>Nonaktif</span>
                </div>
              </div>
            )}

            <div className="mt-2 pt-1.5 border-t border-slate-200 dark:border-slate-700/50/80 text-[10px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span>Klik pada titik untuk rincian KPM</span>
              <span className="font-bold text-emerald-700 dark:text-emerald-400">{filteredPenerima.length} Titik</span>
            </div>
          </div>

          {/* Toggle Sidebar Collapse Button (Floating on map) */}
          <button
            onClick={() => setSidebarPanelOpen(!sidebarPanelOpen)}
            className="absolute top-4 right-14 z-10 p-2 bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl/95 backdrop-blur-md text-slate-700 dark:text-slate-300 hover:text-emerald-700 dark:text-emerald-400 border border-slate-200 dark:border-slate-700/50 rounded-xl shadow-md dark:shadow-none text-xs font-semibold flex items-center gap-1 transition-all"
            title={sidebarPanelOpen ? 'Sembunyikan Panel Gampong' : 'Tampilkan Panel Gampong'}
          >
            <Building2 className="w-4 h-4" />
            <span className="hidden sm:inline">{sidebarPanelOpen ? 'Tutup Panel' : 'Panel Gampong'}</span>
          </button>

        </div>

        {/* DISTRIBUTION PER GAMPONG SIDEBAR (1 col on desktop) */}
        {sidebarPanelOpen && (
          <div className="bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl rounded-2xl border border-slate-200 dark:border-slate-700/50 shadow-xs dark:shadow-none flex flex-col h-[620px] overflow-hidden">
            
            {/* Sidebar Header */}
            <div className="p-3.5 border-b border-slate-200 dark:border-slate-700/50 bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl flex items-center justify-between">
              <div>
                <h3 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  Persebaran Per Gampong
                </h3>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  {desaDistributionStats.length} Gampong terdaftar dalam filter
                </p>
              </div>
            </div>

            {/* Scrollable Gampong List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2 divide-y divide-slate-100 text-xs">
              {desaDistributionStats.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  <Info className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="font-semibold text-xs">Tidak ada data gampong</p>
                  <p className="text-[11px]">Coba sesuaikan filter atau pencarian Anda</p>
                </div>
              ) : (
                desaDistributionStats.map((item, idx) => (
                  <div
                    key={item.desa_id || idx}
                    onClick={() => handleFlyToDesa(item)}
                    className="pt-2 first:pt-0 p-2.5 rounded-xl hover:bg-emerald-50 dark:bg-emerald-500/10/80 cursor-pointer transition-all group border border-transparent hover:border-emerald-200"
                    title={`Klik untuk zoom ke titik ${item.desa_nama}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="w-4 h-4 rounded-full bg-slate-200 text-slate-700 dark:text-slate-300 text-[10px] font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <h4 className="font-bold text-slate-900 dark:text-white group-hover:text-emerald-700 dark:text-emerald-400 transition-colors">
                            {item.desa_nama}
                          </h4>
                        </div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 ml-5.5">{item.kec_nama}</p>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="px-2 py-0.5 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 rounded-lg text-xs font-extrabold">
                          {item.total} KPM
                        </span>
                      </div>
                    </div>

                    <div className="mt-2 ml-5.5 flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                      <span className="text-red-600 font-semibold">
                        Desil 1-2: {item.desil1_2}
                      </span>
                      <span>•</span>
                      <span className="text-rose-600 font-semibold">
                        Disabilitas: {item.disabilitas}
                      </span>
                      <ArrowUpRight className="w-3 h-3 ml-auto text-slate-400 group-hover:text-emerald-600 dark:text-emerald-400 transition-colors" />
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Sidebar Footer Info */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl border-t border-slate-200 dark:border-slate-700/50 text-[10px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span>Total KPM: <strong className="text-slate-800 dark:text-slate-200">{filteredPenerima.length}</strong></span>
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold">Klik gampong untuk fokus</span>
            </div>

          </div>
        )}

      </div>

    </div>
  );
};
