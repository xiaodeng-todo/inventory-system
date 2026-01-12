/**
 * 三类基台出入库系统 - 前端主应用
 */

// ==================== 全局状态 ====================
let currentPage = 'dashboard';
let stationTypes = [];

// ==================== 初始化 ====================
document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    updateTime();
    setInterval(updateTime, 1000);
    loadPage('dashboard');
    loadTypes();
});

/**
 * 初始化导航
 */
function initNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const page = item.dataset.page;
            
            // 更新导航状态
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');
            
            // 加载页面
            loadPage(page);
        });
    });
}

/**
 * 更新时间显示
 */
function updateTime() {
    const now = new Date();
    const timeStr = now.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
    });
    document.getElementById('currentTime').textContent = timeStr;
}

/**
 * 加载基台类型
 */
async function loadTypes() {
    try {
        stationTypes = await api.getTypes();
    } catch (error) {
        console.error('加载类型失败:', error);
    }
}

/**
 * 加载页面
 */
function loadPage(page) {
    currentPage = page;
    const titleMap = {
        'dashboard': '数据看板',
        'stations': '基台管理',
        'stock-in': '入库管理',
        'stock-out': '出库管理',
        'warnings': '库存预警',
        'logs': '操作日志'
    };
    
    document.getElementById('pageTitle').textContent = titleMap[page] || page;
    
    const loaders = {
        'dashboard': renderDashboard,
        'stations': renderStations,
        'stock-in': renderStockIn,
        'stock-out': renderStockOut,
        'warnings': renderWarnings,
        'logs': renderLogs
    };
    
    if (loaders[page]) {
        loaders[page]();
    }
}

/**
 * 刷新当前页面
 */
function refreshCurrentPage() {
    loadPage(currentPage);
    showToast('刷新成功', 'success');
}

// ==================== 仪表盘页面 ====================

async function renderDashboard() {
    const wrapper = document.getElementById('contentWrapper');
    wrapper.innerHTML = '<div class="loading"><div class="loading-spinner"></div></div>';
    
    try {
        const stats = await api.getDashboardStats();
        
        wrapper.innerHTML = `
            <!-- 统计卡片 -->
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-icon blue">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M20 7h-9M14 17H5"/>
                            <circle cx="17" cy="17" r="3"/>
                            <circle cx="7" cy="7" r="3"/>
                        </svg>
                    </div>
                    <div class="stat-content">
                        <div class="stat-label">基台种类</div>
                        <div class="stat-value">${stats.total_stations}</div>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon green">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                            <path d="M2 17l10 5 10-5"/>
                            <path d="M2 12l10 5 10-5"/>
                        </svg>
                    </div>
                    <div class="stat-content">
                        <div class="stat-label">库存总量</div>
                        <div class="stat-value">${stats.total_stock.toLocaleString()}</div>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon yellow">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M12 5v14M19 12l-7 7-7-7"/>
                        </svg>
                    </div>
                    <div class="stat-content">
                        <div class="stat-label">今日入库</div>
                        <div class="stat-value">${stats.today_in}</div>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon ${stats.warning_count > 0 ? 'red' : 'blue'}">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M12 19V5M5 12l7-7 7 7"/>
                        </svg>
                    </div>
                    <div class="stat-content">
                        <div class="stat-label">今日出库</div>
                        <div class="stat-value">${stats.today_out}</div>
                    </div>
                </div>
            </div>
            
            <!-- 图表区域 -->
            <div class="charts-grid">
                <div class="card">
                    <div class="card-header">
                        <h3 class="card-title">各类型库存分布</h3>
                    </div>
                    <div class="card-body">
                        <div class="type-stats" id="typeStats">
                            ${renderTypeStats(stats.type_stats)}
                        </div>
                    </div>
                </div>
                <div class="card">
                    <div class="card-header">
                        <h3 class="card-title">库存预警</h3>
                        <span class="status-tag ${stats.warning_count > 0 ? 'danger' : 'success'}">
                            ${stats.warning_count > 0 ? `${stats.warning_count} 项预警` : '库存正常'}
                        </span>
                    </div>
                    <div class="card-body">
                        <div id="warningPreview"></div>
                    </div>
                </div>
            </div>
        `;
        
        // 加载预警预览
        loadWarningPreview();
        
    } catch (error) {
        wrapper.innerHTML = `<div class="empty-state"><p>加载失败: ${error.message}</p></div>`;
    }
}

