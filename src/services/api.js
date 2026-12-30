import axios from 'axios';

const RAW_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3100';
const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '').endsWith('/api/v1')
  ? RAW_BASE_URL.replace(/\/+$/, '')
  : `${RAW_BASE_URL.replace(/\/+$/, '')}/api/v1`;

export const getApiBaseUrl = () => API_BASE_URL;

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

let accessToken = null;
let refreshToken = null;

export const setTokens = (access, refresh) => {
  accessToken = access;
  refreshToken = refresh;
  if (access) {
    api.defaults.headers.common['Authorization'] = `Bearer ${access}`;
    localStorage.setItem('access_token', access);
  }
  if (refresh) {
    localStorage.setItem('refresh_token', refresh);
  }
};

export const getAccessToken = () => accessToken || localStorage.getItem('access_token');
export const getRefreshToken = () => refreshToken || localStorage.getItem('refresh_token');

export const clearTokens = () => {
  accessToken = null;
  refreshToken = null;
  delete api.defaults.headers.common['Authorization'];
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
};

export const initializeAuth = () => {
  const storedAccess = localStorage.getItem('access_token');
  const storedRefresh = localStorage.getItem('refresh_token');
  if (storedAccess) {
    accessToken = storedAccess;
    api.defaults.headers.common['Authorization'] = `Bearer ${storedAccess}`;
  }
  if (storedRefresh) {
    refreshToken = storedRefresh;
  }
};

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => {
    const wrapped = response.data;
    if (wrapped && typeof wrapped === 'object' && 'data' in wrapped && Object.keys(wrapped).length === 1) {
      response.data = wrapped.data;
    } else if (wrapped && typeof wrapped === 'object' && 'data' in wrapped) {
      response.data = wrapped.data;
    }
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    const isAuthRequest = ["/auth/login", "/auth/refresh"].includes(
      originalRequest?.url,
    );

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !isAuthRequest
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers["Authorization"] = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const storedRefreshToken = getRefreshToken();

      if (!storedRefreshToken) {
        clearTokens();
        window.location.href = "/login";
        return Promise.reject(error);
      }

      try {
        const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
          refreshToken: storedRefreshToken,
        });

        const payload = response.data?.data ?? response.data;
        const { accessToken, refreshToken } = payload;
        setTokens(accessToken, refreshToken);
        isRefreshing = false;
        processQueue(null, accessToken);

        originalRequest.headers["Authorization"] = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        isRefreshing = false;
        processQueue(refreshError, null);
        clearTokens();
        window.location.href = "/login";
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export const authAPI = {
  login: async (username, password) => {
    const response = await api.post('/auth/login', { username, password });
    const { accessToken, refreshToken, user } = response.data;
    setTokens(accessToken, refreshToken);
    return { user, accessToken, refreshToken };
  },

  logout: async () => {
    try {
      const refresh = getRefreshToken();
      if (refresh) {
        await api.post('/auth/logout', { refreshToken: refresh });
      }
    } finally {
      clearTokens();
    }
  },

  me: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },

  refresh: async () => {
    const refresh = getRefreshToken();
    if (!refresh) throw new Error('No refresh token');
    const response = await api.post('/auth/refresh', { refreshToken: refresh });
    const { accessToken, refreshToken } = response.data;
    setTokens(accessToken, refreshToken);
    return { accessToken, refreshToken };
  },
};

