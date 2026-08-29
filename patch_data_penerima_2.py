import re
with open('src/pages/DataPenerimaPage.tsx', 'r') as f:
    content = f.read()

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
                    <button
                      onClick={() => {
                        handleExportCSV();"""

content = content.replace("                    <div className=\"h-px bg-slate-100\"></div>\n                    <button\n                      onClick={() => {\n                        handleExportCSV();", dropdown_button)

with open('src/pages/DataPenerimaPage.tsx', 'w') as f:
    f.write(content)
