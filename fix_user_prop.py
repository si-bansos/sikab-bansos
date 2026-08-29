import re
with open('src/pages/DataPerdesaPage.tsx', 'r') as f:
    content = f.read()

content = content.replace("  penerimaList,\n  onSelectBeneficiaryDetail\n})", "  penerimaList,\n  user,\n  onSelectBeneficiaryDetail\n})")

# Let's also import User correctly
content = content.replace("user?: any;", "user?: User;")
content = content.replace("PenerimaBansos, PengaturanSistem } from '../types';", "PenerimaBansos, PengaturanSistem, User } from '../types';")

with open('src/pages/DataPerdesaPage.tsx', 'w') as f:
    f.write(content)
