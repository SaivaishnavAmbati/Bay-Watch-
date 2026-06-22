import axios from 'axios';

const API_BASE = 'http://localhost:8080';

// Set up default axios instance
const api = axios.create({
  baseURL: API_BASE
});

// Interceptor to inject bearer token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('jwt_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

export const fetchResults = async () => {
  const response = await api.get('/reconciliation/results');
  return response.data;
};

export const fetchAudits = async () => {
  const response = await api.get('/api/audit');
  return response.data;
};

export const uploadDocument = async (file, userId, sourceSystem, businessDate, sha256) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('userId', userId);
  formData.append('sourceSystem', sourceSystem);
  formData.append('businessDate', businessDate);
  if (sha256 && sha256.trim()) {
    formData.append('sha256', sha256.trim());
  }

  const response = await api.post('/api/documents/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
  return response.data;
};

export const triggerRetry = async (sourceSystem, businessDate) => {
  const params = { timestamp: Date.now() };
  if (sourceSystem) {
    params.sourceSystem = sourceSystem;
  }
  if (businessDate) {
    params.businessDate = businessDate;
  }
  const paramsStr = encodeURIComponent(JSON.stringify(params));
  const response = await api.post(`/api/orchestrator/retry?jobName=reconciliationJob&parameters=${paramsStr}`);
  return response.data;
};

export const downloadReportCsv = async () => {
  const response = await api.get('/api/reports/mismatches/csv', {
    responseType: 'blob'
  });
  return response.data;
};

// Admin User/Officer Management APIs
export const fetchAllUsers = async () => {
  const response = await api.get('/api/users');
  return response.data;
};

export const setUserActiveStatus = async (userId, isActive) => {
  const response = await api.patch(`/api/users/${userId}/active?value=${isActive}`);
  return response.data;
};

export const deleteUserAccount = async (userId) => {
  const response = await api.delete(`/api/users/${userId}`);
  return response.data;
};
