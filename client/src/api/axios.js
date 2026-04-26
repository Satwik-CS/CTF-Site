import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:3001/api', // Server running locally on 3001
});

// Intercept requests to add JWT token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ctf_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => Promise.reject(error));

// Intercept responses to handle 401 Unauthorized globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      if (window.location.pathname !== '/login') {
        localStorage.removeItem('ctf_token');
        localStorage.removeItem('ctf_role');
        localStorage.removeItem('ctf_team');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
