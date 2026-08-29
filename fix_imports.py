import os
import re

for filename in ['src/pages/DataDesilPage.tsx', 'src/pages/DataPerdesaPage.tsx', 'src/pages/DataPerkecamatanPage.tsx']:
    with open(filename, 'r') as f:
        content = f.read()
    
    # Replace duplicate imports
    content = re.sub(r"import \{ exportToWord \} from '\.\./lib/wordExport';\s*import \{ exportToWord \} from '\.\./lib/wordExport';", "import { exportToWord } from '../lib/wordExport';", content)
    
    with open(filename, 'w') as f:
        f.write(content)
