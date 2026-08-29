import re
with open('src/pages/DataPerkecamatanPage.tsx', 'r') as f:
    content = f.read()

content = content.replace("filteredPenerima.forEach", "kecPenerima.forEach")

with open('src/pages/DataPerkecamatanPage.tsx', 'w') as f:
    f.write(content)
