-- 三类基台出入库系统 数据库结构
-- 创建数据库
CREATE DATABASE IF NOT EXISTS base_station_inventory 
CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE base_station_inventory;

-- 基台类型表
CREATE TABLE IF NOT EXISTS base_types (
    id INT AUTO_INCREMENT PRIMARY KEY,
    type_code VARCHAR(50) NOT NULL UNIQUE COMMENT '类型编码',
    type_name VARCHAR(100) NOT NULL COMMENT '类型名称',
    description TEXT COMMENT '描述',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='基台类型表';

-- 基台信息表
CREATE TABLE IF NOT EXISTS base_stations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    station_code VARCHAR(50) NOT NULL UNIQUE COMMENT '基台编号',
    station_name VARCHAR(100) NOT NULL COMMENT '基台名称',
    type_id INT NOT NULL COMMENT '类型ID',
    specification VARCHAR(200) COMMENT '规格',
    unit VARCHAR(20) DEFAULT '个' COMMENT '单位',
    current_stock INT DEFAULT 0 COMMENT '当前库存',
    min_stock INT DEFAULT 0 COMMENT '最低库存预警',
    max_stock INT DEFAULT 9999 COMMENT '最高库存限制',
    location VARCHAR(100) COMMENT '存放位置',
    remark TEXT COMMENT '备注',
    status TINYINT DEFAULT 1 COMMENT '状态: 1-正常 0-停用',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (type_id) REFERENCES base_types(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='基台信息表';

-- 入库记录表
CREATE TABLE IF NOT EXISTS stock_in_records (
    id INT AUTO_INCREMENT PRIMARY KEY,
    record_no VARCHAR(50) NOT NULL UNIQUE COMMENT '入库单号',
    station_id INT NOT NULL COMMENT '基台ID',
    quantity INT NOT NULL COMMENT '入库数量',
    unit_price DECIMAL(10, 2) COMMENT '单价',
    total_price DECIMAL(12, 2) COMMENT '总价',
    supplier VARCHAR(200) COMMENT '供应商',
    operator VARCHAR(50) COMMENT '操作员',
    in_date DATE NOT NULL COMMENT '入库日期',
    remark TEXT COMMENT '备注',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (station_id) REFERENCES base_stations(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='入库记录表';

-- 出库记录表
CREATE TABLE IF NOT EXISTS stock_out_records (
    id INT AUTO_INCREMENT PRIMARY KEY,
    record_no VARCHAR(50) NOT NULL UNIQUE COMMENT '出库单号',
    station_id INT NOT NULL COMMENT '基台ID',
    quantity INT NOT NULL COMMENT '出库数量',
    receiver VARCHAR(200) COMMENT '领用人/部门',
    purpose VARCHAR(500) COMMENT '用途',
    operator VARCHAR(50) COMMENT '操作员',
    out_date DATE NOT NULL COMMENT '出库日期',
    remark TEXT COMMENT '备注',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (station_id) REFERENCES base_stations(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='出库记录表';

-- 操作日志表
CREATE TABLE IF NOT EXISTS operation_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    operation_type VARCHAR(50) NOT NULL COMMENT '操作类型',
    target_table VARCHAR(50) COMMENT '目标表',
    target_id INT COMMENT '目标ID',
    operation_desc TEXT COMMENT '操作描述',
    operator VARCHAR(50) COMMENT '操作员',
    ip_address VARCHAR(50) COMMENT 'IP地址',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='操作日志表';

-- 插入默认的三类基台类型
INSERT INTO base_types (type_code, type_name, description) VALUES
('TYPE_A', 'A类基台', 'A类基台 - 标准型'),
('TYPE_B', 'B类基台', 'B类基台 - 增强型'),
('TYPE_C', 'C类基台', 'C类基台 - 专业型');

-- 插入一些示例基台数据
INSERT INTO base_stations (station_code, station_name, type_id, specification, unit, current_stock, min_stock, location) VALUES
('BS-A-001', 'A类标准基台-1号', 1, '100x50x30mm', '个', 50, 10, 'A区-01货架'),
('BS-A-002', 'A类标准基台-2号', 1, '120x60x35mm', '个', 30, 5, 'A区-02货架'),
('BS-B-001', 'B类增强基台-1号', 2, '150x70x40mm', '个', 25, 8, 'B区-01货架'),
('BS-B-002', 'B类增强基台-2号', 2, '180x80x45mm', '个', 40, 10, 'B区-02货架'),
('BS-C-001', 'C类专业基台-1号', 3, '200x100x50mm', '个', 15, 5, 'C区-01货架'),
('BS-C-002', 'C类专业基台-2号', 3, '250x120x60mm', '个', 20, 5, 'C区-02货架');

