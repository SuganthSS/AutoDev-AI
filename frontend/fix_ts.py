import os
import re

files = [
    "src/components/layout/Header.tsx",
    "src/components/layout/Sidebar.tsx",
    "src/components/workspace/BuildConsole.tsx",
    "src/components/workspace/ChatPanel.tsx",
    "src/components/workspace/CodeEditor.tsx",
    "src/components/workspace/FileExplorer.tsx",
    "src/components/workspace/PreviewPanel.tsx",
    "src/pages/DashboardPage.tsx",
    "src/pages/GenerationPage.tsx",
    "src/pages/LoginPage.tsx",
    "src/pages/RegisterPage.tsx",
    "src/pages/WorkspacePage.tsx"
]

def process_file(filepath):
    if not os.path.exists(filepath):
        print(f"File not found: {filepath}")
        return
        
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
        
    # 1. Add StoreState import if not present
    if "import { useStore }" in content and "StoreState" not in content:
        content = content.replace(
            "import { useStore } from '@/store/useStore';",
            "import { useStore, type StoreState } from '@/store/useStore';"
        )
        content = content.replace(
            "import { useStore } from './store/useStore';",
            "import { useStore, type StoreState } from './store/useStore';"
        )
        
    # 2. Fix useStore((state) =>
    content = content.replace("useStore((state) =>", "useStore((state: StoreState) =>")
    content = content.replace("useStore((state ) =>", "useStore((state: StoreState) =>")
    
    # 3. Fix onChange={(e) =>
    content = content.replace("onChange={(e) =>", "onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>")
    
    # 4. Fix onSubmit={(e) =>
    content = content.replace("onSubmit={(e) =>", "onSubmit={(e: React.FormEvent<HTMLFormElement>) =>")
    
    # 5. Fix common .map parameters
    content = content.replace(".map((msg, i)", ".map((msg: any, i: number)")
    content = content.replace(".map((node, i)", ".map((node: any, i: number)")
    content = content.replace(".map((task, i)", ".map((task: any, i: number)")
    content = content.replace(".map((file, i)", ".map((file: any, i: number)")
    content = content.replace(".map((log, i)", ".map((log: string, i: number)")
    content = content.replace(".map((child, i)", ".map((child: any, i: number)")
    content = content.replace(".map((item, i)", ".map((item: any, i: number)")
    content = content.replace(".map((feature, i)", ".map((feature: any, i: number)")
    content = content.replace(".map((entity, i)", ".map((entity: any, i: number)")
    content = content.replace(".map((assump, i)", ".map((assump: any, i: number)")
    content = content.replace(".map((lang) =>", ".map((lang: string) =>")
    content = content.replace(".map((s)", ".map((s: string)")
    
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)
        
    print(f"Processed: {filepath}")

for f in files:
    process_file(f)
