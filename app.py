"""
三类基台出入库系统 - 主应用
"""
from datetime import datetime, date
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from sqlalchemy import func, text
from config import config
from models import db, BaseType, BaseStation, StockInRecord, StockOutRecord, OperationLog

app = Flask(__name__, static_folder='static', static_url_path='')
app.config.from_object(config['development'])
app.json.ensure_ascii = False  # 确保中文正确显示
CORS(app)
db.init_app(app)


def generate_record_no(prefix):
    """生成单据编号"""
    today = datetime.now().strftime('%Y%m%d')
    return f"{prefix}{today}{datetime.now().strftime('%H%M%S%f')[:10]}"


def log_operation(operation_type, target_table, target_id, operation_desc, operator=None):
    """记录操作日志"""
    log = OperationLog(
        operation_type=operation_type,
        target_table=target_table,
        target_id=target_id,
        operation_desc=operation_desc,
        operator=operator or '系统',
        ip_address=request.remote_addr
    )
    db.session.add(log)
    db.session.commit()


# ==================== 页面路由 ====================

@app.route('/')
def index():
    """首页"""
    return send_from_directory('static', 'index.html')


# ==================== 统计接口 ====================

@app.route('/api/dashboard/stats', methods=['GET'])
def get_dashboard_stats():
    """获取仪表盘统计数据"""
    try:
        # 基台总数
        total_stations = BaseStation.query.filter_by(status=1).count()
        
        # 库存总量
        total_stock = db.session.query(func.sum(BaseStation.current_stock)).filter(
            BaseStation.status == 1
        ).scalar() or 0
        
        # 今日入库
        today = date.today()
        today_in = db.session.query(func.sum(StockInRecord.quantity)).filter(
            StockInRecord.in_date == today
        ).scalar() or 0
        
        # 今日出库
        today_out = db.session.query(func.sum(StockOutRecord.quantity)).filter(
            StockOutRecord.out_date == today
        ).scalar() or 0
        
        # 库存预警数量
        warning_count = BaseStation.query.filter(
            BaseStation.status == 1,
            BaseStation.current_stock <= BaseStation.min_stock
        ).count()
        
        # 各类型库存统计
        type_stats = db.session.query(
            BaseType.type_name,
            func.sum(BaseStation.current_stock).label('stock')
        ).join(BaseStation, BaseStation.type_id == BaseType.id).filter(
            BaseStation.status == 1
        ).group_by(BaseType.id, BaseType.type_name).all()
        
        # 最近7天出入库趋势（兼容SQLite）
        from datetime import timedelta
        seven_days_ago = date.today() - timedelta(days=7)
        
        recent_in = db.session.query(
            StockInRecord.in_date,
            func.sum(StockInRecord.quantity).label('quantity')
        ).filter(
            StockInRecord.in_date >= seven_days_ago
        ).group_by(StockInRecord.in_date).all()
        
        recent_out = db.session.query(
            StockOutRecord.out_date,
            func.sum(StockOutRecord.quantity).label('quantity')
        ).filter(
            StockOutRecord.out_date >= seven_days_ago
        ).group_by(StockOutRecord.out_date).all()
        
        return jsonify({
            'code': 200,
            'data': {
                'total_stations': total_stations,
                'total_stock': int(total_stock),
                'today_in': int(today_in),
                'today_out': int(today_out),
                'warning_count': warning_count,
                'type_stats': [{'name': t[0], 'value': int(t[1] or 0)} for t in type_stats],
                'recent_in': [{'date': str(r[0]), 'quantity': int(r[1] or 0)} for r in recent_in],
                'recent_out': [{'date': str(r[0]), 'quantity': int(r[1] or 0)} for r in recent_out]
            }
        })
    except Exception as e:
        return jsonify({'code': 500, 'message': str(e)})


# ==================== 基台类型接口 ====================

@app.route('/api/types', methods=['GET'])
def get_types():
    """获取所有基台类型"""
    types = BaseType.query.all()
    return jsonify({
        'code': 200,
        'data': [t.to_dict() for t in types]
    })


