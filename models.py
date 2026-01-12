"""
数据库模型
"""
from datetime import datetime
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()


class BaseType(db.Model):
    """基台类型表"""
    __tablename__ = 'base_types'
    
    id = db.Column(db.Integer, primary_key=True)
    type_code = db.Column(db.String(50), unique=True, nullable=False, comment='类型编码')
    type_name = db.Column(db.String(100), nullable=False, comment='类型名称')
    description = db.Column(db.Text, comment='描述')
    created_at = db.Column(db.DateTime, default=datetime.now)
    updated_at = db.Column(db.DateTime, default=datetime.now, onupdate=datetime.now)
    
    # 关联
    stations = db.relationship('BaseStation', backref='base_type', lazy='dynamic')
    
    def to_dict(self):
        return {
            'id': self.id,
            'type_code': self.type_code,
            'type_name': self.type_name,
            'description': self.description,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M:%S') if self.created_at else None,
            'updated_at': self.updated_at.strftime('%Y-%m-%d %H:%M:%S') if self.updated_at else None,
            'station_count': self.stations.count()
        }


class BaseStation(db.Model):
    """基台信息表"""
    __tablename__ = 'base_stations'
    
    id = db.Column(db.Integer, primary_key=True)
    station_code = db.Column(db.String(50), unique=True, nullable=False, comment='基台编号')
    station_name = db.Column(db.String(100), nullable=False, comment='基台名称')
    type_id = db.Column(db.Integer, db.ForeignKey('base_types.id'), nullable=False, comment='类型ID')
    specification = db.Column(db.String(200), comment='规格')
    unit = db.Column(db.String(20), default='个', comment='单位')
    current_stock = db.Column(db.Integer, default=0, comment='当前库存')
    min_stock = db.Column(db.Integer, default=0, comment='最低库存预警')
    max_stock = db.Column(db.Integer, default=9999, comment='最高库存限制')
    location = db.Column(db.String(100), comment='存放位置')
    remark = db.Column(db.Text, comment='备注')
    status = db.Column(db.SmallInteger, default=1, comment='状态: 1-正常 0-停用')
    created_at = db.Column(db.DateTime, default=datetime.now)
    updated_at = db.Column(db.DateTime, default=datetime.now, onupdate=datetime.now)
    
    # 关联
    stock_in_records = db.relationship('StockInRecord', backref='station', lazy='dynamic')
    stock_out_records = db.relationship('StockOutRecord', backref='station', lazy='dynamic')
    
    def to_dict(self):
        return {
            'id': self.id,
            'station_code': self.station_code,
            'station_name': self.station_name,
            'type_id': self.type_id,
            'type_name': self.base_type.type_name if self.base_type else None,
            'type_code': self.base_type.type_code if self.base_type else None,
            'specification': self.specification,
            'unit': self.unit,
            'current_stock': self.current_stock,
            'min_stock': self.min_stock,
            'max_stock': self.max_stock,
            'location': self.location,
            'remark': self.remark,
            'status': self.status,
            'status_text': '正常' if self.status == 1 else '停用',
            'stock_warning': self.current_stock <= self.min_stock,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M:%S') if self.created_at else None,
            'updated_at': self.updated_at.strftime('%Y-%m-%d %H:%M:%S') if self.updated_at else None
        }


class StockInRecord(db.Model):
    """入库记录表"""
    __tablename__ = 'stock_in_records'
    
    id = db.Column(db.Integer, primary_key=True)
    record_no = db.Column(db.String(50), unique=True, nullable=False, comment='入库单号')
    station_id = db.Column(db.Integer, db.ForeignKey('base_stations.id'), nullable=False, comment='基台ID')
    quantity = db.Column(db.Integer, nullable=False, comment='入库数量')
    unit_price = db.Column(db.Numeric(10, 2), comment='单价')
    total_price = db.Column(db.Numeric(12, 2), comment='总价')
    supplier = db.Column(db.String(200), comment='供应商')
    operator = db.Column(db.String(50), comment='操作员')
    in_date = db.Column(db.Date, nullable=False, comment='入库日期')
    remark = db.Column(db.Text, comment='备注')
    created_at = db.Column(db.DateTime, default=datetime.now)
    
    def to_dict(self):
        return {
            'id': self.id,
            'record_no': self.record_no,
            'station_id': self.station_id,
            'station_code': self.station.station_code if self.station else None,
            'station_name': self.station.station_name if self.station else None,
            'type_name': self.station.base_type.type_name if self.station and self.station.base_type else None,
            'quantity': self.quantity,
            'unit': self.station.unit if self.station else '个',
            'unit_price': float(self.unit_price) if self.unit_price else None,
            'total_price': float(self.total_price) if self.total_price else None,
            'supplier': self.supplier,
            'operator': self.operator,
            'in_date': self.in_date.strftime('%Y-%m-%d') if self.in_date else None,
            'remark': self.remark,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M:%S') if self.created_at else None
        }


class StockOutRecord(db.Model):
    """出库记录表"""
    __tablename__ = 'stock_out_records'
    
    id = db.Column(db.Integer, primary_key=True)
    record_no = db.Column(db.String(50), unique=True, nullable=False, comment='出库单号')
    station_id = db.Column(db.Integer, db.ForeignKey('base_stations.id'), nullable=False, comment='基台ID')
    quantity = db.Column(db.Integer, nullable=False, comment='出库数量')
    receiver = db.Column(db.String(200), comment='领用人/部门')
    purpose = db.Column(db.String(500), comment='用途')
    operator = db.Column(db.String(50), comment='操作员')
    out_date = db.Column(db.Date, nullable=False, comment='出库日期')
    remark = db.Column(db.Text, comment='备注')
    created_at = db.Column(db.DateTime, default=datetime.now)
    
    def to_dict(self):
        return {
            'id': self.id,
            'record_no': self.record_no,
            'station_id': self.station_id,
            'station_code': self.station.station_code if self.station else None,
            'station_name': self.station.station_name if self.station else None,
            'type_name': self.station.base_type.type_name if self.station and self.station.base_type else None,
            'quantity': self.quantity,
            'unit': self.station.unit if self.station else '个',
            'receiver': self.receiver,
            'purpose': self.purpose,
            'operator': self.operator,
            'out_date': self.out_date.strftime('%Y-%m-%d') if self.out_date else None,
            'remark': self.remark,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M:%S') if self.created_at else None
        }


class OperationLog(db.Model):
    """操作日志表"""
    __tablename__ = 'operation_logs'
    
    id = db.Column(db.Integer, primary_key=True)
    operation_type = db.Column(db.String(50), nullable=False, comment='操作类型')
    target_table = db.Column(db.String(50), comment='目标表')
    target_id = db.Column(db.Integer, comment='目标ID')
    operation_desc = db.Column(db.Text, comment='操作描述')
    operator = db.Column(db.String(50), comment='操作员')
    ip_address = db.Column(db.String(50), comment='IP地址')
    created_at = db.Column(db.DateTime, default=datetime.now)
    
    def to_dict(self):
        return {
            'id': self.id,
            'operation_type': self.operation_type,
            'target_table': self.target_table,
            'target_id': self.target_id,
            'operation_desc': self.operation_desc,
            'operator': self.operator,
            'ip_address': self.ip_address,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M:%S') if self.created_at else None
        }

