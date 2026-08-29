import re

with open('src/pages/DataPenerimaPage.tsx', 'r') as f:
    content = f.read()

# Let's wrap Download Data Dropdown, Export PDF, and Print/Cetak with role check
pattern = r"(          {/\* Download Data Dropdown \*/}.*?<span>Cetak Laporan</span>\s*</button>)"
replacement = r"""          {(user?.role === 'admin' || user?.role === 'petugas_kabupaten') && (
            <>
\1
            </>
          )}"""

content = re.sub(pattern, replacement, content, flags=re.DOTALL)

with open('src/pages/DataPenerimaPage.tsx', 'w') as f:
    f.write(content)

