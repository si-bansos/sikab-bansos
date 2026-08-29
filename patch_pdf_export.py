import re

def process_page(filepath, get_metadata_str, get_filename, signature_options=""):
    with open(filepath, 'r') as f:
        content = f.read()

    # Add import to pdfUtils
    if "import { generateOfficialPDF } from '../lib/pdfUtils';" not in content:
        content = content.replace("import { triggerPrint } from '../lib/printUtils';", "import { triggerPrint } from '../lib/printUtils';\nimport { generateOfficialPDF } from '../lib/pdfUtils';")
    
    # Check if handleExportPDF already using generateOfficialPDF
    if "generateOfficialPDF(" in content:
        return

    # For DataPenerimaPage, we have custom logic to extract
    new_export_pdf = ""
    
    if "DataPenerimaPage" in filepath:
        new_export_pdf = """
  // 3. EXPORT TO OFFICIAL PDF REPORT
  const handleExportPDF = () => {
    if (filteredData.length === 0) {
      alert('Tidak ada data penerima yang sesuai filter untuk diekspor ke PDF.');
      return;
    }
    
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

    generateOfficialPDF({
      title: title || 'LAPORAN DATA PENERIMA BANTUAN SOSIAL',
      metadataStr,
      headers: [['No', 'NIK', 'No. KK', 'Nama Penerima', 'Kecamatan', 'Gampong / Desa', 'Desil', 'Bantuan', 'Disabilitas', 'Status']],
      rows,
      settings,
      filename: 'SI-BANSOS-Laporan.pdf',
      columnStyles: {
        0: { halign: 'center', cellWidth: 10 },
        1: { halign: 'center', cellWidth: 32, font: 'courier' },
        2: { halign: 'center', cellWidth: 32, font: 'courier' },
        3: { halign: 'left', fontStyle: 'bold', cellWidth: 42 },
        4: { halign: 'left', cellWidth: 32 },
        5: { halign: 'left', cellWidth: 32 },
        6: { halign: 'center', cellWidth: 16, fontStyle: 'bold' },
        7: { halign: 'left', cellWidth: 28 },
        8: { halign: 'left', cellWidth: 30 },
        9: { halign: 'center', cellWidth: 20 }
      }
    });
  };
"""
        pattern = r"  // 3\. EXPORT TO OFFICIAL PDF REPORT.*?  const handleExportWord = \(\) => {"
        content = re.sub(pattern, new_export_pdf.strip() + "\n\n  const handleExportWord = () => {", content, flags=re.DOTALL)
    
    elif "DataPerdesaPage" in filepath:
        new_export_pdf = """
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
"""
        pattern = r"  const handleExportPDF = \(\) => {.*?doc\.save[^;]+;\n  };"
        content = re.sub(pattern, new_export_pdf.strip(), content, flags=re.DOTALL)
        
    elif "DataPerkecamatanPage" in filepath:
        new_export_pdf = """
  const handleExportPDF = () => {
    if (kecPenerima.length === 0) return;

    const pdfRows = kecPenerima.map((p, idx) => [
      idx + 1,
      p.nik,
      p.no_kk,
      p.nama,
      p.desa_nama || '-',
      p.desil,
      p.jenis_bantuan,
      p.jenis_disabilitas,
      p.status_penerima
    ]);

    generateOfficialPDF({
      title: `LAPORAN DATA PENERIMA BANSOS KECAMATAN ${selectedKec.nama.toUpperCase()}`,
      metadataStr: `Total Data: ${kecPenerima.length} KPM | Desa/Gampong: ${kecDesa.length}`,
      headers: [['No', 'NIK', 'KK', 'Nama Penerima', 'Desa / Gampong', 'Desil', 'Bantuan', 'Disabilitas', 'Status']],
      rows: pdfRows,
      settings,
      filename: `Laporan-Penerima-Bansos-Kecamatan-${selectedKec.nama}.pdf`,
      signatureLocation: 'Bireuen',
      signatureRole: 'Camat ' + selectedKec.nama,
      signatureTitle: 'Kecamatan ' + selectedKec.nama,
      signatureName: '( _________________________ )',
      signatureNip: ''
    });
  };
"""
        pattern = r"  const handleExportPDF = \(\) => {.*?doc\.save[^;]+;\n  };"
        content = re.sub(pattern, new_export_pdf.strip(), content, flags=re.DOTALL)

    elif "DataDesilPage" in filepath:
        new_export_pdf = """
  const handleExportPDF = () => {
    if (filteredPenerima.length === 0) return;

    const pdfRows = filteredPenerima.map((p, idx) => [
      idx + 1,
      p.nik,
      p.no_kk,
      p.nama,
      p.kecamatan_nama || '-',
      p.desa_nama || '-',
      p.jenis_bantuan,
      p.jenis_disabilitas,
      p.status_penerima
    ]);

    generateOfficialPDF({
      title: `LAPORAN DATA PENERIMA BANSOS KATEGORI ${selectedDesil.toUpperCase()}`,
      metadataStr: `Total Data: ${filteredPenerima.length} KPM`,
      headers: [['No', 'NIK', 'KK', 'Nama Penerima', 'Kecamatan', 'Desa / Gampong', 'Bantuan', 'Disabilitas', 'Status']],
      rows: pdfRows,
      settings,
      filename: `Laporan-Penerima-Bansos-Kategori-${selectedDesil}.pdf`,
    });
  };
"""
        pattern = r"  const handleExportPDF = \(\) => {.*?doc\.save[^;]+;\n  };"
        content = re.sub(pattern, new_export_pdf.strip(), content, flags=re.DOTALL)


    with open(filepath, 'w') as f:
        f.write(content)

process_page('src/pages/DataPenerimaPage.tsx', '', '')
process_page('src/pages/DataPerdesaPage.tsx', '', '')
process_page('src/pages/DataPerkecamatanPage.tsx', '', '')
process_page('src/pages/DataDesilPage.tsx', '', '')

print("Done patching.")
