import re
with open('src/pages/DataPerkecamatanPage.tsx', 'r') as f:
    content = f.read()

# Add User to import
content = content.replace("PengaturanSistem } from '../types';", "PengaturanSistem, User } from '../types';")

# Add user?: User to interface
content = content.replace("  onSelectBeneficiaryDetail: (penerima: PenerimaBansos) => void;", "  user?: User;\n  onSelectBeneficiaryDetail: (penerima: PenerimaBansos) => void;")

# Add user to component props
content = content.replace("  penerimaList,\n  onSelectBeneficiaryDetail\n})", "  penerimaList,\n  user,\n  onSelectBeneficiaryDetail\n})")

# Add condition for print
replacement = """          <div className="flex flex-wrap items-center gap-2">
            {(user?.role === 'admin' || user?.role === 'petugas_kabupaten') && (
              <>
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
                  className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
                  title="Download Dokumen PDF Resmi"
                >
                  <FileCheck2 className="w-4 h-4" />
                  <span>Download PDF</span>
                </button>

                <button
                  onClick={() => triggerPrint('.hidden.print\\\\:block', `Laporan Penerima Bansos Kecamatan ${selectedKec.nama}`)}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  title="Cetak Laporan ke Printer atau Simpan PDF lewat Browser"
                >
                  <Printer className="w-4 h-4 text-emerald-400" />
                  <span>Cetak / Print</span>
                </button>
              </>
            )}
          </div>"""

pattern = r'          <div className="flex flex-wrap items-center gap-2">.*?<span>Cetak / Print</span>\s*</button>\s*</div>'
content = re.sub(pattern, replacement, content, flags=re.MULTILINE | re.DOTALL)

with open('src/pages/DataPerkecamatanPage.tsx', 'w') as f:
    f.write(content)
