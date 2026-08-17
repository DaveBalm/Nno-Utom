import os

def print_tree(startpath, exclude_dirs):
    tree_str = ""
    for root, dirs, files in os.walk(startpath):
        dirs[:] = [d for d in dirs if d not in exclude_dirs]
        level = root.replace(startpath, '').count(os.sep)
        indent = ' ' * 4 * (level)
        tree_str += f'{indent}{os.path.basename(root)}/\n'
        subindent = ' ' * 4 * (level + 1)
        for f in files:
            tree_str += f'{subindent}{f}\n'
    return tree_str

exclude = {'.git', 'node_modules', 'dist', '.wrangler', 'build', '.vite'}
tree = print_tree(r'c:\Users\hp\Downloads\Nno Utom', exclude)
with open('clean_tree.txt', 'w', encoding='utf-8') as f:
    f.write(tree)
