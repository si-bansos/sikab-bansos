import re
with open('src/App.tsx', 'r') as f:
    content = f.read()

content = content.replace("<DataPerkecamatanPage \n              settings={settings}", "<DataPerkecamatanPage \n              user={user}\n              settings={settings}")
content = content.replace("<DataDesilPage \n              settings={settings}", "<DataDesilPage \n              user={user}\n              settings={settings}")

with open('src/App.tsx', 'w') as f:
    f.write(content)
