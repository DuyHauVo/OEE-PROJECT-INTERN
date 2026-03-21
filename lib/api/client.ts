import axios from 'axios';
import { toast } from 'sonner';

// Memory Storage for Access Token (Security against XSS)
let inMemoryAccessToken: string | null = null;

export const setAccessToken = (token: string | null) => {
  inMemoryAccessToken = token;
};

export const getAccessToken = () => {
  if (inMemoryAccessToken) return inMemoryAccessToken;
  // Fallback to Zustand persisted localStorage
  if (typeof window !== 'undefined') {
    try {
      const authData = localStorage.getItem('auth-storage');
      if (authData) {
        const parsed = JSON.parse(authData);
        if (parsed?.state?.user?.token) {
          inMemoryAccessToken = parsed.state.user.token;
          return inMemoryAccessToken;
        }
      }
    } catch (e) {
      // Ignore parsing errors
    }
  }
  return null;
};

// Create centralized axios instance (uses Next.js rewrites)
export const apiClient = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true // Important for sending/receiving HttpOnly cookies
});

// Request Interceptor: Attach Access Token
apiClient.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Refresh logic state
let isRefreshing = false;
let failedQueue: Array<{ resolve: (token: string | null) => void; reject: (error: any) => void }> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Response Interceptor: Handle 401 and Token Refresh
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Check for 401 Unauthorized
    if (error.response?.status === 401 && !originalRequest._retry) {
      // Prevent infinite loops on login/refresh endpoints
      if (originalRequest.url === '/login' || originalRequest.url === '/refresh') {
         handleError(error);
         return Promise.reject(error);
      }

      // If already refreshing, queue this request
      if (isRefreshing) {
        return new Promise<string | null>((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(token => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return axios(originalRequest);
        }).catch(err => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshTokenVal = typeof window !== 'undefined' ? localStorage.getItem('refreshToken') : null;
        if (!refreshTokenVal) throw new Error('No refresh token available');

        // Call backend refresh endpoint with refreshToken in body
        const res = await axios.post('/refresh', { refreshToken: refreshTokenVal }, { 
          baseURL: '/api'
        });

        const newAccessToken = res.data.token || res.data.accessToken;
        const newRefreshToken = res.data.refreshToken;
        
        setAccessToken(newAccessToken);
        if (typeof window !== 'undefined' && newRefreshToken) {
          localStorage.setItem('refreshToken', newRefreshToken);
        }

        
        processQueue(null, newAccessToken);
        
        // Retry original request with new token
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return apiClient(originalRequest);

      } catch (refreshError) {
        processQueue(refreshError, null);
        
        // Refresh token expired or invalid -> Logout completely
        setAccessToken(null);
        if (typeof window !== 'undefined') {
          localStorage.removeItem('refreshToken');
          document.cookie = "isLoggedIn=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
          window.location.href = '/login';
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    handleError(error);
    return Promise.reject(error);
  }
);

const handleError = (error: any) => {
  if (!error.response) {
    if(error.code === 'ECONNABORTED'){
         toast.error('Kết nối máy chủ bị quá hạn. Vui lòng thử lại sau.');
    }else{
         toast.error('Lỗi kết nối. Kiểm tra Server/Backend.');
    }
  } else {
    const { status, data } = error.response;
    if (status === 400) toast.error(data?.message || 'Thông tin không hợp lệ.');
    else if (status === 401) toast.error(data?.message || 'Phiên đăng nhập hết hạn.');
    else if (status === 403) toast.error('Không có quyền truy cập.');
    else if (status === 500) toast.error('Lỗi máy chủ. Thử lại sau.');
  } // Else don't spam toasts
};

export default apiClient;
