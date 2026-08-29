import re

with open('src/pages/BackupRestorePage.tsx', 'r') as f:
    content = f.read()

# Fix handleExecuteRestore
new_execute = """  const handleExecuteRestore = async () => {
    if (!previewData || !previewData.isValid || !previewData.rawJson) {
      showToast('Pilih file backup JSON yang valid terlebih dahulu.', 'error');
      return;
    }

    try {
      setIsRestoring(true);
      const res = await api.restoreDB(previewData.rawJson, 'replace');
      showToast(res.message || 'Database berhasil dipulihkan!', 'success');
      
      // Reset restore preview
      setSelectedFile(null);
      setPreviewData(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      
      await onRefreshData();
      await loadStatsAndSnapshots();
    } catch (err: any) {
      showToast(err.message || 'Gagal memulihkan database', 'error');
    } finally {
      setIsRestoring(false);
    }
  };"""

content = re.sub(r'  const handleExecuteRestore = async \(\) => \{.*?^\s*};\n', new_execute + '\n', content, flags=re.MULTILINE | re.DOTALL)

# Replace return
new_return = """  return (
    <div className="space-y-6 text-slate-800" id="backup-restore-page">
      {/* Top Banner Header - Match image closely */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Backup &amp; Restore Database
          </h1>
          <div className="flex items-center space-x-2 text-slate-500 text-xs mt-1">
            <span className="text-blue-600 font-medium cursor-pointer">Dashboard</span>
            <span className="text-slate-400">&gt;</span>
            <span className="text-slate-500 font-medium">Pengaturan</span>
            <span className="text-slate-400">&gt;</span>
            <span className="text-slate-500 font-medium">Backup Database</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleCreateSnapshot}
            disabled={creatingSnapshot}
            className="px-4 py-2.5 bg-[#3b5998] hover:bg-blue-700 text-white rounded-lg text-sm font-bold shadow-sm transition-all flex items-center gap-2"
          >
            <Database className="w-4 h-4" />
            <span>{creatingSnapshot ? 'Menyimpan...' : 'Buat Cadangan'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column: Berkas Cadangan */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-slate-800 text-base">Berkas Cadangan</h3>
              <span className="bg-blue-50 text-blue-600 text-xs font-bold px-2.5 py-0.5 rounded-full">{snapshots.length}</span>
            </div>
            <div className="flex items-center gap-1.5 bg-slate-100/80 text-slate-600 px-3 py-1 rounded-full text-xs font-semibold">
              <Database className="w-3.5 h-3.5" />
              <span>perpustakaan_bireuen</span>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="text-slate-500 uppercase font-bold border-b border-slate-200 tracking-wider text-[10px]">
                <tr>
                  <th className="py-4 px-5 w-12">NO</th>
                  <th className="py-4 px-5">NAMA BERKAS</th>
                  <th className="py-4 px-5 w-24">UKURAN</th>
                  <th className="py-4 px-5 w-40">WAKTU DIBUAT</th>
                  <th className="py-4 px-5 text-center w-24">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {snapshots.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-slate-400">
                      Belum ada berkas cadangan.
                    </td>
                  </tr>
                ) : (
                  snapshots.map((snap, index) => (
                    <tr key={snap.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-4 px-5 text-slate-500">{index + 1}</td>
                      <td className="py-4 px-5 font-bold text-slate-800 flex items-center gap-2.5">
                        <div className="p-1 bg-[#4285f4] text-white rounded shrink-0">
                          <FileText className="w-3.5 h-3.5" />
                        </div>
                        <span className="truncate">{snap.filename.replace('.json', '.sql')}</span>
                      </td>
                      <td className="py-4 px-5">
                        <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded text-[10px] font-bold">
                          {snap.sizeFormatted}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-slate-500">
                        {new Date(snap.created_at).toLocaleString('en-GB').replace(',', '')}
                      </td>
                      <td className="py-4 px-5 text-center">
                        <div className="flex items-center justify-center gap-3">
                          <a 
                            href={`/api/backup/snapshots/download/${snap.filename}`}
                            download
                            className="text-[#4285f4] hover:text-blue-800 transition-colors"
                            title="Unduh"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                          <button
                            onClick={() => handleDeleteSnapshot(snap.filename)}
                            className="text-rose-500 hover:text-rose-700 transition-colors"
                            title="Hapus"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Restore */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <h3 className="font-bold text-slate-900 text-base mb-4 border-b border-slate-100 pb-4">Restore Database</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-2">
                  Berkas Cadangan (.sql) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="file"
                    accept=".json,.sql"
                    onChange={handleFileChange}
                    ref={fileInputRef}
                    className="block w-full text-xs text-slate-500
                      file:mr-3 file:py-2 file:px-4
                      file:rounded-lg file:border-0
                      file:text-xs file:font-medium
                      file:bg-slate-50 file:text-slate-700
                      file:border file:border-slate-200
                      hover:file:bg-slate-100
                      border border-slate-200 rounded-lg cursor-pointer bg-white"
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-2">
                  Ukuran maksimal 50 MB.
                </p>
              </div>

              <button
                onClick={handleExecuteRestore}
                disabled={isRestoring || !previewData?.isValid}
                className={`w-full py-2.5 rounded-lg text-sm font-bold shadow-sm transition-all flex items-center justify-center gap-2 ${
                  isRestoring || !previewData?.isValid
                    ? 'bg-rose-400 text-white cursor-not-allowed'
                    : 'bg-[#e24444] hover:bg-rose-700 text-white'
                }`}
              >
                <RefreshCw className={`w-4 h-4 ${isRestoring ? 'animate-spin' : ''}`} />
                <span>{isRestoring ? 'Memulihkan...' : 'Pulihkan Basis Data'}</span>
              </button>
            </div>
          </div>

          <div className="bg-[#fef4e2] border border-[#f5e3b9] p-4 rounded-xl flex gap-3 items-start shadow-sm">
            <AlertTriangle className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-[13px] font-bold text-amber-900 mb-1">Perhatian</h4>
              <p className="text-xs text-amber-800/90 leading-relaxed">
                Proses restore menimpa seluruh data yang ada. Pastikan Anda sudah membuat cadangan terbaru sebelum memulihkan dari berkas lain.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
"""

content = re.sub(r'  return \(.*', new_return, content, flags=re.MULTILINE | re.DOTALL)

with open('src/pages/BackupRestorePage.tsx', 'w') as f:
    f.write(content)

print("Replaced successfully")
