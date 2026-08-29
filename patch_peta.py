import re
with open('src/pages/PetaPersebaranPage.tsx', 'r') as f:
    content = f.read()

replacement = """          {/* Export Geo Data */}
          {(user.role === 'admin' || user.role === 'petugas_kabupaten') && (
            <button
              onClick={handleExportGeoExcel}
              className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
              title="Ekspor Data Koordinat ke Excel"
              id="btn-export-map-excel"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              <span>Ekspor Koordinat</span>
            </button>
          )}"""

pattern = r'          {/\* Export Geo Data \*/}.*?<span>Ekspor Koordinat</span>\s*</button>'
content = re.sub(pattern, replacement, content, flags=re.MULTILINE | re.DOTALL)

with open('src/pages/PetaPersebaranPage.tsx', 'w') as f:
    f.write(content)