export const unitsAPI = {
  getAll: async (params = {}) => {
    const response = await api.get('/units', { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/units/${id}`);
    return response.data;
  },

  create: async (data) => {
    const response = await api.post('/units', data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await api.patch(`/units/${id}`, data);
    return response.data;
  },

  delete: async (id) => {
    const response = await api.delete(`/units/${id}`);
    return response.data;
  },

  restore: async (id) => {
    const response = await api.post(`/units/${id}/restore`);
    return response.data;
  },

  bulkUpdate: async (ids, data) => {
    const response = await api.post('/units/bulk-update', { ids, data });
    return response.data;
  },
};

export const masterAPI = {
  users: {
    getAll: async () => {
      const response = await api.get("/master/users");
      return response.data;
    },
    create: async (data) => {
      const response = await api.post("/master/users", data);
      return response.data;
    },
    update: async (id, data) => {
      const response = await api.patch(`/master/users/${id}`, data);
      return response.data;
    },
    delete: async (id) => {
      const response = await api.delete(`/master/users/${id}`);
      return response.data;
    },
    toggleSellerGroup: async (id, sellerGroup) => {
      const response = await api.patch(`/master/users/${id}/seller-group`, {
        seller_group: sellerGroup,
      });
      return response.data;
    },
    toggleActive: (id, active) => api.patch(`/users/${id}/active`, { active }),
  },

  suppliers: {
    getAll: async () => {
      const response = await api.get("/master/suppliers");
      return response.data;
    },
    create: async (data) => {
      const response = await api.post("/master/suppliers", data);
      return response.data;
    },
    update: async (id, data) => {
      const response = await api.patch(`/master/suppliers/${id}`, data);
      return response.data;
    },
    delete: async (id) => {
      const response = await api.delete(`/master/suppliers/${id}`);
      return response.data;
    },
  },

  customers: {
    getAll: async () => {
      const response = await api.get("/master/customers");
      return response.data;
    },
    create: async (data) => {
      const response = await api.post("/master/customers", data);
      return response.data;
    },
    update: async (id, data) => {
      const response = await api.patch(`/master/customers/${id}`, data);
      return response.data;
    },
    delete: async (id) => {
      const response = await api.delete(`/master/customers/${id}`);
      return response.data;
    },
  },
  settings: {
    get: async () => (await api.get("/master/settings")).data,
    update: async (data) => (await api.patch("/master/settings", data)).data,
  },
};

export const salesAPI = {
  getAll: async (params = {}) => {
    const response = await api.get('/sales', { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/sales/${id}`);
    return response.data;
  },

  create: async (data) => {
    const response = await api.post('/sales', data);
    return response.data;
  },

  verify: async (id, notes) => {
    const response = await api.patch(`/sales/${id}/verify`, { notes });
    return response.data;
  },

  cancel: async (id, reason) => {
    const response = await api.patch(`/sales/${id}/cancel`, { reason });
    return response.data;
  },
};

export const cashAPI = {
  getDashboard: async (params = {}) => {
    const response = await api.get('/cash/dashboard', { params });
    return response.data;
  },

  getAccounts: async () => {
    const response = await api.get('/cash/accounts');
    return response.data;
  },

  getTransactions: async (params = {}) => {
    const response = await api.get('/cash/transactions', { params });
    return response.data;
  },

  createTransaction: async (data) => {
    const response = await api.post('/cash/transactions', data);
    return response.data;
  },
};

export const reportsAPI = {
  getDashboard: async (params = {}) => {
    const response = await api.get('/reports/dashboard', { params });
    return response.data;
  },

  getReport: async (type, params = {}) => {
    const response = await api.get('/reports', { params: { type, ...params } });
    return response.data;
  },
};



export const purchasesAPI = {
  getAll: async (params = {}) => {
    const response = await api.get('/purchases', { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/purchases/${id}`);
    return response.data;
  },

  create: async (data) => {
    const response = await api.post('/purchases', data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await api.patch(`/purchases/${id}`, data);
    return response.data;
  },

  delete: async (id) => {
    const response = await api.delete(`/purchases/${id}`);
    return response.data;
  },

  addUnit: async (purchaseId, unitId) => {
    const response = await api.post(`/purchases/${purchaseId}/units`, { unit_id: unitId });
    return response.data;
  },

  removeUnit: async (purchaseId, unitId) => {
    const response = await api.delete(`/purchases/${purchaseId}/units/${unitId}`);
    return response.data;
  },

  markReceived: async (id, note) => {
    const response = await api.patch(`/purchases/${id}/receive`, { note });
    return response.data;
  },

  pay: async (id, data) => {
    const response = await api.patch(`/purchases/${id}/pay`, data);
    return response.data;
  },
};

export const mediaAPI = {
  getPresignedUpload: async (data) => {
    const response = await api.post('/media/presigned-upload', data);
    return response.data;
  },

  getAll: async (params = {}) => {
    const response = await api.get('/media', { params });
    return response.data;
  },

  delete: async (id) => {
    const response = await api.delete(`/media/${id}`);
    return response.data;
  },
};

export const installmentsAPI = {
  getAll: async () => {
    const response = await api.get("/installments");
    return response.data;
  },
  setPaid: async (month, paid) => {
    const response = await api.patch(`/installments/${month}`, { paid });
    return response.data;
  },
};

export const auditAPI = {
  getAll: async () => (await api.get("/audit-logs")).data,
};

export const permissionsAPI = {
  get: async () => (await api.get("/master/permissions")).data,
};

export const bonusAPI = {
  list: async (month) =>
    (await api.get("/bonuses", { params: { month } })).data,
  save: async (data) => (await api.post("/bonuses", data)).data,
};

initializeAuth();

export default api;
