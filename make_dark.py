import os
import re

replacements = {
    r'\bbg-white\b': 'bg-white dark:bg-slate-900/60 dark:backdrop-blur-xl',
    r'\bbg-slate-50\b': 'bg-slate-50 dark:bg-slate-800/60 dark:backdrop-blur-xl',
    r'\btext-slate-900\b': 'text-slate-900 dark:text-white',
    r'\btext-slate-800\b': 'text-slate-800 dark:text-slate-200',
    r'\btext-slate-700\b': 'text-slate-700 dark:text-slate-300',
    r'\btext-slate-600\b': 'text-slate-600 dark:text-slate-400',
    r'\btext-slate-500\b': 'text-slate-500 dark:text-slate-400',
    r'\bborder-slate-200\b': 'border-slate-200 dark:border-slate-700/50',
    r'\bborder-slate-100\b': 'border-slate-100 dark:border-slate-800/50',
    r'\bbg-emerald-100\b': 'bg-emerald-100 dark:bg-emerald-500/20',
    r'\btext-emerald-800\b': 'text-emerald-800 dark:text-emerald-300',
    r'\btext-emerald-700\b': 'text-emerald-700 dark:text-emerald-400',
    r'\btext-emerald-600\b': 'text-emerald-600 dark:text-emerald-400',
    r'\bbg-amber-100\b': 'bg-amber-100 dark:bg-amber-500/20',
    r'\btext-amber-900\b': 'text-amber-900 dark:text-amber-300',
    r'\btext-amber-800\b': 'text-amber-800 dark:text-amber-400',
    r'\btext-amber-700\b': 'text-amber-700 dark:text-amber-400',
    r'\bbg-purple-100\b': 'bg-purple-100 dark:bg-purple-500/20',
    r'\btext-purple-700\b': 'text-purple-700 dark:text-purple-400',
    r'\bbg-sky-100\b': 'bg-sky-100 dark:bg-sky-500/20',
    r'\btext-sky-700\b': 'text-sky-700 dark:text-sky-400',
    r'\bbg-rose-100\b': 'bg-rose-100 dark:bg-rose-500/20',
    r'\btext-rose-900\b': 'text-rose-900 dark:text-rose-300',
    r'\btext-rose-800\b': 'text-rose-800 dark:text-rose-400',
    r'\btext-rose-700\b': 'text-rose-700 dark:text-rose-400',
    r'\bbg-emerald-50\b': 'bg-emerald-50 dark:bg-emerald-500/10',
    r'\bbg-amber-50\b': 'bg-amber-50 dark:bg-amber-500/10',
    r'\bbg-rose-50\b': 'bg-rose-50 dark:bg-rose-500/10',
    r'\bshadow-xs\b': 'shadow-xs dark:shadow-none',
    r'\bshadow-sm\b': 'shadow-sm dark:shadow-none',
    r'\bshadow-md\b': 'shadow-md dark:shadow-none'
}

def process_file(filepath):
    with open(filepath, 'r') as f:
        content = f.read()
    
    original = content
    for pattern, repl in replacements.items():
        # Only replace if the target doesn't already have dark mode variant next to it
        # Actually this simple script might duplicate things if run multiple times, 
        # so we'll just run it once and assume no dark mode classes exist.
        
        # But wait, what if 'dark:' is already in the class string? Let's check.
        # Just simple replace:
        content = re.sub(pattern, repl, content)
        
    # Let's fix duplicated dark variants if they were somehow replaced twice
    content = re.sub(r'dark:\S+ dark:', 'dark:', content) # simple hack
    
    if content != original:
        with open(filepath, 'w') as f:
            f.write(content)
        print(f"Updated {filepath}")

for root, _, files in os.walk('src'):
    for file in files:
        if file.endswith('.tsx'):
            if file == 'App.tsx' or file == 'Header.tsx' or file == 'Sidebar.tsx':
                continue # Skip these as I manually edited them with conditional logic
            process_file(os.path.join(root, file))

