import os
import re

def process_file(filepath):
    with open(filepath, 'r') as f:
        content = f.read()
    
    original = content
    content = content.replace('bg-white dark:backdrop-blur-xl', 'bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl')
    content = content.replace('bg-slate-50 dark:backdrop-blur-xl', 'bg-slate-50 dark:bg-slate-800/50 dark:backdrop-blur-xl')
    
    if content != original:
        with open(filepath, 'w') as f:
            f.write(content)
        print(f"Fixed {filepath}")

for root, _, files in os.walk('src'):
    for file in files:
        if file.endswith('.tsx'):
            process_file(os.path.join(root, file))

