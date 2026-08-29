import re

def process_file(filepath, entity_name_getter):
    with open(filepath, 'r') as f:
        content = f.read()

    # Add import
    if "exportToWord" not in content:
        content = content.replace("import { triggerPrint } from '../lib/printUtils';", "import { triggerPrint } from '../lib/printUtils';\nimport { exportToWord } from '../lib/wordExport';")
        content = content.replace("import { triggerPrint } from '../lib/printUtils';", "import { triggerPrint } from '../lib/printUtils';\nimport { exportToWord } from '../lib/wordExport';") # in case it matches differently
    
    # Check if handleExportWord already exists
    if "const handleExportWord" in content:
        return

    # Create handleExportWord
    export_word_func = f"""  const handleExportWord = () => {{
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

    filteredPenerima.forEach((p, idx) => {{
      html += `
        <tr>
          <td>${{idx + 1}}</td>
          <td>${{user?.role !== 'admin' ? p.nik.slice(0, 4) + 'XXXX' + p.nik.slice(-4) : p.nik}}</td>
          <td>${{user?.role !== 'admin' ? p.no_kk.slice(0, 4) + 'XXXX' + p.no_kk.slice(-4) : p.no_kk}}</td>
          <td>${{p.nama}}</td>
          <td>${{p.kecamatan_nama || '-'}}</td>
          <td>${{p.desa_nama || '-'}}</td>
          <td>${{p.desil}}</td>
          <td>${{p.jenis_bantuan}}</td>
        </tr>`;
    }});

    html += `</tbody></table>`;
    
    const filename = `Laporan-Penerima-${entity_name_getter}.doc`;
    exportToWord(html, filename);
  }};

  const handleExportExcel = () => {{"""

    content = content.replace("  const handleExportExcel = () => {", export_word_func)

    # Add button
    button_html = """                <button
                  onClick={handleExportWord}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-blue-300 border border-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  title="Download Format Word (.doc)"
                >
                  <FileCheck2 className="w-4 h-4 text-blue-400" />
                  <span>Export Word</span>
                </button>
                <button
                  onClick={handleExportExcel}"""

    content = content.replace("                <button\n                  onClick={handleExportExcel}", button_html)
    
    with open(filepath, 'w') as f:
        f.write(content)

process_file('src/pages/DataPerdesaPage.tsx', "${selectedDesa ? selectedDesa.nama : 'Bireuen'}")
process_file('src/pages/DataPerkecamatanPage.tsx', "${selectedKec.nama}")
process_file('src/pages/DataDesilPage.tsx', "Kategori-${selectedDesil}")

print("Patched pages")
