/**
 * API 请求封装
 */
const API_BASE = '/api';

const api = {
    /**
     * 通用请求方法
     */
    async request(url, options = {}) {
        const config = {
            headers: {
                'Content-Type': 'application/json',
            },
            ...options,
        };
        
        try {
            const response = await fetch(`${API_BASE}${url}`, config);
            const data = await response.json();
            
            if (data.code !== 200) {
                throw new Error(data.message || '请求失败');
            }
            
            return data.data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    },

    /**
     * GET 请求
     */
    async get(url, params = {}) {
        const queryString = new URLSearchParams(params).toString();
        const fullUrl = queryString ? `${url}?${queryString}` : url;
        return this.request(fullUrl, { method: 'GET' });
    },

    /**
     * POST 请求
     */
    async post(url, data = {}) {
        return this.request(url, {
            method: 'POST',
            body: JSON.stringify(data),
        });
    },

    /**
     * PUT 请求
     */
    async put(url, data = {}) {
        return this.request(url, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    },

    /**
     * DELETE 请求
     */
    async delete(url) {
        return this.request(url, { method: 'DELETE' });
    },

    // ==================== 统计接口 ====================
    
    getDashboardStats() {
        return this.get('/dashboard/stats');
    },

    // ==================== 基台类型接口 ====================
    
    getTypes() {
        return this.get('/types');
    },

    addType(data) {
        return this.post('/types', data);
    },

    // ==================== 基台接口 ====================
    
    getStations(params) {
        return this.get('/stations', params);
    },

    getAllStations() {
        return this.get('/stations/all');
    },

    addStation(data) {
        return this.post('/stations', data);
    },

    updateStation(id, data) {
        return this.put(`/stations/${id}`, data);
    },

    deleteStation(id) {
        return this.delete(`/stations/${id}`);
    },

    // ==================== 入库接口 ====================
    
    getStockInRecords(params) {
        return this.get('/stock-in', params);
    },

    addStockIn(data) {
        return this.post('/stock-in', data);
    },

    // ==================== 出库接口 ====================
    
    getStockOutRecords(params) {
        return this.get('/stock-out', params);
    },

    addStockOut(data) {
        return this.post('/stock-out', data);
    },

    // ==================== 日志接口 ====================
    
    getLogs(params) {
        return this.get('/logs', params);
    },

    // ==================== 预警接口 ====================
    
    getWarnings() {
        return this.get('/warnings');
    },
};

