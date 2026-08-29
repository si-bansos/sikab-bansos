/**
 * Geographic data & coordinates for Kabupaten Bireuen, 17 Kecamatan, and Gampongs
 */

export interface KecamatanCoord {
  id: string;
  nama: string;
  lat: number;
  lng: number;
  zoom: number;
  deskripsi?: string;
}

// Coordinate centers for the 17 Kecamatan in Kabupaten Bireuen
export const BIREUEN_CENTER = {
  lat: 5.2045,
  lng: 96.7012,
  zoom: 11
};

export const KECAMATAN_COORDINATES: Record<string, KecamatanCoord> = {
  'kec_1': { id: 'kec_1', nama: 'Kecamatan Samalanga', lat: 5.2312, lng: 96.3756, zoom: 13, deskripsi: 'Pintu gerbang barat Kabupaten Bireuen' },
  'kec_2': { id: 'kec_2', nama: 'Kecamatan Simpang Mamplam', lat: 5.2150, lng: 96.4350, zoom: 13, deskripsi: 'Wilayah pesisir barat Bireuen' },
  'kec_3': { id: 'kec_3', nama: 'Kecamatan Pandrah', lat: 5.2100, lng: 96.4800, zoom: 13, deskripsi: 'Kawasan pesisir dan pertanian' },
  'kec_4': { id: 'kec_4', nama: 'Kecamatan Jeunieb', lat: 5.2120, lng: 96.5300, zoom: 13, deskripsi: 'Pusat perdagangan dan pesisir barat' },
  'kec_5': { id: 'kec_5', nama: 'Kecamatan Peulimbang', lat: 5.1850, lng: 96.5700, zoom: 13, deskripsi: 'Wilayah pertanian dan perkebunan' },
  'kec_6': { id: 'kec_6', nama: 'Kecamatan Peudada', lat: 5.2100, lng: 96.6120, zoom: 13, deskripsi: 'Kecamatan pesisir terluas di barat' },
  'kec_7': { id: 'kec_7', nama: 'Kecamatan Juli', lat: 5.1670, lng: 96.6980, zoom: 12, deskripsi: 'Pintu gerbang selatan menuju Bener Meriah/Takengon' },
  'kec_8': { id: 'kec_8', nama: 'Kecamatan Jeumpa', lat: 5.2200, lng: 96.6800, zoom: 13, deskripsi: 'Pusat sejarah Kerajaan Jeumpa' },
  'kec_9': { id: 'kec_9', nama: 'Kecamatan Kota Juang', lat: 5.2045, lng: 96.7012, zoom: 14, deskripsi: 'Pusat ibukota dan pemerintahan Kabupaten Bireuen' },
  'kec_10': { id: 'kec_10', nama: 'Kecamatan Kuala', lat: 5.2250, lng: 96.7350, zoom: 13, deskripsi: 'Kawasan pesisir dan pelabuhan pendaratan ikan' },
  'kec_11': { id: 'kec_11', nama: 'Kecamatan Jangka', lat: 5.2450, lng: 96.7800, zoom: 13, deskripsi: 'Kawasan tambak dan pesisir utara' },
  'kec_12': { id: 'kec_12', nama: 'Kecamatan Peusangan', lat: 5.2189, lng: 96.7823, zoom: 13, deskripsi: 'Pusat pendidikan Matang Glumpang Dua' },
  'kec_13': { id: 'kec_13', nama: 'Kecamatan Peusangan Selatan', lat: 5.1500, lng: 96.7900, zoom: 13, deskripsi: 'Wilayah perkebunan dan pertanian selatan' },
  'kec_14': { id: 'kec_14', nama: 'Kecamatan Peusangan Siblah Krueng', lat: 5.1700, lng: 96.8200, zoom: 13, deskripsi: 'Kawasan perbukitan dan agraris' },
  'kec_15': { id: 'kec_15', nama: 'Kecamatan Makmur', lat: 5.1800, lng: 96.8600, zoom: 13, deskripsi: 'Wilayah perkebunan sawit dan kakao' },
  'kec_16': { id: 'kec_16', nama: 'Kecamatan Gandapura', lat: 5.2011, lng: 96.8500, zoom: 13, deskripsi: 'Pusat kuliner Sate Matang / Geurugok timur' },
  'kec_17': { id: 'kec_17', nama: 'Kecamatan Kuta Blang', lat: 5.2080, lng: 96.8150, zoom: 13, deskripsi: 'Kawasan jembatan Krueng Tingkeum' }
};

/**
 * Returns coordinate with deterministic slight offset based on ID/index
 * if recipient doesn't have exact lat/long or to prevent overlapping points.
 */
