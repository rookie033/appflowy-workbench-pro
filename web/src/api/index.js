import axios from 'axios';
import router from '../router';

const http = axios.create({ baseURL: '/api', timeout: 15000 });

http.interceptors.request.use(cfg => {
  const token = localStorage.getItem('wb_token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

http.interceptors.response.use(
  res => res.data,
  err => {
    const status = err.response?.status;
    const msg = err.response?.data?.error || err.message || '请求失败';
    if (status === 401) {
      localStorage.removeItem('wb_token');
      if (router.currentRoute.value.name !== 'login') router.push({ name: 'login' });
    }
    return Promise.reject(new Error(msg));
  }
);

export const api = {
  login: (username, password) => http.post('/auth/login', { username, password }),
  me: () => http.get('/auth/me'),
  changePassword: (oldPassword, newPassword) => http.put('/auth/password', { oldPassword, newPassword }),

  tasks: {
    list: date => http.get('/tasks', { params: { date } }),
    create: d => http.post('/tasks', d),
    update: (id, d) => http.patch(`/tasks/${id}`, d),
    remove: id => http.delete(`/tasks/${id}`)
  },
  recurring: {
    list: () => http.get('/recurring'),
    create: d => http.post('/recurring', d),
    update: (id, d) => http.patch(`/recurring/${id}`, d),
    remove: id => http.delete(`/recurring/${id}`)
  },
  painpoints: {
    list: () => http.get('/painpoints'),
    create: d => http.post('/painpoints', d),
    update: (id, d) => http.patch(`/painpoints/${id}`, d),
    remove: id => http.delete(`/painpoints/${id}`),
    addSolution: (id, d) => http.post(`/painpoints/${id}/solutions`, d),
    updateSolution: (id, solId, d) => http.patch(`/painpoints/${id}/solutions/${solId}`, d),
    removeSolution: (id, solId) => http.delete(`/painpoints/${id}/solutions/${solId}`)
  },
  learning: {
    list: () => http.get('/learning'),
    create: d => http.post('/learning', d),
    update: (id, d) => http.patch(`/learning/${id}`, d),
    remove: id => http.delete(`/learning/${id}`)
  },
  knowledge: {
    list: q => http.get('/knowledge', { params: q ? { q } : {} }),
    create: d => http.post('/knowledge', d),
    update: (id, d) => http.patch(`/knowledge/${id}`, d),
    remove: id => http.delete(`/knowledge/${id}`)
  },
  settings: {
    get: () => http.get('/settings'),
    update: d => http.put('/settings', d)
  },
  system: {
    health: () => http.get('/health'),
    checkReminder: () => http.post('/reminder/check'),
    logs: () => http.get('/logs')
  }
};

export default http;
