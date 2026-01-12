"""
配置文件
"""
import os
import sys

def get_base_path():
    """获取应用基础路径（支持打包后的exe）"""
    if getattr(sys, 'frozen', False):
        # 打包后的exe
        return os.path.dirname(sys.executable)
    else:
        # 开发环境
        return os.path.dirname(os.path.abspath(__file__))


class Config:
    """基础配置"""
    SECRET_KEY = 'base-station-inventory-secret-key-2024'
    
    # SQLite数据库配置（免安装，便于打包）
    BASE_PATH = get_base_path()
    DB_PATH = os.path.join(BASE_PATH, 'data', 'inventory.db')
    
    SQLALCHEMY_DATABASE_URI = f'sqlite:///{DB_PATH}'
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ECHO = False
    
    # JSON配置
    JSON_AS_ASCII = False


class DevelopmentConfig(Config):
    """开发环境配置"""
    DEBUG = True


class ProductionConfig(Config):
    """生产环境配置"""
    DEBUG = False


config = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'default': ProductionConfig
}

