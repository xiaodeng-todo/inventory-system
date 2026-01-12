#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
打包脚本 - 将三类基台出入库系统打包成exe
"""
import os
import sys
import shutil
import subprocess

def main():
    print("=" * 50)
    print("  三类基台出入库系统 打包工具")
    print("=" * 50)
    
    # 检查 PyInstaller
    try:
        import PyInstaller
        print(f"✓ PyInstaller 版本: {PyInstaller.__version__}")
    except ImportError:
        print("正在安装 PyInstaller...")
        subprocess.check_call([sys.executable, "-m", "pip", "install", "pyinstaller"])
        print("✓ PyInstaller 安装完成")
    
    # 当前目录
    base_dir = os.path.dirname(os.path.abspath(__file__))
    os.chdir(base_dir)
    
    # 清理旧的构建文件
    for folder in ['build', 'dist']:
        if os.path.exists(folder):
            print(f"清理 {folder} 目录...")
            shutil.rmtree(folder)
    
    # PyInstaller 参数
    cmd = [
        sys.executable, "-m", "PyInstaller",
        "--name=三类基台出入库系统",
        "--onedir",  # 打包成目录
        "--windowed",  # 无控制台窗口（Windows）
        "--noconfirm",
        "--clean",
        # 添加静态文件
        f"--add-data=static{os.pathsep}static",
        # 图标（如果有的话）
        # "--icon=icon.ico",
        # 隐藏导入
        "--hidden-import=flask",
        "--hidden-import=flask_cors",
        "--hidden-import=flask_sqlalchemy",
        "--hidden-import=sqlalchemy.dialects.sqlite",
        # 主程序
        "app.py"
    ]
    
    print("\n开始打包...")
    print("命令:", " ".join(cmd))
    print("\n" + "-" * 50)
    
    result = subprocess.run(cmd)
    
    if result.returncode == 0:
        # 创建数据目录
        dist_dir = os.path.join(base_dir, "dist", "三类基台出入库系统")
        data_dir = os.path.join(dist_dir, "data")
        if not os.path.exists(data_dir):
            os.makedirs(data_dir)
        
        # 复制配置文件
        shutil.copy("config.py", dist_dir)
        shutil.copy("models.py", dist_dir)
        
        print("\n" + "=" * 50)
        print("  ✓ 打包成功！")
        print("=" * 50)
        print(f"\n输出目录: {dist_dir}")
        print("\n使用方法:")
        print("  1. 进入 dist/三类基台出入库系统 目录")
        print("  2. 双击运行 '三类基台出入库系统.exe'")
        print("  3. 浏览器会自动打开系统界面")
        print("\n提示: 可以将整个 '三类基台出入库系统' 文件夹复制到其他电脑使用")
    else:
        print("\n✗ 打包失败，请检查错误信息")
        sys.exit(1)


if __name__ == "__main__":
    main()