function renderTypeStats(typeStats) {
    if (!typeStats || typeStats.length === 0) {
        return '<p style="color: var(--text-muted);">暂无数据</p>';
    }
    
    const total = typeStats.reduce((sum, t) => sum + t.value, 0);
    const colors = ['var(--info)', 'var(--success)', 'var(--warning)', 'var(--danger)'];
    
    return `
        <div style="display: flex; flex-direction: column; gap: 16px;">
            ${typeStats.map((t, i) => {
                const percent = total > 0 ? ((t.value / total) * 100).toFixed(1) : 0;
                return `
                    <div style="display: flex; align-items: center; gap: 16px;">
                        <div style="width: 100px; font-size: 14px; color: var(--text-secondary);">${t.name}</div>
                        <div style="flex: 1; height: 24px; background: var(--bg-tertiary); border-radius: 12px; overflow: hidden;">
                            <div style="width: ${percent}%; height: 100%; background: ${colors[i % colors.length]}; border-radius: 12px; display: flex; align-items: center; padding-left: 12px; min-width: 60px;">
                                <span style="font-size: 12px; font-weight: 600; color: white;">${t.value}</span>
                            </div>
                        </div>
                        <div style="width: 50px; text-align: right; font-size: 13px; color: var(--text-muted);">${percent}%</div>
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

async function loadWarningPreview() {
    try {
        const warnings = await api.getWarnings();
        const container = document.getElementById('warningPreview');
        
        if (warnings.length === 0) {
            container.innerHTML = `
                <div style="text-align: center; padding: 40px; color: var(--text-muted);">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 48px; height: 48px; margin-bottom: 12px; color: var(--success);">
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                        <polyline points="22 4 12 14.01 9 11.01"/>
                    </svg>
                    <p>所有库存正常，无预警</p>
                </div>
            `;
        } else {
            container.innerHTML = `
                <div style="display: flex; flex-direction: column; gap: 12px; max-height: 200px; overflow-y: auto;">
                    ${warnings.slice(0, 5).map(w => `
                        <div style="display: flex; align-items: center; justify-content: space-between; padding: 12px; background: rgba(255, 71, 87, 0.1); border-radius: 8px; border-left: 3px solid var(--danger);">
                            <div>
                                <div style="font-weight: 500;">${w.station_name}</div>
                                <div style="font-size: 12px; color: var(--text-muted);">${w.type_name}</div>
                            </div>
                            <div style="text-align: right;">
                                <div style="color: var(--danger); font-weight: 600;">${w.current_stock} ${w.unit}</div>
                                <div style="font-size: 12px; color: var(--text-muted);">最低: ${w.min_stock}</div>
                            </div>
                        </div>
                    `).join('')}
                    ${warnings.length > 5 ? `<p style="text-align: center; color: var(--text-muted); font-size: 13px;">还有 ${warnings.length - 5} 项预警...</p>` : ''}
                </div>
            `;
        }
    } catch (error) {
        console.error('加载预警失败:', error);
    }
}

// ==================== 基台管理页面 ====================

let stationsPage = 1;

async function renderStations() {
    const wrapper = document.getElementById('contentWrapper');
    wrapper.innerHTML = `
        <div class="toolbar">
            <div class="search-box">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="11" cy="11" r="8"/>
                    <path d="M21 21l-4.35-4.35"/>
                </svg>
                <input type="text" id="stationSearch" placeholder="搜索基台编号或名称..." onkeyup="searchStations(event)">
            </div>
            <div class="filter-group">
                <select class="filter-select" id="typeFilter" onchange="loadStationsList()">
                    <option value="">所有类型</option>
                    ${stationTypes.map(t => `<option value="${t.id}">${t.type_name}</option>`).join('')}
                </select>
                <select class="filter-select" id="statusFilter" onchange="loadStationsList()">
                    <option value="">所有状态</option>
                    <option value="1">正常</option>
                    <option value="0">停用</option>
                </select>
            </div>
            <button class="btn btn-primary" onclick="showAddStationModal()">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="12" y1="5" x2="12" y2="19"/>
                    <line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
                新增基台
            </button>
        </div>
        <div class="card">
            <div class="card-body" id="stationsTableContainer">
                <div class="loading"><div class="loading-spinner"></div></div>
            </div>
        </div>
    `;
    
    loadStationsList();
}

async function loadStationsList() {
    const container = document.getElementById('stationsTableContainer');
    
    try {
        const keyword = document.getElementById('stationSearch')?.value || '';
        const typeId = document.getElementById('typeFilter')?.value || '';
        const status = document.getElementById('statusFilter')?.value || '';
        
        const data = await api.getStations({
            page: stationsPage,
            per_page: 10,
            keyword,
            type_id: typeId,
            status
        });
        
        if (data.items.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M20 7h-9M14 17H5"/>
                        <circle cx="17" cy="17" r="3"/>
                        <circle cx="7" cy="7" r="3"/>
                    </svg>
                    <h3>暂无数据</h3>
                    <p>点击"新增基台"添加第一个基台</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = `
            <div class="table-container">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>基台编号</th>
                            <th>基台名称</th>
                            <th>类型</th>
                            <th>规格</th>
                            <th>当前库存</th>
                            <th>存放位置</th>
                            <th>状态</th>
                            <th>操作</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.items.map(s => `
                            <tr>
                                <td><strong>${s.station_code}</strong></td>
                                <td>${s.station_name}</td>
                                <td><span class="status-tag info">${s.type_name}</span></td>
                                <td>${s.specification || '-'}</td>
                                <td class="${s.stock_warning ? 'stock-warning' : ''}">
                                    ${s.current_stock} ${s.unit}
                                    ${s.stock_warning ? '<span title="库存预警">⚠️</span>' : ''}
                                </td>
                                <td>${s.location || '-'}</td>
                                <td>
                                    <span class="status-tag ${s.status === 1 ? 'success' : 'warning'}">
                                        ${s.status_text}
                                    </span>
                                </td>
                                <td class="actions">
                                    <button class="btn btn-secondary btn-sm" onclick="showEditStationModal(${s.id})">编辑</button>
                                    <button class="btn btn-danger btn-sm" onclick="deleteStation(${s.id}, '${s.station_name}')">删除</button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            ${renderPagination(data, 'stationsPage', 'loadStationsList')}
        `;
    } catch (error) {
        container.innerHTML = `<div class="empty-state"><p>加载失败: ${error.message}</p></div>`;
    }
}

function searchStations(event) {
    if (event.key === 'Enter') {
        stationsPage = 1;
        loadStationsList();
    }
}

function showAddStationModal() {
    const modal = document.getElementById('modal');
    document.getElementById('modalTitle').textContent = '新增基台';
    document.getElementById('modalBody').innerHTML = `
        <form id="stationForm">
            <div class="form-row">
                <div class="form-group">
                    <label class="form-label">基台编号 <span class="required">*</span></label>
                    <input type="text" class="form-input" name="station_code" required placeholder="如: BS-A-001">
                </div>
                <div class="form-group">
                    <label class="form-label">基台名称 <span class="required">*</span></label>
                    <input type="text" class="form-input" name="station_name" required placeholder="请输入基台名称">
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label class="form-label">基台类型 <span class="required">*</span></label>
                    <select class="form-select" name="type_id" required>
                        <option value="">请选择类型</option>
                        ${stationTypes.map(t => `<option value="${t.id}">${t.type_name}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label">规格</label>
                    <input type="text" class="form-input" name="specification" placeholder="如: 100x50x30mm">
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label class="form-label">单位</label>
                    <input type="text" class="form-input" name="unit" value="个" placeholder="个">
                </div>
                <div class="form-group">
                    <label class="form-label">初始库存</label>
                    <input type="number" class="form-input" name="current_stock" value="0" min="0">
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label class="form-label">最低库存预警</label>
                    <input type="number" class="form-input" name="min_stock" value="0" min="0">
                </div>
                <div class="form-group">
                    <label class="form-label">最高库存限制</label>
                    <input type="number" class="form-input" name="max_stock" value="9999" min="0">
                </div>
            </div>
            <div class="form-group">
                <label class="form-label">存放位置</label>
                <input type="text" class="form-input" name="location" placeholder="如: A区-01货架">
            </div>
            <div class="form-group">
                <label class="form-label">备注</label>
                <textarea class="form-textarea" name="remark" placeholder="备注信息"></textarea>
            </div>
            <div class="modal-footer" style="margin: 0 -24px -24px; padding: 16px 24px; border-top: 1px solid var(--border-color);">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">取消</button>
                <button type="submit" class="btn btn-primary">确定添加</button>
            </div>
        </form>
    `;
    
    document.getElementById('stationForm').onsubmit = async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData);
        data.type_id = parseInt(data.type_id);
        data.current_stock = parseInt(data.current_stock) || 0;
        data.min_stock = parseInt(data.min_stock) || 0;
        data.max_stock = parseInt(data.max_stock) || 9999;
        
        try {
            await api.addStation(data);
            showToast('添加成功', 'success');
            closeModal();
            loadStationsList();
        } catch (error) {
            showToast(error.message, 'error');
        }
    };
    
    openModal();
}

async function showEditStationModal(id) {
    try {
        const data = await api.getStations({ page: 1, per_page: 100 });
        const station = data.items.find(s => s.id === id);
        if (!station) {
            showToast('找不到该基台', 'error');
            return;
        }
        
        document.getElementById('modalTitle').textContent = '编辑基台';
        document.getElementById('modalBody').innerHTML = `
            <form id="editStationForm">
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">基台编号 <span class="required">*</span></label>
                        <input type="text" class="form-input" name="station_code" required value="${station.station_code}">
                    </div>
                    <div class="form-group">
                        <label class="form-label">基台名称 <span class="required">*</span></label>
                        <input type="text" class="form-input" name="station_name" required value="${station.station_name}">
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">基台类型 <span class="required">*</span></label>
                        <select class="form-select" name="type_id" required>
                            ${stationTypes.map(t => `<option value="${t.id}" ${t.id === station.type_id ? 'selected' : ''}>${t.type_name}</option>`).join('')}
                        </select>
                    </div>
                    <div class="form-group">
                        <label class="form-label">规格</label>
                        <input type="text" class="form-input" name="specification" value="${station.specification || ''}">
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">单位</label>
                        <input type="text" class="form-input" name="unit" value="${station.unit || '个'}">
                    </div>
                    <div class="form-group">
                        <label class="form-label">当前库存</label>
                        <input type="number" class="form-input" value="${station.current_stock}" disabled>
                        <small style="color: var(--text-muted); font-size: 12px;">库存通过出入库操作变更</small>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">最低库存预警</label>
                        <input type="number" class="form-input" name="min_stock" value="${station.min_stock}" min="0">
                    </div>
                    <div class="form-group">
                        <label class="form-label">最高库存限制</label>
                        <input type="number" class="form-input" name="max_stock" value="${station.max_stock}" min="0">
                    </div>
                </div>
                <div class="form-group">
                    <label class="form-label">存放位置</label>
                    <input type="text" class="form-input" name="location" value="${station.location || ''}">
                </div>
                <div class="form-group">
                    <label class="form-label">状态</label>
                    <select class="form-select" name="status">
                        <option value="1" ${station.status === 1 ? 'selected' : ''}>正常</option>
                        <option value="0" ${station.status === 0 ? 'selected' : ''}>停用</option>
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label">备注</label>
                    <textarea class="form-textarea" name="remark">${station.remark || ''}</textarea>
                </div>
                <div class="modal-footer" style="margin: 0 -24px -24px; padding: 16px 24px; border-top: 1px solid var(--border-color);">
                    <button type="button" class="btn btn-secondary" onclick="closeModal()">取消</button>
                    <button type="submit" class="btn btn-primary">保存修改</button>
                </div>
            </form>
        `;
        
        document.getElementById('editStationForm').onsubmit = async (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const updateData = Object.fromEntries(formData);
            updateData.type_id = parseInt(updateData.type_id);
            updateData.min_stock = parseInt(updateData.min_stock) || 0;
            updateData.max_stock = parseInt(updateData.max_stock) || 9999;
            updateData.status = parseInt(updateData.status);
            
            try {
                await api.updateStation(id, updateData);
                showToast('保存成功', 'success');
                closeModal();
                loadStationsList();
            } catch (error) {
                showToast(error.message, 'error');
            }
        };
        
        openModal();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

async function deleteStation(id, name) {
    if (!confirm(`确定要删除基台"${name}"吗？此操作不可恢复。`)) {
        return;
    }
    
    try {
        await api.deleteStation(id);
        showToast('删除成功', 'success');
        loadStationsList();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// ==================== 入库管理页面 ====================

let stockInPage = 1;

async function renderStockIn() {
    const wrapper = document.getElementById('contentWrapper');
    wrapper.innerHTML = `
        <div class="toolbar">
            <div class="search-box">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="11" cy="11" r="8"/>
                    <path d="M21 21l-4.35-4.35"/>
                </svg>
                <input type="text" id="stockInSearch" placeholder="搜索单号或基台名称..." onkeyup="searchStockIn(event)">
            </div>
            <div class="filter-group">
                <input type="date" class="form-input" id="stockInStartDate" style="width: 150px;" onchange="loadStockInList()">
                <span style="color: var(--text-muted);">至</span>
                <input type="date" class="form-input" id="stockInEndDate" style="width: 150px;" onchange="loadStockInList()">
            </div>
            <button class="btn btn-primary" onclick="showAddStockInModal()">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M12 5v14M19 12l-7 7-7-7"/>
                </svg>
                新增入库
            </button>
        </div>
        <div class="card">
            <div class="card-body" id="stockInTableContainer">
                <div class="loading"><div class="loading-spinner"></div></div>
            </div>
        </div>
    `;
    
    loadStockInList();
}

async function loadStockInList() {
    const container = document.getElementById('stockInTableContainer');
    
    try {
        const keyword = document.getElementById('stockInSearch')?.value || '';
        const startDate = document.getElementById('stockInStartDate')?.value || '';
        const endDate = document.getElementById('stockInEndDate')?.value || '';
        
        const data = await api.getStockInRecords({
            page: stockInPage,
            per_page: 10,
            keyword,
            start_date: startDate,
            end_date: endDate
        });
        
        if (data.items.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M12 5v14M19 12l-7 7-7-7"/>
                    </svg>
                    <h3>暂无入库记录</h3>
                    <p>点击"新增入库"添加入库记录</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = `
            <div class="table-container">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>入库单号</th>
                            <th>基台名称</th>
                            <th>类型</th>
                            <th>入库数量</th>
                            <th>单价</th>
                            <th>总价</th>
                            <th>供应商</th>
                            <th>入库日期</th>
                            <th>操作员</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.items.map(r => `
                            <tr>
                                <td><strong>${r.record_no}</strong></td>
                                <td>${r.station_name}</td>
                                <td><span class="status-tag info">${r.type_name}</span></td>
                                <td style="color: var(--success); font-weight: 600;">+${r.quantity} ${r.unit}</td>
                                <td>${r.unit_price ? '¥' + r.unit_price.toFixed(2) : '-'}</td>
                                <td>${r.total_price ? '¥' + r.total_price.toFixed(2) : '-'}</td>
                                <td>${r.supplier || '-'}</td>
                                <td>${r.in_date}</td>
                                <td>${r.operator || '-'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            ${renderPagination(data, 'stockInPage', 'loadStockInList')}
        `;
    } catch (error) {
        container.innerHTML = `<div class="empty-state"><p>加载失败: ${error.message}</p></div>`;
    }
}

function searchStockIn(event) {
    if (event.key === 'Enter') {
        stockInPage = 1;
        loadStockInList();
    }
}

async function showAddStockInModal() {
    try {
        const stations = await api.getAllStations();
        const today = new Date().toISOString().split('T')[0];
        
        document.getElementById('modalTitle').textContent = '新增入库';
        document.getElementById('modalBody').innerHTML = `
            <form id="stockInForm">
                <div class="form-group">
                    <label class="form-label">选择基台 <span class="required">*</span></label>
                    <select class="form-select" name="station_id" required id="stockInStation">
                        <option value="">请选择基台</option>
                        ${stations.map(s => `<option value="${s.id}" data-stock="${s.current_stock}" data-unit="${s.unit}">${s.station_code} - ${s.station_name} (库存: ${s.current_stock})</option>`).join('')}
                    </select>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">入库数量 <span class="required">*</span></label>
                        <input type="number" class="form-input" name="quantity" required min="1" placeholder="请输入数量">
                    </div>
                    <div class="form-group">
                        <label class="form-label">入库日期 <span class="required">*</span></label>
                        <input type="date" class="form-input" name="in_date" required value="${today}">
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">单价</label>
                        <input type="number" class="form-input" name="unit_price" step="0.01" min="0" placeholder="可选">
                    </div>
                    <div class="form-group">
                        <label class="form-label">供应商</label>
                        <input type="text" class="form-input" name="supplier" placeholder="可选">
                    </div>
                </div>
                <div class="form-group">
                    <label class="form-label">操作员</label>
                    <input type="text" class="form-input" name="operator" placeholder="可选">
                </div>
                <div class="form-group">
                    <label class="form-label">备注</label>
                    <textarea class="form-textarea" name="remark" placeholder="备注信息"></textarea>
                </div>
                <div class="modal-footer" style="margin: 0 -24px -24px; padding: 16px 24px; border-top: 1px solid var(--border-color);">
                    <button type="button" class="btn btn-secondary" onclick="closeModal()">取消</button>
                    <button type="submit" class="btn btn-primary">确认入库</button>
                </div>
            </form>
        `;
        
        document.getElementById('stockInForm').onsubmit = async (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const data = Object.fromEntries(formData);
            data.station_id = parseInt(data.station_id);
            data.quantity = parseInt(data.quantity);
            
            try {
                await api.addStockIn(data);
                showToast('入库成功', 'success');
                closeModal();
                loadStockInList();
            } catch (error) {
                showToast(error.message, 'error');
            }
        };
        
        openModal();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// ==================== 出库管理页面 ====================

let stockOutPage = 1;

async function renderStockOut() {
    const wrapper = document.getElementById('contentWrapper');
    wrapper.innerHTML = `
        <div class="toolbar">
            <div class="search-box">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="11" cy="11" r="8"/>
                    <path d="M21 21l-4.35-4.35"/>
                </svg>
                <input type="text" id="stockOutSearch" placeholder="搜索单号或基台名称..." onkeyup="searchStockOut(event)">
            </div>
            <div class="filter-group">
                <input type="date" class="form-input" id="stockOutStartDate" style="width: 150px;" onchange="loadStockOutList()">
                <span style="color: var(--text-muted);">至</span>
                <input type="date" class="form-input" id="stockOutEndDate" style="width: 150px;" onchange="loadStockOutList()">
            </div>
            <button class="btn btn-primary" onclick="showAddStockOutModal()">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M12 19V5M5 12l7-7 7 7"/>
                </svg>
                新增出库
            </button>
        </div>
        <div class="card">
            <div class="card-body" id="stockOutTableContainer">
                <div class="loading"><div class="loading-spinner"></div></div>
            </div>
        </div>
    `;
    
    loadStockOutList();
}

async function loadStockOutList() {
    const container = document.getElementById('stockOutTableContainer');
    
    try {
        const keyword = document.getElementById('stockOutSearch')?.value || '';
        const startDate = document.getElementById('stockOutStartDate')?.value || '';
        const endDate = document.getElementById('stockOutEndDate')?.value || '';
        
        const data = await api.getStockOutRecords({
            page: stockOutPage,
            per_page: 10,
            keyword,
            start_date: startDate,
            end_date: endDate
        });
        
        if (data.items.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M12 19V5M5 12l7-7 7 7"/>
                    </svg>
                    <h3>暂无出库记录</h3>
                    <p>点击"新增出库"添加出库记录</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = `
            <div class="table-container">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>出库单号</th>
                            <th>基台名称</th>
                            <th>类型</th>
                            <th>出库数量</th>
                            <th>领用人/部门</th>
                            <th>用途</th>
                            <th>出库日期</th>
                            <th>操作员</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.items.map(r => `
                            <tr>
                                <td><strong>${r.record_no}</strong></td>
                                <td>${r.station_name}</td>
                                <td><span class="status-tag info">${r.type_name}</span></td>
                                <td style="color: var(--danger); font-weight: 600;">-${r.quantity} ${r.unit}</td>
                                <td>${r.receiver || '-'}</td>
                                <td>${r.purpose || '-'}</td>
                                <td>${r.out_date}</td>
                                <td>${r.operator || '-'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            ${renderPagination(data, 'stockOutPage', 'loadStockOutList')}
        `;
    } catch (error) {
        container.innerHTML = `<div class="empty-state"><p>加载失败: ${error.message}</p></div>`;
    }
}

function searchStockOut(event) {
    if (event.key === 'Enter') {
        stockOutPage = 1;
        loadStockOutList();
    }
}

async function showAddStockOutModal() {
    try {
        const stations = await api.getAllStations();
        const today = new Date().toISOString().split('T')[0];
        
        document.getElementById('modalTitle').textContent = '新增出库';
        document.getElementById('modalBody').innerHTML = `
            <form id="stockOutForm">
                <div class="form-group">
                    <label class="form-label">选择基台 <span class="required">*</span></label>
                    <select class="form-select" name="station_id" required id="stockOutStation" onchange="updateStockInfo()">
                        <option value="">请选择基台</option>
                        ${stations.map(s => `<option value="${s.id}" data-stock="${s.current_stock}" data-unit="${s.unit}">${s.station_code} - ${s.station_name} (库存: ${s.current_stock})</option>`).join('')}
                    </select>
                    <div id="stockInfo" style="margin-top: 8px; font-size: 13px; color: var(--text-muted);"></div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">出库数量 <span class="required">*</span></label>
                        <input type="number" class="form-input" name="quantity" required min="1" placeholder="请输入数量" id="stockOutQuantity">
                    </div>
                    <div class="form-group">
                        <label class="form-label">出库日期 <span class="required">*</span></label>
                        <input type="date" class="form-input" name="out_date" required value="${today}">
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">领用人/部门</label>
                        <input type="text" class="form-input" name="receiver" placeholder="可选">
                    </div>
                    <div class="form-group">
                        <label class="form-label">操作员</label>
                        <input type="text" class="form-input" name="operator" placeholder="可选">
                    </div>
                </div>
                <div class="form-group">
                    <label class="form-label">用途</label>
                    <input type="text" class="form-input" name="purpose" placeholder="可选">
                </div>
                <div class="form-group">
                    <label class="form-label">备注</label>
                    <textarea class="form-textarea" name="remark" placeholder="备注信息"></textarea>
                </div>
                <div class="modal-footer" style="margin: 0 -24px -24px; padding: 16px 24px; border-top: 1px solid var(--border-color);">
                    <button type="button" class="btn btn-secondary" onclick="closeModal()">取消</button>
                    <button type="submit" class="btn btn-primary">确认出库</button>
                </div>
            </form>
        `;
        
        document.getElementById('stockOutForm').onsubmit = async (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const data = Object.fromEntries(formData);
            data.station_id = parseInt(data.station_id);
            data.quantity = parseInt(data.quantity);
            
            try {
                await api.addStockOut(data);
                showToast('出库成功', 'success');
                closeModal();
                loadStockOutList();
            } catch (error) {
                showToast(error.message, 'error');
            }
        };
        
        openModal();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

function updateStockInfo() {
    const select = document.getElementById('stockOutStation');
    const option = select.options[select.selectedIndex];
    const infoDiv = document.getElementById('stockInfo');
    const quantityInput = document.getElementById('stockOutQuantity');
    
    if (option.value) {
        const stock = option.dataset.stock;
        const unit = option.dataset.unit;
        infoDiv.innerHTML = `当前库存: <strong style="color: var(--accent-primary);">${stock} ${unit}</strong>`;
        quantityInput.max = stock;
    } else {
        infoDiv.innerHTML = '';
        quantityInput.max = '';
    }
}

// ==================== 库存预警页面 ====================

async function renderWarnings() {
    const wrapper = document.getElementById('contentWrapper');
    wrapper.innerHTML = '<div class="loading"><div class="loading-spinner"></div></div>';
    
    try {
        const warnings = await api.getWarnings();
        
        if (warnings.length === 0) {
            wrapper.innerHTML = `
                <div class="card">
                    <div class="card-body">
                        <div class="empty-state">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--success);">
                                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                                <polyline points="22 4 12 14.01 9 11.01"/>
                            </svg>
                            <h3>库存正常</h3>
                            <p>所有基台库存均在安全范围内</p>
                        </div>
                    </div>
                </div>
            `;
            return;
        }
        
        wrapper.innerHTML = `
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">库存预警列表</h3>
                    <span class="status-tag danger">${warnings.length} 项预警</span>
                </div>
                <div class="card-body">
                    <div class="table-container">
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>基台编号</th>
                                    <th>基台名称</th>
                                    <th>类型</th>
                                    <th>当前库存</th>
                                    <th>最低库存</th>
                                    <th>差额</th>
                                    <th>存放位置</th>
                                    <th>操作</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${warnings.map(w => `
                                    <tr>
                                        <td><strong>${w.station_code}</strong></td>
                                        <td>${w.station_name}</td>
                                        <td><span class="status-tag info">${w.type_name}</span></td>
                                        <td class="stock-warning">${w.current_stock} ${w.unit}</td>
                                        <td>${w.min_stock} ${w.unit}</td>
                                        <td style="color: var(--danger); font-weight: 600;">
                                            ${w.current_stock - w.min_stock} ${w.unit}
                                        </td>
                                        <td>${w.location || '-'}</td>
                                        <td>
                                            <button class="btn btn-primary btn-sm" onclick="quickStockIn(${w.id}, '${w.station_name}')">快速入库</button>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
    } catch (error) {
        wrapper.innerHTML = `<div class="empty-state"><p>加载失败: ${error.message}</p></div>`;
    }
}

async function quickStockIn(stationId, stationName) {
    const today = new Date().toISOString().split('T')[0];
    
    document.getElementById('modalTitle').textContent = `快速入库 - ${stationName}`;
    document.getElementById('modalBody').innerHTML = `
        <form id="quickStockInForm">
            <input type="hidden" name="station_id" value="${stationId}">
            <div class="form-row">
                <div class="form-group">
                    <label class="form-label">入库数量 <span class="required">*</span></label>
                    <input type="number" class="form-input" name="quantity" required min="1" placeholder="请输入数量">
                </div>
                <div class="form-group">
                    <label class="form-label">入库日期 <span class="required">*</span></label>
                    <input type="date" class="form-input" name="in_date" required value="${today}">
                </div>
            </div>
            <div class="form-group">
                <label class="form-label">备注</label>
                <textarea class="form-textarea" name="remark" placeholder="备注信息"></textarea>
            </div>
            <div class="modal-footer" style="margin: 0 -24px -24px; padding: 16px 24px; border-top: 1px solid var(--border-color);">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">取消</button>
                <button type="submit" class="btn btn-primary">确认入库</button>
            </div>
        </form>
    `;
    
    document.getElementById('quickStockInForm').onsubmit = async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData);
        data.station_id = parseInt(data.station_id);
        data.quantity = parseInt(data.quantity);
        
        try {
            await api.addStockIn(data);
            showToast('入库成功', 'success');
            closeModal();
            renderWarnings();
        } catch (error) {
            showToast(error.message, 'error');
        }
    };
    
    openModal();
}

// ==================== 操作日志页面 ====================

let logsPage = 1;

async function renderLogs() {
    const wrapper = document.getElementById('contentWrapper');
    wrapper.innerHTML = `
        <div class="card">
            <div class="card-header">
                <h3 class="card-title">操作日志</h3>
            </div>
            <div class="card-body" id="logsTableContainer">
                <div class="loading"><div class="loading-spinner"></div></div>
            </div>
        </div>
    `;
    
    loadLogsList();
}

async function loadLogsList() {
    const container = document.getElementById('logsTableContainer');
    
    try {
        const data = await api.getLogs({
            page: logsPage,
            per_page: 20
        });
        
        if (data.items.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                        <polyline points="14 2 14 8 20 8"/>
                    </svg>
                    <h3>暂无日志</h3>
                    <p>操作日志将在此处显示</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = `
            <div class="table-container">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>操作时间</th>
                            <th>操作类型</th>
                            <th>操作描述</th>
                            <th>操作员</th>
                            <th>IP地址</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.items.map(l => {
                            const typeClass = {
                                '添加': 'success',
                                '更新': 'info',
                                '删除': 'danger',
                                '入库': 'success',
                                '出库': 'warning'
                            }[l.operation_type] || 'info';
                            return `
                                <tr>
                                    <td>${l.created_at}</td>
                                    <td><span class="status-tag ${typeClass}">${l.operation_type}</span></td>
                                    <td>${l.operation_desc || '-'}</td>
                                    <td>${l.operator || '-'}</td>
                                    <td>${l.ip_address || '-'}</td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
            ${renderPagination(data, 'logsPage', 'loadLogsList')}
        `;
    } catch (error) {
        container.innerHTML = `<div class="empty-state"><p>加载失败: ${error.message}</p></div>`;
    }
}

// ==================== 通用函数 ====================

/**
 * 渲染分页
 */
function renderPagination(data, pageVar, loadFunc) {
    if (data.pages <= 1) return '';
    
    let buttons = '';
    
    // 上一页
    buttons += `<button class="page-btn" onclick="${pageVar}--; ${loadFunc}()" ${data.current_page <= 1 ? 'disabled' : ''}>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="15 18 9 12 15 6"/>
        </svg>
    </button>`;
    
    // 页码
    const startPage = Math.max(1, data.current_page - 2);
    const endPage = Math.min(data.pages, data.current_page + 2);
    
    if (startPage > 1) {
        buttons += `<button class="page-btn" onclick="${pageVar}=1; ${loadFunc}()">1</button>`;
        if (startPage > 2) {
            buttons += `<span style="color: var(--text-muted);">...</span>`;
        }
    }
    
    for (let i = startPage; i <= endPage; i++) {
        buttons += `<button class="page-btn ${i === data.current_page ? 'active' : ''}" onclick="${pageVar}=${i}; ${loadFunc}()">${i}</button>`;
    }
    
    if (endPage < data.pages) {
        if (endPage < data.pages - 1) {
            buttons += `<span style="color: var(--text-muted);">...</span>`;
        }
        buttons += `<button class="page-btn" onclick="${pageVar}=${data.pages}; ${loadFunc}()">${data.pages}</button>`;
    }
    
    // 下一页
    buttons += `<button class="page-btn" onclick="${pageVar}++; ${loadFunc}()" ${data.current_page >= data.pages ? 'disabled' : ''}>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="9 18 15 12 9 6"/>
        </svg>
    </button>`;
    
    return `
        <div class="pagination">
            <div class="pagination-info">共 ${data.total} 条记录，第 ${data.current_page}/${data.pages} 页</div>
            <div class="pagination-buttons">${buttons}</div>
        </div>
    `;
}

/**
 * 打开模态框
 */
function openModal() {
    document.getElementById('modalOverlay').classList.add('active');
    document.body.style.overflow = 'hidden';
}

/**
 * 关闭模态框
 */
function closeModal() {
    document.getElementById('modalOverlay').classList.remove('active');
    document.body.style.overflow = '';
}

// 点击遮罩不关闭弹窗（防止误触）
// 只能通过点击关闭按钮或取消按钮关闭

// ESC 关闭模态框
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeModal();
    }
});

/**
 * 显示提示
 */
function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icons = {
        success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>',
        error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
        warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'
    };
    
    toast.innerHTML = `
        <div class="toast-icon">${icons[type] || icons.success}</div>
        <div class="toast-message">${message}</div>
    `;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.classList.add('hiding');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

