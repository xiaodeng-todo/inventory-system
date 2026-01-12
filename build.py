#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
打包脚本 - 将三类基台出入库系统打包成可执行文件
Build script - Package Base Station Inventory System

使用方法 / Usage:
    python build.py
"""
import os
import sys
import shutil
import subprocess
import platform

def main():
    print("=" * 50)
    print("  三类基台出入库系统 - 打包工具")
    print("  Base Station Inventory System - Build Tool")
    print("=" * 50)
    print()
    
    # 检测系统
    system = platform.system()
    print(f"[INFO] Operating System: {system}")
    
    # 检查并安装 PyInstaller
    try:
        import PyInstaller
        print(f"[OK] PyInstaller version: {PyInstaller.__version__}")
    except ImportError:
        print("[INFO] Installing PyInstaller...")
        subprocess.check_call([sys.executable, "-m", "pip", "install", "pyinstaller", "-q"])
        print("[OK] PyInstaller installed")
    
    # 当前目录
    base_dir = os.path.dirname(os.path.abspath(__file__))
    os.chdir(base_dir)
    print(f"[INFO] Working directory: {base_dir}")
    
    # 清理旧的构建文件
    for folder in ['build', 'dist']:
        if os.path.exists(folder):
            print(f"[INFO] Cleaning {folder}...")
            shutil.rmtree(folder)
    
    # 分隔符（Windows用分号，其他用冒号）
    sep = ';' if system == 'Windows' else ':'
    
    # 应用名称
    app_name = "BaseStationSystem" if system == 'Windows' else "基台出入库系统"
    
    # PyInstaller 参数
    cmd = [
        sys.executable, "-m", "PyInstaller",
        f"--name={app_name}",
        "--onedir",
        "--noconfirm",
        "--clean",
        f"--add-data=static{sep}static",
        "--hidden-import=flask",
        "--hidden-import=flask_cors", 
        "--hidden-import=flask_sqlalchemy",
        "--hidden-import=sqlalchemy.dialects.sqlite",
    ]
    
    # Windows 添加 windowed 模式（无控制台窗口）
    if system == 'Windows':
        cmd.append("--windowed")
    
    cmd.append("app.py")
    
    print()
    print("[INFO] Starting build process...")
    print("-" * 50)
    
    result = subprocess.run(cmd)
    
    if result.returncode == 0:
        # 创建数据目录和复制文件
        dist_dir = os.path.join(base_dir, "dist", app_name)
        data_dir = os.path.join(dist_dir, "data")
        
        if not os.path.exists(data_dir):
            os.makedirs(data_dir)
        
        # 复制配置文件
        for f in ["config.py", "models.py"]:
            src = os.path.join(base_dir, f)
            if os.path.exists(src):
                shutil.copy(src, dist_dir)
        
        print()
        print("=" * 50)
        print("  [SUCCESS] Build completed!")
        print("=" * 50)
        print()
        print(f"  Output: {dist_dir}")
        print()
        print("  How to use:")
        if system == 'Windows':
            print(f"    1. Go to dist\\{app_name} folder")
            print(f"    2. Double-click {app_name}.exe")
        else:
            print(f"    1. Go to dist/{app_name} folder")
            print(f"    2. Run ./{app_name}")
        print("    3. Browser will open automatically")
        print()
    else:
        print()
        print("[ERROR] Build failed! Check the error messages above.")
        sys.exit(1)


if __name__ == "__main__":
    main()
    input("Press Enter to exit...")