export function getResolvedCoordinates(
  recipient: { latitude?: number; longitude?: number; kecamatan_id?: string; desa_id?: string; id?: string },
  index = 0
): { lat: number; lng: number; isEstimated: boolean } {
  if (recipient.latitude && recipient.longitude && !isNaN(recipient.latitude) && !isNaN(recipient.longitude)) {
    return {
      lat: recipient.latitude,
      lng: recipient.longitude,
      isEstimated: false
    };
  }

  // Fallback to Kecamatan center coordinates with a small realistic scatter radius
  const kecCoord = recipient.kecamatan_id && KECAMATAN_COORDINATES[recipient.kecamatan_id] 
    ? KECAMATAN_COORDINATES[recipient.kecamatan_id] 
    : BIREUEN_CENTER;

  // Pseudo-random offset based on string hash
  const hash = (recipient.id || recipient.desa_id || String(index))
    .split('')
    .reduce((acc, char) => acc + char.charCodeAt(0), 0);

  const angle = ((hash * 47 + index * 137) % 360) * (Math.PI / 180);
  const distance = 0.003 + ((hash % 15) * 0.0008); // roughly 300m - 1.5km spread

  const offsetLat = Math.sin(angle) * distance;
  const offsetLng = Math.cos(angle) * distance;

  return {
    lat: Number((kecCoord.lat + offsetLat).toFixed(6)),
    lng: Number((kecCoord.lng + offsetLng).toFixed(6)),
    isEstimated: true
  };
}

/**
 * Color mappings for different visualization categories
 */
export const PROGRAM_COLORS: Record<string, { bg: string; text: string; hex: string }> = {
  'PKH (Program Keluarga Harapan)': { bg: 'bg-blue-500', text: 'text-blue-500', hex: '#3b82f6' },
  'BPNT (Bantuan Pangan Non Tunai)': { bg: 'bg-emerald-500', text: 'text-emerald-500', hex: '#10b981' },
  'BLT Desa / Gampong': { bg: 'bg-amber-500', text: 'text-amber-500', hex: '#f59e0b' },
  'Bansos Disabilitas': { bg: 'bg-rose-500', text: 'text-rose-500', hex: '#f43f5e' },
  'Bansos Sembako APBK': { bg: 'bg-teal-500', text: 'text-teal-500', hex: '#14b8a6' },
  'KIS / PBI-JK': { bg: 'bg-cyan-500', text: 'text-cyan-500', hex: '#06b6d4' },
  'RTLH (Rumah Tidak Layak Huni)': { bg: 'bg-purple-500', text: 'text-purple-500', hex: '#a855f7' },
  'BST (Bantuan Sosial Tunai)': { bg: 'bg-indigo-500', text: 'text-indigo-500', hex: '#6366f1' },
  'Default': { bg: 'bg-slate-500', text: 'text-slate-500', hex: '#64748b' }
};

export const DESIL_COLORS: Record<string, { bg: string; text: string; hex: string }> = {
  'Desil 1': { bg: 'bg-red-600', text: 'text-red-600', hex: '#dc2626' },
  'Desil 2': { bg: 'bg-orange-500', text: 'text-orange-500', hex: '#f97316' },
  'Desil 3': { bg: 'bg-amber-500', text: 'text-amber-500', hex: '#f59e0b' },
  'Desil 4': { bg: 'bg-lime-500', text: 'text-lime-500', hex: '#84cc16' },
  'Desil 5': { bg: 'bg-emerald-500', text: 'text-emerald-500', hex: '#10b981' },
  'Desil 6': { bg: 'bg-teal-500', text: 'text-teal-500', hex: '#14b8a6' },
  'Desil 7': { bg: 'bg-cyan-500', text: 'text-cyan-500', hex: '#06b6d4' },
  'Desil 8': { bg: 'bg-sky-500', text: 'text-sky-500', hex: '#0ea5e9' },
  'Desil 9': { bg: 'bg-blue-500', text: 'text-blue-500', hex: '#3b82f6' },
  'Desil 10': { bg: 'bg-indigo-500', text: 'text-indigo-500', hex: '#6366f1' }
};

export const STATUS_COLORS: Record<string, { bg: string; text: string; hex: string }> = {
  'Aktif': { bg: 'bg-emerald-500', text: 'text-emerald-500', hex: '#10b981' },
  'Terdanai': { bg: 'bg-emerald-600', text: 'text-emerald-600', hex: '#059669' },
  'Proses Validasi': { bg: 'bg-blue-500', text: 'text-blue-500', hex: '#3b82f6' },
  'Usulan Baru': { bg: 'bg-amber-500', text: 'text-amber-500', hex: '#f59e0b' },
  'Nonaktif': { bg: 'bg-slate-500', text: 'text-slate-500', hex: '#64748b' }
};