@app.route('/api/types', methods=['POST'])
def add_type():
    """添加基台类型"""
    data = request.json
    try:
        base_type = BaseType(
            type_code=data['type_code'],
            type_name=data['type_name'],
            description=data.get('description', '')
        )
        db.session.add(base_type)
        db.session.commit()
        log_operation('添加', 'base_types', base_type.id, f'添加基台类型: {base_type.type_name}')
        return jsonify({'code': 200, 'message': '添加成功', 'data': base_type.to_dict()})
    except Exception as e:
        db.session.rollback()
        return jsonify({'code': 500, 'message': str(e)})


# ==================== 基台信息接口 ====================

@app.route('/api/stations', methods=['GET'])
def get_stations():
    """获取基台列表"""
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)
    keyword = request.args.get('keyword', '')
    type_id = request.args.get('type_id', type=int)
    status = request.args.get('status', type=int)
    
    query = BaseStation.query
    
    if keyword:
        query = query.filter(
            (BaseStation.station_code.contains(keyword)) |
            (BaseStation.station_name.contains(keyword))
        )
    if type_id:
        query = query.filter_by(type_id=type_id)
    if status is not None:
        query = query.filter_by(status=status)
    
    pagination = query.order_by(BaseStation.id.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    return jsonify({
        'code': 200,
        'data': {
            'items': [s.to_dict() for s in pagination.items],
            'total': pagination.total,
            'pages': pagination.pages,
            'current_page': page
        }
    })


@app.route('/api/stations/all', methods=['GET'])
def get_all_stations():
    """获取所有正常状态的基台（用于下拉选择）"""
    stations = BaseStation.query.filter_by(status=1).all()
    return jsonify({
        'code': 200,
        'data': [{'id': s.id, 'station_code': s.station_code, 
                  'station_name': s.station_name, 'current_stock': s.current_stock,
                  'unit': s.unit} for s in stations]
    })


@app.route('/api/stations', methods=['POST'])
def add_station():
    """添加基台"""
    data = request.json
    try:
        station = BaseStation(
            station_code=data['station_code'],
            station_name=data['station_name'],
            type_id=data['type_id'],
            specification=data.get('specification', ''),
            unit=data.get('unit', '个'),
            current_stock=data.get('current_stock', 0),
            min_stock=data.get('min_stock', 0),
            max_stock=data.get('max_stock', 9999),
            location=data.get('location', ''),
            remark=data.get('remark', ''),
            status=data.get('status', 1)
        )
        db.session.add(station)
        db.session.commit()
        log_operation('添加', 'base_stations', station.id, f'添加基台: {station.station_name}')
        return jsonify({'code': 200, 'message': '添加成功', 'data': station.to_dict()})
    except Exception as e:
        db.session.rollback()
        return jsonify({'code': 500, 'message': str(e)})


@app.route('/api/stations/<int:id>', methods=['PUT'])
def update_station(id):
    """更新基台信息"""
    station = BaseStation.query.get_or_404(id)
    data = request.json
    try:
        station.station_code = data.get('station_code', station.station_code)
        station.station_name = data.get('station_name', station.station_name)
        station.type_id = data.get('type_id', station.type_id)
        station.specification = data.get('specification', station.specification)
        station.unit = data.get('unit', station.unit)
        station.min_stock = data.get('min_stock', station.min_stock)
        station.max_stock = data.get('max_stock', station.max_stock)
        station.location = data.get('location', station.location)
        station.remark = data.get('remark', station.remark)
        station.status = data.get('status', station.status)
        db.session.commit()
        log_operation('更新', 'base_stations', station.id, f'更新基台: {station.station_name}')
        return jsonify({'code': 200, 'message': '更新成功', 'data': station.to_dict()})
    except Exception as e:
        db.session.rollback()
        return jsonify({'code': 500, 'message': str(e)})


@app.route('/api/stations/<int:id>', methods=['DELETE'])
def delete_station(id):
    """删除基台"""
    station = BaseStation.query.get_or_404(id)
    try:
        # 检查是否有关联记录
        if station.stock_in_records.count() > 0 or station.stock_out_records.count() > 0:
            return jsonify({'code': 400, 'message': '该基台存在出入库记录，无法删除'})
        station_name = station.station_name
        db.session.delete(station)
        db.session.commit()
        log_operation('删除', 'base_stations', id, f'删除基台: {station_name}')
        return jsonify({'code': 200, 'message': '删除成功'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'code': 500, 'message': str(e)})


# ==================== 入库接口 ====================

@app.route('/api/stock-in', methods=['GET'])
def get_stock_in_records():
    """获取入库记录"""
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)
    keyword = request.args.get('keyword', '')
    start_date = request.args.get('start_date', '')
    end_date = request.args.get('end_date', '')
    
    query = StockInRecord.query
    
    if keyword:
        query = query.join(BaseStation).filter(
            (StockInRecord.record_no.contains(keyword)) |
            (BaseStation.station_name.contains(keyword))
        )
    if start_date:
        query = query.filter(StockInRecord.in_date >= start_date)
    if end_date:
        query = query.filter(StockInRecord.in_date <= end_date)
    
    pagination = query.order_by(StockInRecord.id.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    return jsonify({
        'code': 200,
        'data': {
            'items': [r.to_dict() for r in pagination.items],
            'total': pagination.total,
            'pages': pagination.pages,
            'current_page': page
        }
    })


@app.route('/api/stock-in', methods=['POST'])
def add_stock_in():
    """添加入库记录"""
    data = request.json
    try:
        station = BaseStation.query.get_or_404(data['station_id'])
        quantity = int(data['quantity'])
        
        # 检查是否超过最高库存
        if station.current_stock + quantity > station.max_stock:
            return jsonify({'code': 400, 'message': f'入库后将超过最高库存限制({station.max_stock})'})
        
        unit_price = float(data.get('unit_price', 0)) if data.get('unit_price') else None
        total_price = unit_price * quantity if unit_price else None
        
        record = StockInRecord(
            record_no=generate_record_no('IN'),
            station_id=data['station_id'],
            quantity=quantity,
            unit_price=unit_price,
            total_price=total_price,
            supplier=data.get('supplier', ''),
            operator=data.get('operator', '系统'),
            in_date=datetime.strptime(data['in_date'], '%Y-%m-%d').date(),
            remark=data.get('remark', '')
        )
        
        # 更新库存
        station.current_stock += quantity
        
        db.session.add(record)
        db.session.commit()
        log_operation('入库', 'stock_in_records', record.id, 
                      f'入库: {station.station_name} x {quantity}')
        return jsonify({'code': 200, 'message': '入库成功', 'data': record.to_dict()})
    except Exception as e:
        db.session.rollback()
        return jsonify({'code': 500, 'message': str(e)})


# ==================== 出库接口 ====================

@app.route('/api/stock-out', methods=['GET'])
def get_stock_out_records():
    """获取出库记录"""
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)
    keyword = request.args.get('keyword', '')
    start_date = request.args.get('start_date', '')
    end_date = request.args.get('end_date', '')
    
    query = StockOutRecord.query
    
    if keyword:
        query = query.join(BaseStation).filter(
            (StockOutRecord.record_no.contains(keyword)) |
            (BaseStation.station_name.contains(keyword))
        )
    if start_date:
        query = query.filter(StockOutRecord.out_date >= start_date)
    if end_date:
        query = query.filter(StockOutRecord.out_date <= end_date)
    
    pagination = query.order_by(StockOutRecord.id.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    return jsonify({
        'code': 200,
        'data': {
            'items': [r.to_dict() for r in pagination.items],
            'total': pagination.total,
            'pages': pagination.pages,
            'current_page': page
        }
    })


@app.route('/api/stock-out', methods=['POST'])
def add_stock_out():
    """添加出库记录"""
    data = request.json
    try:
        station = BaseStation.query.get_or_404(data['station_id'])
        quantity = int(data['quantity'])
        
        # 检查库存是否充足
        if station.current_stock < quantity:
            return jsonify({'code': 400, 'message': f'库存不足，当前库存: {station.current_stock}'})
        
        record = StockOutRecord(
            record_no=generate_record_no('OUT'),
            station_id=data['station_id'],
            quantity=quantity,
            receiver=data.get('receiver', ''),
            purpose=data.get('purpose', ''),
            operator=data.get('operator', '系统'),
            out_date=datetime.strptime(data['out_date'], '%Y-%m-%d').date(),
            remark=data.get('remark', '')
        )
        
        # 更新库存
        station.current_stock -= quantity
        
        db.session.add(record)
        db.session.commit()
        log_operation('出库', 'stock_out_records', record.id, 
                      f'出库: {station.station_name} x {quantity}')
        return jsonify({'code': 200, 'message': '出库成功', 'data': record.to_dict()})
    except Exception as e:
        db.session.rollback()
        return jsonify({'code': 500, 'message': str(e)})


# ==================== 操作日志接口 ====================

@app.route('/api/logs', methods=['GET'])
def get_logs():
    """获取操作日志"""
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    
    pagination = OperationLog.query.order_by(OperationLog.id.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    return jsonify({
        'code': 200,
        'data': {
            'items': [l.to_dict() for l in pagination.items],
            'total': pagination.total,
            'pages': pagination.pages,
            'current_page': page
        }
    })


# ==================== 库存预警接口 ====================

@app.route('/api/warnings', methods=['GET'])
def get_warnings():
    """获取库存预警列表"""
    stations = BaseStation.query.filter(
        BaseStation.status == 1,
        BaseStation.current_stock <= BaseStation.min_stock
    ).all()
    
    return jsonify({
        'code': 200,
        'data': [s.to_dict() for s in stations]
    })


def init_database():
    """初始化数据库和默认数据"""
    import os
    from config import Config
    
    # 确保数据目录存在
    data_dir = os.path.dirname(Config.DB_PATH)
    if not os.path.exists(data_dir):
        os.makedirs(data_dir)
    
    with app.app_context():
        db.create_all()
        
        # 检查是否需要初始化默认数据
        if BaseType.query.count() == 0:
            # 添加默认类型
            types = [
                BaseType(type_code='TYPE_A', type_name='A类基台', description='A类基台 - 标准型'),
                BaseType(type_code='TYPE_B', type_name='B类基台', description='B类基台 - 增强型'),
                BaseType(type_code='TYPE_C', type_name='C类基台', description='C类基台 - 专业型'),
            ]
            for t in types:
                db.session.add(t)
            db.session.commit()
            
            # 添加示例基台
            stations = [
                BaseStation(station_code='BS-A-001', station_name='A类标准基台-1号', type_id=1, 
                           specification='100x50x30mm', unit='个', current_stock=50, min_stock=10, location='A区-01货架'),
                BaseStation(station_code='BS-A-002', station_name='A类标准基台-2号', type_id=1,
                           specification='120x60x35mm', unit='个', current_stock=30, min_stock=5, location='A区-02货架'),
                BaseStation(station_code='BS-B-001', station_name='B类增强基台-1号', type_id=2,
                           specification='150x70x40mm', unit='个', current_stock=25, min_stock=8, location='B区-01货架'),
                BaseStation(station_code='BS-B-002', station_name='B类增强基台-2号', type_id=2,
                           specification='180x80x45mm', unit='个', current_stock=40, min_stock=10, location='B区-02货架'),
                BaseStation(station_code='BS-C-001', station_name='C类专业基台-1号', type_id=3,
                           specification='200x100x50mm', unit='个', current_stock=15, min_stock=5, location='C区-01货架'),
                BaseStation(station_code='BS-C-002', station_name='C类专业基台-2号', type_id=3,
                           specification='250x120x60mm', unit='个', current_stock=20, min_stock=5, location='C区-02货架'),
            ]
            for s in stations:
                db.session.add(s)
            db.session.commit()
            print('数据库初始化完成！')


if __name__ == '__main__':
    import webbrowser
    import threading
    
    init_database()
    
    # 自动打开浏览器
    def open_browser():
        webbrowser.open('http://127.0.0.1:5001')
    
    threading.Timer(1.5, open_browser).start()
    
    print('='*50)
    print('  三类基台出入库系统 已启动')
    print('  访问地址: http://127.0.0.1:5001')
    print('  按 Ctrl+C 停止服务')
    print('='*50)
    
    app.run(host='0.0.0.0', port=5001, debug=False, use_reloader=False)

