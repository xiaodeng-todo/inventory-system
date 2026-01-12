#!/bin/bash
# 使用 Docker 在 Mac 上构建 Windows EXE
# 需要先安装 Docker Desktop

echo "================================================"
echo "  三类基台出入库系统 - Windows EXE 构建工具"
echo "  使用 Docker + Wine 方案"
echo "================================================"
echo ""

# 检查 Docker 是否运行
if ! docker info > /dev/null 2>&1; then
    echo "错误: Docker 未运行，请先启动 Docker Desktop"
    exit 1
fi

echo "[1/3] 拉取构建镜像..."
docker pull cdrx/pyinstaller-windows:python3

echo "[2/3] 开始构建..."
docker run --rm -v "$(pwd):/src" cdrx/pyinstaller-windows:python3 \
    "pip install flask flask-cors flask-sqlalchemy && \
     pyinstaller --name=基台出入库系统 --onedir --windowed --noconfirm --clean \
     --add-data=static:static \
     --hidden-import=flask \
     --hidden-import=flask_cors \
     --hidden-import=flask_sqlalchemy \
     --hidden-import=sqlalchemy.dialects.sqlite \
     app.py"

echo "[3/3] 复制配置文件..."
cp config.py "dist/windows/基台出入库系统/" 2>/dev/null || true
cp models.py "dist/windows/基台出入库系统/" 2>/dev/null || true
mkdir -p "dist/windows/基台出入库系统/data" 2>/dev/null || true

echo ""
echo "================================================"
echo "  构建完成！"
echo "  输出目录: dist/windows/基台出入库系统/"
echo "================================================"

