import re
with open('src/pages/DataPenerimaPage.tsx', 'r') as f:
    content = f.read()

# Add import
content = content.replace("import { triggerPrint } from '../lib/printUtils';", "import { triggerPrint } from '../lib/printUtils';\nimport { exportToWord } from '../lib/wordExport';")

# Add handleExportWord
export_word_func = """  const handleExportWord = () => {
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

"""

content = content.replace("  const handleExportCSV = () => {", export_word_func + "  const handleExportCSV = () => {")

# Add button to dropdown
dropdown_button = """                    <button
                      onClick={() => {
                        handleExportWord();
                        setDownloadDropdownOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-slate-700 hover:bg-blue-50 hover:text-blue-700 flex items-center gap-2 transition-colors font-medium"
                    >
                      <FileCheck2 className="w-4 h-4 text-blue-500" />
                      Format Word (.doc)
                    </button>
                    <div className="h-px bg-slate-100"></div>
"""

content = content.replace("                    <div className=\"h-px bg-slate-100\"></div>\n                    <button\n                      onClick={() => {\n                        handleExportCSV();", dropdown_button + "                    <button\n                      onClick={() => {\n                        handleExportCSV();")

with open('src/pages/DataPenerimaPage.tsx', 'w') as f:
    f.write(content)
