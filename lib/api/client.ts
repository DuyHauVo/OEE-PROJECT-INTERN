import axios from 'axios';

// Backend wraps all responses with ApiTransformInterceptor:
// { statusCode: 200, message: "Success", data: <actual payload> }
export interface ApiResponse<T> {
  statusCode: number;
  message: string;
  data: T;
}

const apiClient = axios.create({
  // Call backend directly (no Next rewrites/proxy)
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3010/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: attach JWT token
apiClient.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      try {
        const directToken = localStorage.getItem('accessToken');
        if (directToken) {
          config.headers.Authorization = `Bearer ${directToken}`;
          return config;
        }

        const authRaw = localStorage.getItem('bls-auth');
        if (authRaw) {
          const authData = JSON.parse(authRaw);
          const token = authData?.state?.token;
          if (token) {
            config.headers.Authorization = `Bearer ${token}`;
          }
        }
      } catch (e) {
        console.error('Error reading auth token', e);
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle 401 (but NOT for the login endpoint itself)
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = error.config?.url?.includes('/auth/login');
    if (error.response?.status === 401 && !isLoginRequest && typeof window !== 'undefined') {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default apiClient;
