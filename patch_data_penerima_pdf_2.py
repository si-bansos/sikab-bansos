import re

with open('src/pages/DataPenerimaPage.tsx', 'r') as f:
    content = f.read()

new_export_pdf = """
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
"""

# Matches from "  // 3. EXPORT TO OFFICIAL PDF REPORT" to the end of the function block.
pattern = r"  // 3\. EXPORT TO OFFICIAL PDF REPORT.*?setTimeout\(\(\) => setExportNotice\(null\), 5000\);\n  };"
content = re.sub(pattern, new_export_pdf.strip(), content, flags=re.DOTALL)

with open('src/pages/DataPenerimaPage.tsx', 'w') as f:
    f.write(content)

